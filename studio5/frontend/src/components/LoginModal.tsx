/// <reference types="vite/client" />
import React, { useState } from 'react';
import { X, Mail, Lock, LogIn, Chrome, KeyRound, User, Phone } from 'lucide-react';
import { signInWithGoogle, signInWithEmail, signUpWithEmail, resetPassword } from '../firebase';
import { updateUserData } from '../userDatastore';
import { apiUrl } from '../config/api';

interface LoginModalProps {
  onClose: () => void;
  onAdminLogin: () => void;
}

type AuthMode = 'login' | 'signup' | 'forgot_password';

export default function LoginModal({ onClose, onAdminLogin }: LoginModalProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+91 ');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const formatAuthError = (err: any) => {
    if (!err || !err.code) {
      const msg = err?.message || 'Authentication failed.';
      return msg.replace(/^Firebase:\s*(Error\s*\([^)]+\)\.|)/, '').trim() || 'Authentication failed.';
    }
    switch (err.code) {
      case 'auth/email-already-in-use':
        return 'This email address is already in use by another account.';
      case 'auth/invalid-credential':
      case 'auth/user-not-found':
      case 'auth/wrong-password':
        return 'Invalid email or password. Please try again.';
      case 'auth/weak-password':
        return 'Password should be at least 6 characters.';
      case 'auth/invalid-email':
        return 'Please enter a valid email address.';
      case 'auth/too-many-requests':
        return 'Too many failed login attempts. Please try again later or reset your password.';
      default:
        return err.message.replace(/^Firebase:\s*(Error\s*\([^)]+\)\.|)/, '').trim() || 'Authentication failed.';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);

    try {
      if (mode === 'forgot_password') {
        if (!email) throw new Error('Please enter your email address.');
        await resetPassword(email);
        setSuccessMsg('Password reset link sent! Check your email.');
        setMode('login');
      } else {
        const adminUser = import.meta.env.VITE_ADMIN_USER;
        const adminPass = import.meta.env.VITE_ADMIN_PASS;

        if (email === adminUser && password === adminPass && mode === 'login') {
          onAdminLogin();
          onClose();
          return;
        }

        if (mode === 'signup') {
          if (!name.trim()) throw new Error('Please enter your name.');
          const user = await signUpWithEmail(email, password, name.trim());
          if (user) {
            await updateUserData(user.uid, { phone: phone.trim() });
            try {
              await fetch(apiUrl('/api/emails/welcome'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ customerName: name.trim(), customerEmail: email })
              });
            } catch (e) {
              console.error("Welcome email failed", e);
            }
          }
          window.location.reload();
        } else {
          await signInWithEmail(email, password);
          window.location.reload();
        }
      }
    } catch (err: any) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      await signInWithGoogle();
      window.location.reload();
    } catch (err: any) {
      if (err.code === 'auth/popup-closed-by-user' || err.code === 'auth/cancelled-popup-request') {
        return;
      }
      setError(formatAuthError(err));
    }
  };

  const getTitle = () => {
    if (mode === 'signup') return 'Create Account';
    if (mode === 'forgot_password') return 'Reset Password';
    return 'Gateway Login';
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <div className="bg-[#18181c] border border-[#444748] w-full max-w-md shadow-2xl relative overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-[#444748] bg-[#131414]">
          <h2 className="text-sm font-label-caps uppercase tracking-widest text-white flex items-center gap-2">
            {mode === 'forgot_password' && <KeyRound className="w-4 h-4 text-[#8e9192]" />}
            {getTitle()}
          </h2>
          <button 
            onClick={onClose}
            className="text-[#8e9192] hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 md:p-8 space-y-6 relative">
          
          {error && (
            <div className="bg-red-500/10 border border-red-500/50 text-red-500 text-xs p-3 rounded text-center">
              {error}
            </div>
          )}
          {successMsg && (
            <div className="bg-green-500/10 border border-green-500/50 text-green-400 text-xs p-3 rounded text-center">
              {successMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <>
                <div className="space-y-1">
                  <label className="text-[10px] text-[#8e9192] font-mono tracking-wider uppercase">Name</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <User className="h-4 w-4 text-[#8e9192]" />
                    </div>
                    <input 
                      type="text" 
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full bg-[#131414] border border-[#444748] text-white rounded focus:border-white focus:outline-none pl-10 p-2 text-sm transition-colors"
                      placeholder="Full Name"
                      required
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-[#8e9192] font-mono tracking-wider uppercase">Phone Number</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Phone className="h-4 w-4 text-[#8e9192]" />
                    </div>
                    <input 
                      type="tel" 
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full bg-[#131414] border border-[#444748] text-white rounded focus:border-white focus:outline-none pl-10 p-2 text-sm transition-colors"
                      placeholder="+91 "
                      required
                    />
                  </div>
                </div>
              </>
            )}
            <div className="space-y-1">
              <label className="text-[10px] text-[#8e9192] font-mono tracking-wider uppercase">Email Address</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-4 w-4 text-[#8e9192]" />
                </div>
                <input 
                  type="email" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#131414] border border-[#444748] text-white rounded focus:border-white focus:outline-none pl-10 p-2 text-sm transition-colors"
                  placeholder="name@example.com"
                  required
                />
              </div>
            </div>
            
            {mode !== 'forgot_password' && (
              <div className="space-y-1">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] text-[#8e9192] font-mono tracking-wider uppercase">Password</label>
                  {mode === 'login' && (
                    <button 
                      type="button" 
                      onClick={() => { setMode('forgot_password'); setError(''); setSuccessMsg(''); }}
                      className="text-[10px] text-[#8e9192] hover:text-white underline tracking-wider"
                    >
                      Forgot?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="h-4 w-4 text-[#8e9192]" />
                  </div>
                  <input 
                    type="password" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-[#131414] border border-[#444748] text-white rounded focus:border-white focus:outline-none pl-10 p-2 text-sm transition-colors"
                    placeholder="••••••••"
                    required
                  />
                </div>
              </div>
            )}

            <button 
              type="submit"
              disabled={loading}
              className="w-full bg-white text-black font-bold uppercase tracking-widest text-xs py-3 rounded hover:bg-gray-200 transition-colors flex items-center justify-center gap-2 mt-4"
            >
              {loading ? 'Processing...' : (mode === 'signup' ? 'Sign Up' : mode === 'forgot_password' ? 'Send Reset Link' : 'Log In')}
            </button>
          </form>

          {mode !== 'forgot_password' && (
            <>
              <div className="relative flex items-center justify-center">
                <div className="absolute inset-x-0 h-px bg-[#444748]" />
                <span className="relative bg-[#18181c] px-4 text-[10px] font-mono text-[#8e9192] uppercase">
                  Or continue with
                </span>
              </div>

              <button 
                type="button"
                onClick={handleGoogleLogin}
                className="w-full bg-[#131414] border border-[#444748] text-white hover:border-white hover:bg-[#1a1b1b] font-bold uppercase tracking-widest text-xs py-3 rounded transition-colors flex items-center justify-center gap-2"
              >
                <Chrome className="w-4 h-4" /> Google
              </button>
            </>
          )}

          {/* Navigation between modes */}
          <div className="pt-2 flex flex-col sm:flex-row justify-center items-center gap-4 border-t border-[#444748]">
            <button 
              type="button"
              onClick={() => {
                setMode(mode === 'login' ? 'signup' : 'login');
                setError('');
                setSuccessMsg('');
              }}
              className="text-[#8e9192] hover:text-white text-xs font-mono underline transition-colors"
            >
              {mode === 'login' ? 'Need an account? Sign Up' : 'Back to Login'}
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}
