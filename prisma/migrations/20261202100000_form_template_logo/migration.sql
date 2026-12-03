-- CreateEnum
CREATE TYPE "FormLogoMode" AS ENUM ('COMPANY', 'CUSTOM', 'NONE');

-- AlterTable
ALTER TABLE "FormTemplate" ADD COLUMN     "logoMode" "FormLogoMode" NOT NULL DEFAULT 'COMPANY',
ADD COLUMN     "logoPath" TEXT;
