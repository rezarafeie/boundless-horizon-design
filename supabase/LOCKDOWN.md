# Closing the open database

Since `20251118071138`, anyone could read and change every table, including panel
passwords, orders and the admin list, and most edge functions accepted anyone.
`20261222110000_lock_down_database.sql` and `functions/_shared/admin-only.ts` close both.

## Order of work

Before resuming the Supabase project, while nothing can be reached:

1. Create a new API token in the Mirza bot's settings.
2. Change the Marzban and Marzneshin admin passwords.

After resuming, without a break, because the old open functions are live until step 4:

3. Run `20261222110000_lock_down_database.sql` in the SQL editor.
4. Deploy every edge function in this repository.
5. In Authentication, set a new password for your own user, then make it an admin:

   ```sql
   INSERT INTO public.site_admins (user_id)
   SELECT id FROM auth.users WHERE email = '<your email>';
   ```

6. Update the panel passwords in the function secrets and the `panel_servers` table,
   and set `MIRZA_API_URL` and `MIRZA_API_TOKEN`.
7. Review `admin_users` and `panel_servers` for rows you don't recognise.

Admins are listed only in `site_admins`. To add one, repeat step 5 for their account;
they also need an active row in `admin_users`.

## What stops working for visitors

- The free trial button, which created VPN accounts without any check.
- The old order, delivery and payment pages, and "My VPN" in `/app`.
- Approve and reject links in old notification emails. Use the admin panel.
