import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api, { errorMessage } from '../services/api';
import { ChangePasswordForm } from './CandidateProfilePage';

const FIELDS = [
  ['name', 'Company name', { required: true, maxLength: 120 }],
  ['website', 'Website', { type: 'url', placeholder: 'https://…', maxLength: 500 }],
  ['location', 'Headquarters', { maxLength: 100 }],
  ['industry', 'Industry', { maxLength: 100 }],
  ['size', 'Company size', { maxLength: 40, placeholder: '11-50' }],
];

export default function CompanyProfilePage() {
  const { user, setUser } = useAuth();
  const [company, setCompany] = useState({ ...user.company });
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);

  const change = (e) => setCompany({ ...company, [e.target.name]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setStatus(null);
    setBusy(true);
    try {
      const { data } = await api.put('/auth/profile', { company });
      setUser(data.user);
      setStatus({ ok: true, text: 'Company profile saved' });
    } catch (err) {
      setStatus({ ok: false, text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page !max-w-2xl">
      <form onSubmit={save} className="card space-y-4">
        <h1 className="text-2xl font-bold">Company profile</h1>
        {FIELDS.map(([key, label, props]) => (
          <div key={key}>
            <label className="label" htmlFor={key}>{label}</label>
            <input id={key} name={key} className="input" value={company[key] || ''} onChange={change} {...props} />
          </div>
        ))}
        <div>
          <label className="label" htmlFor="description">About the company</label>
          <textarea id="description" name="description" rows="5" maxLength="3000" className="input" value={company.description || ''} onChange={change} />
        </div>
        {status && <p role="status" className={status.ok ? 'alert-success' : 'alert-error'}>{status.text}</p>}
        <button type="submit" className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
      </form>
      <ChangePasswordForm />
    </div>
  );
}
