import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { verifyResetCode, handleConfirmPasswordReset } from '../firebase';
import { Lock, Eye, EyeOff, Loader2, CheckCircle, AlertCircle } from 'lucide-react';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  const oobCode = searchParams.get('oobCode');
  
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState<string | null>(null);
  
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const verifyCode = async () => {
      if (!oobCode) {
        setError('Invalid or missing password reset link.');
        setLoading(false);
        return;
      }

      try {
        const userEmail = await verifyResetCode(oobCode);
        setEmail(userEmail);
      } catch (err: any) {
        setError(err.message || 'Invalid or expired password reset link.');
      } finally {
        setLoading(false);
      }
    };

    verifyCode();
  }, [oobCode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    
    if (newPassword.length < 6) {
      setError('Password should be at least 6 characters.');
      return;
    }

    if (!oobCode) return;

    setSubmitting(true);
    setError('');

    try {
      await handleConfirmPasswordReset(oobCode, newPassword);
      setSuccess(true);
    } catch (err: any) {
      setError(err.message || 'Failed to reset password. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0e0e11] flex items-center justify-center p-6 text-white font-sans">
      <div className="w-full max-w-md bg-[#131414] border border-[#444748] rounded-lg p-8 shadow-2xl">
        <h1 className="text-2xl font-display-lg uppercase mb-2">Reset Password</h1>
        
        {loading ? (
          <div className="flex flex-col items-center justify-center py-12 gap-4">
            <Loader2 className="w-8 h-8 animate-spin text-[#8e9192]" />
            <p className="text-[#8e9192] text-sm uppercase tracking-widest font-mono">Verifying link...</p>
          </div>
        ) : error && !email ? (
          <div className="py-8 text-center">
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <p className="text-red-400 text-sm mb-6">{error}</p>
            <Link 
              to="/" 
              className="inline-block bg-white text-black font-bold uppercase tracking-widest text-xs py-3 px-6 rounded hover:bg-gray-200 transition-colors"
            >
              Return Home
            </Link>
          </div>
        ) : success ? (
          <div className="py-8 text-center">
            <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">Password Reset Complete</h2>
            <p className="text-[#8e9192] text-sm mb-6">Your password has been successfully reset. You can now log in with your new password.</p>
            <Link 
              to="/" 
              className="inline-block w-full bg-white text-black font-bold uppercase tracking-widest text-xs py-3 px-6 rounded hover:bg-gray-200 transition-colors"
            >
              Back to Store
            </Link>
          </div>
        ) : (
          <>
            <p className="text-[#8e9192] text-sm mb-6">
              Resetting password for <strong className="text-white">{email}</strong>
            </p>
            
            {error && (
              <div className="bg-red-500/10 border border-red-500/50 text-red-500 text-xs p-3 rounded mb-6">
                {error}
              </div>
            )}
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] text-[#8e9192] font-mono tracking-wider uppercase">New Password</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="h-4 w-4 text-[#8e9192]" />
                  </div>
                  <input 
                    type={showPassword ? "text" : "password"} 
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full bg-[#1c1b1b] border border-[#444748] text-white rounded focus:border-white focus:outline-none pl-10 pr-10 p-2 text-sm transition-colors"
                    placeholder="••••••••"
                    required
                  />
                  <button 
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4 text-[#8e9192] hover:text-white" />
                    ) : (
                      <Eye className="h-4 w-4 text-[#8e9192] hover:text-white" />
                    )}
                  </button>
                </div>
              </div>
              
              <div className="space-y-1">
                <label className="text-[10px] text-[#8e9192] font-mono tracking-wider uppercase">Confirm New Password</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="h-4 w-4 text-[#8e9192]" />
                  </div>
                  <input 
                    type={showPassword ? "text" : "password"} 
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full bg-[#1c1b1b] border border-[#444748] text-white rounded focus:border-white focus:outline-none pl-10 pr-10 p-2 text-sm transition-colors"
                    placeholder="••••••••"
                    required
                  />
                </div>
              </div>
              
              <button 
                type="submit"
                disabled={submitting}
                className="w-full bg-white text-black font-bold uppercase tracking-widest text-xs py-3 rounded hover:bg-gray-200 transition-colors flex items-center justify-center gap-2 mt-4 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Saving...
                  </>
                ) : 'Reset Password'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
