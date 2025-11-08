#!/bin/bash

# Deployment script for updating the app on EC2/Lightsail
# Run this on your server after pushing changes to GitHub

set -e  # Exit on error

echo "=================================================="
echo "🚀 Updating Sales Dashboard on Server"
echo "=================================================="

# Navigate to app directory
cd /home/ubuntu/sales-dashboard || cd ~/sales-dashboard

echo "📥 Pulling latest changes from GitHub..."
git fetch origin
git reset --hard origin/main

echo "📦 Installing server dependencies..."
cd server
npm install --production

echo "🏗️  Building client..."
cd ../client
npm install
npm run build

echo "🔄 Restarting application..."
# If using PM2
if command -v pm2 &> /dev/null; then
    pm2 restart sales-dashboard || pm2 start ../server/server.js --name sales-dashboard
    pm2 save
# If using systemd
elif systemctl is-active --quiet sales-dashboard; then
    sudo systemctl restart sales-dashboard
else
    echo "⚠️  Please restart the application manually"
fi

echo "✅ Deployment complete!"
echo "🌐 Your app should be live at: https://newelegance.duckdns.org"
