import type { FastifyInstance } from "fastify";
import { requireSoleAdmin } from "../security/admin.js";
export async function registerAdminRoutes(app:FastifyInstance){
 app.get("/api/admin/session",{preHandler:requireSoleAdmin},async request=>({authorized:true,username:request.telegramUser?.username,telegramId:request.telegramUser?.id}));
 app.get("/api/admin/overview",{preHandler:requireSoleAdmin},async()=>({users:0,activeBattles:0,openedCases:0,virtualItems:0,system:"operational",note:"Connect PostgreSQL services to populate live metrics."}));
 app.get("/api/admin/audit",{preHandler:requireSoleAdmin},async()=>({items:[],total:0}));
 app.post<{Body:{action:string;targetId?:string;payload?:unknown}}>("/api/admin/actions",{preHandler:requireSoleAdmin},async(request,reply)=>{
  const allowed=new Set(["PAUSE_CASES","RESUME_CASES","PAUSE_BATTLES","RESUME_BATTLES","ANNOUNCEMENT_DRAFT"]);
  if(!allowed.has(request.body?.action)) return reply.code(400).send({error:"INVALID_ACTION"});
  // Mutating production actions are intentionally disabled until the persistent audit service is wired.
  return reply.code(501).send({error:"NOT_IMPLEMENTED",message:"Action is not enabled until its transactional audit handler is installed."});
 });
}
