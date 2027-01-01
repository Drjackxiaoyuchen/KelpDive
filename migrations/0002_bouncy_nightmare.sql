CREATE TABLE `clarity_runs` (
	`spot` text NOT NULL,
	`version` text NOT NULL,
	`cycle` integer NOT NULL,
	`issued` integer NOT NULL,
	`forecasts` text NOT NULL,
	PRIMARY KEY(`spot`, `version`, `cycle`)
);
--> statement-breakpoint
CREATE INDEX `clarity_issued` ON `clarity_runs` (`issued`);--> statement-breakpoint
ALTER TABLE `reports` ADD `details` text DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE `saved_dives` ADD `details` text DEFAULT '{}' NOT NULL;