# Deployment instructions (AWS / Ubuntu)

This folder contains scripts and templates to bootstrap this project on an AWS VM (Ubuntu 22.04 LTS recommended).

Files added:
- `aws-deploy.sh` — main bootstrap script. Run from root via `sudo ./deployment/aws-deploy.sh [--seed]`.
- `.env.example` — example environment variables. Copy to project root as `.env` before running if you want custom values.
- `sales-dashboard.service` — systemd unit template (alternative to PM2).

Quick start (Ubuntu 22.04):
1. SSH into your EC2 instance and install git if needed.
2. Clone your repo into `/home/ubuntu/sales-dashboard` (or another path):

   git clone <your-repo> sales-dashboard

3. Copy the deployment folder into the repo (already present if you cloned this repo).
4. Run the deploy script as root from inside the repo:

   sudo ./deployment/aws-deploy.sh --seed

   The `--seed` flag will run `node server/seed-data.js` after starting the app.

What the script does:
- Installs system packages (curl, git, build-essential, nginx) on Ubuntu.
- Installs Node.js (NodeSource Node 20) and global `pm2` process manager.
- Installs server dependencies and builds the client (client build uses devDependencies).
- Auto-generates a strong `JWT_SECRET` and writes it to `.env` if not present.
- Starts the app with PM2 and sets up PM2 startup for systemd.
- Configures nginx as a reverse-proxy for the Node server on port 80.

Notes / assumptions / follow-ups:
- The script assumes an Ubuntu/Debian-like system. For Amazon Linux, the script attempts `yum` but you may need to adapt commands.
- This script does not configure HTTPS. Use Certbot or your preferred TLS provider to issue and attach certificates to Nginx.
- The script creates and writes `server/database.db` when the server runs. Make sure the service user has write permission in the repo `server/` directory.
- If you prefer systemd instead of PM2, edit and use `deployment/sales-dashboard.service` (replace WorkingDirectory and User), then `systemctl enable --now sales-dashboard`.

Security recommendations:
- Replace the generated `JWT_SECRET` with a securely stored secret if you have one.
- Do not commit `.env` to source control.
- Configure a firewall (ufw) to allow only required ports (SSH, HTTP/HTTPS).

Next steps (optional):
- Add TLS with certbot: `apt install certbot python3-certbot-nginx` then `certbot --nginx`.
- Hook CI/CD to build and deploy automatically.
- Configure a managed database if you outgrow SQLite (Postgres/MySQL).

If you want I can:
- Add an ecosystem file for PM2 (`deployment/ecosystem.config.js`) so environment variables are loaded cleanly.
- Add an automated Certbot step to the script (requires domain/dns).
- Convert the script to support Amazon Linux / RHEL more robustly.
