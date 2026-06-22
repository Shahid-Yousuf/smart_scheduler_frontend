import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { registerUser, clearAuthError } from '../features/auth/authSlice';
import Button from '../components/Button';
import Toast from '../components/Toast';
import './LoginPage.css'; // Reuse container & card formatting

const RegisterPage = () => {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [toastError, setToastError] = useState(null);

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { isLoading, error, isAuthenticated } = useSelector((state) => state.auth);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/slots');
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (error) {
      setToastError(error);
      dispatch(clearAuthError());
    }
  }, [error, dispatch]);

  const handleSubmit = (e) => {
    e.preventDefault();

    // Field validations
    if (!firstName || !lastName || !email || !password || !confirmPassword) {
      setToastError('All fields are required.');
      return;
    }

    if (password.length < 6) {
      setToastError('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setToastError('Passwords do not match.');
      return;
    }

    dispatch(
      registerUser({
        firstName,
        lastName,
        email,
        password,
      })
    );
  };

  return (
    <div className="auth-page-container">
      {toastError && (
        <Toast
          message={toastError}
          type="error"
          onClose={() => setToastError(null)}
        />
      )}

      <div className="auth-card">
        <div className="auth-card-header">
          <h2 className="auth-title">Create Account</h2>
          <p className="auth-subtitle">Join us to book your appointment slots</p>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          <div style={{ display: 'flex', gap: '12px' }}>
            <div className="form-group" style={{ flex: 1 }}>
              <label htmlFor="firstName">First Name</label>
              <input
                type="text"
                id="firstName"
                placeholder="John"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                disabled={isLoading}
                required
              />
            </div>
            <div className="form-group" style={{ flex: 1 }}>
              <label htmlFor="lastName">Last Name</label>
              <input
                type="text"
                id="lastName"
                placeholder="Doe"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                disabled={isLoading}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              type="email"
              id="email"
              placeholder="john.doe@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoading}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              placeholder="•••••••• (Min 6 chars)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isLoading}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="confirmPassword">Confirm Password</label>
            <input
              type="password"
              id="confirmPassword"
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={isLoading}
              required
            />
          </div>

          <Button
            type="submit"
            variant="primary"
            className="auth-submit-btn"
            isLoading={isLoading}
          >
            Sign Up
          </Button>
        </form>

        <div className="auth-card-footer">
          Already have an account? <Link to="/login">Sign in instead</Link>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
