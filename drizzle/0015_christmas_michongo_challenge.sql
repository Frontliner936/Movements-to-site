CREATE TABLE `gm_christmas_campaign_settings` (
  `id` int NOT NULL,
  `enabled` boolean NOT NULL DEFAULT true,
  `title` varchar(160) NOT NULL DEFAULT 'Christmas Michongo Spinning Challenge',
  `whatsapp_number` varchar(24) NOT NULL DEFAULT '255743738062',
  `updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `gm_christmas_campaign_settings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `gm_christmas_spins` (
  `id` int NOT NULL AUTO_INCREMENT,
  `reference` varchar(24) NOT NULL,
  `visitor_hash` varchar(64) NOT NULL,
  `prize_key` varchar(64) NOT NULL,
  `prize_label` varchar(180) NOT NULL,
  `outcome` enum('won','try_again') NOT NULL,
  `status` enum('pending','approved','rejected','delivered','not_applicable') NOT NULL DEFAULT 'pending',
  `created_at` timestamp NOT NULL DEFAULT (now()),
  `reviewed_at` timestamp NULL,
  `delivered_at` timestamp NULL,
  CONSTRAINT `gm_christmas_spins_id` PRIMARY KEY(`id`),
  CONSTRAINT `gm_christmas_spins_reference_unique` UNIQUE(`reference`),
  CONSTRAINT `gm_christmas_spins_visitor_unique` UNIQUE(`visitor_hash`)
);
