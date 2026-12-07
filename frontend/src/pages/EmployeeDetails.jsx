import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { getImageUrl } from '../api/axiosClient';

export default function EmployeeDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [emp, setEmp] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchOne = async () => {
      try {
        setLoading(true);
        setError('');
        const res = await api.get(`/api/v1/emp/employees/${id}`);
        setEmp(res.data);
      } catch (err) {
        setError(err.message || 'could not load employee');
      } finally {
        setLoading(false);
      }
    };

    fetchOne();
  }, [id]);

  const handleDelete = async () => {
    if (!emp) return;
    const ok = window.confirm(`delete ${emp.first_name} ${emp.last_name}?`);
    if (!ok) return;

    try {
      await api.delete('/api/v1/emp/employees', { params: { eid: emp._id } });
      navigate('/employees', { replace: true });
    } catch (err) {
      setError(err.message || 'could not delete employee');
    }
  };

  const formatDate = (val) => {
    if (!val) return '-';
    const d = new Date(val);
    return Number.isNaN(d.getTime()) ? '-' : d.toLocaleDateString();
  };

  const formatSalary = (val) => {
    if (val === undefined || val === null || val === '') return '-';
    return `$${Number(val).toLocaleString()}`;
  };

  const imgSrc = emp ? getImageUrl(emp.profile_picture) : '';

  return (
    <div style={{ maxWidth: '550px', margin: '2rem auto', padding: '0 1rem' }}>
      <h2>employee details</h2>

      {loading && <p>loading details...</p>}

      {error && (
        <div role="alert" style={{ background: '#fee2e2', color: '#b91c1c', padding: '0.75rem', borderRadius: '6px', marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      {!loading && emp && (
        <div style={{ border: '1px solid #ddd', borderRadius: '8px', padding: '1.25rem' }}>
          <div style={{ marginBottom: '1rem' }}>
            {imgSrc ? (
              <img
                src={imgSrc}
                alt={`${emp.first_name} ${emp.last_name}`}
                style={{ width: '130px', height: '130px', objectFit: 'cover', borderRadius: '8px' }}
              />
            ) : (
              <div style={{ width: '130px', height: '130px', borderRadius: '8px', background: '#e5e7eb', display: 'grid', placeItems: 'center', color: '#4b5563' }}>
                no picture
              </div>
            )}
          </div>

          <p><strong>name:</strong> {emp.first_name} {emp.last_name}</p>
          <p><strong>email:</strong> {emp.email}</p>
          <p><strong>position:</strong> {emp.position}</p>
          <p><strong>department:</strong> {emp.department}</p>
          <p><strong>salary:</strong> {formatSalary(emp.salary)}</p>
          <p><strong>date of joining:</strong> {formatDate(emp.date_of_joining)}</p>

          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1.25rem', flexWrap: 'wrap' }}>
            <Link to={`/employees/${emp._id}/edit`} style={{ padding: '0.45rem 0.85rem', border: '1px solid #ccc', textDecoration: 'none' }}>
              edit
            </Link>
            <button type="button" onClick={handleDelete} style={{ padding: '0.45rem 0.85rem' }}>
              delete
            </button>
            <Link to="/employees" style={{ padding: '0.45rem 0.85rem', border: '1px solid #ccc', textDecoration: 'none' }}>
              back to list
            </Link>
          </div>
        </div>
      )}

      {!loading && !emp && !error && (
        <p><Link to="/employees">back to employees</Link></p>
      )}
    </div>
  );
}