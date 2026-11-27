#!/usr/bin/env bash
set -euo pipefail
umask 077

if [[ $# != 3 || ! $2 =~ ^([0-9A-Fa-f]{40}|[0-9A-Fa-f]{64})$ || $3 != *.gpg ]]; then
  printf 'Usage: bash ops/backup/create.sh OWNER_UUID GPG_FINGERPRINT OUTPUT.gpg\n' >&2
  exit 2
fi

script_dir="$(cd -- "$(dirname -- "$0")" && pwd)"
output="$(realpath -m -- "$3")"
if [[ $output == "$(realpath -- "$script_dir/../..")/"* ]]; then
  printf 'Choose an output outside the repository.\n' >&2
  exit 2
fi
temporary="$(mktemp -- "${output}.partial.XXXXXXXX")"
trap 'rm -f -- "$temporary"' EXIT

psql -XqAt -v owner_id="$1" -f "$script_dir/export.sql" |
  gpg --batch --no-tty --trust-model always --encrypt --recipient "$2" > "$temporary"
test -s "$temporary"
ln -T -- "$temporary" "$output"
