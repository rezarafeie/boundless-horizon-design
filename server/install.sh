#!/usr/bin/env bash
# Installs or updates the shop next to the Mirza bot (Ubuntu or Debian, Apache or nginx).
# It stays outside the bot's folder, so bot updates don't touch it.
set -euo pipefail

SOURCE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TARGET=/opt/bnets-shop
DATA=/var/lib/bnets-shop
CONFIG=/etc/bnets-shop.php

fail() {
    echo "STOPPED: $*" >&2
    exit 1
}

[ "$(id -u)" -eq 0 ] || fail "run this with sudo."

if pgrep -x nginx >/dev/null; then
    WEB=nginx
    PHP_VERSION="$(ls /etc/php 2>/dev/null | sort -V | tail -n 1)"
elif pgrep -x apache2 >/dev/null; then
    WEB=apache
    # The PHP version that Apache uses can differ from the one on the command line.
    PHP_VERSION="$(ls /etc/apache2/mods-enabled | sed -n 's/^php\([0-9.]*\)\.load$/\1/p' | head -n 1)"
else
    fail "neither nginx nor Apache is running here. Is this the bot's server?"
fi
[ -n "$PHP_VERSION" ] || fail "PHP was not found."
dpkg --compare-versions "$PHP_VERSION" ge 8.2 || fail "PHP 8.2 or newer is needed, this server has $PHP_VERSION."

packages=()
[ -e "/etc/php/$PHP_VERSION/cli/conf.d/20-pdo_sqlite.ini" ] || packages+=("php$PHP_VERSION-sqlite3")
[ -e "/etc/php/$PHP_VERSION/cli/conf.d/20-curl.ini" ] || packages+=("php$PHP_VERSION-curl")
[ "$WEB" = apache ] || [ -d "/etc/php/$PHP_VERSION/fpm/pool.d" ] || packages+=("php$PHP_VERSION-fpm")
[ ${#packages[@]} -eq 0 ] || apt-get install -y "${packages[@]}"

PHP="php$PHP_VERSION"
if [ ! -e "$CONFIG" ]; then
    read -rp "Bot address [b.bnets.co]: " bot
    read -rsp "Mirza API token (not shown): " token; echo
    read -rp "Zarinpal merchant ID: " merchant
    read -rp "Your Telegram ID, for sale notices (optional): " admin
    read -rp "Telegram ID that holds services bought without Telegram (optional): " guest
    umask 077
    BOT="${bot:-b.bnets.co}" TOKEN="$token" MERCHANT="$merchant" ADMIN="$admin" GUEST="$guest" \
        "$PHP" -r '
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

# A wrong setting stops here, before the web server is touched.
"$PHP" "$SOURCE/check.php" "$CONFIG" || fail "correct $CONFIG, or delete it to be asked again, and run this again."

install -d -o www-data -g www-data -m 750 "$DATA"
install -d "$TARGET/public" "$TARGET/src"
install -m 644 "$SOURCE"/public/*.php "$TARGET/public/"
install -m 644 "$SOURCE"/src/*.php "$TARGET/src/"

install_apache() {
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
}

install_nginx() {
    local domain sites site changed=()
    domain="$("$PHP" -r 'echo parse_url((require $argv[1])["mirza_api_url"], PHP_URL_HOST);' "$CONFIG")"

    # Its own PHP pool, so the shop and the bot can't slow each other down.
    cat > "/etc/php/$PHP_VERSION/fpm/pool.d/bnets-shop.conf" <<EOF
[bnets-shop]
user = www-data
group = www-data
listen = /run/php/bnets-shop.sock
listen.owner = www-data
listen.group = www-data
pm = ondemand
pm.max_children = 10
EOF
    "php-fpm$PHP_VERSION" -t
    systemctl restart "php$PHP_VERSION-fpm"

    install -d /etc/nginx/snippets
    cat > /etc/nginx/snippets/bnets-shop.conf <<EOF
location ^~ /shop/ {
    include fastcgi_params;
    fastcgi_param SCRIPT_FILENAME $TARGET/public/index.php;
    fastcgi_pass unix:/run/php/bnets-shop.sock;
    fastcgi_read_timeout 300s;
}
EOF
    sites="$(grep -lsE "^\s*server_name\s[^;]*\b${domain//./\\.}\b" /etc/nginx/sites-enabled/* /etc/nginx/conf.d/*.conf /etc/nginx/nginx.conf || true)"
    [ -n "$sites" ] || fail "no nginx site for $domain was found. Add 'include snippets/bnets-shop.conf;' to its server block and reload nginx."
    for site in $sites; do
        site="$(readlink -f "$site")"
        grep -q 'snippets/bnets-shop.conf' "$site" && continue
        cp -p "$site" "$DATA/$(basename "$site").before-shop"
        changed+=("$site")
        sed -i -E "/^\s*server_name\s[^;]*\b${domain//./\\.}\b[^;]*;/a\    include snippets/bnets-shop.conf;" "$site"
    done
    if ! nginx -t; then
        for site in "${changed[@]}"; do
            cp -p "$DATA/$(basename "$site").before-shop" "$site"
        done
        fail "nginx refused the new setting, so its files were put back."
    fi
    systemctl reload nginx
}

"install_$WEB"
echo "Installed. The shop answers at /shop/ on the bot's address."
