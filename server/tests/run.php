<?php

declare(strict_types=1);

use Shop\Mirza;
use Shop\MirzaRejected;
use Shop\MirzaUnreachable;
use Shop\Shop;
use Shop\ShopError;
use Shop\Store;
use Shop\Zarinpal;

require __DIR__ . '/../src/load.php';

ini_set('error_log', '/dev/null');

final class FakeMirza extends Mirza
{
    public array $invoices = [];
    public array $messages = [];
    public int $extensions = 0;
    public ?RuntimeException $addError = null;
    public ?RuntimeException $extendError = null;
    /** The bot created the service but its answer got lost. */
    public bool $loseAnswer = false;
    /** Runs while a service is being created, to stand in for a second visitor. */
    public ?Closure $during = null;

    public function __construct()
    {
    }

    public function products(): array
    {
        $base = ['Volume_constraint' => '30', 'Service_time' => '30', 'Location' => '/all', 'category' => null, 'note' => null, 'hide_panel' => '{}', 'one_buy_status' => '0', 'status_product' => 'active', 'agent' => 'f', 'price_product' => '99000'];
        return [
            ['code_product' => 'month', 'name_product' => 'Month'] + $base,
            ['code_product' => 'agent', 'name_product' => 'Agent', 'agent' => 'n'] + $base,
            ['code_product' => 'free', 'name_product' => 'Free', 'price_product' => '0'] + $base,
            ['code_product' => 'off', 'name_product' => 'Off', 'status_product' => 'disable'] + $base,
            ['code_product' => 'once', 'name_product' => 'Once', 'one_buy_status' => '1'] + $base,
            ['code_product' => 'hours', 'name_product' => 'Hours', 'time_unit' => 'hour'] + $base,
            ['code_product' => 'hidden', 'name_product' => 'Hidden', 'hide_panel' => '["Germany"]'] + $base,
        ];
    }

    public function panels(): array
    {
        return [
            ['code_panel' => 'de', 'name_panel' => 'Germany', 'status' => 'active', 'type' => 'marzban', 'agent' => 'all', 'url_panel' => 'secret'],
            ['code_panel' => 'xx', 'name_panel' => 'Closed', 'status' => 'disabled', 'type' => 'marzban', 'agent' => 'all'],
        ];
    }

    public function userById(string $chatId): ?array
    {
        return $chatId === '1111' ? ['user_id' => 1111, 'username' => 'dana', 'User_Status' => 'Active'] : null;
    }

    public function sendMessage(string $chatId, string $text): void
    {
        $this->messages[] = $text;
    }

    public function addInvoice(string $chatId, string $username, string $productCode, string $panelCode): void
    {
        if ($this->during) {
            ($this->during)();
        }
        if ($this->addError) {
            throw $this->addError;
        }
        if ($this->invoiceByServiceUsername($username)) {
            throw new MirzaRejected('exists');
        }
        $this->invoices[] = ['id' => 'inv' . count($this->invoices), 'id_user' => $chatId, 'username' => $username, 'Status' => 'active'];
        if ($this->loseAnswer) {
            throw new MirzaUnreachable('timeout');
        }
    }

    public function extendInvoice(string $id, int $volumeGb, int $days): void
    {
        $this->extensions++;
        if ($this->extendError) {
            throw $this->extendError;
        }
    }

    public function invoiceByServiceUsername(string $username): ?array
    {
        return array_column($this->invoices, null, 'username')[$username] ?? null;
    }

    public function invoicesOf(string $chatId): array
    {
        return array_filter($this->invoices, fn (array $row) => $row['id_user'] === $chatId);
    }

    public function invoice(string $id): array
    {
        $row = array_column($this->invoices, null, 'id')[$id] ?? throw new MirzaRejected('not found');
        return $row + ['id_invoice' => $id, 'Service_location' => 'Germany', 'name_product' => 'Month'];
    }
}

final class FakeZarinpal extends Zarinpal
{
    public bool $paid = false;
    public int $requested = 0;

    public function __construct()
    {
    }

    public function request(int $amountToman, string $description, string $callbackUrl): array
    {
        $this->requested = $amountToman;
        return ['authority' => bin2hex(random_bytes(8)), 'payUrl' => 'https://bank'];
    }

    public function verify(string $authority, int $amountToman): ?string
    {
        return $this->paid ? '42' : null;
    }
}

final class World
{
    public FakeMirza $mirza;
    public FakeZarinpal $bank;
    private Shop $shop;

    public function __construct(?string $guest = '9999', public string $file = ':memory:')
    {
        $this->mirza = new FakeMirza();
        $this->bank = new FakeZarinpal();
        $this->shop = new Shop($this->mirza, $this->bank, new Store($file), 'https://site', $guest, null);
    }

    public function call(string $action, array $input = []): array
    {
        return $this->shop->handle(['action' => $action] + $input, '1.2.3.4');
    }

    public function buy(array $input = []): string
    {
        return $this->call('buy', $input + ['productCode' => 'month', 'locationCode' => 'de', 'contact' => 'a@example.com'])['orderToken'];
    }

    public function status(string $orderToken): string
    {
        return $this->call('order', ['orderToken' => $orderToken])['status'];
    }

    public function renewPaidOrder(): string
    {
        $this->bank->paid = true;
        $first = $this->buy();
        $this->status($first);
        return $this->call('renew', ['orderToken' => $first, 'productCode' => 'month'])['orderToken'];
    }

    /** @return array{challenge: string, code: string} */
    public function askCode(): array
    {
        $challenge = $this->call('login_request', ['telegram' => '1111'])['challenge'];
        preg_match('/\d{6}/', end($this->mirza->messages), $match);
        return ['challenge' => $challenge, 'code' => $match[0]];
    }
}

function same(mixed $expected, mixed $actual): void
{
    if ($expected !== $actual) {
        throw new Exception('expected ' . json_encode($expected) . ', got ' . json_encode($actual));
    }
}

function fails(string $code, callable $run): void
{
    try {
        $run();
    } catch (ShopError $error) {
        same($code, $error->getMessage());
        return;
    }
    throw new Exception("expected $code");
}

$tests = [
    'lists only what a normal customer may buy, without private fields' => function () {
        $catalog = (new World())->call('catalog');
        same(['month'], array_column($catalog['products'], 'code'));
        same([['code' => 'de', 'name' => 'Germany', 'renewable' => true]], $catalog['locations']);
    },
    'creates nothing until the bank confirms the payment' => function () {
        $world = new World();
        $order = $world->buy(['price' => 1]);
        same(99000, $world->bank->requested);
        same('pending', $world->status($order));
        same([], $world->mirza->invoices);
    },
    'creates one service when the order page is opened twice at once' => function () {
        $world = new World();
        $world->bank->paid = true;
        $order = $world->buy();
        $world->mirza->during = function () use ($world, $order) {
            $world->mirza->during = null;
            same('fulfilling', $world->status($order));
        };
        same('done', $world->status($order));
        same(1, count($world->mirza->invoices));
    },
    'finds the service again when the answer to its creation was lost' => function () {
        $world = new World();
        $world->bank->paid = true;
        $world->mirza->loseAnswer = true;
        $order = $world->buy();
        same('paid', $world->status($order));
        same('done', $world->status($order));
        same(1, count($world->mirza->invoices));
    },
    'hands an order over to a person after repeated failures' => function () {
        $world = new World();
        $world->bank->paid = true;
        $world->mirza->addError = new MirzaRejected('panel down');
        $order = $world->buy();
        for ($i = 0; $i < 4; $i++) {
            same('paid', $world->status($order));
        }
        same('needs_review', $world->status($order));
    },
    'renews once' => function () {
        $world = new World();
        $renewal = $world->renewPaidOrder();
        same('done', $world->status($renewal));
        same('done', $world->status($renewal));
        same(1, $world->mirza->extensions);
    },
    'never extends twice after an unclear renewal' => function () {
        $world = new World();
        $renewal = $world->renewPaidOrder();
        $world->mirza->extendError = new MirzaUnreachable('timeout');
        same('needs_review', $world->status($renewal));
        same('needs_review', $world->status($renewal));
        same(1, $world->mirza->extensions);
    },
    'hands an interrupted renewal over to a person' => function () {
        $file = tempnam(sys_get_temp_dir(), 'shop');
        $world = new World(file: $file);
        $renewal = $world->renewPaidOrder();
        (new PDO("sqlite:$file"))->exec("UPDATE orders SET status = 'fulfilling', updated_at = 0 WHERE kind = 'renewal'");
        same('needs_review', $world->status($renewal));
        same(0, $world->mirza->extensions);
        array_map('unlink', glob("$file*"));
    },
    'asks for Telegram when guest sales are off, and for a contact when they are on' => function () {
        fails('telegram_required', fn () => (new World(guest: null))->buy());
        fails('contact_required', fn () => (new World())->buy(['contact' => 'abc']));
        fails('not_available', fn () => (new World())->buy(['productCode' => 'agent']));
    },
    'logs in with the code from the bot, once' => function () {
        $world = new World();
        $login = $world->askCode();
        $session = $world->call('login_verify', $login)['session'];
        same(['services' => []], $world->call('my_services', ['session' => $session]));
        fails('login_failed', fn () => $world->call('login_verify', $login));
        fails('login_required', fn () => $world->call('my_services', ['session' => 'x']));
    },
    'stops accepting a code after five wrong guesses' => function () {
        $world = new World();
        $login = $world->askCode();
        $wrong = ['code' => $login['code'] === '000000' ? '000001' : '000000'] + $login;
        for ($i = 0; $i < 5; $i++) {
            fails('login_failed', fn () => $world->call('login_verify', $wrong));
        }
        fails('login_failed', fn () => $world->call('login_verify', $login));
    },
    'answers the same for accounts the bot does not know' => function () {
        $world = new World();
        same(32, strlen($world->call('login_request', ['telegram' => '2222'])['challenge']));
        fails('rate_limited', fn () => $world->call('login_request', ['telegram' => '2222']));
        same([], $world->mirza->messages);
    },
    "does not show or renew someone else's service" => function () {
        $world = new World();
        $world->bank->paid = true;
        $world->status($world->buy());
        $session = $world->call('login_verify', $world->askCode())['session'];
        fails('not_found', fn () => $world->call('service', ['session' => $session, 'invoiceId' => 'inv0']));
        fails('not_found', fn () => $world->call('renew', ['session' => $session, 'invoiceId' => 'inv0', 'productCode' => 'month']));
    },
];

$failed = 0;
foreach ($tests as $name => $test) {
    try {
        $test();
        echo "ok    $name\n";
    } catch (Throwable $error) {
        $failed++;
        echo "FAIL  $name: {$error->getMessage()} ({$error->getFile()}:{$error->getLine()})\n";
    }
}
printf("%d of %d tests passed\n", count($tests) - $failed, count($tests));
exit($failed ? 1 : 0);
