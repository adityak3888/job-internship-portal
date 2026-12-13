import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import JobCard from '../components/JobCard';
import api, { errorMessage } from '../services/api';

const TYPES = ['Full-time', 'Part-time', 'Internship', 'Contract'];
const MODES = ['On-site', 'Remote', 'Hybrid'];

export default function JobsListingPage() {
  const [params, setParams] = useSearchParams();
  const query = params.toString();
  const read = () => ({ q: params.get('q') || '', location: params.get('location') || '', type: params.get('type') || '', workMode: params.get('workMode') || '' });
  const [filters, setFilters] = useState(read);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true; // ignore responses from an older search
    setFilters(read());
    setData(null);
    setError('');
    api
      .get('/jobs', { params: Object.fromEntries(new URLSearchParams(query)) })
      .then((res) => active && setData(res.data))
      .catch((err) => active && setError(errorMessage(err)));
    return () => { active = false; };
  }, [query]); // eslint-disable-line react-hooks/exhaustive-deps

  const change = (e) => setFilters({ ...filters, [e.target.name]: e.target.value });
  const search = (e) => {
    e.preventDefault();
    setParams(Object.fromEntries(Object.entries(filters).filter(([, v]) => v.trim())));
  };
  const goTo = (page) => {
    const next = new URLSearchParams(params);
    next.set('page', page);
    setParams(next);
  };

  return (
    <div className="page">
      <h1 className="mb-4 text-2xl font-bold">Jobs and internships</h1>
      <form onSubmit={search} className="card mb-6 grid gap-3 md:grid-cols-[2fr_1.5fr_1fr_1fr_auto]">
        <input name="q" className="input" placeholder="Title, skill or company" aria-label="Keyword" value={filters.q} onChange={change} />
        <input name="location" className="input" placeholder="Location" aria-label="Location" value={filters.location} onChange={change} />
        <select name="type" className="input" aria-label="Job type" value={filters.type} onChange={change}>
          <option value="">Any type</option>
          {TYPES.map((t) => <option key={t}>{t}</option>)}
        </select>
        <select name="workMode" className="input" aria-label="Work mode" value={filters.workMode} onChange={change}>
          <option value="">Any mode</option>
          {MODES.map((m) => <option key={m}>{m}</option>)}
        </select>
        <button type="submit" className="btn-primary">Search</button>
      </form>

      {error && <p role="alert" className="alert-error">{error}</p>}
      {!data && !error && <p className="text-slate-500">Loading jobs…</p>}
      {data && (
        <>
          <p className="mb-3 text-sm text-slate-500">{data.total} {data.total === 1 ? 'opening' : 'openings'}</p>
          {data.jobs.length === 0 && <p className="card text-slate-600">No jobs match these filters. Try removing one.</p>}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.jobs.map((job) => <JobCard key={job._id} job={job} />)}
          </div>
          {data.pages > 1 && (
            <div className="mt-6 flex items-center justify-center gap-3">
              <button type="button" className="btn-outline" disabled={data.page <= 1} onClick={() => goTo(data.page - 1)}>Previous</button>
              <span className="text-sm">Page {data.page} of {data.pages}</span>
              <button type="button" className="btn-outline" disabled={data.page >= data.pages} onClick={() => goTo(data.page + 1)}>Next</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
