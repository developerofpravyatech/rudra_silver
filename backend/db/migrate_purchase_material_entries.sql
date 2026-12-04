-- Migration: Support Purchase Material Entries (Metal Receipt / Metal Paid) in voucher_items & vouchers
ALTER TABLE voucher_items
  ADD COLUMN IF NOT EXISTS entry_kind ENUM('ITEM', 'METAL_RECEIPT', 'METAL_PAYMENT') NOT NULL DEFAULT 'ITEM' AFTER voucher_id,
  ADD COLUMN IF NOT EXISTS metal_type VARCHAR(20) NULL AFTER purity_stamp_id;

ALTER TABLE vouchers
  ADD COLUMN IF NOT EXISTS material_narration VARCHAR(255) NULL AFTER narration;
