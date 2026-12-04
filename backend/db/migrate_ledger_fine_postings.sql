-- Migration: Carry party metal (fine gold/silver) movement on ledger postings
-- so the party ledger balance is date-aware and stays correct on voucher edit/delete.
ALTER TABLE ledger_postings
  ADD COLUMN IF NOT EXISTS fine_gold DECIMAL(15,3) NOT NULL DEFAULT 0.000 AFTER credit,
  ADD COLUMN IF NOT EXISTS fine_silver DECIMAL(15,3) NOT NULL DEFAULT 0.000 AFTER fine_gold;
