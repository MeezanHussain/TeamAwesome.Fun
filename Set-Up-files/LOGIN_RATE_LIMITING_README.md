# Login Rate Limiting Implementation

## Overview

This implementation adds rate limiting to the login authentication system to prevent brute force attacks. After a configurable number of failed login attempts, users are temporarily locked out and must wait before attempting to login again.

## Features

- **Configurable Rate Limiting**: Set maximum attempts and lockout duration via environment variables
- **User-Friendly Feedback**: Shows remaining attempts and precise lockout time
- **Database-Backed Tracking**: Stores login attempts in PostgreSQL for reliability and persistence
- **Automatic Cleanup**: Failed attempts are cleared after successful login
- **IP and User Agent Tracking**: Records IP address and browser information for security auditing
- **Production Ready**: Clean code following best practices with proper error handling

## Architecture

### Components

1. **Database Schema** (`backend/db/login_attempts_schema.sql`)
   - Tracks all login attempts (successful and failed)
   - Includes indexes for efficient querying
   - Optional cleanup function for old records

2. **Rate Limit Middleware** (`backend/middleware/loginRateLimit.js`)
   - `checkLoginRateLimit`: Middleware to check if user is locked out
   - `recordLoginAttempt`: Records each login attempt
   - `clearFailedAttempts`: Clears failed attempts after successful login
   - `getRemainingAttempts`: Gets number of remaining attempts

3. **Auth Controller** (`backend/controllers/authController.js`)
   - Updated to record failed attempts on invalid credentials
   - Records successful attempts and clears failed ones
   - Includes remaining attempts in error responses

4. **Error Handler** (`backend/middleware/errorHandler.js`)
   - Extended to include rate limit metadata in responses
   - Passes `remainingSeconds`, `remainingAttempts`, and `lockoutDurationMinutes`

5. **Frontend Login** (`frontend/src/components/Auth/Login.jsx`)
   - Enhanced error handling for rate limit errors
   - Displays user-friendly messages with remaining time
   - Shows remaining attempts on failed login

## Configuration

### Environment Variables

Add these to your `.env` file:

```env
# Maximum number of failed login attempts before lockout
MAX_LOGIN_ATTEMPTS=3

# Lockout duration in minutes after exceeding max attempts
# Set to 1 for testing, recommended 30 for production
LOGIN_LOCKOUT_MINUTES=1
```

### For Production

Change the lockout duration to 30 minutes:

```env
LOGIN_LOCKOUT_MINUTES=30
```

## Database Setup

### 1. Run the Schema Migration

Execute the SQL schema to create the `login_attempts` table:

```bash
# Using psql
psql -U your_username -d your_database -f backend/db/login_attempts_schema.sql

# Or using your existing database connection
```

### 2. Verify Table Creation

```sql
-- Check if table exists
\dt login_attempts

-- View table structure
\d login_attempts
```

## How It Works

### Flow Diagram

```
User Attempts Login
        ↓
Rate Limit Check (Middleware)
        ↓
   [Locked Out?]
    ↙         ↘
  YES          NO
   ↓            ↓
Return Error   Validate Credentials
with time      ↓
remaining   [Valid?]
          ↙         ↘
        YES          NO
         ↓            ↓
    Record          Record
    Success         Failure
         ↓            ↓
    Clear Failed    Get Remaining
    Attempts        Attempts
         ↓            ↓
    Send OTP        Return Error
                    with remaining
                    attempts
```

### Detailed Steps

1. **Pre-Login Check**: `checkLoginRateLimit` middleware runs before credential validation
   - Queries failed attempts in the last N minutes
   - If attempts ≥ MAX_ATTEMPTS, returns 429 error with remaining time
   - Otherwise, allows request to proceed

2. **Credential Validation**: Controller validates email and password
   - If invalid, records failed attempt and returns error with remaining attempts
   - If valid, proceeds to OTP flow

3. **Successful Login**: After valid credentials
   - Records successful attempt
   - Clears all previous failed attempts for that email
   - Continues with OTP verification

4. **Failed Login**: After invalid credentials
   - Records failed attempt with timestamp, IP, and user agent
   - Calculates remaining attempts
   - Returns error with remaining attempts

5. **Lockout**: After MAX_ATTEMPTS failures
   - Next login attempt is blocked by middleware
   - User receives error with time remaining
   - After lockout period expires, attempts counter resets

## API Error Responses

### Rate Limit Exceeded (429)

```json
{
  "success": false,
  "error": {
    "message": "Too many invalid login attempts. Please try again after 45 seconds.",
    "code": "TOO_MANY_ATTEMPTS",
    "remainingSeconds": 45,
    "lockoutDurationMinutes": 1
  }
}
```

### Invalid Credentials with Attempts Remaining (401)

```json
{
  "success": false,
  "error": {
    "message": "Invalid credentials",
    "code": "INVALID_CREDENTIALS",
    "remainingAttempts": 2
  }
}
```

## Testing

### Manual Testing Steps

1. **Test Failed Attempts Counter**:
   ```
   - Attempt login with wrong password
   - Should show "You have 2 attempts remaining"
   - Attempt again
   - Should show "You have 1 attempt remaining"
   ```

2. **Test Lockout**:
   ```
   - Make 3rd failed attempt
   - Should show "You have 0 attempts remaining"
   - Make 4th attempt
   - Should show "Too many invalid login attempts. Please try again after X seconds"
   ```

3. **Test Lockout Expiry**:
   ```
   - Wait for 1 minute after lockout
   - Attempt login with correct credentials
   - Should succeed and send OTP
   ```

4. **Test Successful Login Clears Attempts**:
   ```
   - Make 2 failed attempts
   - Login with correct credentials
   - Fail one more time
   - Should show "You have 2 attempts remaining" (not 0)
   ```

### Automated Tests

You can add these test cases to your test suite:

```javascript
describe('Login Rate Limiting', () => {
  it('should allow login after 2 failed attempts');
  it('should block login after 3 failed attempts');
  it('should show remaining attempts on each failure');
  it('should show time remaining when locked out');
  it('should allow login after lockout expires');
  it('should clear failed attempts after successful login');
  it('should track attempts per email, not globally');
});
```

## Security Considerations

### Current Implementation

✅ **Email-Based Rate Limiting**: Tracks attempts per email address
✅ **Time-Based Expiry**: Old attempts automatically expire
✅ **IP Tracking**: Records IP for security auditing
✅ **User Agent Tracking**: Records browser/device information
✅ **Database Persistence**: Survives server restarts

### Potential Enhancements

Consider these for additional security:

1. **IP-Based Rate Limiting**: Limit attempts per IP address
2. **CAPTCHA Integration**: Require CAPTCHA after N failed attempts
3. **Email Notifications**: Notify users of multiple failed login attempts
4. **Account Locking**: Require password reset after excessive attempts
5. **Geographic Anomaly Detection**: Flag logins from unusual locations

## Maintenance

### Cleanup Old Records

The schema includes a cleanup function. You can:

1. **Manual Cleanup** (periodically):
   ```sql
   SELECT cleanup_old_login_attempts();
   ```

2. **Automated Cleanup** (recommended):
   - Set up a PostgreSQL cron job (pg_cron extension)
   - Or create a scheduled task in your application
   - Run daily to keep table size manageable

Example cleanup job:
```sql
-- Using pg_cron (if installed)
SELECT cron.schedule('cleanup-login-attempts', '0 2 * * *', 
  'SELECT cleanup_old_login_attempts();'
);
```

### Monitoring

Monitor these metrics:

- **Failed Login Rate**: Track unusual spikes
- **Lockout Frequency**: High rates may indicate attacks
- **Table Size**: Ensure cleanup is working
- **Average Time Between Attempts**: Detect automated attacks

Query examples:

```sql
-- Failed attempts in last hour
SELECT COUNT(*) 
FROM login_attempts 
WHERE is_successful = FALSE 
  AND attempt_time > NOW() - INTERVAL '1 hour';

-- Most targeted emails
SELECT email, COUNT(*) as attempts 
FROM login_attempts 
WHERE is_successful = FALSE 
  AND attempt_time > NOW() - INTERVAL '24 hours'
GROUP BY email 
ORDER BY attempts DESC 
LIMIT 10;

-- Table size
SELECT pg_size_pretty(pg_total_relation_size('login_attempts'));
```

## Troubleshooting

### Issue: Users getting locked out too quickly

**Solution**: Increase `MAX_LOGIN_ATTEMPTS` in environment variables

### Issue: Lockout not working

**Check**:
1. Database table exists: `SELECT * FROM login_attempts LIMIT 1;`
2. Environment variables are set correctly
3. Middleware is applied to login route
4. Server was restarted after .env changes

### Issue: Failed attempts not clearing after successful login

**Check**:
1. `clearFailedAttempts` is being called in controller
2. Database connection is working
3. Email format matches (case-insensitive)

### Issue: Rate limit persists after lockout expires

**Solution**: 
1. Check system clock synchronization
2. Verify `LOGIN_LOCKOUT_MINUTES` is set correctly
3. Check if database timezone matches server timezone

## Production Recommendations

1. **Set appropriate lockout duration**: 30 minutes minimum
2. **Enable automated cleanup**: Schedule daily cleanup of old attempts
3. **Monitor metrics**: Set up alerts for unusual patterns
4. **Log security events**: Log all lockout events for security auditing
5. **Consider IP limiting**: Add IP-based rate limiting for additional security
6. **Email notifications**: Notify users of lockouts
7. **Regular reviews**: Review attack patterns monthly

## Code Quality

This implementation follows best practices:

- ✅ Separation of concerns (middleware, controller, database)
- ✅ Environment-based configuration
- ✅ Comprehensive error handling
- ✅ Clear, descriptive variable names
- ✅ Detailed comments and documentation
- ✅ Database indexing for performance
- ✅ User-friendly error messages
- ✅ Extensible architecture

## Support

For issues or questions:
1. Check the troubleshooting section
2. Review server logs for detailed error messages
3. Verify database schema and data
4. Test with different environment configurations

---

**Version**: 1.0.0  
**Last Updated**: September 30, 2025  
**Status**: Production Ready ✅
