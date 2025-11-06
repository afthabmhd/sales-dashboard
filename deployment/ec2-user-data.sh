#!/bin/bash -xe
# EC2 user-data script to bootstrap the Sales Dashboard on first launch.
# Paste this into the EC2 "user data" field when launching an instance (Ubuntu 22.04 LTS recommended).
# Edit REPO_URL to point to your git repository before launching, or provide a public repo.

# ----------------------------
# Configuration - edit as needed
# ----------------------------
REPO_URL="https://github.com/your-org/your-repo.git"   # <-- CHANGE THIS
BRANCH="main"
APP_USER="ubuntu"                 # Default Ubuntu AMI user
APP_HOME="/home/$APP_USER"
APP_DIR="$APP_HOME/sales-dashboard"  # where the repo will be cloned
NODE_SETUP_VERSION=20
SEED_ON_FIRST_BOOT=true            # set to false to skip seeding
# ----------------------------

# Detect if we're running on Ubuntu; if not, proceed but may require edits
if [ -f /etc/os-release ]; then
  . /etc/os-release
  DISTRO_ID=${ID,,}
else
  DISTRO_ID="unknown"
fi

echo "Bootstrapping Sales Dashboard (distro: ${DISTRO_ID})"

# Update and install prerequisites
apt-get update -y
apt-get install -y git curl build-essential nginx ca-certificates openssl

# Install Node.js via NodeSource
curl -fsSL https://deb.nodesource.com/setup_${NODE_SETUP_VERSION}.x | bash -
apt-get install -y nodejs

# Install PM2 globally
npm install -g pm2@6.0.0 --unsafe-perm

# Ensure the application user exists (should exist on official Ubuntu AMIs)
if ! id -u "$APP_USER" >/dev/null 2>&1; then
  echo "User $APP_USER does not exist. Creating..."
  useradd -m -s /bin/bash "$APP_USER"
fi

# Clone the repo as the app user (idempotent)
if [ ! -d "$APP_DIR/.git" ]; then
  sudo -u "$APP_USER" -H bash -lc "git clone --branch $BRANCH $REPO_URL $APP_DIR"
else
  echo "Repo already present; fetching latest"
  sudo -u "$APP_USER" -H bash -lc "cd $APP_DIR && git fetch --all && git reset --hard origin/$BRANCH"
fi

# Install server dependencies (production) as app user
cd "$APP_DIR"
chown -R "$APP_USER":"$APP_USER" "$APP_DIR"

# Install server dependencies (omit dev)
sudo -u "$APP_USER" -H bash -lc "cd $APP_DIR && npm ci --omit=dev || npm install --production"

# Build client (client needs dev dependencies)
if [ -d "$APP_DIR/client" ]; then
  echo "Building client..."
  sudo -u "$APP_USER" -H bash -lc "cd $APP_DIR/client && npm ci && npm run build"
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
    cat > "$ENV_FILE" <<'EOE'
NODE_ENV=production
PORT=3000
ALLOWED_ORIGINS=*
JWT_SECRET=
ADMIN_DEFAULT_PASSWORD=
EOE
  fi
  # Generate a strong JWT_SECRET if empty
  if ! grep -q '^JWT_SECRET=' "$ENV_FILE" || [ "$(grep '^JWT_SECRET=' "$ENV_FILE" | cut -d'=' -f2-)" = "" ]; then
    SECRET=$(openssl rand -base64 48 | tr -d '\n')
    sed -i "s|^JWT_SECRET=.*|JWT_SECRET=$SECRET|" "$ENV_FILE" || echo "JWT_SECRET=$SECRET" >> "$ENV_FILE"
    echo "Generated JWT_SECRET and wrote to $ENV_FILE"
  fi
fi

# Ensure proper ownership and permissions
chown -R "$APP_USER":"$APP_USER" "$APP_DIR"
chmod -R u+rw "$APP_DIR"

# Start app with PM2 as the app user
sudo -u "$APP_USER" -H bash -lc "cd $APP_DIR && pm2 stop sales-dashboard || true && pm2 delete sales-dashboard || true"
sudo -u "$APP_USER" -H bash -lc "cd $APP_DIR && pm2 start server/server.js --name sales-dashboard --update-env --env production"

# Save PM2 process list and configure startup
sudo -u "$APP_USER" -H bash -lc "pm2 save"
# pm2 startup to generate systemd unit for the app user
PM2_STARTUP_CMD=$(sudo -u "$APP_USER" -H bash -lc "pm2 startup systemd -u $APP_USER --hp $APP_HOME" | sed -n 's/.*\(sudo .*\)/\1/p' || true)
# If pm2 printed a command to run, run it
if [ -n "$PM2_STARTUP_CMD" ]; then
  echo "Running PM2 startup command: $PM2_STARTUP_CMD"
  eval "$PM2_STARTUP_CMD"
fi

# Configure nginx reverse proxy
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

# Optionally seed the database on first boot
if [ "$SEED_ON_FIRST_BOOT" = "true" ]; then
  echo "Seeding database..."
  sudo -u "$APP_USER" -H bash -lc "cd $APP_DIR && NODE_ENV=production node server/seed-data.js || true"
fi

# Final adjustments: permissions, firewall suggestions
chown -R "$APP_USER":"$APP_USER" "$APP_DIR"

# Print status
echo "Bootstrap complete."
pm2 status || true
systemctl status nginx || true

# Print basic next steps
cat <<'OUT'
NEXT STEPS:
 - Verify the app: curl -I http://127.0.0.1:3000/health
 - View pm2 logs: sudo -u ubuntu -H pm2 logs sales-dashboard --lines 200
 - If you have a domain, install certbot and enable HTTPS with certbot --nginx
 - Secure the instance with appropriate Security Group rules
OUT

exit 0
