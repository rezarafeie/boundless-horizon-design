# /v2, the black and white design

The site has two designs of the same shop: the current one at `/v3` (`src/`) and this one at `/v2`.
This folder holds only the files that look different. Everything else, including all calls to the API, comes from `src/`:
`@/x` means `v2/src/x` when it exists and `src/x` otherwise, so import with `@/` and not with `./` in files both versions use.

`/` is the company's front page. Other addresses without a version open `/v3`, except order links, which open the design the customer used last.

To drop this version: delete this folder, its build step in `package.json`, its rewrite in `vercel.json`, its entry in `vite.config.ts` and `src/lib/last-version.ts`.
