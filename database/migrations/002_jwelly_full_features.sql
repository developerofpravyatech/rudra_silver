USE `rudra_silver`;

-- Extend Sales & Purchase headers with full Jwelly fields
ALTER TABLE `sales`
  ADD COLUMN `series_name` VARCHAR(40) NULL AFTER `invoice_number`,
  ADD COLUMN `credit_days` INT NOT NULL DEFAULT 0 AFTER `customer_id`,
  ADD COLUMN `goods_delivery` VARCHAR(100) NULL AFTER `credit_days`,
  ADD COLUMN `final_voucher` TINYINT(1) NOT NULL DEFAULT 1 AFTER `goods_delivery`,
  ADD COLUMN `narration` VARCHAR(255) NULL AFTER `final_voucher`,
  ADD COLUMN `previous_balance` DECIMAL(15,2) NOT NULL DEFAULT 0.00 AFTER `round_off`,
  ADD COLUMN `add_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00 AFTER `previous_balance`,
  ADD COLUMN `less_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00 AFTER `add_amount`,
  ADD COLUMN `rate_difference` DECIMAL(15,2) NOT NULL DEFAULT 0.00 AFTER `less_amount`,
  ADD COLUMN `adjustments_total` DECIMAL(15,2) NOT NULL DEFAULT 0.00 AFTER `rate_difference`,
  ADD COLUMN `net_balance` DECIMAL(15,2) NOT NULL DEFAULT 0.00 AFTER `adjustments_total`,
  ADD COLUMN `diamond_total` DECIMAL(15,2) NOT NULL DEFAULT 0.00 AFTER `labour_total`,
  ADD COLUMN `stone_total` DECIMAL(15,2) NOT NULL DEFAULT 0.00 AFTER `diamond_total`,
  ADD COLUMN `other_charges_total` DECIMAL(15,2) NOT NULL DEFAULT 0.00 AFTER `stone_total`;

ALTER TABLE `sale_items`
  ADD COLUMN `line_type` VARCHAR(20) NOT NULL DEFAULT 'SALE' AFTER `sale_id`,
  ADD COLUMN `remarks` VARCHAR(200) NULL AFTER `item_name`,
  ADD COLUMN `labour_on` ENUM('NET_WT','GROSS_WT','FINE_WT','PIECE','FIXED') NOT NULL DEFAULT 'NET_WT' AFTER `labour_charges`,
  ADD COLUMN `other_charges` DECIMAL(12,2) NOT NULL DEFAULT 0.00 AFTER `labour_on`,
  ADD COLUMN `diamond_value` DECIMAL(12,2) NOT NULL DEFAULT 0.00 AFTER `other_charges`,
  ADD COLUMN `stone_value` DECIMAL(12,2) NOT NULL DEFAULT 0.00 AFTER `diamond_value`,
  ADD COLUMN `design` VARCHAR(60) NULL AFTER `stone_value`,
  ADD COLUMN `clarity` VARCHAR(40) NULL AFTER `design`,
  ADD COLUMN `colour` VARCHAR(40) NULL AFTER `clarity`,
  ADD COLUMN `tag_number` VARCHAR(40) NULL AFTER `colour`;

ALTER TABLE `purchases`
  ADD COLUMN `series_name` VARCHAR(40) NULL AFTER `invoice_number`,
  ADD COLUMN `credit_days` INT NOT NULL DEFAULT 0 AFTER `supplier_id`,
  ADD COLUMN `narration` VARCHAR(255) NULL AFTER `credit_days`,
  ADD COLUMN `previous_balance` DECIMAL(15,2) NOT NULL DEFAULT 0.00 AFTER `round_off`,
  ADD COLUMN `add_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00 AFTER `previous_balance`,
  ADD COLUMN `less_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00 AFTER `add_amount`,
  ADD COLUMN `rate_difference` DECIMAL(15,2) NOT NULL DEFAULT 0.00 AFTER `less_amount`,
  ADD COLUMN `adjustments_total` DECIMAL(15,2) NOT NULL DEFAULT 0.00 AFTER `rate_difference`,
  ADD COLUMN `net_balance` DECIMAL(15,2) NOT NULL DEFAULT 0.00 AFTER `adjustments_total`,
  ADD COLUMN `diamond_total` DECIMAL(15,2) NOT NULL DEFAULT 0.00 AFTER `labour_total`,
  ADD COLUMN `stone_total` DECIMAL(15,2) NOT NULL DEFAULT 0.00 AFTER `diamond_total`,
  ADD COLUMN `other_charges_total` DECIMAL(15,2) NOT NULL DEFAULT 0.00 AFTER `stone_total`;

ALTER TABLE `purchase_items`
  ADD COLUMN `line_type` VARCHAR(20) NOT NULL DEFAULT 'PURCHASE' AFTER `purchase_id`,
  ADD COLUMN `remarks` VARCHAR(200) NULL AFTER `item_name`,
  ADD COLUMN `labour_on` ENUM('NET_WT','GROSS_WT','FINE_WT','PIECE','FIXED') NOT NULL DEFAULT 'NET_WT' AFTER `labour_charges`,
  ADD COLUMN `other_charges` DECIMAL(12,2) NOT NULL DEFAULT 0.00 AFTER `labour_on`,
  ADD COLUMN `diamond_value` DECIMAL(12,2) NOT NULL DEFAULT 0.00 AFTER `other_charges`,
  ADD COLUMN `stone_value` DECIMAL(12,2) NOT NULL DEFAULT 0.00 AFTER `diamond_value`,
  ADD COLUMN `design` VARCHAR(60) NULL AFTER `stone_value`,
  ADD COLUMN `clarity` VARCHAR(40) NULL AFTER `design`,
  ADD COLUMN `colour` VARCHAR(40) NULL AFTER `clarity`,
  ADD COLUMN `tag_number` VARCHAR(40) NULL AFTER `colour`;

-- Transaction Adjustments (11 Jwelly Adjustment Types)
CREATE TABLE IF NOT EXISTS `transaction_adjustments` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL DEFAULT 1,
  `reference_type` ENUM('SALE','PURCHASE') NOT NULL,
  `reference_id` BIGINT UNSIGNED NOT NULL,
  `adj_type` ENUM('RECEIPT','PAYMENT','ADJUST','METAL_RECEIPT','METAL_PAID','GOLD_BHAV','SILVER_BHAV','TRANSFER','BALANCE_ADJUST','COMMISSION','RATE_BOOK') NOT NULL,
  `ledger_id` INT UNSIGNED NULL,
  `weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `tunch` DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  `fine_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `rate` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  `amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `narration` VARCHAR(255) NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_ta_ref` (`reference_type`, `reference_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Repairs Module
CREATE TABLE IF NOT EXISTS `repairs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL DEFAULT 1,
  `repair_number` VARCHAR(40) NOT NULL,
  `repair_date` DATE NOT NULL,
  `delivery_date` DATE NULL,
  `customer_id` INT UNSIGNED NOT NULL,
  `karigar_id` INT UNSIGNED NULL,
  `item_description` VARCHAR(255) NOT NULL,
  `gross_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `added_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `charges` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `advance_received` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `status` ENUM('RECEIVED','IN_PROGRESS','READY','DELIVERED','CANCELLED') NOT NULL DEFAULT 'RECEIVED',
  `voucher_id` BIGINT UNSIGNED NULL,
  `notes` TEXT NULL,
  `created_by` INT UNSIGNED NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_repair_no` (`company_id`, `repair_number`),
  CONSTRAINT `fk_rep_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Quotations Module
CREATE TABLE IF NOT EXISTS `quotations` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL DEFAULT 1,
  `quotation_number` VARCHAR(40) NOT NULL,
  `quotation_date` DATE NOT NULL,
  `valid_until` DATE NULL,
  `customer_id` INT UNSIGNED NOT NULL,
  `subtotal` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `gst_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `total_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `status` ENUM('OPEN','CONVERTED','CANCELLED') NOT NULL DEFAULT 'OPEN',
  `notes` TEXT NULL,
  `created_by` INT UNSIGNED NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_quot_no` (`company_id`, `quotation_number`),
  CONSTRAINT `fk_quot_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `quotation_items` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `quotation_id` BIGINT UNSIGNED NOT NULL,
  `item_id` INT UNSIGNED NOT NULL,
  `item_name` VARCHAR(120) NOT NULL,
  `unit_id` INT UNSIGNED NOT NULL DEFAULT 1,
  `qty` DECIMAL(14,3) NOT NULL DEFAULT 1.000,
  `gross_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `net_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `purity_percent` DECIMAL(6,2) NOT NULL DEFAULT 92.50,
  `rate` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  `making_charges` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `gst_rate` DECIMAL(5,2) NOT NULL DEFAULT 3.00,
  `gst_amount` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `line_total` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_qi_quot` FOREIGN KEY (`quotation_id`) REFERENCES `quotations` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Stock Journals Module
CREATE TABLE IF NOT EXISTS `stock_journals` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL DEFAULT 1,
  `journal_number` VARCHAR(40) NOT NULL,
  `journal_date` DATE NOT NULL,
  `narration` VARCHAR(255) NULL,
  `status` ENUM('POSTED','CANCELLED') NOT NULL DEFAULT 'POSTED',
  `created_by` INT UNSIGNED NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sj_no` (`company_id`, `journal_number`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `stock_journal_items` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `stock_journal_id` BIGINT UNSIGNED NOT NULL,
  `direction` ENUM('IN','OUT') NOT NULL,
  `item_id` INT UNSIGNED NOT NULL,
  `unit_id` INT UNSIGNED NOT NULL DEFAULT 1,
  `qty` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `gross_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `net_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `fine_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_sji_sj` FOREIGN KEY (`stock_journal_id`) REFERENCES `stock_journals` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Credit Notes Module
CREATE TABLE IF NOT EXISTS `credit_notes` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL DEFAULT 1,
  `note_number` VARCHAR(40) NOT NULL,
  `note_date` DATE NOT NULL,
  `party_ledger_id` INT UNSIGNED NOT NULL,
  `contra_ledger_id` INT UNSIGNED NOT NULL,
  `amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `reason` VARCHAR(255) NULL,
  `status` ENUM('POSTED','CANCELLED') NOT NULL DEFAULT 'POSTED',
  `voucher_id` BIGINT UNSIGNED NULL,
  `created_by` INT UNSIGNED NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_cn_no` (`company_id`, `note_number`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Add number series for new modules
INSERT IGNORE INTO `number_series` (`company_id`, `financial_year_id`, `document_type`, `prefix`, `next_number`, `padding`, `suffix`) VALUES
(1, 1, 'REPAIR', 'REP-', 1, 4, ''),
(1, 1, 'QUOTATION', 'QTN-', 1, 4, ''),
(1, 1, 'STOCK_JOURNAL', 'STJ-', 1, 4, ''),
(1, 1, 'CREDIT_NOTE', 'CRN-', 1, 4, ''),
(1, 1, 'CASH', 'CSH-', 1, 4, '');
