<?php
namespace Models;

use Config\Database;
use PDO;

class User {
    private static function normalizeRow(?array $row, bool $includePassword = false): ?array {
        if (!$row) {
            return null;
        }
        $row['id'] = (int)$row['id'];
        $row['is_active'] = (bool)$row['is_active'];
        if (!isset($row['name']) && isset($row['full_name'])) {
            $row['name'] = $row['full_name'];
        }
        if (!isset($row['mobile']) && isset($row['phone'])) {
            $row['mobile'] = $row['phone'];
        }
        if (!isset($row['role'])) {
            $row['role'] = ((int)($row['role_id'] ?? 0) === 1) ? 'OWNER' : 'STAFF';
        }
        if ($includePassword && !isset($row['hashed_password']) && isset($row['password_hash'])) {
            $row['hashed_password'] = $row['password_hash'];
        }
        if (!$includePassword) {
            unset($row['password_hash'], $row['hashed_password']);
        }
        return $row;
    }

    public static function findById(int $id): ?array {
        $db = Database::getConnection();
        $stmt = $db->prepare('SELECT * FROM users WHERE id = :id LIMIT 1');
        $stmt->execute(['id' => $id]);
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        return self::normalizeRow($row ?: null, false);
    }

    public static function findByEmail(string $email): ?array {
        $db = Database::getConnection();
        $stmt = $db->prepare('SELECT * FROM users WHERE LOWER(email) = LOWER(:email) LIMIT 1');
        $stmt->execute(['email' => trim($email)]);
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        return self::normalizeRow($row ?: null, true);
    }
    public static function findByMobile(string $mobile): ?array {
        $db = Database::getConnection();
        $stmt = $db->prepare('SELECT * FROM users WHERE phone = :mobile LIMIT 1');
        $stmt->execute(['mobile' => $mobile]);
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        return self::normalizeRow($row ?: null, true);
    }

    public static function countAll(): int {
        $db = Database::getConnection();
        $stmt = $db->query('SELECT COUNT(*) FROM users');
        return (int)$stmt->fetchColumn();
    }

    public static function create(string $name, ?string $mobile, string $hashedPassword, string $role = 'STAFF', ?string $email = null): array {
        $db = Database::getConnection();
        $cols = $db->query('SHOW COLUMNS FROM users')->fetchAll(PDO::FETCH_COLUMN);
        if (in_array('phone', $cols, true) && in_array('role_id', $cols, true) && in_array('password_hash', $cols, true)) {
            $baseUser = preg_replace('/[^a-z0-9._-]/i', '', strtolower($email ? explode('@', $email)[0] : $name));
            $username = ($baseUser ?: 'user') . '_' . substr(bin2hex(random_bytes(2)), 0, 4);
            $roleId = strtoupper($role) === 'OWNER' || strtoupper($role) === 'ADMIN' ? 1 : 2;
            $stmt = $db->prepare('
                INSERT INTO users (username, full_name, email, phone, password_hash, role_id, company_id, branch_id, is_active, created_at, updated_at)
                VALUES (:username, :full_name, :email, :phone, :password_hash, :role_id, 1, 1, 1, NOW(), NOW())
            ');
            $stmt->execute([
                'username'      => $username,
                'full_name'     => $name,
                'email'         => $email ? strtolower(trim($email)) : null,
                'phone'         => $mobile ?: null,
                'password_hash' => $hashedPassword,
                'role_id'       => $roleId,
            ]);
        } else {
            $stmt = $db->prepare('
                INSERT INTO users (name, mobile, email, hashed_password, role, is_active, created_at)
                VALUES (:name, :mobile, :email, :hashed_password, :role, 1, NOW())
            ');
            $stmt->execute([
                'name'            => $name,
                'mobile'          => $mobile ?: null,
                'email'           => $email ? strtolower(trim($email)) : null,
                'hashed_password' => $hashedPassword,
                'role'            => $role,
            ]);
        }
        $id = (int)$db->lastInsertId();
        return self::findById($id);
    }

    public static function updatePassword(int $userId, string $hashedPassword): bool {
        $db = Database::getConnection();
        $stmt = $db->prepare('UPDATE users SET hashed_password = :hp WHERE id = :id');
        return $stmt->execute([':hp' => $hashedPassword, ':id' => $userId]);
    }

    public static function update(int $id, array $data): ?array {
        $db = Database::getConnection();
        $fields = [];
        $params = ['id' => $id];

        if (isset($data['name'])) {
            $fields[] = 'name = :name';
            $params['name'] = $data['name'];
        }
        if (isset($data['mobile'])) {
            $fields[] = 'mobile = :mobile';
            $params['mobile'] = $data['mobile'];
        }
        if (isset($data['email'])) {
            $fields[] = 'email = :email';
            $params['email'] = $data['email'] ? strtolower(trim($data['email'])) : null;
        }
        if (isset($data['role'])) {
            $fields[] = 'role = :role';
            $params['role'] = $data['role'];
        }
        if (isset($data['is_active'])) {
            $fields[] = 'is_active = :is_active';
            $params['is_active'] = $data['is_active'] ? 1 : 0;
        }
        if (isset($data['hashed_password'])) {
            $fields[] = 'hashed_password = :hashed_password';
            $params['hashed_password'] = $data['hashed_password'];
        }

        if (empty($fields)) {
            return self::findById($id);
        }

        $sql = 'UPDATE users SET ' . implode(', ', $fields) . ' WHERE id = :id';
        $stmt = $db->prepare($sql);
        $stmt->execute($params);

        return self::findById($id);
    }

    public static function delete(int $id): bool {
        $db = Database::getConnection();
        try {
            $stmt = $db->prepare('DELETE FROM users WHERE id = :id');
            $stmt->execute(['id' => $id]);
            return $stmt->rowCount() > 0;
        } catch (\Exception $e) {
            return false;
        }
    }
    public static function paginate(
        ?string $search = null,
        ?string $role = null,
        ?bool $isActive = null,
        int $page = 1,
        int $perPage = 10
    ): array {
        $db = Database::getConnection();
        $where = [];
        $params = [];

        if ($search !== null && trim($search) !== '') {
            $where[] = '(name LIKE :search1 OR mobile LIKE :search2 OR email LIKE :search3)';
            $params['search1'] = '%' . trim($search) . '%';
            $params['search2'] = '%' . trim($search) . '%';
            $params['search3'] = '%' . trim($search) . '%';
        }
        if ($role !== null && $role !== '' && $role !== 'ALL') {
            $where[] = 'role = :role';
            $params['role'] = $role;
        }
        if ($isActive !== null) {
            $where[] = 'is_active = :is_active';
            $params['is_active'] = $isActive ? 1 : 0;
        }

        $whereSql = !empty($where) ? ' WHERE ' . implode(' AND ', $where) : '';

        // Total count
        $countSql = "SELECT COUNT(*) FROM users {$whereSql}";
        $countStmt = $db->prepare($countSql);
        $countStmt->execute($params);
        $total = (int)$countStmt->fetchColumn();

        // Data
        $offset = ($page - 1) * $perPage;
        $dataSql = "SELECT id, name, mobile, email, role, is_active, created_at FROM users {$whereSql} ORDER BY id DESC LIMIT :limit OFFSET :offset";
        $dataStmt = $db->prepare($dataSql);
        foreach ($params as $k => $v) {
            $dataStmt->bindValue($k, $v);
        }
        $dataStmt->bindValue(':limit', $perPage, PDO::PARAM_INT);
        $dataStmt->bindValue(':offset', $offset, PDO::PARAM_INT);
        $dataStmt->execute();

        $rows = $dataStmt->fetchAll(PDO::FETCH_ASSOC);
        foreach ($rows as &$r) {
            $r['id'] = (int)$r['id'];
            $r['is_active'] = (bool)$r['is_active'];
        }

        return [
            'items'    => $rows,
            'total'    => $total,
            'page'     => $page,
            'per_page' => $perPage,
        ];
    }
}
