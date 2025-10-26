/*
  Warnings:

  - A unique constraint covering the columns `[name]` on the table `Country` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE `country` MODIFY `currency_code` VARCHAR(191) NULL,
    MODIFY `exchange_rate` FLOAT NULL,
    MODIFY `estimated_gdp` FLOAT NULL;

-- CreateIndex
CREATE UNIQUE INDEX `Country_name_key` ON `Country`(`name`);
