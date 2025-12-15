const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const auth = require('../middleware/auth');
const validateEmail = require('../middleware/validateEmail');
const validatePassword = require('../middleware/validatePassword');
const { checkLoginRateLimit } = require('../middleware/loginRateLimit');

// Signup route - Step 1: Create user and send OTP
router.post('/signup', validateEmail, validatePassword, authController.signup);

// Login route - Step 1: Verify credentials and send OTP
// checkLoginRateLimit middleware runs BEFORE controller to block rate-limited users
router.post('/login', checkLoginRateLimit, authController.login);

// Verify OTP route - Step 2: Verify OTP and complete signup/login
router.post('/verify-otp', authController.verifyOTP);

// Resend OTP route
router.post('/resend-otp', authController.resendOTP);

// Get current user route (protected)
router.get('/me', auth, authController.getCurrentUser);

module.exports = router;