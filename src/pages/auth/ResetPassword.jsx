import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { motion } from 'framer-motion';
import {
    Lock,
    Eye,
    EyeOff,
    Loader2,
    CheckCircle2,
    AlertCircle,
    ArrowRight,
    ShieldCheck,
    KeyRound,
} from 'lucide-react';
import { supabase } from '../../supabaseClient';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import logoImg from '../../assets/logo.png';

export default function ResetPassword() {
    const navigate = useNavigate();

    const [checkingSession, setCheckingSession] = useState(true);
    const [linkExpiredMsg, setLinkExpiredMsg] = useState('');
    const [sessionReady, setSessionReady] = useState(false);

    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);

    useEffect(() => {
        let mounted = true;

        const verifyRecoveryLink = async () => {
            try {
                // 1. Check URL hash or query for Supabase error (e.g. otp_expired / access_denied)
                const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
                const queryParams = new URLSearchParams(window.location.search);

                const urlError =
                    hashParams.get('error_description') ||
                    queryParams.get('error_description') ||
                    hashParams.get('error') ||
                    queryParams.get('error');

                if (urlError) {
                    if (mounted) {
                        setLinkExpiredMsg(
                            decodeURIComponent(urlError.replace(/\+/g, ' ')) ||
                                'This password reset link is invalid or has expired.'
                        );
                        setCheckingSession(false);
                    }
                    return;
                }

                // 2. Handle PKCE flow (?code=...)
                const code = queryParams.get('code');
                if (code) {
                    const { error: exchangeErr } = await supabase.auth.exchangeCodeForSession(code);
                    if (exchangeErr) {
                        if (mounted) {
                            setLinkExpiredMsg('This password reset link has expired. Please request a new one.');
                            setCheckingSession(false);
                        }
                        return;
                    }
                }

                // 3. Check active session (Supabase automatically parses #access_token=...&type=recovery)
                const { data: { session } } = await supabase.auth.getSession();
                if (mounted) {
                    if (session) {
                        setSessionReady(true);
                    } else {
                        // Give Supabase a brief moment if hash tokens are still settling
                        setTimeout(async () => {
                            if (!mounted) return;
                            const { data: { session: retrySession } } = await supabase.auth.getSession();
                            if (retrySession) {
                                setSessionReady(true);
                            } else {
                                setLinkExpiredMsg(
                                    'No active password recovery session found. Please open the link from your email or request a new reset link.'
                                );
                            }
                            setCheckingSession(false);
                        }, 600);
                        return;
                    }
                    setCheckingSession(false);
                }
            } catch {
                if (mounted) {
                    setLinkExpiredMsg('Unable to verify reset link. Please request a new password reset email.');
                    setCheckingSession(false);
                }
            }
        };

        verifyRecoveryLink();

        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
            if (!mounted) return;
            if (event === 'PASSWORD_RECOVERY' || (event === 'SIGNED_IN' && session)) {
                setSessionReady(true);
                setLinkExpiredMsg('');
                setCheckingSession(false);
            }
        });

        return () => {
            mounted = false;
            subscription.unsubscribe();
        };
    }, []);

    // Password strength helper
    const passwordStrength = (() => {
        if (!password) return { label: '', score: 0, color: 'bg-slate-800' };
        let score = 0;
        if (password.length >= 6) score++;
        if (password.length >= 8) score++;
        if (/[A-Z]/.test(password) || /[0-9]/.test(password)) score++;
        if (/[^A-Za-z0-9]/.test(password)) score++;
        if (score <= 1) return { label: 'Weak', score: 1, color: 'bg-rose-500' };
        if (score <= 2) return { label: 'Fair', score: 2, color: 'bg-amber-500' };
        if (score === 3) return { label: 'Good', score: 3, color: 'bg-teal-400' };
        return { label: 'Strong', score: 4, color: 'bg-emerald-500' };
    })();

    const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (password.length < 6) {
            setError('Password must be at least 6 characters long.');
            return;
        }
        if (password !== confirmPassword) {
            setError('Passwords do not match. Please re-enter carefully.');
            return;
        }

        setLoading(true);
        try {
            const { error: updateError } = await supabase.auth.updateUser({
                password,
            });
            if (updateError) throw updateError;

            // Sign out recovery session so user signs in cleanly with their new password
            await supabase.auth.signOut();
            setSuccess(true);
            setTimeout(() => {
                navigate('/login', { replace: true });
            }, 3000);
        } catch (err) {
            setError(
                err?.message ||
                    'Unable to update password. Your reset link may have expired — please request a new one.'
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="bg-slate-950 min-h-screen text-slate-100 flex flex-col justify-between font-sans selection:bg-emerald-500 selection:text-white overflow-x-hidden">
            <Helmet>
                <title>Create New Password | Majlisul Hamiyyeen OBA</title>
            </Helmet>

            <Navbar />

            <main className="pt-20 sm:pt-24 pb-16 px-4 sm:px-6 lg:px-8 flex-grow flex items-center justify-center relative overflow-hidden">
                <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(16,185,129,0.12),transparent_55%)] pointer-events-none"
                />

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45 }}
                    className="w-full max-w-md bg-slate-900/85 border border-slate-800 rounded-3xl p-6 sm:p-9 backdrop-blur-xl shadow-2xl relative z-10 space-y-6"
                >
                    {/* Header */}
                    <div className="text-center space-y-2">
                        <div className="w-16 h-16 mx-auto rounded-2xl bg-white border-2 border-emerald-400/50 p-1.5 shadow-xl shadow-emerald-950/60">
                            <img
                                src={logoImg}
                                alt="Majlisul Hamiyyeen Crest"
                                className="w-full h-full object-contain"
                            />
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight pt-1">
                            Create New Password
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-400">
                            Set a strong new password for your Majlisul Hamiyyeen account.
                        </p>
                    </div>

                    {/* State 1: Verifying link */}
                    {checkingSession ? (
                        <div className="py-10 flex flex-col items-center justify-center gap-3 text-emerald-400">
                            <Loader2 size={32} className="animate-spin" />
                            <p className="text-xs text-slate-400">Verifying your recovery link...</p>
                        </div>
                    ) : success ? (
                        /* State 2: Password Updated Successfully */
                        <div className="p-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-4">
                            <CheckCircle2 size={42} className="mx-auto text-emerald-400" />
                            <h2 className="text-lg font-extrabold text-white">Password Updated!</h2>
                            <p className="text-xs text-slate-300 leading-relaxed">
                                Your password has been changed successfully. Redirecting you to the login page...
                            </p>
                            <Link
                                to="/login"
                                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors"
                            >
                                <span>Sign In Now</span>
                                <ArrowRight size={14} />
                            </Link>
                        </div>
                    ) : linkExpiredMsg && !sessionReady ? (
                        /* State 3: Link Invalid or Expired */
                        <div className="p-6 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-center space-y-4">
                            <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center">
                                <KeyRound size={24} />
                            </div>
                            <h2 className="text-base font-extrabold text-white">Reset Link Expired or Invalid</h2>
                            <p className="text-xs text-rose-200/90 leading-relaxed">
                                {linkExpiredMsg}
                            </p>
                            <div className="flex flex-col gap-2.5 pt-1">
                                <Link
                                    to="/forgot-password"
                                    className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors inline-flex items-center justify-center gap-2"
                                >
                                    <span>Request New Reset Link</span>
                                    <ArrowRight size={14} />
                                </Link>
                                <Link
                                    to="/login"
                                    className="text-xs text-slate-400 hover:text-white font-semibold py-1"
                                >
                                    Back to Login
                                </Link>
                            </div>
                        </div>
                    ) : (
                        /* State 4: Ready to Create New Password */
                        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                            {error && (
                                <div
                                    role="alert"
                                    className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs leading-relaxed"
                                >
                                    <AlertCircle size={16} className="shrink-0 mt-0.5 text-rose-400" />
                                    <span>{error}</span>
                                </div>
                            )}

                            <div>
                                <label htmlFor="new-password" className="block text-xs font-bold text-slate-300 mb-1.5">
                                    New Password *
                                </label>
                                <div className="relative">
                                    <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                                    <input
                                        id="new-password"
                                        type={showPassword ? 'text' : 'password'}
                                        required
                                        minLength={6}
                                        value={password}
                                        onChange={(e) => {
                                            setError('');
                                            setPassword(e.target.value);
                                        }}
                                        placeholder="At least 6 characters"
                                        className="w-full pl-10 pr-11 py-3 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((v) => !v)}
                                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
                                    >
                                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                    </button>
                                </div>

                                {password && (
                                    <div className="flex items-center gap-2 mt-2">
                                        <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                                            <div
                                                className={`h-full transition-all ${passwordStrength.color}`}
                                                style={{ width: `${(passwordStrength.score / 4) * 100}%` }}
                                            />
                                        </div>
                                        <span className="text-[10px] font-bold text-slate-400">
                                            {passwordStrength.label}
                                        </span>
                                    </div>
                                )}
                            </div>

                            <div>
                                <label htmlFor="confirm-password" className="block text-xs font-bold text-slate-300 mb-1.5">
                                    Confirm New Password *
                                </label>
                                <div className="relative">
                                    <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                                    <input
                                        id="confirm-password"
                                        type={showConfirm ? 'text' : 'password'}
                                        required
                                        minLength={6}
                                        value={confirmPassword}
                                        onChange={(e) => {
                                            setError('');
                                            setConfirmPassword(e.target.value);
                                        }}
                                        placeholder="Re-enter your new password"
                                        className="w-full pl-10 pr-11 py-3 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowConfirm((v) => !v)}
                                        aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
                                    >
                                        {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                                    </button>
                                </div>

                                {confirmPassword && (
                                    <p
                                        className={`text-[11px] font-semibold mt-1.5 ${
                                            passwordsMatch ? 'text-emerald-400' : 'text-rose-400'
                                        }`}
                                    >
                                        {passwordsMatch ? 'Passwords match ✓' : 'Passwords do not match'}
                                    </p>
                                )}
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full py-3.5 mt-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 disabled:opacity-60 text-white text-sm font-bold transition-all shadow-xl shadow-emerald-950/50 flex items-center justify-center gap-2"
                            >
                                {loading ? (
                                    <>
                                        <Loader2 size={16} className="animate-spin" />
                                        <span>Saving New Password...</span>
                                    </>
                                ) : (
                                    <>
                                        <ShieldCheck size={17} />
                                        <span>Save New Password</span>
                                    </>
                                )}
                            </button>
                        </form>
                    )}
                </motion.div>
            </main>

            <Footer />
        </div>
    );
}
