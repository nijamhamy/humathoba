import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { motion } from 'framer-motion';
import {
    Mail,
    ArrowRight,
    ArrowLeft,
    Loader2,
    CheckCircle2,
    AlertCircle,
    RefreshCw,
} from 'lucide-react';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import logoImg from '../../assets/logo.png';
import { supabase } from '../../supabaseClient';

export default function ForgotPassword() {
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [cooldown, setCooldown] = useState(0);

    useEffect(() => {
        if (cooldown <= 0) return;
        const timer = setInterval(() => {
            setCooldown((c) => (c > 0 ? c - 1 : 0));
        }, 1000);
        return () => clearInterval(timer);
    }, [cooldown]);

    const sendResetEmail = async (targetEmail) => {
        const cleanEmail = targetEmail.trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            setErrorMsg('Please enter a valid registered email address.');
            return;
        }

        setLoading(true);
        setErrorMsg('');
        try {
            const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
                redirectTo: `${window.location.origin}/reset-password`,
            });

            if (error) throw error;

            setEmail(cleanEmail);
            setSubmitted(true);
            setCooldown(60);
        } catch (err) {
            setErrorMsg(
                err?.message || 'Failed to send password reset link. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        await sendResetEmail(email);
    };

    return (
        <div className="bg-slate-950 min-h-screen text-slate-100 flex flex-col justify-between font-sans selection:bg-emerald-500 selection:text-white overflow-x-hidden">
            <Helmet>
                <title>Forgot Password | Majlisul Hamiyyeen OBA</title>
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
                    className="max-w-md w-full bg-slate-900/85 border border-slate-800 rounded-3xl p-6 sm:p-9 backdrop-blur-xl shadow-2xl relative z-10"
                >
                    <div className="text-center mb-7">
                        <div className="w-16 h-16 rounded-2xl bg-white border-2 border-emerald-400/50 p-1.5 mx-auto mb-4 shadow-xl shadow-emerald-950/60">
                            <img
                                src={logoImg}
                                alt="Majlisul Hamiyyeen Crest"
                                className="w-full h-full object-contain"
                            />
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                            Reset Your Password
                        </h1>
                        <p className="text-slate-400 text-xs sm:text-sm mt-1.5 leading-relaxed">
                            {submitted
                                ? 'We sent a secure password reset link to your email.'
                                : 'Enter your registered email address and we will send you a link to create a new password.'}
                        </p>
                    </div>

                    {errorMsg && (
                        <div
                            role="alert"
                            className="mb-5 p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2.5 leading-relaxed"
                        >
                            <AlertCircle size={16} className="shrink-0 mt-0.5 text-rose-400" />
                            <span>{errorMsg}</span>
                        </div>
                    )}

                    {submitted ? (
                        <div className="space-y-5 text-center">
                            <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-3">
                                <CheckCircle2 size={38} className="text-emerald-400 mx-auto" />
                                <h2 className="text-base font-extrabold text-white">Check Your Inbox</h2>
                                <p className="text-xs text-slate-300 leading-relaxed">
                                    A recovery link has been sent to{' '}
                                    <span className="text-emerald-300 font-bold break-all">{email}</span>.
                                    Click the link in the email to set your new password.
                                </p>
                                <p className="text-[11px] text-slate-400">
                                    Tip: Check your Spam / Promotions folder if you don&apos;t see it within a minute.
                                </p>
                            </div>

                            <div className="flex flex-col gap-2.5">
                                <button
                                    type="button"
                                    disabled={loading || cooldown > 0}
                                    onClick={() => sendResetEmail(email)}
                                    className="w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-white text-xs font-bold transition-colors flex items-center justify-center gap-2"
                                >
                                    {loading ? (
                                        <Loader2 size={14} className="animate-spin" />
                                    ) : (
                                        <RefreshCw size={14} />
                                    )}
                                    <span>
                                        {cooldown > 0
                                            ? `Resend Link in ${cooldown}s`
                                            : 'Resend Recovery Email'}
                                    </span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => {
                                        setSubmitted(false);
                                        setErrorMsg('');
                                    }}
                                    className="w-full py-2.5 rounded-xl text-xs font-semibold text-slate-400 hover:text-white transition-colors"
                                >
                                    Use a Different Email Address
                                </button>
                            </div>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                            <div>
                                <label htmlFor="forgot-email" className="block text-xs font-bold text-slate-300 mb-1.5">
                                    Registered Email Address *
                                </label>
                                <div className="relative">
                                    <Mail size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                                    <input
                                        id="forgot-email"
                                        type="email"
                                        autoComplete="email"
                                        required
                                        value={email}
                                        onChange={(e) => {
                                            setErrorMsg('');
                                            setEmail(e.target.value);
                                        }}
                                        placeholder="example@gmail.com"
                                        className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-11 pr-4 py-3 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none transition-colors"
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 disabled:opacity-50 text-white font-bold text-sm shadow-xl shadow-emerald-950/50 transition-all flex items-center justify-center gap-2 group"
                            >
                                {loading ? (
                                    <>
                                        <Loader2 size={17} className="animate-spin" />
                                        <span>Sending Reset Link...</span>
                                    </>
                                ) : (
                                    <>
                                        <span>Send Password Reset Link</span>
                                        <ArrowRight size={17} className="group-hover:translate-x-1 transition-transform" />
                                    </>
                                )}
                            </button>
                        </form>
                    )}

                    <div className="mt-7 pt-5 border-t border-slate-800/80 text-center">
                        <Link
                            to="/login"
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400 hover:text-emerald-300 transition-colors"
                        >
                            <ArrowLeft size={14} />
                            <span>Back to Member Login</span>
                        </Link>
                    </div>
                </motion.div>
            </main>

            <Footer />
        </div>
    );
}
