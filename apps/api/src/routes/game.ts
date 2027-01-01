import type { FastifyInstance } from "fastify";
import { PrismaClient, LedgerEventType, ItemStatus, AssetClass, Prisma } from "@prisma/client";
import { randomInt, randomUUID } from "node:crypto";
import type { TelegramUser } from "../security/telegram.js";
const db=new PrismaClient();
type Drop={itemDefinitionId:string;weight:number};
function currentTelegram(request:any):TelegramUser{return request.telegramUser as TelegramUser;}
async function getUser(request:any){const t=currentTelegram(request);return db.user.upsert({where:{telegramId:BigInt(t.id)},create:{telegramId:BigInt(t.id),username:t.username,firstName:t.first_name,photoUrl:t.photo_url},update:{username:t.username,firstName:t.first_name,photoUrl:t.photo_url}});}
function weightedDrop(drops:Drop[]):string{const valid=drops.filter(d=>Number.isSafeInteger(d.weight)&&d.weight>0&&typeof d.itemDefinitionId==="string");const total=valid.reduce((n,d)=>n+d.weight,0);if(!total||total>1_000_000)throw new Error("INVALID_DROP_TABLE");let roll=randomInt(total);for(const d of valid){roll-=d.weight;if(roll<0)return d.itemDefinitionId;}throw new Error("DROP_SELECTION_FAILED");}
async function awardXp(tx:Prisma.TransactionClient,userId:string,amount:number){const user=await tx.user.update({where:{id:userId},data:{xp:{increment:amount}}});const level=Math.floor(user.xp/100)+1;if(level!==user.level)await tx.user.update({where:{id:userId},data:{level}});}
function battleCapacity(mode:string){return mode==="FFA"?8:Number(mode[0])*2;}
export async function registerGameRoutes(app:FastifyInstance){
 app.get("/api/me",async request=>{const user=await getUser(request);return{id:user.id,username:user.username,firstName:user.firstName,xp:user.xp,level:user.level,createdAt:user.createdAt};});
 app.get("/api/catalog/cases",async()=>{const rows=await db.caseDefinition.findMany({where:{enabled:true},orderBy:{id:"asc"}});const all=await db.itemDefinition.findMany({where:{enabled:true},select:{id:true,name:true}});const names=new Map(all.map(x=>[x.id,x.name]));return rows.map(c=>{const drops=c.drops as unknown as Drop[];const total=drops.reduce((n,d)=>n+d.weight,0);return{id:c.id,name:c.name,description:c.description,imageUrl:c.imageUrl??"",rarity:c.id==="starter"?"common":c.id==="neon"?"rare":"epic",freeOpensAvailable:1,itemCount:drops.length,isFeatured:c.id!=="royal",oddsVersion:c.oddsVersion,odds:drops.map(d=>({itemDefinitionId:d.itemDefinitionId,name:names.get(d.itemDefinitionId)??d.itemDefinitionId,weight:d.weight,percent:Number((d.weight/total*100).toFixed(2))}))};});});
 app.get("/api/catalog/items",async()=>db.itemDefinition.findMany({where:{enabled:true},orderBy:{score:"asc"},select:{id:true,name:true,description:true,assetClass:true,rarity:true,imageUrl:true,score:true}}));
 app.get("/api/inventory",async request=>{const user=await getUser(request);return db.ownedItem.findMany({where:{ownerId:user.id,status:ItemStatus.ACTIVE},include:{definition:true},orderBy:{createdAt:"desc"}});});
 app.get("/api/history",async request=>{const user=await getUser(request);return db.ledgerEntry.findMany({where:{userId:user.id},orderBy:{createdAt:"desc"},take:40});});
 app.post<{Params:{caseId:string};Body:{idempotencyKey:string}}>("/api/cases/:caseId/open",async(request,reply)=>{
  const user=await getUser(request);const key=request.body?.idempotencyKey;if(!key||key.length<12||key.length>100)return reply.code(400).send({error:"INVALID_IDEMPOTENCY_KEY"});
  const existing=await db.ledgerEntry.findUnique({where:{idempotencyKey:key}});if(existing){if(existing.userId!==user.id)return reply.code(409).send({error:"IDEMPOTENCY_CONFLICT"});const item=existing.itemInstanceId?await db.ownedItem.findUnique({where:{id:existing.itemInstanceId},include:{definition:true}}):null;return{replayed:true,item,entry:existing};}
  const c=await db.caseDefinition.findUnique({where:{id:request.params.caseId}});if(!c||!c.enabled)return reply.code(404).send({error:"CASE_NOT_FOUND"});
  let definitionId:string;try{definitionId=weightedDrop(c.drops as unknown as Drop[]);}catch{return reply.code(500).send({error:"CASE_CONFIGURATION_INVALID"});}
  const definition=await db.itemDefinition.findUnique({where:{id:definitionId}});if(!definition||!definition.enabled||definition.assetClass!==AssetClass.VIRTUAL)return reply.code(500).send({error:"DROP_ITEM_INVALID"});
  const rewardKey="daily-case:"+c.id+":"+new Date().toISOString().slice(0,10);
  try{const result=await db.$transaction(async tx=>{await tx.freeRewardClaim.create({data:{userId:user.id,rewardKey}});const item=await tx.ownedItem.create({data:{ownerId:user.id,definitionId,origin:"case:"+c.id},include:{definition:true}});const entry=await tx.ledgerEntry.create({data:{userId:user.id,event:LedgerEventType.CASE_OPEN,itemInstanceId:item.id,idempotencyKey:key,metadata:{caseId:c.id,oddsVersion:c.oddsVersion,dropId:definitionId,free:true}}});await awardXp(tx,user.id,10);return{item,entry};});return{replayed:false,...result};}
  catch(error:any){if(error?.code==="P2002")return reply.code(409).send({error:"DAILY_FREE_OPEN_ALREADY_CLAIMED"});throw error;}
 });
 app.post<{Body:{sourceItemId:string;targetDefinitionId:string;idempotencyKey:string}}>("/api/upgrader/attempt",async(request,reply)=>{
  const user=await getUser(request);const{sourceItemId,targetDefinitionId,idempotencyKey}=request.body??{};if(!sourceItemId||!targetDefinitionId||!idempotencyKey||idempotencyKey.length<12)return reply.code(400).send({error:"INVALID_INPUT"});
  const prior=await db.ledgerEntry.findUnique({where:{idempotencyKey}});if(prior){if(prior.userId!==user.id)return reply.code(409).send({error:"IDEMPOTENCY_CONFLICT"});const meta=prior.metadata as any;const reward=prior.itemInstanceId?await db.ownedItem.findUnique({where:{id:prior.itemInstanceId},include:{definition:true}}):null;return{replayed:true,won:!!meta.won,chance:Number(meta.chance),reward,entry:prior};}
  const[source,target]=await Promise.all([db.ownedItem.findFirst({where:{id:sourceItemId,ownerId:user.id,status:ItemStatus.ACTIVE},include:{definition:true}}),db.itemDefinition.findFirst({where:{id:targetDefinitionId,enabled:true}})]);
  if(!source||!target||source.definition.assetClass!==AssetClass.VIRTUAL||target.assetClass!==AssetClass.VIRTUAL||target.score<=source.definition.score)return reply.code(400).send({error:"INVALID_UPGRADE_ITEMS"});
  const chance=Math.max(2,Math.min(85,Math.floor(source.definition.score/target.score*75)));const won=randomInt(100)<chance;
  try{const result=await db.$transaction(async tx=>{const consumed=await tx.ownedItem.updateMany({where:{id:source.id,ownerId:user.id,status:ItemStatus.ACTIVE},data:{status:ItemStatus.CONSUMED}});if(consumed.count!==1)throw new Error("ITEM_NOT_AVAILABLE");const reward=won?await tx.ownedItem.create({data:{ownerId:user.id,definitionId:target.id,origin:"upgrader"},include:{definition:true}}):null;const entry=await tx.ledgerEntry.create({data:{userId:user.id,event:LedgerEventType.UPGRADE,itemInstanceId:reward?.id??source.id,idempotencyKey,metadata:{sourceItemId:source.id,targetDefinitionId:target.id,chance,won}}});return{won,chance,reward,entry};});return result;}
  catch(error:any){if(error?.code==="P2002")return reply.code(409).send({error:"DUPLICATE_ATTEMPT"});if(error?.message==="ITEM_NOT_AVAILABLE")return reply.code(409).send({error:"ITEM_NOT_AVAILABLE"});throw error;}
 });
 app.post<{Body:{itemIds:string[];idempotencyKey:string}}>("/api/contracts/execute",async(request,reply)=>{
  const user=await getUser(request);const ids=request.body?.itemIds;const key=request.body?.idempotencyKey;
  if(!Array.isArray(ids)||ids.length<3||ids.length>5||new Set(ids).size!==ids.length||!key||key.length<12)return reply.code(400).send({error:"INVALID_CONTRACT_INPUT"});
  const prior=await db.ledgerEntry.findUnique({where:{idempotencyKey:key}});
  if(prior){if(prior.userId!==user.id)return reply.code(409).send({error:"IDEMPOTENCY_CONFLICT"});const reward=prior.itemInstanceId?await db.ownedItem.findUnique({where:{id:prior.itemInstanceId},include:{definition:true}}):null;return{replayed:true,reward,entry:prior};}
  const source=await db.ownedItem.findMany({where:{id:{in:ids},ownerId:user.id,status:ItemStatus.ACTIVE},include:{definition:true}});
  if(source.length!==ids.length||source.some(x=>x.definition.assetClass!==AssetClass.VIRTUAL))return reply.code(400).send({error:"CONTRACT_ITEMS_INVALID"});
  const totalScore=source.reduce((n,x)=>n+x.definition.score,0);const maxSource=Math.max(...source.map(x=>x.definition.score));
  const pool=await db.itemDefinition.findMany({where:{enabled:true,assetClass:AssetClass.VIRTUAL,score:{gt:maxSource,lte:Math.floor(totalScore*1.1)}},orderBy:{score:"asc"}});
  if(!pool.length)return reply.code(422).send({error:"NO_ELIGIBLE_CONTRACT_REWARD"});
  const target=pool[randomInt(pool.length)];if(!target)return reply.code(422).send({error:"NO_ELIGIBLE_CONTRACT_REWARD"});
  try{const result=await db.$transaction(async tx=>{
   const consumed=await tx.ownedItem.updateMany({where:{id:{in:ids},ownerId:user.id,status:ItemStatus.ACTIVE},data:{status:ItemStatus.CONSUMED}});
   if(consumed.count!==ids.length)throw new Error("CONTRACT_ITEMS_CHANGED");
   const reward=await tx.ownedItem.create({data:{ownerId:user.id,definitionId:target.id,origin:"contract"},include:{definition:true}});
   const entry=await tx.ledgerEntry.create({data:{userId:user.id,event:LedgerEventType.CONTRACT,itemInstanceId:reward.id,idempotencyKey:key,metadata:{consumedItemIds:ids,totalScore,outputDefinitionId:target.id}}});
   await awardXp(tx,user.id,15);
   return{replayed:false,reward,entry};
  });return result;}catch(error:any){if(error?.code==="P2002")return reply.code(409).send({error:"DUPLICATE_CONTRACT"});if(error?.message==="CONTRACT_ITEMS_CHANGED")return reply.code(409).send({error:"CONTRACT_ITEMS_CHANGED"});throw error;}
 });
 app.post("/api/rewards/daily/claim",async(request,reply)=>{
  const user=await getUser(request);const day=new Date().toISOString().slice(0,10);const rewardKey="daily-login:"+day;const idempotencyKey="daily-login:"+user.id+":"+day;
  const prior=await db.ledgerEntry.findUnique({where:{idempotencyKey}});if(prior){const reward=prior.itemInstanceId?await db.ownedItem.findUnique({where:{id:prior.itemInstanceId},include:{definition:true}}):null;return{claimed:false,reward};}
  const definition=await db.itemDefinition.findFirst({where:{enabled:true,id:"paper_plane",assetClass:AssetClass.VIRTUAL}});if(!definition)return reply.code(503).send({error:"DAILY_REWARD_UNAVAILABLE"});
  try{const result=await db.$transaction(async tx=>{await tx.freeRewardClaim.create({data:{userId:user.id,rewardKey}});const reward=await tx.ownedItem.create({data:{ownerId:user.id,definitionId:definition.id,origin:"daily-login"},include:{definition:true}});await tx.ledgerEntry.create({data:{userId:user.id,event:LedgerEventType.GRANT,itemInstanceId:reward.id,idempotencyKey,metadata:{rewardKey,day}}});await awardXp(tx,user.id,20);return{claimed:true,reward};});return result;}catch(error:any){if(error?.code==="P2002")return reply.code(409).send({error:"DAILY_REWARD_ALREADY_CLAIMED"});throw error;}
 });
 app.post<{Body:{mode?:"1v1"|"2v2"|"3v3"|"4v4"|"FFA";rounds?:number;isPrivate?:boolean}}>("/api/battles",async(request,reply)=>{
  const user=await getUser(request);const mode=request.body?.mode??"1v1";const rounds=request.body?.rounds??3;if(!["1v1","2v2","3v3","4v4","FFA"].includes(mode)||![1,3,5,7].includes(rounds))return reply.code(400).send({error:"INVALID_BATTLE_RULES"});
  const code=randomUUID().replace(/-/g,"").slice(0,8).toUpperCase();const battle=await db.battleRoom.create({data:{code,ownerId:user.id,mode,rounds,isPrivate:!!request.body?.isPrivate,participants:{create:{userId:user.id,ready:false}}},include:{participants:{include:{user:{select:{username:true,firstName:true}}}}}});return reply.code(201).send(battle);
 });
 app.get("/api/battles",async request=>{const user=await getUser(request);const rows=await db.battleRoom.findMany({where:{status:"WAITING",isPrivate:false},include:{participants:{include:{user:{select:{username:true,firstName:true}}}}},orderBy:{createdAt:"desc"},take:30});return rows.map(b=>({...b,myParticipant:b.participants.some(p=>p.userId===user.id),myReady:b.participants.find(p=>p.userId===user.id)?.ready??false}));});
 app.post<{Params:{battleId:string};Body:{code?:string}}>("/api/battles/:battleId/join",async(request,reply)=>{
  const user=await getUser(request);
  try{return await db.$transaction(async tx=>{const battle=await tx.battleRoom.findUnique({where:{id:request.params.battleId}});if(!battle||battle.status!=="WAITING")throw new Error("BATTLE_NOT_JOINABLE");if(battle.isPrivate&&request.body?.code!==battle.code)throw new Error("PRIVATE_BATTLE_CODE_REQUIRED");const existing=await tx.battleParticipant.findUnique({where:{battleId_userId:{battleId:battle.id,userId:user.id}}});if(existing)throw new Error("ALREADY_JOINED");const count=await tx.battleParticipant.count({where:{battleId:battle.id}});if(count>=battleCapacity(battle.mode))throw new Error("BATTLE_FULL");return tx.battleParticipant.create({data:{battleId:battle.id,userId:user.id},include:{user:{select:{username:true,firstName:true}}}});},{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});}
  catch(error:any){if(error.message==="BATTLE_NOT_JOINABLE")return reply.code(404).send({error:error.message});if(error.message==="PRIVATE_BATTLE_CODE_REQUIRED")return reply.code(403).send({error:error.message});if(error.message==="ALREADY_JOINED"||error.message==="BATTLE_FULL"||error.code==="P2034")return reply.code(409).send({error:error.message==="ALREADY_JOINED"?"ALREADY_JOINED":error.message==="BATTLE_FULL"?"BATTLE_FULL":"BATTLE_STATE_CHANGED"});throw error;}
 });
 app.post<{Params:{battleId:string}}>("/api/battles/:battleId/ready",async(request,reply)=>{
  const user=await getUser(request);
  try{return await db.$transaction(async tx=>{
   const battle=await tx.battleRoom.findUnique({where:{id:request.params.battleId},include:{participants:true}});
   if(!battle||battle.status!=="WAITING")throw new Error("BATTLE_NOT_WAITING");
   const me=battle.participants.find(p=>p.userId===user.id);if(!me)throw new Error("NOT_A_PARTICIPANT");
   await tx.battleParticipant.update({where:{id:me.id},data:{ready:true}});
   const participants=await tx.battleParticipant.findMany({where:{battleId:battle.id}});
   if(participants.length<2||!participants.every(p=>p.ready))return{started:false,battleId:battle.id,ready:participants.filter(p=>p.ready).length,total:participants.length};
   const starter=await tx.caseDefinition.findUnique({where:{id:"starter"}});if(!starter)throw new Error("BATTLE_CASE_MISSING");
   await tx.battleRoom.update({where:{id:battle.id},data:{status:"RUNNING"}});
   const scores=new Map<string,number>();const teams=new Map<string,number>();const teamScores=new Map<number,number>();
   participants.forEach((p,index)=>teams.set(p.id,battle.mode==="FFA"?index:index%2));
   for(let round=1;round<=battle.rounds;round++){
    for(const p of participants){const defId=weightedDrop(starter.drops as unknown as Drop[]);const def=await tx.itemDefinition.findUnique({where:{id:defId}});if(!def)throw new Error("BATTLE_DROP_MISSING");await tx.battleRound.create({data:{battleId:battle.id,participantId:p.id,roundNumber:round,itemDefinitionId:def.id,score:def.score}});scores.set(p.id,(scores.get(p.id)??0)+def.score);const team=teams.get(p.id)!;teamScores.set(team,(teamScores.get(team)??0)+def.score);}
   }
   const best=Math.max(...teamScores.values());const winningTeams=[...teamScores.entries()].filter(([,score])=>score===best).map(([team])=>team);
   for(const p of participants){const score=scores.get(p.id)??0;const team=teams.get(p.id)!;const isWinner=winningTeams.includes(team);await tx.battleParticipant.update({where:{id:p.id},data:{team,totalScore:score,isWinner}});await awardXp(tx,p.userId,isWinner?25:5);}
   await tx.battleRoom.update({where:{id:battle.id},data:{status:"FINISHED"}});
   return{started:true,battleId:battle.id,winningTeams,teamScores:Object.fromEntries(teamScores),scores:Object.fromEntries(scores)};
  },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});}
  catch(error:any){if(error.message==="NOT_A_PARTICIPANT")return reply.code(403).send({error:error.message});if(error.message==="BATTLE_NOT_WAITING")return reply.code(409).send({error:error.message});if(error.code==="P2034")return reply.code(409).send({error:"BATTLE_STATE_CHANGED"});throw error;}
 });
 app.get<{Params:{battleId:string}}>("/api/battles/:battleId",async(request,reply)=>{const user=await getUser(request);const battle=await db.battleRoom.findUnique({where:{id:request.params.battleId},include:{participants:{include:{user:{select:{username:true,firstName:true,level:true}}}},results:{include:{participant:{include:{user:{select:{username:true,firstName:true}}}}},orderBy:[{roundNumber:"asc"},{createdAt:"asc"}]}}});if(!battle)return reply.code(404).send({error:"BATTLE_NOT_FOUND"});if(battle.isPrivate&&!battle.participants.some(p=>p.userId===user.id))return reply.code(403).send({error:"PRIVATE_BATTLE"});return battle;});
}
