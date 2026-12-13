import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api, { errorMessage, TOKEN_KEY } from '../services/api';

// Also used by the company profile and admin pages.
export function ChangePasswordForm() {
  const empty = { currentPassword: '', newPassword: '' };
  const [form, setForm] = useState(empty);
  const [status, setStatus] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    setStatus(null);
    try {
      const { data } = await api.put('/auth/password', form);
      localStorage.setItem(TOKEN_KEY, data.token);
      setForm(empty);
      setStatus({ ok: true, text: data.message });
    } catch (err) {
      setStatus({ ok: false, text: errorMessage(err) });
    }
  };

  return (
    <form onSubmit={submit} className="card mt-6 space-y-4">
      <h2 className="text-lg font-bold">Change password</h2>
      {status && <p role="status" className={status.ok ? 'alert-success' : 'alert-error'}>{status.text}</p>}
      {[['currentPassword', 'Current password', 'current-password'], ['newPassword', 'New password', 'new-password']].map(([name, label, auto]) => (
        <div key={name}>
          <label className="label" htmlFor={name}>{label}</label>
          <input id={name} type="password" required minLength={name === 'newPassword' ? 8 : undefined} autoComplete={auto} className="input" value={form[name]} onChange={(e) => setForm({ ...form, [name]: e.target.value })} />
        </div>
      ))}
      <button type="submit" className="btn-outline">Update password</button>
    </form>
  );
}

const FIELDS = [
  ['headline', 'Headline', { maxLength: 120, placeholder: 'Final-year CS student' }],
  ['phone', 'Phone', { maxLength: 30, type: 'tel' }],
  ['location', 'Location', { maxLength: 100 }],
  ['resumeUrl', 'Resume link', { type: 'url', placeholder: 'https://…', maxLength: 500 }],
  ['portfolioUrl', 'Portfolio or GitHub link', { type: 'url', placeholder: 'https://…', maxLength: 500 }],
];
const AREAS = [['bio', 'About you', 2000], ['education', 'Education', 1000], ['experience', 'Experience and projects', 2000]];

export default function CandidateProfilePage() {
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user.name);
  const [profile, setProfile] = useState({ ...user.profile, skills: (user.profile?.skills || []).join(', ') });
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);

  const change = (e) => setProfile({ ...profile, [e.target.name]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setStatus(null);
    setBusy(true);
    try {
      const { data } = await api.put('/auth/profile', { name, profile: { ...profile, skills: profile.skills.split(',') } });
      setUser(data.user);
      setStatus({ ok: true, text: 'Profile saved' });
    } catch (err) {
      setStatus({ ok: false, text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page !max-w-2xl">
      <form onSubmit={save} className="card space-y-4">
        <h1 className="text-2xl font-bold">Your profile</h1>
        <div>
          <label className="label" htmlFor="name">Full name</label>
          <input id="name" required maxLength="80" className="input" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        {FIELDS.map(([key, label, props]) => (
          <div key={key}>
            <label className="label" htmlFor={key}>{label}</label>
            <input id={key} name={key} className="input" value={profile[key] || ''} onChange={change} {...props} />
          </div>
        ))}
        <div>
          <label className="label" htmlFor="skills">Skills (comma separated)</label>
          <input id="skills" name="skills" className="input" value={profile.skills} onChange={change} />
        </div>
        {AREAS.map(([key, label, max]) => (
          <div key={key}>
            <label className="label" htmlFor={key}>{label}</label>
            <textarea id={key} name={key} rows="3" maxLength={max} className="input" value={profile[key] || ''} onChange={change} />
          </div>
        ))}
        {status && <p role="status" className={status.ok ? 'alert-success' : 'alert-error'}>{status.text}</p>}
        <button type="submit" className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</button>
      </form>
      <ChangePasswordForm />
    </div>
  );
}
