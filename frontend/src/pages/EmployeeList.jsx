import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { getImageUrl } from '../api/axiosClient';

export default function EmployeeList() {
  const navigate = useNavigate();

  const [employees, setEmployees] = useState([]);
  const [department, setDepartment] = useState('');
  const [position, setPosition] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [banner, setBanner] = useState('');

  // fetch all owned employees or run backend search
  const loadEmployees = async (deptVal = '', posVal = '') => {
    try {
      setLoading(true);
      setError('');

      const params = {};
      if (deptVal.trim()) params.department = deptVal.trim();
      if (posVal.trim()) params.position = posVal.trim();

      const hasSearch = Object.keys(params).length > 0;
      const url = hasSearch ? '/api/v1/emp/employees/search' : '/api/v1/emp/employees';

      const res = await api.get(url, { params });
      setEmployees(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(err.message || 'could not load employees');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEmployees();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    loadEmployees(department, position);
  };

  const handleClear = () => {
    setDepartment('');
    setPosition('');
    loadEmployees('', '');
  };

  const handleDelete = async (emp) => {
    const fullName = `${emp.first_name} ${emp.last_name}`.trim();
    const ok = window.confirm(`delete ${fullName}?`);
    if (!ok) return;

    try {
      setError('');
      await api.delete('/api/v1/emp/employees', { params: { eid: emp._id } });
      setEmployees((prev) => prev.filter((item) => item._id !== emp._id));
      setBanner(`deleted ${fullName}`);
    } catch (err) {
      setError(err.message || 'could not delete employee');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login', { replace: true });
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

  return (
    <div style={{ maxWidth: '1000px', margin: '2rem auto', padding: '0 1rem' }}>
      {/* simple top bar */}
      <nav style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <h2 style={{ margin: 0 }}>employees</h2>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Link to="/employees/add" style={{ padding: '0.45rem 0.8rem', border: '1px solid #ccc', borderRadius: '6px', textDecoration: 'none' }}>
            + add employee
          </Link>
          <button type="button" onClick={handleLogout} style={{ padding: '0.45rem 0.8rem' }}>
            logout
          </button>
        </div>
      </nav>

      {/* backend search form */}
      <form onSubmit={handleSearch} style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
        <input
          type="text"
          value={department}
          onChange={(e) => setDepartment(e.target.value)}
          placeholder="search department"
          aria-label="search department"
          style={{ padding: '0.45rem', flex: '1 1 180px' }}
        />
        <input
          type="text"
          value={position}
          onChange={(e) => setPosition(e.target.value)}
          placeholder="search position"
          aria-label="search position"
          style={{ padding: '0.45rem', flex: '1 1 180px' }}
        />
        <button type="submit" style={{ padding: '0.45rem 0.9rem' }}>
          search
        </button>
        <button type="button" onClick={handleClear} style={{ padding: '0.45rem 0.9rem' }}>
          clear
        </button>
      </form>

      {banner && (
        <div style={{ background: '#dcfce7', color: '#166534', padding: '0.75rem', borderRadius: '6px', marginBottom: '1rem' }}>
          {banner}
        </div>
      )}

      {error && (
        <div role="alert" style={{ background: '#fee2e2', color: '#b91c1c', padding: '0.75rem', borderRadius: '6px', marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      {loading ? (
        <p>loading employees...</p>
      ) : employees.length === 0 ? (
        <p>no employees yet</p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ textAlign: 'left', borderBottom: '2px solid #ddd' }}>
                <th style={{ padding: '0.5rem' }}>photo</th>
                <th style={{ padding: '0.5rem' }}>name</th>
                <th style={{ padding: '0.5rem' }}>position</th>
                <th style={{ padding: '0.5rem' }}>department</th>
                <th style={{ padding: '0.5rem' }}>salary</th>
                <th style={{ padding: '0.5rem' }}>joined</th>
                <th style={{ padding: '0.5rem' }}>actions</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((emp) => {
                const imgSrc = getImageUrl(emp.profile_picture);
                return (
                  <tr key={emp._id} style={{ borderBottom: '1px solid #eee' }}>
                    <td style={{ padding: '0.5rem' }}>
                      {imgSrc ? (
                        <img
                          src={imgSrc}
                          alt={`${emp.first_name} ${emp.last_name}`}
                          style={{ width: '44px', height: '44px', objectFit: 'cover', borderRadius: '50%' }}
                        />
                      ) : (
                        <div style={{ width: '44px', height: '44px', borderRadius: '50%', background: '#e5e7eb', display: 'grid', placeItems: 'center', fontSize: '0.75rem', color: '#4b5563' }}>
                          n/a
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '0.5rem' }}>{emp.first_name} {emp.last_name}</td>
                    <td style={{ padding: '0.5rem' }}>{emp.position}</td>
                    <td style={{ padding: '0.5rem' }}>{emp.department}</td>
                    <td style={{ padding: '0.5rem' }}>{formatSalary(emp.salary)}</td>
                    <td style={{ padding: '0.5rem' }}>{formatDate(emp.date_of_joining)}</td>
                    <td style={{ padding: '0.5rem', display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      <Link to={`/employees/${emp._id}`}>view</Link>
                      <Link to={`/employees/${emp._id}/edit`}>edit</Link>
                      <button type="button" onClick={() => handleDelete(emp)}>
                        delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}