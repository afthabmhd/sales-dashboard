#!/usr/bin/env bash
set -euo pipefail

# Plain shell EC2 user-data (first-boot) for Sales Dashboard
# Paste this into the EC2 "User data" field as *text* (not cloud-config YAML) when launching
# Recommended AMI: Ubuntu 22.04 LTS
# Edit REPO_URL and BRANCH below before uploading if needed.

LOGFILE=/var/log/sales-dashboard-userdata.log
exec > >(tee -a "$LOGFILE") 2>&1

echo "Starting Sales Dashboard user-data script: $(date -u)"

REPO_URL="https://github.com/afthabmhd/sales-dashboard.git"  # change if needed
BRANCH="main"
APP_USER="ubuntu"
APP_HOME="/home/$APP_USER"
APP_DIR="$APP_HOME/sales-dashboard"
NODE_SETUP_VERSION=20
SEED_ON_FIRST_BOOT=true
SSH_PUB_KEY='ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIMrqe78g3BEmQkyQ9YYt+C5ckomlW7ETvqVJgntvEINs lmnya@N2O'

echo "Running as: $(id)"

# Ensure the ubuntu user exists (Ubuntu AMIs do)
if ! id -u "$APP_USER" >/dev/null 2>&1; then
  echo "User $APP_USER not found, creating..."
  useradd -m -s /bin/bash "$APP_USER"
fi

# Install prerequisites
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y git curl build-essential nginx ca-certificates openssl

# Install Node.js via NodeSource
curl -fsSL https://deb.nodesource.com/setup_${NODE_SETUP_VERSION}.x | bash -
apt-get install -y nodejs

# Install pm2 globally
npm install -g pm2@6.0.0 --unsafe-perm

# Add SSH public key to ubuntu authorized_keys (idempotent)
mkdir -p "$APP_HOME/.ssh"
chown "$APP_USER":"$APP_USER" "$APP_HOME/.ssh"
chmod 700 "$APP_HOME/.ssh"
if ! grep -qxF "$SSH_PUB_KEY" "$APP_HOME/.ssh/authorized_keys" 2>/dev/null; then
  echo "$SSH_PUB_KEY" >> "$APP_HOME/.ssh/authorized_keys"
  chown "$APP_USER":"$APP_USER" "$APP_HOME/.ssh/authorized_keys"
  chmod 600 "$APP_HOME/.ssh/authorized_keys"
  echo "Added public key to $APP_HOME/.ssh/authorized_keys"
else
  echo "SSH public key already present"
fi

# Clone or update repository as app user
mkdir -p "$APP_DIR"
chown -R "$APP_USER":"$APP_USER" "$APP_DIR"
if [ ! -d "$APP_DIR/.git" ]; then
  sudo -u "$APP_USER" -H git clone --branch "$BRANCH" "$REPO_URL" "$APP_DIR"
else
  sudo -u "$APP_USER" -H bash -lc "cd '$APP_DIR' && git fetch --all && git reset --hard origin/$BRANCH"
fi

# Install server dependencies (production)
sudo -u "$APP_USER" -H bash -lc "cd '$APP_DIR' && npm ci --omit=dev || npm install --production"

# Build client (client requires dev deps)
if [ -d "$APP_DIR/client" ]; then
  echo "Building client..."
  sudo -u "$APP_USER" -H bash -lc "cd '$APP_DIR/client' && npm ci && npm run build"
else
  echo "No client directory found; skipping client build"
fi

# Create .env from example if not present and generate JWT_SECRET
ENV_FILE="$APP_DIR/.env"
EXAMPLE_ENV="$APP_DIR/deployment/.env.example"
if [ ! -f "$ENV_FILE" ]; then
  if [ -f "$EXAMPLE_ENV" ]; then
    cp "$EXAMPLE_ENV" "$ENV_FILE"
  else
    cat > "$ENV_FILE" <<'DOTENV'
NODE_ENV=production
PORT=3000
ALLOWED_ORIGINS=*
JWT_SECRET=
ADMIN_DEFAULT_PASSWORD=
DOTENV
  fi
fi

# Generate strong JWT_SECRET if empty
if ! grep -q '^JWT_SECRET=' "$ENV_FILE" || [ "$(grep '^JWT_SECRET=' "$ENV_FILE" | cut -d'=' -f2-)" = "" ]; then
  SECRET=$(openssl rand -base64 48 | tr -d '\n')
  if grep -q '^JWT_SECRET=' "$ENV_FILE"; then
    sed -i "s|^JWT_SECRET=.*|JWT_SECRET=$SECRET|" "$ENV_FILE"
  else
    echo "JWT_SECRET=$SECRET" >> "$ENV_FILE"
  fi
  echo "Generated JWT_SECRET and wrote to $ENV_FILE"
fi
chown "$APP_USER":"$APP_USER" "$ENV_FILE"
chmod 600 "$ENV_FILE"

# Ensure correct ownership and permissions
chown -R "$APP_USER":"$APP_USER" "$APP_DIR"
chmod -R u+rw "$APP_DIR"

# Start app with PM2 as the app user
sudo -u "$APP_USER" -H bash -lc "cd '$APP_DIR' && pm2 stop sales-dashboard || true && pm2 delete sales-dashboard || true"
sudo -u "$APP_USER" -H bash -lc "cd '$APP_DIR' && pm2 start server/server.js --name sales-dashboard --update-env --env production"

# Save PM2 and configure systemd startup
sudo -u "$APP_USER" -H pm2 save || true
PM2_STARTUP_CMD=$(sudo -u "$APP_USER" -H bash -lc "pm2 startup systemd -u $APP_USER --hp $APP_HOME" | sed -n 's/.*\(sudo .*\)/\1/p' || true)
if [ -n "$PM2_STARTUP_CMD" ]; then
  echo "Running PM2 startup command"
  eval "$PM2_STARTUP_CMD" || true
fi

# Configure nginx reverse-proxy
NGX_SITE=/etc/nginx/sites-available/sales-dashboard
cat > "$NGX_SITE" <<'NGINX'
server {
  listen 80;
  server_name _;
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
NGINX
ln -sf "$NGX_SITE" /etc/nginx/sites-enabled/sales-dashboard
nginx -t && systemctl reload nginx || true

# Optionally seed DB
if [ "$SEED_ON_FIRST_BOOT" = "true" ]; then
  echo "Seeding database..."
  sudo -u "$APP_USER" -H bash -lc "cd '$APP_DIR' && NODE_ENV=production node server/seed-data.js || true"
fi

echo "User-data finished: $(date -u)"

# End of script
