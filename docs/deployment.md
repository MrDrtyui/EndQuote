# EndQuote production deployment

Run host commands only on the identified Ubuntu 24.04 VPS. The application lives in `endquote-furniture/`. Its existing development commands and local tunnel remain independent. The production Compose entry point is `deploy/vps/compose`. The release job copies the original `server/init-db.sh` alongside the manifest.

## First installation

1. From the provider console verify the public IP, SSH host fingerprint, available disk, architecture (`uname -m`), free memory, existing containers, routes, active firewall and swap. Confirm the Docker network 172.30.71.0/24 is free. Save the host key from a verified connection. Keep a provider console or root SSH session open.
2. Transfer only `deploy/vps/prepare-host`, `harden-ssh` and a dedicated public deployment key over SSH. Run `bash prepare-host /root/deploy.pub` as root. Verify a fresh key-only session with `ssh -o BatchMode=yes -i DEPLOY_KEY deploy@VPS 'docker info >/dev/null && touch ~/.ssh/verified-key-login'`. Run `bash harden-ssh` in the original root session, test a second fresh deploy session and confirm console recovery. Docker group membership is root-equivalent. Keep an operator key separate from the CI key.
3. From the local application directory, pipe the existing provider configuration through the generator below. It generates fresh database, storage, session and MFA secrets and transfers just the required settings. Never log the rendered Compose configuration. The remote operation refuses to overwrite a configuration file.

```bash
set -o pipefail
docker compose -f compose.yaml -f compose.prod.yaml config --format json |
  python3 deploy/vps/create-config.py |
  ssh deploy@VPS 'set -eu; umask 077; tmp=$(mktemp /etc/endquote/config.XXXXXX); trap "rm -f \"$tmp\"" EXIT; cat > "$tmp"; test "$(wc -l < "$tmp")" -eq 15; ln "$tmp" /etc/endquote/production.env'
```

4. Set the GitHub environment `production` variables `VPS_HOST` and `VPS_PLATFORM` (linux/amd64 or linux/arm64 according to uname). Add `DEPLOY_SSH_KEY` and `VPS_KNOWN_HOSTS` as secrets. Permit Actions to publish packages. For private packages authenticate the deploy user's Docker CLI to GHCR with a read-packages credential. Use the verified host key from step 1.
5. Run the EndQuote production workflow from main. It checks the project with Node 24, runs the disposable PostgreSQL/MinIO test suite and builds SHA-tagged runtime and migration images on GitHub. Release manifests use the published digest as well. The server keeps the last successful release and shares the same database and object volumes across releases. Inspect `/opt/endquote/current/compose ps -a` and `docker stats --no-stream`.
6. From the release directory, check migration status and row counts, then bootstrap interactively. Store the new password and enroll MFA using the platform administrator UI.

```bash
cd /opt/endquote/current
./compose run --rm --no-deps migrate ./node_modules/.bin/prisma migrate status
./compose exec -T postgres psql -U migrator -d endquote <<'SQL'
SELECT (SELECT count(*) FROM "Owner") AS owners,
       (SELECT count(*) FROM "Business") AS businesses,
       (SELECT count(*) FROM "CleaningOrder") AS orders,
       (SELECT count(*) FROM "Upload") AS uploads,
       (SELECT count(*) FROM "PlatformAdmin") AS admins;
SQL
./compose run --rm --no-deps migrate node dist/src/bootstrap.js
```

## Tunnel and cutover

The existing locally managed connector points the apex to loopback on the Mac. Create a **separate** remotely managed production tunnel. Store its token in /etc/endquote/tunnel-token. Protect the parent directory and grant file read access to the connector container UID (65532 for the default nonroot image). Configure the upstream as http://app:3000. First route an isolated validation hostname to the new connector. Set APP_ORIGIN in production.env to its exact HTTPS origin and authorize the matching Google redirect URI. Start the connector with `./compose --profile public up -d --no-deps tunnel` after the app is healthy. Keep both tunnel IDs and the original apex DNS record for rollback.

Verify registration from a controlled mailbox, delivery and single use of the link, Google login, administrator login/MFA, storefront creation/publication, catalog pricing, image upload and readback, checkout, owner notification and order transitions. Record IDs for the single test tenant. For a clean launch, run these write tests in a separate disposable validation installation or clean only the identified test tenant and its objects after checking foreign keys. The disposable integration suite automates two-tenant checkout and recovery exercises.

Set APP_ORIGIN to https://endfieldhq.com, recreate the app with `./compose up -d --no-deps --wait app`, and configure Google to allow https://endfieldhq.com/api/auth/social/google/callback. Add the apex ingress rule on the new tunnel and switch the existing DNS route after validation. Verify the apex again from outside. Retain the old connector for reversal. Changing DNS back after the new origin accepts orders requires reconciling intervening writes.

From a separate network test TCP 22, 3000, 5432, 9000 and 9001. Expect only SSH to accept connections on the VPS. Check UFW, Fail2ban (`fail2ban-client status sshd`), SSH effective settings, swap persistence and Docker enablement. Reboot before onboarding real customers and verify SSH, container health, public readiness, administrator persistence, timers and an actual backup restore.

## Redeployment and rollback

Inspect pending Prisma SQL for destructive changes and runtime compatibility. Before schema-changing deployments, require a recent independently restored backup. Prefer additive migrations followed by a separate cleanup release. Check current and previous release paths with readlink. To roll back compatible application code, run the following on the host as deploy. This changes only the app and retains the schema.

```bash
cd -P /opt/endquote/previous
flock /opt/endquote/operations.lock bash -ec './compose up -d --no-deps --wait app && ln -sfnT "$PWD" /opt/endquote/current'
```

A failed migration stops deployment. Inspect migration status and PostgreSQL logs; resolve only after checking actual schema state. A failed readiness check after app replacement requires the same compatibility decision. If an incompatible migration committed, restore to independent fresh volumes following the recovery guide or apply a reviewed forward fix. Never run Prisma reset, volume prune or Compose down -v on a production host.
