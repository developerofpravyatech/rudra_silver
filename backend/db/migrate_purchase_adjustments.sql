-- Migration: Purchase Voucher Credit Days, Adjustments, Bhav, Transfer, Balance Adjust, Commission
ALTER TABLE vouchers
  ADD COLUMN IF NOT EXISTS credit_days INT UNSIGNED NOT NULL DEFAULT 0 AFTER voucher_date,
  ADD COLUMN IF NOT EXISTS adjustment_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00 AFTER discount_amount,
  ADD COLUMN IF NOT EXISTS final_account_id INT UNSIGNED NULL AFTER second_account_id;

CREATE TABLE IF NOT EXISTS voucher_adjustments (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  voucher_id BIGINT UNSIGNED NOT NULL,
  adj_category ENUM('ADJUST','GOLD_BHAV','SILVER_BHAV','TRANSFER','BALANCE_ADJUST','COMMISSION') NOT NULL,
  txn_side VARCHAR(20) NULL,
  account_id INT UNSIGNED NULL,
  related_account_name VARCHAR(150) NULL,
  weight DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  gold_weight DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  silver_weight DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  tunch DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  second_tunch DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  rate DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  comm_on VARCHAR(40) NULL,
  percentage DECIMAL(8,3) NOT NULL DEFAULT 0.000,
  amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  narration VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_va_voucher (voucher_id),
  CONSTRAINT fk_va_voucher FOREIGN KEY (voucher_id) REFERENCES vouchers(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
