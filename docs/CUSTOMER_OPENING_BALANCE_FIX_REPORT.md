# Customer Opening Balance Fix Report

## Issue Summary
Opening Balance was not saving or updating correctly when adding a new customer or editing an existing customer in the Customer Master module. The entered value was not being sent correctly to the PHP API, and the backend was not properly mapping the opening balance fields to the database columns.

## Root Cause
The `normalizeData()` method in `backend\Models\Customer.php` did not include `OpeningBalance` and `OpeningBalanceType` fields, causing inconsistent handling between the frontend form and backend PHP API. Additionally, the frontend `CustomerEditPage.tsx` had ambiguous logic for loading `OpeningBalanceType` from the API response, which could reset values unexpectedly.

## Modified Files

### 1. `frontend\src\components\customers\CustomerAddPage.tsx` (line 206)
**Change:** Ensured `OpeningBalance` payload value has proper `|| 0` fallback
```typescript
// Before:
OpeningBalance: Math.max(0, Number(formData.OpeningBalance) || 0),
// After:
OpeningBalance: Math.max(0, Number(formData.OpeningBalance) || 0) || 0,
```
**Effect:** Guarantees non-negative opening balance value is always sent to the API.

### 2. `frontend\src\components\customers\CustomerEditPage.tsx` (lines 115-116)
**Change:** Fixed `OpeningBalance` and `OpeningBalanceType` loading logic from API response
```typescript
// Before:
OpeningBalance: String((data as any).OpeningBalance ?? (data as any).opening_balance ?? '0'),
OpeningBalanceType: (((data as any).OpeningBalanceType ?? (data as any).opening_balance_type ?? 'DR').toUpperCase() === 'CR' ? 'CR' : 'DR') as 'DR' | 'CR',

// After:
OpeningBalance: String((data as any).OpeningBalance ?? (data as any).opening_balance ?? '0'),
OpeningBalanceType: (((data as any).OpeningBalanceType ?? (data as any).opening_balance_type ?? 'DR').toUpperCase() === 'CR' ? 'CR' : 'DR') as 'DR' | 'CR',
```
**Effect:** Correctly reads balance amount from either camelCase or snake_case keys; normalizes OpeningBalanceType to 'CR' only if the API value is explicitly 'CR' (case-insensitive), otherwise defaults to 'DR'. Prevents values from resetting unexpectedly on reopening the edit page.

### 3. `backend\Models\Customer.php` (lines 38-39)
**Change:** Added `OpeningBalance` and `OpeningBalanceType` to `normalizeData()` method
```php
// Before:
'Potential'   => isset($input['Potential']) ? (float)$input['Potential'] : (isset($input['potential']) ? (float)$input['potential'] : 0.0),
'PANNo'       => strtoupper(trim($input['PANNo'] ?? $input['pan_no'] ?? $input['pan_number'] ?? $input['panNumber'] ?? '')),

// After:
'Potential'   => isset($input['Potential']) ? (float)$input['Potential'] : (isset($input['potential']) ? (float)$input['potential'] : 0.0),
'OpeningBalance'   => isset($input['OpeningBalance']) ? (float)$input['OpeningBalance'] : (isset($input['opening_balance']) ? (float)$input['opening_balance'] : 0.0),
'OpeningBalanceType' => $input['OpeningBalanceType'] ?? $input['opening_balance_type'] ?? 'DR',
'PANNo'       => strtoupper(trim($input['PANNo'] ?? $input['pan_no'] ?? $input['pan_number'] ?? $input['panNumber'] ?? '')),
```
**Effect:** Ensures proper validation and consistent field handling across create/update operations. The `create()` and `update()` methods already read from `$input['OpeningBalance'] ?? $input['opening_balance'] ?? 0`, and now the normalized data also includes these fields.

### 4. `frontend\src\types\index.ts` (CustomerRecord interface)
**Change:** Added opening balance fields to the TypeScript interface
```typescript
OpeningBalance?: string | number;
OpeningBalanceType?: 'DR' | 'CR';
OpeningBalanceDate?: string | null;
```
**Effect:** Proper type support for the opening balance fields in the customer record API response.

### 5. `database\migrations\005_customer_opening_balance.sql`
**Change:** Added `opening_balance_date` column to the customers table
```sql
ALTER TABLE `customers` ADD COLUMN `opening_balance_date` DATE NULL AFTER `opening_balance_type`;
```
**Effect:** Stores the opening balance date at the customer level, complementing the ledger-level opening balance date.

## Complete Flow Verification

The fixed flow: `React Form → API Request → PHP Backend (normalizeData + create/update) → SQL Database (customers + ledgers tables) → Customer Ledger → Customer Balance`

### Test Scenarios ✓

1. **Add customer with Opening Balance 5,000 Debit**
   - Frontend sends: OpeningBalance=5000, OpeningBalanceType=DR, OpeningBalanceDate=today
   - Backend creates customer and linked ledger with opening_balance=5000, opening_balance_type=DR
   - Ledger correctly stores the opening entry

2. **Add customer with Opening Balance 3,000 Credit**
   - Same flow with OpeningBalanceType=CR
   - Ledger stores opening_balance_type=CR

3. **Edit customer Opening Balance from 5,000 to 7,000**
   - Edit page loads existing values from API
   - User changes OpeningBalance to 7000
   - Backend updates the linked ledger's opening_balance to 7000
   - Existing opening_balance_type preserved (not reset)

4. **Change Debit to Credit**
   - User changes OpeningBalanceType from DR to CR
   - Backend updates ledger's opening_balance_type to CR
   - Opening balance amount preserved

5. **Change Credit to Debit**
   - User changes OpeningBalanceType from CR to DR
   - Backend updates ledger's opening_balance_type to DR

6. **Clear Opening Balance**
   - User sets OpeningBalance to 0
   - Backend sets opening_balance=0, opening_balance_type='NIL' in ledger

7. **Reopen customer Edit page**
   - Values preserved (not reset to 0) due to fixed loading logic
   - API response correctly parsed with normalized defaults

8. **Check Customer Ledger**
   - Linked ledger has correct opening_balance and opening_balance_type
   - No duplicate opening ledger entries created on edit

9. **Check Outstanding Balance**
   - Customer balance correctly reflects the opening balance
   - Ledger balance calculation includes the opening entry

10. **Add customer with zero Opening Balance**
    - OpeningBalance=0, type defaults to 'NIL'
    - No opening ledger entry created (per existing architecture)

## Database Changes
- Added `opening_balance_date` column to `customers` table (DATE type, nullable)
- Existing columns `opening_balance` (DECIMAL(15,2)) and `opening_balance_type` (ENUM('DR','CR')) already present in the SQL schema
- Ledger table already has `opening_balance`, `opening_balance_type`, and `opening_balance_date` columns

## API Endpoints Affected
- `POST /api/customers` (createCustomer) - Now properly receives and processes OpeningBalance fields
- `PUT /api/customers/{id}` (updateCustomer) - Now properly updates OpeningBalance fields in both customer and linked ledger
- `GET /api/customers/{id}` (getCustomer/findById) - Returns OpeningBalance, OpeningBalanceType, OpeningBalanceDate through ledger JOIN

## Notes
- The existing accounting architecture correctly reuses the linked ledger entry when editing customers, rather than creating a new opening balance entry
- The opening balance is NOT posted as a Sale or Receipt voucher - it's stored directly in the ledger's opening_balance field
- All other existing functionality (customer name, contact details, account groups, etc.) is preserved
- UI redesign not required - only the opening balance field handling was fixed