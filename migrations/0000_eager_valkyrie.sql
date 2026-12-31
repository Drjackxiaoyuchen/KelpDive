CREATE TABLE `flags` (
	`report` text NOT NULL,
	`visitor` text NOT NULL,
	`created` integer NOT NULL,
	PRIMARY KEY(`report`, `visitor`),
	FOREIGN KEY (`report`) REFERENCES `reports`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `reports` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`nickname` text NOT NULL,
	`spot` text NOT NULL,
	`lat` real NOT NULL,
	`lon` real NOT NULL,
	`created` integer NOT NULL,
	`observed` integer NOT NULL,
	`activity` text NOT NULL,
	`visibility` real,
	`swell` real,
	`sea` text NOT NULL,
	`fish` text NOT NULL,
	`body` text NOT NULL,
	`photos` integer NOT NULL,
	`hidden` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE INDEX `reports_time` ON `reports` (`observed`);--> statement-breakpoint
CREATE INDEX `reports_place` ON `reports` (`spot`,`observed`);--> statement-breakpoint
CREATE INDEX `reports_user` ON `reports` (`owner`,`created`);