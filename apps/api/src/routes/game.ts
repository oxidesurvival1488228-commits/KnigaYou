import type { FastifyInstance } from "fastify";
import { PrismaClient, LedgerEventType, ItemStatus, AssetClass } from "@prisma/client";
import { randomInt, randomUUID } from "node:crypto";
import type { TelegramUser } from "../security/telegram.js";
const db = new PrismaClient();
type Drop = { itemDefinitionId: string; weight: number };
function currentTelegram(request:any):TelegramUser { return request.telegramUser as TelegramUser; }
async function getUser(request:any){
 const t=currentTelegram(request);
 return db.user.upsert({where:{telegramId:BigInt(t.id)},create:{telegramId:BigInt(t.id),username:t.username,firstName:t.first_name,photoUrl:t.photo_url},update:{username:t.username,firstName:t.first_name,photoUrl:t.photo_url}});
}
function weightedDrop(drops:Drop[]):string {
 const valid=drops.filter(d=>Number.isInteger(d.weight)&&d.weight>0&&typeof d.itemDefinitionId==="string");
 const total=valid.reduce((n,d)=>n+d.weight,0);
 if(!total||total>1_000_000) throw new Error("INVALID_DROP_TABLE");
 let roll=randomInt(total);
 for(const d of valid){roll-=d.weight;if(roll<0)return d.itemDefinitionId;}
 throw new Error("DROP_SELECTION_FAILED");
}
export async function registerGameRoutes(app:FastifyInstance){
 app.get("/api/me",async request=>{const user=await getUser(request);return {id:user.id,username:user.username,firstName:user.firstName,xp:user.xp,level:user.level,createdAt:user.createdAt};});
 app.get("/api/catalog/cases",async()=>{const rows=await db.caseDefinition.findMany({where:{enabled:true},orderBy:{id:"asc"}});return rows.map(c=>({id:c.id,name:c.name,description:c.description,imageUrl:c.imageUrl??"",rarity:c.id==="starter"?"common":c.id==="neon"?"rare":"epic",freeOpensAvailable:1,itemCount:Array.isArray(c.drops)?c.drops.length:0,isFeatured:c.id!=="royal",oddsVersion:c.oddsVersion}));});
 app.get("/api/catalog/items",async()=>db.itemDefinition.findMany({where:{enabled:true},orderBy:{score:"asc"},select:{id:true,name:true,description:true,assetClass:true,rarity:true,imageUrl:true,score:true}}));
 app.get("/api/inventory",async request=>{const user=await getUser(request);return db.ownedItem.findMany({where:{ownerId:user.id,status:ItemStatus.ACTIVE},include:{definition:true},orderBy:{createdAt:"desc"}});});
 app.get("/api/history",async request=>{const user=await getUser(request);return db.ledgerEntry.findMany({where:{userId:user.id},orderBy:{createdAt:"desc"},take:40});});
 app.post<{Params:{caseId:string};Body:{idempotencyKey:string}}>("/api/cases/:caseId/open",async(request,reply)=>{
  const user=await getUser(request);const key=request.body?.idempotencyKey;
  if(!key||key.length<12||key.length>100)return reply.code(400).send({error:"INVALID_IDEMPOTENCY_KEY"});
  const existing=await db.ledgerEntry.findUnique({where:{idempotencyKey:key},include:{user:true}});
  if(existing){if(existing.userId!==user.id)return reply.code(409).send({error:"IDEMPOTENCY_CONFLICT"});return {replayed:true,entry:existing};}
  const c=await db.caseDefinition.findUnique({where:{id:request.params.caseId}});
  if(!c||!c.enabled)return reply.code(404).send({error:"CASE_NOT_FOUND"});
  const drops=c.drops as unknown as Drop[];let definitionId:string;
  try{definitionId=weightedDrop(drops);}catch{return reply.code(500).send({error:"CASE_CONFIGURATION_INVALID"});}
  const definition=await db.itemDefinition.findUnique({where:{id:definitionId}});
  if(!definition||!definition.enabled||definition.assetClass!==AssetClass.VIRTUAL)return reply.code(500).send({error:"DROP_ITEM_INVALID"});
  const day=new Date().toISOString().slice(0,10);const rewardKey="daily-case:"+c.id+":"+day;
  try{
   const result=await db.$transaction(async tx=>{
    await tx.freeRewardClaim.create({data:{userId:user.id,rewardKey}});
    const item=await tx.ownedItem.create({data:{ownerId:user.id,definitionId,origin:"case:"+c.id},include:{definition:true}});
    const entry=await tx.ledgerEntry.create({data:{userId:user.id,event:LedgerEventType.CASE_OPEN,itemInstanceId:item.id,idempotencyKey:key,metadata:{caseId:c.id,oddsVersion:c.oddsVersion,dropId:definitionId,free:true}}});
    await tx.user.update({where:{id:user.id},data:{xp:{increment:10}}});
    return {item,entry};
   });
   return {replayed:false,...result};
  }catch(error:any){if(error?.code==="P2002")return reply.code(409).send({error:"DAILY_FREE_OPEN_ALREADY_CLAIMED"});throw error;}
 });
 app.post<{Body:{sourceItemId:string;targetDefinitionId:string;idempotencyKey:string}}>("/api/upgrader/attempt",async(request,reply)=>{
  const user=await getUser(request);const {sourceItemId,targetDefinitionId,idempotencyKey}=request.body??{};
  if(!sourceItemId||!targetDefinitionId||!idempotencyKey||idempotencyKey.length<12)return reply.code(400).send({error:"INVALID_INPUT"});
  const prior=await db.ledgerEntry.findUnique({where:{idempotencyKey}});
  if(prior)return prior.userId===user.id?{replayed:true,entry:prior}:reply.code(409).send({error:"IDEMPOTENCY_CONFLICT"});
  const [source,target]=await Promise.all([db.ownedItem.findFirst({where:{id:sourceItemId,ownerId:user.id,status:ItemStatus.ACTIVE},include:{definition:true}}),db.itemDefinition.findFirst({where:{id:targetDefinitionId,enabled:true}})]);
  if(!source||!target||source.definition.assetClass!==AssetClass.VIRTUAL||target.assetClass!==AssetClass.VIRTUAL||target.score<=source.definition.score)return reply.code(400).send({error:"INVALID_UPGRADE_ITEMS"});
  const chance=Math.max(2,Math.min(85,Math.floor(source.definition.score/target.score*75)));
  const won=randomInt(100)<chance;
  try{
   const result=await db.$transaction(async tx=>{
    const consumed=await tx.ownedItem.updateMany({where:{id:source.id,ownerId:user.id,status:ItemStatus.ACTIVE},data:{status:ItemStatus.CONSUMED}});
    if(consumed.count!==1)throw new Error("ITEM_NOT_AVAILABLE");
    let reward=null;
    if(won)reward=await tx.ownedItem.create({data:{ownerId:user.id,definitionId:target.id,origin:"upgrader"},include:{definition:true}});
    const entry=await tx.ledgerEntry.create({data:{userId:user.id,event:LedgerEventType.UPGRADE,itemInstanceId:reward?.id??source.id,idempotencyKey,metadata:{sourceItemId:source.id,targetDefinitionId:target.id,chance,won}}});
    return {won,chance,reward,entry};
   });
   return result;
  }catch(error:any){if(error?.code==="P2002")return reply.code(409).send({error:"DUPLICATE_ATTEMPT"});if(error?.message==="ITEM_NOT_AVAILABLE")return reply.code(409).send({error:"ITEM_NOT_AVAILABLE"});throw error;}
 });
 app.post<{Body:{mode?:"1v1"|"2v2"|"3v3"|"4v4"|"FFA";rounds?:number;isPrivate?:boolean}}>("/api/battles",async(request,reply)=>{
  const user=await getUser(request);const mode=request.body?.mode??"1v1";const rounds=request.body?.rounds??3;
  if(!["1v1","2v2","3v3","4v4","FFA"].includes(mode)||![1,3,5,7].includes(rounds))return reply.code(400).send({error:"INVALID_BATTLE_RULES"});
  const code=randomUUID().replace(/-/g,"").slice(0,8).toUpperCase();
  const battle=await db.battleRoom.create({data:{code,ownerId:user.id,mode,rounds,isPrivate:!!request.body?.isPrivate,participants:{create:{userId:user.id,ready:true}}},include:{participants:{include:{user:{select:{username:true,firstName:true}}}}}});
  return reply.code(201).send(battle);
 });
 app.get("/api/battles",async()=>db.battleRoom.findMany({where:{status:"WAITING",isPrivate:false},include:{participants:{include:{user:{select:{username:true,firstName:true}}}}},orderBy:{createdAt:"desc"},take:30}));
 app.post<{Params:{battleId:string}}>("/api/battles/:battleId/join",async(request,reply)=>{
  const user=await getUser(request);const battle=await db.battleRoom.findUnique({where:{id:request.params.battleId},include:{participants:true}});
  if(!battle||battle.status!=="WAITING")return reply.code(404).send({error:"BATTLE_NOT_JOINABLE"});
  const capacity=battle.mode==="FFA"?8:Number(battle.mode[0])*2;
  if(battle.participants.length>=capacity)return reply.code(409).send({error:"BATTLE_FULL"});
  try{return await db.battleParticipant.create({data:{battleId:battle.id,userId:user.id},include:{user:{select:{username:true,firstName:true}}}});}
  catch(error:any){if(error?.code==="P2002")return reply.code(409).send({error:"ALREADY_JOINED"});throw error;}
 });
 app.post<{Params:{battleId:string}}>("/api/battles/:battleId/ready",async(request,reply)=>{
  const user=await getUser(request);const participant=await db.battleParticipant.findUnique({where:{battleId_userId:{battleId:request.params.battleId,userId:user.id}}});
  if(!participant)return reply.code(403).send({error:"NOT_A_PARTICIPANT"});
  return db.battleParticipant.update({where:{id:participant.id},data:{ready:!participant.ready}});
 });
 app.get<{Params:{battleId:string}}>("/api/battles/:battleId",async(request,reply)=>{
  const battle=await db.battleRoom.findUnique({where:{id:request.params.battleId},include:{participants:{include:{user:{select:{username:true,firstName:true,level:true}}}}}});
  if(!battle)return reply.code(404).send({error:"BATTLE_NOT_FOUND"});return battle;
 });
}
