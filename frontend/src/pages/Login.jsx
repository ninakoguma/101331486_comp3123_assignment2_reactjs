import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axiosClient';

export default function Login() {
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // basic check before sending request
    if (!identifier.trim() || !password) {
      setError('enter your email/username and password');
      return;
    }

    // backend takes email or username
    const payload = identifier.includes('@')
      ? { email: identifier.trim(), password }
      : { username: identifier.trim(), password };

    try {
      setLoading(true);
      const res = await api.post('/api/v1/user/login', payload);
      const token = res.data.jwt_token || res.data.token;

      if (!token) {
        setError('logged in but got no token back');
        return;
      }

      localStorage.setItem('token', token);
      navigate('/employees', { replace: true });
    } catch (err) {
      setError(err.message || 'login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '400px', margin: '3rem auto', padding: '1.5rem' }}>
      <h2>login</h2>

      {error && (
        <div role="alert" style={{ color: '#b91c1c', background: '#fee2e2', padding: '0.75rem', borderRadius: '6px', marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div style={{ marginBottom: '1rem' }}>
          <label htmlFor="identifier" style={{ display: 'block', marginBottom: '0.25rem' }}>
            email or username
          </label>
          <input
            id="identifier"
            type="text"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="email or username"
            style={{ width: '100%', padding: '0.5rem' }}
          />
        </div>

        <div style={{ marginBottom: '1rem' }}>
          <label htmlFor="password" style={{ display: 'block', marginBottom: '0.25rem' }}>
            password
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="password"
            style={{ width: '100%', padding: '0.5rem' }}
          />
        </div>

        <button type="submit" disabled={loading} style={{ width: '100%', padding: '0.6rem' }}>
          {loading ? 'logging in...' : 'login'}
        </button>
      </form>

      <p style={{ marginTop: '1rem' }}>
        need an account? <Link to="/signup">sign up</Link>
      </p>
    </div>
  );
}