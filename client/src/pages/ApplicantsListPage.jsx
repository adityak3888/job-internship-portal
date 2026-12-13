import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import StatusBadge from '../components/StatusBadge';
import api, { errorMessage } from '../services/api';

const STATUSES = ['applied', 'reviewing', 'shortlisted', 'rejected', 'hired'];
const isWebLink = (url) => /^https?:\/\//i.test(url || '');

export default function ApplicantsListPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setData(null);
    setError('');
    api
      .get(`/applications/jobs/${id}`)
      .then((res) => active && setData(res.data))
      .catch((err) => active && setError(errorMessage(err)));
    return () => { active = false; };
  }, [id]);

  const setStatus = async (applicationId, status) => {
    setError('');
    try {
      await api.patch(`/applications/${applicationId}/status`, { status });
      setData((d) => ({ ...d, applications: d.applications.map((a) => (a._id === applicationId ? { ...a, status } : a)) }));
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <div className="page">
      <Link to="/employer/dashboard" className="text-sm font-semibold text-brand-700">Back to job posts</Link>
      <h1 className="mb-6 mt-2 text-2xl font-bold">{data ? `Applicants for ${data.job.title}` : 'Applicants'}</h1>
      {error && <p role="alert" className="alert-error mb-4">{error}</p>}
      {!data && !error && <p className="text-slate-500">Loading…</p>}
      {data?.applications.length === 0 && <p className="card">No one has applied yet.</p>}
      <ul className="space-y-4">
        {data?.applications.map((a) => {
          const profile = a.candidate?.profile || {};
          return (
            <li key={a._id} className="card">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-bold">{a.candidate?.name || 'Deleted user'}</h2>
                  <p className="text-sm text-slate-500">{[a.candidate?.email, profile.phone, profile.location].filter(Boolean).join(' · ')}</p>
                  {profile.headline && <p className="mt-1 text-sm">{profile.headline}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={a.status} />
                  {a.status !== 'withdrawn' && (
                    <select className="input !w-auto" aria-label={`Status for ${a.candidate?.name}`} value={a.status} onChange={(e) => setStatus(a._id, e.target.value)}>
                      {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  )}
                </div>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">{profile.skills?.map((s) => <span key={s} className="chip">{s}</span>)}</div>
              {a.coverLetter && <p className="mt-3 whitespace-pre-line break-words text-sm text-slate-700">{a.coverLetter}</p>}
              <div className="mt-3 flex gap-4 text-sm font-semibold text-brand-700">
                {isWebLink(a.resumeUrl) && <a href={a.resumeUrl} target="_blank" rel="noreferrer">Open resume</a>}
                {isWebLink(profile.portfolioUrl) && <a href={profile.portfolioUrl} target="_blank" rel="noreferrer">Portfolio</a>}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
