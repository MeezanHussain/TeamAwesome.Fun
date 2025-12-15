const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const db = require("../db/db");
const { generateOTP, sendOTPEmail } = require("../utils/emailService");
const { 
    recordLoginAttempt, 
    clearFailedAttempts,
    getRemainingAttempts 
} = require("../middleware/loginRateLimit");

const schema = process.env.NODE_ENV == 'production' ? process.env.DB_SCHEMA : (process.env.DEV_SCHEMA || 'public');

// User signup - Step 1: Create user and send OTP
exports.signup = async (req, res, next) => {
    try {
        const { firstName, lastName, userName, email, password } = req.body;

        // Check if user already exists
        const existingUserQuery = `SELECT id FROM ${schema}.users WHERE email = $1`;
        const existingUser = await db.query(existingUserQuery, [email]);

        if (existingUser.rows.length > 0) {
            const error = new Error("Email already in use");
            error.status = 400;
            error.code = "EMAIL_IN_USE";
            return next(error);
        }

        // Hash password
        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        // Insert new user with is_email_verified = false
        const insertUserQuery = `
      INSERT INTO ${schema}.users (id, first_name, last_name, user_name, email, password, is_email_verified)
                VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, false)
                RETURNING id, first_name, last_name, user_name, email
    `;
        const newUser = await db.query(insertUserQuery, [
            firstName,
            lastName,
            userName,
            email,
            hashedPassword,
        ]);

        const userId = newUser.rows[0].id;

        // Generate OTP
        const otp = generateOTP();
        const expiryMinutes = parseInt(process.env.OTP_EXPIRY_MINUTES || '10');
        const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000);

        // Store OTP in database
        const insertOTPQuery = `
            INSERT INTO ${schema}.otp_verifications (user_id, email, otp_code, otp_type, expires_at)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING id
        `;
        await db.query(insertOTPQuery, [userId, email, otp, 'signup', expiresAt]);

        // Send OTP email
        try {
            await sendOTPEmail(email, otp, 'signup', firstName);
        } catch (emailError) {
            console.error('Failed to send OTP email:', emailError);
            // Continue even if email fails - OTP is still in database
        }

        return res.status(201).json({
            success: true,
            data: {
                userId: userId,
                email: email,
                requiresOTP: true,
            },
            message: "User registered successfully. Please verify your email with the OTP sent.",
        });
    } catch (error) {
        console.error("Signup error:", error);
        next(error);
    }
};

// User login - Step 1: Verify credentials and send OTP
exports.login = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        // Find user by email
        const userQuery = `SELECT * FROM ${schema}.users WHERE email = $1`;
        const userResult = await db.query(userQuery, [email]);

        if (userResult.rows.length === 0) {
            // Record failed attempt
            await recordLoginAttempt(email, false, req);
            
            // Get remaining attempts for error message
            const remaining = await getRemainingAttempts(email);
            
            const error = new Error("Invalid credentials");
            error.status = 401;
            error.code = "INVALID_CREDENTIALS";
            error.remainingAttempts = remaining;
            return next(error);
        }

        const user = userResult.rows[0];

        // Verify password
        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            // Record failed attempt
            await recordLoginAttempt(email, false, req);
            
            // Get remaining attempts for error message
            const remaining = await getRemainingAttempts(email);
            
            const error = new Error("Invalid credentials");
            error.status = 401;
            error.code = "INVALID_CREDENTIALS";
            error.remainingAttempts = remaining;
            return next(error);
        }

        // Credentials are valid - record successful attempt and clear failed ones
        await recordLoginAttempt(email, true, req);
        await clearFailedAttempts(email);

        // Generate OTP
        const otp = generateOTP();
        const expiryMinutes = parseInt(process.env.OTP_EXPIRY_MINUTES || '10');
        const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000);

        // Store OTP in database
        const insertOTPQuery = `
            INSERT INTO ${schema}.otp_verifications (user_id, email, otp_code, otp_type, expires_at)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING id
        `;
        await db.query(insertOTPQuery, [user.id, email, otp, 'login', expiresAt]);

        // Send OTP email
        try {
            await sendOTPEmail(email, otp, 'login', user.first_name);
        } catch (emailError) {
            console.error('Failed to send OTP email:', emailError);
            // Continue even if email fails - OTP is still in database
        }

        return res.status(200).json({
            success: true,
            data: {
                userId: user.id,
                email: email,
                requiresOTP: true,
            },
            message: "Credentials verified. Please enter the OTP sent to your email.",
        });
    } catch (error) {
        console.error("Login error:", error);
        next(error);
    }
};

// Verify OTP - Step 2: For both signup and login
exports.verifyOTP = async (req, res, next) => {
    try {
        const { email, otp, type } = req.body;

        if (!email || !otp || !type) {
            const error = new Error("Email, OTP, and type are required");
            error.status = 400;
            error.code = "MISSING_FIELDS";
            return next(error);
        }

        // Find the most recent unused OTP for this email and type
        const otpQuery = `
            SELECT * FROM ${schema}.otp_verifications 
            WHERE email = $1 AND otp_type = $2 AND is_used = false 
            ORDER BY created_at DESC 
            LIMIT 1
        `;
        const otpResult = await db.query(otpQuery, [email, type]);

        if (otpResult.rows.length === 0) {
            const error = new Error("No valid OTP found");
            error.status = 400;
            error.code = "INVALID_OTP";
            return next(error);
        }

        const otpRecord = otpResult.rows[0];

        // Check if OTP has expired
        if (new Date() > new Date(otpRecord.expires_at)) {
            const error = new Error("OTP has expired. Please request a new one.");
            error.status = 400;
            error.code = "OTP_EXPIRED";
            return next(error);
        }

        // Check if too many attempts
        if (otpRecord.attempts >= 5) {
            const error = new Error("Too many failed attempts. Please request a new OTP.");
            error.status = 400;
            error.code = "TOO_MANY_ATTEMPTS";
            return next(error);
        }

        // Verify OTP code
        if (otpRecord.otp_code !== otp) {
            // Increment attempts
            const updateAttemptsQuery = `
                UPDATE ${schema}.otp_verifications 
                SET attempts = attempts + 1 
                WHERE id = $1
            `;
            await db.query(updateAttemptsQuery, [otpRecord.id]);

            const error = new Error("Invalid OTP code");
            error.status = 400;
            error.code = "INVALID_OTP";
            return next(error);
        }

        // Mark OTP as used
        const markUsedQuery = `
            UPDATE ${schema}.otp_verifications 
            SET is_used = true 
            WHERE id = $1
        `;
        await db.query(markUsedQuery, [otpRecord.id]);

        // If signup, mark user as verified
        if (type === 'signup') {
            const updateUserQuery = `
                UPDATE ${schema}.users 
                SET is_email_verified = true 
                WHERE id = $1
            `;
            await db.query(updateUserQuery, [otpRecord.user_id]);
        }

        // Get user details
        const userQuery = `SELECT * FROM ${schema}.users WHERE id = $1`;
        const userResult = await db.query(userQuery, [otpRecord.user_id]);
        const user = userResult.rows[0];

        // Generate JWT token
        const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, {
            expiresIn: process.env.JWT_EXPIRES_IN || "7d",
        });

        return res.status(200).json({
            success: true,
            data: {
                token,
                user: {
                    id: user.id,
                    firstName: user.first_name,
                    lastName: user.last_name,
                    email: user.email,
                    isEmailVerified: user.is_email_verified,
                },
            },
            message: type === 'signup' 
                ? "Email verified successfully! Welcome to Team Awesome." 
                : "Login successful!",
        });
    } catch (error) {
        console.error("Verify OTP error:", error);
        next(error);
    }
};

// Resend OTP
exports.resendOTP = async (req, res, next) => {
    try {
        const { email, type } = req.body;

        if (!email || !type) {
            const error = new Error("Email and type are required");
            error.status = 400;
            error.code = "MISSING_FIELDS";
            return next(error);
        }

        // Find user
        const userQuery = `SELECT * FROM ${schema}.users WHERE email = $1`;
        const userResult = await db.query(userQuery, [email]);

        if (userResult.rows.length === 0) {
            const error = new Error("User not found");
            error.status = 404;
            error.code = "USER_NOT_FOUND";
            return next(error);
        }

        const user = userResult.rows[0];

        // Check if there's a recent OTP (within last minute to prevent spam)
        const recentOTPQuery = `
            SELECT * FROM ${schema}.otp_verifications 
            WHERE email = $1 AND otp_type = $2 
            AND created_at > NOW() - INTERVAL '1 minute'
            ORDER BY created_at DESC 
            LIMIT 1
        `;
        const recentOTP = await db.query(recentOTPQuery, [email, type]);

        if (recentOTP.rows.length > 0) {
            const error = new Error("Please wait at least 1 minute before requesting a new OTP");
            error.status = 429;
            error.code = "TOO_MANY_REQUESTS";
            return next(error);
        }

        // Generate new OTP
        const otp = generateOTP();
        const expiryMinutes = parseInt(process.env.OTP_EXPIRY_MINUTES || '10');
        const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000);

        // Store new OTP in database
        const insertOTPQuery = `
            INSERT INTO ${schema}.otp_verifications (user_id, email, otp_code, otp_type, expires_at)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING id
        `;
        await db.query(insertOTPQuery, [user.id, email, otp, type, expiresAt]);

        // Send OTP email
        try {
            await sendOTPEmail(email, otp, type, user.first_name);
        } catch (emailError) {
            console.error('Failed to send OTP email:', emailError);
            const error = new Error("Failed to send OTP email");
            error.status = 500;
            error.code = "EMAIL_SEND_FAILED";
            return next(error);
        }

        return res.status(200).json({
            success: true,
            message: "New OTP sent successfully to your email.",
        });
    } catch (error) {
        console.error("Resend OTP error:", error);
        next(error);
    }
};

// Get current user
exports.getCurrentUser = async (req, res, next) => {
    try {
        const userId = req.user.id;

        const userQuery = `
      SELECT id, first_name, last_name, email, bio, profile_picture_url, is_profile_public, is_email_verified, created_at 
      FROM ${schema}.users 
      WHERE id = $1
    `;
        const userResult = await db.query(userQuery, [userId]);

        if (userResult.rows.length === 0) {
            const error = new Error("User not found");
            error.status = 404;
            error.code = "USER_NOT_FOUND";
            return next(error);
        }

        const user = userResult.rows[0];

        return res.status(200).json({
            success: true,
            data: {
                user: {
                    id: user.id,
                    firstName: user.first_name,
                    lastName: user.last_name,
                    email: user.email,
                    bio: user.bio || null,
                    profilePictureUrl: user.profile_picture_url || null,
                    isProfilePublic: user.is_profile_public,
                    isEmailVerified: user.is_email_verified,
                    createdAt: user.created_at,
                },
            },
        });
    } catch (error) {
        console.error("Get current user error:", error);
        next(error);
    }
};