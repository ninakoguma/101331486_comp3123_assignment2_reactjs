import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axiosClient';

const MAX_BYTES = 2 * 1024 * 1024; // 2 mb limit like backend
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export default function AddEmployee() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    position: '',
    salary: '',
    date_of_joining: '',
    department: ''
  });
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // clean up temporary object url
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    setError('');
    const chosen = e.target.files?.[0];
    if (!chosen) {
      setFile(null);
      setPreview('');
      return;
    }

    if (!ALLOWED_TYPES.includes(chosen.type)) {
      e.target.value = '';
      setFile(null);
      setPreview('');
      setError('only jpg, png, or webp images are allowed');
      return;
    }

    if (chosen.size > MAX_BYTES) {
      e.target.value = '';
      setFile(null);
      setPreview('');
      setError('profile picture must be 2 mb or smaller');
      return;
    }

    setFile(chosen);
    setPreview(URL.createObjectURL(chosen));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (
      !form.first_name.trim() ||
      !form.last_name.trim() ||
      !form.email.trim() ||
      !form.position.trim() ||
      !form.salary ||
      !form.date_of_joining ||
      !form.department.trim()
    ) {
      setError('please fill out all required fields');
      return;
    }

    try {
      setSubmitting(true);

      const data = new FormData();
      data.append('first_name', form.first_name.trim());
      data.append('last_name', form.last_name.trim());
      data.append('email', form.email.trim());
      data.append('position', form.position.trim());
      data.append('salary', form.salary);
      data.append('date_of_joining', form.date_of_joining);
      data.append('department', form.department.trim());

      if (file) {
        data.append('profile_picture', file);
      }

      await api.post('/api/v1/emp/employees', data, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      navigate('/employees', { replace: true });
    } catch (err) {
      setError(err.message || 'could not add employee');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: '500px', margin: '2rem auto', padding: '0 1rem' }}>
      <h2>add employee</h2>

      {error && (
        <div role="alert" style={{ background: '#fee2e2', color: '#b91c1c', padding: '0.75rem', borderRadius: '6px', marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div style={{ marginBottom: '0.75rem' }}>
          <label htmlFor="first_name">first name</label>
          <input id="first_name" name="first_name" type="text" value={form.first_name} onChange={handleChange} style={{ width: '100%', padding: '0.45rem' }} />
        </div>

        <div style={{ marginBottom: '0.75rem' }}>
          <label htmlFor="last_name">last name</label>
          <input id="last_name" name="last_name" type="text" value={form.last_name} onChange={handleChange} style={{ width: '100%', padding: '0.45rem' }} />
        </div>

        <div style={{ marginBottom: '0.75rem' }}>
          <label htmlFor="email">email</label>
          <input id="email" name="email" type="email" value={form.email} onChange={handleChange} style={{ width: '100%', padding: '0.45rem' }} />
        </div>

        <div style={{ marginBottom: '0.75rem' }}>
          <label htmlFor="position">position</label>
          <input id="position" name="position" type="text" value={form.position} onChange={handleChange} style={{ width: '100%', padding: '0.45rem' }} />
        </div>

        <div style={{ marginBottom: '0.75rem' }}>
          <label htmlFor="department">department</label>
          <input id="department" name="department" type="text" value={form.department} onChange={handleChange} style={{ width: '100%', padding: '0.45rem' }} />
        </div>

        <div style={{ marginBottom: '0.75rem' }}>
          <label htmlFor="salary">salary</label>
          <input id="salary" name="salary" type="number" value={form.salary} onChange={handleChange} style={{ width: '100%', padding: '0.45rem' }} />
        </div>

        <div style={{ marginBottom: '0.75rem' }}>
          <label htmlFor="date_of_joining">date of joining</label>
          <input id="date_of_joining" name="date_of_joining" type="date" value={form.date_of_joining} onChange={handleChange} style={{ width: '100%', padding: '0.45rem' }} />
        </div>

        <div style={{ marginBottom: '0.75rem' }}>
          <label htmlFor="profile_picture">profile picture (jpg, png, webp - max 2 mb)</label>
          <input id="profile_picture" type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFileChange} style={{ display: 'block', marginTop: '0.25rem' }} />
        </div>

        {preview && (
          <div style={{ marginBottom: '1rem' }}>
            <p style={{ margin: '0 0 0.25rem' }}>preview:</p>
            <img src={preview} alt="selected preview" style={{ width: '110px', height: '110px', objectFit: 'cover', borderRadius: '8px' }} />
          </div>
        )}

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button type="submit" disabled={submitting} style={{ padding: '0.55rem 1rem' }}>
            {submitting ? 'saving...' : 'save employee'}
          </button>
          <Link to="/employees" style={{ padding: '0.55rem 1rem', border: '1px solid #ccc', textDecoration: 'none' }}>
            cancel
          </Link>
        </div>
      </form>
    </div>
  );
}