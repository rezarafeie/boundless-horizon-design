# Shop server

Sells and renews services on the website through the Mirza bot's admin API. It runs
on the bot's own server at `https://<bot domain>/shop/`, because the API token gives
full control over the bot and must never reach the browser.

Products, prices, customers and services live in the bot. Only orders, login codes and
sessions are kept here, in one SQLite file, so that a payment is never lost or used twice.

## Install or update

On the bot's server (Ubuntu or Debian, Apache or nginx, PHP 8.2 or newer), with a copy
of this repository:

```sh
sudo bash server/install.sh
```

It asks for the API token and the Zarinpal merchant ID the first time, and finishes by
listing the plans it found. Settings are in `/etc/bnets-shop.php`, orders in
`/var/lib/bnets-shop/`.

The website calls `https://b.bnets.co/shop/`. Set `VITE_SHOP_API_URL` at build time to
change that.

## Tests

```sh
php server/tests/run.php
```
