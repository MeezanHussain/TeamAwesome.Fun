import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import api from '../../../utils/api';
import styles from './Auth.module.css';

const OTPVerification = () => {
    const [otp, setOtp] = useState(['', '', '', '', '', '']);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isResending, setIsResending] = useState(false);
    const [countdown, setCountdown] = useState(0);
    const navigate = useNavigate();
    const location = useLocation();

    const { email, type, userId } = location.state || {};

    useEffect(() => {
        // Redirect if no email or type provided
        if (!email || !type) {
            navigate(type === 'login' ? '/login' : '/signup');
        }
    }, [email, type, navigate]);

    useEffect(() => {
        // Countdown timer for resend button
        if (countdown > 0) {
            const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
            return () => clearTimeout(timer);
        }
    }, [countdown]);

    const handleChange = (index, value) => {
        // Only allow numbers
        if (value && !/^\d$/.test(value)) return;

        const newOtp = [...otp];
        newOtp[index] = value;
        setOtp(newOtp);

        // Auto-focus next input
        if (value && index < 5) {
            const nextInput = document.getElementById(`otp-${index + 1}`);
            if (nextInput) nextInput.focus();
        }
    };

    const handleKeyDown = (index, e) => {
        // Handle backspace
        if (e.key === 'Backspace' && !otp[index] && index > 0) {
            const prevInput = document.getElementById(`otp-${index - 1}`);
            if (prevInput) prevInput.focus();
        }
    };

    const handlePaste = (e) => {
        e.preventDefault();
        const pastedData = e.clipboardData.getData('text').slice(0, 6);
        
        if (!/^\d+$/.test(pastedData)) return;

        const newOtp = [...otp];
        for (let i = 0; i < pastedData.length; i++) {
            newOtp[i] = pastedData[i];
        }
        setOtp(newOtp);

        // Focus last filled input
        const lastIndex = Math.min(pastedData.length, 5);
        const lastInput = document.getElementById(`otp-${lastIndex}`);
        if (lastInput) lastInput.focus();
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');
        setSuccess('');

        const otpCode = otp.join('');

        if (otpCode.length !== 6) {
            setError('Please enter the complete 6-digit OTP');
            setIsLoading(false);
            return;
        }

        try {
            const response = await api.post('/auth/verify-otp', {
                email,
                otp: otpCode,
                type
            });

            if (response.data.success) {
                setSuccess(response.data.message);
                // Token is automatically stored by the api.js interceptor
                setTimeout(() => {
                    navigate('/profile');
                }, 1500);
            }
        } catch (err) {
            if (err.response && err.response.data.error) {
                setError(err.response.data.error.message || 'Verification failed');
            } else {
                setError('An unexpected error occurred');
            }
        } finally {
            setIsLoading(false);
        }
    };

    const handleResend = async () => {
        setIsResending(true);
        setError('');
        setSuccess('');

        try {
            const response = await api.post('/auth/resend-otp', {
                email,
                type
            });

            if (response.data.success) {
                setSuccess('New OTP sent to your email');
                setCountdown(60); // 60 seconds cooldown
                setOtp(['', '', '', '', '', '']); // Clear inputs
            }
        } catch (err) {
            if (err.response && err.response.data.error) {
                setError(err.response.data.error.message || 'Failed to resend OTP');
            } else {
                setError('An unexpected error occurred');
            }
        } finally {
            setIsResending(false);
        }
    };

    if (!email || !type) {
        return null;
    }

    return (
        <div className={styles.container}>
            <div className={styles.card}>
                <h1 className={styles.title}>Verify Your Email</h1>
                <p className={styles.subtitle}>
                    We've sent a 6-digit verification code to<br />
                    <strong>{email}</strong>
                </p>
                
                <form onSubmit={handleSubmit}>
                    <div className={styles.otpContainer}>
                        {otp.map((digit, index) => (
                            <input
                                key={index}
                                id={`otp-${index}`}
                                type="text"
                                maxLength="1"
                                value={digit}
                                onChange={(e) => handleChange(index, e.target.value)}
                                onKeyDown={(e) => handleKeyDown(index, e)}
                                onPaste={handlePaste}
                                className={styles.otpInput}
                                autoFocus={index === 0}
                            />
                        ))}
                    </div>
                    
                    {error && <div className={styles.error}>{error}</div>}
                    {success && <div className={styles.success}>{success}</div>}
                    
                    <button 
                        type="submit" 
                        className={styles.button}
                        disabled={isLoading || otp.join('').length !== 6}
                    >
                        {isLoading ? 'Verifying...' : 'Verify OTP'}
                    </button>
                </form>
                
                <div className={styles.resendContainer}>
                    <p className={styles.resendText}>
                        Didn't receive the code?{' '}
                        {countdown > 0 ? (
                            <span className={styles.countdown}>
                                Resend in {countdown}s
                            </span>
                        ) : (
                            <button
                                onClick={handleResend}
                                className={styles.resendButton}
                                disabled={isResending}
                            >
                                {isResending ? 'Sending...' : 'Resend OTP'}
                            </button>
                        )}
                    </p>
                </div>
                
                <p className={styles.toggleText}>
                    <span 
                        className={styles.toggleLink} 
                        onClick={() => navigate(type === 'login' ? '/login' : '/signup')}
                    >
                        ← Back to {type === 'login' ? 'Login' : 'Signup'}
                    </span>
                </p>
            </div>
        </div>
    );
};

export default OTPVerification;
