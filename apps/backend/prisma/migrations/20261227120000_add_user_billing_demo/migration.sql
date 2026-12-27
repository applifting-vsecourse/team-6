-- CreateEnum
CREATE TYPE "billing_demo" AS ENUM ('NONE', 'ACTIVE', 'CANCELLED', 'PAYMENT_FAILED');

-- AlterTable
ALTER TABLE "user" ADD COLUMN     "billingDemo" "billing_demo";
