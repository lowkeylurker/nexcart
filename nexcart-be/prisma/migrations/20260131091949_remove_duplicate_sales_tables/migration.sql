/*
  Warnings:

  - You are about to drop the `sales_cart_items` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `sales_carts` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `sales_order_items` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `sales_orders` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "sales_cart_items" DROP CONSTRAINT "sales_cart_items_cart_id_fkey";

-- DropForeignKey
ALTER TABLE "sales_order_items" DROP CONSTRAINT "sales_order_items_order_id_fkey";

-- DropTable
DROP TABLE "sales_cart_items";

-- DropTable
DROP TABLE "sales_carts";

-- DropTable
DROP TABLE "sales_order_items";

-- DropTable
DROP TABLE "sales_orders";

-- DropEnum
DROP TYPE "CartStatus";

-- DropEnum
DROP TYPE "SalesOrderStatus";

-- DropEnum
DROP TYPE "SalesPaymentStatus";
