-- =====================================================================
-- Rudra Silver ERP: Item Master -> Stock List link
-- Adds items.stock_id (references stock_status.id). Safe to re-run.
-- The Item model already reads/writes this column on create and update.
-- =====================================================================

USE `rudra_silver`;

ALTER TABLE `items`
  ADD COLUMN IF NOT EXISTS `stock_id` INT UNSIGNED DEFAULT NULL AFTER `default_item`;

-- Index for lookups/joins (skipped if it already exists)
SET @idx_exists := (
  SELECT COUNT(*) FROM information_schema.statistics
  WHERE table_schema = DATABASE() AND table_name = 'items' AND index_name = 'idx_items_stock_id'
);
SET @sql := IF(@idx_exists = 0,
  'ALTER TABLE `items` ADD INDEX `idx_items_stock_id` (`stock_id`)',
  'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
