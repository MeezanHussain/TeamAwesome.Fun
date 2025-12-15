# Quick Start Guide - OTP Authentication

## 🚀 Getting Started

Follow these simple steps to test the new OTP email authentication feature.

## Prerequisites

- Docker and Docker Compose installed
- All services should be stopped before starting

## Step 1: Rebuild and Start Services

Since we've added new dependencies (nodemailer) and a new service (Maildev), you need to rebuild:

```bash
# Stop any running services
docker-compose down

# Remove the backend container to ensure clean build
docker-compose rm -f backend

# Rebuild and start all services
docker-compose up --build
```

Wait for all services to start. You should see:
- ✅ Backend running on http://localhost:3000
- ✅ Frontend running on http://localhost:5173
- ✅ Postgres running on http://localhost:5432
- ✅ Maildev Web UI on http://localhost:1080
- ✅ PgAdmin on http://localhost:8080

## Step 2: Install nodemailer (if needed)

If the backend container has issues with nodemailer, you can install it manually:

```bash
# Enter the backend container
docker exec -it teamawesomefun_t4-backend-1 sh

# Install nodemailer
npm install nodemailer@^6.9.8

# Exit container
exit

# Restart backend
docker-compose restart backend
```

## Step 3: Reset Database (if needed)

If you have an existing database without the new OTP table:

```bash
# Stop all services
docker-compose down -v

# Start services again (this will recreate the database)
docker-compose up --build
```

## Step 4: Test Signup Flow

1. **Open Frontend**
   ```
   http://localhost:5173/signup
   ```

2. **Fill Signup Form**
   - First Name: John
   - Last Name: Doe
   - Username: johndoe
   - Email: john@example.com
   - Password: password123

3. **Submit Form**
   - You should see "Account created! Redirecting to OTP verification..."
   - You'll be redirected to the OTP verification page

4. **Check Maildev for OTP**
   - Open http://localhost:1080
   - You should see an email with the subject "Verify Your Email - Team Awesome"
   - Open the email and copy the 6-digit OTP code

5. **Enter OTP**
   - Go back to the OTP verification page
   - Enter the 6-digit code
   - Click "Verify OTP"
   - You should be logged in and redirected to your profile!

## Step 5: Test Login Flow

1. **Logout** (if logged in)

2. **Open Login Page**
   ```
   http://localhost:5173/login
   ```

3. **Enter Credentials**
   - Email: john@example.com
   - Password: password123

4. **Submit Form**
   - You'll be redirected to the OTP verification page

5. **Check Maildev for OTP**
   - Open http://localhost:1080
   - You should see a new email with subject "Login Verification Code - Team Awesome"
   - Copy the 6-digit OTP code

6. **Enter OTP**
   - Enter the 6-digit code on the verification page
   - Click "Verify OTP"
   - You should be logged in!

## Step 6: Test Resend OTP

1. **During OTP Verification**
   - Wait for the countdown timer to finish (60 seconds)
   - Click "Resend OTP"
   - Check Maildev for the new OTP email
   - Enter the new OTP code

## Maildev Dashboard

Access the Maildev web interface to view all emails:
```
http://localhost:1080
```

Features:
- View all sent emails in real-time
- See email HTML and text versions
- Check email headers and metadata
- No emails are actually sent to external addresses

## Troubleshooting

### Issue: Backend won't start
**Solution**: Check if nodemailer is installed
```bash
docker exec -it teamawesomefun_t4-backend-1 npm list nodemailer
```

### Issue: Database error about missing table
**Solution**: Reset the database
```bash
docker-compose down -v
docker-compose up --build
```

### Issue: OTP not received in Maildev
**Solution**: 
1. Check backend logs: `docker logs teamawesomefun_t4-backend-1`
2. Verify Maildev is running: `docker ps | grep maildev`
3. Check environment variables are set correctly

### Issue: "Invalid OTP" error
**Solution**:
- Make sure you're using the latest OTP from Maildev
- OTPs expire after 10 minutes
- Maximum 5 attempts per OTP
- Request a new OTP if needed

### Issue: "Too many requests" when resending
**Solution**: Wait 60 seconds between resend requests

## Environment Variables (Already Configured)

These are already set in docker-compose.yml:
```yaml
- SMTP_HOST=maildev
- SMTP_PORT=1025
- SMTP_FROM_EMAIL=noreply@teamawesome.fun
- SMTP_FROM_NAME=Team Awesome
- OTP_EXPIRY_MINUTES=10
```

## Database Inspection

To check the OTP records in the database:

1. **Open PgAdmin**
   ```
   http://localhost:8080
   ```
   - Email: admin@teamawesome.fun
   - Password: admin123

2. **Connect to Database**
   - Add server: postgres
   - Host: postgres
   - Port: 5432
   - Database: testdb
   - Username: postgres
   - Password: password123

3. **Query OTP Table**
   ```sql
   SELECT * FROM otp_verifications ORDER BY created_at DESC;
   ```

## Testing Checklist

- [ ] Signup with OTP verification
- [ ] Login with OTP verification
- [ ] Resend OTP functionality
- [ ] OTP expiry (wait 10 minutes)
- [ ] Invalid OTP handling
- [ ] Maximum attempts (try wrong OTP 5 times)
- [ ] View emails in Maildev
- [ ] Check OTP records in database

## Production Deployment

For production, you'll need to:
1. Replace Maildev with AWS SES or another SMTP service
2. Update environment variables with production SMTP credentials
3. Ensure your domain is verified with your email service provider

See `OTP_AUTHENTICATION_SETUP.md` for detailed production setup instructions.

## Next Steps

✅ OTP authentication is now fully functional!

Consider implementing:
- Password reset with OTP
- Email change verification
- Two-factor authentication
- SMS-based OTP as alternative

## Support

If you encounter any issues, check:
1. Docker logs: `docker-compose logs backend`
2. Maildev UI: http://localhost:1080
3. Browser console for frontend errors
4. Database records in PgAdmin

Happy coding! 🎉

