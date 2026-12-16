#!/usr/bin/env bash
# GitHub Actions uploads only the files needed to run the tested release.
set -euo pipefail
umask 077
: "${EC2_HOST:?Set EC2_HOST}" "${GITHUB_SHA:?Missing commit SHA}"
[[ $EC2_HOST =~ ^[a-zA-Z0-9][a-zA-Z0-9.-]*$ && $GITHUB_SHA =~ ^[0-9a-f]{40}$ ]] ||
  { echo "Invalid hostname or SHA." >&2; exit 1; }
[[ -s trohn-images.tar.gz ]] || { echo "Missing trohn-images.tar.gz" >&2; exit 1; }

ssh_opts=(-o BatchMode=yes -o StrictHostKeyChecking=yes -o ConnectTimeout=15 -o ServerAliveInterval=30)
if [[ ${GITHUB_ACTIONS:-} == true ]]; then
  : "${EC2_SSH_KEY:?Missing EC2_SSH_KEY}" "${EC2_KNOWN_HOSTS:?Missing EC2_KNOWN_HOSTS}"
  keydir=$(mktemp -d)
  trap 'rm -f "$keydir/key" "$keydir/known_hosts"; rmdir "$keydir"' EXIT
  printf '%s\n' "$EC2_SSH_KEY" | tr -d '\r' > "$keydir/key"
  printf '%s\n' "$EC2_KNOWN_HOSTS" | tr -d '\r' > "$keydir/known_hosts"
  unset EC2_SSH_KEY EC2_KNOWN_HOSTS
  ssh_opts+=(-o IdentitiesOnly=yes -i "$keydir/key" -o "UserKnownHostsFile=$keydir/known_hosts")
else
  ssh_opts+=(-o IdentitiesOnly=yes -i "${EC2_KEY_FILE:?Set EC2_KEY_FILE for local deployment}")
fi

tar -cf - trohn-images.tar.gz compose.yaml compose.ec2.yaml scripts/start-ec2.sh \
  Database/SQL/{01_create_tables.sql,02_create_indexes.sql,05_photo_content.sql,06_demo_catalog.sql.gz,07_demo_logins.sql,08_demo_locations.sql} |
  ssh "${ssh_opts[@]}" "ec2-user@$EC2_HOST" \
    "set -eu; umask 077; mkdir -p ~/trohn-ec2; cd ~/trohn-ec2; exec 9>.lock; flock -n 9; tar -xf -; bash scripts/start-ec2.sh $GITHUB_SHA"
