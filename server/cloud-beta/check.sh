#!/bin/sh
set -eu
cd "$(dirname "$0")"
dir=$(mktemp -d /tmp/prl-beta.XXXXXXXX)
trap 'pg_ctl -D "$dir/db" -m fast stop >/dev/null || true' EXIT
initdb -D "$dir/db" -A trust --no-locale -E UTF8 >/dev/null
pg_ctl -D "$dir/db" -l "$dir/log" -o "-h '' -k $dir" -w start
psql -X -h "$dir" -d postgres -v ON_ERROR_STOP=1 -f check.sql
