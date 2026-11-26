CREATE TABLE `login_rate_limits` (
	`key` text PRIMARY KEY NOT NULL,
	`scope` text NOT NULL,
	`attempt_count` integer DEFAULT 0 NOT NULL,
	`window_started_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
ALTER TABLE `violations` ADD `event_id` text;
--> statement-breakpoint
UPDATE `violations` SET `event_id` = 'legacy-' || `id` WHERE `event_id` IS NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX `violations_session_event_uq` ON `violations` (`session_id`, `event_id`);
--> statement-breakpoint
CREATE UNIQUE INDEX `students_matric_no_ci_uq` ON `students` (lower(`matric_no`));
--> statement-breakpoint
UPDATE `exams`
SET `start_window` = strftime('%Y-%m-%dT%H:%M:%SZ', replace(`start_window`, 'T', ' '), '-1 hour')
WHERE `start_window` IS NOT NULL
  AND `start_window` NOT LIKE '%Z'
  AND `start_window` NOT GLOB '*[+-][0-9][0-9]:[0-9][0-9]';
--> statement-breakpoint
UPDATE `exams`
SET `end_window` = strftime('%Y-%m-%dT%H:%M:%SZ', replace(`end_window`, 'T', ' '), '-1 hour')
WHERE `end_window` IS NOT NULL
  AND `end_window` NOT LIKE '%Z'
  AND `end_window` NOT GLOB '*[+-][0-9][0-9]:[0-9][0-9]';
