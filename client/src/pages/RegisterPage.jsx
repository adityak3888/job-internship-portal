import { useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { homeFor, useAuth } from '../context/AuthContext';
import { errorMessage } from '../services/api';

export default function RegisterPage() {
  const { user, register } = useAuth();
  const [params] = useSearchParams();
  const [form, setForm] = useState({
    name: '', email: '', password: '', companyName: '',
    role: params.get('role') === 'employer' ? 'employer' : 'candidate',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={homeFor(user.role)} replace />;

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await register(form);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  const field = (name, label, props) => (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      <input id={name} name={name} required className="input" value={form[name]} onChange={change} {...props} />
    </div>
  );

  return (
    <div className="page !max-w-md">
      <form onSubmit={submit} className="card space-y-4">
        <h1 className="text-2xl font-bold">Create your account</h1>
        {error && <p role="alert" className="alert-error">{error}</p>}
        <div className="grid grid-cols-2 gap-2">
          {[['candidate', 'I want a job'], ['employer', 'I am hiring']].map(([value, label]) => (
            <button key={value} type="button" aria-pressed={form.role === value} onClick={() => setForm({ ...form, role: value })} className={form.role === value ? 'btn-primary' : 'btn-outline'}>
              {label}
            </button>
          ))}
        </div>
        {field('name', 'Full name', { autoComplete: 'name', maxLength: 80 })}
        {form.role === 'employer' && field('companyName', 'Company name', { maxLength: 120 })}
        {field('email', 'Email', { type: 'email', autoComplete: 'email' })}
        {field('password', 'Password (8 characters or more)', { type: 'password', autoComplete: 'new-password', minLength: 8, maxLength: 72 })}
        <button type="submit" className="btn-primary w-full" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
        <p className="text-sm">Already registered? <Link to="/login" className="font-semibold text-brand-700">Log in</Link></p>
      </form>
    </div>
  );
}
