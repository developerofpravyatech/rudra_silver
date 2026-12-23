USE `rudra_silver`;

-- Migration 004: Complete Jwelly Purchase module fields
ALTER TABLE `purchases`
  ADD COLUMN `final_voucher` TINYINT(1) NOT NULL DEFAULT 1 AFTER `credit_days`,
  ADD COLUMN `cash_account_ledger_id` INT UNSIGNED NULL AFTER `payment_mode_id`,
  ADD COLUMN `diamond_weight_total` DECIMAL(14,3) NOT NULL DEFAULT 0.000 AFTER `diamond_total`,
  ADD COLUMN `stone_weight_total` DECIMAL(14,3) NOT NULL DEFAULT 0.000 AFTER `stone_total`,
  ADD COLUMN `return_qty` DECIMAL(14,3) NOT NULL DEFAULT 0.000 AFTER `total_fine_weight`,
  ADD COLUMN `return_gross_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000 AFTER `return_qty`,
  ADD COLUMN `return_net_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000 AFTER `return_gross_weight`,
  ADD COLUMN `return_fine_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000 AFTER `return_net_weight`,
  ADD COLUMN `return_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00 AFTER `return_fine_weight`,
  ADD COLUMN `upload_flag` TINYINT(1) NOT NULL DEFAULT 0 AFTER `notes`,
  ADD COLUMN `hisab_flag` TINYINT(1) NOT NULL DEFAULT 0 AFTER `upload_flag`,
  ADD COLUMN `photo_flag` TINYINT(1) NOT NULL DEFAULT 0 AFTER `hisab_flag`,
  ADD COLUMN `attachment_path` VARCHAR(255) NULL AFTER `photo_flag`,
  ADD COLUMN `photo_path` VARCHAR(255) NULL AFTER `attachment_path`;

ALTER TABLE `purchase_items`
  ADD COLUMN `diamond_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000 AFTER `other_charges`,
  ADD COLUMN `stone_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000 AFTER `diamond_weight`;
