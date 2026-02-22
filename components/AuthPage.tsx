import React, { useState, useMemo } from 'react';
import { ArrowRight, Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { User as UserType } from '../types';
import { api, setToken } from '../lib/api';
import Hyperspeed, { hyperspeedPresetOne } from './Hyperspeed';
import chipsLogo from '@/assets/chips_logo.jpg';

interface AuthPageProps {
  onLogin: (user: UserType) => void;
}

const AuthPage: React.FC<AuthPageProps> = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showRequestAccess, setShowRequestAccess] = useState(false);
  const [requestName, setRequestName] = useState('');
  const [requestEmail, setRequestEmail] = useState('');
  const [requestType, setRequestType] = useState<'Internal' | 'Vendor'>('Internal');

  React.useEffect(() => {
    try {
      const saved = localStorage.getItem('flowqet_rememberEmail');
      if (saved) setEmail(saved);
    } catch (_) {}
  }, []);

  const doLogin = async (emailVal: string, passwordVal: string) => {
    setError('');
    setLoading(true);
    try {
      const { user, token } = await api.post<{ user: UserType; token: string }>('/auth/login', { email: emailVal, password: passwordVal });
      setToken(token);
      if (rememberMe) {
        try { localStorage.setItem('flowqet_rememberEmail', emailVal); } catch (_) {}
      } else {
        try { localStorage.removeItem('flowqet_rememberEmail'); } catch (_) {}
      }
      onLogin(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await doLogin(email, password);
  };

  const handleRequestAccess = (e: React.FormEvent) => {
    e.preventDefault();
    alert(`Access request submitted. Name: ${requestName}, Email: ${requestEmail}, Type: ${requestType}. A Super Admin will review your request.`);
    setShowRequestAccess(false);
    setRequestName('');
    setRequestEmail('');
  };

  const hyperspeedOptions = useMemo(() => ({ ...hyperspeedPresetOne }), []);

  return (
    <div className="min-h-screen flex bg-white font-sans">
      {/* Left — Hyperspeed tunnel + brand */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden items-center justify-center p-12 min-h-screen bg-black">
        <div className="absolute inset-0 w-full h-full">
          <Hyperspeed effectOptions={hyperspeedOptions} className="absolute inset-0 w-full h-full min-h-full" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/50 pointer-events-none" aria-hidden />
        <div className="relative z-10 text-center">
          <h1 className="text-4xl font-bold text-white mb-4 tracking-tight">Flowqet 2.0</h1>
          <p className="text-lg text-indigo-200 max-w-sm mx-auto">The unified workspace for CHiPS and empaneled partners.</p>
        </div>
      </div>

      {/* Right Side - Form */}
      <div className="w-full lg:w-1/2 flex flex-col min-h-screen p-8 bg-white overflow-y-auto">
        <div className="flex-1 flex items-center justify-center">
        <div className="max-w-md w-full animate-fade-in-up origin-center scale-90">
          <img src={chipsLogo} alt="CHiPS" className="h-16 w-auto mx-auto mb-6 object-contain" />
          <h2 className="text-2xl font-bold text-gray-900 mb-1 text-center">Welcome back</h2>
          <p className="text-gray-500 text-sm mb-6 text-center">Sign in to access your projects, tasks, and team.</p>

          {error && <p className="text-red-500 text-sm mb-4 bg-red-50 px-3 py-2 rounded-lg border border-red-100">{error}</p>}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition-all text-gray-900"
                  placeholder="name@chips.gov.in or name@vendor.com"
                  required
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-sm font-medium text-gray-700">Password</label>
                <a href="#" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">Forgot password?</a>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-12 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition-all text-gray-900"
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            <div className="flex items-center">
              <input
                type="checkbox"
                id="remember"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
              />
              <label htmlFor="remember" className="ml-2 text-sm text-gray-600">Remember me</label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#1a73e8] text-white py-3.5 rounded-xl font-bold text-base hover:bg-[#1557b0] transition-all flex items-center justify-center gap-2 disabled:opacity-60 shadow-lg"
            >
              {loading ? 'Signing in...' : 'Log In'} <ArrowRight size={20} />
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-gray-500">
            Need access?{' '}
            <button onClick={() => setShowRequestAccess(true)} className="font-medium text-blue-600 hover:text-blue-700">
              Request an account
            </button>
          </p>
        </div>
        </div>
        <p className="text-center text-xs text-gray-500 py-4 shrink-0">An initiative by Chhattisgarh Infotech Promotion Society (CHiPS)</p>
      </div>

      {/* Request Access Modal */}
      {showRequestAccess && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm" onClick={() => setShowRequestAccess(false)}>
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl" onClick={e => e.stopPropagation()}>
            <h3 className="text-xl font-bold text-gray-900 mb-4">Request Access</h3>
            <form onSubmit={handleRequestAccess} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                <input
                  type="text"
                  value={requestName}
                  onChange={(e) => setRequestName(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-100"
                  placeholder="Your name"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  value={requestEmail}
                  onChange={(e) => setRequestEmail(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-100"
                  placeholder="your@email.com"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">I am</label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="type" checked={requestType === 'Internal'} onChange={() => setRequestType('Internal')} />
                    <span>Internal (CHiPS)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="type" checked={requestType === 'Vendor'} onChange={() => setRequestType('Vendor')} />
                    <span>Vendor</span>
                  </label>
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowRequestAccess(false)} className="flex-1 py-2.5 border border-gray-200 rounded-xl font-medium text-gray-700 hover:bg-gray-50">
                  Cancel
                </button>
                <button type="submit" className="flex-1 py-2.5 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700">
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AuthPage;
