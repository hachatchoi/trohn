#!/usr/bin/env bash
# Run from the release directory on Amazon Linux 2023.
set -euo pipefail
umask 077
[[ $(uname -m) == x86_64 ]] || { echo "Expected an x86_64 machine." >&2; exit 1; }
[[ ${1:-} =~ ^[0-9a-f]{40}$ ]] || { echo "Expected a commit SHA." >&2; exit 1; }
docker compose version
docker info >/dev/null
# The receiving SSH session uses umask 077. The MySQL container reads
# these repo fixtures as its own unprivileged user through file mounts.
chmod 0644 Database/SQL/{01_create_tables.sql,02_create_indexes.sql,05_photo_content.sql,06_demo_catalog.sql.gz,07_demo_logins.sql,08_demo_locations.sql}
if [[ ! -e .env ]]; then
  password=$(openssl rand -hex 32)
  printf 'TROHN_DEMO_DB_PASSWORD=%s\n' "$password" > .env
fi
export TROHN_WEB_PORT=5175
compose=(docker compose -p trohn-ec2 -f compose.yaml -f compose.ec2.yaml)
"${compose[@]}" config --quiet
docker load -i trohn-images.tar.gz
rm -f trohn-images.tar.gz
"${compose[@]}" up --no-build -d --wait --wait-timeout 240

base="http://127.0.0.1:$TROHN_WEB_PORT"
for attempt in {1..60}; do
  if page=$(curl -fs --max-time 5 "$base/") && [[ "$page" == *'id="root"'* ]] &&
     state=$(curl -fs --max-time 5 "$base/api/state") && [[ "$state" == *'"listings"'* ]]; then
    printf '%s\n' "$1" > deployed-sha
    echo "TROHN $1 is ready on EC2. Web and /api/state passed."
    exit 0
  fi
  sleep 3
done
"${compose[@]}" ps -a
echo "Web or /api/state did not become ready." >&2
exit 1
