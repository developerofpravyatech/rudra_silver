-- Migration: Gold and Fine on the Purchase Voucher Final Amount / Adjust popup
ALTER TABLE vouchers
  ADD COLUMN IF NOT EXISTS final_gold DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  ADD COLUMN IF NOT EXISTS final_fine DECIMAL(12,3) NOT NULL DEFAULT 0.000;
