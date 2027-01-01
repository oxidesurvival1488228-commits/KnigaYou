import Fastify from "fastify";
import cors from "@fastify/cors";
import type { CaseSummary, HealthResponse } from "@gift-battle/shared";
import { registerTelegramAuth } from "./plugins/telegram-auth.js";
import { registerAdminRoutes } from "./routes/admin.js";
const app = Fastify({ logger: true });
const cases: CaseSummary[] = [
 { id:"starter", name:"First Contact", description:"A first look into the collection.", imageUrl:"", rarity:"common", freeOpensAvailable:1, itemCount:8, isFeatured:true },
 { id:"neon", name:"Neon Pulse", description:"Bright finds from the digital night.", imageUrl:"", rarity:"rare", freeOpensAvailable:0, itemCount:12, isFeatured:true },
 { id:"royal", name:"Royal Vault", description:"A premium-themed virtual collection.", imageUrl:"", rarity:"epic", freeOpensAvailable:0, itemCount:16, isFeatured:false }
];
await app.register(cors, { origin: process.env.NODE_ENV === "production" ? (process.env.WEB_ORIGIN ?? false) : true, allowedHeaders:["Content-Type","x-telegram-init-data"] });
await registerTelegramAuth(app);
app.get<{Reply:HealthResponse}>("/api/health", async () => ({ status:"ok", service:"gift-battle-api", version:"0.2.0" }));
app.get<{Reply:CaseSummary[]}>("/api/catalog/cases", async () => cases);
app.get("/api", async () => ({ name:"GIFT BATTLE API", version:"0.2.0" }));
await registerAdminRoutes(app);
try { await app.listen({ port:Number(process.env.PORT ?? 4000), host:process.env.HOST ?? "0.0.0.0" }); }
catch (error) { app.log.error(error); process.exit(1); }
