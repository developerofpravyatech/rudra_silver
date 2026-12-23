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
