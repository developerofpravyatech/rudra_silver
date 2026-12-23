-- Rudra Silver ERP - Sample Masters for Development & Testing
USE `rudra_silver`;

-- Party Ledgers for Customers, Suppliers & Karigars
INSERT INTO `ledgers` (`id`, `company_id`, `code`, `name`, `account_group_id`, `party_type`, `opening_balance`, `opening_balance_type`, `current_balance`) VALUES
(15, 1, 'CUST-001', 'Shree Ganesh Jewellers', 3, 'CUSTOMER', 45000.00, 'DR', 45000.00),
(16, 1, 'CUST-002', 'Mehta Silver Palace', 3, 'CUSTOMER', 12500.00, 'DR', 12500.00),
(17, 1, 'CUST-003', 'Walk-in Retail Customer', 3, 'CUSTOMER', 0.00, 'DR', 0.00),
(18, 1, 'SUPP-001', 'Arihant Bullion & Silver', 8, 'SUPPLIER', 85000.00, 'CR', -85000.00),
(19, 1, 'SUPP-002', 'Rajkot Payal House', 8, 'SUPPLIER', 32000.00, 'CR', -32000.00),
(20, 1, 'KAR-001', 'Rameshbhai Soni (Karigar)', 8, 'KARIGAR', 0.00, 'CR', 0.00),
(21, 1, 'KAR-002', 'Maheshbhai Patel (Karigar)', 8, 'KARIGAR', 0.00, 'CR', 0.00),
(22, 1, 'OPEN-DIFF', 'Opening Balance Adjustment', 1, 'GENERAL', 59500.00, 'DR', 59500.00);

INSERT INTO `customers` (`id`, `company_id`, `code`, `name`, `mobile`, `email`, `gstin`, `city`, `state`, `credit_limit`, `credit_days`, `opening_balance`, `opening_balance_type`, `ledger_id`) VALUES
(1, 1, 'CUST-001', 'Shree Ganesh Jewellers', '9825111222', 'ganesh@example.com', '24AABCG1234A1Z1', 'Ahmedabad', 'Gujarat', 200000.00, 30, 45000.00, 'DR', 15),
(2, 1, 'CUST-002', 'Mehta Silver Palace', '9879222333', 'mehta@example.com', '24AABCM5678B1Z2', 'Rajkot', 'Gujarat', 150000.00, 15, 12500.00, 'DR', 16),
(3, 1, 'CUST-003', 'Walk-in Retail Customer', '9999999999', NULL, NULL, 'Surat', 'Gujarat', 0.00, 0, 0.00, 'DR', 17);

INSERT INTO `suppliers` (`id`, `company_id`, `code`, `name`, `contact_person`, `mobile`, `gstin`, `city`, `state`, `credit_days`, `opening_balance`, `opening_balance_type`, `ledger_id`) VALUES
(1, 1, 'SUPP-001', 'Arihant Bullion & Silver', 'Vikram Jain', '9825333444', '24AABCA9012C1Z3', 'Ahmedabad', 'Gujarat', 15, 85000.00, 'CR', 18),
(2, 1, 'SUPP-002', 'Rajkot Payal House', 'Kishorebhai', '9825444555', '24AABCR3456D1Z4', 'Rajkot', 'Gujarat', 30, 32000.00, 'CR', 19);

INSERT INTO `karigars` (`id`, `company_id`, `code`, `name`, `mobile`, `city`, `specialization`, `default_wastage_percent`, `default_labour_rate`, `opening_silver_balance`, `ledger_id`) VALUES
(1, 1, 'KAR-001', 'Rameshbhai Soni', '9825666777', 'Surat', 'Fancy Payal & Chains', 2.50, 15.00, 250.000, 20),
(2, 1, 'KAR-002', 'Maheshbhai Patel', '9825777888', 'Rajkot', 'Pooja Utensils & Thali', 1.50, 12.00, 500.000, 21);

-- Sample Silver Items (both Gram and Kilogram units!)
INSERT INTO `items` (`id`, `company_id`, `item_code`, `item_name`, `category_id`, `subcategory_id`, `metal_id`, `purity_id`, `unit_id`, `hsn_code`, `gst_rate`, `barcode`, `design_number`, `gross_weight`, `less_weight`, `net_weight`, `purity_percent`, `fine_weight`, `making_charge_type`, `making_charges`, `labour_rate`, `wastage_percent`, `purchase_rate`, `sales_rate`, `opening_stock_qty`, `opening_stock_weight`, `min_stock_alert`, `current_qty`, `current_gross_weight`, `current_net_weight`, `current_fine_weight`) VALUES
(1, 1, 'SLV-101', 'Fancy Silver Payal 925', 2, 3, 1, 2, 1, '7113', 3.00, '890100101', 'PAY-01', 45.500, 0.500, 45.000, 92.50, 41.625, 'PER_GRAM', 18.00, 12.00, 2.00, 88.00, 92.00, 25.000, 1125.000, 5.000, 25.000, 1137.500, 1125.000, 1040.625),
(2, 1, 'SLV-102', 'Sterling Silver Ring', 1, 1, 1, 2, 1, '7113', 3.00, '890100102', 'RNG-14', 8.200, 0.200, 8.000, 92.50, 7.400, 'FIXED', 250.00, 100.00, 3.00, 88.00, 95.00, 40.000, 320.000, 10.000, 40.000, 328.000, 320.000, 296.000),
(3, 1, 'SLV-103', 'Silver Pooja Thali Set (Kg)', 3, 4, 1, 4, 2, '7114', 3.00, '890100103', 'THL-05', 1.250, 0.000, 1.250, 70.00, 0.875, 'PER_GRAM', 12.00, 8.00, 1.50, 68000.00, 74000.00, 6.000, 7.500, 2.000, 6.000, 7.500, 7.500, 5.250),
(4, 1, 'SLV-104', '999 Fine Silver Bar 100g', 4, 5, 1, 1, 1, '7106', 3.00, '890100104', 'BAR-100', 100.000, 0.000, 100.000, 99.90, 99.900, 'FIXED', 150.00, 0.00, 0.00, 94.50, 96.50, 15.000, 1500.000, 3.000, 15.000, 1500.000, 1500.000, 1498.500),
(5, 1, 'SLV-105', '999 Fine Silver Brick (1 Kg)', 4, 5, 1, 1, 2, '7106', 3.00, '890100105', 'BRK-1KG', 1.000, 0.000, 1.000, 99.90, 0.999, 'FIXED', 500.00, 0.00, 0.00, 94500.00, 96500.00, 4.000, 4.000, 1.000, 4.000, 4.000, 4.000, 3.996);

INSERT INTO `stock_transactions` (`company_id`, `financial_year_id`, `txn_date`, `txn_type`, `reference_type`, `reference_no`, `item_id`, `unit_id`, `qty_in`, `gross_weight_in`, `net_weight_in`, `fine_weight_in`, `rate`, `amount`, `narration`, `created_by`) VALUES
(1, 1, CURDATE(), 'OPENING', 'ITEM_OPENING', 'OPEN-001', 1, 1, 25.000, 1137.500, 1125.000, 1040.625, 88.00, 99000.00, 'Opening Stock', 1),
(1, 1, CURDATE(), 'OPENING', 'ITEM_OPENING', 'OPEN-002', 2, 1, 40.000, 328.000, 320.000, 296.000, 88.00, 28160.00, 'Opening Stock', 1),
(1, 1, CURDATE(), 'OPENING', 'ITEM_OPENING', 'OPEN-003', 3, 2, 6.000, 7.500, 7.500, 5.250, 68000.00, 510000.00, 'Opening Stock', 1),
(1, 1, CURDATE(), 'OPENING', 'ITEM_OPENING', 'OPEN-004', 4, 1, 15.000, 1500.000, 1500.000, 1498.500, 94.50, 141750.00, 'Opening Stock', 1),
(1, 1, CURDATE(), 'OPENING', 'ITEM_OPENING', 'OPEN-005', 5, 2, 4.000, 4.000, 4.000, 3.996, 94500.00, 378000.00, 'Opening Stock', 1);

INSERT INTO `bullion_transactions` (`company_id`, `financial_year_id`, `txn_number`, `txn_date`, `txn_type`, `party_type`, `metal_id`, `gross_weight`, `purity_percent`, `touch`, `fine_weight`, `rate`, `amount`, `total_amount`, `narration`, `created_by`) VALUES
(1, 1, 'BUL-0001', CURDATE(), 'OPENING', 'INTERNAL', 1, 5000.000, 99.90, 99.90, 4995.000, 94.50, 472027.50, 472027.50, 'Opening Silver Bullion Stock', 1);
