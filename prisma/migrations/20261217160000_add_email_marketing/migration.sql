CREATE TABLE IF NOT EXISTS `marketing_contacts` (
    `id` VARCHAR(191) NOT NULL,
    `type` VARCHAR(20) NOT NULL DEFAULT 'PERSONA',
    `email` VARCHAR(191) NOT NULL,
    `companyName` VARCHAR(180) NULL,
    `contactName` VARCHAR(150) NOT NULL,
    `whatsapp` VARCHAR(40) NULL,
    `source` VARCHAR(30) NOT NULL DEFAULT 'MANUAL',
    `subscribed` BOOLEAN NOT NULL DEFAULT true,
    `unsubscribedAt` DATETIME(3) NULL,
    `unsubscribeToken` VARCHAR(120) NOT NULL,
    `notes` VARCHAR(500) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `marketing_contacts_email_key`(`email`),
    UNIQUE INDEX `marketing_contacts_unsubscribeToken_key`(`unsubscribeToken`),
    INDEX `marketing_contacts_type_subscribed_idx`(`type`, `subscribed`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `marketing_campaigns` (
    `id` VARCHAR(191) NOT NULL,
    `audience` VARCHAR(20) NOT NULL DEFAULT 'ALL',
    `subject` VARCHAR(200) NOT NULL,
    `preheader` VARCHAR(250) NULL,
    `designJson` JSON NOT NULL,
    `renderedHtml` LONGTEXT NOT NULL,
    `status` VARCHAR(30) NOT NULL DEFAULT 'ENVIADA',
    `totalTargeted` INTEGER NOT NULL DEFAULT 0,
    `sentCount` INTEGER NOT NULL DEFAULT 0,
    `failedCount` INTEGER NOT NULL DEFAULT 0,
    `skippedCount` INTEGER NOT NULL DEFAULT 0,
    `sentBy` VARCHAR(191) NULL,
    `sentAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),

    INDEX `marketing_campaigns_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
