-- CreateEnum
CREATE TYPE "DeliveryMode" AS ENUM ('CHANNEL', 'THREAD', 'WEBSITE');

-- AlterTable
ALTER TABLE "GuildLink" ADD COLUMN     "deliveryMode" "DeliveryMode" NOT NULL DEFAULT 'CHANNEL',
ADD COLUMN     "threadParentId" TEXT,
ADD COLUMN     "channelNameTemplate" TEXT NOT NULL DEFAULT 'modmail-{number}',
ADD COLUMN     "closedNameTemplate" TEXT NOT NULL DEFAULT 'closed-{number}';
