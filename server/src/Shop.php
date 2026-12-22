<?php

declare(strict_types=1);

namespace Shop;

/** An error the website knows how to explain. The message is its code. */
final class ShopError extends \RuntimeException
{
    public function __construct(string $message, public readonly int $httpStatus = 400)
    {
        parent::__construct($message);
    }
}

final class Shop
{
    private const MINUTE = 60;
    private const MAX_ORDERS_PER_10_MINUTES = 30;
    private const MAX_CODES_PER_HOUR = 5;
    private const MAX_CODE_ATTEMPTS = 5;
    private const CODE_LIFETIME = 10 * self::MINUTE;
    private const SESSION_LIFETIME = 30 * 24 * 60 * self::MINUTE;
    /** After this long, a request that was creating a service is taken for dead. */
    private const FULFILMENT_TIMEOUT = 5 * self::MINUTE;
    private const MAX_FULFILMENT_ATTEMPTS = 5;
    private const RENEWABLE = ['active', 'end_of_time', 'end_of_volume', 'sendedwarn', 'send_on_hold'];

    /**
     * @param ?string $guestChatId Bot account that holds services bought without Telegram
     * @param ?string $adminChatId Who is told about sales and problems
     */
    public function __construct(
        private Mirza $mirza,
        private Zarinpal $zarinpal,
        private Store $store,
        private string $siteUrl,
        private ?string $guestChatId,
        private ?string $adminChatId,
    ) {
    }

    public function handle(array $input, string $ip): array
    {
        return match ($input['action'] ?? null) {
            'catalog' => $this->catalog() + ['guestAllowed' => $this->guestChatId !== null],
            'login_request' => $this->requestLogin(self::text($input, 'telegram', 64)),
            'login_verify' => $this->verifyLogin(self::text($input, 'challenge'), self::text($input, 'code', 10)),
            'my_services' => $this->myServices($this->chatIdOf($input)),
            'service' => $this->serviceView($this->ownInvoice($this->chatIdOf($input), self::text($input, 'invoiceId'))),
            'buy' => $this->buy($input, $ip),
            'renew' => $this->renew($input, $ip),
            'order' => $this->orderStatus(self::text($input, 'orderToken')),
            default => throw new ShopError('bad_request'),
        };
    }

    private static function text(array $input, string $key, int $max = 200): string
    {
        $value = $input[$key] ?? null;
        if (!is_string($value) || trim($value) === '' || strlen($value) > $max) {
            throw new ShopError('bad_request');
        }
        return trim($value);
    }

    private static function hash(string $value): string
    {
        return hash('sha256', $value);
    }

    private function catalog(): array
    {
        return $this->store->cached('catalog', self::MINUTE, fn () => Catalog::build($this->mirza->products(), $this->mirza->panels()));
    }

    // ---- Telegram login: the bot sends a code to the customer's chat ----

    private function requestLogin(string $telegram): array
    {
        $name = preg_replace('~^((https?://)?t\.me/|@)~i', '', $telegram);
        if (preg_match('/^\d{4,15}$/D', $name)) {
            $user = $this->mirza->userById($name);
        } elseif (preg_match('/^[a-z]\w{3,31}$/iD', $name)) {
            $user = $this->mirza->userByUsername($name);
        } else {
            throw new ShopError('bad_request');
        }

        // Unknown accounts get the same answers and limits, so that this can't be used
        // to find out who is a customer.
        $known = $user !== null && $user['User_Status'] !== 'block';
        $chatId = $known ? (string) $user['user_id'] : 'unknown:' . strtolower($name);
        if (
            $this->store->countLoginCodes($chatId, time() - self::MINUTE) > 0
            || $this->store->countLoginCodes($chatId, time() - 60 * self::MINUTE) >= self::MAX_CODES_PER_HOUR
        ) {
            throw new ShopError('rate_limited', 429);
        }

        $challenge = bin2hex(random_bytes(16));
        $code = sprintf('%06d', random_int(0, 999999));
        $this->store->insertLoginCode($challenge, $chatId, self::hash("$challenge:$code"));
        if ($known) {
            $this->mirza->sendMessage(
                $chatId,
                "کد ورود شما به سایت شبکه بدون مرز: $code\nاین کد ۱۰ دقیقه اعتبار دارد. اگر شما آن را نخواسته‌اید، این پیام را نادیده بگیرید و کد را به کسی ندهید.",
            );
        }
        return ['challenge' => $challenge];
    }

    private function verifyLogin(string $challenge, string $code): array
    {
        $attempt = $this->store->takeLoginAttempt($challenge, self::MAX_CODE_ATTEMPTS, time() - self::CODE_LIFETIME);
        if (
            $attempt === null
            || !hash_equals($attempt['code_hash'], self::hash("$challenge:$code"))
            || !$this->store->useLoginCode($challenge)
        ) {
            throw new ShopError('login_failed');
        }
        $session = bin2hex(random_bytes(32));
        $this->store->insertSession(self::hash($session), $attempt['chat_id']);
        return ['session' => $session];
    }

    private function chatIdOf(array $input): string
    {
        return $this->store->sessionChatId(self::hash(self::text($input, 'session')), time() - self::SESSION_LIFETIME)
            ?? throw new ShopError('login_required', 401);
    }

    // ---- Services ----

    private function myServices(string $chatId): array
    {
        $services = [];
        foreach ($this->mirza->invoicesOf($chatId) as $row) {
            if (in_array($row['Status'], self::RENEWABLE, true)) {
                $services[] = [
                    'invoiceId' => $row['id'],
                    'username' => $row['username'],
                    'productName' => $row['name_product'],
                    'location' => $row['Service_location'],
                    'ended' => in_array($row['Status'], ['end_of_time', 'end_of_volume'], true),
                ];
            }
        }
        return ['services' => $services];
    }

    private function ownInvoice(string $chatId, string $invoiceId): array
    {
        try {
            $invoice = $this->mirza->invoice($invoiceId);
        } catch (MirzaRejected) {
            throw new ShopError('not_found', 404);
        }
        if ((string) $invoice['id_user'] !== $chatId) {
            throw new ShopError('not_found', 404);
        }
        return $invoice;
    }

    /** Where to pick renewal products from, or null when the service can't be renewed here. */
    private function renewalLocationCode(array $invoice): ?string
    {
        if (in_array($invoice['Status'], self::RENEWABLE, true)) {
            foreach ($this->catalog()['locations'] as $location) {
                if ($location['name'] === $invoice['Service_location'] && $location['renewable']) {
                    return $location['code'];
                }
            }
        }
        return null;
    }

    private function serviceView(array $invoice): array
    {
        $data = $invoice['user_data'] ?? null;
        // The bot answers "Unsuccessful" here when it can't reach the VPN panel.
        $answered = is_array($data) && ($data['status'] ?? null) !== 'Unsuccessful';
        return [
            'username' => $invoice['username'],
            'productName' => $invoice['name_product'],
            'location' => $invoice['Service_location'],
            'renewalLocationCode' => $this->renewalLocationCode($invoice),
            'live' => $answered ? [
                'status' => $data['status'] ?? null,
                'limitBytes' => $data['data_limit'] ?? null,
                'usedBytes' => $data['used_traffic'] ?? null,
                'expiresAt' => empty($data['expire']) ? null : gmdate('c', (int) $data['expire']),
                'subscriptionUrl' => ($data['subscription_url'] ?? '') ?: null,
                'links' => array_values(array_filter((array) ($data['links'] ?? []))),
            ] : null,
        ];
    }

    // ---- Orders ----

    private function buy(array $input, string $ip): array
    {
        $linked = !empty($input['session']);
        $chatId = $linked ? $this->chatIdOf($input) : $this->guestChatId;
        if ($chatId === null) {
            throw new ShopError('telegram_required');
        }
        $contact = null;
        if (!$linked) {
            $contact = is_string($input['contact'] ?? null) ? trim($input['contact']) : '';
            if (strlen($contact) > 100 || !preg_match('/^(\+?\d{10,15}|[^\s@]+@[^\s@]+\.[^\s@]+)$/D', $contact)) {
                throw new ShopError('contact_required');
            }
        }

        [$product, $location] = $this->choose($input, self::text($input, 'locationCode'));
        $id = bin2hex(random_bytes(16));
        return $this->startPayment([
            'id' => $id,
            'kind' => 'new',
            'chat_id' => $chatId,
            'linked_telegram' => (int) $linked,
            'contact' => $contact,
            // Derived from the order, so that a retry finds the service instead of making a second one.
            'service_username' => 'bn' . substr($id, 0, 14),
            'invoice_id' => null,
        ], $product, $location, $ip);
    }

    private function renew(array $input, string $ip): array
    {
        if (!empty($input['orderToken'])) {
            // Whoever holds the private order link may renew the service it created.
            $previous = $this->findOrder(self::text($input, 'orderToken'));
            if ($previous['status'] !== 'done') {
                throw new ShopError('not_renewable');
            }
            ['chat_id' => $chatId, 'invoice_id' => $invoiceId, 'linked_telegram' => $linked, 'contact' => $contact] = $previous;
        } else {
            $chatId = $this->chatIdOf($input);
            $invoiceId = self::text($input, 'invoiceId');
            $linked = 1;
            $contact = null;
        }
        $invoice = $this->ownInvoice($chatId, $invoiceId);
        $locationCode = $this->renewalLocationCode($invoice) ?? throw new ShopError('not_renewable');
        [$product, $location] = $this->choose($input, $locationCode);
        return $this->startPayment([
            'id' => bin2hex(random_bytes(16)),
            'kind' => 'renewal',
            'chat_id' => $chatId,
            'linked_telegram' => $linked,
            'contact' => $contact,
            'service_username' => $invoice['username'],
            'invoice_id' => $invoice['id_invoice'],
        ], $product, $location, $ip);
    }

    /** @return array{array, array} The product and the location, as in the catalog */
    private function choose(array $input, string $locationCode): array
    {
        $code = self::text($input, 'productCode');
        $catalog = $this->catalog();
        $names = array_column($catalog['locations'], null, 'code');
        foreach ($catalog['products'] as $product) {
            if ($product['code'] === $code && in_array($locationCode, $product['locations'], true)) {
                return [$product, $names[$locationCode]];
            }
        }
        throw new ShopError('not_available');
    }

    private function startPayment(array $order, array $product, array $location, string $ip): array
    {
        $ipHash = self::hash("shop:$ip");
        if ($this->store->countOrdersFrom($ipHash, time() - 10 * self::MINUTE) >= self::MAX_ORDERS_PER_10_MINUTES) {
            throw new ShopError('rate_limited', 429);
        }
        $orderToken = bin2hex(random_bytes(32));
        $payment = $this->zarinpal->request(
            $product['priceToman'],
            $order['kind'] === 'new' ? "خرید {$product['name']}" : "تمدید {$order['service_username']}",
            $this->orderUrl($orderToken),
        );
        $this->store->insertOrder($order + [
            'token_hash' => self::hash($orderToken),
            'status' => 'pending',
            'product_code' => $product['code'],
            'product_name' => $product['name'],
            'volume_gb' => $product['volumeGb'],
            'days' => $product['days'],
            'price_toman' => $product['priceToman'],
            'panel_code' => $location['code'],
            'panel_name' => $location['name'],
            'authority' => $payment['authority'],
            'ip_hash' => $ipHash,
        ]);
        return ['payUrl' => $payment['payUrl'], 'orderToken' => $orderToken];
    }

    private function orderUrl(string $orderToken): string
    {
        return "{$this->siteUrl}/shop/order/$orderToken";
    }

    private function findOrder(string $orderToken): array
    {
        return $this->store->orderByToken(self::hash($orderToken)) ?? throw new ShopError('not_found', 404);
    }

    /** Moves the order as far as it can go, then reports where it stands. */
    private function orderStatus(string $orderToken): array
    {
        $order = $this->findOrder($orderToken);
        if ($order['status'] === 'pending') {
            $order = $this->confirmPayment($order);
        }
        if ($order['status'] === 'fulfilling') {
            $order = $this->recover($order);
        }
        if ($order['status'] === 'paid') {
            $order = $this->fulfil($order, $orderToken);
        }

        $service = null;
        if ($order['status'] === 'done') {
            try {
                $service = $this->serviceView($this->mirza->invoice($order['invoice_id']));
            } catch (MirzaRejected | MirzaUnreachable $error) {
                error_log("shop order {$order['id']}: {$error->getMessage()}");
            }
        }
        return [
            'status' => $order['status'],
            'kind' => $order['kind'],
            'productName' => $order['product_name'],
            'volumeGb' => $order['volume_gb'],
            'days' => $order['days'],
            'priceToman' => $order['price_toman'],
            'location' => $order['panel_name'],
            'reference' => $order['ref_id'],
            'orderNumber' => substr($order['id'], 0, 8),
            'service' => $service,
        ];
    }

    private function confirmPayment(array $order): array
    {
        $reference = $this->zarinpal->verify($order['authority'], $order['price_toman']);
        return $reference === null ? $order : $this->change($order, ['status' => 'paid', 'ref_id' => $reference]);
    }

    private function recover(array $order): array
    {
        if (time() - $order['updated_at'] < self::FULFILMENT_TIMEOUT) {
            return $order;
        }
        if ($order['kind'] === 'new') {
            return $this->change($order, ['status' => 'paid']);
        }
        // Extending twice would give away a second period, so a person has to look.
        $changed = $this->store->changeOrder($order, ['status' => 'needs_review', 'last_error' => 'renewal was interrupted']);
        if ($changed === null) {
            return $this->reload($order);
        }
        $this->tellAdmin($changed);
        return $changed;
    }

    private function fulfil(array $order, string $orderToken): array
    {
        $claimed = $this->store->changeOrder($order, ['status' => 'fulfilling', 'attempts' => $order['attempts'] + 1]);
        if ($claimed === null) {
            // Another request is already on it.
            return $this->reload($order);
        }

        try {
            $invoiceId = $claimed['kind'] === 'new' ? $this->createService($claimed) : $this->extendService($claimed);
        } catch (MirzaRejected | MirzaUnreachable $error) {
            error_log("shop order {$claimed['id']}: {$error->getMessage()}");
            $retry = $claimed['kind'] === 'new' && $claimed['attempts'] < self::MAX_FULFILMENT_ATTEMPTS;
            $failed = $this->change($claimed, [
                'status' => $retry ? 'paid' : 'needs_review',
                'last_error' => $error->getMessage(),
            ]);
            if ($claimed['attempts'] === 1 || !$retry) {
                $this->tellAdmin($failed);
            }
            return $failed;
        }

        $done = $this->change($claimed, ['status' => 'done', 'invoice_id' => $invoiceId, 'last_error' => null]);
        $this->tellAdmin($done);
        if ($done['linked_telegram']) {
            $what = $done['kind'] === 'new' ? 'خرید' : 'تمدید';
            $this->tell(
                $done['chat_id'],
                "✅ $what شما از سایت انجام شد.\nسرویس: {$done['service_username']}\nجزئیات و لینک اتصال:\n{$this->orderUrl($orderToken)}",
            );
        }
        return $done;
    }

    private function createService(array $order): string
    {
        $rejected = null;
        try {
            $this->mirza->addInvoice($order['chat_id'], $order['service_username'], $order['product_code'], $order['panel_code']);
        } catch (MirzaRejected $error) {
            // Refused also when an earlier try did create it; the lookup below tells.
            $rejected = $error;
        }
        $invoice = $this->mirza->invoiceByServiceUsername($order['service_username']);
        return $invoice['id'] ?? throw $rejected ?? new MirzaRejected('service not found after creation');
    }

    private function extendService(array $order): string
    {
        $this->mirza->extendInvoice($order['invoice_id'], $order['volume_gb'], $order['days']);
        return $order['invoice_id'];
    }

    /** Applies a change; if someone else was faster, returns what they made of the order. */
    private function change(array $order, array $patch): array
    {
        return $this->store->changeOrder($order, $patch) ?? $this->reload($order);
    }

    private function reload(array $order): array
    {
        return $this->store->orderByToken($order['token_hash']);
    }

    private function tellAdmin(array $order): void
    {
        if ($this->adminChatId === null) {
            return;
        }
        $done = $order['status'] === 'done';
        $lines = [
            match (true) {
                !$done => '⚠️ پول این سفارش سایت پرداخت شده ولی سرویس تحویل نشده است',
                $order['kind'] === 'new' => '🛒 فروش از سایت',
                default => '🔄 تمدید از سایت',
            },
            'سفارش: ' . substr($order['id'], 0, 8),
            "سرویس: {$order['service_username']}",
            "محصول: {$order['product_name']} ({$order['panel_name']})",
            "مبلغ: {$order['price_toman']} تومان",
            "کد پیگیری: {$order['ref_id']}",
        ];
        if ($order['contact'] !== null) {
            $lines[] = "تماس: {$order['contact']}";
        }
        if ($order['linked_telegram']) {
            $lines[] = "آیدی تلگرام: {$order['chat_id']}";
        }
        if (!$done) {
            $lines[] = "خطا: {$order['last_error']}";
        }
        $this->tell($this->adminChatId, implode("\n", $lines));
    }

    /** Messages are a courtesy: a failed one must not fail the order. */
    private function tell(string $chatId, string $message): void
    {
        try {
            $this->mirza->sendMessage($chatId, $message);
        } catch (MirzaRejected | MirzaUnreachable $error) {
            error_log("shop message not sent: {$error->getMessage()}");
        }
    }
}
