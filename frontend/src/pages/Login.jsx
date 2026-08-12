import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(username, password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Check your credentials.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-base-950 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-2 justify-center mb-6 text-signal">
          <ShieldCheck size={28} />
          <span className="text-xl font-bold tracking-tight text-stone-100">MILITARY ASSET MANAGEMENT</span>
        </div>
        <form onSubmit={handleSubmit} className="bg-base-900 border border-base-700 rounded-lg p-6 space-y-4">
          <div>
            <label className="block text-xs uppercase tracking-wide text-stone-500 mb-1.5">Username</label>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full bg-base-800 border border-base-700 rounded px-3 py-2 text-sm text-stone-100 focus:outline-none focus:border-signal"
              autoComplete="username"
              required
            />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wide text-stone-500 mb-1.5">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-base-800 border border-base-700 rounded px-3 py-2 text-sm text-stone-100 focus:outline-none focus:border-signal"
              autoComplete="current-password"
              required
            />
          </div>
          {error && <p className="text-red-400 text-sm">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-olive-600 hover:bg-olive-500 disabled:opacity-50 text-white font-medium py-2 rounded-md transition-colors"
          >
            {loading ? 'Authenticating...' : 'Sign In'}
          </button>
        </form>
        <p className="text-center text-xs text-stone-600 mt-4 font-mono">
          Demo: admin_user / AdminPass123!
        </p>
      </div>
    </div>
  );
}
