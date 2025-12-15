const nodemailer = require('nodemailer');

// Create reusable transporter
const createTransporter = () => {
    return nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'maildev',
        port: parseInt(process.env.SMTP_PORT || '1025'),
        secure: false, // true for 465, false for other ports
        auth: process.env.SMTP_USER ? {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
        } : undefined,
        tls: {
            rejectUnauthorized: false
        }
    });
};

/**
 * Send OTP email to user
 * @param {string} email - Recipient email address
 * @param {string} otp - 6-digit OTP code
 * @param {string} type - 'signup' or 'login'
 * @param {string} userName - User's name for personalization
 */
const sendOTPEmail = async (email, otp, type, userName = '') => {
    try {
        const transporter = createTransporter();
        
        const subject = type === 'signup' 
            ? 'Verify Your Email - Team Awesome' 
            : 'Login Verification Code - Team Awesome';
        
        const greeting = userName ? `Hello ${userName}` : 'Hello';
        
        const message = type === 'signup'
            ? `Thank you for signing up with Team Awesome! To complete your registration, please verify your email address using the OTP code below.`
            : `You are attempting to login to your Team Awesome account. Please use the OTP code below to verify your identity.`;

        const htmlContent = `
<!DOCTYPE html>
<html>
<head>
    <style>
        body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
        }
        .container {
            background-color: #f9f9f9;
            border-radius: 10px;
            padding: 30px;
            border: 1px solid #e0e0e0;
        }
        .header {
            text-align: center;
            margin-bottom: 30px;
        }
        .header h1 {
            color: #4a90e2;
            margin: 0;
        }
        .otp-box {
            background-color: #4a90e2;
            color: white;
            font-size: 32px;
            font-weight: bold;
            text-align: center;
            padding: 20px;
            border-radius: 8px;
            letter-spacing: 8px;
            margin: 30px 0;
        }
        .message {
            text-align: center;
            margin: 20px 0;
        }
        .warning {
            background-color: #fff3cd;
            border: 1px solid #ffc107;
            border-radius: 5px;
            padding: 15px;
            margin: 20px 0;
            font-size: 14px;
        }
        .footer {
            text-align: center;
            margin-top: 30px;
            font-size: 12px;
            color: #666;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Team Awesome</h1>
        </div>
        
        <div class="message">
            <p>${greeting},</p>
            <p>${message}</p>
        </div>
        
        <div class="otp-box">
            ${otp}
        </div>
        
        <div class="message">
            <p><strong>This code will expire in ${process.env.OTP_EXPIRY_MINUTES || 10} minutes.</strong></p>
            <p>If you didn't request this code, please ignore this email.</p>
        </div>
        
        <div class="warning">
            <strong>⚠️ Security Notice:</strong> Never share this code with anyone. Team Awesome will never ask for your OTP code via phone or email.
        </div>
        
        <div class="footer">
            <p>© ${new Date().getFullYear()} Team Awesome. All rights reserved.</p>
            <p>This is an automated email, please do not reply.</p>
        </div>
    </div>
</body>
</html>
        `;

        const textContent = `
${greeting},

${message}

Your verification code is: ${otp}

This code will expire in ${process.env.OTP_EXPIRY_MINUTES || 10} minutes.

If you didn't request this code, please ignore this email.

Security Notice: Never share this code with anyone. Team Awesome will never ask for your OTP code via phone or email.

© ${new Date().getFullYear()} Team Awesome. All rights reserved.
This is an automated email, please do not reply.
        `;

        const mailOptions = {
            from: `"${process.env.SMTP_FROM_NAME || 'Team Awesome'}" <${process.env.SMTP_FROM_EMAIL || 'noreply@teamawesome.fun'}>`,
            to: email,
            subject: subject,
            text: textContent,
            html: htmlContent,
        };

        const info = await transporter.sendMail(mailOptions);
        
        console.log('OTP Email sent successfully:', info.messageId);
        return {
            success: true,
            messageId: info.messageId
        };
    } catch (error) {
        console.error('Error sending OTP email:', error);
        throw new Error('Failed to send verification email');
    }
};

/**
 * Generate a 6-digit OTP code
 * @returns {string} 6-digit OTP
 */
const generateOTP = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
};

module.exports = {
    sendOTPEmail,
    generateOTP,
};

