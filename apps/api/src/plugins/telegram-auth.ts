import type { FastifyInstance } from "fastify";
import { PrismaClient } from "@prisma/client";
import { verifyTelegramInitData, type TelegramUser } from "../security/telegram.js";
declare module "fastify" { interface FastifyRequest { telegramUser?:TelegramUser } }
const db=new PrismaClient();
export async function registerTelegramAuth(app:FastifyInstance){
 app.addHook("preHandler",async(request,reply)=>{
  if(request.url==="/api/health"||request.url==="/api"||request.url.startsWith("/api/catalog/")||request.url==="/api/telegram/webhook")return;
  const header=request.headers["x-telegram-init-data"];const initData=Array.isArray(header)?header[0]:header;
  if(!initData){if(process.env.NODE_ENV!=="production"&&process.env.DEV_AUTH_BYPASS==="true"){request.telegramUser={id:1,username:"SingularityCode",first_name:"Local Admin"};return;}return reply.code(401).send({error:"UNAUTHORIZED",message:"Open this app through Telegram."});}
  let verified:TelegramUser;try{verified=verifyTelegramInitData(initData,process.env.TELEGRAM_BOT_TOKEN??"");request.telegramUser=verified;}
  catch{return reply.code(401).send({error:"UNAUTHORIZED",message:"Telegram session is invalid or expired."});}
  const known=await db.user.findUnique({where:{telegramId:BigInt(verified.id)},select:{isBanned:true,banReason:true}});
  if(known?.isBanned)return reply.code(403).send({error:"ACCOUNT_BANNED",message:known.banReason??"This account is suspended."});
 });
}
