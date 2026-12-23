-- Rudra Silver ERP - Complete Normalized Relational Schema
-- Compatible with MySQL 8.0+ / MariaDB 10.4+ (XAMPP)

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE DATABASE IF NOT EXISTS `rudra_silver` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `rudra_silver`;

-- ---------------------------------------------------------
-- 1. SECURITY, ROLES, PERMISSIONS, USERS & AUDIT LOGS
-- ---------------------------------------------------------

DROP TABLE IF EXISTS `audit_logs`;
DROP TABLE IF EXISTS `role_permissions`;
DROP TABLE IF EXISTS `permissions`;
DROP TABLE IF EXISTS `users`;
DROP TABLE IF EXISTS `roles`;

CREATE TABLE `roles` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(60) NOT NULL,
  `code` VARCHAR(40) NOT NULL,
  `description` VARCHAR(255) NULL,
  `is_system` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_roles_code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `permissions` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `module` VARCHAR(60) NOT NULL,
  `action` VARCHAR(40) NOT NULL,
  `code` VARCHAR(100) NOT NULL,
  `description` VARCHAR(255) NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_permissions_code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `role_permissions` (
  `role_id` INT UNSIGNED NOT NULL,
  `permission_id` INT UNSIGNED NOT NULL,
  PRIMARY KEY (`role_id`, `permission_id`),
  CONSTRAINT `fk_rp_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_rp_perm` FOREIGN KEY (`permission_id`) REFERENCES `permissions` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------
-- 2. COMPANY, BRANCHES, FINANCIAL YEARS, SETTINGS
-- ---------------------------------------------------------

DROP TABLE IF EXISTS `app_settings`;
DROP TABLE IF EXISTS `number_series`;
DROP TABLE IF EXISTS `financial_years`;
DROP TABLE IF EXISTS `branches`;
DROP TABLE IF EXISTS `companies`;

CREATE TABLE `companies` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(120) NOT NULL,
  `legal_name` VARCHAR(150) NULL,
  `gstin` VARCHAR(20) NULL,
  `pan` VARCHAR(20) NULL,
  `phone` VARCHAR(40) NULL,
  `mobile` VARCHAR(40) NULL,
  `email` VARCHAR(120) NULL,
  `website` VARCHAR(120) NULL,
  `address_line1` VARCHAR(150) NULL,
  `address_line2` VARCHAR(150) NULL,
  `city` VARCHAR(60) NULL,
  `state` VARCHAR(60) NULL,
  `state_code` VARCHAR(10) NULL,
  `pincode` VARCHAR(15) NULL,
  `logo_url` VARCHAR(255) NULL,
  `signature_url` VARCHAR(255) NULL,
  `bank_name` VARCHAR(100) NULL,
  `bank_account_no` VARCHAR(40) NULL,
  `bank_ifsc` VARCHAR(20) NULL,
  `bank_branch` VARCHAR(80) NULL,
  `invoice_terms` TEXT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `branches` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL,
  `code` VARCHAR(30) NOT NULL,
  `name` VARCHAR(100) NOT NULL,
  `phone` VARCHAR(40) NULL,
  `email` VARCHAR(120) NULL,
  `address` VARCHAR(255) NULL,
  `city` VARCHAR(60) NULL,
  `state` VARCHAR(60) NULL,
  `pincode` VARCHAR(15) NULL,
  `gstin` VARCHAR(20) NULL,
  `is_default` TINYINT(1) NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_branches_code` (`company_id`, `code`),
  CONSTRAINT `fk_branches_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `username` VARCHAR(60) NOT NULL,
  `full_name` VARCHAR(120) NOT NULL,
  `email` VARCHAR(120) NULL,
  `phone` VARCHAR(30) NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `role_id` INT UNSIGNED NOT NULL,
  `company_id` INT UNSIGNED NOT NULL DEFAULT 1,
  `branch_id` INT UNSIGNED NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `last_login_at` DATETIME NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_username` (`username`),
  CONSTRAINT `fk_users_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`),
  CONSTRAINT `fk_users_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `fk_users_branch` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `audit_logs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NULL,
  `action` VARCHAR(40) NOT NULL,
  `module` VARCHAR(60) NOT NULL,
  `record_id` VARCHAR(60) NULL,
  `description` VARCHAR(255) NULL,
  `old_values` JSON NULL,
  `new_values` JSON NULL,
  `ip_address` VARCHAR(45) NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_audit_module` (`module`, `created_at`),
  CONSTRAINT `fk_audit_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `financial_years` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(40) NOT NULL,
  `start_date` DATE NOT NULL,
  `end_date` DATE NOT NULL,
  `is_current` TINYINT(1) NOT NULL DEFAULT 0,
  `is_closed` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_fy_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `number_series` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL,
  `financial_year_id` INT UNSIGNED NULL,
  `document_type` VARCHAR(40) NOT NULL,
  `prefix` VARCHAR(20) NOT NULL DEFAULT '',
  `next_number` INT UNSIGNED NOT NULL DEFAULT 1,
  `padding` TINYINT UNSIGNED NOT NULL DEFAULT 4,
  `suffix` VARCHAR(20) NOT NULL DEFAULT '',
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_series_doc` (`company_id`, `document_type`),
  CONSTRAINT `fk_series_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `app_settings` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL,
  `setting_key` VARCHAR(80) NOT NULL,
  `setting_value` TEXT NULL,
  `setting_group` VARCHAR(40) NOT NULL DEFAULT 'general',
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_setting_key` (`company_id`, `setting_key`),
  CONSTRAINT `fk_settings_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------
-- 3. METAL, PURITY, UNIT, CATEGORY, TAX, RATES
-- ---------------------------------------------------------

DROP TABLE IF EXISTS `daily_rates`;
DROP TABLE IF EXISTS `taxes`;
DROP TABLE IF EXISTS `subcategories`;
DROP TABLE IF EXISTS `categories`;
DROP TABLE IF EXISTS `units`;
DROP TABLE IF EXISTS `purities`;
DROP TABLE IF EXISTS `metals`;

CREATE TABLE `metals` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `code` VARCHAR(20) NOT NULL,
  `name` VARCHAR(60) NOT NULL,
  `default_purity` DECIMAL(6,2) NOT NULL DEFAULT 100.00,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_metals_code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `purities` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `metal_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(50) NOT NULL,
  `purity_percent` DECIMAL(6,2) NOT NULL DEFAULT 99.90,
  `touch` DECIMAL(6,2) NOT NULL DEFAULT 99.90,
  `description` VARCHAR(150) NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_purities_metal` FOREIGN KEY (`metal_id`) REFERENCES `metals` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `units` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `code` VARCHAR(20) NOT NULL,
  `name` VARCHAR(50) NOT NULL,
  `short_name` VARCHAR(15) NOT NULL,
  `uqc` VARCHAR(30) NULL,
  `decimal_places` TINYINT UNSIGNED NOT NULL DEFAULT 3,
  `conversion_to_gram` DECIMAL(12,6) NOT NULL DEFAULT 1.000000,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_units_code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `categories` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `code` VARCHAR(30) NOT NULL,
  `name` VARCHAR(80) NOT NULL,
  `metal_id` INT UNSIGNED NULL,
  `hsn_code` VARCHAR(20) NULL,
  `gst_rate` DECIMAL(5,2) NOT NULL DEFAULT 3.00,
  `description` VARCHAR(255) NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_categories_code` (`code`),
  CONSTRAINT `fk_categories_metal` FOREIGN KEY (`metal_id`) REFERENCES `metals` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `subcategories` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `category_id` INT UNSIGNED NOT NULL,
  `code` VARCHAR(30) NOT NULL,
  `name` VARCHAR(80) NOT NULL,
  `description` VARCHAR(255) NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_subcategories_code` (`category_id`, `code`),
  CONSTRAINT `fk_subcat_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `taxes` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(60) NOT NULL,
  `tax_type` ENUM('GST','IGST','EXEMPT') NOT NULL DEFAULT 'GST',
  `cgst_rate` DECIMAL(5,2) NOT NULL DEFAULT 1.50,
  `sgst_rate` DECIMAL(5,2) NOT NULL DEFAULT 1.50,
  `igst_rate` DECIMAL(5,2) NOT NULL DEFAULT 3.00,
  `total_rate` DECIMAL(5,2) NOT NULL DEFAULT 3.00,
  `is_default` TINYINT(1) NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `daily_rates` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `rate_date` DATE NOT NULL,
  `metal_id` INT UNSIGNED NOT NULL,
  `purity_id` INT UNSIGNED NULL,
  `purchase_rate` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  `sale_rate` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  `unit_id` INT UNSIGNED NOT NULL DEFAULT 1,
  `notes` VARCHAR(255) NULL,
  `created_by` INT UNSIGNED NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_rates_date` (`rate_date`, `metal_id`),
  CONSTRAINT `fk_rates_metal` FOREIGN KEY (`metal_id`) REFERENCES `metals` (`id`),
  CONSTRAINT `fk_rates_purity` FOREIGN KEY (`purity_id`) REFERENCES `purities` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_rates_unit` FOREIGN KEY (`unit_id`) REFERENCES `units` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------
-- 4. ACCOUNTING GROUPS, LEDGERS, BANKS, PAYMENT MODES, PARTIES
-- ---------------------------------------------------------

DROP TABLE IF EXISTS `employees`;
DROP TABLE IF EXISTS `karigars`;
DROP TABLE IF EXISTS `suppliers`;
DROP TABLE IF EXISTS `customers`;
DROP TABLE IF EXISTS `payment_modes`;
DROP TABLE IF EXISTS `banks`;
DROP TABLE IF EXISTS `ledgers`;
DROP TABLE IF EXISTS `account_groups`;

CREATE TABLE `account_groups` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `code` VARCHAR(30) NOT NULL,
  `name` VARCHAR(80) NOT NULL,
  `parent_id` INT UNSIGNED NULL,
  `nature` ENUM('ASSET','LIABILITY','INCOME','EXPENSE','EQUITY') NOT NULL,
  `is_system` TINYINT(1) NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_accgrp_code` (`code`),
  CONSTRAINT `fk_accgrp_parent` FOREIGN KEY (`parent_id`) REFERENCES `account_groups` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `ledgers` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL DEFAULT 1,
  `code` VARCHAR(40) NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `account_group_id` INT UNSIGNED NOT NULL,
  `party_type` ENUM('GENERAL','CUSTOMER','SUPPLIER','KARIGAR','BANK','CASH','EMPLOYEE','TAX') NOT NULL DEFAULT 'GENERAL',
  `opening_balance` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `opening_balance_type` ENUM('DR','CR') NOT NULL DEFAULT 'DR',
  `opening_fine_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `opening_fine_type` ENUM('DR','CR') NOT NULL DEFAULT 'DR',
  `current_balance` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `is_system` TINYINT(1) NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_ledgers_code` (`company_id`, `code`),
  KEY `idx_ledgers_group` (`account_group_id`),
  CONSTRAINT `fk_ledgers_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `fk_ledgers_group` FOREIGN KEY (`account_group_id`) REFERENCES `account_groups` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `banks` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL DEFAULT 1,
  `bank_name` VARCHAR(100) NOT NULL,
  `account_name` VARCHAR(100) NOT NULL,
  `account_number` VARCHAR(40) NOT NULL,
  `ifsc_code` VARCHAR(20) NULL,
  `branch_name` VARCHAR(80) NULL,
  `opening_balance` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `ledger_id` INT UNSIGNED NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_banks_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `fk_banks_ledger` FOREIGN KEY (`ledger_id`) REFERENCES `ledgers` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `payment_modes` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `code` VARCHAR(30) NOT NULL,
  `name` VARCHAR(60) NOT NULL,
  `mode_type` ENUM('CASH','BANK','UPI','CARD','CHEQUE','CREDIT') NOT NULL DEFAULT 'CASH',
  `default_ledger_id` INT UNSIGNED NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_paymode_code` (`code`),
  CONSTRAINT `fk_paymode_ledger` FOREIGN KEY (`default_ledger_id`) REFERENCES `ledgers` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `customers` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL DEFAULT 1,
  `code` VARCHAR(40) NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `phone` VARCHAR(40) NULL,
  `mobile` VARCHAR(40) NULL,
  `email` VARCHAR(120) NULL,
  `gstin` VARCHAR(20) NULL,
  `pan` VARCHAR(20) NULL,
  `address_line1` VARCHAR(150) NULL,
  `address_line2` VARCHAR(150) NULL,
  `city` VARCHAR(60) NULL,
  `state` VARCHAR(60) NULL,
  `pincode` VARCHAR(15) NULL,
  `credit_limit` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `credit_days` INT NOT NULL DEFAULT 0,
  `opening_balance` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `opening_balance_type` ENUM('DR','CR') NOT NULL DEFAULT 'DR',
  `opening_fine_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `ledger_id` INT UNSIGNED NULL,
  `notes` TEXT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `deleted_at` DATETIME NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_cust_code` (`company_id`, `code`),
  KEY `idx_cust_name` (`name`),
  CONSTRAINT `fk_cust_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `fk_cust_ledger` FOREIGN KEY (`ledger_id`) REFERENCES `ledgers` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `suppliers` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL DEFAULT 1,
  `code` VARCHAR(40) NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `contact_person` VARCHAR(100) NULL,
  `phone` VARCHAR(40) NULL,
  `mobile` VARCHAR(40) NULL,
  `email` VARCHAR(120) NULL,
  `gstin` VARCHAR(20) NULL,
  `pan` VARCHAR(20) NULL,
  `address_line1` VARCHAR(150) NULL,
  `address_line2` VARCHAR(150) NULL,
  `city` VARCHAR(60) NULL,
  `state` VARCHAR(60) NULL,
  `pincode` VARCHAR(15) NULL,
  `credit_days` INT NOT NULL DEFAULT 0,
  `opening_balance` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `opening_balance_type` ENUM('DR','CR') NOT NULL DEFAULT 'CR',
  `opening_fine_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `ledger_id` INT UNSIGNED NULL,
  `notes` TEXT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `deleted_at` DATETIME NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_supp_code` (`company_id`, `code`),
  KEY `idx_supp_name` (`name`),
  CONSTRAINT `fk_supp_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `fk_supp_ledger` FOREIGN KEY (`ledger_id`) REFERENCES `ledgers` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `karigars` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL DEFAULT 1,
  `code` VARCHAR(40) NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `phone` VARCHAR(40) NULL,
  `mobile` VARCHAR(40) NULL,
  `address` VARCHAR(200) NULL,
  `city` VARCHAR(60) NULL,
  `specialization` VARCHAR(100) NULL,
  `default_wastage_percent` DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  `default_labour_rate` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `opening_silver_balance` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `opening_cash_balance` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `ledger_id` INT UNSIGNED NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `deleted_at` DATETIME NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_karigar_code` (`company_id`, `code`),
  CONSTRAINT `fk_karigar_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `fk_karigar_ledger` FOREIGN KEY (`ledger_id`) REFERENCES `ledgers` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `employees` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL DEFAULT 1,
  `code` VARCHAR(40) NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `phone` VARCHAR(40) NULL,
  `email` VARCHAR(120) NULL,
  `designation` VARCHAR(80) NULL,
  `department` VARCHAR(80) NULL,
  `joining_date` DATE NULL,
  `salary` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `ledger_id` INT UNSIGNED NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `deleted_at` DATETIME NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_emp_code` (`company_id`, `code`),
  CONSTRAINT `fk_emp_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `fk_emp_ledger` FOREIGN KEY (`ledger_id`) REFERENCES `ledgers` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------
-- 5. ITEM MASTER & INVENTORY
-- ---------------------------------------------------------

DROP TABLE IF EXISTS `stock_transactions`;
DROP TABLE IF EXISTS `items`;

CREATE TABLE `items` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL DEFAULT 1,
  `item_code` VARCHAR(40) NOT NULL,
  `item_name` VARCHAR(120) NOT NULL,
  `category_id` INT UNSIGNED NULL,
  `subcategory_id` INT UNSIGNED NULL,
  `metal_id` INT UNSIGNED NOT NULL DEFAULT 1,
  `purity_id` INT UNSIGNED NULL,
  `unit_id` INT UNSIGNED NOT NULL DEFAULT 1,
  `hsn_code` VARCHAR(20) NULL,
  `gst_rate` DECIMAL(5,2) NOT NULL DEFAULT 3.00,
  `barcode` VARCHAR(60) NULL,
  `design_number` VARCHAR(60) NULL,
  `gross_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `less_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `net_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `purity_percent` DECIMAL(6,2) NOT NULL DEFAULT 99.90,
  `fine_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `making_charge_type` ENUM('FIXED','PER_GRAM','PERCENT') NOT NULL DEFAULT 'PER_GRAM',
  `making_charges` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `labour_rate` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `wastage_percent` DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  `purchase_rate` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  `sales_rate` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  `opening_stock_qty` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `opening_stock_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `min_stock_alert` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `current_qty` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `current_gross_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `current_net_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `current_fine_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `deleted_at` DATETIME NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_item_code` (`company_id`, `item_code`),
  KEY `idx_item_name` (`item_name`),
  KEY `idx_item_barcode` (`barcode`),
  CONSTRAINT `fk_items_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `fk_items_cat` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_items_subcat` FOREIGN KEY (`subcategory_id`) REFERENCES `subcategories` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_items_metal` FOREIGN KEY (`metal_id`) REFERENCES `metals` (`id`),
  CONSTRAINT `fk_items_purity` FOREIGN KEY (`purity_id`) REFERENCES `purities` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_items_unit` FOREIGN KEY (`unit_id`) REFERENCES `units` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `stock_transactions` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL DEFAULT 1,
  `financial_year_id` INT UNSIGNED NULL,
  `txn_date` DATE NOT NULL,
  `txn_type` ENUM('OPENING','PURCHASE','SALE','PURCHASE_RETURN','SALE_RETURN','ADJUSTMENT_IN','ADJUSTMENT_OUT','STOCK_JOURNAL','KARIGAR_ISSUE','KARIGAR_RECEIVE') NOT NULL,
  `reference_type` VARCHAR(40) NULL,
  `reference_id` BIGINT UNSIGNED NULL,
  `reference_no` VARCHAR(50) NULL,
  `item_id` INT UNSIGNED NOT NULL,
  `unit_id` INT UNSIGNED NOT NULL,
  `qty_in` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `qty_out` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `gross_weight_in` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `gross_weight_out` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `net_weight_in` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `net_weight_out` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `fine_weight_in` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `fine_weight_out` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `rate` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  `amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `narration` VARCHAR(255) NULL,
  `created_by` INT UNSIGNED NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_stktxn_item_date` (`item_id`, `txn_date`),
  KEY `idx_stktxn_ref` (`reference_type`, `reference_id`),
  CONSTRAINT `fk_stktxn_item` FOREIGN KEY (`item_id`) REFERENCES `items` (`id`),
  CONSTRAINT `fk_stktxn_unit` FOREIGN KEY (`unit_id`) REFERENCES `units` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------
-- 6. ACCOUNTING VOUCHERS, DAILY BOOKS, CASHBOOK
-- ---------------------------------------------------------

DROP TABLE IF EXISTS `cashbook_entries`;
DROP TABLE IF EXISTS `daily_balances`;
DROP TABLE IF EXISTS `daily_transactions`;
DROP TABLE IF EXISTS `voucher_entries`;
DROP TABLE IF EXISTS `vouchers`;

CREATE TABLE `vouchers` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL DEFAULT 1,
  `branch_id` INT UNSIGNED NULL,
  `financial_year_id` INT UNSIGNED NULL,
  `voucher_number` VARCHAR(40) NOT NULL,
  `voucher_date` DATE NOT NULL,
  `voucher_type` ENUM('RECEIPT','PAYMENT','CONTRA','JOURNAL','SALES','PURCHASE','SALES_RETURN','PURCHASE_RETURN','EXPENSE','OPENING','BULLION','KARIGAR') NOT NULL,
  `reference_type` VARCHAR(40) NULL,
  `reference_id` BIGINT UNSIGNED NULL,
  `reference_no` VARCHAR(50) NULL,
  `payment_mode_id` INT UNSIGNED NULL,
  `total_debit` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `total_credit` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `narration` VARCHAR(500) NULL,
  `status` ENUM('POSTED','CANCELLED') NOT NULL DEFAULT 'POSTED',
  `created_by` INT UNSIGNED NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_voucher_no` (`company_id`, `voucher_type`, `voucher_number`),
  KEY `idx_voucher_date` (`voucher_date`, `voucher_type`),
  CONSTRAINT `fk_vouchers_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `voucher_entries` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `voucher_id` BIGINT UNSIGNED NOT NULL,
  `ledger_id` INT UNSIGNED NOT NULL,
  `entry_type` ENUM('DR','CR') NOT NULL,
  `debit_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `credit_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `fine_weight_dr` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `fine_weight_cr` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `line_narration` VARCHAR(255) NULL,
  PRIMARY KEY (`id`),
  KEY `idx_ve_ledger` (`ledger_id`),
  CONSTRAINT `fk_ve_voucher` FOREIGN KEY (`voucher_id`) REFERENCES `vouchers` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ve_ledger` FOREIGN KEY (`ledger_id`) REFERENCES `ledgers` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `daily_transactions` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL DEFAULT 1,
  `financial_year_id` INT UNSIGNED NULL,
  `txn_date` DATE NOT NULL,
  `voucher_id` BIGINT UNSIGNED NOT NULL,
  `voucher_type` VARCHAR(30) NOT NULL,
  `voucher_number` VARCHAR(40) NOT NULL,
  `ledger_id` INT UNSIGNED NOT NULL,
  `particulars` VARCHAR(200) NOT NULL,
  `debit_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `credit_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `payment_mode` VARCHAR(40) NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_dt_date` (`txn_date`),
  CONSTRAINT `fk_dt_voucher` FOREIGN KEY (`voucher_id`) REFERENCES `vouchers` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_dt_ledger` FOREIGN KEY (`ledger_id`) REFERENCES `ledgers` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `daily_balances` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL DEFAULT 1,
  `balance_date` DATE NOT NULL,
  `opening_cash` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `cash_receipts` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `cash_payments` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `closing_cash` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `opening_bank` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `bank_receipts` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `bank_payments` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `closing_bank` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_daily_bal` (`company_id`, `balance_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `cashbook_entries` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL DEFAULT 1,
  `financial_year_id` INT UNSIGNED NULL,
  `entry_date` DATE NOT NULL,
  `voucher_id` BIGINT UNSIGNED NOT NULL,
  `voucher_number` VARCHAR(40) NOT NULL,
  `voucher_type` VARCHAR(30) NOT NULL,
  `book_type` ENUM('CASH','BANK') NOT NULL DEFAULT 'CASH',
  `ledger_id` INT UNSIGNED NOT NULL,
  `bank_id` INT UNSIGNED NULL,
  `particulars` VARCHAR(200) NOT NULL,
  `receipt_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `payment_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `narration` VARCHAR(255) NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_cb_date` (`entry_date`, `book_type`),
  CONSTRAINT `fk_cb_voucher` FOREIGN KEY (`voucher_id`) REFERENCES `vouchers` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_cb_ledger` FOREIGN KEY (`ledger_id`) REFERENCES `ledgers` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------
-- 7. PURCHASE, PURCHASE RETURN, SALES, SALES RETURN
-- ---------------------------------------------------------

DROP TABLE IF EXISTS `purchase_return_items`;
DROP TABLE IF EXISTS `purchase_returns`;
DROP TABLE IF EXISTS `purchase_items`;
DROP TABLE IF EXISTS `purchases`;
DROP TABLE IF EXISTS `sale_return_items`;
DROP TABLE IF EXISTS `sale_returns`;
DROP TABLE IF EXISTS `sale_items`;
DROP TABLE IF EXISTS `sales`;

CREATE TABLE `purchases` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL DEFAULT 1,
  `branch_id` INT UNSIGNED NULL,
  `financial_year_id` INT UNSIGNED NULL,
  `invoice_number` VARCHAR(40) NOT NULL,
  `supplier_invoice_no` VARCHAR(50) NULL,
  `purchase_date` DATE NOT NULL,
  `supplier_id` INT UNSIGNED NOT NULL,
  `payment_mode_id` INT UNSIGNED NULL,
  `subtotal` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `making_total` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `labour_total` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `discount_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `taxable_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `cgst_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `sgst_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `igst_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `gst_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `round_off` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `total_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `paid_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `balance_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `total_qty` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `total_gross_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `total_net_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `total_fine_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `status` ENUM('POSTED','CANCELLED') NOT NULL DEFAULT 'POSTED',
  `voucher_id` BIGINT UNSIGNED NULL,
  `notes` TEXT NULL,
  `created_by` INT UNSIGNED NULL,
  `deleted_at` DATETIME NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_purchase_inv` (`company_id`, `invoice_number`),
  KEY `idx_purchase_date` (`purchase_date`),
  CONSTRAINT `fk_pur_supplier` FOREIGN KEY (`supplier_id`) REFERENCES `suppliers` (`id`),
  CONSTRAINT `fk_pur_voucher` FOREIGN KEY (`voucher_id`) REFERENCES `vouchers` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `purchase_items` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `purchase_id` BIGINT UNSIGNED NOT NULL,
  `item_id` INT UNSIGNED NOT NULL,
  `item_name` VARCHAR(120) NOT NULL,
  `unit_id` INT UNSIGNED NOT NULL,
  `purity_id` INT UNSIGNED NULL,
  `qty` DECIMAL(14,3) NOT NULL DEFAULT 1.000,
  `gross_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `less_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `net_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `purity_percent` DECIMAL(6,2) NOT NULL DEFAULT 99.90,
  `wastage_percent` DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  `wastage_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `fine_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `rate` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  `metal_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `making_charges` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `labour_charges` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `discount_amount` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `taxable_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `gst_rate` DECIMAL(5,2) NOT NULL DEFAULT 3.00,
  `gst_amount` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `line_total` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_pi_purchase` FOREIGN KEY (`purchase_id`) REFERENCES `purchases` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_pi_item` FOREIGN KEY (`item_id`) REFERENCES `items` (`id`),
  CONSTRAINT `fk_pi_unit` FOREIGN KEY (`unit_id`) REFERENCES `units` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `purchase_returns` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL DEFAULT 1,
  `branch_id` INT UNSIGNED NULL,
  `financial_year_id` INT UNSIGNED NULL,
  `return_number` VARCHAR(40) NOT NULL,
  `return_date` DATE NOT NULL,
  `purchase_id` BIGINT UNSIGNED NULL,
  `supplier_id` INT UNSIGNED NOT NULL,
  `payment_mode_id` INT UNSIGNED NULL,
  `subtotal` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `gst_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `round_off` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `total_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `refund_received` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `balance_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `total_qty` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `total_net_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `total_fine_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `status` ENUM('POSTED','CANCELLED') NOT NULL DEFAULT 'POSTED',
  `voucher_id` BIGINT UNSIGNED NULL,
  `notes` TEXT NULL,
  `created_by` INT UNSIGNED NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_pur_ret_no` (`company_id`, `return_number`),
  CONSTRAINT `fk_pret_supplier` FOREIGN KEY (`supplier_id`) REFERENCES `suppliers` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `purchase_return_items` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `purchase_return_id` BIGINT UNSIGNED NOT NULL,
  `item_id` INT UNSIGNED NOT NULL,
  `item_name` VARCHAR(120) NOT NULL,
  `unit_id` INT UNSIGNED NOT NULL,
  `qty` DECIMAL(14,3) NOT NULL DEFAULT 1.000,
  `gross_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `net_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `purity_percent` DECIMAL(6,2) NOT NULL DEFAULT 99.90,
  `fine_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `rate` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  `gst_rate` DECIMAL(5,2) NOT NULL DEFAULT 3.00,
  `gst_amount` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `line_total` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_pri_ret` FOREIGN KEY (`purchase_return_id`) REFERENCES `purchase_returns` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_pri_item` FOREIGN KEY (`item_id`) REFERENCES `items` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `sales` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL DEFAULT 1,
  `branch_id` INT UNSIGNED NULL,
  `financial_year_id` INT UNSIGNED NULL,
  `invoice_number` VARCHAR(40) NOT NULL,
  `invoice_date` DATE NOT NULL,
  `customer_id` INT UNSIGNED NOT NULL,
  `payment_mode_id` INT UNSIGNED NULL,
  `subtotal` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `making_total` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `labour_total` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `discount_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `taxable_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `cgst_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `sgst_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `igst_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `gst_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `round_off` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `total_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `received_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `balance_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `total_qty` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `total_gross_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `total_net_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `total_fine_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `status` ENUM('POSTED','CANCELLED') NOT NULL DEFAULT 'POSTED',
  `voucher_id` BIGINT UNSIGNED NULL,
  `notes` TEXT NULL,
  `created_by` INT UNSIGNED NULL,
  `deleted_at` DATETIME NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sale_inv` (`company_id`, `invoice_number`),
  KEY `idx_sale_date` (`invoice_date`),
  CONSTRAINT `fk_sale_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`),
  CONSTRAINT `fk_sale_voucher` FOREIGN KEY (`voucher_id`) REFERENCES `vouchers` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `sale_items` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `sale_id` BIGINT UNSIGNED NOT NULL,
  `item_id` INT UNSIGNED NOT NULL,
  `item_name` VARCHAR(120) NOT NULL,
  `hsn_code` VARCHAR(20) NULL,
  `unit_id` INT UNSIGNED NOT NULL,
  `purity_id` INT UNSIGNED NULL,
  `qty` DECIMAL(14,3) NOT NULL DEFAULT 1.000,
  `gross_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `less_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `net_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `purity_percent` DECIMAL(6,2) NOT NULL DEFAULT 99.90,
  `wastage_percent` DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  `wastage_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `fine_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `rate` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  `metal_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `making_charges` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `labour_charges` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `discount_amount` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `taxable_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `gst_rate` DECIMAL(5,2) NOT NULL DEFAULT 3.00,
  `gst_amount` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `line_total` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_si_sale` FOREIGN KEY (`sale_id`) REFERENCES `sales` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_si_item` FOREIGN KEY (`item_id`) REFERENCES `items` (`id`),
  CONSTRAINT `fk_si_unit` FOREIGN KEY (`unit_id`) REFERENCES `units` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `sale_returns` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL DEFAULT 1,
  `branch_id` INT UNSIGNED NULL,
  `financial_year_id` INT UNSIGNED NULL,
  `return_number` VARCHAR(40) NOT NULL,
  `return_date` DATE NOT NULL,
  `sale_id` BIGINT UNSIGNED NULL,
  `customer_id` INT UNSIGNED NOT NULL,
  `payment_mode_id` INT UNSIGNED NULL,
  `subtotal` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `gst_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `round_off` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `total_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `refund_paid` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `balance_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `total_qty` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `total_net_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `total_fine_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `status` ENUM('POSTED','CANCELLED') NOT NULL DEFAULT 'POSTED',
  `voucher_id` BIGINT UNSIGNED NULL,
  `notes` TEXT NULL,
  `created_by` INT UNSIGNED NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sale_ret_no` (`company_id`, `return_number`),
  CONSTRAINT `fk_sret_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `sale_return_items` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `sale_return_id` BIGINT UNSIGNED NOT NULL,
  `item_id` INT UNSIGNED NOT NULL,
  `item_name` VARCHAR(120) NOT NULL,
  `unit_id` INT UNSIGNED NOT NULL,
  `qty` DECIMAL(14,3) NOT NULL DEFAULT 1.000,
  `gross_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `net_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `purity_percent` DECIMAL(6,2) NOT NULL DEFAULT 99.90,
  `fine_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `rate` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  `gst_rate` DECIMAL(5,2) NOT NULL DEFAULT 3.00,
  `gst_amount` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `line_total` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_sri_ret` FOREIGN KEY (`sale_return_id`) REFERENCES `sale_returns` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_sri_item` FOREIGN KEY (`item_id`) REFERENCES `items` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------
-- 8. SILVER BULLION & KARIGAR JOB WORK
-- ---------------------------------------------------------

DROP TABLE IF EXISTS `karigar_transactions`;
DROP TABLE IF EXISTS `job_orders`;
DROP TABLE IF EXISTS `bullion_transactions`;

CREATE TABLE `bullion_transactions` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL DEFAULT 1,
  `financial_year_id` INT UNSIGNED NULL,
  `txn_number` VARCHAR(40) NOT NULL,
  `txn_date` DATE NOT NULL,
  `txn_type` ENUM('OPENING','PURCHASE','SALE','RECEIPT','ISSUE') NOT NULL,
  `party_type` ENUM('CUSTOMER','SUPPLIER','KARIGAR','INTERNAL') NOT NULL DEFAULT 'INTERNAL',
  `party_id` INT UNSIGNED NULL,
  `ledger_id` INT UNSIGNED NULL,
  `metal_id` INT UNSIGNED NOT NULL DEFAULT 1,
  `gross_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `purity_percent` DECIMAL(6,2) NOT NULL DEFAULT 99.90,
  `touch` DECIMAL(6,2) NOT NULL DEFAULT 99.90,
  `fine_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `rate` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  `amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `gst_amount` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `total_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `payment_mode_id` INT UNSIGNED NULL,
  `voucher_id` BIGINT UNSIGNED NULL,
  `narration` VARCHAR(255) NULL,
  `created_by` INT UNSIGNED NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_bullion_no` (`company_id`, `txn_number`),
  KEY `idx_bullion_date` (`txn_date`, `txn_type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `job_orders` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL DEFAULT 1,
  `financial_year_id` INT UNSIGNED NULL,
  `order_number` VARCHAR(40) NOT NULL,
  `order_date` DATE NOT NULL,
  `due_date` DATE NULL,
  `karigar_id` INT UNSIGNED NOT NULL,
  `customer_id` INT UNSIGNED NULL,
  `item_description` VARCHAR(200) NOT NULL,
  `target_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `target_purity` DECIMAL(6,2) NOT NULL DEFAULT 92.50,
  `status` ENUM('PENDING','IN_PROGRESS','COMPLETED','CANCELLED') NOT NULL DEFAULT 'PENDING',
  `notes` TEXT NULL,
  `created_by` INT UNSIGNED NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_job_order_no` (`company_id`, `order_number`),
  CONSTRAINT `fk_jo_karigar` FOREIGN KEY (`karigar_id`) REFERENCES `karigars` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `karigar_transactions` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL DEFAULT 1,
  `financial_year_id` INT UNSIGNED NULL,
  `txn_number` VARCHAR(40) NOT NULL,
  `txn_date` DATE NOT NULL,
  `txn_type` ENUM('SILVER_ISSUE','ITEM_ISSUE','WORK_RECEIVE','FINISHED_RECEIVE','LABOUR_PAYMENT') NOT NULL,
  `karigar_id` INT UNSIGNED NOT NULL,
  `job_order_id` INT UNSIGNED NULL,
  `item_id` INT UNSIGNED NULL,
  `unit_id` INT UNSIGNED NOT NULL DEFAULT 1,
  `qty` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `gross_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `purity_percent` DECIMAL(6,2) NOT NULL DEFAULT 92.50,
  `fine_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `wastage_percent` DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  `wastage_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `net_fine_weight` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `weight_difference` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `labour_charges` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `payment_mode_id` INT UNSIGNED NULL,
  `voucher_id` BIGINT UNSIGNED NULL,
  `narration` VARCHAR(255) NULL,
  `created_by` INT UNSIGNED NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_kt_no` (`company_id`, `txn_number`),
  CONSTRAINT `fk_kt_karigar` FOREIGN KEY (`karigar_id`) REFERENCES `karigars` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;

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

