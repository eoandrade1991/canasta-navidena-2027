-- AlterTable
ALTER TABLE `recipecampaign` ADD COLUMN `source` VARCHAR(30) NOT NULL DEFAULT 'MANUAL';

-- CreateTable
CREATE TABLE `FallbackRecipe` (
    `id` VARCHAR(191) NOT NULL,
    `title` VARCHAR(200) NOT NULL,
    `intro` TEXT NOT NULL,
    `ingredientsJson` JSON NOT NULL,
    `stepsJson` JSON NOT NULL,
    `chefTip` TEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `FallbackRecipe_title_key`(`title`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
