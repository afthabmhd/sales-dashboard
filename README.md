# New Elegance Men's Wear - Retail Management System

## Local Development Setup

### 1. Install Dependencies
```powershell
# Install server dependencies
cd server
npm install

# Install client dependencies
cd ..\client
npm install
```

### 2. Configure Environment
```powershell
# Copy example .env file
cd ..\server
Copy-Item .env.example .env

# Edit .env file and set JWT_SECRET
# PowerShell command to generate a strong secret:
-join ((48..57) + (65..90) + (97..122) | Get-Random -Count 64 | % {[char]$_})
```

### 3. Start Development Servers

**Option A: Manual (Two terminals)**

Terminal 1 - Backend:
```powershell
cd server
node server.js
```

Terminal 2 - Frontend:
```powershell
cd client
npm run dev
```

### 4. Access Application
- **Development**: http://localhost:5173
- **API**: http://localhost:3000

**Default Login:**
- Username: `admin`
- Password: `Admin@123`

---

## Production Build

### Build Client for Production
```powershell
cd client
npm run build
```

The built files will be in `client/dist/` and are served by the backend server.

### Production Environment Variables
Edit `server/.env`:
```env
NODE_ENV=production
PORT=3000
JWT_SECRET=<your-64-character-random-string>
```

---

## Troubleshooting

### Server won't start
```powershell
# Check if port 3000 is in use
netstat -ano | findstr :3000

# Kill process if needed
taskkill /F /PID <PID>
```

### Cannot connect from browser
1. Check Windows Firewall settings
2. Verify server is running: `Get-Process node`
3. Test API: `Invoke-WebRequest http://localhost:3000/health`

### Database issues
```powershell
# Re-initialize database (WARNING: deletes all data)
cd server
Remove-Item database.db
# Database will be recreated on next server start
```

### Clear client build cache
```powershell
cd client
Remove-Item -Recurse dist
Remove-Item -Recurse node_modules\.vite
npm run build
```

---

## Project Structure

```
New Elegance Men's Wear/
├── server/
│   ├── server.js           # Main Express server
│   ├── db.js               # Database utilities
│   ├── auth.js             # JWT authentication
│   ├── .env                # Environment config
│   ├── database.db         # SQLite database (auto-created)
│   └── package.json
├── client/
│   ├── src/                # React source code
│   ├── dist/               # Production build (generated)
│   ├── package.json
│   └── vite.config.js
├── .gitignore
├── package.json            # Root package config
└── README.md               # This file
```

---

## Technology Stack

- **Backend**: Node.js + Express
- **Frontend**: React + Vite
- **Database**: SQLite3
- **Authentication**: JWT (JSON Web Tokens)
- **Charts**: Recharts
- **Styling**: CSS with Poppins font

## Security Notes

- Change default admin password (`Admin@123`) immediately after first login
- Use a strong random JWT_SECRET (64+ characters)
- Set `NODE_ENV=production` for production deployment
- Keep dependencies updated regularly

## Database

- **Engine**: SQLite3 (file-based)
- **Location**: `server/database.db`
- **Auto-initialization**: Database and admin user created on first run
- **Backup**: Copy the `database.db` file for backups

---

**Ready to go! 🚀**
