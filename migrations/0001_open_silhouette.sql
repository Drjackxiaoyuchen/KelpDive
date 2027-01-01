CREATE TABLE `rate_salts` (
	`day` integer PRIMARY KEY NOT NULL,
	`salt` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `saved_dives` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`spot` text NOT NULL,
	`observed` integer NOT NULL,
	`activity` text NOT NULL,
	`visibility` real,
	`sea` text NOT NULL,
	`swell` real,
	`fish` text NOT NULL,
	`body` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `dives_owner` ON `saved_dives` (`owner`,`observed`);--> statement-breakpoint
ALTER TABLE `reports` ADD `guest` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `reports` ADD `reviewer` text;--> statement-breakpoint
ALTER TABLE `reports` ADD `reviewed` integer;--> statement-breakpoint
CREATE INDEX `reports_queue` ON `reports` (`hidden`,`created`);--> statement-breakpoint
CREATE INDEX `review_rate` ON `reports` (`reviewer`,`reviewed`);