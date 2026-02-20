-- AlterTable
ALTER TABLE "users" ADD COLUMN     "notification_preferences" JSONB NOT NULL DEFAULT '{"email":true,"push":true,"promotional":false}';
