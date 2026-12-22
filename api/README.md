# Shop API

`api/shop.ts` sells and renews services on the website through the Mirza bot's admin
API. It runs as a Vercel function, because the API token gives full control over the bot
and must never reach the browser.

Products, prices, customers and services live in the bot. Only orders and login codes are
kept here, as small files in the project's private Blob store, so that a payment is never
lost or used twice.

## Settings (Vercel project, Environment Variables)

| Name | Value |
| --- | --- |
| `MIRZA_API_URL` | `https://<bot domain>/api` |
| `MIRZA_API_TOKEN` | API token from the bot's settings |
| `ZARINPAL_MERCHANT_ID` | Zarinpal merchant ID |
| `SHOP_SITE_URL` | Site address customers return to after paying. Default: the project's production domain |
| `SHOP_ADMIN_CHAT_ID` | Optional. Telegram ID that is told about sales and undelivered orders. For sales without Telegram the message has the customer's contact and private order link, which is how support finds a lost service |
| `SHOP_GUEST_CHAT_ID` | Optional. Telegram ID of a bot user that holds services bought without Telegram. Without it, customers must log in with Telegram. The bot sends its expiry notices for all of these services to this account |
| `TELEGRAM_BOT_ID` | Optional. Numeric ID of the bot: the digits before the colon in its Telegram token. Turns on the button that connects a service to Telegram |
| `TELEGRAM_MINI_APP_URL` | Optional. Default: `https://t.me/getbnbot/bnets` |
| `ZARINPAL_BASE_URL` | Optional. `https://sandbox.zarinpal.com` for test payments |

The Blob store adds its own settings when it is connected to the project. Changed
settings take effect on the next deployment.

Preview deployments have no bot token. They show the live site's plans and refuse everything
else.

An order takes about 3 Blob writes. The Hobby plan includes 2,000 a month and blocks
the store for 30 days beyond that.

## Connecting a service to Telegram

A service bought without Telegram belongs to `SHOP_GUEST_CHAT_ID`. The order page has a
link to the bot's Mini App, `/telegram` on this site, with the order in it. Telegram signs
who opened it, and the service moves to that account. Without the Mini App, customers can
connect with a login code from the bot.

The Mini App is made once in @BotFather with `/newapp`: address `<site>/telegram`, short
name `bnets`. Its address has to be changed there when the site moves.

The bot's API can't change the owner of a service. So the bot's record is deleted and added
again for the new owner. The VPN account, its link and its usage stay as they are.

Opened without an order (from the bot's menu or `t.me/getbnbot/bnets`), the Mini App logs
the person in and shows their services. When Telegram's data is refused, the function log
has a line `connect refused:` with the reason.

## Tests

```sh
npm test
```
