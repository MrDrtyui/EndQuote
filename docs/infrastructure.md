# Production infrastructure

Cloudflare terminates HTTPS and the outbound tunnel forwards to the Fastify application on port 3000. The app serves the React/Vite bundle and API, and connects to Resend and Google over its egress network. Only the tunnel's fixed IP is trusted as a proxy. Connect PostgreSQL and MinIO solely to the internal data network. No production service publishes a host port. Secure HttpOnly cookies derive from the HTTPS APP_ORIGIN. Storefront media uses the existing application authorization and S3 handlers.

| Service | Memory ceiling | Role |
| --- | ---: | --- |
| app | 512 MiB | Node 24 runtime with production dependencies |
| postgres | 384 MiB | PostgreSQL 17, 64 MiB shared buffers, 40 connections, application pool of 12 |
| storage | 384 MiB | Single-drive MinIO, private bucket and separate application user |
| tunnel | 128 MiB | Outbound Cloudflare connector |
| migrate | 512 MiB | Temporary Prisma migration and runtime grants |

The ceilings are initial estimates from local idle measurements. Measure RSS, CPU, swap and disk under real order and image-upload traffic before tuning. Releases initialize the bucket and role with short-lived jobs. Keep SHAs and digests for packages referenced by the current and previous release. Inspect security updates for pinned infrastructure images, including the existing third-party MinIO distribution, before first launch.

Install lightweight monitoring after bringing the public route online. Run as root:

```bash
cd /opt/endquote/current
install -m 644 endquote-*.service endquote-*.timer /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now endquote-monitor.timer
systemctl start endquote-monitor.service
journalctl -u endquote-monitor.service -n 20
```

Every five minutes the monitor checks public readiness, service health, database availability, CPU, RAM, swap, Docker filesystem usage, restart deltas and backup freshness. Failures go to journald. To deliver external notifications, create a root-only /etc/endquote/telegram.env with TELEGRAM_TOKEN and TELEGRAM_CHAT_ID and test the alert unit. A host-local timer cannot report a total host outage; use an existing independent uptime checker against /readyz if available. Compose rotates application logs. Use docker stats --no-stream, free -m, swapon --show, df -h and docker system df to capture production measurements.
