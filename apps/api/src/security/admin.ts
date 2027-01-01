import type { FastifyRequest, FastifyReply } from "fastify";
import type { TelegramUser } from "./telegram.js";
export function isSoleAdmin(user:TelegramUser):boolean {
 const allowedUsername=(process.env.ADMIN_TELEGRAM_USERNAME??"SingularityCode").replace(/^@/,"").toLowerCase();
 const configuredId=process.env.ADMIN_TELEGRAM_ID;
 // Production must pin the immutable numeric Telegram ID as well as the requested username.
 if(process.env.NODE_ENV==="production"&&!configuredId) return false;
 return (user.username??"").toLowerCase()===allowedUsername && (!configuredId || String(user.id)===configuredId);
}
export async function requireSoleAdmin(request:FastifyRequest,reply:FastifyReply){
 const user=(request as FastifyRequest & {telegramUser?:TelegramUser}).telegramUser;
 if(!user||!isSoleAdmin(user)) return reply.code(403).send({error:"FORBIDDEN",message:"Admin access is restricted."});
}
