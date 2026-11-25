-- AlterEnum
BEGIN;
CREATE TYPE "Role_new" AS ENUM ('BUYER', 'ADMIN');
ALTER TABLE "users" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "users" ALTER COLUMN "role" TYPE "Role_new" USING ("role"::text::"Role_new");
ALTER TYPE "Role" RENAME TO "Role_old";
ALTER TYPE "Role_new" RENAME TO "Role";
DROP TYPE "Role_old";
ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'BUYER';
COMMIT;

-- DropForeignKey
ALTER TABLE "coupons" DROP CONSTRAINT "coupons_seller_id_fkey";

-- DropForeignKey
ALTER TABLE "orders" DROP CONSTRAINT "orders_seller_id_fkey";

-- DropForeignKey
ALTER TABLE "products" DROP CONSTRAINT "products_seller_id_fkey";

-- DropForeignKey
ALTER TABLE "shops" DROP CONSTRAINT "shops_seller_id_fkey";

-- DropForeignKey
ALTER TABLE "sellers" DROP CONSTRAINT "sellers_user_id_fkey";

-- DropForeignKey
ALTER TABLE "video_reviews" DROP CONSTRAINT "video_reviews_user_id_fkey";

-- DropForeignKey
ALTER TABLE "video_reviews" DROP CONSTRAINT "video_reviews_product_id_fkey";

-- DropForeignKey
ALTER TABLE "comments" DROP CONSTRAINT "comments_user_id_fkey";

-- DropForeignKey
ALTER TABLE "comments" DROP CONSTRAINT "comments_parent_id_fkey";

-- DropForeignKey
ALTER TABLE "comments" DROP CONSTRAINT "comment_video_review_fk";

-- DropForeignKey
ALTER TABLE "reactions" DROP CONSTRAINT "reactions_user_id_fkey";

-- DropIndex
DROP INDEX "orders_seller_id_idx";

-- DropIndex
DROP INDEX "products_seller_id_idx";

-- DropIndex
DROP INDEX "shops_seller_id_idx";

-- AlterTable
ALTER TABLE "coupons" DROP COLUMN "seller_id";

-- AlterTable
ALTER TABLE "orders" DROP COLUMN "seller_id",
ADD COLUMN     "idempotency_key" TEXT;

-- AlterTable
ALTER TABLE "products" DROP COLUMN "seller_id";

-- AlterTable
ALTER TABLE "shops" DROP COLUMN "seller_id",
ADD COLUMN     "description" TEXT,
ADD COLUMN     "logo_url" TEXT,
ADD COLUMN     "name" TEXT NOT NULL DEFAULT 'NexCart Badminton',
ALTER COLUMN "status" SET DEFAULT 'ACTIVE';

-- DropTable
DROP TABLE "sellers";

-- DropTable
DROP TABLE "video_reviews";

-- DropTable
DROP TABLE "comments";

-- DropTable
DROP TABLE "reactions";

-- DropEnum
DROP TYPE "VideoReviewStatus";

-- DropEnum
DROP TYPE "CommentTargetType";

-- DropEnum
DROP TYPE "ReactionTargetType";

-- DropEnum
DROP TYPE "ReactionType";

-- CreateIndex
CREATE UNIQUE INDEX "orders_idempotency_key_key" ON "orders"("idempotency_key");

