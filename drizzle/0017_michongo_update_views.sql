CREATE TABLE `gm_michongo_update_views` (
  `id` int NOT NULL AUTO_INCREMENT,
  `update_id` int NOT NULL,
  `visitor_hash` varchar(64) NOT NULL,
  `view_count` int NOT NULL DEFAULT 1,
  `first_viewed_at` timestamp NOT NULL DEFAULT (now()),
  `last_viewed_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `gm_michongo_update_views_id` PRIMARY KEY(`id`),
  CONSTRAINT `gm_michongo_update_views_update_fk` FOREIGN KEY (`update_id`) REFERENCES `gm_michongo_updates` (`id`) ON DELETE CASCADE,
  CONSTRAINT `gm_michongo_update_viewer_unique` UNIQUE(`update_id`,`visitor_hash`),
  INDEX `gm_michongo_update_views_update` (`update_id`)
);
