#!/usr/bin/env bash
# One-time setup on a dedicated Amazon Linux 2023 demo instance.
# Keep shell options and traps local when pasted into EC2 Instance Connect.
(
set -euo pipefail
source /etc/os-release
if [[ $ID != amzn || $VERSION_ID != 2023 || $(uname -m) != x86_64 || $(id -un) != ec2-user ]]; then
  echo "Run as ec2-user on Amazon Linux 2023 x86_64." >&2
  exit 1
fi
free -h
df -h /
sudo dnf install -y docker openssl tar
sudo systemctl enable --now docker
if ! docker compose version >/dev/null 2>&1; then
  tmp=$(mktemp)
  trap 'rm -f "$tmp"' EXIT
  curl -fsSL --retry 3 https://github.com/docker/compose/releases/download/v5.1.3/docker-compose-linux-x86_64 -o "$tmp"
  printf '%s  %s\n' a0298760c9772d2c06888fc8703a487c94c3c3b0134adeef830742a2fc7647b4 "$tmp" | sha256sum -c -
  sudo install -D -m 0755 "$tmp" /usr/local/lib/docker/cli-plugins/docker-compose
fi
sudo usermod -aG docker ec2-user
systemctl is-active docker
systemctl is-enabled docker
# Check access with refreshed group membership, as the next SSH login will see it.
sudo -H -u ec2-user docker info --format 'Docker Engine {{.ServerVersion}}'
sudo -H -u ec2-user docker compose version
echo "TROHN EC2 READY - reconnect before deploying."
)
