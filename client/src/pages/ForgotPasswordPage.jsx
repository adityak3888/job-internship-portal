import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api, { errorMessage } from '../services/api';

// Without a token this requests a reset link; with ?token= it sets the new password.
export default function ForgotPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const [value, setValue] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const { data } = token
        ? await api.post('/auth/reset-password', { token, password: value })
        : await api.post('/auth/forgot-password', { email: value });
      setResult(data);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  // Turn the development-only absolute URL into an in-app link.
  const devLink = result?.devResetUrl && new URL(result.devResetUrl).search;

  return (
    <div className="page !max-w-md">
      <div className="card space-y-4">
        <h1 className="text-2xl font-bold">{token ? 'Choose a new password' : 'Reset your password'}</h1>
        {error && <p role="alert" className="alert-error">{error}</p>}
        {result ? (
          <>
            <p className="alert-success">{result.message}</p>
            {devLink && (
              <Link to={`/forgot-password${devLink}`} onClick={() => { setResult(null); setValue(''); }} className="btn-outline w-full">
                Open reset link (development only)
              </Link>
            )}
          </>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="label" htmlFor="value">{token ? 'New password' : 'Account email'}</label>
              <input id="value" className="input" required value={value} onChange={(e) => setValue(e.target.value)} type={token ? 'password' : 'email'} {...(token ? { minLength: 8, maxLength: 72, autoComplete: 'new-password' } : { autoComplete: 'email' })} />
            </div>
            <button type="submit" className="btn-primary w-full" disabled={busy}>
              {token ? 'Save password' : 'Send reset link'}
            </button>
          </form>
        )}
        <Link to="/login" className="block text-sm font-semibold text-brand-700">Back to log in</Link>
      </div>
    </div>
  );
}
