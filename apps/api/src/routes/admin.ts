import type { FastifyInstance } from "fastify";
import { PrismaClient } from "@prisma/client";
import { requireSoleAdmin } from "../security/admin.js";
const db=new PrismaClient();
export async function registerAdminRoutes(app:FastifyInstance){
 app.get("/api/admin/session",{preHandler:requireSoleAdmin},async request=>({authorized:true,username:request.telegramUser?.username,telegramId:request.telegramUser?.id}));
 app.get("/api/admin/overview",{preHandler:requireSoleAdmin},async()=>{
  const [users,activeBattles,openedCases,virtualItems]=await Promise.all([db.user.count(),db.battleRoom.count({where:{status:{in:["WAITING","READY","RUNNING"]}}}),db.ledgerEntry.count({where:{event:"CASE_OPEN"}}),db.ownedItem.count({where:{status:"ACTIVE"}})]);
  return{users,activeBattles,openedCases,virtualItems,system:"operational"};
 });
 app.get<{Querystring:{limit?:string}}>("/api/admin/audit",{preHandler:requireSoleAdmin},async request=>{
  const take=Math.min(100,Math.max(1,Number(request.query.limit)||50));const[items,total]=await Promise.all([db.adminAuditLog.findMany({orderBy:{createdAt:"desc"},take}),db.adminAuditLog.count()]);
  return{items:items.map(x=>({...x,actorTelegramId:String(x.actorTelegramId)})),total};
 });
 app.get("/api/admin/cases",{preHandler:requireSoleAdmin},async()=>db.caseDefinition.findMany({orderBy:{id:"asc"}}));
 app.get("/api/admin/battles",{preHandler:requireSoleAdmin},async()=>{const rows=await db.battleRoom.findMany({include:{participants:{include:{user:{select:{username:true,telegramId:true}}}}},orderBy:{createdAt:"desc"},take:100});return rows.map(b=>({...b,participants:b.participants.map(p=>({...p,user:{...p.user,telegramId:String(p.user.telegramId)}}))}));});
 app.get("/api/admin/players",{preHandler:requireSoleAdmin},async()=>{const rows=await db.user.findMany({select:{id:true,telegramId:true,username:true,firstName:true,level:true,xp:true,createdAt:true},orderBy:{createdAt:"desc"},take:100});return rows.map(x=>({...x,telegramId:String(x.telegramId)}));});
 app.get("/api/admin/inventory",{preHandler:requireSoleAdmin},async()=>db.ownedItem.groupBy({by:["definitionId","status"],_count:{_all:true},orderBy:{definitionId:"asc"}}));
 app.get("/api/admin/ledger",{preHandler:requireSoleAdmin},async()=>{const rows=await db.ledgerEntry.findMany({include:{user:{select:{username:true,telegramId:true}}},orderBy:{createdAt:"desc"},take:100});return rows.map(x=>({...x,user:{...x.user,telegramId:String(x.user.telegramId)}}));});
 app.post<{Body:{action:string;targetId?:string;payload?:unknown}}>("/api/admin/actions",{preHandler:requireSoleAdmin},async(_request,reply)=>reply.code(400).send({error:"UNSUPPORTED_ACTION",message:"This action has no audited transactional implementation yet. No changes were made."}));
}
