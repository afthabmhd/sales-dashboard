#!/usr/bin/env bash
# AWS deployment bootstrap for Sales Dashboard
# Assumptions:
#  - Running on Ubuntu 22.04 LTS / Debian-like system (apt). See notes below for Amazon Linux alternatives.
#  - This script lives in the repository at ./deployment/aws-deploy.sh
#  - You run it as root or with sudo: sudo ./deployment/aws-deploy.sh [--seed]
# Usage: sudo ./deployment/aws-deploy.sh [--seed]

set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
SEED=false
FORCE_NO_PROMPT=false

for arg in "$@"; do
  case "$arg" in
    --seed) SEED=true ;; 
    --yes) FORCE_NO_PROMPT=true ;; 
    --help|-h) echo "Usage: sudo $0 [--seed] [--yes]"; exit 0 ;;
    *) echo "Unknown arg: $arg"; exit 1 ;;
  esac
done

if [[ $EUID -ne 0 ]]; then
  echo "This script requires root. Re-run with sudo." >&2
  exit 2
fi

echo "Deployment starting. Repo root detected at: $ROOT_DIR"
cd "$ROOT_DIR"

# Detect distro
if [[ -f /etc/os-release ]]; then
  . /etc/os-release
  DISTRO_ID=${ID,,}
  DISTRO_NAME=$NAME
else
  DISTRO_ID="unknown"
fi

echo "Detected distro: ${DISTRO_NAME:-unknown} (${DISTRO_ID})"

if [[ "$DISTRO_ID" != "ubuntu" && "$DISTRO_ID" != "debian" && "$DISTRO_ID" != "amzn" && "$DISTRO_ID" != "centos" ]]; then
  echo "Warning: This script is written for Debian/Ubuntu or Amazon Linux flavors. You may need to adjust package commands." >&2
fi

install_common_ubuntu() {
  apt-get update
  apt-get install -y curl git build-essential nginx ca-certificates
}

install_node_ubuntu() {
  # Node 20 (change as desired)
  curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
  apt-get install -y nodejs
}

install_pm2() {
  npm install -g pm2@6.0.0 --unsafe-perm
}

configure_nginx() {
  local PORT=${1:-3000}
  local NGINX_SITE=/etc/nginx/sites-available/sales-dashboard
  echo "Creating nginx reverse-proxy config at $NGINX_SITE (proxy -> http://127.0.0.1:$PORT)"
  cat > "$NGINX_SITE" <<'NGINXCONF'
server {
  listen 80;
  server_name _;

  # Large body size for file uploads (if needed)
  client_max_body_size 20M;

  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection 'upgrade';
    proxy_set_header Host $host;
    proxy_cache_bypass $http_upgrade;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }

  location /health {
    proxy_pass http://127.0.0.1:3000/health;
  }
}
NGINXCONF
  ln -sf "$NGINX_SITE" /etc/nginx/sites-enabled/sales-dashboard
  nginx -t && systemctl reload nginx
}

generate_random_secret() {
  # 64 chars base64
  openssl rand -base64 48 | tr -d '\n' || head -c 48 /dev/urandom | base64 | tr -d '\n'
}

# Installation steps
if [[ "$DISTRO_ID" == "ubuntu" || "$DISTRO_ID" == "debian" ]]; then
  install_common_ubuntu
  install_node_ubuntu
elif [[ "$DISTRO_ID" == "amzn" || "$DISTRO_ID" == "centos" ]]; then
  echo "Detected Amazon Linux/CentOS - installing via yum/dnf. You may need to adapt Node installation steps." 
  yum update -y || true
  yum install -y curl git gcc-c++ make nginx || true
  # NodeSource script supports Amazon Linux too
  curl -fsSL https://rpm.nodesource.com/setup_20.x | bash -
  yum install -y nodejs || true
else
  echo "Proceeding without package installs. Ensure Node.js (v18/20), nginx and git are installed." 
fi

# Install pm2
install_pm2

# Install server dependencies (production)
echo "Installing server dependencies (production)..."
cd "$ROOT_DIR"
npm ci --omit=dev || npm install --production

# Build client
if [[ -d "$ROOT_DIR/client" ]]; then
  echo "Building client..."
  cd "$ROOT_DIR/client"
  # Client build requires devDependencies, so run a full install inside client
  npm ci
  npm run build
  echo "Client build complete. dist created at client/dist"
else
  echo "No client directory found at $ROOT_DIR/client - skipping client build"
fi

# Prepare .env
ENV_FILE="$ROOT_DIR/.env"
EXAMPLE_ENV="$ROOT_DIR/deployment/.env.example"

if [[ -f "$ENV_FILE" ]]; then
  echo ".env already exists at $ENV_FILE - leaving unchanged"
else
  if [[ -f "$EXAMPLE_ENV" ]]; then
    echo "Creating .env from $EXAMPLE_ENV"
    cp "$EXAMPLE_ENV" "$ENV_FILE"
  else
    cat > "$ENV_FILE" <<'DOTENV'
# Copy of deployment/.env.example - edit values
NODE_ENV=production
PORT=3000
ALLOWED_ORIGINS=*
JWT_SECRET=
ADMIN_DEFAULT_PASSWORD=
DOTENV
  fi
  # Fill JWT_SECRET if empty
  if ! grep -q '^JWT_SECRET=' "$ENV_FILE" || [[ "$(grep '^JWT_SECRET=' "$ENV_FILE" | cut -d'=' -f2-)" == "" ]]; then
    SECRET=$(generate_random_secret)
    sed -i "s/^JWT_SECRET=.*/JWT_SECRET=$SECRET/" "$ENV_FILE" || echo "JWT_SECRET=$SECRET" >> "$ENV_FILE"
    echo "Generated strong JWT_SECRET and wrote to $ENV_FILE"
  fi
fi

# Ensure server can write to sqlite DB location
mkdir -p "$ROOT_DIR/server"
chown -R $SUDO_USER:$SUDO_USER "$ROOT_DIR/server"

# Start the app with PM2
cd "$ROOT_DIR"
# Load env into pm2 via ecosystem or --update-env
echo "Starting app with pm2..."
# Use pm2 to run the server entrypoint
pm2 stop sales-dashboard || true
pm2 delete sales-dashboard || true
pm2 start server/server.js --name sales-dashboard --update-env --env production
pm2 save
pm2 startup systemd -u $SUDO_USER --hp $(getent passwd $SUDO_USER | cut -d: -f6)

# Configure nginx reverse-proxy
configure_nginx 3000 || echo "nginx config failed - please configure manually"

# Seed DB optionally
if [[ "$SEED" == "true" ]]; then
  echo "Seeding database with sample data (server/seed-data.js)"
  # Run as non-root user to ensure files are owned correctly
  sudo -u "$SUDO_USER" bash -lc "NODE_ENV=production node server/seed-data.js"
fi

echo "Deployment bootstrap complete."
echo "Next steps:"
echo " - Verify the server is running: pm2 status sales-dashboard"
echo " - Check server logs: pm2 logs sales-dashboard --lines 200"
echo " - Configure DNS and optionally add TLS (certbot) to secure the site"

exit 0
