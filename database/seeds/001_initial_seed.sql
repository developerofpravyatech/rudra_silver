-- Rudra Silver ERP - Initial Master & System Seed Data
USE `rudra_silver`;

-- Roles
INSERT INTO `roles` (`id`, `name`, `code`, `description`, `is_system`) VALUES
(1, 'Super Admin', 'SUPER_ADMIN', 'Full system access across all modules', 1),
(2, 'Manager', 'MANAGER', 'Branch & accounting manager', 1),
(3, 'Accountant', 'ACCOUNTANT', 'Vouchers, ledgers, cashbook & financial reports', 1),
(4, 'Sales Executive', 'SALES', 'Sales billing, customers & stock view', 1);

-- Permissions
INSERT INTO `permissions` (`id`, `module`, `action`, `code`, `description`) VALUES
(1, 'dashboard', 'view', 'dashboard.view', 'View Dashboard'),
(2, 'masters', 'view', 'masters.view', 'View Masters'),
(3, 'masters', 'manage', 'masters.manage', 'Create/Edit/Delete Masters'),
(4, 'items', 'view', 'items.view', 'View Items'),
(5, 'items', 'manage', 'items.manage', 'Create/Edit/Delete Items'),
(6, 'purchases', 'view', 'purchases.view', 'View Purchases'),
(7, 'purchases', 'manage', 'purchases.manage', 'Create/Edit/Cancel Purchases'),
(8, 'sales', 'view', 'sales.view', 'View Sales & Invoices'),
(9, 'sales', 'manage', 'sales.manage', 'Create/Edit/Cancel Sales'),
(10, 'inventory', 'view', 'inventory.view', 'View Stock & Movements'),
(11, 'inventory', 'manage', 'inventory.manage', 'Adjust Stock'),
(12, 'bullion', 'view', 'bullion.view', 'View Silver Bullion'),
(13, 'bullion', 'manage', 'bullion.manage', 'Manage Silver Bullion'),
(14, 'karigar', 'view', 'karigar.view', 'View Karigar & Job Work'),
(15, 'karigar', 'manage', 'karigar.manage', 'Manage Karigar & Job Work'),
(16, 'accounting', 'view', 'accounting.view', 'View Vouchers, Ledgers & Cashbook'),
(17, 'accounting', 'manage', 'accounting.manage', 'Post/Cancel Vouchers'),
(18, 'reports', 'view', 'reports.view', 'View & Export Reports'),
(19, 'settings', 'manage', 'settings.manage', 'Manage Settings, Users & Roles');

INSERT INTO `role_permissions` (`role_id`, `permission_id`)
SELECT 1, `id` FROM `permissions`;

INSERT INTO `role_permissions` (`role_id`, `permission_id`)
SELECT 2, `id` FROM `permissions` WHERE `code` != 'settings.manage';

INSERT INTO `role_permissions` (`role_id`, `permission_id`)
SELECT 3, `id` FROM `permissions` WHERE `module` IN ('dashboard','accounting','reports','purchases','sales');

INSERT INTO `role_permissions` (`role_id`, `permission_id`)
SELECT 4, `id` FROM `permissions` WHERE `code` IN ('dashboard.view','items.view','sales.view','sales.manage','inventory.view','masters.view');

-- Default Company
INSERT INTO `companies` (`id`, `name`, `legal_name`, `gstin`, `pan`, `phone`, `mobile`, `email`, `address_line1`, `city`, `state`, `state_code`, `pincode`, `bank_name`, `bank_account_no`, `bank_ifsc`, `bank_branch`, `invoice_terms`) VALUES
(1, 'Rudra Silver', 'Rudra Silver Jewellery Pvt. Ltd.', '24AABCR1234F1Z5', 'AABCR1234F', '0261-2456789', '9825012345', 'accounts@rudrasilver.com', '102, Silver Plaza, Mahidharpura', 'Surat', 'Gujarat', '24', '395003', 'HDFC Bank', '50200012345678', 'HDFC0000123', 'Mahidharpura, Surat', '1. Goods once sold will not be taken back.\n2. Subject to Surat Jurisdiction.\n3. Silver purity & weight verified at counter.');

-- Default Branch
INSERT INTO `branches` (`id`, `company_id`, `code`, `name`, `phone`, `address`, `city`, `state`, `pincode`, `is_default`) VALUES
(1, 1, 'HO', 'Head Office - Surat', '0261-2456789', '102, Silver Plaza, Mahidharpura', 'Surat', 'Gujarat', '395003', 1);

-- Default Users (password: admin123)
INSERT INTO `users` (`id`, `username`, `full_name`, `email`, `phone`, `password_hash`, `role_id`, `company_id`, `branch_id`, `is_active`) VALUES
(1, 'admin', 'Rudra Administrator', 'admin@rudrasilver.com', '9825012345', '$2y$10$zxai0EqhtS4lu/mDtHZEteOPvnV2gYA2qXVkEBE5QKmR/7EO4TdW6', 1, 1, 1, 1);

-- Financial Year
INSERT INTO `financial_years` (`id`, `company_id`, `name`, `start_date`, `end_date`, `is_current`, `is_closed`) VALUES
(1, 1, 'FY 2026-2027', '2026-04-01', '2027-03-31', 1, 0);

-- Number Series
INSERT INTO `number_series` (`company_id`, `financial_year_id`, `document_type`, `prefix`, `next_number`, `padding`, `suffix`) VALUES
(1, 1, 'SALES', 'RS-INV-', 1, 4, ''),
(1, 1, 'PURCHASE', 'RS-PUR-', 1, 4, ''),
(1, 1, 'SALES_RETURN', 'RS-SR-', 1, 4, ''),
(1, 1, 'PURCHASE_RETURN', 'RS-PR-', 1, 4, ''),
(1, 1, 'RECEIPT', 'RCP-', 1, 4, ''),
(1, 1, 'PAYMENT', 'PAY-', 1, 4, ''),
(1, 1, 'CONTRA', 'CNT-', 1, 4, ''),
(1, 1, 'JOURNAL', 'JRN-', 1, 4, ''),
(1, 1, 'EXPENSE', 'EXP-', 1, 4, ''),
(1, 1, 'BULLION', 'BUL-', 1, 4, ''),
(1, 1, 'JOB_ORDER', 'JOB-', 1, 4, ''),
(1, 1, 'KARIGAR', 'KAR-', 1, 4, '');

-- Metals
INSERT INTO `metals` (`id`, `code`, `name`, `default_purity`) VALUES
(1, 'SILVER', 'Silver', 99.90),
(2, 'GOLD', 'Gold', 91.67),
(3, 'OTHER', 'Other / Alloy', 100.00);

-- Purities (Silver + Gold)
INSERT INTO `purities` (`id`, `metal_id`, `name`, `purity_percent`, `touch`, `description`) VALUES
(1, 1, '999 Fine Silver', 99.90, 99.90, 'Pure Silver Bullion / Fine'),
(2, 1, '925 Sterling Silver', 92.50, 92.50, '925 Hallmark Sterling Silver'),
(3, 1, '800 Silver', 80.00, 80.00, '80 Touch Silver Jewellery'),
(4, 1, '700 Silver', 70.00, 70.00, '70 Touch Silver Payal/Utensils'),
(5, 2, '24K (999)', 99.90, 99.90, '24 Karat Pure Gold'),
(6, 2, '22K (916)', 91.67, 91.67, '22 Karat Hallmark Gold'),
(7, 2, '18K (750)', 75.00, 75.00, '18 Karat Gold');

-- Units (preserving Gram, Kilogram, Piece, Carat)
INSERT INTO `units` (`id`, `code`, `name`, `short_name`, `uqc`, `decimal_places`, `conversion_to_gram`) VALUES
(1, 'GM', 'Gram', 'Gm', 'GMS-GRAMMES', 3, 1.000000),
(2, 'KG', 'Kilogram', 'Kg', 'KGS-KILOGRAMS', 3, 1000.000000),
(3, 'PC', 'Piece', 'Pc', 'PCS-PIECES', 0, 0.000000),
(4, 'CT', 'Carat', 'Ct', 'CTM-CARATS', 2, 0.200000);

-- Categories
INSERT INTO `categories` (`id`, `code`, `name`, `metal_id`, `hsn_code`, `gst_rate`) VALUES
(1, 'SLV-ORN', 'Silver Ornaments', 1, '7113', 3.00),
(2, 'SLV-PAY', 'Silver Payal & Bichhiya', 1, '7113', 3.00),
(3, 'SLV-UTN', 'Silver Utensils & Pooja', 1, '7114', 3.00),
(4, 'SLV-BUL', 'Silver Bullion & Coins', 1, '7106', 3.00),
(5, 'GLD-ORN', 'Gold Ornaments', 2, '7113', 3.00);

INSERT INTO `subcategories` (`id`, `category_id`, `code`, `name`) VALUES
(1, 1, 'RING', 'Silver Rings'),
(2, 1, 'CHAIN', 'Silver Chains'),
(3, 2, 'PAYAL', 'Fancy Payal'),
(4, 3, 'THALI', 'Pooja Thali & Diya'),
(5, 4, 'BAR', 'Silver Bars & Coins');

-- Taxes
INSERT INTO `taxes` (`id`, `name`, `tax_type`, `cgst_rate`, `sgst_rate`, `igst_rate`, `total_rate`, `is_default`) VALUES
(1, 'GST 3% (Jewellery)', 'GST', 1.50, 1.50, 3.00, 3.00, 1),
(2, 'GST 5% (Making/Job)', 'GST', 2.50, 2.50, 5.00, 5.00, 0),
(3, 'GST 0% (Exempt)', 'EXEMPT', 0.00, 0.00, 0.00, 0.00, 0);

-- Account Groups
INSERT INTO `account_groups` (`id`, `code`, `name`, `parent_id`, `nature`, `is_system`) VALUES
(1, 'CAPITAL', 'Capital Account', NULL, 'EQUITY', 1),
(2, 'CURRENT_ASSETS', 'Current Assets', NULL, 'ASSET', 1),
(3, 'SUNDRY_DEBTORS', 'Sundry Debtors', 2, 'ASSET', 1),
(4, 'CASH_IN_HAND', 'Cash-in-Hand', 2, 'ASSET', 1),
(5, 'BANK_ACCOUNTS', 'Bank Accounts', 2, 'ASSET', 1),
(6, 'STOCK_IN_HAND', 'Stock-in-Hand', 2, 'ASSET', 1),
(7, 'CURRENT_LIAB', 'Current Liabilities', NULL, 'LIABILITY', 1),
(8, 'SUNDRY_CREDITORS', 'Sundry Creditors', 7, 'LIABILITY', 1),
(9, 'DUTIES_TAXES', 'Duties & Taxes', 7, 'LIABILITY', 1),
(10, 'SALES_ACCOUNTS', 'Sales Accounts', NULL, 'INCOME', 1),
(11, 'DIRECT_INCOME', 'Direct Incomes', NULL, 'INCOME', 1),
(12, 'PURCHASE_ACCOUNTS', 'Purchase Accounts', NULL, 'EXPENSE', 1),
(13, 'DIRECT_EXPENSE', 'Direct Expenses', NULL, 'EXPENSE', 1),
(14, 'INDIRECT_EXPENSE', 'Indirect Expenses', NULL, 'EXPENSE', 1);

-- System Ledgers
INSERT INTO `ledgers` (`id`, `company_id`, `code`, `name`, `account_group_id`, `party_type`, `opening_balance`, `opening_balance_type`, `current_balance`, `is_system`) VALUES
(1, 1, 'CASH-001', 'Cash Account', 4, 'CASH', 250000.00, 'DR', 250000.00, 1),
(2, 1, 'BANK-001', 'HDFC Bank A/c', 5, 'BANK', 500000.00, 'DR', 500000.00, 1),
(3, 1, 'SALES-001', 'Silver Sales Account', 10, 'GENERAL', 0.00, 'CR', 0.00, 1),
(4, 1, 'PURCH-001', 'Silver Purchase Account', 12, 'GENERAL', 0.00, 'DR', 0.00, 1),
(5, 1, 'CGST-OUT', 'Output CGST', 9, 'TAX', 0.00, 'CR', 0.00, 1),
(6, 1, 'SGST-OUT', 'Output SGST', 9, 'TAX', 0.00, 'CR', 0.00, 1),
(7, 1, 'CGST-IN', 'Input CGST', 9, 'TAX', 0.00, 'DR', 0.00, 1),
(8, 1, 'SGST-IN', 'Input SGST', 9, 'TAX', 0.00, 'DR', 0.00, 1),
(9, 1, 'DISC-001', 'Discount Allowed / Received', 14, 'GENERAL', 0.00, 'DR', 0.00, 1),
(10, 1, 'ROFF-001', 'Round Off Account', 14, 'GENERAL', 0.00, 'DR', 0.00, 1),
(11, 1, 'LABOUR-001', 'Karigar Labour Expense', 13, 'GENERAL', 0.00, 'DR', 0.00, 1),
(12, 1, 'SRET-001', 'Sales Return Account', 10, 'GENERAL', 0.00, 'DR', 0.00, 1),
(13, 1, 'PRET-001', 'Purchase Return Account', 12, 'GENERAL', 0.00, 'CR', 0.00, 1),
(14, 1, 'CAP-001', 'Proprietor Capital Account', 1, 'GENERAL', 750000.00, 'CR', -750000.00, 1);

-- Banks
INSERT INTO `banks` (`id`, `company_id`, `bank_name`, `account_name`, `account_number`, `ifsc_code`, `branch_name`, `opening_balance`, `ledger_id`) VALUES
(1, 1, 'HDFC Bank', 'Rudra Silver Jewellery Pvt Ltd', '50200012345678', 'HDFC0000123', 'Mahidharpura, Surat', 500000.00, 2);

-- Payment Modes
INSERT INTO `payment_modes` (`id`, `code`, `name`, `mode_type`, `default_ledger_id`) VALUES
(1, 'CASH', 'Cash', 'CASH', 1),
(2, 'BANK', 'Bank Transfer / NEFT / RTGS', 'BANK', 2),
(3, 'UPI', 'UPI / QR Code', 'UPI', 2),
(4, 'CARD', 'Debit / Credit Card', 'CARD', 2),
(5, 'CHEQUE', 'Cheque', 'CHEQUE', 2),
(6, 'CREDIT', 'Credit (On Account)', 'CREDIT', NULL);

-- Sample Daily Silver & Gold Rates
INSERT INTO `daily_rates` (`rate_date`, `metal_id`, `purity_id`, `purchase_rate`, `sale_rate`, `unit_id`, `notes`, `created_by`) VALUES
(CURDATE(), 1, 1, 94.50, 96.00, 1, '999 Fine Silver Rate per Gram', 1),
(CURDATE(), 1, 2, 87.50, 89.50, 1, '925 Sterling Silver Rate per Gram', 1),
(CURDATE(), 2, 6, 7450.00, 7600.00, 1, '22K Gold Rate per Gram', 1);

-- Initial Daily Balance for today
INSERT INTO `daily_balances` (`company_id`, `balance_date`, `opening_cash`, `cash_receipts`, `cash_payments`, `closing_cash`, `opening_bank`, `bank_receipts`, `bank_payments`, `closing_bank`) VALUES
(1, CURDATE(), 250000.00, 0.00, 0.00, 250000.00, 500000.00, 0.00, 0.00, 500000.00);
