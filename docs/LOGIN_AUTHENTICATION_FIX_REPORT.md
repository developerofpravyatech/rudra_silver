# Login Authentication Fix Report

**Date:** 2026-12-22  
**Endpoint:** `POST /api/v1/auth/login` & `GET /api/v1/auth/me` (via `http://localhost:5173/api/v1/auth/*`)

## 1. Root Cause of 401 Unauthorized & 500 on `/auth/me`
1. **Column mismatch between `users` table and `User` model:** The `rudra_silver.users` table stores `full_name`, `phone`, `password_hash`, and `role_id`, whereas [User.php](file:///d:/xampp/htdocs/rudra-silver/backend/models/User.php) expected `name`, `mobile`, `hashed_password`, and `role`. As a result, `AuthController::login()` read `$user['hashed_password']` as `null`, causing `password_verify()` to return `false` (`401 Unauthorized`).
2. **Mobile login column mismatch:** `User::findByMobile()` queried `WHERE mobile = :mobile` instead of `phone`.
3. **Session/refresh (`/api/v1/auth/me`):** [AuthMiddleware.php](file:///d:/xampp/htdocs/rudra-silver/backend/middleware/AuthMiddleware.php) queried `SELECT id, name, mobile, role, is_active, created_at FROM users`, which threw `Unknown column 'name'` (`500`) on protected routes and page refresh.

## 2. Files Modified
- **[User.php](file:///d:/xampp/htdocs/rudra-silver/backend/models/User.php):** Added `normalizeRow()` to map `full_name` → `name`, `phone` → `mobile`, `password_hash` → `hashed_password`, and `role_id` → `role` (`1` → `OWNER`, otherwise `STAFF`); updated `findById()`, `findByMobile()` (queries `phone`), and `create()`.
- **[AuthController.php](file:///d:/xampp/htdocs/rudra-silver/backend/controllers/AuthController.php):** Unset both `hashed_password` and `password_hash` before returning the user payload.
- **[AuthMiddleware.php](file:///d:/xampp/htdocs/rudra-silver/backend/middleware/AuthMiddleware.php):** Delegated user lookup in `authenticate()` to `\Models\User::findById($userId)`.

## 3. Verification & Test Results (via Vite Proxy `http://localhost:5173`)
| Test Case | Request | Expected | Actual Result |
|---|---|---|---|
| Valid admin email + password | `POST /api/v1/auth/login` | `200 OK` + `access_token` | `200 OK` (`Rudra Administrator`, `OWNER`) |
| Valid admin mobile + password | `POST /api/v1/auth/login` | `200 OK` + `access_token` | `200 OK` |
| Protected `/auth/me` with Bearer token | `GET /api/v1/auth/me` | `200 OK` + user profile | `200 OK` |
| Wrong password | `POST /api/v1/auth/login` | `401 Unauthorized` | `401 Unauthorized` |
| Invalid email | `POST /api/v1/auth/login` | `401 Unauthorized` | `401 Unauthorized` |
| Missing password | `POST /api/v1/auth/login` | `400 Bad Request` | `400 Bad Request` |
| Empty fields | `POST /api/v1/auth/login` | `400 Bad Request` | `400 Bad Request` |
