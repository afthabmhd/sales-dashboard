# Production Deployment Checklist

## Pre-Deployment Steps

### 1. Database Preparation
- [ ] **Delete** `server/database.db` (will be recreated with clean tables)
- [ ] Verify database auto-initialization works (tables created on first start)
- [ ] **Change default admin password** after first login from `Admin@123`

### 2. Security Configuration
- [ ] Generate new production JWT_SECRET (64+ characters)
- [ ] Set `NODE_ENV=production` in environment
- [ ] Configure `ALLOWED_ORIGINS` to your production domain
- [ ] Review and secure all API endpoints

### 3. Environment Variables (.env)
```bash
JWT_SECRET=<generate_new_secure_random_string_64+_chars>
NODE_ENV=production
ALLOWED_ORIGINS=https://your-actual-domain.com
PORT=3000
```

### 4. Build Steps
- [ ] `cd client && npm run build` (rebuild production frontend)
- [ ] Verify `client/dist/` exists and contains built files
- [ ] `npm install --production` (install only production dependencies)

### 5. Clean Up Development Files
- [ ] Remove or secure seed scripts:
  - `server/seed-data.js`
  - `server/seed-finances.js`
  - `server/seed-historical-sales.js`
- [ ] Remove development `.env` files (use AWS secrets/parameter store)
- [ ] Ensure `.gitignore` excludes sensitive files

### 6. AWS Deployment Considerations
- [ ] Decide database strategy:
  - Keep SQLite with persistent EBS volume
  - Or migrate to RDS (PostgreSQL/MySQL)
- [ ] Configure HTTPS/SSL (AWS Certificate Manager)
- [ ] Set up CloudWatch logging
- [ ] Configure auto-scaling (if using ECS/EB)
- [ ] Set up database backups (AWS Backup)
- [ ] Configure health checks

### 7. Post-Deployment
- [ ] Test login with admin credentials
- [ ] Change admin password immediately
- [ ] Verify all API endpoints work
- [ ] Test creating inventory, sales, customers
- [ ] Monitor server logs for errors
- [ ] Set up monitoring/alerting

## Quick Commands

### Generate Production JWT_SECRET (PowerShell)
```powershell
-join ((48..57) + (65..90) + (97..122) | Get-Random -Count 86 | ForEach-Object {[char]$_})
```

### Clean Database
```powershell
Remove-Item server/database.db -Force
```

### Rebuild Frontend
```powershell
cd client
npm run build
```

### Production Install
```powershell
npm install --production
```

## Critical Security Notes

⚠️ **NEVER deploy with**:
- Default admin password (`Admin@123`)
- Development JWT_SECRET
- SQLite database containing test data (unless intentional demo)
- `NODE_ENV=development`
- Open CORS (`*` origin)

✅ **ALWAYS deploy with**:
- Fresh database (clean tables)
- Production-grade JWT_SECRET
- Restricted CORS origins
- HTTPS enabled
- Secure admin credentials
- Environment variables via AWS Secrets Manager (not .env file)
