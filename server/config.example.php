<?php

// Installed as /etc/bnets-shop.php, outside the web root. install.sh fills it in.
return [
    'mirza_api_url' => 'https://b.bnets.co/api',
    // From the bot's settings menu. It gives full control over the bot.
    'mirza_api_token' => '',
    'zarinpal_merchant_id' => '',
    // https://sandbox.zarinpal.com for test payments
    'zarinpal_base_url' => 'https://payment.zarinpal.com',
    'site_url' => 'https://bnets.co',
    // Telegram ID of an account that has started the bot. It holds the services bought
    // without Telegram. Empty: customers must log in with Telegram.
    'guest_chat_id' => '',
    // Telegram ID that is told about sales, and about paid orders that were not delivered.
    'admin_chat_id' => '',
    'database' => '/var/lib/bnets-shop/shop.sqlite',
    // Behind Cloudflare use HTTP_CF_CONNECTING_IP, or all customers share one order limit.
    'ip_header' => 'REMOTE_ADDR',
];
