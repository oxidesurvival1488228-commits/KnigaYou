import type { FastifyInstance } from "fastify";
export async function registerTelegramBotRoutes(app:FastifyInstance){
 app.post("/api/telegram/webhook",async(request,reply)=>{
  const secret=process.env.TELEGRAM_WEBHOOK_SECRET;
  if(!secret||request.headers["x-telegram-bot-api-secret-token"]!==secret)return reply.code(403).send({ok:false});
  const token=process.env.TELEGRAM_BOT_TOKEN;if(!token)return reply.code(503).send({ok:false,error:"BOT_NOT_CONFIGURED"});
  const update=request.body as any;const message=update?.message;const chatId=message?.chat?.id;const text=String(message?.text??"").trim();
  if(!chatId||!text.startsWith("/"))return{ok:true,ignored:true};
  const command=(text.split(/\s/)[0]??"").split("@")[0]??"";
  const response=command==="/start"?"Welcome to GIFT BATTLE. Collect virtual gifts, open free daily cases and compete with friends. No deposits or cash wagering.":command==="/help"?"Commands: /start — open GIFT BATTLE; /help — show this message. All game modes are free-to-play.":"Open the GIFT BATTLE Mini App to continue.";
  const url=process.env.MINI_APP_URL;
  const payload:any={chat_id:chatId,text:response,disable_web_page_preview:true};
  if(url)payload.reply_markup={inline_keyboard:[[{text:"Open GIFT BATTLE",web_app:{url}}]]};
  const sent=await fetch("https://api.telegram.org/bot"+token+"/sendMessage",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(payload)});
  if(!sent.ok)request.log.error({status:sent.status},"Telegram Bot API sendMessage failed");
  return{ok:true};
 });
}
