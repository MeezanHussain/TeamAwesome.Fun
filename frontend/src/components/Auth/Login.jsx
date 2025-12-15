import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../../utils/api';
import styles from './Auth.module.css';

const Login = () => {
    const [formData, setFormData] = useState({
        email: '',
        password: ''
    });
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');

        try {
            const response = await api.post('/auth/login', formData);
            if (response.data.success) {
                // Check if OTP verification is required
                if (response.data.data.requiresOTP) {
                    navigate('/verify-otp', {
                        state: {
                            email: response.data.data.email,
                            userId: response.data.data.userId,
                            type: 'login'
                        }
                    });
                } else {
                    // Fallback to old flow if OTP not enabled
                    // The token is automatically handled by the axios interceptor in api.js
                    navigate('/profile');
                }
            }
        } catch (err) {
            if (err.response && err.response.data.error) {
                const errorData = err.response.data.error;
                
                // Handle rate limit error (TOO_MANY_ATTEMPTS)
                if (errorData.code === 'TOO_MANY_ATTEMPTS') {
                    const remainingSeconds = errorData.remainingSeconds || 60;
                    const minutes = Math.floor(remainingSeconds / 60);
                    const seconds = remainingSeconds % 60;
                    
                    let timeMessage = '';
                    if (minutes > 0) {
                        timeMessage = `${minutes} minute${minutes > 1 ? 's' : ''}`;
                        if (seconds > 0) {
                            timeMessage += ` and ${seconds} second${seconds > 1 ? 's' : ''}`;
                        }
                    } else {
                        timeMessage = `${seconds} second${seconds > 1 ? 's' : ''}`;
                    }
                    
                    setError(`Too many invalid login attempts. Please try again after ${timeMessage}.`);
                } 
                // Handle invalid credentials with remaining attempts
                else if (errorData.code === 'INVALID_CREDENTIALS') {
                    const remaining = errorData.remainingAttempts;
                    if (remaining !== undefined && remaining > 0) {
                        setError(`Invalid credentials. You have ${remaining} attempt${remaining > 1 ? 's' : ''} remaining.`);
                    } else if (remaining === 0) {
                        setError('Invalid credentials. Too many failed attempts. Please wait before trying again.');
                    } else {
                        setError(errorData.message || 'Invalid credentials');
                    }
                } 
                // Handle other errors
                else {
                    setError(errorData.message || 'Login failed');
                }
            } else {
                setError('An unexpected error occurred');
            }
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className={styles.container}>
            <div className={styles.card}>
                <h1 className={styles.title}>Welcome Back</h1>
                <p className={styles.subtitle}>Log in to your account</p>
                
                <form onSubmit={handleSubmit}>
                    <div className={styles.formGroup}>
                        <label htmlFor="email" className={styles.label}>Email</label>
                        <input
                            type="email"
                            id="email"
                            name="email"
                            value={formData.email}
                            onChange={handleChange}
                            className={styles.input}
                            required
                        />
                    </div>
                    
                    <div className={styles.formGroup}>
                        <label htmlFor="password" className={styles.label}>Password</label>
                        <input
                            type="password"
                            id="password"
                            name="password"
                            value={formData.password}
                            onChange={handleChange}
                            className={styles.input}
                            required
                        />
                    </div>
                    
                    {error && <div className={styles.error}>{error}</div>}
                    
                    <button 
                        type="submit" 
                        className={styles.button}
                        disabled={isLoading}
                    >
                        {isLoading ? 'Logging In...' : 'Log In'}
                    </button>
                </form>
                
                <p className={styles.toggleText}>
                    Don't have an account?{' '}
                    <span 
                        className={styles.toggleLink} 
                        onClick={() => navigate('/signup')}
                    >
                        Sign Up
                    </span>
                </p>
            </div>
        </div>
    );
};

export default Login;