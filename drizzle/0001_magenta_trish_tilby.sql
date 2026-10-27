CREATE TABLE `learning_sources` (
	`id` varchar(64) NOT NULL,
	`title` varchar(500) NOT NULL,
	`url` text NOT NULL,
	`urlHash` varchar(64) NOT NULL,
	`publisher` varchar(200) NOT NULL,
	`category` enum('jordan','pisa','international') NOT NULL,
	`grade` varchar(40) NOT NULL DEFAULT '',
	`semester` varchar(100) NOT NULL DEFAULT '',
	`documentKind` varchar(160) NOT NULL DEFAULT '',
	`editionYear` varchar(40) NOT NULL DEFAULT 'غير متحقق',
	`editionEvidence` text NOT NULL,
	`verificationNote` text NOT NULL,
	`contentStatus` enum('catalogued','indexed','unreadable','failed') NOT NULL DEFAULT 'catalogued',
	`contentHash` varchar(64),
	`checkedAt` timestamp NOT NULL DEFAULT (now()),
	`indexedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `learning_sources_id` PRIMARY KEY(`id`),
	CONSTRAINT `learning_sources_urlHash_unique` UNIQUE(`urlHash`)
);
--> statement-breakpoint
CREATE TABLE `source_passages` (
	`id` int AUTO_INCREMENT NOT NULL,
	`sourceId` varchar(64) NOT NULL,
	`passageKey` varchar(64) NOT NULL,
	`page` int NOT NULL,
	`content` text NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `source_passages_id` PRIMARY KEY(`id`),
	CONSTRAINT `source_passages_passageKey_unique` UNIQUE(`passageKey`)
);
--> statement-breakpoint
CREATE TABLE `source_sync_runs` (
	`id` varchar(64) NOT NULL,
	`status` enum('running','success','partial','failed') NOT NULL,
	`triggerKind` varchar(40) NOT NULL,
	`foundCount` int NOT NULL DEFAULT 0,
	`indexedCount` int NOT NULL DEFAULT 0,
	`failedCount` int NOT NULL DEFAULT 0,
	`note` text NOT NULL,
	`startedAt` timestamp NOT NULL DEFAULT (now()),
	`finishedAt` timestamp,
	CONSTRAINT `source_sync_runs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `source_sync_settings` (
	`id` varchar(40) NOT NULL,
	`taskUid` varchar(160),
	`frequency` varchar(100) NOT NULL DEFAULT 'pending_publication',
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `source_sync_settings_id` PRIMARY KEY(`id`)
);
