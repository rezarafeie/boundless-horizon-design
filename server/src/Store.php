<?php

declare(strict_types=1);

namespace Shop;

/** Orders and logins. Everything else lives in the bot. Times are Unix seconds. */
class Store
{
    private const SCHEMA = <<<'SQL'
        CREATE TABLE IF NOT EXISTS orders (
            id TEXT PRIMARY KEY,
            token_hash TEXT NOT NULL UNIQUE,
            kind TEXT NOT NULL CHECK (kind IN ('new', 'renewal')),
            status TEXT NOT NULL CHECK (status IN ('pending', 'paid', 'fulfilling', 'done', 'needs_review')),
            -- Bumped on every change, so that two requests can't both act on one state.
            version INTEGER NOT NULL DEFAULT 0,
            attempts INTEGER NOT NULL DEFAULT 0,
            chat_id TEXT NOT NULL,
            linked_telegram INTEGER NOT NULL,
            contact TEXT,
            product_code TEXT NOT NULL,
            product_name TEXT NOT NULL,
            volume_gb INTEGER NOT NULL,
            days INTEGER NOT NULL,
            price_toman INTEGER NOT NULL,
            panel_code TEXT NOT NULL,
            panel_name TEXT NOT NULL,
            service_username TEXT NOT NULL,
            invoice_id TEXT,
            authority TEXT NOT NULL UNIQUE,
            ref_id TEXT,
            last_error TEXT,
            ip_hash TEXT NOT NULL,
            created_at INTEGER NOT NULL,
            updated_at INTEGER NOT NULL
        );
        CREATE INDEX IF NOT EXISTS orders_ip ON orders (ip_hash, created_at);
        CREATE TABLE IF NOT EXISTS login_codes (
            id TEXT PRIMARY KEY,
            chat_id TEXT NOT NULL,
            code_hash TEXT NOT NULL,
            attempts INTEGER NOT NULL DEFAULT 0,
            used INTEGER NOT NULL DEFAULT 0,
            created_at INTEGER NOT NULL
        );
        CREATE INDEX IF NOT EXISTS login_codes_chat ON login_codes (chat_id, created_at);
        CREATE TABLE IF NOT EXISTS sessions (
            token_hash TEXT PRIMARY KEY,
            chat_id TEXT NOT NULL,
            created_at INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS cache (
            name TEXT PRIMARY KEY,
            value TEXT NOT NULL,
            created_at INTEGER NOT NULL
        );
        SQL;

    private \PDO $db;

    public function __construct(string $file)
    {
        $this->db = new \PDO("sqlite:$file", options: [
            \PDO::ATTR_ERRMODE => \PDO::ERRMODE_EXCEPTION,
            \PDO::ATTR_DEFAULT_FETCH_MODE => \PDO::FETCH_ASSOC,
            \PDO::ATTR_TIMEOUT => 10,
        ]);
        $this->db->exec('PRAGMA journal_mode = WAL');
        $this->db->exec(self::SCHEMA);
    }

    private function run(string $sql, array $values): \PDOStatement
    {
        $statement = $this->db->prepare($sql);
        $statement->execute($values);
        return $statement;
    }

    private function insert(string $table, array $row): void
    {
        $columns = implode(', ', array_keys($row));
        $marks = implode(', ', array_fill(0, count($row), '?'));
        $this->run("INSERT INTO $table ($columns) VALUES ($marks)", array_values($row));
    }

    public function insertOrder(array $order): void
    {
        $this->insert('orders', $order + ['created_at' => time(), 'updated_at' => time()]);
    }

    public function orderByToken(string $tokenHash): ?array
    {
        return $this->run('SELECT * FROM orders WHERE token_hash = ?', [$tokenHash])->fetch() ?: null;
    }

    /** Applies the change only if nobody changed the order since it was read. */
    public function changeOrder(array $order, array $patch): ?array
    {
        $patch += ['version' => $order['version'] + 1, 'updated_at' => time()];
        $set = implode(', ', array_map(fn (string $column) => "$column = ?", array_keys($patch)));
        $changed = $this->run(
            "UPDATE orders SET $set WHERE id = ? AND version = ?",
            [...array_values($patch), $order['id'], $order['version']],
        )->rowCount();
        return $changed === 1 ? $patch + $order : null;
    }

    public function countOrdersFrom(string $ipHash, int $since): int
    {
        return (int) $this->run('SELECT COUNT(*) FROM orders WHERE ip_hash = ? AND created_at >= ?', [$ipHash, $since])->fetchColumn();
    }

    public function insertLoginCode(string $id, string $chatId, string $codeHash): void
    {
        $this->insert('login_codes', ['id' => $id, 'chat_id' => $chatId, 'code_hash' => $codeHash, 'created_at' => time()]);
    }

    public function countLoginCodes(string $chatId, int $since): int
    {
        return (int) $this->run('SELECT COUNT(*) FROM login_codes WHERE chat_id = ? AND created_at >= ?', [$chatId, $since])->fetchColumn();
    }

    /** Uses up one try of the code and returns it, or null when none is left. */
    public function takeLoginAttempt(string $id, int $maxAttempts, int $since): ?array
    {
        $taken = $this->run(
            'UPDATE login_codes SET attempts = attempts + 1 WHERE id = ? AND used = 0 AND attempts < ? AND created_at >= ?',
            [$id, $maxAttempts, $since],
        )->rowCount();
        return $taken === 1 ? $this->run('SELECT * FROM login_codes WHERE id = ?', [$id])->fetch() : null;
    }

    /** Returns false when the code was already used. */
    public function useLoginCode(string $id): bool
    {
        return $this->run('UPDATE login_codes SET used = 1 WHERE id = ? AND used = 0', [$id])->rowCount() === 1;
    }

    public function insertSession(string $tokenHash, string $chatId): void
    {
        $this->insert('sessions', ['token_hash' => $tokenHash, 'chat_id' => $chatId, 'created_at' => time()]);
    }

    public function sessionChatId(string $tokenHash, int $since): ?string
    {
        $chatId = $this->run('SELECT chat_id FROM sessions WHERE token_hash = ? AND created_at >= ?', [$tokenHash, $since])->fetchColumn();
        return $chatId === false ? null : (string) $chatId;
    }

    public function cached(string $name, int $seconds, callable $load): array
    {
        $value = $this->run('SELECT value FROM cache WHERE name = ? AND created_at > ?', [$name, time() - $seconds])->fetchColumn();
        if ($value !== false) {
            return json_decode($value, true, flags: JSON_THROW_ON_ERROR);
        }
        $fresh = $load();
        $this->run(
            'INSERT OR REPLACE INTO cache (name, value, created_at) VALUES (?, ?, ?)',
            [$name, json_encode($fresh, JSON_THROW_ON_ERROR), time()],
        );
        return $fresh;
    }
}
