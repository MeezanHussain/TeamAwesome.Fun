# Quick Setup Guide - Login Rate Limiting

This guide will help you quickly set up the login rate limiting feature.

## 📋 What Was Added

1. **Database Table**: `login_attempts` - tracks all login attempts
2. **Middleware**: `loginRateLimit.js` - handles rate limiting logic
3. **Updated Controller**: `authController.js` - integrated with rate limiting
4. **Updated Frontend**: `Login.jsx` - displays rate limit errors
5. **Environment Variables**: Configuration for rate limiting

## 🚀 Quick Setup (3 Steps)

### Step 1: Update Database

The `login_attempts` table has already been added to `backend/db/init.sql`. 

**If you have an existing database**, run this migration:

```bash
cd backend
psql -U your_username -d your_database -f db/login_attempts_schema.sql
```

**Or execute directly in your database**:

```sql
-- Create login attempts table
CREATE TABLE IF NOT EXISTS login_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) NOT NULL,
  attempt_time TIMESTAMP NOT NULL DEFAULT NOW(),
  is_successful BOOLEAN NOT NULL DEFAULT FALSE,
  ip_address VARCHAR(45),
  user_agent TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_login_attempts_email_recent 
  ON login_attempts(email, attempt_time DESC) 
  WHERE is_successful = FALSE;
  
CREATE INDEX IF NOT EXISTS idx_login_attempts_created_at 
  ON login_attempts(created_at);
```

### Step 2: Add Environment Variables

Add these to your `.env` file in the `backend` directory:

```env
# Login Rate Limiting Configuration
MAX_LOGIN_ATTEMPTS=3
LOGIN_LOCKOUT_MINUTES=1
```

**For production**, change to:
```env
LOGIN_LOCKOUT_MINUTES=30
```

### Step 3: Restart Your Server

```bash
# Stop your backend server (Ctrl+C if running)

# Restart it
cd backend
npm start
```

## ✅ Testing

### Test the Rate Limiting

1. **Go to login page**: `http://localhost:5173/login` (or your frontend URL)

2. **Test failed attempts**:
   - Try logging in with wrong password 3 times
   - After 3 attempts, you should see: "Too many invalid login attempts. Please try again after X seconds."

3. **Test lockout expiry**:
   - Wait 1 minute
   - Try logging in again (should work if credentials are correct)

4. **Test successful login clears attempts**:
   - Fail 2 times
   - Login successfully
   - Fail again - should show "2 attempts remaining" (not 0)

### Expected Behavior

| Attempt | What You'll See |
|---------|----------------|
| 1st Failed | "Invalid credentials. You have 2 attempts remaining." |
| 2nd Failed | "Invalid credentials. You have 1 attempt remaining." |
| 3rd Failed | "Invalid credentials. You have 0 attempts remaining." |
| 4th Failed | "Too many invalid login attempts. Please try again after 60 seconds." |
| After 1 min | Can attempt login again |
| Successful | Failed attempts cleared |

## 🔧 Configuration Options

You can customize the rate limiting by changing these environment variables:

```env
# Allow 5 attempts before lockout
MAX_LOGIN_ATTEMPTS=5

# Lock out for 15 minutes
LOGIN_LOCKOUT_MINUTES=15

# For production (recommended)
MAX_LOGIN_ATTEMPTS=3
LOGIN_LOCKOUT_MINUTES=30
```

## 📊 Monitoring

Check login attempts in your database:

```sql
-- See recent failed attempts
SELECT email, attempt_time, ip_address
FROM login_attempts
WHERE is_successful = FALSE
  AND attempt_time > NOW() - INTERVAL '1 hour'
ORDER BY attempt_time DESC;

-- See most targeted emails
SELECT email, COUNT(*) as failed_attempts
FROM login_attempts
WHERE is_successful = FALSE
  AND attempt_time > NOW() - INTERVAL '24 hours'
GROUP BY email
ORDER BY failed_attempts DESC;

-- Clean up old records
SELECT cleanup_old_login_attempts();
```

## 🐛 Troubleshooting

### "Table login_attempts does not exist"
- Run the database migration from Step 1

### "Rate limiting not working"
- Check that environment variables are set
- Restart the backend server
- Verify the middleware is applied in `authRoutes.js`

### "Getting locked out immediately"
- Check if there are old failed attempts in the database
- Clear them: `DELETE FROM login_attempts WHERE email = 'your@email.com';`

### "Lockout persists after waiting"
- Check server time matches database time
- Verify `LOGIN_LOCKOUT_MINUTES` is set correctly

## 📝 Important Notes

- ✅ Rate limiting is per email address (not per IP)
- ✅ Successful login clears all previous failed attempts
- ✅ Failed attempts expire after the lockout duration
- ✅ Rate limit check happens BEFORE password validation
- ✅ IP address and user agent are logged for security auditing

## 🔒 Security Best Practices

For production:

1. Set `LOGIN_LOCKOUT_MINUTES=30` (minimum)
2. Set up automated cleanup of old records
3. Monitor for unusual patterns
4. Consider adding email notifications for lockouts
5. Review logs regularly

## 📚 Full Documentation

For comprehensive documentation, see: `LOGIN_RATE_LIMITING_README.md`

## ✨ Done!

Your login rate limiting is now active! Users will be protected from brute force attacks.

---

**Need Help?** Check the full documentation or the troubleshooting section above.
