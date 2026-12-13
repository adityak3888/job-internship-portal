import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import api, { errorMessage } from '../services/api';

export default function JobDetailPage() {
  const { id } = useParams();
  const { user, loading } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ resumeUrl: '', coverLetter: '' });
  const [applyError, setApplyError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (loading) return undefined;
    let active = true;
    setData(null);
    setError('');
    api
      .get(`/jobs/${id}`)
      .then((res) => active && setData(res.data))
      .catch((err) => active && setError(errorMessage(err)));
    return () => { active = false; };
  }, [id, user?._id, loading]);

  useEffect(() => {
    setForm((f) => ({ ...f, resumeUrl: user?.profile?.resumeUrl || '' }));
  }, [user]);

  if (error) return <div className="page"><p role="alert" className="alert-error">{error}</p></div>;
  if (!data) return <p className="page text-slate-500">Loading…</p>;

  const { job, expired, isOwner, myApplication } = data;
  const company = job.employer?.company;
  const closed = job.status !== 'open' || expired || job.isHidden || job.ownerSuspended;

  const apply = async (e) => {
    e.preventDefault();
    setApplyError('');
    setBusy(true);
    try {
      const res = await api.post(`/applications/jobs/${id}`, form);
      setData({ ...data, myApplication: res.data.application });
    } catch (err) {
      setApplyError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  let action;
  if (myApplication) {
    action = (
      <>
        <p className="mb-2 font-semibold">You applied for this job</p>
        <StatusBadge status={myApplication.status} />
        <Link to="/candidate/dashboard" className="btn-outline mt-4 w-full">View my applications</Link>
      </>
    );
  } else if (isOwner) {
    action = (
      <div className="space-y-2">
        <Link to={`/employer/jobs/${job._id}/applicants`} className="btn-primary w-full">View applicants</Link>
        <Link to={`/employer/jobs/${job._id}/edit`} className="btn-outline w-full">Edit job</Link>
      </div>
    );
  } else if (closed) {
    action = <p className="text-slate-600">This job is no longer accepting applications.</p>;
  } else if (!user) {
    action = <Link to="/login" state={{ from: `/jobs/${id}` }} className="btn-primary w-full">Log in to apply</Link>;
  } else if (user.role !== 'candidate') {
    action = <p className="text-slate-600">Only candidate accounts can apply.</p>;
  } else {
    action = (
      <form onSubmit={apply} className="space-y-3">
        <h2 className="text-lg font-bold">Apply now</h2>
        {applyError && <p role="alert" className="alert-error">{applyError}</p>}
        <div>
          <label className="label" htmlFor="resumeUrl">Resume link</label>
          <input id="resumeUrl" type="url" required className="input" placeholder="https://drive.google.com/…" value={form.resumeUrl} onChange={(e) => setForm({ ...form, resumeUrl: e.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="coverLetter">Cover letter (optional)</label>
          <textarea id="coverLetter" rows="5" maxLength="4000" className="input" value={form.coverLetter} onChange={(e) => setForm({ ...form, coverLetter: e.target.value })} />
        </div>
        <button type="submit" className="btn-primary w-full" disabled={busy}>{busy ? 'Submitting…' : 'Submit application'}</button>
      </form>
    );
  }

  return (
    <div className="page grid gap-6 lg:grid-cols-[2fr_1fr]">
      <article className="card">
        <p className="font-semibold text-brand-700">{job.companyName}</p>
        <h1 className="mt-1 text-3xl font-extrabold">{job.title}</h1>
        <div className="mt-3 flex flex-wrap gap-2">
          {[job.type, job.workMode, job.location, job.salary].filter(Boolean).map((t, i) => <span key={i} className="chip">{t}</span>)}
          {closed && <StatusBadge status="closed" />}
        </div>
        <p className="mt-3 text-sm text-slate-500">
          {job.openings} {job.openings === 1 ? 'opening' : 'openings'}
          {job.deadline && ` · Apply by ${new Date(job.deadline).toLocaleDateString(undefined, { timeZone: 'UTC' })}`}
        </p>
        <h2 className="mt-6 text-lg font-bold">About the role</h2>
        <p className="mt-2 whitespace-pre-line break-words text-slate-700">{job.description}</p>
        {job.skills.length > 0 && (
          <>
            <h2 className="mt-6 text-lg font-bold">Skills</h2>
            <div className="mt-2 flex flex-wrap gap-2">{job.skills.map((s) => <span key={s} className="chip">{s}</span>)}</div>
          </>
        )}
        {company && (
          <>
            <h2 className="mt-6 text-lg font-bold">About {company.name}</h2>
            <p className="mt-1 text-sm text-slate-500">{[company.industry, company.location, company.size && `${company.size} people`].filter(Boolean).join(' · ')}</p>
            {company.description && <p className="mt-2 whitespace-pre-line text-slate-700">{company.description}</p>}
            {/^https?:\/\//i.test(company.website) && <a href={company.website} target="_blank" rel="noreferrer" className="mt-2 inline-block font-semibold text-brand-700">Company website</a>}
          </>
        )}
      </article>
      <aside className="card h-fit">{action}</aside>
    </div>
  );
}
