CREATE TABLE `buddy_trips` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`created` integer NOT NULL,
	`updated` integer NOT NULL,
	`revision` integer NOT NULL,
	`details` text NOT NULL,
	`cancelled` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `buddy_owner` ON `buddy_trips` (`owner`,`created`);--> statement-breakpoint
CREATE INDEX `buddy_expiry` ON `buddy_trips` (`created`);