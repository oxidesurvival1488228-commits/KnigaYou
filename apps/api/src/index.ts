import "dotenv/config";
import Fastify from "fastify";
import cors from "@fastify/cors";
import { registerTelegramAuth } from "./plugins/telegram-auth.js";
import { registerAdminRoutes } from "./routes/admin.js";
import { registerGameRoutes } from "./routes/game.js";
import { registerTelegramBotRoutes } from "./routes/telegram-bot.js";
const app=Fastify({logger:true,bodyLimit:32*1024});
const allowedOrigins=[process.env.WEB_ORIGIN,process.env.ADMIN_ORIGIN].filter((value):value is string=>Boolean(value));
await app.register(cors,{origin:process.env.NODE_ENV==="production"?allowedOrigins:true,allowedHeaders:["Content-Type","x-telegram-init-data","x-telegram-bot-api-secret-token"],methods:["GET","POST","OPTIONS"]});
await registerTelegramAuth(app);
app.get("/api/health",async()=>({status:"ok",service:"gift-battle-api",version:"0.4.0",database:process.env.DATABASE_URL?"configured":"missing"}));
app.get("/api",async()=>({name:"GIFT BATTLE API",version:"0.4.0"}));
await registerTelegramBotRoutes(app);
await registerGameRoutes(app);
await registerAdminRoutes(app);
try{await app.listen({port:Number(process.env.PORT??4000),host:process.env.HOST??"0.0.0.0"});}
catch(error){app.log.error(error);process.exit(1);}
