import type { FastifyInstance } from "fastify";
import { PrismaClient, Prisma } from "@prisma/client";
import { randomUUID } from "node:crypto";
import { requireSoleAdmin } from "../security/admin.js";
const db=new PrismaClient();
function actor(request:any){const u=request.telegramUser;return{actorTelegramId:BigInt(u.id),actorUsername:u.username??"SingularityCode",ip:request.ip};}
export async function registerAdminRoutes(app:FastifyInstance){
 app.get("/api/admin/session",{preHandler:requireSoleAdmin},async request=>({authorized:true,username:request.telegramUser?.username,telegramId:request.telegramUser?.id}));
 app.get("/api/admin/overview",{preHandler:requireSoleAdmin},async()=>{
  const[users,activeBattles,openedCases,virtualItems]=await Promise.all([db.user.count(),db.battleRoom.count({where:{status:{in:["WAITING","READY","RUNNING"]}}}),db.ledgerEntry.count({where:{event:"CASE_OPEN"}}),db.ownedItem.count({where:{status:"ACTIVE"}})]);
  return{users,activeBattles,openedCases,virtualItems,system:"operational"};
 });
 app.get<{Querystring:{limit?:string}}>("/api/admin/audit",{preHandler:requireSoleAdmin},async request=>{
  const take=Math.min(100,Math.max(1,Number(request.query.limit)||50));const[items,total]=await Promise.all([db.adminAuditLog.findMany({orderBy:{createdAt:"desc"},take}),db.adminAuditLog.count()]);
  return{items:items.map(x=>({...x,actorTelegramId:String(x.actorTelegramId)})),total};
 });
 app.get("/api/admin/cases",{preHandler:requireSoleAdmin},async()=>db.caseDefinition.findMany({orderBy:{id:"asc"}}));
 app.get("/api/admin/battles",{preHandler:requireSoleAdmin},async()=>{const rows=await db.battleRoom.findMany({include:{participants:{include:{user:{select:{username:true,telegramId:true}}}}},orderBy:{createdAt:"desc"},take:100});return rows.map(b=>({...b,participants:b.participants.map(p=>({...p,user:{...p.user,telegramId:String(p.user.telegramId)}}))}));});
 app.get("/api/admin/players",{preHandler:requireSoleAdmin},async()=>{const rows=await db.user.findMany({select:{id:true,telegramId:true,username:true,firstName:true,level:true,xp:true,isBanned:true,banReason:true,createdAt:true},orderBy:{createdAt:"desc"},take:100});return rows.map(x=>({...x,telegramId:String(x.telegramId)}));});
 app.get("/api/admin/inventory",{preHandler:requireSoleAdmin},async()=>db.ownedItem.groupBy({by:["definitionId","status"],_count:{_all:true},orderBy:{definitionId:"asc"}}));
 app.get("/api/admin/ledger",{preHandler:requireSoleAdmin},async()=>{const rows=await db.ledgerEntry.findMany({include:{user:{select:{username:true,telegramId:true}}},orderBy:{createdAt:"desc"},take:100});return rows.map(x=>({...x,user:{...x.user,telegramId:String(x.user.telegramId)}}));});
 app.post<{Params:{id:string};Body:{enabled?:boolean;name?:string;description?:string;drops?:{itemDefinitionId:string;weight:number}[]}}>("/api/admin/cases/:id/update",{preHandler:requireSoleAdmin},async(request,reply)=>{
  const before=await db.caseDefinition.findUnique({where:{id:request.params.id}});if(!before)return reply.code(404).send({error:"CASE_NOT_FOUND"});
  const body=request.body??{};if(body.enabled!==undefined&&typeof body.enabled!=="boolean")return reply.code(400).send({error:"INVALID_ENABLED"});
  if(body.name!==undefined&&(typeof body.name!=="string"||body.name.trim().length<2||body.name.length>60))return reply.code(400).send({error:"INVALID_NAME"});
  if(body.description!==undefined&&(typeof body.description!=="string"||body.description.length>240))return reply.code(400).send({error:"INVALID_DESCRIPTION"});
  if(body.drops!==undefined){if(!Array.isArray(body.drops)||body.drops.length<2||body.drops.length>50||body.drops.some(d=>!d.itemDefinitionId||!Number.isSafeInteger(d.weight)||d.weight<1)||body.drops.reduce((n,d)=>n+d.weight,0)>1_000_000)return reply.code(400).send({error:"INVALID_DROP_TABLE"});const ids=body.drops.map(d=>d.itemDefinitionId);const defs=await db.itemDefinition.findMany({where:{id:{in:ids},enabled:true,assetClass:"VIRTUAL"}});if(defs.length!==new Set(ids).size)return reply.code(400).send({error:"INVALID_DROP_ITEM"});}
  const updated=await db.$transaction(async tx=>{const row=await tx.caseDefinition.update({where:{id:before.id},data:{...(body.enabled!==undefined?{enabled:body.enabled}:{}),...(body.name!==undefined?{name:body.name.trim()}:{}),...(body.description!==undefined?{description:body.description}:{}),...(body.drops!==undefined?{drops:body.drops as Prisma.InputJsonValue,oddsVersion:{increment:1}}:{})}});await tx.adminAuditLog.create({data:{...actor(request),action:"CASE_UPDATED",targetType:"CASE",targetId:row.id,before:{enabled:before.enabled,oddsVersion:before.oddsVersion},after:{enabled:row.enabled,oddsVersion:row.oddsVersion}}});return row;});return updated;
 });
 app.post<{Params:{id:string};Body:{reason?:string}}>("/api/admin/players/:id/ban",{preHandler:requireSoleAdmin},async(request,reply)=>{
  const before=await db.user.findUnique({where:{id:request.params.id}});if(!before)return reply.code(404).send({error:"PLAYER_NOT_FOUND"});if(String(before.telegramId)===process.env.ADMIN_TELEGRAM_ID||(before.username??"").toLowerCase()===(process.env.ADMIN_TELEGRAM_USERNAME??"SingularityCode").replace(/^@/,"").toLowerCase())return reply.code(403).send({error:"CANNOT_BAN_SOLE_ADMIN"});
  const reason=(request.body?.reason??"Administrative moderation").trim().slice(0,240);
  const updated=await db.$transaction(async tx=>{const row=await tx.user.update({where:{id:before.id},data:{isBanned:true,banReason:reason,bannedAt:new Date()}});await tx.adminAuditLog.create({data:{...actor(request),action:"PLAYER_BANNED",targetType:"USER",targetId:row.id,before:{isBanned:before.isBanned},after:{isBanned:true,reason}}});return row;});return{success:true,isBanned:updated.isBanned};
 });
 app.post<{Params:{id:string}}>("/api/admin/players/:id/unban",{preHandler:requireSoleAdmin},async(request,reply)=>{
  const before=await db.user.findUnique({where:{id:request.params.id}});if(!before)return reply.code(404).send({error:"PLAYER_NOT_FOUND"});
  const updated=await db.$transaction(async tx=>{const row=await tx.user.update({where:{id:before.id},data:{isBanned:false,banReason:null,bannedAt:null}});await tx.adminAuditLog.create({data:{...actor(request),action:"PLAYER_UNBANNED",targetType:"USER",targetId:row.id,before:{isBanned:before.isBanned},after:{isBanned:false}}});return row;});return{success:true,isBanned:updated.isBanned};
 });
 app.post<{Body:{userId:string;itemDefinitionId:string;reason:string}}>("/api/admin/inventory/grant",{preHandler:requireSoleAdmin},async(request,reply)=>{
  const{userId,itemDefinitionId,reason}=request.body??{};if(!userId||!itemDefinitionId||!reason?.trim())return reply.code(400).send({error:"INVALID_GRANT"});
  const[user,definition]=await Promise.all([db.user.findUnique({where:{id:userId}}),db.itemDefinition.findUnique({where:{id:itemDefinitionId,enabled:true,assetClass:"VIRTUAL"}})]);if(!user||!definition)return reply.code(404).send({error:"PLAYER_OR_ITEM_NOT_FOUND"});
  const item=await db.$transaction(async tx=>{const created=await tx.ownedItem.create({data:{ownerId:user.id,definitionId:definition.id,origin:"admin-grant"},include:{definition:true}});await tx.ledgerEntry.create({data:{userId:user.id,event:"ADMIN_ADJUSTMENT",itemInstanceId:created.id,idempotencyKey:"admin-grant:"+randomUUID(),metadata:{reason:reason.trim().slice(0,240)}}});await tx.adminAuditLog.create({data:{...actor(request),action:"ITEM_GRANTED",targetType:"USER",targetId:user.id,before:{},after:{itemInstanceId:created.id,definitionId:definition.id,reason:reason.trim().slice(0,240)}}});return created;});return{success:true,item};
 });
 app.post<{Params:{id:string}}>("/api/admin/battles/:id/cancel",{preHandler:requireSoleAdmin},async(request,reply)=>{
  const before=await db.battleRoom.findUnique({where:{id:request.params.id}});if(!before)return reply.code(404).send({error:"BATTLE_NOT_FOUND"});if(before.status!=="WAITING")return reply.code(409).send({error:"BATTLE_ALREADY_STARTED"});
  const updated=await db.$transaction(async tx=>{const row=await tx.battleRoom.update({where:{id:before.id},data:{status:"CANCELLED"}});await tx.adminAuditLog.create({data:{...actor(request),action:"BATTLE_CANCELLED",targetType:"BATTLE",targetId:row.id,before:{status:before.status},after:{status:row.status}}});return row;});return{success:true,status:updated.status};
 });
}
