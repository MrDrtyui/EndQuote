# Backup and recovery

Use an independent S3-compatible repository physically in Kazakhstan. Confirm the region and replication policy with the provider before the first upload. Create a dedicated bucket/identity and a strong Restic repository password. Escrow the password, S3 credentials and repository URL separately from the VPS. For tunnel or registry loss, retain access to Cloudflare and GHCR in the recovery account.

Create /etc/endquote/backup.env as root, mode 0600, using shell-quoted values:

```bash
export BACKUP_COUNTRY='KZ'
export RESTIC_REPOSITORY='s3:https://KZ-ENDPOINT/DEDICATED-BUCKET/endquote'
export RESTIC_PASSWORD_FILE='/etc/endquote/restic-password'
export AWS_ACCESS_KEY_ID='...'
export AWS_SECRET_ACCESS_KEY='...'
```

Set the password file to 0600. Confirm the repository is the intended empty target before running restic init once. With systemd units installed as in infrastructure.md, run `systemctl start endquote-backup.service`. Inspect the journal and snapshots before enabling `systemctl enable --now endquote-backup.timer`. Backups take an operation lock shared with deployments, pre-copy the single-drive object store, stop the app and MinIO while dumping PostgreSQL and finalizing that copy, then restart both before encryption and off-site transfer. This design incurs an hourly maintenance interval; measure its length and staging space on the VPS. The archive includes the release, provider settings, DB and storage credentials, session/MFA keys and tunnel token when present. Storage IAM metadata is included in the complete MinIO data directory. Root-only local staging is temporary. If interrupted by power loss, inspect stale staging directories, available space and service state before retry.

Each run checks the dump archive listing, uploads, applies hourly/daily retention (24/30), prunes and performs a sampled Restic integrity check. The success timestamp advances only on success. Telegram requires configured credentials. Periodically run restic check --read-data and rehearse a full isolated restore.

## Restore rehearsal on a separate, isolated Kazakhstan host

1. Load the escrowed environment and run `restic snapshots --host endquote-kz --tag production`. Select an explicit snapshot ID. Run `restic restore ID --target /srv/eq-recovery` and locate database.dump, objects, config and release within the restored tree. Restrict access to root.
2. Use a fresh host with no existing EndQuote volumes. Restore the release into a release directory and the production.env into /etc/endquote mode 0600. Keep the tunnel disabled, route no public traffic and block outbound mail and OAuth during the rehearsal. Authenticate read-only to GHCR if needed. Confirm image digests including the MinIO version. Keep the recovered ADMIN_TOTP_KEY.
3. From the restored release run `./compose up -d --wait postgres` and `./compose create --no-deps storage`. Confirm fresh volume labels and paths with docker volume inspect. Copy the recovered objects/ tree, including .minio.sys and ownership, into the empty storage volume using rsync -a. Start storage with `./compose start storage`.
4. The fresh PostgreSQL initialization script creates the runtime role. Restore with `./compose exec -T postgres pg_restore --exit-on-error --no-owner -U migrator -d endquote < /path/to/database.dump`. Run `./compose run --rm --no-deps migrate`, inspect migration status and start `./compose up -d --wait --no-deps app`. If any step fails, diagnose within the recovery environment and retry on fresh recovery volumes.
5. Check /readyz from inside the app container. Compare recorded tenant/order counts, sample order totals and line snapshots, media bytes and administrator MFA against controlled verification records. Check that the private bucket denies anonymous access. Record snapshot ID, elapsed recovery time, checksums, results and the last recoverable transaction time. Restore rehearsal success requires reading data from the off-site repository.
6. For disaster cutover, fence the failed writer, configure the verified tunnel, enable mail, run the public smoke tests, enable timers, then verify the next backup from the recovered installation. Keep the former installation and snapshots intact until reconciliation is complete.
