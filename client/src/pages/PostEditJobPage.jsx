import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api, { errorMessage } from '../services/api';

const EMPTY = { title: '', type: 'Internship', workMode: 'On-site', location: '', salary: '', openings: 1, deadline: '', skills: '', description: '', status: 'open' };

export default function PostEditJobPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [ready, setReady] = useState(!id);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return;
    api
      .get(`/jobs/${id}`)
      .then(({ data }) => {
        if (!data.isOwner) {
          setError('You can only edit your own job posts');
          return;
        }
        const { job } = data;
        setForm({
          ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, job[k] ?? EMPTY[k]])),
          skills: job.skills.join(', '),
          deadline: job.deadline ? job.deadline.slice(0, 10) : '',
        });
        setReady(true);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [id]);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    const body = { ...form, openings: Number(form.openings), skills: form.skills.split(',') };
    try {
      if (id) await api.put(`/jobs/${id}`, body);
      else await api.post('/jobs', body);
      navigate('/employer/dashboard');
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  if (!ready) {
    return <div className="page">{error ? <p role="alert" className="alert-error">{error}</p> : <p className="text-slate-500">Loading…</p>}</div>;
  }

  const input = (name, label, props) => (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      <input id={name} name={name} className="input" value={form[name]} onChange={change} {...props} />
    </div>
  );
  const select = (name, label, options) => (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      <select id={name} name={name} className="input" value={form[name]} onChange={change}>
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
    </div>
  );

  return (
    <div className="page !max-w-2xl">
      <form onSubmit={submit} className="card space-y-4">
        <h1 className="text-2xl font-bold">{id ? 'Edit job' : 'Post a job'}</h1>
        {input('title', 'Job title', { required: true, maxLength: 120 })}
        <div className="grid gap-4 sm:grid-cols-2">
          {select('type', 'Type', ['Full-time', 'Part-time', 'Internship', 'Contract'])}
          {select('workMode', 'Work mode', ['On-site', 'Remote', 'Hybrid'])}
          {input('location', 'Location', { required: true, maxLength: 100 })}
          {input('salary', 'Salary or stipend', { maxLength: 80, placeholder: '₹20,000/month' })}
          {input('openings', 'Openings', { type: 'number', min: 1, max: 1000, required: true })}
          {input('deadline', 'Application deadline', { type: 'date', min: id ? undefined : new Date().toISOString().slice(0, 10) })}
        </div>
        {input('skills', 'Skills (comma separated)', {})}
        {id && select('status', 'Status', ['open', 'closed'])}
        <div>
          <label className="label" htmlFor="description">Description</label>
          <textarea id="description" name="description" rows="8" required maxLength="6000" className="input" value={form.description} onChange={change} />
        </div>
        {error && <p role="alert" className="alert-error">{error}</p>}
        <div className="flex gap-2">
          <button type="submit" className="btn-primary" disabled={busy}>{busy ? 'Saving…' : id ? 'Save changes' : 'Publish job'}</button>
          <button type="button" className="btn-outline" onClick={() => navigate('/employer/dashboard')}>Cancel</button>
        </div>
      </form>
    </div>
  );
}
