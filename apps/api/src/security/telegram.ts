import { createHmac, timingSafeEqual } from "node:crypto";
export interface TelegramUser { id:number; username?:string; first_name?:string; photo_url?:string }
export function verifyTelegramInitData(initData:string,botToken:string,maxAgeSeconds=3600):TelegramUser {
 if(!initData||!botToken) throw new Error("Telegram authentication is not configured");
 const p=new URLSearchParams(initData); const hash=p.get("hash"); if(!hash) throw new Error("Missing Telegram signature"); p.delete("hash");
 const check=[...p.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>`${k}=${v}`).join("\n");
 const secret=createHmac("sha256","WebAppData").update(botToken).digest(); const expected=createHmac("sha256",secret).update(check).digest();
 let actual:Buffer; try { actual=Buffer.from(hash,"hex"); } catch { throw new Error("Invalid Telegram signature"); }
 if(actual.length!==expected.length||!timingSafeEqual(actual,expected)) throw new Error("Invalid Telegram signature");
 const authDate=Number(p.get("auth_date")); if(!Number.isFinite(authDate)||Math.floor(Date.now()/1000)-authDate>maxAgeSeconds||authDate>Math.floor(Date.now()/1000)+30) throw new Error("Expired Telegram session");
 const raw=p.get("user"); if(!raw) throw new Error("Missing Telegram user"); const user=JSON.parse(raw) as TelegramUser; if(!Number.isSafeInteger(user.id)||user.id<=0) throw new Error("Invalid Telegram user"); return user;
}
