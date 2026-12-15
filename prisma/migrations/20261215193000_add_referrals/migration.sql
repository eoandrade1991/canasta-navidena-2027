CREATE TABLE IF NOT EXISTS `referral_codes` (
    `userId` VARCHAR(191) NOT NULL,
    `code` VARCHAR(32) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `referral_codes_code_key`(`code`),
    PRIMARY KEY (`userId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `referrals` (
    `id` VARCHAR(191) NOT NULL,
    `referrerUserId` VARCHAR(191) NOT NULL,
    `referredUserId` VARCHAR(191) NOT NULL,
    `firstSubscriptionId` VARCHAR(191) NOT NULL,
    `codeUsed` VARCHAR(32) NOT NULL,
    `rewardItem` VARCHAR(120) NOT NULL DEFAULT '1 Pollo navideño',
    `rewardDeliveredAt` DATETIME(3) NULL,
    `deliveredBy` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `referrals_referredUserId_key`(`referredUserId`),
    UNIQUE INDEX `referrals_firstSubscriptionId_key`(`firstSubscriptionId`),
    INDEX `referrals_referrerUserId_idx`(`referrerUserId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
