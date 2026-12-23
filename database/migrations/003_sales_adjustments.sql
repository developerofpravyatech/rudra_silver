USE `rudra_silver`;

ALTER TABLE `transaction_adjustments`
  ADD COLUMN `payment_mode_id` INT UNSIGNED NULL AFTER `ledger_id`,
  ADD COLUMN `target_ledger_id` INT UNSIGNED NULL AFTER `payment_mode_id`,
  ADD COLUMN `metal_id` INT UNSIGNED NULL AFTER `target_ledger_id`,
  ADD COLUMN `bhav_type` ENUM('SALE','PURCHASE') NULL AFTER `metal_id`,
  ADD COLUMN `voucher_id` BIGINT UNSIGNED NULL AFTER `narration`,
  ADD COLUMN `status` ENUM('POSTED','CANCELLED') NOT NULL DEFAULT 'POSTED' AFTER `voucher_id`;
