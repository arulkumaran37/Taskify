-- Optional manual schema reference for MySQL.
-- Hibernate ddl-auto=update creates this table automatically on startup.

CREATE DATABASE IF NOT EXISTS taskify
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE taskify;

CREATE TABLE IF NOT EXISTS tasks (
  id BIGINT NOT NULL AUTO_INCREMENT,
  title VARCHAR(200) NOT NULL,
  description TEXT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'Inprogress',
  important BIT(1) NOT NULL DEFAULT b'0',
  category VARCHAR(50) NULL,
  due_date DATE NULL,
  due_time TIME NULL,
  notified BIT(1) NOT NULL DEFAULT b'0',
  created_at DATETIME(6) NOT NULL,
  updated_at DATETIME(6) NOT NULL,
  completed_at DATETIME(6) NULL,
  deleted BIT(1) NOT NULL DEFAULT b'0',
  deleted_at DATETIME(6) NULL,
  PRIMARY KEY (id),
  INDEX idx_tasks_status (status),
  INDEX idx_tasks_important (important),
  INDEX idx_tasks_category (category),
  INDEX idx_tasks_deleted (deleted),
  INDEX idx_tasks_due_date (due_date)
);

CREATE TABLE IF NOT EXISTS subtasks (
  id BIGINT NOT NULL AUTO_INCREMENT,
  task_id BIGINT NOT NULL,
  title VARCHAR(120) NOT NULL,
  done BIT(1) NOT NULL DEFAULT b'0',
  position INT NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  INDEX idx_subtasks_task_id (task_id),
  CONSTRAINT fk_subtasks_task FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE
);
