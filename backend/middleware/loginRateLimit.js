const db = require('../db/db');

const schema = process.env.NODE_ENV === 'production' 
    ? process.env.DB_SCHEMA 
    : (process.env.DEV_SCHEMA || 'public');

// Configuration from environment variables with defaults
const MAX_FAILED_ATTEMPTS = parseInt(process.env.MAX_LOGIN_ATTEMPTS || '3');
const LOCKOUT_DURATION_MINUTES = parseInt(process.env.LOGIN_LOCKOUT_MINUTES || '1');

/**
 * Middleware to check if user is rate limited due to too many failed login attempts
 * This should be applied BEFORE credential validation
 */
const checkLoginRateLimit = async (req, res, next) => {
    try {
        const { email } = req.body;

        if (!email) {
            const error = new Error('Email is required');
            error.status = 400;
            error.code = 'MISSING_EMAIL';
            return next(error);
        }

        // Query recent failed attempts within the lockout window
        const query = `
            SELECT COUNT(*) as failed_count, MAX(attempt_time) as last_attempt
            FROM ${schema}.login_attempts
            WHERE email = $1 
                AND is_successful = FALSE 
                AND attempt_time > NOW() - INTERVAL '${LOCKOUT_DURATION_MINUTES} minutes'
        `;
        
        const result = await db.query(query, [email.toLowerCase()]);
        const { failed_count, last_attempt } = result.rows[0];

        // Check if user has exceeded max attempts
        if (parseInt(failed_count) >= MAX_FAILED_ATTEMPTS) {
            // Calculate time remaining
            const lockoutEndTime = new Date(last_attempt);
            lockoutEndTime.setMinutes(lockoutEndTime.getMinutes() + LOCKOUT_DURATION_MINUTES);
            const now = new Date();
            const remainingSeconds = Math.ceil((lockoutEndTime - now) / 1000);

            if (remainingSeconds > 0) {
                const error = new Error(
                    `Too many invalid login attempts. Please try again after ${remainingSeconds} seconds.`
                );
                error.status = 429;
                error.code = 'TOO_MANY_ATTEMPTS';
                error.remainingSeconds = remainingSeconds;
                error.lockoutDurationMinutes = LOCKOUT_DURATION_MINUTES;
                return next(error);
            }
        }

        // User is not rate limited, continue
        next();
    } catch (error) {
        console.error('Rate limit check error:', error);
        // Don't block login on rate limit check errors
        next();
    }
};

/**
 * Record a login attempt in the database
 * @param {string} email - User's email
 * @param {boolean} isSuccessful - Whether login was successful
 * @param {object} req - Express request object (for IP and user agent)
 */
const recordLoginAttempt = async (email, isSuccessful, req = null) => {
    try {
        const ipAddress = req ? (req.ip || req.connection.remoteAddress) : null;
        const userAgent = req ? req.get('user-agent') : null;

        const query = `
            INSERT INTO ${schema}.login_attempts 
                (email, is_successful, ip_address, user_agent)
            VALUES ($1, $2, $3, $4)
            RETURNING id
        `;
        
        await db.query(query, [
            email.toLowerCase(), 
            isSuccessful, 
            ipAddress, 
            userAgent
        ]);
    } catch (error) {
        // Log error but don't throw - recording attempts should not block login flow
        console.error('Error recording login attempt:', error);
    }
};

/**
 * Clear failed login attempts for a user (called after successful login)
 * @param {string} email - User's email
 */
const clearFailedAttempts = async (email) => {
    try {
        const query = `
            DELETE FROM ${schema}.login_attempts
            WHERE email = $1 AND is_successful = FALSE
        `;
        
        await db.query(query, [email.toLowerCase()]);
    } catch (error) {
        console.error('Error clearing failed attempts:', error);
    }
};

/**
 * Get count of remaining login attempts before lockout
 * @param {string} email - User's email
 * @returns {number} Number of attempts remaining
 */
const getRemainingAttempts = async (email) => {
    try {
        const query = `
            SELECT COUNT(*) as failed_count
            FROM ${schema}.login_attempts
            WHERE email = $1 
                AND is_successful = FALSE 
                AND attempt_time > NOW() - INTERVAL '${LOCKOUT_DURATION_MINUTES} minutes'
        `;
        
        const result = await db.query(query, [email.toLowerCase()]);
        const failedCount = parseInt(result.rows[0].failed_count);
        
        return Math.max(0, MAX_FAILED_ATTEMPTS - failedCount);
    } catch (error) {
        console.error('Error getting remaining attempts:', error);
        return MAX_FAILED_ATTEMPTS;
    }
};

module.exports = {
    checkLoginRateLimit,
    recordLoginAttempt,
    clearFailedAttempts,
    getRemainingAttempts,
    MAX_FAILED_ATTEMPTS,
    LOCKOUT_DURATION_MINUTES
};
