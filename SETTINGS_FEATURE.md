# Settings Feature Implementation Summary

## Overview
Implemented a comprehensive Settings system that allows administrators to:
1. Customize the company name displayed throughout the application
2. Change admin username and password securely

## Changes Made

### 1. Database Schema (`server/db.js`)
**Added Settings table:**
```sql
CREATE TABLE IF NOT EXISTS Settings (
  Id INTEGER PRIMARY KEY CHECK(Id = 1),
  CompanyName TEXT NOT NULL DEFAULT 'Sales Dashboard'
);
```

**Initialization:**
- Ensures Settings row exists with Id=1 on database initialization
- Default company name: "Sales Dashboard"

### 2. Backend API (`server/server.js`)
**New Endpoints:**

#### GET /api/settings
- **Access:** All authenticated users
- **Returns:** Current company name
- **Response:** `{ success: true, companyName: "..." }`

#### PUT /api/settings
- **Access:** Admin only
- **Body:** `{ companyName: "..." }`
- **Validation:** Company name must be non-empty string
- **Logs:** Records company name changes in activity log
- **Response:** `{ success: true, message: "Settings updated successfully" }`

#### PUT /api/change-password
- **Access:** Admin only
- **Body:** 
  ```json
  {
    "currentPassword": "required",
    "newPassword": "optional - min 6 chars",
    "newUsername": "optional - min 3 chars"
  }
  ```
- **Features:**
  - Validates current password before making changes
  - Can change password, username, or both
  - Checks username uniqueness
  - Hashes new password with bcrypt
  - Logs all credential changes
- **Response:** Success message with logout notice

### 3. Frontend Components

#### Settings Page (`client/src/Settings.jsx`)
**Features:**
- **Company Name Section:**
  - Input field for company name
  - Real-time update with success notification
  - Dispatches `companyNameChanged` event to update UI immediately
  
- **Admin Credentials Section:**
  - Current password (required for security)
  - New username (optional)
  - New password with confirmation (optional)
  - Minimum 6 characters for password
  - Minimum 3 characters for username
  - Auto-logout after successful credential change (3 second delay)

**Styling:**
- Clean card-based layout
- Success/error alert messages
- Form validation
- Loading states during save operations

#### Updated Components

**App.jsx:**
- Added `/settings` route (Admin only)
- Imports Settings component

**Admin.jsx:**
- Fetches company name on mount
- Displays dynamic company name in header
- Listens for `companyNameChanged` events
- Added Settings button in header with gear icon
- Updates browser tab title: "Admin - {CompanyName}"

**Sales.jsx:**
- Fetches company name on mount
- Displays dynamic company name in header (replaces "Point of Sale")
- Listens for `companyNameChanged` events
- Updates browser tab title: "POS - {CompanyName}"

**Login.jsx:**
- Fetches company name on mount (no auth required)
- Displays dynamic company name in login card
- Updates browser tab title: "Login - {CompanyName}"

### 4. Real-time Updates
**Event System:**
- When company name is changed in Settings, a custom event is dispatched:
  ```javascript
  window.dispatchEvent(new CustomEvent('companyNameChanged', { 
    detail: { companyName: newName } 
  }))
  ```
- All components listen for this event and update immediately
- No page refresh required to see changes

### 5. Security Features
- All settings endpoints require authentication
- Company name and password changes require admin role
- Current password verification before credential changes
- Password hashing with bcrypt (10 salt rounds)
- Username uniqueness validation
- All changes logged to activity log
- Auto-logout after credential changes to force re-authentication

## User Flow

### Changing Company Name:
1. Admin logs in
2. Navigates to Admin dashboard
3. Clicks "Settings" button in header
4. Enters new company name
5. Clicks "Update Company Name"
6. Success message appears
7. Company name updates immediately across all pages
8. Browser tab titles update

### Changing Credentials:
1. Admin logs in
2. Navigates to Settings
3. Enters current password
4. Enters new username and/or password
5. Confirms new password (if changing password)
6. Clicks "Update Credentials"
7. Success message with logout notice
8. Auto-logout after 3 seconds
9. Must login with new credentials

## Testing Instructions

### 1. Test Company Name Change:
```bash
# Backend running on http://localhost:3000
# Frontend running on http://localhost:5173

1. Login with: admin / Admin@123
2. Navigate to Admin dashboard
3. Click "Settings" button
4. Change company name to "My Store"
5. Click "Update Company Name"
6. Verify:
   - Success message appears
   - Admin header shows "My Store"
   - Navigate to /sales - header shows "My Store"
   - Logout and check login page shows "My Store"
   - Browser tab titles update
```

### 2. Test Password Change:
```bash
1. Login as admin
2. Go to Settings
3. Enter current password: Admin@123
4. Enter new password: NewSecure@123
5. Confirm new password: NewSecure@123
6. Click "Update Credentials"
7. Wait for auto-logout (3 seconds)
8. Login with new password: NewSecure@123
```

### 3. Test Username Change:
```bash
1. Login as admin
2. Go to Settings
3. Enter current password
4. Enter new username: superadmin
5. Click "Update Credentials"
6. Wait for auto-logout
7. Login with: superadmin / [same password]
```

## API Testing (curl/Postman)

### Get Settings:
```bash
curl -H "Authorization: Bearer YOUR_TOKEN" http://localhost:3000/api/settings
```

### Update Company Name:
```bash
curl -X PUT http://localhost:3000/api/settings \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"companyName": "My Store"}'
```

### Change Password:
```bash
curl -X PUT http://localhost:3000/api/change-password \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "currentPassword": "Admin@123",
    "newPassword": "NewSecure@123"
  }'
```

## Files Modified/Created

### Created:
- `client/src/Settings.jsx` - Settings page component

### Modified:
- `server/db.js` - Added Settings table
- `server/server.js` - Added 3 new API endpoints
- `client/src/App.jsx` - Added Settings route
- `client/src/Admin.jsx` - Dynamic company name + Settings button
- `client/src/Sales.jsx` - Dynamic company name
- `client/src/Login.jsx` - Dynamic company name
- `package.json` (root) - Created for server dependencies

## Database Migration
The Settings table is created automatically when the server starts:
- Runs CREATE TABLE IF NOT EXISTS
- Inserts default row if missing (Id=1, CompanyName="Sales Dashboard")
- No manual migration needed

## Default Values
- **Company Name:** "Sales Dashboard" (can be changed immediately)
- **Admin Username:** "admin" (can be changed in Settings)
- **Admin Password:** "Admin@123" (should be changed immediately)

## Security Recommendations
1. **Change default password immediately** after installation
2. Use strong passwords (minimum 6 characters enforced, recommend 12+)
3. Don't share admin credentials
4. Monitor activity logs for unauthorized changes
5. Keep JWT_SECRET secure (minimum 32 characters)

## Future Enhancements (Optional)
- [ ] Add email for password reset
- [ ] Support multiple admin users
- [ ] Logo upload for company branding
- [ ] Theme color customization
- [ ] Password strength meter
- [ ] Two-factor authentication
- [ ] Session timeout settings
- [ ] Audit trail for all settings changes
