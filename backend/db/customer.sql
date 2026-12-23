
ALTER TABLE `customer`
ADD COLUMN `OpeningBalanceAmount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
ADD COLUMN `OpeningBalanceType` ENUM('Debit','Credit') NOT NULL DEFAULT 'Debit',
ADD COLUMN `OpeningBalanceDate` DATE DEFAULT NULL;
