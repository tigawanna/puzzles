CREATE TABLE `app_settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `games` (
	`id` text PRIMARY KEY NOT NULL,
	`status` text NOT NULL,
	`updated_at` text NOT NULL,
	`theme` text NOT NULL,
	`date` text NOT NULL,
	`difficulty` text NOT NULL,
	`letters` text NOT NULL,
	`words_per_hint` integer NOT NULL,
	`words` text NOT NULL
);
