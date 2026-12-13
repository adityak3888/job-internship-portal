import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import api, { errorMessage } from '../services/api';

export default function EmployerDashboard() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(
    () => api.get('/jobs/mine').then(({ data }) => setJobs(data.jobs)).catch((err) => setError(errorMessage(err))),
    []
  );
  useEffect(() => { load(); }, [load]);

  const run = async (request) => {
    setError('');
    try {
      await request();
    } catch (err) {
      setError(errorMessage(err));
    }
    await load();
  };

  const toggle = (job) => run(() => api.put(`/jobs/${job._id}`, { status: job.status === 'open' ? 'closed' : 'open' }));
  const remove = (job) => {
    if (window.confirm(`Delete "${job.title}" and all its applications?`)) run(() => api.delete(`/jobs/${job._id}`));
  };

  return (
    <div className="page">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{user.company?.name} job posts</h1>
        <Link to="/employer/jobs/new" className="btn-primary">Post a job</Link>
      </div>
      {error && <p role="alert" className="alert-error mb-4">{error}</p>}
      {!jobs && !error && <p className="text-slate-500">Loading…</p>}
      {jobs?.length === 0 && <p className="card">You have no job posts yet.</p>}
      <ul className="space-y-3">
        {jobs?.map((job) => (
          <li key={job._id} className="card flex flex-wrap items-center justify-between gap-3">
            <div>
              <Link to={`/jobs/${job._id}`} className="font-bold hover:underline">{job.title}</Link>
              <p className="text-sm text-slate-500">{job.type} · {job.location}</p>
              <div className="mt-2 flex gap-2">
                <StatusBadge status={job.status} />
                {job.isHidden && <StatusBadge status="hidden" />}
                {job.deadline && new Date(job.deadline) < new Date(new Date().setUTCHours(0, 0, 0, 0)) && <span className="chip">Deadline passed</span>}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link to={`/employer/jobs/${job._id}/applicants`} className="btn-primary">Applicants ({job.applicantCount})</Link>
              <Link to={`/employer/jobs/${job._id}/edit`} className="btn-outline">Edit</Link>
              <button type="button" className="btn-outline" onClick={() => toggle(job)}>{job.status === 'open' ? 'Close' : 'Reopen'}</button>
              <button type="button" className="btn-danger" onClick={() => remove(job)}>Delete</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
