import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ShieldCheck, Mail, Lock, User, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useAuth } from '../context/AuthContext';

export const Login = () => {
  const { t } = useTranslation();
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const result = await login(email, password);
    setLoading(false);

    if (result.success) {
      navigate('/');
    } else {
      setError(result.error);
    }
  };

  return (
    <div className="max-w-md mx-auto py-12 space-y-6">
      <div className="bg-white p-8 rounded-3xl border border-slate-200/80 shadow-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-teal-100 text-teal-700 mx-auto flex items-center justify-center font-black text-xl">
            I
          </div>
          <h2 className="text-2xl font-black text-slate-900">{t('auth.welcomeBack')}</h2>
          <p className="text-xs text-slate-500">Sign in to your ISTAD Lost & Found account</p>
        </div>

        <form onSubmit={handleLoginSubmit} className="space-y-4">
          <Input
            label={t('auth.email')}
            type="email"
            placeholder="e.g. student@istad.co"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            icon={Mail}
            required
          />

          <Input
            label={t('auth.password')}
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            icon={Lock}
            required
          />

          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-semibold text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <Button type="submit" variant="primary" size="lg" className="w-full" isLoading={loading}>
            {t('auth.signIn')}
          </Button>
        </form>

        <div className="text-center pt-4 border-t border-slate-100 text-xs text-slate-500">
          Don't have an account?{' '}
          <Link to="/auth/register" className="text-teal-600 hover:text-teal-700 font-bold">
            Create an Account
          </Link>
        </div>
      </div>
    </div>
  );
};

export const Register = () => {
  const { t } = useTranslation();
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isIstadDomain = email.toLowerCase().endsWith('@istad.co');

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const result = await register(name, email, password);
    setLoading(false);

    if (result.success) {
      navigate('/');
    } else {
      setError(result.error);
    }
  };

  return (
    <div className="max-w-md mx-auto py-12 space-y-6">
      <div className="bg-white p-8 rounded-3xl border border-slate-200/80 shadow-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-teal-100 text-teal-700 mx-auto flex items-center justify-center font-black text-xl">
            I
          </div>
          <h2 className="text-2xl font-black text-slate-900">{t('auth.createAccount')}</h2>
          <p className="text-xs text-slate-500">Join the ISTAD Lost & Found Community</p>
        </div>

        <form onSubmit={handleRegisterSubmit} className="space-y-4">
          <Input
            label={t('auth.fullName')}
            type="text"
            placeholder="Sokha Chan"
            value={name}
            onChange={(e) => setName(e.target.value)}
            icon={User}
            required
          />

          <Input
            label={t('auth.email')}
            type="email"
            placeholder="e.g. sokha@istad.co"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            icon={Mail}
            required
          />

          {/* Real-time ISTAD domain detector badge */}
          {email && (
            <div className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
              isIstadDomain 
                ? 'bg-teal-50 border-teal-200 text-teal-800 font-semibold'
                : 'bg-slate-50 border-slate-200 text-slate-600'
            }`}>
              {isIstadDomain ? (
                <>
                  <ShieldCheck className="w-4 h-4 text-teal-600 shrink-0" />
                  <span>@istad.co detected! Auto-assigning <b>ISTAD Member</b> role + Verified Badge.</span>
                </>
              ) : (
                <span>Public email detected. Role: <b>Public User</b> (Unverified badge).</span>
              )}
            </div>
          )}

          <Input
            label={t('auth.password')}
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            icon={Lock}
            required
          />

          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-semibold text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <Button type="submit" variant="primary" size="lg" className="w-full" isLoading={loading}>
            {t('auth.register')}
          </Button>
        </form>

        <div className="text-center pt-4 border-t border-slate-100 text-xs text-slate-500">
          Already have an account?{' '}
          <Link to="/auth/login" className="text-teal-600 hover:text-teal-700 font-bold">
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
};
