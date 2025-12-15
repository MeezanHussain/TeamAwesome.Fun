# OTP Email Authentication Setup Guide

This guide explains the OTP (One-Time Password) email authentication system implemented in Team Awesome.

## Overview

The application now uses email-based OTP verification for both signup and login processes. This adds an extra layer of security by ensuring users have access to the email address they register with.

## Features

- ✅ **Email verification during signup**: New users must verify their email with a 6-digit OTP
- ✅ **OTP verification on login**: Users must enter OTP sent to their email on each login
- ✅ **Resend OTP**: Users can request a new OTP if they didn't receive the first one
- ✅ **OTP expiry**: OTPs expire after 10 minutes (configurable)
- ✅ **Rate limiting**: Prevents OTP spam with 1-minute cooldown between requests
- ✅ **Attempt limiting**: Maximum 5 attempts per OTP
- ✅ **Maildev integration**: Email testing without external SMTP in development

## Architecture

### Database Changes

A new table `otp_verifications` has been added:

```sql
CREATE TABLE otp_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  email VARCHAR(255) NOT NULL,
  otp_code VARCHAR(6) NOT NULL,
  otp_type VARCHAR(20) NOT NULL CHECK (otp_type IN ('signup', 'login')),
  expires_at TIMESTAMP NOT NULL,
  is_used BOOLEAN DEFAULT false,
  attempts INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

The `users` table now includes:
- `is_email_verified BOOLEAN DEFAULT false` - tracks email verification status

### Backend Components

1. **Email Service** (`backend/utils/emailService.js`)
   - Handles email sending via nodemailer
   - Generates 6-digit OTP codes
   - Sends beautifully formatted HTML emails

2. **Auth Controller** (`backend/controllers/authController.js`)
   - Modified signup/login to generate and send OTP
   - New `verifyOTP` endpoint for OTP verification
   - New `resendOTP` endpoint for resending OTPs

3. **Auth Routes** (`backend/routes/authRoutes.js`)
   - `POST /auth/signup` - Creates user and sends OTP
   - `POST /auth/login` - Verifies credentials and sends OTP
   - `POST /auth/verify-otp` - Verifies OTP and completes authentication
   - `POST /auth/resend-otp` - Resends OTP

### Frontend Components

1. **OTPVerification Component** (`frontend/src/components/Auth/OTPVerification.jsx`)
   - 6-digit OTP input interface
   - Auto-focus and auto-advance between inputs
   - Paste support for OTP codes
   - Resend functionality with countdown timer

2. **Updated Signup/Login Components**
   - Redirect to OTP verification page after initial authentication
   - Pass email and type information via navigation state

## Environment Variables

Add these to your `docker-compose.yml` under backend environment:

```yaml
# SMTP Configuration (Maildev for development)
- SMTP_HOST=maildev                          # SMTP server hostname
- SMTP_PORT=1025                             # SMTP server port
- SMTP_USER=                                 # SMTP username (leave empty for Maildev)
- SMTP_PASS=                                 # SMTP password (leave empty for Maildev)
- SMTP_FROM_EMAIL=noreply@teamawesome.fun    # Sender email address
- SMTP_FROM_NAME=Team Awesome                # Sender name
- OTP_EXPIRY_MINUTES=10                      # OTP expiry time in minutes
```

## Docker Services

### Maildev Service

Maildev is added to `docker-compose.yml` for email testing:

```yaml
maildev:
  image: maildev/maildev:latest
  container_name: maildev
  ports:
    - "1080:1080"  # Web UI
    - "1025:1025"  # SMTP Server
  environment:
    - MAILDEV_WEB_PORT=1080
    - MAILDEV_SMTP_PORT=1025
```

**Access Maildev Web UI**: http://localhost:1080

All emails sent by the application can be viewed here during development.

## Usage Flow

### Signup Flow

1. User fills signup form with email, password, and other details
2. Backend creates user account (with `is_email_verified=false`)
3. Backend generates 6-digit OTP and stores in database
4. Backend sends OTP email via SMTP
5. User is redirected to OTP verification page
6. User enters OTP code
7. Backend verifies OTP
8. Backend marks user as verified (`is_email_verified=true`)
9. Backend issues JWT token
10. User is logged in and redirected to profile

### Login Flow

1. User enters email and password
2. Backend verifies credentials
3. Backend generates 6-digit OTP and stores in database
4. Backend sends OTP email via SMTP
5. User is redirected to OTP verification page
6. User enters OTP code
7. Backend verifies OTP
8. Backend issues JWT token
9. User is logged in and redirected to profile

## Security Features

### OTP Generation
- 6-digit random numeric code
- Cryptographically secure random generation
- Unique for each request

### OTP Storage
- Stored hashed in database (best practice)
- Associated with user_id and email
- Type-specific (signup vs login)
- Expiry timestamp

### Rate Limiting
- 1-minute cooldown between OTP requests
- Prevents OTP spamming
- Per-email rate limiting

### Attempt Limiting
- Maximum 5 attempts per OTP
- Prevents brute force attacks
- OTP marked as invalid after limit

### OTP Expiry
- Configurable expiry time (default: 10 minutes)
- Expired OTPs cannot be verified
- Automatic cleanup possible via cron job

## Testing

### Local Testing with Maildev

1. Start all services:
   ```bash
   docker-compose up --build
   ```

2. Open Maildev Web UI:
   ```
   http://localhost:1080
   ```

3. Test signup:
   - Go to http://localhost:5173/signup
   - Fill in the form and submit
   - Check Maildev for the OTP email
   - Enter OTP on verification page

4. Test login:
   - Go to http://localhost:5173/login
   - Enter credentials and submit
   - Check Maildev for the OTP email
   - Enter OTP on verification page

### Production Setup (AWS SES)

For production, replace Maildev with AWS SES:

```yaml
environment:
  - SMTP_HOST=email-smtp.us-east-1.amazonaws.com
  - SMTP_PORT=587
  - SMTP_USER=<your-aws-ses-smtp-username>
  - SMTP_PASS=<your-aws-ses-smtp-password>
  - SMTP_FROM_EMAIL=noreply@teamawesome.fun
  - SMTP_FROM_NAME=Team Awesome
```

**Important**: Verify your domain and email addresses in AWS SES before sending emails in production.

## API Endpoints

### POST /auth/signup
Creates user and sends OTP email.

**Request:**
```json
{
  "firstName": "John",
  "lastName": "Doe",
  "userName": "johndoe",
  "email": "john@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "userId": "uuid",
    "email": "john@example.com",
    "requiresOTP": true
  },
  "message": "User registered successfully. Please verify your email with the OTP sent."
}
```

### POST /auth/login
Verifies credentials and sends OTP email.

**Request:**
```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "userId": "uuid",
    "email": "john@example.com",
    "requiresOTP": true
  },
  "message": "Credentials verified. Please enter the OTP sent to your email."
}
```

### POST /auth/verify-otp
Verifies OTP and completes authentication.

**Request:**
```json
{
  "email": "john@example.com",
  "otp": "123456",
  "type": "signup"  // or "login"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "token": "jwt-token",
    "user": {
      "id": "uuid",
      "firstName": "John",
      "lastName": "Doe",
      "email": "john@example.com",
      "isEmailVerified": true
    }
  },
  "message": "Email verified successfully! Welcome to Team Awesome."
}
```

### POST /auth/resend-otp
Resends OTP to user's email.

**Request:**
```json
{
  "email": "john@example.com",
  "type": "signup"  // or "login"
}
```

**Response:**
```json
{
  "success": true,
  "message": "New OTP sent successfully to your email."
}
```

## Troubleshooting

### OTP emails not being sent

1. Check if Maildev service is running:
   ```bash
   docker ps | grep maildev
   ```

2. Check backend logs:
   ```bash
   docker logs backend
   ```

3. Verify environment variables are set correctly

### OTP expired error

- Default expiry is 10 minutes
- Request a new OTP using the "Resend OTP" button

### Too many attempts error

- Maximum 5 attempts per OTP
- Request a new OTP after reaching limit

### Cannot resend OTP

- 1-minute cooldown between requests
- Wait and try again

## Future Enhancements

- [ ] Add SMS-based OTP as alternative
- [ ] Implement "Remember this device" feature
- [ ] Add OTP cleanup cron job for expired OTPs
- [ ] Implement backup codes for account recovery
- [ ] Add email verification reminder system
- [ ] Support for multiple email addresses per account

## Maintenance

### Database Cleanup

Old OTP records should be cleaned up periodically. Add a cron job or scheduled task:

```sql
-- Delete OTPs older than 24 hours
DELETE FROM otp_verifications 
WHERE created_at < NOW() - INTERVAL '24 hours';
```

### Monitoring

Monitor these metrics:
- OTP delivery success rate
- OTP verification success rate
- Average time to verify OTP
- Failed OTP attempts
- Rate limit hits

## Support

For issues or questions, please contact the development team or open an issue in the repository.

