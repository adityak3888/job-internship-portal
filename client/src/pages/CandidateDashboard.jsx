import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import api, { errorMessage } from '../services/api';

export default function CandidateDashboard() {
  const { user } = useAuth();
  const [applications, setApplications] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(
    () => api.get('/applications/mine').then(({ data }) => setApplications(data.applications)).catch((err) => setError(errorMessage(err))),
    []
  );
  useEffect(() => { load(); }, [load]);

  const withdraw = async (id) => {
    if (!window.confirm('Withdraw this application? You cannot apply to this job again.')) return;
    setError('');
    try {
      await api.patch(`/applications/${id}/withdraw`);
    } catch (err) {
      setError(errorMessage(err));
    }
    await load();
  };

  const count = (status) => applications?.filter((a) => a.status === status).length ?? 0;

  return (
    <div className="page">
      <h1 className="text-2xl font-bold">Welcome, {user.name}</h1>
      {!user.profile?.resumeUrl && (
        <p className="alert-success mt-4">
          <Link to="/candidate/profile" className="font-semibold underline">Add your resume link</Link> to apply faster.
        </p>
      )}
      <div className="my-6 grid grid-cols-3 gap-3">
        {[['Applications', applications?.length ?? 0], ['Shortlisted', count('shortlisted')], ['Hired', count('hired')]].map(([label, value]) => (
          <div key={label} className="card"><p className="text-3xl font-extrabold">{value}</p><p className="text-sm text-slate-500">{label}</p></div>
        ))}
      </div>
      {error && <p role="alert" className="alert-error mb-4">{error}</p>}
      {!applications && !error && <p className="text-slate-500">Loading…</p>}
      {applications?.length === 0 && (
        <div className="card">You have not applied yet. <Link to="/jobs" className="font-semibold text-brand-700">Browse jobs</Link></div>
      )}
      <ul className="space-y-3">
        {applications?.map((a) => (
          <li key={a._id} className="card flex flex-wrap items-center justify-between gap-3">
            <div>
              {a.job ? <Link to={`/jobs/${a.job._id}`} className="font-bold hover:underline">{a.job.title}</Link> : <span className="font-bold">Removed job</span>}
              <p className="text-sm text-slate-500">{a.job?.companyName} · Applied {new Date(a.createdAt).toLocaleDateString()}</p>
            </div>
            <div className="flex items-center gap-3">
              <StatusBadge status={a.status} />
              {['applied', 'reviewing', 'shortlisted'].includes(a.status) && (
                <button type="button" className="btn-danger" onClick={() => withdraw(a._id)}>Withdraw</button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
