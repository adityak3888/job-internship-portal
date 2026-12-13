import { Link } from 'react-router-dom';

export default function JobCard({ job }) {
  return (
    <Link to={`/jobs/${job._id}`} className="card flex flex-col transition hover:border-brand-500 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-semibold text-brand-700">{job.companyName}</p>
        <span className="chip shrink-0">{job.type}</span>
      </div>
      <h3 className="mt-2 text-lg font-bold">{job.title}</h3>
      <p className="mt-1 text-sm text-slate-500">{job.location} · {job.workMode}</p>
      {job.salary && <p className="mt-1 text-sm font-semibold">{job.salary}</p>}
      <div className="mt-auto flex flex-wrap gap-1.5 pt-4">
        {job.skills.slice(0, 4).map((skill) => <span key={skill} className="chip">{skill}</span>)}
      </div>
    </Link>
  );
}
