import { PrismaClient, AssetClass, Rarity } from "@prisma/client";
const prisma = new PrismaClient();
const items = [
 {id:"paper_plane",name:"Paper Plane",description:"A little beginning.",assetClass:AssetClass.VIRTUAL,rarity:Rarity.COMMON,score:10,imageUrl:"",},
 {id:"blue_star",name:"Blue Star",description:"A bright collectible.",assetClass:AssetClass.VIRTUAL,rarity:Rarity.UNCOMMON,score:25,imageUrl:"",},
 {id:"golden_key",name:"Golden Key",description:"A rare virtual keepsake.",assetClass:AssetClass.VIRTUAL,rarity:Rarity.RARE,score:60,imageUrl:"",},
 {id:"neon_crown",name:"Neon Crown",description:"A coveted collector piece.",assetClass:AssetClass.VIRTUAL,rarity:Rarity.EPIC,score:140,imageUrl:"",},
 {id:"royal_dragon",name:"Royal Dragon",description:"A legendary virtual collectible.",assetClass:AssetClass.VIRTUAL,rarity:Rarity.LEGENDARY,score:320,imageUrl:"",},
 {id:"singularity",name:"Singularity",description:"A mythic collection highlight.",assetClass:AssetClass.VIRTUAL,rarity:Rarity.MYTHIC,score:800,imageUrl:"",}
];
const cases = [
 {id:"starter",name:"First Contact",description:"A first look into the collection.",imageUrl:"",drops:[{itemDefinitionId:"paper_plane",weight:60},{itemDefinitionId:"blue_star",weight:28},{itemDefinitionId:"golden_key",weight:10},{itemDefinitionId:"neon_crown",weight:2}]},
 {id:"neon",name:"Neon Pulse",description:"Bright finds from the digital night.",imageUrl:"",drops:[{itemDefinitionId:"blue_star",weight:55},{itemDefinitionId:"golden_key",weight:30},{itemDefinitionId:"neon_crown",weight:13},{itemDefinitionId:"royal_dragon",weight:2}]},
 {id:"royal",name:"Royal Vault",description:"A vault of virtual treasures.",imageUrl:"",drops:[{itemDefinitionId:"golden_key",weight:55},{itemDefinitionId:"neon_crown",weight:30},{itemDefinitionId:"royal_dragon",weight:14},{itemDefinitionId:"singularity",weight:1}]}
];
async function main(){
 for(const item of items) await prisma.itemDefinition.upsert({where:{id:item.id},create:item,update:{name:item.name,description:item.description,rarity:item.rarity,score:item.score,imageUrl:item.imageUrl,enabled:true}});
 for(const c of cases) await prisma.caseDefinition.upsert({where:{id:c.id},create:{...c,drops:c.drops,enabled:true},update:{name:c.name,description:c.description,drops:c.drops,enabled:true}});
}
main().finally(()=>prisma.$disconnect());
