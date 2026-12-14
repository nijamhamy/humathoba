import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { motion } from 'framer-motion';
import {
    Mail,
    Lock,
    Eye,
    EyeOff,
    ArrowRight,
    Loader2,
    AlertCircle,
    ShieldCheck,
} from 'lucide-react';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import logoImg from '../../assets/logo.png';
import { supabase } from '../../supabaseClient';
import { useAuth } from '../../context/AuthContext';

export default function LoginPage() {
    const navigate = useNavigate();
    const location = useLocation();
    const { user, isAdmin, loading: authLoading } = useAuth();

    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');

    const [formData, setFormData] = useState({
        email: '',
        password: '',
    });

    useEffect(() => {
        if (!authLoading && user) {
            const target =
                location.state?.from?.pathname || (isAdmin ? '/admin/dashboard' : '/member/dashboard');
            navigate(target, { replace: true });
        }
    }, [authLoading, user, isAdmin, navigate, location.state]);

    const handleChange = (e) => {
        setErrorMsg('');
        setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMsg('');

        const cleanEmail = formData.email.trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            setErrorMsg('Please enter a valid email address.');
            return;
        }
        if (!formData.password || formData.password.length < 6) {
            setErrorMsg('Please enter your password (at least 6 characters).');
            return;
        }

        setLoading(true);
        try {
            const { error: authError } = await supabase.auth.signInWithPassword({
                email: cleanEmail,
                password: formData.password,
            });

            if (authError) throw authError;

            const { data: userData, error: userError } = await supabase
                .from('users')
                .select('role_id, email, approval_status, roles(role_name)')
                .ilike('email', cleanEmail)
                .maybeSingle();

            if (userError) throw userError;

            const isAdminAccount =
                userData?.role_id === 1 ||
                userData?.roles?.role_name === 'super_admin' ||
                userData?.roles?.role_name === 'admin' ||
                cleanEmail === 'amnijam60@gmail.com';

            if (isAdminAccount) {
                navigate('/admin/dashboard', { replace: true });
                return;
            }

            if (userData?.approval_status === 'approved') {
                navigate('/member/dashboard', { replace: true });
            } else if (userData?.approval_status === 'pending') {
                await supabase.auth.signOut();
                setErrorMsg(
                    'Your registration is pending admin approval. You will gain portal access once verified.'
                );
            } else if (userData?.approval_status === 'rejected') {
                await supabase.auth.signOut();
                setErrorMsg(
                    'Your membership registration request was rejected. Please contact the OBA administration.'
                );
            } else if (!userData) {
                await supabase.auth.signOut();
                setErrorMsg(
                    'No alumni profile found for this account. Please register or contact support.'
                );
            } else {
                navigate('/member/dashboard', { replace: true });
            }
        } catch (err) {
            const msg = err?.message?.toLowerCase().includes('invalid login')
                ? 'Incorrect email or password. Please double-check and try again.'
                : err?.message || 'Unable to sign in right now. Please try again.';
            setErrorMsg(msg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="bg-slate-950 min-h-screen text-slate-100 flex flex-col justify-between font-sans selection:bg-emerald-500 selection:text-white overflow-x-hidden">
            <Helmet>
                <title>Member Login | Majlisul Hamiyyeen OBA</title>
            </Helmet>

            <Navbar />

            <main className="pt-20 sm:pt-24 pb-14 px-4 sm:px-6 lg:px-8 flex-grow flex items-center justify-center relative overflow-hidden">
                <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(16,185,129,0.12),transparent_55%)] pointer-events-none"
                />

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    className="max-w-md w-full bg-slate-900/85 border border-slate-800 rounded-3xl p-6 sm:p-9 backdrop-blur-xl shadow-2xl relative z-10"
                >
                    {/* Header with Official Crest */}
                    <div className="text-center mb-7">
                        <div className="w-16 h-16 rounded-2xl bg-white border-2 border-emerald-400/50 p-1.5 mx-auto mb-4 shadow-xl shadow-emerald-950/60">
                            <img
                                src={logoImg}
                                alt="Majlisul Hamiyyeen Crest"
                                className="w-full h-full object-contain"
                            />
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                            Welcome Back
                        </h1>
                        <p className="text-slate-400 text-xs sm:text-sm mt-1.5">
                            Sign in to your Majlisul Hamiyyeen Alumni Portal
                        </p>
                    </div>

                    {/* Error Banner */}
                    {errorMsg && (
                        <div
                            role="alert"
                            className="mb-5 p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2.5 leading-relaxed"
                        >
                            <AlertCircle size={16} className="shrink-0 mt-0.5 text-rose-400" />
                            <span>{errorMsg}</span>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                        {/* Email Input */}
                        <div>
                            <label htmlFor="login-email" className="block text-xs font-bold text-slate-300 mb-1.5">
                                Email Address *
                            </label>
                            <div className="relative">
                                <Mail size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                                <input
                                    id="login-email"
                                    type="email"
                                    name="email"
                                    autoComplete="email"
                                    required
                                    value={formData.email}
                                    onChange={handleChange}
                                    placeholder="example@gmail.com"
                                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-11 pr-4 py-3 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none transition-colors"
                                />
                            </div>
                        </div>

                        {/* Password Input */}
                        <div>
                            <div className="flex justify-between items-center mb-1.5">
                                <label htmlFor="login-password" className="block text-xs font-bold text-slate-300">
                                    Password *
                                </label>
                                <Link
                                    to="/forgot-password"
                                    className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold transition-colors"
                                >
                                    Forgot Password?
                                </Link>
                            </div>
                            <div className="relative">
                                <Lock size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                                <input
                                    id="login-password"
                                    type={showPassword ? 'text' : 'password'}
                                    name="password"
                                    autoComplete="current-password"
                                    required
                                    value={formData.password}
                                    onChange={handleChange}
                                    placeholder="Enter your password"
                                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-11 pr-11 py-3 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none transition-colors"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((v) => !v)}
                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white transition-colors"
                                >
                                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                                </button>
                            </div>
                        </div>

                        {/* Submit Button */}
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full py-3.5 mt-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-bold text-sm shadow-xl shadow-emerald-950/50 transition-all flex items-center justify-center gap-2 group disabled:opacity-50"
                        >
                            {loading ? (
                                <>
                                    <Loader2 size={17} className="animate-spin" />
                                    <span>Signing In...</span>
                                </>
                            ) : (
                                <>
                                    <span>Sign In to Portal</span>
                                    <ArrowRight size={17} className="group-hover:translate-x-1 transition-transform" />
                                </>
                            )}
                        </button>
                    </form>

                    {/* Footer Link */}
                    <div className="mt-7 pt-5 border-t border-slate-800/80 text-center space-y-2">
                        <p className="text-xs text-slate-400">
                            New to Majlisul Hamiyyeen?{' '}
                            <Link to="/register" className="text-emerald-400 font-bold hover:underline">
                                Create Member Account
                            </Link>
                        </p>
                        <p className="inline-flex items-center gap-1.5 text-[11px] text-slate-500">
                            <ShieldCheck size={13} className="text-emerald-500/80" />
                            Protected alumni authentication
                        </p>
                    </div>
                </motion.div>
            </main>

            <Footer />
        </div>
    );
}
