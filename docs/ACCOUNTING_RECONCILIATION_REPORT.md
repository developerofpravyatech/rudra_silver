# Accounting & Stock Reconciliation Report

**Database:** `rudra_silver`  
**Date:** 2026-12-22

## 1. Live Database Reconciliation (Post-Fix)

| Metric | Source / Query | Verified Result | Status |
|---|---|---|---|
| **Trial Balance (Debit)** | `SUM(current_balance > 0)` across `ledgers` | `₹926,067.68` | **PASS** |
| **Trial Balance (Credit)** | `SUM(ABS(current_balance < 0))` across `ledgers` | `₹926,067.68` | **PASS** |
| **Cash Account Balance** | `ledgers` (`CASH-001`, id=1) | `₹244,005.45 DR` | **PASS** |
| **Bank Account Balance** | `ledgers` (`BANK-001`, id=2) | `₹489,500.00 DR` | **PASS** |
| **Purchase E2E Create (`₹4,500.00`)** | `POST /api/accounting-vouchers` | `DR = CR = ₹930,567.68` | **PASS** |
| **Purchase E2E Update (`₹5,000.00`)** | `PUT /api/accounting-vouchers/{id}` | `DR = CR = ₹931,067.68` | **PASS** |
| **Purchase E2E Cancel/Delete** | `DELETE /api/accounting-vouchers/{id}` | `DR = CR = ₹926,067.68` | **PASS** |
| **Sale E2E Create (`₹3,200.00`)** | `POST /api/accounting-vouchers` | `DR = CR = ₹929,267.68` | **PASS** |
| **Sale E2E Cancel/Delete** | `DELETE /api/accounting-vouchers/{id}` | `DR = CR = ₹926,067.68` | **PASS** |

## 2. API Endpoint Verification

| Endpoint | HTTP Status |
|---|---|
| `GET /api/accounting-vouchers?page=1&limit=5` | `200 OK` |
| `GET /api/accounting-vouchers/42` | `200 OK` |
| `GET /api/accounting-vouchers/next-no?voucher_type=PURCHASE` | `200 OK` |
| `GET /api/accounting-vouchers/next-no?voucher_type=SALE` | `200 OK` |
| `GET /api/accounting-vouchers/series?voucher_type=PURCHASE` | `200 OK` |
| `GET /api/accounting-vouchers/purchase-meta` | `200 OK` |
| `GET /api/accounting-vouchers/branches` | `200 OK` |
| `GET /api/ledger/dropdown` | `200 OK` |
| `GET /api/ledger/dropdown?purpose=purchase` | `200 OK` |
| `GET /api/ledger/balance?id=18` | `200 OK` |
| `GET /api/ledger/book?id=15` | `200 OK` |
| `GET /api/v1/items?limit=5` | `200 OK` |
| `POST /api/v1/auth/login` (`admin@rudrasilver.com`) | `200 OK` |
