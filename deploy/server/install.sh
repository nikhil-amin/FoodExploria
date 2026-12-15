#!/usr/bin/env bash
# One-time setup for a fresh Ubuntu 24.04 server (for example a Lightsail instance).
# deploy/server.sh runs it for you. By hand, on the server as the default user:  bash install.sh
# It installs Docker, adds 2 GB of swap, turns on automatic security updates and makes ~/foodexploria.
set -euo pipefail

if [[ $EUID -eq 0 ]]; then
  echo "Run this as your normal user (for example ubuntu), not as root. It uses sudo where needed." >&2
  exit 1
fi

echo "==> Installing security updates"
sudo apt-get update -y
sudo DEBIAN_FRONTEND=noninteractive apt-get upgrade -y
sudo DEBIAN_FRONTEND=noninteractive apt-get install -y ca-certificates curl unattended-upgrades
sudo dpkg-reconfigure -f noninteractive unattended-upgrades

echo "==> Installing Docker Engine and the Compose plugin from Docker's own apt repository"
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
# shellcheck disable=SC1091
. /etc/os-release
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu ${VERSION_CODENAME} stable" \
  | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt-get update -y
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo usermod -aG docker "$USER"

echo "==> Adding 2 GB of swap so a memory spike slows the app down instead of stopping it"
if ! grep -q /swapfile < <(swapon --show); then
  sudo fallocate -l 2G /swapfile
  sudo chmod 600 /swapfile
  sudo mkswap /swapfile
  sudo swapon /swapfile
  echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab > /dev/null
  echo 'vm.swappiness=10' | sudo tee /etc/sysctl.d/99-swappiness.conf > /dev/null
  sudo sysctl --system > /dev/null
fi

echo "==> Making the app folder"
mkdir -p "$HOME/foodexploria" "$HOME/backups"

echo
echo "Done. Log out and back in once so your user can run docker without sudo."
echo "deploy/server.sh writes ~/foodexploria/.env, and the Deploy workflow copies the other files there."
