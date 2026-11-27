#!/usr/bin/env bash
set -euo pipefail

if [[ $# != 2 ]]; then
  printf 'Usage: bash ops/backup/restore.sh NEW_OWNER_UUID INPUT.gpg\n' >&2
  exit 2
fi

script_dir="$(cd -- "$(dirname -- "$0")" && pwd)"
{
  printf '%s\n' 'begin;' 'create temp table previsto_restore_input(encoded text not null) on commit drop;'
  printf '%s\n' '\copy pg_temp.previsto_restore_input from pstdin'
  gpg --batch --no-tty --quiet --decrypt -- "$2" | base64 -w 0
  printf '\n%s\n' '\.'
  cat -- "$script_dir/restore.sql"
} | psql -Xq -v ON_ERROR_STOP=1 -v VERBOSITY=terse -v owner_id="$1"
