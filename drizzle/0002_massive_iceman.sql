CREATE TABLE `assistant_usage_days` (
	`day` varchar(10) NOT NULL,
	`calls` int NOT NULL DEFAULT 0,
	CONSTRAINT `assistant_usage_days_day` PRIMARY KEY(`day`)
);
