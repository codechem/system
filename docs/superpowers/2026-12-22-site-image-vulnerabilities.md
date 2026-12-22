# Site and Storybook images: fix CRITICAL and HIGH vulnerabilities

## Goal

Fix the fixable CRITICAL and HIGH findings from the Dokploy scans of the site image (`ccsystem-landing-page`) and the Storybook image (`ccsystem-storybook`), both from 2026-12-22 03:00 UTC. Each scan lists the same 15 Alpine packages in the serve stage, 5 critical and 34 high in total. The build stages are not in the images and were not affected.

## Cause

`apps/site/Dockerfile` (site) and the root `Dockerfile` (Storybook) serve static files from `nginxinc/nginx-unprivileged:stable-alpine`. Freshly pulled on 2026-12-22, that tag is still the 2026-10-19 build (nginx 1.30.6, Alpine 3.24.2), with every vulnerable version from the scan. nginx.org has not published a newer stable image: there are no `1.30.7`, `1.30.8` or `1.30.9-alpine` tags. Pinning a newer tag is therefore not possible yet.

## What changed

The same step is added to the serve stage of both `apps/site/Dockerfile` and the root `Dockerfile`, run as root and then back to user 101:

1. `apk del` the four nginx.org modules (geoip, image-filter, njs, xslt). The site is static and loads none of them. They are version-locked to nginx 1.30.6, so they blocked the nginx upgrade.
2. `apk add nginx` installs Alpine's patched `nginx-1.30.9-r0`, which replaces nginx.org's 1.30.6 build. A plain `apk upgrade` leaves nginx at 1.30.6, because the image pins `nginx=1.30.6-r1`.
3. `apk upgrade` updates the other packages from the scan.
4. `rm -f /etc/nginx/nginx.conf.apk-new`. Alpine's package keeps the image's modified `nginx.conf` and drops its own default next to it; that copy is unused.

The image's own `nginx.conf` stays in use, with the pid and temp paths in `/tmp`, logs symlinked to stdout and stderr, and `include conf.d/*.conf`. Each image's `default.conf` and the port are unchanged: the site's own server block, and the base image's default for Storybook.

## Verification

Built with `docker build -f apps/site/Dockerfile .` (build arg `PUBLIC_STORYBOOK_URL` set to a test value) and `docker build .` (Storybook). Both images have the same package versions.

| Package | Scan | Now |
|---|---|---|
| nginx | 1.30.6-r1 | 1.30.9-r0 |
| brotli-libs | 1.2.0-r1 | 1.2.1-r0 |
| libxml2 | 2.13.9-r2 | not installed (removed with the xslt module) |
| libexpat | 2.9.0-r0 | not installed |
| libxslt | 1.1.43-r3 | not installed |
| busybox, busybox-binsh, ssl_client | 1.37.0-r31 | 1.37.0-r35 |
| libcrypto3, libssl3 | 3.5.9-r0 | 3.5.10-r0 |
| curl, libcurl | 8.22.0-r0 | 8.23.0-r0 |
| zlib | 1.3.2-r0 | 1.4-r0 |
| musl, musl-utils | 1.2.6-r2 | 1.2.6-r3 |

- Both containers run as uid 101, `nginx -t` passes, and the workers start.
- Storybook: `/`, `/iframe.html` and `/index.json` return 200 (the index lists the stories), and an unknown path returns 404.
- Site: `/`, `/components/`, `/theming/` and `/getting-started/` return 200, and an unknown path returns 404.
- `/getting-started` returns 301 with a relative `Location: /getting-started/`, so `absolute_redirect off` still applies.
- The Storybook URL from the build arg is in the HTML.
- Not re-scanned with Dokploy's scanner: the table is from `apk list --installed`. The next scheduled scan after deploy is the confirmation.

## Notes

- `apk upgrade` makes the build pick up whatever Alpine has published at build time, so a rebuild can pull newer packages than the ones tested here. Within an Alpine release branch these are security and bug fixes.
- Once nginx.org publishes a patched `stable-alpine`, the `apk del`/`apk add nginx` lines can go and the image can return to nginx.org's build. Keep `apk upgrade`, because the base image lags behind Alpine fixes.