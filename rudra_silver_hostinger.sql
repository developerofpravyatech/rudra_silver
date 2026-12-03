-- MariaDB dump 10.19  Distrib 10.4.32-MariaDB, for Win64 (AMD64)
--
-- Host: localhost    Database: rudra_silver
-- ------------------------------------------------------
-- Server version	10.4.32-MariaDB

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Current Database: `rudra_silver`
--

--
-- Table structure for table `account_groups`
--

DROP TABLE IF EXISTS `account_groups`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `account_groups` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `parent_id` int(10) unsigned DEFAULT NULL,
  `name` varchar(100) NOT NULL,
  `nature` enum('ASSET','LIABILITY','INCOME','EXPENSE') NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`),
  KEY `fk_group_parent` (`parent_id`),
  CONSTRAINT `fk_group_parent` FOREIGN KEY (`parent_id`) REFERENCES `account_groups` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `account_groups`
--

LOCK TABLES `account_groups` WRITE;
/*!40000 ALTER TABLE `account_groups` DISABLE KEYS */;
INSERT INTO `account_groups` VALUES (1,NULL,'Sundry Debtors (Customers)','ASSET'),(2,NULL,'Sundry Creditors (Suppliers)','LIABILITY'),(3,NULL,'Karigar (Artisans & Workshop)','LIABILITY'),(4,NULL,'Cash in Hand','ASSET'),(5,NULL,'Bank Accounts','ASSET'),(6,NULL,'Girvi Loan Borrowers','ASSET');
/*!40000 ALTER TABLE `account_groups` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `accounts`
--

DROP TABLE IF EXISTS `accounts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `accounts` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `account_code` varchar(30) NOT NULL,
  `group_id` int(10) unsigned NOT NULL,
  `name` varchar(120) NOT NULL,
  `company_name` varchar(120) DEFAULT NULL,
  `account_type` enum('CUSTOMER','SUPPLIER','KARIGAR','BROKER','BANK','CASH','EXPENSE','GIRVI_LOAN') NOT NULL,
  `mobile` varchar(30) NOT NULL,
  `phone` varchar(30) DEFAULT NULL,
  `email` varchar(100) DEFAULT NULL,
  `address` varchar(255) DEFAULT NULL,
  `city` varchar(60) DEFAULT NULL,
  `state` varchar(60) DEFAULT 'Gujarat',
  `gstin` varchar(20) DEFAULT NULL,
  `pan_no` varchar(15) DEFAULT NULL,
  `aadhaar_no` varchar(20) DEFAULT NULL,
  `dob` date DEFAULT NULL,
  `anniversary_date` date DEFAULT NULL,
  `credit_days` int(10) unsigned DEFAULT 0,
  `credit_limit_inr` decimal(14,2) DEFAULT 0.00,
  `balance_inr` decimal(15,2) DEFAULT 0.00 COMMENT 'Cash / INR Balance (+Dr, -Cr)',
  `balance_fine_gold` decimal(12,3) DEFAULT 0.000 COMMENT 'Pure Gold in Grams (+Dr, -Cr)',
  `balance_fine_silver` decimal(12,3) DEFAULT 0.000 COMMENT 'Pure Silver in Grams (+Dr, -Cr)',
  `default_labour_rate` decimal(10,2) DEFAULT 0.00,
  `default_wastage_percent` decimal(5,2) DEFAULT 0.00,
  `permissible_loss_percent` decimal(5,2) DEFAULT 0.00,
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `account_code` (`account_code`),
  KEY `fk_accounts_group` (`group_id`),
  CONSTRAINT `fk_accounts_group` FOREIGN KEY (`group_id`) REFERENCES `account_groups` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `accounts`
--

LOCK TABLES `accounts` WRITE;
/*!40000 ALTER TABLE `accounts` DISABLE KEYS */;
INSERT INTO `accounts` VALUES (1,'CUST-001',1,'Ramesh Patel','Patel Ornaments','CUSTOMER','9876543210',NULL,NULL,NULL,'Rajkot','Gujarat',NULL,NULL,NULL,NULL,NULL,0,0.00,12499.76,0.000,35.700,0.00,0.00,0.00,1,'2026-11-18 12:51:44','2026-11-20 09:08:46'),(2,'CUST-002',1,'Priya Shah','Individual Retail','CUSTOMER','9876543211',NULL,NULL,NULL,'Ahmedabad','Gujarat',NULL,NULL,NULL,NULL,NULL,0,0.00,0.00,0.000,0.000,0.00,0.00,0.00,1,'2026-11-18 12:51:44','2026-11-18 12:51:44'),(3,'CUST-003',1,'Walk-in Customer','Retail Counter','CUSTOMER','9999999999',NULL,NULL,NULL,'Rajkot','Gujarat',NULL,NULL,NULL,NULL,NULL,0,0.00,0.00,0.000,0.000,0.00,0.00,0.00,1,'2026-11-18 12:51:44','2026-11-18 12:51:44'),(4,'SUPP-001',2,'MMTC Bullion Refineries','MMTC-PAMP India','SUPPLIER','9822001122',NULL,NULL,NULL,'New Delhi','Gujarat',NULL,NULL,NULL,NULL,NULL,0,0.00,-150000.00,0.000,-1250.000,0.00,0.00,0.00,1,'2026-11-18 12:51:44','2026-11-18 12:51:44'),(5,'SUPP-002',2,'Silver Craft Impex','Silver Craft Impex Ltd','SUPPLIER','9822003344',NULL,NULL,NULL,'Surat','Gujarat',NULL,NULL,NULL,NULL,NULL,0,0.00,-45000.00,0.000,-320.500,0.00,0.00,0.00,1,'2026-11-18 12:51:44','2026-11-18 12:51:44'),(6,'KARI-001',3,'Babubhai Payalwala','Shreeji Silver Workshop','KARIGAR','9824005566',NULL,NULL,NULL,'Rajkot','Gujarat',NULL,NULL,NULL,NULL,NULL,0,0.00,8500.00,0.000,185.400,45.00,2.50,0.80,1,'2026-11-18 12:51:44','2026-11-18 12:51:44'),(7,'KARI-002',3,'Mansukh Art Jewellers','Mansukh Karigar Works','KARIGAR','9824007788',NULL,NULL,NULL,'Rajkot','Gujarat',NULL,NULL,NULL,NULL,NULL,0,0.00,4200.00,0.000,92.150,55.00,3.00,1.00,1,'2026-11-18 12:51:44','2026-11-18 12:51:44'),(8,'CASH-MAIN',4,'Showroom Cash Drawer','Rudra Silver','CASH','9876543210',NULL,NULL,NULL,'Rajkot','Gujarat',NULL,NULL,NULL,NULL,NULL,0,0.00,85400.00,0.000,0.000,0.00,0.00,0.00,1,'2026-11-18 12:51:44','2026-11-18 12:51:44'),(9,'BANK-HDFC',5,'HDFC Current Account (9820)','HDFC Bank Ltd','BANK','9876543210',NULL,NULL,NULL,'Rajkot','Gujarat',NULL,NULL,NULL,NULL,NULL,0,0.00,542000.00,0.000,0.000,0.00,0.00,0.00,1,'2026-11-18 12:51:44','2026-11-18 12:51:44');
/*!40000 ALTER TABLE `accounts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `branches`
--

DROP TABLE IF EXISTS `branches`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `branches` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `code` varchar(20) NOT NULL,
  `name` varchar(100) NOT NULL,
  `address` varchar(255) DEFAULT NULL,
  `city` varchar(50) DEFAULT NULL,
  `state` varchar(50) DEFAULT 'Gujarat',
  `pincode` varchar(10) DEFAULT NULL,
  `phone` varchar(30) DEFAULT NULL,
  `gstin` varchar(20) DEFAULT NULL,
  `pan_no` varchar(15) DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `branches`
--

LOCK TABLES `branches` WRITE;
/*!40000 ALTER TABLE `branches` DISABLE KEYS */;
INSERT INTO `branches` VALUES (1,'HO-RAJ','Rudra Silver Head Office','Soni Bazar, Palace Road','Rajkot','Gujarat','360001','9876543210','24ABCDE1234F1Z5','ABCDE1234F',1,'2026-11-18 12:51:44','2026-11-18 12:51:44'),(2,'BR-AHM','Rudra Silver Wholesale Branch','Manek Chowk','Ahmedabad','Gujarat','380001','9876543211','24ABCDE1234F1Z6','ABCDE1234F',1,'2026-11-18 12:51:44','2026-11-18 12:51:44');
/*!40000 ALTER TABLE `branches` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `bullion_saudas`
--

DROP TABLE IF EXISTS `bullion_saudas`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `bullion_saudas` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `sauda_no` int(10) unsigned NOT NULL,
  `party_id` int(10) unsigned NOT NULL,
  `sauda_date` date NOT NULL,
  `metal_type` enum('GOLD','SILVER') NOT NULL,
  `order_type` enum('BUY','SELL') NOT NULL,
  `booked_rate` decimal(12,2) NOT NULL,
  `total_quantity_grams` decimal(12,3) NOT NULL,
  `delivered_quantity_grams` decimal(12,3) DEFAULT 0.000,
  `due_date` date DEFAULT NULL,
  `badla_rate` decimal(10,2) DEFAULT 0.00 COMMENT 'Carrying interest / badla charges',
  `status` enum('OPEN','PARTIALLY_DELIVERED','COMPLETED','CANCELLED') DEFAULT 'OPEN',
  PRIMARY KEY (`id`),
  UNIQUE KEY `sauda_no` (`sauda_no`),
  KEY `fk_sauda_party` (`party_id`),
  CONSTRAINT `fk_sauda_party` FOREIGN KEY (`party_id`) REFERENCES `accounts` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `bullion_saudas`
--

LOCK TABLES `bullion_saudas` WRITE;
/*!40000 ALTER TABLE `bullion_saudas` DISABLE KEYS */;
INSERT INTO `bullion_saudas` VALUES (1,1001,4,'2026-11-16','SILVER','BUY',149500.00,1000.000,0.000,'2026-11-21',0.00,'OPEN');
/*!40000 ALTER TABLE `bullion_saudas` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `categories`
--

DROP TABLE IF EXISTS `categories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `categories` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `metal_type` enum('GOLD','SILVER','PLATINUM','DIAMOND') NOT NULL,
  `name` varchar(80) NOT NULL,
  `hsn_code` varchar(20) DEFAULT '7113',
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `categories`
--

LOCK TABLES `categories` WRITE;
/*!40000 ALTER TABLE `categories` DISABLE KEYS */;
INSERT INTO `categories` VALUES (1,'SILVER','Payal & Anklets','7113'),(2,'SILVER','Kandora & Kamarbandh','7113'),(3,'SILVER','Kada & Bangles','7113'),(4,'SILVER','Silver Utensils & Thali Sets','7114'),(5,'SILVER','Silver Coins & Bars','7106');
/*!40000 ALTER TABLE `categories` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `counters`
--

DROP TABLE IF EXISTS `counters`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `counters` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `branch_id` int(10) unsigned NOT NULL,
  `code` varchar(20) NOT NULL,
  `name` varchar(100) NOT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `fk_counters_branch` (`branch_id`),
  CONSTRAINT `fk_counters_branch` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `counters`
--

LOCK TABLES `counters` WRITE;
/*!40000 ALTER TABLE `counters` DISABLE KEYS */;
INSERT INTO `counters` VALUES (1,1,'C1-ORNA','Silver Ornaments & Payal Counter',1,'2026-11-18 12:51:44'),(2,1,'C2-BULL','Bullion, Utensils & Pooja Counter',1,'2026-11-18 12:51:44'),(3,2,'C3-WHOLE','Wholesale Delivery Counter',1,'2026-11-18 12:51:44');
/*!40000 ALTER TABLE `counters` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `daily_balance`
--

DROP TABLE IF EXISTS `daily_balance`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `daily_balance` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `party_id` bigint(20) unsigned DEFAULT NULL,
  `account_name` varchar(255) NOT NULL,
  `city` varchar(100) DEFAULT NULL,
  `mobile` varchar(20) DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `balance_date` date DEFAULT NULL,
  `payment_date` date DEFAULT NULL,
  `gold_fine` decimal(15,3) DEFAULT 0.000,
  `silver_fine` decimal(15,3) DEFAULT 0.000,
  `amount` decimal(15,2) DEFAULT 0.00,
  `diamond_weight` decimal(15,3) DEFAULT 0.000,
  `stone_weight` decimal(15,3) DEFAULT 0.000,
  `gold_gross_weight` decimal(15,3) DEFAULT 0.000,
  `silver_gross_weight` decimal(15,3) DEFAULT 0.000,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_party_id` (`party_id`),
  KEY `idx_balance_date` (`balance_date`),
  KEY `idx_account_name` (`account_name`),
  KEY `idx_city` (`city`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `daily_balance`
--

LOCK TABLES `daily_balance` WRITE;
/*!40000 ALTER TABLE `daily_balance` DISABLE KEYS */;
INSERT INTO `daily_balance` VALUES (1,1,'ASHAPURA JEWELLERS','MEHSANA','9408297407',NULL,'2026-11-20','2026-11-20',0.000,2620.000,0.00,0.000,0.000,0.000,0.000,'2026-11-20 12:16:32','2026-11-20 12:16:32'),(2,2,'ATUL BHAI','RAJKOT','9913606030',NULL,'2026-11-20','2026-11-20',0.000,-24119.000,-14045.00,0.000,0.000,0.000,0.000,'2026-11-20 12:16:32','2026-11-20 12:16:32'),(3,3,'AYSHA JEWELLERS','MORBI',NULL,NULL,'2026-11-20','2026-11-20',0.000,0.000,520.00,0.000,0.000,0.000,0.000,'2026-11-20 12:16:32','2026-11-20 12:16:32'),(4,4,'BALAJI JEWELLERS','KHEDBHRMA',NULL,NULL,'2026-11-20','2026-11-20',0.000,519.000,-30100.00,0.000,0.000,0.000,0.000,'2026-11-20 12:16:32','2026-11-20 12:16:32'),(5,5,'BHAVESH BHAI MANDLI','RAJKOT',NULL,NULL,'2026-11-20','2026-11-20',0.000,-2323.000,-31994.00,0.000,0.000,0.000,0.000,'2026-11-20 12:16:32','2026-11-20 12:16:32');
/*!40000 ALTER TABLE `daily_balance` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `daily_board_rates`
--

DROP TABLE IF EXISTS `daily_board_rates`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `daily_board_rates` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `rate_date` date NOT NULL,
  `gold_24k_buy_rate` decimal(10,2) NOT NULL COMMENT 'per 10g',
  `gold_24k_sell_rate` decimal(10,2) NOT NULL COMMENT 'per 10g',
  `gold_22k_rate` decimal(10,2) NOT NULL COMMENT 'per 10g',
  `silver_pure_buy_rate` decimal(10,2) NOT NULL COMMENT 'per 1kg',
  `silver_pure_sell_rate` decimal(10,2) NOT NULL COMMENT 'per 1kg',
  `silver_925_rate` decimal(10,2) NOT NULL COMMENT 'per 1kg',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `rate_date` (`rate_date`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `daily_board_rates`
--

LOCK TABLES `daily_board_rates` WRITE;
/*!40000 ALTER TABLE `daily_board_rates` DISABLE KEYS */;
INSERT INTO `daily_board_rates` VALUES (1,'2026-11-18',76500.00,77000.00,70500.00,150000.00,152000.00,139000.00,'2026-11-18 12:51:44'),(2,'2026-11-19',78000.00,78500.00,71900.00,91500.00,92000.00,150000.00,'2026-11-19 05:40:08');
/*!40000 ALTER TABLE `daily_board_rates` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `girvi_loans`
--

DROP TABLE IF EXISTS `girvi_loans`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `girvi_loans` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `loan_no` int(10) unsigned NOT NULL,
  `customer_id` int(10) unsigned NOT NULL,
  `branch_id` int(10) unsigned NOT NULL,
  `loan_date` date NOT NULL,
  `principal_amount` decimal(14,2) NOT NULL,
  `monthly_interest_rate` decimal(5,2) NOT NULL COMMENT 'Monthly % e.g. 1.50%',
  `metal_type` enum('GOLD','SILVER') NOT NULL,
  `pledged_gross_wt` decimal(10,3) NOT NULL,
  `pledged_less_wt` decimal(10,3) DEFAULT 0.000,
  `pledged_net_wt` decimal(10,3) NOT NULL,
  `purity_touch` decimal(6,2) NOT NULL,
  `valuation_amount` decimal(14,2) NOT NULL,
  `ornaments_description` varchar(255) NOT NULL,
  `vault_bag_number` varchar(50) DEFAULT NULL,
  `status` enum('ACTIVE','REDEEMED','AUCTIONED','DEFAULTED') DEFAULT 'ACTIVE',
  `redeemed_date` date DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `loan_no` (`loan_no`),
  KEY `fk_girvi_customer` (`customer_id`),
  KEY `fk_girvi_branch` (`branch_id`),
  CONSTRAINT `fk_girvi_branch` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`id`),
  CONSTRAINT `fk_girvi_customer` FOREIGN KEY (`customer_id`) REFERENCES `accounts` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `girvi_loans`
--

LOCK TABLES `girvi_loans` WRITE;
/*!40000 ALTER TABLE `girvi_loans` DISABLE KEYS */;
INSERT INTO `girvi_loans` VALUES (1,501,1,1,'2026-10-04',10000.00,1.50,'SILVER',120.000,2.000,118.000,80.00,14160.00,'Silver Traditional Payal 1 Pair (Ghungroo stones)','VAULT-BAG-042','ACTIVE',NULL,'2026-11-18 12:51:44');
/*!40000 ALTER TABLE `girvi_loans` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `girvi_receipts`
--

DROP TABLE IF EXISTS `girvi_receipts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `girvi_receipts` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `loan_id` bigint(20) unsigned NOT NULL,
  `receipt_date` date NOT NULL,
  `principal_received` decimal(14,2) DEFAULT 0.00,
  `interest_received` decimal(14,2) DEFAULT 0.00,
  `discount_allowed` decimal(10,2) DEFAULT 0.00,
  `total_received` decimal(14,2) NOT NULL,
  `payment_mode` enum('CASH','UPI','BANK_TRANSFER') DEFAULT 'CASH',
  `narration` varchar(200) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `fk_grcpt_loan` (`loan_id`),
  CONSTRAINT `fk_grcpt_loan` FOREIGN KEY (`loan_id`) REFERENCES `girvi_loans` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `girvi_receipts`
--

LOCK TABLES `girvi_receipts` WRITE;
/*!40000 ALTER TABLE `girvi_receipts` DISABLE KEYS */;
INSERT INTO `girvi_receipts` VALUES (1,1,'2026-11-03',0.00,150.00,0.00,150.00,'CASH','1st Month Interest Received');
/*!40000 ALTER TABLE `girvi_receipts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `inventory_tags`
--

DROP TABLE IF EXISTS `inventory_tags`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `inventory_tags` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tag_number` varchar(50) NOT NULL COMMENT 'Barcode / Printed Tag ID',
  `rfid_epc` varchar(64) DEFAULT NULL COMMENT 'RFID Electronic Product Code',
  `item_id` int(10) unsigned NOT NULL,
  `purity_stamp_id` int(10) unsigned NOT NULL,
  `counter_id` int(10) unsigned DEFAULT NULL,
  `tray_number` varchar(30) DEFAULT NULL,
  `gross_weight` decimal(10,3) NOT NULL,
  `less_weight` decimal(10,3) DEFAULT 0.000,
  `net_weight` decimal(10,3) NOT NULL,
  `purity_touch` decimal(6,2) NOT NULL,
  `wastage_percent` decimal(6,2) DEFAULT 0.00,
  `fine_weight` decimal(10,3) NOT NULL COMMENT 'Net Weight * (Touch + Wastage) / 100',
  `labour_rate` decimal(10,2) DEFAULT 0.00,
  `labour_code` varchar(20) DEFAULT NULL COMMENT 'Obfuscated labour code for tag display',
  `other_charges` decimal(10,2) DEFAULT 0.00,
  `huid_number` varchar(20) DEFAULT NULL COMMENT '6-digit alphanumeric Hallmark HUID',
  `image_url` varchar(255) DEFAULT NULL,
  `status` enum('IN_STOCK','ON_APPROVAL','SOLD','MELTED','TRANSFERRED') DEFAULT 'IN_STOCK',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `tag_number` (`tag_number`),
  UNIQUE KEY `rfid_epc` (`rfid_epc`),
  KEY `fk_tag_item` (`item_id`),
  KEY `fk_tag_stamp` (`purity_stamp_id`),
  KEY `fk_tag_counter` (`counter_id`),
  KEY `idx_tags_status` (`status`),
  KEY `idx_tags_tagnum` (`tag_number`),
  CONSTRAINT `fk_tag_counter` FOREIGN KEY (`counter_id`) REFERENCES `counters` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_tag_item` FOREIGN KEY (`item_id`) REFERENCES `items` (`id`),
  CONSTRAINT `fk_tag_stamp` FOREIGN KEY (`purity_stamp_id`) REFERENCES `purity_stamps` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inventory_tags`
--

LOCK TABLES `inventory_tags` WRITE;
/*!40000 ALTER TABLE `inventory_tags` DISABLE KEYS */;
INSERT INTO `inventory_tags` VALUES (1,'TAG-2026-001','E28011606000000000000001',1,1,1,'TRAY-A1',52.400,0.000,52.400,92.50,2.50,49.780,45.00,'L45',0.00,'RS9251',NULL,'IN_STOCK','2026-11-18 12:51:44','2026-11-18 12:51:44'),(2,'TAG-2026-002','E28011606000000000000002',2,2,1,'TRAY-B2',125.000,0.500,124.500,80.00,3.00,103.335,50.00,'L50',0.00,'RS8002',NULL,'IN_STOCK','2026-11-18 12:51:44','2026-11-18 12:51:44'),(3,'TAG-2026-003','E28011606000000000000003',3,1,1,'TRAY-A2',45.800,0.000,45.800,92.50,2.00,43.281,60.00,'L60',0.00,'RS9253',NULL,'IN_STOCK','2026-11-18 12:51:44','2026-11-18 12:51:44'),(4,'TAG-2026-004','E28011606000000000000004',4,1,2,'TRAY-U1',350.000,0.000,350.000,92.50,1.50,329.000,40.00,'L40',0.00,'RS9254',NULL,'IN_STOCK','2026-11-18 12:51:44','2026-11-18 12:51:44'),(5,'TAG-2026-005','E28011606000000000000005',5,4,2,'TRAY-C1',10.000,0.000,10.000,99.90,0.00,9.990,25.00,'L25',0.00,'RS9995',NULL,'IN_STOCK','2026-11-18 12:51:44','2026-11-18 12:51:44');
/*!40000 ALTER TABLE `inventory_tags` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `items`
--

DROP TABLE IF EXISTS `items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `items` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `group_name` varchar(100) NOT NULL DEFAULT '',
  `sgst` decimal(5,2) NOT NULL DEFAULT 1.50,
  `cgst` decimal(5,2) NOT NULL DEFAULT 1.50,
  `igst` decimal(5,2) NOT NULL DEFAULT 3.00,
  `code` varchar(50) DEFAULT NULL,
  `category_id` int(10) unsigned DEFAULT 1,
  `name` varchar(100) DEFAULT NULL,
  `default_stamp_id` int(10) unsigned DEFAULT 1,
  `default_wastage` decimal(6,2) DEFAULT 0.00 COMMENT 'Default Wastage %',
  `default_labour_rate` decimal(10,2) DEFAULT 0.00,
  `labour_type` enum('PER_GRAM_NET','PER_GRAM_GROSS','PER_PIECE','PERCENTAGE') DEFAULT 'PER_GRAM_NET',
  `hsn_code` varchar(20) DEFAULT '7113',
  `job_sac` varchar(20) DEFAULT '',
  `gstr1_display` varchar(50) DEFAULT 'TAXABLE',
  `l_tax` decimal(5,2) DEFAULT 0.00,
  `c_tax` decimal(5,2) DEFAULT 0.00,
  `com_co` varchar(50) DEFAULT '',
  `gp_percentage` decimal(6,2) DEFAULT 0.00,
  `op_value` decimal(15,2) DEFAULT 0.00,
  `cl_value` decimal(15,2) DEFAULT 0.00,
  `minimum_stock` int(11) DEFAULT 0,
  `mrp_type` varchar(30) DEFAULT 'FIXED',
  `value_rate` decimal(12,2) DEFAULT 0.00,
  `stock_method` varchar(50) DEFAULT 'FIFO',
  `tunch` decimal(6,2) DEFAULT 0.00,
  `default_item` varchar(100) DEFAULT '',
  `return_policy_enabled` tinyint(1) DEFAULT 1,
  `return_valid_days` int(11) DEFAULT 7,
  `return_deduction_percent` decimal(5,2) DEFAULT 0.00,
  `exchange_policy_enabled` tinyint(1) DEFAULT 1,
  `exchange_valid_days` int(11) DEFAULT 15,
  `exchange_deduction_percent` decimal(5,2) DEFAULT 0.00,
  `return_exchange_notes` text DEFAULT NULL,
  `tag_gen_restricted` tinyint(1) DEFAULT 0,
  `tag_prefix` varchar(10) DEFAULT '',
  `min_tag_weight` decimal(10,3) DEFAULT 0.000,
  `max_tag_weight` decimal(10,3) DEFAULT 0.000,
  `card_point_enabled` tinyint(1) DEFAULT 0,
  `card_point_percentage` decimal(5,2) DEFAULT 0.00,
  `card_points_per_gram` decimal(8,2) DEFAULT 0.00,
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`),
  KEY `fk_items_category` (`category_id`),
  KEY `fk_items_stamp` (`default_stamp_id`),
  CONSTRAINT `fk_items_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`),
  CONSTRAINT `fk_items_stamp` FOREIGN KEY (`default_stamp_id`) REFERENCES `purity_stamps` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=17 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `items`
--

LOCK TABLES `items` WRITE;
/*!40000 ALTER TABLE `items` DISABLE KEYS */;
INSERT INTO `items` VALUES (1,'SILVER JEWELLERY',1.50,1.50,3.00,'ITM-PAYAL-01',1,'SILVER JEWELLERY',1,2.50,45.00,'PER_GRAM_NET','7113','9988','TAXABLE',0.00,0.00,'SILVER',15.00,0.00,0.00,0,'WEIGHT_BASED',0.00,'FIFO',92.50,'Bombay Fancy Payal',1,7,0.00,1,15,0.00,NULL,0,'SJ',1.000,500.000,1,1.00,0.50,1,'2026-11-21 05:24:28','2026-11-21 05:27:04'),(2,'SILVER METAL',1.50,1.50,3.00,'ITM-KAND-01',2,'SILVER METAL',2,3.00,50.00,'PER_GRAM_NET','7106','','TAXABLE',0.00,0.00,'BULLION',5.00,0.00,0.00,0,'RATE_CUT',0.00,'WEIGHTED_AVG',99.90,'Fine Silver Chorsa',1,2,1.00,1,5,1.00,NULL,1,'SM',10.000,50000.000,0,0.00,0.00,1,'2026-11-21 05:24:28','2026-11-21 05:27:04'),(3,'KUNDAN JEWELLERY',1.50,1.50,3.00,'ITM-KADA-01',3,'KUNDAN JEWELLERY',1,2.00,60.00,'PER_GRAM_NET','7113','9988','TAXABLE',0.00,0.00,'KUNDAN',20.00,0.00,0.00,0,'WEIGHT_BASED',0.00,'FIFO',80.00,'Kundan Bridal Set',1,7,5.00,1,15,2.00,NULL,0,'KJ',5.000,1000.000,1,1.50,1.00,1,'2026-11-21 05:24:28','2026-11-21 05:27:04'),(4,'BRANDED JEWELLERY',1.50,1.50,3.00,'ITM-THAL-01',4,'BRANDED JEWELLERY',1,1.50,40.00,'PER_GRAM_NET','7113','','TAXABLE',0.00,0.00,'BRANDED',25.00,0.00,0.00,0,'FIXED',0.00,'FIFO',92.50,'Designer Silver Bracelet',1,10,0.00,1,30,0.00,NULL,0,'BJ',2.000,300.000,1,2.00,1.50,1,'2026-11-21 05:24:28','2026-11-21 05:27:04'),(5,'OTHERS',1.50,1.50,3.00,'ITM-COIN-10G',5,'OTHERS',4,0.00,25.00,'PER_PIECE','7113','','TAXABLE',0.00,0.00,'MISC',10.00,0.00,0.00,0,'FIXED',0.00,'FIFO',0.00,'Accessories & Packaging',0,0,0.00,0,0,0.00,NULL,1,'OT',0.000,0.000,0,0.00,0.00,1,'2026-11-21 05:24:28','2026-11-21 05:27:04'),(6,'DIAMOND',1.50,1.50,3.00,'ITM-DIA-01',5,'DIAMOND',1,0.00,0.00,'PER_PIECE','7102','','TAXABLE',0.00,0.00,'LOOSE_DIA',12.00,0.00,0.00,0,'FIXED',0.00,'FIFO',0.00,'Certified Solitaire Diamond',1,3,2.00,1,7,0.00,'Original certificate mandatory for return/exchange',0,'DM',0.050,10.000,1,0.50,0.00,1,'2026-11-21 05:27:04','2026-11-21 05:27:04'),(7,'DIAMOND JEWELLERY',1.50,1.50,3.00,'ITM-DIA-JW-01',5,'DIAMOND JEWELLERY',5,2.00,150.00,'PER_GRAM_GROSS','7113','9988','TAXABLE',0.00,0.00,'STUDDED',18.00,0.00,0.00,0,'WEIGHT_BASED',0.00,'FIFO',75.00,'18K Diamond Solitaire Ring',1,7,10.00,1,15,0.00,'100% exchange on gold value, 90% on diamonds',0,'DJ',1.000,50.000,1,2.00,1.00,1,'2026-11-21 05:27:04','2026-11-21 05:27:04'),(8,'GEMS/STONES',1.50,1.50,3.00,'ITM-GEMS-01',5,'GEMS/STONES',1,0.00,0.00,'PER_PIECE','7103','','TAXABLE',0.00,0.00,'PRECIOUS',15.00,0.00,0.00,0,'FIXED',0.00,'FIFO',0.00,'Natural Emerald / Ruby',1,5,5.00,1,10,0.00,'Laboratory test report required',0,'GM',0.100,100.000,1,1.00,0.00,1,'2026-11-21 05:27:04','2026-11-21 05:27:04'),(9,'GOLD JEWELLERY',1.50,1.50,3.00,'ITM-GOLD-JW-01',5,'GOLD JEWELLERY',5,3.50,250.00,'PER_GRAM_NET','7113','9988','TAXABLE',0.00,0.00,'GOLD_ORN',10.00,0.00,0.00,0,'WEIGHT_BASED',0.00,'FIFO',91.60,'22K Hallmark Gold Necklace',1,7,2.00,1,15,0.00,'HUID hallmark verification required',0,'GJ',1.000,500.000,1,1.00,2.00,1,'2026-11-21 05:27:04','2026-11-21 05:27:04'),(10,'GOLD METAL',1.50,1.50,3.00,'ITM-GOLD-MTL-01',5,'GOLD METAL',5,0.00,10.00,'PER_GRAM_NET','7108','','TAXABLE',0.00,0.00,'GOLD_BULLION',3.00,0.00,0.00,0,'RATE_CUT',0.00,'WEIGHTED_AVG',99.90,'999 Fine Gold Bar 100G',0,0,0.00,1,2,0.50,'Market rate settlement',1,'GM',10.000,1000.000,0,0.00,0.00,1,'2026-11-21 05:27:04','2026-11-21 05:27:04'),(11,'HALLMARK CHARGE',9.00,9.00,18.00,'ITM-HALLMARK-01',1,'HALLMARK CHARGE',1,0.00,45.00,'PER_PIECE','9983','9983','TAXABLE',0.00,0.00,'SERVICE',0.00,0.00,0.00,0,'FIXED',45.00,'FIFO',0.00,'BIS Hallmark Certification Fee',0,0,0.00,0,0,0.00,'Statutory BIS charges non-refundable',1,'HM',0.000,0.000,0,0.00,0.00,1,'2026-11-21 05:27:04','2026-11-21 05:27:04'),(12,'PC',1.50,1.50,3.00,'ITM-PC-01',1,'PC',1,0.00,25.00,'PER_PIECE','7113','','TAXABLE',0.00,0.00,'PIECE_BASED',15.00,0.00,0.00,0,'FIXED',0.00,'FIFO',92.50,'Silver Nose Pin / Stud Piece',1,7,0.00,1,15,0.00,'Hygiene item return check',0,'PC',0.200,10.000,1,1.00,0.00,1,'2026-11-21 05:27:04','2026-11-21 05:27:04'),(13,'PC RATE JEWELLERY',1.50,1.50,3.00,'ITM-PC-RATE-01',1,'PC RATE JEWELLERY',1,0.00,50.00,'PER_PIECE','7113','','TAXABLE',0.00,0.00,'FIXED_PRICE',20.00,0.00,0.00,0,'FIXED',0.00,'FIFO',92.50,'Silver Rakhi & Gift Articles',1,5,0.00,1,10,0.00,'Seasonal item policy applies',0,'PR',1.000,100.000,1,1.50,0.00,1,'2026-11-21 05:27:04','2026-11-21 05:27:04');
/*!40000 ALTER TABLE `items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `job_cards`
--

DROP TABLE IF EXISTS `job_cards`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `job_cards` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `job_no` int(10) unsigned NOT NULL,
  `karigar_id` int(10) unsigned NOT NULL,
  `branch_id` int(10) unsigned NOT NULL,
  `target_item_id` int(10) unsigned NOT NULL,
  `target_purity_stamp_id` int(10) unsigned NOT NULL,
  `design_code` varchar(50) DEFAULT NULL,
  `pieces` int(10) unsigned DEFAULT 1,
  `status` enum('ISSUED','IN_PROGRESS','RECEIVED','CLOSED') DEFAULT 'ISSUED',
  `issue_date` date NOT NULL,
  `due_date` date DEFAULT NULL,
  `issued_gross_wt` decimal(10,3) NOT NULL,
  `issued_purity` decimal(6,2) NOT NULL,
  `issued_fine_wt` decimal(10,3) NOT NULL,
  `received_gross_wt` decimal(10,3) DEFAULT 0.000,
  `received_net_wt` decimal(10,3) DEFAULT 0.000,
  `received_purity` decimal(6,2) DEFAULT 0.00,
  `received_fine_wt` decimal(10,3) DEFAULT 0.000,
  `scrap_returned_wt` decimal(10,3) DEFAULT 0.000,
  `dust_recovered_wt` decimal(10,3) DEFAULT 0.000,
  `actual_loss_wt` decimal(10,3) DEFAULT 0.000,
  `permissible_loss_wt` decimal(10,3) DEFAULT 0.000,
  `labour_rate` decimal(10,2) DEFAULT 0.00,
  `labour_total_inr` decimal(12,2) DEFAULT 0.00,
  `notes` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `job_no` (`job_no`),
  KEY `fk_job_karigar` (`karigar_id`),
  KEY `fk_job_branch` (`branch_id`),
  KEY `fk_job_item` (`target_item_id`),
  KEY `fk_job_stamp` (`target_purity_stamp_id`),
  CONSTRAINT `fk_job_branch` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`id`),
  CONSTRAINT `fk_job_item` FOREIGN KEY (`target_item_id`) REFERENCES `items` (`id`),
  CONSTRAINT `fk_job_karigar` FOREIGN KEY (`karigar_id`) REFERENCES `accounts` (`id`),
  CONSTRAINT `fk_job_stamp` FOREIGN KEY (`target_purity_stamp_id`) REFERENCES `purity_stamps` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `job_cards`
--

LOCK TABLES `job_cards` WRITE;
/*!40000 ALTER TABLE `job_cards` DISABLE KEYS */;
INSERT INTO `job_cards` VALUES (1,101,6,1,1,1,'DSG-BP-01',5,'IN_PROGRESS','2026-11-18','2026-11-25',260.000,99.90,259.740,0.000,0.000,0.00,0.000,0.000,0.000,0.000,2.080,45.00,0.00,'Urgent delivery for wedding season','2026-11-18 12:51:44'),(2,102,7,1,3,1,'DSG-MK-02',3,'RECEIVED','2026-11-13','2026-11-18',150.000,99.90,149.850,142.500,142.500,92.50,131.813,16.200,0.800,1.200,1.500,60.00,8550.00,'Completed CNC precision work','2026-11-18 12:51:44');
/*!40000 ALTER TABLE `job_cards` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `kitty_accounts`
--

DROP TABLE IF EXISTS `kitty_accounts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `kitty_accounts` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `membership_no` varchar(40) NOT NULL,
  `scheme_id` int(10) unsigned NOT NULL,
  `customer_id` int(10) unsigned NOT NULL,
  `start_date` date NOT NULL,
  `maturity_date` date NOT NULL,
  `installments_paid` int(10) unsigned DEFAULT 0,
  `total_amount_paid` decimal(12,2) DEFAULT 0.00,
  `status` enum('RUNNING','MATURED','REDEEMED','CANCELLED') DEFAULT 'RUNNING',
  PRIMARY KEY (`id`),
  UNIQUE KEY `membership_no` (`membership_no`),
  KEY `fk_kitty_scheme` (`scheme_id`),
  KEY `fk_kitty_customer` (`customer_id`),
  CONSTRAINT `fk_kitty_customer` FOREIGN KEY (`customer_id`) REFERENCES `accounts` (`id`),
  CONSTRAINT `fk_kitty_scheme` FOREIGN KEY (`scheme_id`) REFERENCES `kitty_schemes` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `kitty_accounts`
--

LOCK TABLES `kitty_accounts` WRITE;
/*!40000 ALTER TABLE `kitty_accounts` DISABLE KEYS */;
INSERT INTO `kitty_accounts` VALUES (1,'MEM-SN-2026-001',1,2,'2026-07-18','2027-06-18',4,20000.00,'RUNNING');
/*!40000 ALTER TABLE `kitty_accounts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `kitty_installments`
--

DROP TABLE IF EXISTS `kitty_installments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `kitty_installments` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `kitty_account_id` bigint(20) unsigned NOT NULL,
  `installment_no` int(10) unsigned NOT NULL,
  `payment_date` date NOT NULL,
  `amount` decimal(10,2) NOT NULL,
  `receipt_no` varchar(50) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `fk_kinst_account` (`kitty_account_id`),
  CONSTRAINT `fk_kinst_account` FOREIGN KEY (`kitty_account_id`) REFERENCES `kitty_accounts` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `kitty_installments`
--

LOCK TABLES `kitty_installments` WRITE;
/*!40000 ALTER TABLE `kitty_installments` DISABLE KEYS */;
INSERT INTO `kitty_installments` VALUES (1,1,1,'2026-07-18',5000.00,'RCPT-KITTY-001'),(2,1,2,'2026-08-18',5000.00,'RCPT-KITTY-002'),(3,1,3,'2026-09-18',5000.00,'RCPT-KITTY-003'),(4,1,4,'2026-10-18',5000.00,'RCPT-KITTY-004');
/*!40000 ALTER TABLE `kitty_installments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `kitty_schemes`
--

DROP TABLE IF EXISTS `kitty_schemes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `kitty_schemes` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `monthly_installment` decimal(10,2) NOT NULL,
  `duration_months` int(10) unsigned NOT NULL DEFAULT 11,
  `bonus_amount` decimal(10,2) NOT NULL DEFAULT 0.00,
  `is_active` tinyint(1) DEFAULT 1,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `kitty_schemes`
--

LOCK TABLES `kitty_schemes` WRITE;
/*!40000 ALTER TABLE `kitty_schemes` DISABLE KEYS */;
INSERT INTO `kitty_schemes` VALUES (1,'Swarna Nidhi Silver Chit (11+1 Scheme)',5000.00,11,5000.00,1);
/*!40000 ALTER TABLE `kitty_schemes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `password_reset_otps`
--

DROP TABLE IF EXISTS `password_reset_otps`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `password_reset_otps` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `mobile` varchar(20) NOT NULL,
  `otp_hash` varchar(255) NOT NULL,
  `expires_at` datetime NOT NULL,
  `attempts` int(11) DEFAULT 0,
  `is_used` tinyint(1) DEFAULT 0,
  `created_at` datetime DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_otp_mobile` (`mobile`),
  KEY `idx_otp_created` (`created_at`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `password_reset_otps`
--

LOCK TABLES `password_reset_otps` WRITE;
/*!40000 ALTER TABLE `password_reset_otps` DISABLE KEYS */;
INSERT INTO `password_reset_otps` VALUES (1,'9876543210','$2b$12$SvD2E1Wh8Gzgz9w91Slge.TVIDAaRksZCAsW.2T22KoR.UDrXuSIa','2026-11-19 12:20:49',1,0,'2026-11-19 12:15:49'),(2,'9876543210','$2b$12$KUoxU/2UdzoaOpibAC0OaOynB8duONlLmUNm68.h06OddPTHC44vG','2026-11-19 12:05:51',0,0,'2026-11-19 12:15:51'),(3,'9909071612','$2b$12$Iv.Mhh9RNlGOsfUxDvAIMOlMORvExZJ.AcGczhFPAaSWCCPpLZsMi','2026-11-19 12:23:50',0,0,'2026-11-19 12:18:50'),(4,'9909082612','$2b$12$r4VYaZ0RWVfqE.H/rFxDf.nXav9rWLzFPnthxrO4rAuGtPElqThxW','2026-11-19 12:25:40',1,0,'2026-11-19 12:20:40'),(5,'9909105012','$2b$12$FZBT4h6sB4IEcV5x2LiCceZoG.Kc/Rdew5BvIzDIKhf2NfWK4yxZe','2026-11-19 12:29:23',1,1,'2026-11-19 12:24:23'),(6,'9909111812','$2b$12$Pi0.4v6q3Jwu2YIUcQYoYO4g6BDPICmt0LVGDYZNo2EqxQCNhGJ8m','2026-11-19 12:30:31',1,1,'2026-11-19 12:25:31'),(7,'9716545511','$2y$10$3COD4MkKMxmPjvhj3W8tNO6XIOvIBb1E5xl715e9ux.AjVsULqow2','2026-11-20 10:09:16',0,0,'2026-11-20 14:34:16'),(8,'9716559811','$2y$10$PrHg1I0FGhr9ZsXnBZ7ZIOuK2B6gfhjnH2x3H00RRPs686xgW6nXG','2026-11-20 14:41:39',1,1,'2026-11-20 14:36:39'),(9,'9716568711','$2y$10$lAbWyye/UrSK9xzS5fBIRuQowiDDeFCYCEMSAvLW5za4T4OXT8vVC','2026-11-20 14:43:07',1,1,'2026-11-20 14:38:07'),(10,'9825012345','$2y$10$LaarsQPnO8k8Eyeh8nvk6.jdnETOvleRJal2eGD8JQuyAr18cnzue','2026-11-20 14:57:56',0,0,'2026-11-20 14:52:56');
/*!40000 ALTER TABLE `password_reset_otps` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `payment_splits`
--

DROP TABLE IF EXISTS `payment_splits`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `payment_splits` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `voucher_id` bigint(20) unsigned NOT NULL,
  `payment_mode` enum('CASH','BANK_TRANSFER','CHEQUE','UPI','POS_CARD','OLD_METAL_EXCHANGE') NOT NULL,
  `amount` decimal(15,2) NOT NULL,
  `reference_no` varchar(60) DEFAULT NULL,
  `bank_name` varchar(80) DEFAULT NULL,
  `metal_exchange_grams` decimal(10,3) DEFAULT 0.000,
  PRIMARY KEY (`id`),
  KEY `fk_pay_voucher` (`voucher_id`),
  CONSTRAINT `fk_pay_voucher` FOREIGN KEY (`voucher_id`) REFERENCES `vouchers` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `payment_splits`
--

LOCK TABLES `payment_splits` WRITE;
/*!40000 ALTER TABLE `payment_splits` DISABLE KEYS */;
INSERT INTO `payment_splits` VALUES (1,1,'CASH',2000.00,'CASH-REC-001',NULL,0.000),(2,2,'CASH',18562.00,'',NULL,0.000),(3,3,'CASH',1777.00,NULL,NULL,0.000);
/*!40000 ALTER TABLE `payment_splits` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `purity_stamps`
--

DROP TABLE IF EXISTS `purity_stamps`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `purity_stamps` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `metal_type` enum('GOLD','SILVER','PLATINUM','DIAMOND') NOT NULL,
  `name` varchar(50) NOT NULL,
  `touch_purity` decimal(6,2) NOT NULL COMMENT 'Purity Percentage e.g. 92.50, 80.00, 91.60',
  `huid_mandatory` tinyint(1) DEFAULT 0,
  `is_active` tinyint(1) DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `purity_stamps`
--

LOCK TABLES `purity_stamps` WRITE;
/*!40000 ALTER TABLE `purity_stamps` DISABLE KEYS */;
INSERT INTO `purity_stamps` VALUES (1,'SILVER','92.5 Sterling Silver',92.50,1,1),(2,'SILVER','80.0 Silver Traditional',80.00,0,1),(3,'SILVER','70.0 Silver Ornaments',70.00,0,1),(4,'SILVER','99.9 Fine Silver Bullion',99.90,0,1),(5,'GOLD','22K 916 Hallmark Gold',91.60,1,1);
/*!40000 ALTER TABLE `purity_stamps` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `stock_items`
--

DROP TABLE IF EXISTS `stock_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `stock_items` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `stock_code` varchar(50) NOT NULL,
  `item_name` varchar(150) NOT NULL,
  `item_id` int(10) unsigned DEFAULT NULL,
  `item_group_id` int(10) unsigned DEFAULT NULL,
  `metal_type` enum('Silver','Gold','Platinum','Diamond','Other') NOT NULL DEFAULT 'Silver',
  `purity_id` int(10) unsigned DEFAULT NULL,
  `gross_weight` decimal(12,3) NOT NULL DEFAULT 0.000,
  `stone_weight` decimal(12,3) NOT NULL DEFAULT 0.000,
  `other_weight` decimal(12,3) NOT NULL DEFAULT 0.000,
  `net_weight` decimal(12,3) NOT NULL DEFAULT 0.000,
  `fine_weight` decimal(12,3) NOT NULL DEFAULT 0.000,
  `quantity` int(11) NOT NULL DEFAULT 1,
  `available_stock` int(11) NOT NULL DEFAULT 1,
  `minimum_stock_level` int(11) NOT NULL DEFAULT 0,
  `unit_id` int(10) unsigned DEFAULT 1,
  `purchase_date` date DEFAULT NULL,
  `remarks` text DEFAULT NULL,
  `status` enum('Available','Low Stock','Out of Stock') NOT NULL DEFAULT 'Available',
  `is_deleted` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `stock_code` (`stock_code`),
  KEY `idx_stock_code` (`stock_code`),
  KEY `idx_item_name` (`item_name`),
  KEY `idx_metal_type` (`metal_type`),
  KEY `idx_status` (`status`),
  KEY `idx_item_group_id` (`item_group_id`),
  KEY `idx_purity_id` (`purity_id`),
  KEY `idx_unit_id` (`unit_id`),
  CONSTRAINT `fk_stock_purity` FOREIGN KEY (`purity_id`) REFERENCES `purity_stamps` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_stock_unit` FOREIGN KEY (`unit_id`) REFERENCES `units` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stock_items`
--

LOCK TABLES `stock_items` WRITE;
/*!40000 ALTER TABLE `stock_items` DISABLE KEYS */;
INSERT INTO `stock_items` VALUES (1,'STK-2026-0001','Silver Antique Bridal Payal 925',1,1,'Silver',1,142.500,4.500,0.000,138.000,127.650,10,10,2,1,'2026-11-10','Hallmarked 925 handcrafted antique finish','Available',0,'2026-11-23 05:14:34','2026-11-23 05:14:34'),(2,'STK-2026-0002','Bombay Designer Fancy Payal',1,1,'Silver',2,85.200,2.200,0.000,83.000,66.400,18,18,3,1,'2026-11-12','Traditional 80 touch silver payal pair','Available',0,'2026-11-23 05:14:34','2026-11-23 05:14:34'),(3,'STK-2026-0003','Rajkot Heavy Men Kada 925',1,1,'Silver',1,62.400,0.000,0.000,62.400,57.720,14,14,2,1,'2026-11-14','Solid sterling silver kada with laser engraving','Available',0,'2026-11-23 05:14:34','2026-11-23 05:14:34'),(4,'STK-2026-0004','Silver Pooja Thali Set 5 Pcs',1,1,'Silver',2,345.000,0.000,0.000,345.000,276.000,6,6,2,1,'2026-11-05','Embossed floral design devotional thali set','Available',0,'2026-11-23 05:14:34','2026-11-23 05:14:34'),(5,'STK-2026-0005','Fine Silver Bullion Bar 999 100g',2,2,'Silver',4,100.000,0.000,0.000,100.000,99.900,25,25,5,1,'2026-11-18','LBMA certified 99.9 pure silver bullion minted bar','Available',0,'2026-11-23 05:14:34','2026-11-23 05:14:34'),(6,'STK-2026-0006','Kundan Choker Necklace Set',3,3,'Silver',1,118.600,22.400,1.200,95.000,87.875,4,4,1,1,'2026-11-15','Victorian finish silver base with synthetic kundan','Available',0,'2026-11-23 05:14:34','2026-11-23 05:14:34'),(7,'STK-2026-0007','Silver Sindoor Box Kamal Design',1,1,'Silver',2,32.100,1.100,0.000,31.000,24.800,2,2,5,1,'2026-11-02','Low stock alert item for daily pooja gifting','Low Stock',0,'2026-11-23 05:14:34','2026-11-23 05:14:34'),(8,'STK-2026-0008','Fine Silver Lakshmi Ganesh Coin 10g',2,2,'Silver',4,10.000,0.000,0.000,10.000,9.990,0,0,10,1,'2026-10-25','Festive coin batch currently out of stock','Out of Stock',0,'2026-11-23 05:14:34','2026-11-23 05:14:34'),(9,'STK-2026-0009','Gold 22K Hallmarked Wedding Ring',9,9,'Gold',5,5.800,0.300,0.000,5.500,5.038,8,8,2,1,'2026-11-16','22K 916 HUID certified classic gent ring','Available',0,'2026-11-23 05:14:34','2026-11-23 05:14:34'),(10,'STK-2026-0010','Sterling Silver Wine Goblet Set',1,1,'Silver',1,280.000,0.000,0.000,280.000,259.000,3,3,1,1,'2026-11-08','Pair of royal silver dinner goblets','Available',0,'2026-11-23 05:14:34','2026-11-23 05:14:34'),(11,'STK-2026-0011','Designer Cz Silver Bracelet',4,4,'Silver',1,18.250,1.250,0.000,17.000,15.725,12,12,2,1,'2026-11-19','Rhodium polished anti-tarnish CZ cubic zirconia','Available',0,'2026-11-23 05:14:34','2026-11-23 05:14:34'),(12,'STK-2026-0012','Traditional Silver Bichhiya (Toe Ring)',1,1,'Silver',3,12.000,0.500,0.000,11.500,8.050,1,1,6,1,'2026-11-01','Handmade floral 70 touch toe ring pair','Low Stock',0,'2026-11-23 05:14:34','2026-11-23 05:14:34');
/*!40000 ALTER TABLE `stock_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `stock_status`
--

DROP TABLE IF EXISTS `stock_status`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `stock_status` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `item_name` varchar(191) NOT NULL,
  `unit` varchar(20) DEFAULT NULL,
  `pc` decimal(18,3) DEFAULT NULL,
  `gross_weight` decimal(18,3) DEFAULT NULL,
  `net_weight` decimal(18,3) DEFAULT NULL,
  `tunch` decimal(10,3) DEFAULT NULL,
  `wastage` decimal(10,3) DEFAULT NULL,
  `labour_weight` decimal(18,3) DEFAULT NULL,
  `rate` decimal(18,3) DEFAULT NULL,
  `silver_fine` decimal(18,3) DEFAULT NULL,
  `total` decimal(18,3) DEFAULT NULL,
  `gold_fine` decimal(18,3) DEFAULT NULL,
  `is_sample` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_stock_screenshot_sample_item` (`item_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stock_status`
--

LOCK TABLES `stock_status` WRITE;
/*!40000 ALTER TABLE `stock_status` DISABLE KEYS */;
/*!40000 ALTER TABLE `stock_status` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `units`
--

DROP TABLE IF EXISTS `units`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `units` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `code` varchar(20) NOT NULL,
  `name` varchar(50) NOT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `units`
--

LOCK TABLES `units` WRITE;
/*!40000 ALTER TABLE `units` DISABLE KEYS */;
INSERT INTO `units` VALUES (1,'GMS','Grams',1,'2026-11-23 05:14:33'),(2,'PCS','Pieces',1,'2026-11-23 05:14:33'),(3,'KG','Kilograms',1,'2026-11-23 05:14:33'),(4,'CT','Carats',1,'2026-11-23 05:14:33');
/*!40000 ALTER TABLE `units` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `users` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `branch_id` int(10) unsigned DEFAULT NULL,
  `username` varchar(50) DEFAULT NULL,
  `password_hash` varchar(255) DEFAULT NULL,
  `full_name` varchar(100) DEFAULT NULL,
  `mobile` varchar(20) NOT NULL,
  `role` enum('ADMIN','STAFF','SUPERADMIN','BILLING_OPERATOR') DEFAULT 'STAFF',
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `name` varchar(120) DEFAULT NULL,
  `email` varchar(120) DEFAULT NULL,
  `hashed_password` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_users_mobile` (`mobile`),
  UNIQUE KEY `username` (`username`),
  UNIQUE KEY `idx_users_email` (`email`),
  KEY `fk_users_branch` (`branch_id`),
  CONSTRAINT `fk_users_branch` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=17 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,NULL,NULL,NULL,NULL,'9825012345','ADMIN',1,'2026-11-19 06:30:50','Super Admin','admin@rudrasilver.com','$2b$12$y41oqBYeOS1A1u3UszlngeB.zY0z19erzZkhMThb8fJssw/Q9HdKu'),(2,NULL,NULL,NULL,NULL,'9825088888','STAFF',1,'2026-11-19 06:30:51','Staff Member Updated','staff1@rudrasilver.com','$2b$12$95WLb4rQE1v4gg1QlG1SX.BlZK88bB/s87nhhyFI.joqn09cBlHY6'),(3,NULL,NULL,NULL,NULL,'9876543210','STAFF',1,'2026-11-19 06:45:49','Priya Sharma',NULL,'$2b$12$AXPjr2aXW0dUz2MEE/b5g.joL2VUKRef.x77m1i8OWfwETAxMRS7m'),(4,NULL,NULL,NULL,NULL,'9909071612','STAFF',1,'2026-11-19 06:48:39','Test User',NULL,'$2b$12$HA6wK.51MYO2tnDIIA/dHesj..KebzmHxM43rz2SOljvF7w5B6kyK'),(5,NULL,NULL,NULL,NULL,'9909082612','STAFF',1,'2026-11-19 06:50:29','Test User',NULL,'$2b$12$9Ji9f55Rf9Mnw7SP44ciTuuwnJF68CwikNK/FNa7Uk7Fa7DCJyofO'),(6,NULL,NULL,NULL,NULL,'9909105012','ADMIN',1,'2026-11-19 06:54:12','Test User',NULL,'$2b$12$egWj9ILeOs0izAh51Xndj.A4t/NrjpjqwjvnqgJPXckUWaoWjbf4S'),(7,NULL,NULL,NULL,NULL,'9909111812','STAFF',1,'2026-11-19 06:55:21','Test User',NULL,'$2b$12$VI5GSxl2FUhJQgQC9nRr1.Pk3opuFl9DDQxvLKn4aZG4KizmlIeLO'),(8,NULL,NULL,NULL,NULL,'9716545511','STAFF',1,'2026-11-20 09:04:15','PHP Migrated User',NULL,'$2y$10$.3EK07rocXXExzyI0M/EYO7OxUGiR3ZPqkNBLkYULNndC/WAc.yxu'),(9,NULL,NULL,NULL,NULL,'9716559811','STAFF',1,'2026-11-20 09:06:38','PHP Migrated User',NULL,'$2y$10$8cP6.9w5pMgGo3R4x4t/xOAvplnYctLkuzFjIFKb33Kf3FRR4pv3e'),(10,NULL,NULL,NULL,NULL,'9716568711','STAFF',1,'2026-11-20 09:08:07','PHP Migrated User',NULL,'$2y$10$ddC5uBGvXyVQUFc6djTdN.EijCMPCCtEOn8jnmbN9gl79ARPGNM3.'),(11,NULL,NULL,NULL,NULL,'9563795824','STAFF',0,'2026-11-20 09:22:32','Test Register',NULL,'$2y$10$KP6iGEtpLj0ahwPIF3eVRezTXKRAMI1/StFiOP0ytaDq6QNpWftva'),(12,NULL,NULL,NULL,NULL,'1234567890','SUPERADMIN',1,'2026-11-20 10:39:51','Ravina Nakum',NULL,'$2y$10$6nAeJu4AtVSZTleCX4pZc.yxYrk1CcBfyvxelu8VuabcXtBE6JpYq'),(13,NULL,NULL,NULL,NULL,'9999999999','STAFF',0,'2026-11-20 11:01:26','Updated Name',NULL,'$2y$10$z7jmYaNd7a.8aHoN6Exvweqmdc0m5YRrBh5R0DAHt0q7Xl0SYMgtS'),(15,NULL,NULL,NULL,NULL,'9999999996','STAFF',1,'2026-11-20 11:13:29','Test Staff',NULL,'$2y$10$4/uc2S.0CQ8QOBaekR/m0ehQBG3XdsuDlbB9Jyraznl0YrV/j3FLa'),(16,NULL,NULL,NULL,NULL,'1234567892','STAFF',1,'2026-11-20 11:23:59','ramesh patel',NULL,'$2y$10$2YaADQcpQ7JrS1CZNBh8euIJ.4Wtvy7Enqv9SUQNx9P.pvA9Nipja');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `voucher_items`
--

DROP TABLE IF EXISTS `voucher_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `voucher_items` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `voucher_id` bigint(20) unsigned NOT NULL,
  `tag_id` bigint(20) unsigned DEFAULT NULL,
  `item_id` int(10) unsigned NOT NULL,
  `purity_stamp_id` int(10) unsigned NOT NULL,
  `item_description` varchar(150) NOT NULL,
  `pieces` int(10) unsigned DEFAULT 1,
  `gross_weight` decimal(10,3) NOT NULL,
  `less_weight` decimal(10,3) DEFAULT 0.000,
  `net_weight` decimal(10,3) NOT NULL,
  `purity_touch` decimal(6,2) NOT NULL,
  `wastage_percent` decimal(6,2) DEFAULT 0.00,
  `fine_weight` decimal(10,3) NOT NULL,
  `metal_rate_per_gram` decimal(12,2) NOT NULL,
  `metal_amount` decimal(15,2) NOT NULL,
  `labour_rate` decimal(10,2) DEFAULT 0.00,
  `labour_amount` decimal(12,2) DEFAULT 0.00,
  `stone_amount` decimal(12,2) DEFAULT 0.00,
  `total_item_amount` decimal(15,2) NOT NULL,
  `huid_number` varchar(20) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `fk_vi_voucher` (`voucher_id`),
  KEY `fk_vi_tag` (`tag_id`),
  KEY `fk_vi_item` (`item_id`),
  KEY `fk_vi_stamp` (`purity_stamp_id`),
  CONSTRAINT `fk_vi_item` FOREIGN KEY (`item_id`) REFERENCES `items` (`id`),
  CONSTRAINT `fk_vi_stamp` FOREIGN KEY (`purity_stamp_id`) REFERENCES `purity_stamps` (`id`),
  CONSTRAINT `fk_vi_tag` FOREIGN KEY (`tag_id`) REFERENCES `inventory_tags` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_vi_voucher` FOREIGN KEY (`voucher_id`) REFERENCES `vouchers` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `voucher_items`
--

LOCK TABLES `voucher_items` WRITE;
/*!40000 ALTER TABLE `voucher_items` DISABLE KEYS */;
INSERT INTO `voucher_items` VALUES (1,1,1,1,1,'Bombay Fancy Payal (Sample)',1,30.000,0.000,30.000,92.50,2.50,28.500,150.00,4275.00,45.00,1350.00,0.00,5625.00,'RS9251'),(2,2,1,1,1,'Bombay Fancy Payal',1,52.400,0.000,52.400,92.50,0.00,48.470,150.00,7270.50,6.00,314.40,0.00,7584.90,'HUID123456'),(3,3,NULL,1,1,'Handcrafted Silver Payal',1,10.500,0.500,10.000,92.50,2.50,9.500,150.00,1425.00,20.00,200.00,100.00,1725.00,NULL);
/*!40000 ALTER TABLE `voucher_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `vouchers`
--

DROP TABLE IF EXISTS `vouchers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `vouchers` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `voucher_no` int(10) unsigned NOT NULL,
  `series` varchar(20) DEFAULT 'GST',
  `branch_id` int(10) unsigned NOT NULL,
  `voucher_type` enum('SALE','PURCHASE','SALE_RETURN','PURCHASE_RETURN','APPROVAL_ISSUE','APPROVAL_RETURN','RECEIPT','PAYMENT','CONTRA','JOURNAL','BHAV_CUT_GOLD','BHAV_CUT_SILVER','METAL_RECEIPT','METAL_PAYMENT','ORDER_ADVANCE') NOT NULL,
  `voucher_date` date NOT NULL,
  `account_id` int(10) unsigned NOT NULL,
  `gross_amount` decimal(15,2) DEFAULT 0.00,
  `discount_amount` decimal(12,2) DEFAULT 0.00,
  `taxable_amount` decimal(15,2) DEFAULT 0.00,
  `cgst_amount` decimal(12,2) DEFAULT 0.00,
  `sgst_amount` decimal(12,2) DEFAULT 0.00,
  `igst_amount` decimal(12,2) DEFAULT 0.00,
  `net_amount` decimal(15,2) DEFAULT 0.00,
  `round_off` decimal(6,2) DEFAULT 0.00,
  `settled_fine_gold` decimal(12,3) DEFAULT 0.000 COMMENT 'Pure Gold Weight settled on this bill',
  `settled_fine_silver` decimal(12,3) DEFAULT 0.000 COMMENT 'Pure Silver Weight settled on this bill',
  `settled_cash_inr` decimal(15,2) DEFAULT 0.00 COMMENT 'Currency amount settled on this bill',
  `narration` varchar(255) DEFAULT NULL,
  `created_by` int(10) unsigned DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_voucher_series_no` (`series`,`voucher_no`,`branch_id`),
  KEY `fk_vouchers_branch` (`branch_id`),
  KEY `fk_vouchers_account` (`account_id`),
  KEY `fk_vouchers_user` (`created_by`),
  KEY `idx_vouchers_date` (`voucher_date`),
  KEY `idx_vouchers_type` (`voucher_type`),
  CONSTRAINT `fk_vouchers_account` FOREIGN KEY (`account_id`) REFERENCES `accounts` (`id`),
  CONSTRAINT `fk_vouchers_branch` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`id`),
  CONSTRAINT `fk_vouchers_user` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `vouchers`
--

LOCK TABLES `vouchers` WRITE;
/*!40000 ALTER TABLE `vouchers` DISABLE KEYS */;
INSERT INTO `vouchers` VALUES (1,1001,'GST',1,'SALE','2026-11-18',1,4854.37,0.00,4854.37,72.82,72.82,0.00,5000.00,0.00,0.000,0.000,2000.00,'Sample Tax Invoice (Trigger Test)',1,'2026-11-18 12:51:44'),(2,1002,'GST',1,'SALE','2026-11-19',1,18021.45,0.00,18021.45,270.32,270.32,0.00,18562.00,-0.09,0.000,0.000,18562.00,'POS Billing Verification',NULL,'2026-11-19 06:13:17'),(3,1003,'GST',1,'SALE','2026-11-20',1,1725.00,0.00,1725.00,25.88,25.88,0.00,1776.76,0.24,0.000,9.500,1777.00,'PHP Backend Migration Test Voucher',NULL,'2026-11-20 09:08:46');
/*!40000 ALTER TABLE `vouchers` ENABLE KEYS */;
UNLOCK TABLES;

-- =====================================================================
-- Rudra Silver ERP: Hostinger Production Schema Upgrades & Missing Tables
-- Compatible with MariaDB 10.x and MySQL 8.x (UTF-8, no DB-level statements)
-- =====================================================================

-- 1. Users & Auth Password Reset Tokens
ALTER TABLE `users`
  MODIFY COLUMN `mobile` VARCHAR(20) NULL DEFAULT NULL,
  MODIFY COLUMN `email` VARCHAR(191) NULL DEFAULT NULL;

CREATE TABLE IF NOT EXISTS `password_reset_tokens` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT UNSIGNED NOT NULL,
  `token_hash` VARCHAR(64) NOT NULL,
  `expires_at` DATETIME NOT NULL,
  `is_used` TINYINT(1) DEFAULT 0,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_prt_user` (`user_id`),
  INDEX `idx_prt_token_hash` (`token_hash`),
  INDEX `idx_prt_expires` (`expires_at`),
  CONSTRAINT `fk_prt_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Categories metal_type flexibility
ALTER TABLE `categories`
  MODIFY COLUMN `metal_type` VARCHAR(255) NOT NULL;

-- 3. Account Groups enhancements & seed accounting groups
ALTER TABLE `account_groups`
  ADD COLUMN `code` VARCHAR(20) NULL AFTER `name`,
  ADD COLUMN `description` VARCHAR(255) NULL AFTER `nature`,
  ADD COLUMN `is_active` TINYINT(1) NOT NULL DEFAULT 1 AFTER `description`,
  ADD COLUMN `created_at` DATETIME DEFAULT NULL,
  ADD COLUMN `updated_at` DATETIME DEFAULT NULL;

INSERT IGNORE INTO `account_groups` (`name`, `code`, `nature`, `is_active`, `created_at`) VALUES
  ('Capital Accounts', 'CAP', 'LIABILITY', 1, NOW()),
  ('Loans & Liabilities', 'LOAN', 'LIABILITY', 1, NOW()),
  ('Fixed Assets', 'FA', 'ASSET', 1, NOW()),
  ('Direct Income', 'DI', 'INCOME', 1, NOW()),
  ('Indirect Income', 'II', 'INCOME', 1, NOW()),
  ('Direct Expenses', 'DE', 'EXPENSE', 1, NOW()),
  ('Indirect Expenses', 'IE', 'EXPENSE', 1, NOW()),
  ('Sales Accounts', 'SALES', 'INCOME', 1, NOW()),
  ('Purchase Accounts', 'PURCH', 'EXPENSE', 1, NOW()),
  ('Duties & Taxes', 'TAX', 'LIABILITY', 1, NOW());

-- 4. Vouchers, Voucher Items, Payment Splits, Voucher Adjustments & Allocations
ALTER TABLE `vouchers`
  ADD COLUMN `credit_days` INT UNSIGNED NOT NULL DEFAULT 0 AFTER `voucher_date`,
  ADD COLUMN `adjustment_amount` DECIMAL(14,2) NOT NULL DEFAULT 0.00 AFTER `discount_amount`,
  ADD COLUMN `paid_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00 AFTER `net_amount`,
  ADD COLUMN `outstanding_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00 AFTER `paid_amount`,
  ADD COLUMN `payment_status` ENUM('UNPAID','PARTIAL','PAID') NOT NULL DEFAULT 'UNPAID' AFTER `outstanding_amount`,
  ADD COLUMN `unallocated_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00 AFTER `payment_status`,
  ADD COLUMN `material_narration` VARCHAR(255) NULL AFTER `narration`,
  ADD COLUMN `payment_mode` VARCHAR(30) DEFAULT 'CASH' AFTER `material_narration`,
  ADD COLUMN `is_pdc` TINYINT(1) NOT NULL DEFAULT 0 AFTER `payment_mode`,
  ADD COLUMN `common_narration` VARCHAR(255) NULL AFTER `material_narration`,
  ADD COLUMN `status` ENUM('DRAFT','POSTED','CANCELLED') NOT NULL DEFAULT 'POSTED' AFTER `is_pdc`,
  ADD COLUMN `second_account_id` INT UNSIGNED NULL AFTER `status`,
  ADD COLUMN `final_account_id` INT UNSIGNED NULL AFTER `second_account_id`,
  ADD COLUMN `updated_at` DATETIME DEFAULT NULL,
  ADD COLUMN `deleted_at` DATETIME DEFAULT NULL;

UPDATE `vouchers`
  SET `outstanding_amount` = `net_amount`
  WHERE `voucher_type` IN ('SALE','PURCHASE') AND `paid_amount` = 0 AND `outstanding_amount` = 0;

ALTER TABLE `voucher_items`
  ADD COLUMN `entry_kind` ENUM('ITEM','METAL_RECEIPT','METAL_PAYMENT') NOT NULL DEFAULT 'ITEM' AFTER `voucher_id`,
  ADD COLUMN `item_type` VARCHAR(30) NULL AFTER `entry_kind`,
  ADD COLUMN `metal_type` VARCHAR(20) NULL AFTER `purity_stamp_id`,
  ADD COLUMN `remarks` VARCHAR(255) NULL AFTER `item_description`,
  ADD COLUMN `unit_code` VARCHAR(20) NULL DEFAULT 'GMS' AFTER `net_weight`,
  ADD COLUMN `diamond_weight` DECIMAL(10,3) NOT NULL DEFAULT 0.000 AFTER `metal_rate_per_gram`,
  ADD COLUMN `stone_weight` DECIMAL(10,3) NOT NULL DEFAULT 0.000 AFTER `diamond_weight`,
  ADD COLUMN `labour_on` VARCHAR(30) NULL DEFAULT 'PER_GRAM_NET' AFTER `labour_amount`,
  ADD COLUMN `other_amount` DECIMAL(12,2) NOT NULL DEFAULT 0.00 AFTER `stone_amount`;

ALTER TABLE `payment_splits`
  MODIFY COLUMN `payment_mode` ENUM('CASH','CARD','CHEQUE','OTHER','UPI','OG','ONLINE','BANK_TRANSFER','POS_CARD','OLD_METAL_EXCHANGE') NOT NULL,
  ADD COLUMN `ledger_id` INT UNSIGNED NULL AFTER `payment_mode`,
  ADD COLUMN `metal_type` VARCHAR(20) NULL DEFAULT 'INR' AFTER `amount`,
  ADD COLUMN `batch_no` VARCHAR(60) NULL AFTER `reference_no`,
  ADD COLUMN `txn_type` VARCHAR(30) NULL DEFAULT 'PAYMENT' AFTER `batch_no`,
  ADD COLUMN `narration` VARCHAR(255) NULL AFTER `txn_type`,
  ADD COLUMN `expiry_date` DATE NULL AFTER `narration`,
  ADD COLUMN `approval_code` VARCHAR(60) NULL AFTER `expiry_date`,
  ADD COLUMN `bank_chg_customer` DECIMAL(12,3) NOT NULL DEFAULT 0.000 AFTER `bank_name`,
  ADD COLUMN `bank_chg_customer_type` VARCHAR(10) NOT NULL DEFAULT '' AFTER `bank_chg_customer`,
  ADD COLUMN `bank_chg` DECIMAL(12,3) NOT NULL DEFAULT 0.000 AFTER `bank_chg_customer_type`,
  ADD COLUMN `bank_chg_type` VARCHAR(10) NOT NULL DEFAULT '' AFTER `bank_chg`,
  ADD COLUMN `rate` DECIMAL(12,2) NOT NULL DEFAULT 0.00 AFTER `bank_chg_type`,
  ADD COLUMN `tunch` DECIMAL(8,2) NOT NULL DEFAULT 0.00 AFTER `rate`,
  ADD COLUMN `fine_weight` DECIMAL(12,3) NOT NULL DEFAULT 0.000 AFTER `tunch`;

CREATE TABLE IF NOT EXISTS `voucher_adjustments` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `voucher_id` BIGINT UNSIGNED NOT NULL,
  `adj_category` ENUM('ADJUST','GOLD_BHAV','SILVER_BHAV','TRANSFER','BALANCE_ADJUST','COMMISSION','ADD','LESS','ROUND_OFF') NOT NULL,
  `txn_side` VARCHAR(20) NULL,
  `account_id` INT UNSIGNED NULL,
  `related_account_name` VARCHAR(150) NULL,
  `weight` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `gold_weight` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `silver_weight` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `tunch` DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  `second_tunch` DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  `rate` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `comm_on` VARCHAR(40) NULL,
  `percentage` DECIMAL(8,3) NOT NULL DEFAULT 0.000,
  `amount` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  `narration` VARCHAR(255) NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY `idx_va_voucher` (`voucher_id`),
  CONSTRAINT `fk_va_voucher` FOREIGN KEY (`voucher_id`) REFERENCES `vouchers`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `voucher_entries` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `voucher_id` BIGINT UNSIGNED NOT NULL,
  `ledger_id` INT UNSIGNED NOT NULL,
  `sub_account` VARCHAR(120) NULL,
  `debit_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `credit_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `narration` VARCHAR(255) NULL,
  `created_at` DATETIME DEFAULT NULL,
  INDEX `idx_ve_voucher_id` (`voucher_id`),
  INDEX `idx_ve_ledger_id` (`ledger_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `voucher_allocations` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `voucher_id` BIGINT UNSIGNED NOT NULL,
  `invoice_source` ENUM('SALE_REGISTER','PURCHASE_REGISTER','VOUCHER') NOT NULL,
  `invoice_id` BIGINT UNSIGNED NOT NULL,
  `allocated_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `created_at` DATETIME DEFAULT NULL,
  INDEX `idx_va_voucher_alloc` (`voucher_id`),
  INDEX `idx_va_invoice` (`invoice_source`, `invoice_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Accounting Ledgers & Postings
CREATE TABLE IF NOT EXISTS `ledgers` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `ledger_code` VARCHAR(30) NOT NULL UNIQUE,
  `ledger_name` VARCHAR(150) NOT NULL,
  `group_id` INT UNSIGNED NOT NULL,
  `opening_balance` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `opening_balance_type` ENUM('DR','CR','NIL') NOT NULL DEFAULT 'NIL',
  `opening_balance_date` DATE NULL,
  `address` VARCHAR(255) NULL,
  `mobile` VARCHAR(30) NULL,
  `city` VARCHAR(60) NULL,
  `state` VARCHAR(60) NULL,
  `gst_no` VARCHAR(20) NULL,
  `pan_no` VARCHAR(15) NULL,
  `email` VARCHAR(100) NULL,
  `contact_person` VARCHAR(100) NULL,
  `description` TEXT NULL,
  `status` ENUM('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  `account_ref_id` INT UNSIGNED NULL,
  `created_at` DATETIME DEFAULT NULL,
  `updated_at` DATETIME DEFAULT NULL,
  INDEX `idx_ledgers_group_id` (`group_id`),
  INDEX `idx_ledgers_account_ref_id` (`account_ref_id`),
  INDEX `idx_ledgers_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `ledger_postings` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `ledger_id` INT UNSIGNED NOT NULL,
  `voucher_id` BIGINT UNSIGNED NULL,
  `reference_type` VARCHAR(50) NULL,
  `reference_id` BIGINT UNSIGNED NULL,
  `debit` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `credit` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `fine_gold` DECIMAL(15,3) NOT NULL DEFAULT 0.000,
  `fine_silver` DECIMAL(15,3) NOT NULL DEFAULT 0.000,
  `running_balance` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `balance_type` ENUM('DR','CR') NOT NULL DEFAULT 'DR',
  `posting_date` DATE NOT NULL,
  `narration` VARCHAR(255) NULL,
  `is_opening` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` DATETIME DEFAULT NULL,
  INDEX `idx_lp_ledger_id` (`ledger_id`),
  INDEX `idx_lp_posting_date` (`posting_date`),
  INDEX `idx_lp_voucher_id` (`voucher_id`),
  INDEX `idx_lp_reference` (`reference_type`, `reference_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed ledgers for existing accounts & core system ledgers
INSERT INTO `ledgers` (`ledger_code`, `ledger_name`, `group_id`, `opening_balance`, `opening_balance_type`, `mobile`, `city`, `state`, `gst_no`, `pan_no`, `email`, `status`, `account_ref_id`, `created_at`)
SELECT
  CONCAT('L-', LPAD(a.id, 4, '0')),
  a.name,
  COALESCE(a.group_id, 1),
  ABS(COALESCE(a.balance_inr, 0)),
  CASE
    WHEN ABS(COALESCE(a.balance_inr, 0)) = 0 THEN 'NIL'
    WHEN a.account_type = 'SUPPLIER' THEN 'CR'
    ELSE 'DR'
  END,
  a.mobile, a.city, a.state, a.gstin, a.pan_no, a.email, 'ACTIVE', a.id, NOW()
FROM `accounts` a
ON DUPLICATE KEY UPDATE `account_ref_id` = VALUES(`account_ref_id`);

INSERT IGNORE INTO `ledgers` (`ledger_code`, `ledger_name`, `group_id`, `opening_balance`, `opening_balance_type`, `status`, `created_at`)
SELECT 'SYS-SALES', 'Sales Account', id, 0.00, 'NIL', 'ACTIVE', NOW() FROM `account_groups` WHERE `name` = 'Sales Accounts' LIMIT 1;

INSERT IGNORE INTO `ledgers` (`ledger_code`, `ledger_name`, `group_id`, `opening_balance`, `opening_balance_type`, `status`, `created_at`)
SELECT 'SYS-PURCH', 'Purchase Account', id, 0.00, 'NIL', 'ACTIVE', NOW() FROM `account_groups` WHERE `name` = 'Purchase Accounts' LIMIT 1;

INSERT IGNORE INTO `ledgers` (`ledger_code`, `ledger_name`, `group_id`, `opening_balance`, `opening_balance_type`, `status`, `created_at`)
SELECT 'SYS-SRET', 'Sales Return Account', id, 0.00, 'NIL', 'ACTIVE', NOW() FROM `account_groups` WHERE `name` = 'Sales Accounts' LIMIT 1;

INSERT IGNORE INTO `ledgers` (`ledger_code`, `ledger_name`, `group_id`, `opening_balance`, `opening_balance_type`, `status`, `created_at`)
SELECT 'SYS-PRET', 'Purchase Return Account', id, 0.00, 'NIL', 'ACTIVE', NOW() FROM `account_groups` WHERE `name` = 'Purchase Accounts' LIMIT 1;

INSERT IGNORE INTO `ledgers` (`ledger_code`, `ledger_name`, `group_id`, `opening_balance`, `opening_balance_type`, `status`, `created_at`)
SELECT 'SYS-CASH', 'Cash in Hand', id, 0.00, 'NIL', 'ACTIVE', NOW() FROM `account_groups` WHERE `name` = 'Cash in Hand' LIMIT 1;

INSERT IGNORE INTO `ledgers` (`ledger_code`, `ledger_name`, `group_id`, `opening_balance`, `opening_balance_type`, `status`, `created_at`)
SELECT 'SYS-GSTO', 'GST Output', id, 0.00, 'NIL', 'ACTIVE', NOW() FROM `account_groups` WHERE `name` = 'Duties & Taxes' LIMIT 1;

INSERT IGNORE INTO `ledgers` (`ledger_code`, `ledger_name`, `group_id`, `opening_balance`, `opening_balance_type`, `status`, `created_at`)
SELECT 'SYS-GSTI', 'GST Input', id, 0.00, 'NIL', 'ACTIVE', NOW() FROM `account_groups` WHERE `name` = 'Duties & Taxes' LIMIT 1;

INSERT IGNORE INTO `ledgers` (`ledger_code`, `ledger_name`, `group_id`, `opening_balance`, `opening_balance_type`, `status`, `created_at`)
SELECT 'SYS-BANK', 'Bank Account', id, 0.00, 'NIL', 'ACTIVE', NOW() FROM `account_groups` WHERE `name` = 'Bank Accounts' LIMIT 1;

-- 6. Daily Transactions & Reminders
CREATE TABLE IF NOT EXISTS `daily_transactions` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `transaction_date` DATE NOT NULL,
  `transaction_type` VARCHAR(50) NOT NULL,
  `party_name` VARCHAR(200) NOT NULL,
  `party_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `ref_no` VARCHAR(100) NULL DEFAULT NULL,
  `narration` TEXT NULL DEFAULT NULL,
  `login_name` VARCHAR(100) NULL DEFAULT 'Admin',
  `stamp` VARCHAR(50) NULL DEFAULT '92.5',
  `voucher_type` VARCHAR(50) NULL DEFAULT 'Regular',
  `account_id` INT UNSIGNED NULL DEFAULT NULL,
  `series` VARCHAR(50) NULL DEFAULT 'GST',
  `site` VARCHAR(100) NULL DEFAULT 'Main Store',
  `group_name` VARCHAR(100) NULL DEFAULT 'Sundry Debtors',
  `pc` INT NOT NULL DEFAULT 1,
  `gross_weight` DECIMAL(15,3) NOT NULL DEFAULT 0.000,
  `net_weight` DECIMAL(15,3) NOT NULL DEFAULT 0.000,
  `dia_weight` DECIMAL(15,3) NOT NULL DEFAULT 0.000,
  `stone_weight` DECIMAL(15,3) NOT NULL DEFAULT 0.000,
  `gold_fine` DECIMAL(15,3) NOT NULL DEFAULT 0.000,
  `silver_fine` DECIMAL(15,3) NOT NULL DEFAULT 0.000,
  `total_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `is_undelivered` TINYINT(1) NOT NULL DEFAULT 0,
  `student_details` VARCHAR(255) NULL DEFAULT NULL,
  `created_by` VARCHAR(100) NULL DEFAULT 'Admin',
  `updated_by` VARCHAR(100) NULL DEFAULT 'Admin',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_dt_date` (`transaction_date`),
  INDEX `idx_dt_party` (`party_name`),
  INDEX `idx_dt_type` (`transaction_type`),
  INDEX `idx_dt_vtype` (`voucher_type`),
  INDEX `idx_dt_series` (`series`),
  INDEX `idx_dt_group` (`group_name`),
  INDEX `idx_dt_undelivered` (`is_undelivered`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `reminders` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `reminder_type` ENUM('ORDER_DUE_DATE','REPAIR_DUE_DATE','PDC','DUE_PAYMENT','KARIGAR_DUE_DATE','GENERAL','GIRVI','KITTY') NOT NULL DEFAULT 'GENERAL',
  `source_type` VARCHAR(50) NULL,
  `source_id` BIGINT UNSIGNED NULL,
  `party_id` INT UNSIGNED NULL,
  `title` VARCHAR(150) NULL,
  `party_name` VARCHAR(150) NOT NULL DEFAULT '',
  `phone` VARCHAR(30) NULL,
  `description` VARCHAR(255) NOT NULL DEFAULT '',
  `status` ENUM('PENDING','COMPLETED','SNOOZED','CANCELLED') NOT NULL DEFAULT 'PENDING',
  `transaction_date` DATE NULL,
  `due_date` DATE NOT NULL,
  `snoozed_until` DATE NULL,
  `gold_wt` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `silver_wt` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `amount` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  `is_flagged` TINYINT(1) NOT NULL DEFAULT 0,
  `notes` TEXT NULL,
  `created_by` INT UNSIGNED NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` DATETIME NULL,
  UNIQUE KEY `uk_reminder_source` (`source_type`, `source_id`, `reminder_type`),
  KEY `idx_reminders_due_date` (`due_date`),
  KEY `idx_reminders_type_status` (`reminder_type`, `status`),
  KEY `idx_reminders_flagged` (`is_flagged`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Stock Movements, Stock Types, Metal Stock, Silver Bullion
CREATE TABLE IF NOT EXISTS `stock_movements` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `reference_type` VARCHAR(32) NOT NULL,
  `reference_id` BIGINT UNSIGNED NOT NULL,
  `movement_type` VARCHAR(16) NOT NULL,
  `item_name` VARCHAR(150) NOT NULL,
  `item_code` VARCHAR(50) NULL,
  `quantity` DECIMAL(18,3) NOT NULL DEFAULT 0,
  `gross_weight` DECIMAL(18,3) NOT NULL DEFAULT 0,
  `net_weight` DECIMAL(18,3) NOT NULL DEFAULT 0,
  `posting_date` DATE NOT NULL,
  `narration` VARCHAR(255) NULL,
  `reversed_at` DATETIME NULL,
  `created_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  INDEX `idx_stock_movements_reference` (`reference_type`, `reference_id`),
  INDEX `idx_stock_movements_date_item` (`posting_date`, `item_name`),
  INDEX `idx_stock_movements_reversed` (`reversed_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `stock_types` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(80) NOT NULL UNIQUE,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO `stock_types` (`id`, `name`, `is_active`) VALUES
  (1, 'Finished', 1),
  (2, 'Raw', 1),
  (3, 'Unfinish', 1),
  (4, 'Dust', 1),
  (5, 'Quality', 1);

CREATE TABLE IF NOT EXISTS `metal_stock` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `stock_date` DATE NOT NULL,
  `group_name` VARCHAR(120) NULL,
  `item_name` VARCHAR(150) NOT NULL,
  `unit` VARCHAR(20) NOT NULL DEFAULT 'Gm',
  `pc` INT NOT NULL DEFAULT 0,
  `gross_weight` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `net_weight` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `tunch` DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  `wastage` DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  `labour_weight` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `rate` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `silver_fine` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `total` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `gold_fine` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `stock_type` VARCHAR(80) NULL,
  `is_approved` TINYINT(1) NOT NULL DEFAULT 0,
  `entry_no` VARCHAR(60) NULL,
  `photo` VARCHAR(255) NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_ms_stock_date` (`stock_date`),
  INDEX `idx_ms_group` (`group_name`),
  INDEX `idx_ms_item` (`item_name`),
  INDEX `idx_ms_type` (`stock_type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `silver_bullion` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `date_cr` DATE NULL,
  `vou_no_cr` VARCHAR(50) NULL,
  `ac_name_cr` VARCHAR(150) NULL,
  `fine_cr` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `p_rate_cr` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `amount_cr` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `date_dr` DATE NULL,
  `vou_no_dr` VARCHAR(50) NULL,
  `ac_name_dr` VARCHAR(150) NULL,
  `fine_dr` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `s_rate_dr` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `amount_dr` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `account_group_name` VARCHAR(120) NULL,
  `account_city` VARCHAR(100) NULL,
  `user_name` VARCHAR(100) NULL DEFAULT 'Admin',
  `salesman_name` VARCHAR(100) NULL,
  `agent_name` VARCHAR(100) NULL,
  `bhav` TINYINT(1) NOT NULL DEFAULT 0,
  `wo_sale` TINYINT(1) NOT NULL DEFAULT 0,
  `including_labour` TINYINT(1) NOT NULL DEFAULT 0,
  `exclude_rate_book` TINYINT(1) NOT NULL DEFAULT 0,
  `remarks` TEXT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_sb_date_cr` (`date_cr`),
  INDEX `idx_sb_date_dr` (`date_dr`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Karigar Module
CREATE TABLE IF NOT EXISTS `karigars` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `karigar_code` VARCHAR(50) NOT NULL UNIQUE,
  `karigar_name` VARCHAR(150) NOT NULL,
  `mobile` VARCHAR(20) NULL,
  `alternate_mobile` VARCHAR(20) NULL,
  `address` TEXT NULL,
  `city` VARCHAR(100) NULL,
  `state` VARCHAR(100) NULL,
  `pincode` VARCHAR(10) NULL,
  `karigar_type` VARCHAR(50) NULL,
  `metal_type` VARCHAR(50) NULL,
  `opening_gold_balance` DECIMAL(15,3) NOT NULL DEFAULT 0,
  `opening_silver_balance` DECIMAL(15,3) NOT NULL DEFAULT 0,
  `opening_diamond_balance` DECIMAL(15,3) NOT NULL DEFAULT 0,
  `opening_stone_balance` DECIMAL(15,3) NOT NULL DEFAULT 0,
  `opening_amount` DECIMAL(15,2) NOT NULL DEFAULT 0,
  `narration` TEXT NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'Active',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_karigar_code` (`karigar_code`),
  INDEX `idx_karigar_name` (`karigar_name`),
  INDEX `idx_city` (`city`),
  INDEX `idx_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `karigar_issues` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `voucher_no` VARCHAR(30) NOT NULL,
  `issue_date` DATE NOT NULL,
  `karigar_id` INT UNSIGNED NOT NULL,
  `karigar_name` VARCHAR(120) NOT NULL,
  `lot_no` VARCHAR(50) DEFAULT NULL,
  `narration` TEXT DEFAULT NULL,
  `remarks` VARCHAR(255) DEFAULT NULL,
  `total_gold_fine` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `total_silver_fine` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `total_diamond_wt` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `total_stone_wt` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `total_amount` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  `status` ENUM('OPEN','PARTIAL','CLOSED') NOT NULL DEFAULT 'OPEN',
  `deleted_at` TIMESTAMP NULL DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_karigar_issue_voucher` (`voucher_no`),
  KEY `idx_ki_karigar_id` (`karigar_id`),
  KEY `idx_ki_issue_date` (`issue_date`),
  KEY `idx_ki_lot_no` (`lot_no`),
  KEY `idx_ki_deleted` (`deleted_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `karigar_issue_items` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `issue_id` BIGINT UNSIGNED NOT NULL,
  `item_name` VARCHAR(150) NOT NULL,
  `item_type` VARCHAR(60) DEFAULT NULL,
  `metal_type` ENUM('GOLD','SILVER','OTHER') NOT NULL DEFAULT 'SILVER',
  `purity` DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  `gross_weight` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `net_weight` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `diamond_weight` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `stone_weight` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `quantity` INT UNSIGNED NOT NULL DEFAULT 1,
  `fine_weight` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `labour_rate` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `labour_amount` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `remarks` VARCHAR(255) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_kii_issue_id` (`issue_id`),
  CONSTRAINT `fk_kii_issue` FOREIGN KEY (`issue_id`) REFERENCES `karigar_issues` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `karigar_receives` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `voucher_no` VARCHAR(30) NOT NULL,
  `receive_date` DATE NOT NULL,
  `issue_id` BIGINT UNSIGNED NOT NULL,
  `karigar_id` INT UNSIGNED NOT NULL,
  `karigar_name` VARCHAR(120) NOT NULL,
  `lot_no` VARCHAR(50) DEFAULT NULL,
  `narration` TEXT DEFAULT NULL,
  `remarks` VARCHAR(255) DEFAULT NULL,
  `total_gold_fine` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `total_silver_fine` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `total_diamond_wt` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `total_stone_wt` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `total_amount` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  `deleted_at` TIMESTAMP NULL DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_karigar_receive_voucher` (`voucher_no`),
  KEY `idx_kr_issue_id` (`issue_id`),
  KEY `idx_kr_karigar_id` (`karigar_id`),
  KEY `idx_kr_receive_date` (`receive_date`),
  KEY `idx_kr_deleted` (`deleted_at`),
  CONSTRAINT `fk_kr_issue` FOREIGN KEY (`issue_id`) REFERENCES `karigar_issues` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `karigar_receive_items` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `receive_id` BIGINT UNSIGNED NOT NULL,
  `issue_item_id` BIGINT UNSIGNED DEFAULT NULL,
  `item_name` VARCHAR(150) NOT NULL,
  `item_type` VARCHAR(60) DEFAULT NULL,
  `metal_type` ENUM('GOLD','SILVER','OTHER') NOT NULL DEFAULT 'SILVER',
  `purity` DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  `gross_weight` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `net_weight` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `diamond_weight` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `stone_weight` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `quantity` INT UNSIGNED NOT NULL DEFAULT 1,
  `fine_weight` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `scrap_weight` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `dust_weight` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `loss_weight` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `labour_rate` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `labour_amount` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `remarks` VARCHAR(255) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_kri_receive_id` (`receive_id`),
  CONSTRAINT `fk_kri_receive` FOREIGN KEY (`receive_id`) REFERENCES `karigar_receives` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Sale Register, Purchase Register, Returns & Invoices
CREATE TABLE IF NOT EXISTS `sale_register` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `voucher_no` VARCHAR(60) NOT NULL,
  `voucher_date` DATE NOT NULL,
  `voucher_type` VARCHAR(50) NOT NULL DEFAULT 'SALE',
  `party_name` VARCHAR(150) NOT NULL,
  `account_group` VARCHAR(100) NULL,
  `item_group` VARCHAR(100) NULL,
  `item_code` VARCHAR(60) NULL,
  `stamp` VARCHAR(50) NULL,
  `branch_name` VARCHAR(100) NULL DEFAULT 'Rajkot Main',
  `login_name` VARCHAR(100) NULL DEFAULT 'admin',
  `register_type` VARCHAR(30) NOT NULL DEFAULT 'TAGGED',
  `item_name` VARCHAR(150) NULL,
  `particular` VARCHAR(200) NULL,
  `item_type` VARCHAR(80) NULL,
  `category` VARCHAR(80) NULL,
  `series` VARCHAR(40) NULL,
  `quality` VARCHAR(60) NULL,
  `weight` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `pieces` INT NOT NULL DEFAULT 0,
  `sale_value` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `return_weight` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `return_pieces` INT NOT NULL DEFAULT 0,
  `sale_return_value` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `gross_weight` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `net_weight` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `diamond_weight` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `stone_weight` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `tags` INT NOT NULL DEFAULT 0,
  `metal_pieces` INT NOT NULL DEFAULT 0,
  `gold_weight` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `silver_weight` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `gst_amount` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  `paid_amount` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  `outstanding_amount` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  `payment_status` ENUM('UNPAID','PARTIAL','PAID') NOT NULL DEFAULT 'UNPAID',
  `is_selected` TINYINT(1) NOT NULL DEFAULT 0,
  `is_approved` TINYINT(1) NOT NULL DEFAULT 0,
  `is_excluded` TINYINT(1) NOT NULL DEFAULT 0,
  `include_metal` TINYINT(1) NOT NULL DEFAULT 0,
  `is_sold` TINYINT(1) NOT NULL DEFAULT 1,
  `in_stock` TINYINT(1) NOT NULL DEFAULT 0,
  `net_value` TINYINT(1) NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `remarks` TEXT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` DATETIME NULL DEFAULT NULL,
  INDEX `idx_sr_voucher_no` (`voucher_no`),
  INDEX `idx_sr_voucher_date` (`voucher_date`),
  INDEX `idx_sr_party` (`party_name`),
  INDEX `idx_sr_deleted` (`deleted_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `purchase_register` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `voucher_no` VARCHAR(60) NOT NULL,
  `voucher_date` DATE NOT NULL,
  `voucher_type` VARCHAR(50) NOT NULL DEFAULT 'PURCHASE',
  `party_name` VARCHAR(150) NOT NULL,
  `account_group` VARCHAR(100) NULL,
  `item_group` VARCHAR(100) NULL,
  `item_code` VARCHAR(60) NULL,
  `stamp` VARCHAR(50) NULL,
  `branch_name` VARCHAR(100) NULL DEFAULT 'Rajkot Main',
  `login_name` VARCHAR(100) NULL DEFAULT 'admin',
  `register_type` VARCHAR(30) NOT NULL DEFAULT 'TAGGED',
  `particular` VARCHAR(200) NULL,
  `item_type` VARCHAR(80) NULL,
  `category` VARCHAR(80) NULL,
  `series` VARCHAR(40) NULL,
  `quality` VARCHAR(60) NULL,
  `weight` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `pieces` INT NOT NULL DEFAULT 0,
  `purchase_value` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `return_weight` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `return_pieces` INT NOT NULL DEFAULT 0,
  `purchase_return_value` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `gross_weight` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `net_weight` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `diamond_weight` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `stone_weight` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `tags` INT NOT NULL DEFAULT 0,
  `metal_pieces` INT NOT NULL DEFAULT 0,
  `gold_weight` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `silver_weight` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `gst_amount` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  `paid_amount` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  `outstanding_amount` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  `payment_status` ENUM('UNPAID','PARTIAL','PAID') NOT NULL DEFAULT 'UNPAID',
  `is_selected` TINYINT(1) NOT NULL DEFAULT 0,
  `is_approved` TINYINT(1) NOT NULL DEFAULT 0,
  `is_excluded` TINYINT(1) NOT NULL DEFAULT 0,
  `is_cancelled` TINYINT(1) NOT NULL DEFAULT 0,
  `include_metal` TINYINT(1) NOT NULL DEFAULT 0,
  `in_stock` TINYINT(1) NOT NULL DEFAULT 0,
  `net_value` TINYINT(1) NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `remarks` TEXT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` DATETIME NULL DEFAULT NULL,
  INDEX `idx_pr_voucher_no` (`voucher_no`),
  INDEX `idx_pr_voucher_date` (`voucher_date`),
  INDEX `idx_pr_party` (`party_name`),
  INDEX `idx_pr_deleted` (`deleted_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `sale_returns` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `return_no` VARCHAR(30) NOT NULL,
  `return_date` DATE NOT NULL,
  `sale_register_id` BIGINT UNSIGNED NULL,
  `original_voucher_no` VARCHAR(50) NULL,
  `party_name` VARCHAR(150) NOT NULL,
  `item_name` VARCHAR(150) NOT NULL,
  `metal_type` VARCHAR(50) DEFAULT 'Silver',
  `return_pieces` INT NOT NULL DEFAULT 0,
  `return_weight` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `return_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `gst_amount` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `total_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `refund_mode` VARCHAR(30) DEFAULT 'ADJUSTMENT',
  `narration` VARCHAR(255) NULL,
  `status` ENUM('POSTED','CANCELLED') NOT NULL DEFAULT 'POSTED',
  `created_at` DATETIME DEFAULT NULL,
  `updated_at` DATETIME DEFAULT NULL,
  `deleted_at` DATETIME DEFAULT NULL,
  INDEX `idx_sret_date` (`return_date`),
  INDEX `idx_sret_reg` (`sale_register_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `purchase_returns` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `return_no` VARCHAR(30) NOT NULL,
  `return_date` DATE NOT NULL,
  `purchase_register_id` BIGINT UNSIGNED NULL,
  `original_voucher_no` VARCHAR(50) NULL,
  `party_name` VARCHAR(150) NOT NULL,
  `item_name` VARCHAR(150) NOT NULL,
  `metal_type` VARCHAR(50) DEFAULT 'Silver',
  `return_pieces` INT NOT NULL DEFAULT 0,
  `return_weight` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `return_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `gst_amount` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `total_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `refund_mode` VARCHAR(30) DEFAULT 'ADJUSTMENT',
  `narration` VARCHAR(255) NULL,
  `status` ENUM('POSTED','CANCELLED') NOT NULL DEFAULT 'POSTED',
  `created_at` DATETIME DEFAULT NULL,
  `updated_at` DATETIME DEFAULT NULL,
  `deleted_at` DATETIME DEFAULT NULL,
  INDEX `idx_pret_date` (`return_date`),
  INDEX `idx_pret_reg` (`purchase_register_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `invoice_master` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `invoice_no` VARCHAR(60) NOT NULL,
  `invoice_type` VARCHAR(30) NOT NULL DEFAULT 'SALE',
  `invoice_date` DATE NOT NULL,
  `party_id` INT UNSIGNED NULL,
  `reference_type` VARCHAR(40) NULL,
  `reference_id` BIGINT UNSIGNED NULL,
  `subtotal` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `discount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `tax_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `grand_total` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `paid_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `outstanding_amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `payment_status` ENUM('UNPAID','PARTIAL','PAID','CANCELLED') NOT NULL DEFAULT 'UNPAID',
  `narration` VARCHAR(255) NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT NULL,
  INDEX `idx_im_no` (`invoice_no`),
  INDEX `idx_im_date` (`invoice_date`),
  INDEX `idx_im_type` (`invoice_type`),
  INDEX `idx_im_ref` (`reference_type`, `reference_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `invoice_items` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `invoice_id` BIGINT UNSIGNED NOT NULL,
  `item_id` INT UNSIGNED NOT NULL DEFAULT 0,
  `item_name` VARCHAR(200) NOT NULL,
  `description` VARCHAR(255) NULL,
  `quantity` INT NOT NULL DEFAULT 1,
  `gold_weight` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `silver_weight` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `rate` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `making_charges` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `updated_at` DATETIME DEFAULT NULL,
  INDEX `idx_ii_invoice_id` (`invoice_id`),
  CONSTRAINT `fk_ii_invoice` FOREIGN KEY (`invoice_id`) REFERENCES `invoice_master` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `customer` (
  `CustomerID` INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `Name` VARCHAR(100) NOT NULL,
  `Address1` VARCHAR(255) NULL,
  `Address2` VARCHAR(255) NULL,
  `Address3` VARCHAR(255) NULL,
  `FirmName` VARCHAR(150) NULL,
  `Location` VARCHAR(100) NULL,
  `Occupation` VARCHAR(100) NULL,
  `City` VARCHAR(100) NULL,
  `Pin` VARCHAR(10) NULL,
  `Country` VARCHAR(80) NOT NULL DEFAULT 'India',
  `Phone` VARCHAR(30) NULL,
  `Mobile` VARCHAR(30) NULL,
  `Email` VARCHAR(150) NULL,
  `DOB` DATE NULL,
  `Anniversary` DATE NULL,
  `Spouse` VARCHAR(100) NULL,
  `SpouseDOB` DATE NULL,
  `Gender` ENUM('Male','Female','Other') NOT NULL DEFAULT 'Male',
  `Married` TINYINT(1) NOT NULL DEFAULT 0,
  `JewKnow` VARCHAR(150) NULL,
  `Education` VARCHAR(100) NULL,
  `Potential` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `PANNo` VARCHAR(15) NULL,
  `Aadhaar` VARCHAR(20) NULL,
  `GSTNo` VARCHAR(20) NULL,
  `RefBy` VARCHAR(100) NULL,
  `Remarks` TEXT NULL,
  `RingSize` VARCHAR(20) NULL,
  `BangleSize` VARCHAR(20) NULL,
  `LeaveBlank` TINYINT(1) NOT NULL DEFAULT 0,
  `CreatedAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `UpdatedAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_customer_name` (`Name`),
  INDEX `idx_customer_mobile` (`Mobile`),
  INDEX `idx_customer_city` (`City`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9b. Extended Item Master Columns
ALTER TABLE `items`
  ADD COLUMN `sale_on_mrp` VARCHAR(20) NOT NULL DEFAULT 'NO',
  ADD COLUMN `divide_by` DECIMAL(10,2) NOT NULL DEFAULT 1.00,
  ADD COLUMN `into_by` DECIMAL(10,2) NOT NULL DEFAULT 1.00,
  ADD COLUMN `pur_less_pct` DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  ADD COLUMN `sale_less_pct` DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  ADD COLUMN `dis_types` VARCHAR(30) NOT NULL DEFAULT 'PERCENTAGE',
  ADD COLUMN `detail_salesman` VARCHAR(100) NULL DEFAULT '',
  ADD COLUMN `update_mrp_col` VARCHAR(30) NOT NULL DEFAULT 'AUTO',
  ADD COLUMN `return_item_less_pct` DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  ADD COLUMN `return_labour_less_pct` DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  ADD COLUMN `return_diamond_less_pct` DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  ADD COLUMN `return_stone_less_pct` DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  ADD COLUMN `return_metal_by` VARCHAR(30) NOT NULL DEFAULT 'CURRENT_RATE',
  ADD COLUMN `exchange_item_less_pct` DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  ADD COLUMN `exchange_labour_less_pct` DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  ADD COLUMN `exchange_diamond_less_pct` DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  ADD COLUMN `exchange_stone_less_pct` DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  ADD COLUMN `exchange_metal_by` VARCHAR(30) NOT NULL DEFAULT 'CURRENT_RATE',
  ADD COLUMN `polish_wt` DECIMAL(10,3) NOT NULL DEFAULT 0.000,
  ADD COLUMN `stud_stamp` VARCHAR(50) NULL DEFAULT '',
  ADD COLUMN `dia_rate` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  ADD COLUMN `stn_rate` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  ADD COLUMN `re_order_level` INT NOT NULL DEFAULT 0,
  ADD COLUMN `upload_file` VARCHAR(255) NULL DEFAULT '';

-- 10. Daily Book View (no DEFINER for Hostinger shared MySQL compatibility)
CREATE OR REPLACE VIEW `v_daily_book` AS
SELECT
  v.id AS id,
  v.id AS voucher_id,
  v.account_id AS party_id,
  v.voucher_date AS transaction_date,
  v.voucher_type AS transaction_type,
  v.series AS series,
  v.voucher_no AS reference_no,
  v.narration AS narration,
  a.name AS party_name,
  a.city AS city,
  a.mobile AS mobile,
  a.phone AS phone,
  0 AS pcs,
  v.settled_fine_gold AS gold_fine,
  v.settled_fine_silver AS silver_fine,
  v.net_amount AS total,
  v.created_by,
  v.created_at
FROM `vouchers` v
LEFT JOIN `accounts` a ON a.id = v.account_id;


/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-11-23 10:45:32
