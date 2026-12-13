import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import NotificationBell from './NotificationBell';

const LINKS = {
  candidate: [['/candidate/dashboard', 'My applications'], ['/candidate/profile', 'Profile']],
  employer: [['/employer/dashboard', 'My job posts'], ['/employer/jobs/new', 'Post a job'], ['/employer/company', 'Company']],
  admin: [['/admin', 'Admin']],
};

export default function Navbar() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const signOut = () => {
    navigate('/');
    logout();
  };

  const linkClass = ({ isActive }) =>
    `block rounded-lg px-3 py-2 text-sm font-semibold ${isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:text-ink'}`;

  const links = [['/jobs', 'Find jobs'], ...(user ? LINKS[user.role] : [])];

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-3">
        <Link to="/" className="text-xl font-extrabold md:mr-4">
          Hire<span className="text-brand-600">Track</span>
        </Link>
        <div className="ml-auto flex items-center gap-2 md:order-last">
          {user ? (
            <>
              <NotificationBell />
              <button type="button" onClick={signOut} className="btn-outline">Log out</button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-outline">Log in</Link>
              <Link to="/register" className="btn-primary">Sign up</Link>
            </>
          )}
          <button type="button" className="btn-outline md:hidden" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
            Menu
          </button>
        </div>
        <div className={`${open ? 'block' : 'hidden'} w-full md:flex md:w-auto md:gap-1`}>
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end className={linkClass}>{label}</NavLink>
          ))}
        </div>
      </nav>
    </header>
  );
}
