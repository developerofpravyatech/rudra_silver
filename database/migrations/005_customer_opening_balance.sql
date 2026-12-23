USE `rudra_silver`;

-- Add opening_balance_date column to customers table
-- Note: opening_balance and opening_balance_type columns already exist in the schema
ALTER TABLE `customers` ADD COLUMN `opening_balance_date` DATE NULL AFTER `opening_balance_type`;