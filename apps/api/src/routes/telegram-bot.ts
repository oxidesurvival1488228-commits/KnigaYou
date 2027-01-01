import type { FastifyInstance } from "fastify";
import { timingSafeEqual } from "node:crypto";
export async function registerTelegramBotRoutes(app:FastifyInstance){
 app.post("/api/telegram/webhook",async(request,reply)=>{
  const secret=process.env.TELEGRAM_WEBHOOK_SECRET;
  const header=request.headers["x-telegram-bot-api-secret-token"];const provided=Array.isArray(header)?header[0]??"":header??"";const left=Buffer.from(provided);const right=Buffer.from(secret??"");if(!secret||left.length!==right.length||!timingSafeEqual(left,right))return reply.code(403).send({ok:false});
  const token=process.env.TELEGRAM_BOT_TOKEN;if(!token)return reply.code(503).send({ok:false,error:"BOT_NOT_CONFIGURED"});
  const update=request.body as any;const message=update?.message;const chatId=message?.chat?.id;const text=String(message?.text??"").trim();
  if(!chatId||!text.startsWith("/"))return{ok:true,ignored:true};
  const command=(text.split(/\s/)[0]??"").split("@")[0]??"";
  const from=message?.from??{};const username=String(from.username??"").replace(/^@/,"").toLowerCase();const numericId=String(from.id??"");
  const configuredId=process.env.ADMIN_TELEGRAM_ID;const idMatches=process.env.NODE_ENV==="production"?(!!configuredId&&numericId===configuredId):(!configuredId||numericId===configuredId);const isAdmin=username===(process.env.ADMIN_TELEGRAM_USERNAME??"SingularityCode").replace(/^@/,"").toLowerCase()&&idMatches;
  let response="Open the GIFT BATTLE Mini App to continue.";let webUrl=process.env.MINI_APP_URL;let buttonText="Open GIFT BATTLE";
  if(command==="/start")response="Welcome to GIFT BATTLE. Collect virtual gifts, open free daily cases and compete with friends. No deposits or cash wagering.";
  else if(command==="/help")response="Commands: /start — open GIFT BATTLE; /help — show this message; /admin — private control panel for the authorized owner. All game modes are free-to-play.";
  else if(command==="/admin"){if(isAdmin&&process.env.ADMIN_APP_URL){response="Administrator identity verified. Open the private control center.";webUrl=process.env.ADMIN_APP_URL;buttonText="Open Admin Control";}else{response="Access denied. This command is reserved for the project owner.";webUrl=undefined;}}
  const payload:any={chat_id:chatId,text:response,disable_web_page_preview:true};
  if(webUrl)payload.reply_markup={inline_keyboard:[[{text:buttonText,web_app:{url:webUrl}}]]};
  const sent=await fetch("https://api.telegram.org/bot"+token+"/sendMessage",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(payload)});
  if(!sent.ok)request.log.error({status:sent.status},"Telegram Bot API sendMessage failed");
  return{ok:true};
 });
}
