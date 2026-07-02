import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Mail, Activity, ArrowLeft } from 'lucide-react';

export const ForgotPassword: React.FC = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      toast.error('Please enter your email address');
      return;
    }

    setLoading(true);
    // Simulate reset request
    setTimeout(() => {
      setLoading(false);
      setSubmitted(true);
      toast.success('Password reset link sent to your email!');
    }, 1500);
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        {/* Brand Header */}
        <div className="flex flex-col items-center mb-6">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-accent-violet to-accent-cyan flex items-center justify-center shadow-lg shadow-accent-violet/30 mb-3">
            <Activity className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white mb-1">
            Fin<span className="text-accent-cyan">Pilot</span> <span className="text-accent-violet">AI</span>
          </h1>
          <p className="text-text-secondary text-sm">Smart personal finance advisor</p>
        </div>

        <h2 className="text-xl font-bold text-white mb-4 text-center">Reset your password</h2>

        {!submitted ? (
          <>
            <p className="text-sm text-text-secondary mb-6 text-center leading-relaxed">
              Enter your registered email address and we'll send you instructions to reset your password.
            </p>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-text-secondary">Email Address</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-text-muted">
                    <Mail className="w-5 h-5" />
                  </span>
                  <input
                    type="email"
                    required
                    className="glass-input pl-11"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={loading}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full glass-btn glass-btn-primary py-3.5 transition-all flex items-center justify-center"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-t-white border-r-transparent border-b-transparent border-l-transparent rounded-full animate-spin"></div>
                ) : (
                  'Send Reset Link'
                )}
              </button>
            </form>
          </>
        ) : (
          <div className="text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-accent-cyan/25 flex items-center justify-center mx-auto text-accent-cyan">
              <Mail className="w-6 h-6" />
            </div>
            <h3 className="font-semibold text-white text-lg">Check your inbox</h3>
            <p className="text-sm text-text-secondary leading-relaxed">
              We've sent password reset instructions to <strong>{email}</strong>. If it doesn't arrive within a few minutes, check your spam folder.
            </p>
            <button
              onClick={() => setSubmitted(false)}
              className="text-xs font-semibold text-accent-cyan hover:underline hover:text-white transition-colors"
            >
              Try another email address
            </button>
          </div>
        )}

        {/* Back to login */}
        <div className="mt-8 pt-4 border-t border-glass-border flex justify-center">
          <Link to="/login" className="flex items-center gap-2 text-sm text-text-secondary hover:text-text-primary transition-colors">
            <ArrowLeft className="w-4 h-4" />
            Back to login
          </Link>
        </div>
      </div>
    </div>
  );
};
export default ForgotPassword;
