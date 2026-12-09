CREATE TABLE IF NOT EXISTS `chat_reactions` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `message_id` INT NOT NULL,
  `user_id` INT NOT NULL,
  `reaction` VARCHAR(255) NOT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `unique_user_message_reaction` (`message_id`, `user_id`, `reaction`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
