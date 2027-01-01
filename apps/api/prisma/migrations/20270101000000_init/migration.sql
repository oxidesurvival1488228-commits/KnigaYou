CREATE TYPE "AssetClass" AS ENUM ('VIRTUAL', 'TELEGRAM_GIFT');
CREATE TYPE "Rarity" AS ENUM ('COMMON', 'UNCOMMON', 'RARE', 'EPIC', 'LEGENDARY', 'MYTHIC');
CREATE TYPE "ItemStatus" AS ENUM ('ACTIVE', 'LOCKED', 'CONSUMED');
CREATE TYPE "LedgerEventType" AS ENUM ('GRANT', 'CASE_OPEN', 'UPGRADE', 'CONTRACT', 'TRADE_IN', 'TRADE_OUT', 'BATTLE_REWARD', 'ADMIN_ADJUSTMENT');
CREATE TYPE "BattleStatus" AS ENUM ('WAITING', 'READY', 'RUNNING', 'FINISHED', 'CANCELLED');

CREATE TABLE "User" (
  "id" TEXT NOT NULL,
  "telegramId" BIGINT NOT NULL,
  "username" TEXT,
  "firstName" TEXT,
  "photoUrl" TEXT,
  "xp" INTEGER NOT NULL DEFAULT 0,
  "isBanned" BOOLEAN NOT NULL DEFAULT false,
  "banReason" TEXT,
  "bannedAt" TIMESTAMP(3),
  "level" INTEGER NOT NULL DEFAULT 1,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "ItemDefinition" (
  "id" TEXT NOT NULL,
  "version" INTEGER NOT NULL DEFAULT 1,
  "name" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "assetClass" "AssetClass" NOT NULL,
  "rarity" "Rarity" NOT NULL,
  "imageUrl" TEXT,
  "score" INTEGER NOT NULL DEFAULT 0,
  "enabled" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ItemDefinition_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "OwnedItem" (
  "id" TEXT NOT NULL,
  "ownerId" TEXT NOT NULL,
  "definitionId" TEXT NOT NULL,
  "status" "ItemStatus" NOT NULL DEFAULT 'ACTIVE',
  "origin" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "OwnedItem_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "LedgerEntry" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "event" "LedgerEventType" NOT NULL,
  "itemInstanceId" TEXT,
  "idempotencyKey" TEXT NOT NULL,
  "metadata" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "LedgerEntry_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "AdminAuditLog" (
  "id" TEXT NOT NULL,
  "actorTelegramId" BIGINT NOT NULL,
  "actorUsername" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "targetType" TEXT NOT NULL,
  "targetId" TEXT,
  "before" JSONB,
  "after" JSONB,
  "ip" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AdminAuditLog_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "CaseDefinition" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "imageUrl" TEXT,
  "enabled" BOOLEAN NOT NULL DEFAULT false,
  "oddsVersion" INTEGER NOT NULL DEFAULT 1,
  "drops" JSONB NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CaseDefinition_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "FreeRewardClaim" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "rewardKey" TEXT NOT NULL,
  "claimedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "FreeRewardClaim_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "BattleRoom" (
  "id" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "ownerId" TEXT NOT NULL,
  "status" "BattleStatus" NOT NULL DEFAULT 'WAITING',
  "mode" TEXT NOT NULL DEFAULT '1v1',
  "rounds" INTEGER NOT NULL DEFAULT 3,
  "isPrivate" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "BattleRoom_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "BattleParticipant" (
  "id" TEXT NOT NULL,
  "battleId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "ready" BOOLEAN NOT NULL DEFAULT false,
  "team" INTEGER,
  "totalScore" INTEGER NOT NULL DEFAULT 0,
  "isWinner" BOOLEAN NOT NULL DEFAULT false,
  "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "BattleParticipant_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "BattleRound" (
  "id" TEXT NOT NULL,
  "battleId" TEXT NOT NULL,
  "participantId" TEXT NOT NULL,
  "roundNumber" INTEGER NOT NULL,
  "itemDefinitionId" TEXT NOT NULL,
  "score" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "BattleRound_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "User_telegramId_key" ON "User"("telegramId");
CREATE INDEX "OwnedItem_ownerId_status_idx" ON "OwnedItem"("ownerId", "status");
CREATE INDEX "OwnedItem_definitionId_idx" ON "OwnedItem"("definitionId");
CREATE UNIQUE INDEX "LedgerEntry_idempotencyKey_key" ON "LedgerEntry"("idempotencyKey");
CREATE INDEX "LedgerEntry_userId_createdAt_idx" ON "LedgerEntry"("userId", "createdAt");
CREATE INDEX "AdminAuditLog_actorTelegramId_createdAt_idx" ON "AdminAuditLog"("actorTelegramId", "createdAt");
CREATE UNIQUE INDEX "FreeRewardClaim_userId_rewardKey_key" ON "FreeRewardClaim"("userId", "rewardKey");
CREATE UNIQUE INDEX "BattleRoom_code_key" ON "BattleRoom"("code");
CREATE INDEX "BattleRoom_status_createdAt_idx" ON "BattleRoom"("status", "createdAt");
CREATE UNIQUE INDEX "BattleParticipant_battleId_userId_key" ON "BattleParticipant"("battleId", "userId");
CREATE INDEX "BattleParticipant_userId_joinedAt_idx" ON "BattleParticipant"("userId", "joinedAt");
CREATE UNIQUE INDEX "BattleRound_participantId_roundNumber_key" ON "BattleRound"("participantId", "roundNumber");
CREATE INDEX "BattleRound_battleId_roundNumber_idx" ON "BattleRound"("battleId", "roundNumber");

ALTER TABLE "OwnedItem" ADD CONSTRAINT "OwnedItem_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "OwnedItem" ADD CONSTRAINT "OwnedItem_definitionId_fkey" FOREIGN KEY ("definitionId") REFERENCES "ItemDefinition"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "LedgerEntry" ADD CONSTRAINT "LedgerEntry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "BattleRoom" ADD CONSTRAINT "BattleRoom_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "BattleParticipant" ADD CONSTRAINT "BattleParticipant_battleId_fkey" FOREIGN KEY ("battleId") REFERENCES "BattleRoom"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "BattleParticipant" ADD CONSTRAINT "BattleParticipant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "BattleRound" ADD CONSTRAINT "BattleRound_battleId_fkey" FOREIGN KEY ("battleId") REFERENCES "BattleRoom"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "BattleRound" ADD CONSTRAINT "BattleRound_participantId_fkey" FOREIGN KEY ("participantId") REFERENCES "BattleParticipant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
