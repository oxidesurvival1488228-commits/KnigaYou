export type AssetClass = "VIRTUAL" | "TELEGRAM_GIFT";
export type Rarity = "common" | "uncommon" | "rare" | "epic" | "legendary" | "mythic";
export interface CaseSummary { id: string; name: string; description: string; imageUrl: string; rarity: Rarity; freeOpensAvailable: number; itemCount: number; isFeatured: boolean; }
export interface ItemDefinition { id: string; name: string; assetClass: AssetClass; rarity: Rarity; imageUrl: string; estimatedScore: number; }
export interface HealthResponse { status: "ok"; service: "gift-battle-api"; version: string; }
