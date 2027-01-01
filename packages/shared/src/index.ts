export type AssetClass = "VIRTUAL" | "TELEGRAM_GIFT";
export type Rarity = "common" | "uncommon" | "rare" | "epic" | "legendary" | "mythic";
export type ItemRarity = Uppercase<Rarity>;
export interface CaseOdds { itemDefinitionId:string; name:string; weight:number; percent:number; }
export interface CaseSummary { id:string; name:string; description:string; imageUrl:string; rarity:Rarity; freeOpensAvailable:number; itemCount:number; isFeatured:boolean; oddsVersion?:number; odds?:CaseOdds[]; }
export interface ItemDefinition { id:string; name:string; description:string; assetClass:AssetClass; rarity:ItemRarity; imageUrl:string|null; score:number; }
export interface HealthResponse { status:"ok"; service:"gift-battle-api"; version:string; }
