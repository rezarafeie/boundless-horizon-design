#!/usr/bin/env bash
# Installs or updates the shop next to the Mirza bot (Ubuntu or Debian with Apache).
# It stays outside the bot's folder, so bot updates don't touch it.
set -euo pipefail

SOURCE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TARGET=/opt/bnets-shop
DATA=/var/lib/bnets-shop
CONFIG=/etc/bnets-shop.php

if [ "$(id -u)" -ne 0 ]; then
    echo "Run this with sudo." >&2
    exit 1
fi
if ! command -v a2enconf >/dev/null; then
    echo "Apache was not found. Run this on the bot's server." >&2
    exit 1
fi

# The PHP version that Apache uses can differ from the one on the command line.
PHP_VERSION="$(ls /etc/apache2/mods-enabled | sed -n 's/^php\([0-9.]*\)\.load$/\1/p' | head -n 1)"
if [ -z "$PHP_VERSION" ]; then
    echo "PHP is not enabled in Apache." >&2
    exit 1
fi
if [ ! -e "/etc/php/$PHP_VERSION/apache2/conf.d/20-pdo_sqlite.ini" ]; then
    apt-get install -y "php$PHP_VERSION-sqlite3"
fi

if [ ! -e "$CONFIG" ]; then
    read -rp "Bot address [b.bnets.co]: " bot
    read -rsp "Mirza API token (not shown): " token; echo
    read -rp "Zarinpal merchant ID: " merchant
    read -rp "Your Telegram ID, for sale notices (optional): " admin
    read -rp "Telegram ID that holds services bought without Telegram (optional): " guest
    umask 077
    BOT="${bot:-b.bnets.co}" TOKEN="$token" MERCHANT="$merchant" ADMIN="$admin" GUEST="$guest" \
        php -r '
            $config = require $argv[1];
            $config["mirza_api_url"] = "https://" . getenv("BOT") . "/api";
            $config["mirza_api_token"] = trim(getenv("TOKEN"));
            $config["zarinpal_merchant_id"] = trim(getenv("MERCHANT"));
            $config["admin_chat_id"] = trim(getenv("ADMIN"));
            $config["guest_chat_id"] = trim(getenv("GUEST"));
            file_put_contents($argv[2], "<?php\n\nreturn " . var_export($config, true) . ";\n");
        ' "$SOURCE/config.example.php" "$CONFIG"
    umask 022
fi
chown root:www-data "$CONFIG"
chmod 640 "$CONFIG"

install -d -o www-data -g www-data -m 750 "$DATA"
install -d "$TARGET/public" "$TARGET/src"
install -m 644 "$SOURCE"/public/*.php "$TARGET/public/"
install -m 644 "$SOURCE"/src/*.php "$TARGET/src/"

cat > /etc/apache2/conf-available/bnets-shop.conf <<EOF
Alias /shop $TARGET/public
<Directory $TARGET/public>
    Options -Indexes
    AllowOverride None
    Require all granted
    DirectoryIndex index.php
</Directory>
EOF
a2enconf -q bnets-shop
apache2ctl configtest
systemctl reload apache2

echo
php "$SOURCE/check.php" "$CONFIG"
