"""Read the existing Compose model on stdin. Emit only approved provider settings and fresh keys."""
import json
import secrets
import sys

app = json.load(sys.stdin)["services"]["app"]["environment"]
settings = {name: app[name] for name in (
    "RESEND_API_KEY", "MAIL_FROM", "GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"
)}
if any(not v or any(c in v for c in "\n\r'\\") for v in settings.values()):
    raise SystemExit("Missing or unsupported provider setting")
settings.update({name: secrets.token_hex(32) for name in (
    "MIGRATION_PASSWORD", "RUNTIME_PASSWORD", "SESSION_SECRET", "ADMIN_TOTP_KEY",
    "STORAGE_PASSWORD", "S3_SECRET_KEY"
)})
settings.update(STORAGE_ADMIN="eq-storage-admin", S3_BUCKET="endquote-private",
                S3_ACCESS_KEY="eq-app", MINIO_IMAGE="dappros/minio:RELEASE.2025-09-07T16-13-09Z",
                CLOUDFLARED_IMAGE="cloudflare/cloudflared:2026.3.0")
if sys.stdout.isatty():
    raise SystemExit("Redirect to a protected file or SSH pipe")
for key, value in settings.items():
    print(f"{key}='{value}'")
