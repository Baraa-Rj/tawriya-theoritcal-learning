-- CreateEnum
CREATE TYPE "ImageStorage" AS ENUM ('local', 'blob');

-- AlterTable
ALTER TABLE "QuestionBank" ADD COLUMN     "imageStorage" "ImageStorage" NOT NULL DEFAULT 'local';
