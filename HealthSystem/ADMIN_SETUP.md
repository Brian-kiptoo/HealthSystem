# Admin Registration Setup Guide

## Admin Registration Key

To register as an admin in the Healthcare Management System, you need an admin registration key.

### Default Admin Key
- **Key:** `admin123`

### For Production Use

To change the admin registration key for security purposes:

1. **Backend Configuration:**
   - Set the `ADMIN_KEY` environment variable in your `.env` file:
     ```
     ADMIN_KEY=your_secure_key_here
     ```
   - If `ADMIN_KEY` is not set, the system defaults to `admin123`

2. **Location in Code:**
   - File: `backend/controllers/userController.js`
   - Method: `register()`
   - Line contains: `const ADMIN_REGISTRATION_KEY = process.env.ADMIN_KEY || 'admin123';`

## Admin Registration Flow

1. Navigate to the Role Selection page
2. Click on "Admin" role
3. Fill in all required fields:
   - Full Name
   - Username
   - Email
   - Phone (optional)
   - Address (optional)
   - Password & Confirm Password
   - **Admin Registration Key** (required)
4. Click "Register as Admin"
5. Upon successful registration, you'll be redirected to login page

## Security Notes

- The admin registration key is validated server-side
- Incorrect key will result in a 403 Forbidden error
- Only users with the correct admin key can create admin accounts
- For production, use a strong, unique admin key
- Store the admin key securely (do not commit to version control)

## First Admin Account

If this is your first time setting up the system:
1. Register the first admin account using the default key `admin123`
2. Change the `ADMIN_KEY` in your `.env` file immediately
3. Communicate the new key only to trusted administrators
