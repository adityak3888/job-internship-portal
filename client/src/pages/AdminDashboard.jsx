import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import StatusBadge from '../components/StatusBadge';
import api, { errorMessage } from '../services/api';
import { ChangePasswordForm } from './CandidateProfilePage';

export default function AdminDashboard() {
  const [tab, setTab] = useState('users');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [s, u, j] = await Promise.all([api.get('/admin/stats'), api.get('/admin/users'), api.get('/admin/jobs')]);
      setData({ stats: s.data.stats, users: u.data.users, jobs: j.data.jobs });
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const run = async (request, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setError('');
    try {
      await request();
    } catch (err) {
      setError(errorMessage(err));
    }
    await load();
  };

  return (
    <div className="page">
      <h1 className="mb-6 text-2xl font-bold">Admin dashboard</h1>
      {error && <p role="alert" className="alert-error mb-4">{error}</p>}
      {!data ? (
        !error && <p className="text-slate-500">Loading…</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            {[['Candidates', 'candidates'], ['Employers', 'employers'], ['Jobs', 'jobs'], ['Open jobs', 'openJobs'], ['Applications', 'applications']].map(([label, key]) => (
              <div key={key} className="card"><p className="text-3xl font-extrabold">{data.stats[key]}</p><p className="text-sm text-slate-500">{label}</p></div>
            ))}
          </div>
          <div className="my-4 flex gap-2">
            {['users', 'jobs', 'account'].map((t) => (
              <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)} className={`capitalize ${tab === t ? 'btn-primary' : 'btn-outline'}`}>{t}</button>
            ))}
          </div>

          {tab === 'users' && (
            <ul className="space-y-2">
              {data.users.map((u) => (
                <li key={u._id} className="card flex flex-wrap items-center justify-between gap-3 !py-3">
                  <div>
                    <p className="font-bold">{u.name} <span className="chip ml-1 capitalize">{u.role}</span></p>
                    <p className="break-all text-sm text-slate-500">{u.email}</p>
                  </div>
                  {u.role !== 'admin' && (
                    <div className="flex items-center gap-2">
                      <StatusBadge status={u.isActive ? 'active' : 'suspended'} />
                      <button type="button" className="btn-outline" onClick={() => run(() => api.patch(`/admin/users/${u._id}/status`, { isActive: !u.isActive }))}>
                        {u.isActive ? 'Suspend' : 'Reinstate'}
                      </button>
                      <button type="button" className="btn-danger" onClick={() => run(() => api.delete(`/admin/users/${u._id}`), `Permanently delete ${u.name} and their data?`)}>Delete</button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}

          {tab === 'jobs' && (
            <ul className="space-y-2">
              {data.jobs.map((job) => (
                <li key={job._id} className="card flex flex-wrap items-center justify-between gap-3 !py-3">
                  <div>
                    <Link to={`/jobs/${job._id}`} className="font-bold hover:underline">{job.title}</Link>
                    <p className="text-sm text-slate-500">{job.companyName}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={job.ownerSuspended ? 'suspended' : job.isHidden ? 'hidden' : job.status} />
                    <button type="button" className="btn-outline" onClick={() => run(() => api.patch(`/admin/jobs/${job._id}/hidden`, { isHidden: !job.isHidden }))}>
                      {job.isHidden ? 'Unhide' : 'Hide'}
                    </button>
                    <button type="button" className="btn-danger" onClick={() => run(() => api.delete(`/admin/jobs/${job._id}`), `Delete "${job.title}"?`)}>Delete</button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {tab === 'account' && <div className="max-w-md"><ChangePasswordForm /></div>}
        </>
      )}
    </div>
  );
}
