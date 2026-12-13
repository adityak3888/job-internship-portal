import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import JobCard from '../components/JobCard';
import { homeFor, useAuth } from '../context/AuthContext';
import api from '../services/api';

export default function LandingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [jobs, setJobs] = useState([]);

  useEffect(() => {
    api.get('/jobs', { params: { limit: 6 } }).then(({ data }) => setJobs(data.jobs)).catch(() => {});
  }, []);

  const search = (e) => {
    e.preventDefault();
    navigate(q.trim() ? `/jobs?q=${encodeURIComponent(q.trim())}` : '/jobs');
  };

  return (
    <>
      <section className="bg-ink text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 md:py-24">
          <h1 className="max-w-2xl text-4xl font-extrabold leading-tight md:text-5xl">
            Find the internship that starts your career
          </h1>
          <p className="mt-4 max-w-xl text-slate-300">
            Search openings, apply with one profile and see exactly where each application stands.
          </p>
          <form onSubmit={search} className="mt-8 flex max-w-xl flex-col gap-2 sm:flex-row">
            <input className="input !py-3 text-ink" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Job title, skill or company" aria-label="Search jobs" />
            <button type="submit" className="btn-primary shrink-0 !px-6">Search</button>
          </form>
          <div className="mt-6 flex gap-4 text-sm font-semibold">
            {user ? (
              <Link to={homeFor(user.role)} className="underline">Go to your dashboard</Link>
            ) : (
              <>
                <Link to="/register" className="underline">Create a candidate account</Link>
                <Link to="/register?role=employer" className="underline">Hire with us</Link>
              </>
            )}
          </div>
        </div>
      </section>
      <section className="page">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-2xl font-bold">Latest openings</h2>
          <Link to="/jobs" className="text-sm font-semibold text-brand-700">View all</Link>
        </div>
        {jobs.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {jobs.map((job) => <JobCard key={job._id} job={job} />)}
          </div>
        ) : (
          <p className="text-slate-500">No openings to show yet.</p>
        )}
      </section>
    </>
  );
}
