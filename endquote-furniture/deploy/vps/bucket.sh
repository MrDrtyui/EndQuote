#!/bin/sh
set -eu
case "$S3_BUCKET" in ''|*[!a-z0-9-]*) exit 2;; esac
mc alias set local http://storage:9000 "$STORAGE_ADMIN" "$STORAGE_PASSWORD" >/dev/null
mc mb --ignore-existing "local/$S3_BUCKET"
mc anonymous set none "local/$S3_BUCKET"
cat >/tmp/policy.json <<POLICY
{"Version":"2012-10-17","Statement":[
{"Effect":"Allow","Action":["s3:ListBucket","s3:GetBucketLocation"],"Resource":["arn:aws:s3:::$S3_BUCKET"]},
{"Effect":"Allow","Action":["s3:GetObject","s3:PutObject","s3:DeleteObject"],"Resource":["arn:aws:s3:::$S3_BUCKET/*"]}]}
POLICY
mc admin policy create local endquote-app /tmp/policy.json
mc admin user add local "$S3_ACCESS_KEY" "$S3_SECRET_KEY"
mc admin policy attach local endquote-app --user "$S3_ACCESS_KEY"
