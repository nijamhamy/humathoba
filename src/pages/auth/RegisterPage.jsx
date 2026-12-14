import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { motion, AnimatePresence } from 'framer-motion';
import {
    User,
    Mail,
    Phone,
    GraduationCap,
    Briefcase,
    Building2,
    MapPin,
    Lock,
    Eye,
    EyeOff,
    ArrowRight,
    ArrowLeft,
    CheckCircle2,
    Loader2,
    X,
    Camera,
    AlertCircle,
    Hash,
} from 'lucide-react';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import CountrySelect from '../../components/ui/CountrySelect';
import logoImg from '../../assets/logo.png';
import { WORLD_COUNTRIES, SRI_LANKA_DISTRICTS } from '../../data/countries';
import { supabase } from '../../supabaseClient';

const CURRENT_YEAR = new Date().getFullYear();

const STEPS = [
    { num: 1, label: 'Account & Photo' },
    { num: 2, label: 'College Batch' },
    { num: 3, label: 'Career & Country' },
];

export default function RegisterPage() {
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [assignedMemberCode, setAssignedMemberCode] = useState('');
    const [errorMsg, setErrorMsg] = useState('');
    const [fieldErrors, setFieldErrors] = useState({});

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    // Mandatory Profile Photo State
    const [imagePreview, setImagePreview] = useState(null);
    const [imageBase64, setImageBase64] = useState(null);
    const fileInputRef = useRef(null);

    const [formData, setFormData] = useState({
        fullName: '',
        email: '',
        phone: '',
        password: '',
        confirmPassword: '',
        batchYear: '',
        indexNumber: '',
        occupation: '',
        company: '',
        country: '',
        district: '',
        address: '',
    });

    const clearFieldError = (field) => {
        setFieldErrors((prev) => {
            if (!prev[field]) return prev;
            const next = { ...prev };
            delete next[field];
            return next;
        });
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setErrorMsg('');
        clearFieldError(name);
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    // Compress & validate mandatory profile photo
    const handleImageChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!file.type?.startsWith('image/')) {
            setFieldErrors((prev) => ({ ...prev, photo: 'Please select a valid image file (JPG, PNG, WebP).' }));
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            setFieldErrors((prev) => ({ ...prev, photo: 'Profile photo must be smaller than 5MB.' }));
            return;
        }

        setErrorMsg('');
        clearFieldError('photo');

        const reader = new FileReader();
        reader.onerror = () => {
            setFieldErrors((prev) => ({ ...prev, photo: 'Could not read image file. Please try another photo.' }));
        };
        reader.onload = (event) => {
            const img = new Image();
            img.onerror = () => {
                setFieldErrors((prev) => ({ ...prev, photo: 'Invalid or corrupted image file.' }));
            };
            img.onload = () => {
                const canvas = document.createElement('canvas');
                let width = img.width;
                let height = img.height;
                const maxDim = 420;

                if (width > height && width > maxDim) {
                    height = Math.round((height * maxDim) / width);
                    width = maxDim;
                } else if (height > maxDim) {
                    width = Math.round((width * maxDim) / height);
                    height = maxDim;
                }

                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);

                const compressed = canvas.toDataURL('image/jpeg', 0.78);
                setImagePreview(compressed);
                setImageBase64(compressed);
            };
            img.src = event.target.result;
        };
        reader.readAsDataURL(file);
    };

    const handleRemoveImage = () => {
        setImagePreview(null);
        setImageBase64(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    // Password strength helper
    const passwordStrength = (() => {
        const pw = formData.password;
        if (!pw) return { label: '', score: 0, color: 'bg-slate-800' };
        let score = 0;
        if (pw.length >= 6) score++;
        if (pw.length >= 8) score++;
        if (/[A-Z]/.test(pw) || /[0-9]/.test(pw)) score++;
        if (/[^A-Za-z0-9]/.test(pw)) score++;
        if (score <= 1) return { label: 'Weak', score: 1, color: 'bg-rose-500' };
        if (score <= 2) return { label: 'Fair', score: 2, color: 'bg-amber-500' };
        if (score === 3) return { label: 'Good', score: 3, color: 'bg-teal-400' };
        return { label: 'Strong', score: 4, color: 'bg-emerald-500' };
    })();

    // Step-by-step validations
    const validateStep1 = () => {
        const errs = {};
        if (!imageBase64) {
            errs.photo = 'Profile photo is mandatory. Please upload your photo to continue.';
        }
        if (!formData.fullName.trim() || formData.fullName.trim().length < 3) {
            errs.fullName = 'Please enter your full name (at least 3 characters).';
        }
        const cleanEmail = formData.email.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            errs.email = 'Please enter a valid email address.';
        }
        const digits = formData.phone.replace(/\D/g, '');
        if (digits.length < 7 || digits.length > 15) {
            errs.phone = 'Please enter a valid phone / WhatsApp number (7–15 digits).';
        }
        if (formData.password.length < 6) {
            errs.password = 'Password must be at least 6 characters long.';
        }
        if (formData.password !== formData.confirmPassword) {
            errs.confirmPassword = 'Passwords do not match.';
        }
        setFieldErrors(errs);
        if (Object.keys(errs).length > 0) {
            setErrorMsg(Object.values(errs)[0]);
            return false;
        }
        return true;
    };

    const validateStep2 = () => {
        const errs = {};
        const yr = parseInt(formData.batchYear, 10);
        if (Number.isNaN(yr) || yr < 1950 || yr > CURRENT_YEAR) {
            errs.batchYear = `Please enter a valid graduation / batch year (1950 – ${CURRENT_YEAR}).`;
        }
        setFieldErrors(errs);
        if (Object.keys(errs).length > 0) {
            setErrorMsg(Object.values(errs)[0]);
            return false;
        }
        return true;
    };

    const validateStep3 = () => {
        const errs = {};
        if (!formData.occupation.trim() || formData.occupation.trim().length < 2) {
            errs.occupation = 'Please enter your current occupation or profession.';
        }
        if (!formData.country || !WORLD_COUNTRIES.includes(formData.country)) {
            errs.country = 'Please select your country from the dropdown list.';
        }
        if (!formData.district || !SRI_LANKA_DISTRICTS.includes(formData.district)) {
            errs.district = 'Please select your Sri Lanka district from the list.';
        }
        setFieldErrors(errs);
        if (Object.keys(errs).length > 0) {
            setErrorMsg(Object.values(errs)[0]);
            return false;
        }
        return true;
    };

    const handleNext = (e) => {
        e.preventDefault();
        setErrorMsg('');
        if (step === 1 && !validateStep1()) return;
        if (step === 2 && !validateStep2()) return;
        if (step < 3) setStep((s) => s + 1);
    };

    const handlePrev = () => {
        setErrorMsg('');
        setFieldErrors({});
        if (step > 1) setStep((s) => s - 1);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMsg('');

        // Final safety check on mandatory photo + Step 3 fields
        if (!imageBase64) {
            setStep(1);
            setFieldErrors({ photo: 'Profile photo is mandatory. Please upload your photo.' });
            setErrorMsg('Profile photo is mandatory. Please upload your photo.');
            return;
        }
        if (!validateStep3()) return;

        setLoading(true);
        const cleanEmail = formData.email.trim().toLowerCase();

        try {
            const { error: authError } = await supabase.auth.signUp({
                email: cleanEmail,
                password: formData.password,
            });
            if (authError) throw authError;

            const baseInsert = {
                full_name: formData.fullName.trim(),
                email: cleanEmail,
                phone: formData.phone.trim(),
                password_hash: 'PROTECTED_BY_SUPABASE_AUTH',
                batch_year: parseInt(formData.batchYear, 10),
                index_number: formData.indexNumber?.trim() || null,
                occupation: formData.occupation.trim(),
                company_name: formData.company?.trim() || null,
                country: formData.country,
                district: formData.district || null,
                address: formData.address?.trim() || null,
                profile_image_url: imageBase64,
                approval_status: 'pending',
            };

            let insertedUser = null;
            let dbError = null;

            const attempt1 = await supabase
                .from('users')
                .insert([baseInsert])
                .select('member_code')
                .maybeSingle();

            insertedUser = attempt1.data;
            dbError = attempt1.error;

            if (dbError && String(dbError.message || '').toLowerCase().includes('district')) {
                const { district: _skipDistrict, ...fallbackInsert } = baseInsert;
                const attempt2 = await supabase
                    .from('users')
                    .insert([fallbackInsert])
                    .select('member_code')
                    .maybeSingle();
                insertedUser = attempt2.data;
                dbError = attempt2.error;
            }

            if (dbError) throw dbError;

            if (insertedUser?.member_code) {
                setAssignedMemberCode(insertedUser.member_code);
            }

            await supabase.auth.signOut();
            setSubmitted(true);
        } catch (err) {
            setErrorMsg(err?.message || 'An error occurred during registration. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="bg-slate-950 min-h-screen text-slate-100 flex flex-col justify-between font-sans selection:bg-emerald-500 selection:text-white overflow-x-hidden">
            <Helmet>
                <title>Member Registration | Majlisul Hamiyyeen OBA</title>
            </Helmet>

            <Navbar />

            <main className="pt-20 sm:pt-24 pb-16 px-4 sm:px-6 lg:px-8 flex-grow flex items-center justify-center relative overflow-hidden">
                <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(16,185,129,0.12),transparent_55%)] pointer-events-none"
                />

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45 }}
                    className="max-w-xl w-full bg-slate-900/85 border border-slate-800 rounded-3xl p-5 sm:p-9 backdrop-blur-xl shadow-2xl relative z-10"
                >
                    {submitted ? (
                        <div className="py-10 text-center space-y-5">
                            <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                                <CheckCircle2 size={34} />
                            </div>
                            <h1 className="text-2xl sm:text-3xl font-black text-white">
                                Registration Submitted!
                            </h1>
                            {assignedMemberCode && (
                                <div className="inline-flex flex-col items-center gap-1 px-6 py-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/40">
                                    <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">
                                        Your Permanent Alumni ID
                                    </span>
                                    <span className="text-xl sm:text-2xl font-mono font-black text-white tracking-wider">
                                        {assignedMemberCode}
                                    </span>
                                </div>
                            )}
                            <p className="text-xs sm:text-sm text-slate-300 max-w-md mx-auto leading-relaxed">
                                Jazakallahu Khairan, <strong className="text-white">{formData.fullName}</strong>. Your Majlisul Hamiyyeen alumni registration is now under admin review. Your Alumni ID is permanently assigned to you and will never change.
                            </p>
                            <div className="pt-2">
                                <Link
                                    to="/login"
                                    className="inline-flex items-center gap-2 px-7 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-lg shadow-emerald-950/50 transition-all"
                                >
                                    <span>Go to Member Login</span>
                                    <ArrowRight size={16} />
                                </Link>
                            </div>
                        </div>
                    ) : (
                        <>
                            {/* Header */}
                            <div className="text-center mb-6">
                                <div className="w-14 h-14 rounded-2xl bg-white border-2 border-emerald-400/50 p-1.5 mx-auto mb-3 shadow-lg">
                                    <img
                                        src={logoImg}
                                        alt="Majlisul Hamiyyeen Crest"
                                        className="w-full h-full object-contain"
                                    />
                                </div>
                                <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                                    Join Majlisul Hamiyyeen
                                </h1>
                                <p className="text-slate-400 text-xs sm:text-sm mt-1">
                                    Complete the 3 quick steps to register as a verified alumni member
                                </p>
                            </div>

                            {/* Step Progress Indicator */}
                            <div className="grid grid-cols-3 gap-2 mb-6">
                                {STEPS.map((s) => {
                                    const active = step === s.num;
                                    const done = step > s.num;
                                    return (
                                        <div
                                            key={s.num}
                                            className={`flex flex-col items-center gap-1.5 p-2.5 rounded-2xl border transition-all ${
                                                active
                                                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                                    : done
                                                        ? 'bg-slate-950/80 border-emerald-500/30 text-emerald-400'
                                                        : 'bg-slate-950/50 border-slate-800 text-slate-500'
                                            }`}
                                        >
                                            <div
                                                className={`w-6 h-6 rounded-full text-xs font-extrabold flex items-center justify-center ${
                                                    done
                                                        ? 'bg-emerald-500 text-slate-950'
                                                        : active
                                                            ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400'
                                                            : 'bg-slate-800 text-slate-400'
                                                }`}
                                            >
                                                {done ? <CheckCircle2 size={14} /> : s.num}
                                            </div>
                                            <span className="text-[10px] sm:text-[11px] font-bold text-center leading-tight">
                                                {s.label}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Global Error Alert */}
                            {errorMsg && (
                                <div
                                    role="alert"
                                    className="mb-5 p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2.5 leading-relaxed"
                                >
                                    <AlertCircle size={16} className="shrink-0 mt-0.5 text-rose-400" />
                                    <span>{errorMsg}</span>
                                </div>
                            )}

                            <form onSubmit={step === 3 ? handleSubmit : handleNext} noValidate>
                                <AnimatePresence mode="wait">
                                    {/* ================= STEP 1: ACCOUNT & MANDATORY PHOTO ================= */}
                                    {step === 1 && (
                                        <motion.div
                                            key="step-1"
                                            initial={{ opacity: 0, x: 16 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            exit={{ opacity: 0, x: -16 }}
                                            transition={{ duration: 0.22 }}
                                            className="space-y-4"
                                        >
                                            {/* Mandatory Profile Photo Upload Card */}
                                            <div
                                                className={`p-4 rounded-2xl border-2 border-dashed transition-colors ${
                                                    fieldErrors.photo
                                                        ? 'border-rose-500/70 bg-rose-500/5'
                                                        : imagePreview
                                                            ? 'border-emerald-500/50 bg-emerald-500/5'
                                                            : 'border-slate-700 bg-slate-950/60 hover:border-emerald-500/40'
                                                }`}
                                            >
                                                <div className="flex flex-col sm:flex-row items-center gap-4">
                                                    <div className="relative shrink-0">
                                                        <button
                                                            type="button"
                                                            onClick={() => fileInputRef.current?.click()}
                                                            aria-label="Upload profile photo"
                                                            className="w-20 h-20 rounded-2xl bg-slate-900 border-2 border-emerald-500/40 overflow-hidden flex items-center justify-center shadow-lg hover:scale-105 transition-transform"
                                                        >
                                                            {imagePreview ? (
                                                                <img
                                                                    src={imagePreview}
                                                                    alt="Profile preview"
                                                                    className="w-full h-full object-cover"
                                                                />
                                                            ) : (
                                                                <Camera size={26} className="text-emerald-400" />
                                                            )}
                                                        </button>

                                                        {imagePreview && (
                                                            <button
                                                                type="button"
                                                                onClick={handleRemoveImage}
                                                                aria-label="Remove profile photo"
                                                                className="absolute -top-2 -right-2 p-1 rounded-full bg-rose-600 hover:bg-rose-500 text-white shadow-md"
                                                            >
                                                                <X size={12} />
                                                            </button>
                                                        )}
                                                    </div>

                                                    <div className="flex-1 text-center sm:text-left space-y-1.5">
                                                        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                                                            <span className="text-xs font-bold text-white">
                                                                Profile Photo *
                                                            </span>
                                                            {imagePreview ? (
                                                                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                                                                    Photo Uploaded ✓
                                                                </span>
                                                            ) : (
                                                                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-bold">
                                                                    Mandatory
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="text-[11px] text-slate-400">
                                                            Please upload a clear face photo for your alumni profile &amp; official ID card (max 5MB).
                                                        </p>
                                                        <button
                                                            type="button"
                                                            onClick={() => fileInputRef.current?.click()}
                                                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-emerald-600 text-white text-xs font-bold transition-colors"
                                                        >
                                                            <Camera size={13} />
                                                            <span>{imagePreview ? 'Change Photo' : 'Upload Photo'}</span>
                                                        </button>
                                                    </div>

                                                    <input
                                                        ref={fileInputRef}
                                                        type="file"
                                                        accept="image/*"
                                                        onChange={handleImageChange}
                                                        className="hidden"
                                                    />
                                                </div>

                                                {fieldErrors.photo && (
                                                    <p className="text-[11px] text-rose-400 font-semibold mt-2.5 text-center sm:text-left">
                                                        {fieldErrors.photo}
                                                    </p>
                                                )}
                                            </div>

                                            {/* Full Name */}
                                            <div>
                                                <label htmlFor="reg-name" className="block text-xs font-bold text-slate-300 mb-1.5">
                                                    Full Name *
                                                </label>
                                                <div className="relative">
                                                    <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                                                    <input
                                                        id="reg-name"
                                                        type="text"
                                                        name="fullName"
                                                        value={formData.fullName}
                                                        onChange={handleChange}
                                                        placeholder="e.g., Mohamed Ahamed"
                                                        className={`w-full bg-slate-950 border rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none ${
                                                            fieldErrors.fullName ? 'border-rose-500/70' : 'border-slate-800 focus:border-emerald-500'
                                                        }`}
                                                    />
                                                </div>
                                                {fieldErrors.fullName && (
                                                    <p className="text-[11px] text-rose-400 mt-1">{fieldErrors.fullName}</p>
                                                )}
                                            </div>

                                            {/* Email & Phone */}
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                <div>
                                                    <label htmlFor="reg-email" className="block text-xs font-bold text-slate-300 mb-1.5">
                                                        Email Address *
                                                    </label>
                                                    <div className="relative">
                                                        <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                                                        <input
                                                            id="reg-email"
                                                            type="email"
                                                            name="email"
                                                            value={formData.email}
                                                            onChange={handleChange}
                                                            placeholder="you@gmail.com"
                                                            className={`w-full bg-slate-950 border rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none ${
                                                                fieldErrors.email ? 'border-rose-500/70' : 'border-slate-800 focus:border-emerald-500'
                                                            }`}
                                                        />
                                                    </div>
                                                    {fieldErrors.email && (
                                                        <p className="text-[11px] text-rose-400 mt-1">{fieldErrors.email}</p>
                                                    )}
                                                </div>

                                                <div>
                                                    <label htmlFor="reg-phone" className="block text-xs font-bold text-slate-300 mb-1.5">
                                                        Phone / WhatsApp *
                                                    </label>
                                                    <div className="relative">
                                                        <Phone size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                                                        <input
                                                            id="reg-phone"
                                                            type="tel"
                                                            name="phone"
                                                            value={formData.phone}
                                                            onChange={handleChange}
                                                            placeholder="+94 77 123 4567"
                                                            className={`w-full bg-slate-950 border rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none ${
                                                                fieldErrors.phone ? 'border-rose-500/70' : 'border-slate-800 focus:border-emerald-500'
                                                            }`}
                                                        />
                                                    </div>
                                                    {fieldErrors.phone && (
                                                        <p className="text-[11px] text-rose-400 mt-1">{fieldErrors.phone}</p>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Password & Confirm Password */}
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                <div>
                                                    <label htmlFor="reg-password" className="block text-xs font-bold text-slate-300 mb-1.5">
                                                        Password *
                                                    </label>
                                                    <div className="relative">
                                                        <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                                                        <input
                                                            id="reg-password"
                                                            type={showPassword ? 'text' : 'password'}
                                                            name="password"
                                                            value={formData.password}
                                                            onChange={handleChange}
                                                            placeholder="Min. 6 characters"
                                                            className={`w-full bg-slate-950 border rounded-xl pl-10 pr-10 py-3 text-sm text-white placeholder-slate-500 focus:outline-none ${
                                                                fieldErrors.password ? 'border-rose-500/70' : 'border-slate-800 focus:border-emerald-500'
                                                            }`}
                                                        />
                                                        <button
                                                            type="button"
                                                            onClick={() => setShowPassword((v) => !v)}
                                                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                                                        >
                                                            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                                        </button>
                                                    </div>
                                                    {formData.password && (
                                                        <div className="flex items-center gap-2 mt-1.5">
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
                                                    {fieldErrors.password && (
                                                        <p className="text-[11px] text-rose-400 mt-1">{fieldErrors.password}</p>
                                                    )}
                                                </div>

                                                <div>
                                                    <label htmlFor="reg-confirm" className="block text-xs font-bold text-slate-300 mb-1.5">
                                                        Confirm Password *
                                                    </label>
                                                    <div className="relative">
                                                        <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                                                        <input
                                                            id="reg-confirm"
                                                            type={showConfirmPassword ? 'text' : 'password'}
                                                            name="confirmPassword"
                                                            value={formData.confirmPassword}
                                                            onChange={handleChange}
                                                            placeholder="Re-enter password"
                                                            className={`w-full bg-slate-950 border rounded-xl pl-10 pr-10 py-3 text-sm text-white placeholder-slate-500 focus:outline-none ${
                                                                fieldErrors.confirmPassword ? 'border-rose-500/70' : 'border-slate-800 focus:border-emerald-500'
                                                            }`}
                                                        />
                                                        <button
                                                            type="button"
                                                            onClick={() => setShowConfirmPassword((v) => !v)}
                                                            aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                                                        >
                                                            {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                                        </button>
                                                    </div>
                                                    {fieldErrors.confirmPassword && (
                                                        <p className="text-[11px] text-rose-400 mt-1">{fieldErrors.confirmPassword}</p>
                                                    )}
                                                </div>
                                            </div>
                                        </motion.div>
                                    )}

                                    {/* ================= STEP 2: COLLEGE BATCH ================= */}
                                    {step === 2 && (
                                        <motion.div
                                            key="step-2"
                                            initial={{ opacity: 0, x: 16 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            exit={{ opacity: 0, x: -16 }}
                                            transition={{ duration: 0.22 }}
                                            className="space-y-4"
                                        >
                                            <div>
                                                <label htmlFor="reg-batch" className="block text-xs font-bold text-slate-300 mb-1.5">
                                                    Graduation / Batch Year *
                                                </label>
                                                <div className="relative">
                                                    <GraduationCap size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                                                    <input
                                                        id="reg-batch"
                                                        type="number"
                                                        name="batchYear"
                                                        min={1950}
                                                        max={CURRENT_YEAR}
                                                        value={formData.batchYear}
                                                        onChange={handleChange}
                                                        placeholder={`e.g., 2015 (1950 – ${CURRENT_YEAR})`}
                                                        className={`w-full bg-slate-950 border rounded-xl pl-11 pr-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none ${
                                                            fieldErrors.batchYear ? 'border-rose-500/70' : 'border-slate-800 focus:border-emerald-500'
                                                        }`}
                                                    />
                                                </div>
                                                {fieldErrors.batchYear && (
                                                    <p className="text-[11px] text-rose-400 mt-1">{fieldErrors.batchYear}</p>
                                                )}
                                            </div>

                                            <div>
                                                <label htmlFor="reg-index" className="block text-xs font-bold text-slate-300 mb-1.5">
                                                    College Index / Student ID (Optional)
                                                </label>
                                                <div className="relative">
                                                    <Hash size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                                                    <input
                                                        id="reg-index"
                                                        type="text"
                                                        name="indexNumber"
                                                        value={formData.indexNumber}
                                                        onChange={handleChange}
                                                        placeholder="Optional — e.g., HAM-2015-042"
                                                        className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                                                    />
                                                </div>
                                            </div>
                                        </motion.div>
                                    )}

                                    {/* ================= STEP 3: CAREER & WORLD COUNTRY SELECTOR ================= */}
                                    {step === 3 && (
                                        <motion.div
                                            key="step-3"
                                            initial={{ opacity: 0, x: 16 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            exit={{ opacity: 0, x: -16 }}
                                            transition={{ duration: 0.22 }}
                                            className="space-y-4"
                                        >
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                <div>
                                                    <label htmlFor="reg-occupation" className="block text-xs font-bold text-slate-300 mb-1.5">
                                                        Current Occupation *
                                                    </label>
                                                    <div className="relative">
                                                        <Briefcase size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                                                        <input
                                                            id="reg-occupation"
                                                            type="text"
                                                            name="occupation"
                                                            value={formData.occupation}
                                                            onChange={handleChange}
                                                            placeholder="e.g., Teacher, Engineer, Imam"
                                                            className={`w-full bg-slate-950 border rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none ${
                                                                fieldErrors.occupation ? 'border-rose-500/70' : 'border-slate-800 focus:border-emerald-500'
                                                            }`}
                                                        />
                                                    </div>
                                                    {fieldErrors.occupation && (
                                                        <p className="text-[11px] text-rose-400 mt-1">{fieldErrors.occupation}</p>
                                                    )}
                                                </div>

                                                <div>
                                                    <label htmlFor="reg-company" className="block text-xs font-bold text-slate-300 mb-1.5">
                                                        Company / Organization (Optional)
                                                    </label>
                                                    <div className="relative">
                                                        <Building2 size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                                                        <input
                                                            id="reg-company"
                                                            type="text"
                                                            name="company"
                                                            value={formData.company}
                                                            onChange={handleChange}
                                                            placeholder="Workplace or Institution"
                                                            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                                                        />
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Searchable & Scrollable World Countries Selector (Select-only!) */}
                                            <div>
                                                <label htmlFor="reg-country" className="block text-xs font-bold text-slate-300 mb-1.5">
                                                    Country of Residence *{' '}
                                                    <span className="text-[10px] font-normal text-slate-400">
                                                        (Select from list)
                                                    </span>
                                                </label>
                                                <CountrySelect
                                                    id="reg-country"
                                                    value={formData.country}
                                                    error={fieldErrors.country}
                                                    onChange={(selectedCountry) => {
                                                        setErrorMsg('');
                                                        clearFieldError('country');
                                                        setFormData((prev) => ({ ...prev, country: selectedCountry }));
                                                    }}
                                                />
                                                {fieldErrors.country && (
                                                    <p className="text-[11px] text-rose-400 mt-1">{fieldErrors.country}</p>
                                                )}
                                            </div>

                                            {/* 25 Districts of Sri Lanka Dropdown */}
                                            <div>
                                                <label htmlFor="reg-district" className="block text-xs font-bold text-slate-300 mb-1.5">
                                                    District (Sri Lanka — 25 Districts) *
                                                </label>
                                                <div className="relative">
                                                    <MapPin size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-400 pointer-events-none" />
                                                    <select
                                                        id="reg-district"
                                                        name="district"
                                                        value={formData.district}
                                                        onChange={handleChange}
                                                        className={`w-full bg-slate-950 border rounded-xl pl-10 pr-4 py-3 text-sm text-white focus:outline-none cursor-pointer ${
                                                            fieldErrors.district ? 'border-rose-500/70' : 'border-slate-800 focus:border-emerald-500'
                                                        }`}
                                                    >
                                                        <option value="" className="bg-slate-900">
                                                            Select your district...
                                                        </option>
                                                        {SRI_LANKA_DISTRICTS.map((dist) => (
                                                            <option key={dist} value={dist} className="bg-slate-900">
                                                                {dist}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </div>
                                                {fieldErrors.district && (
                                                    <p className="text-[11px] text-rose-400 mt-1">{fieldErrors.district}</p>
                                                )}
                                            </div>

                                            {/* Address */}
                                            <div>
                                                <label htmlFor="reg-address" className="block text-xs font-bold text-slate-300 mb-1.5">
                                                    Residential Address (Optional)
                                                </label>
                                                <div className="relative">
                                                    <MapPin size={16} className="absolute left-3.5 top-3.5 text-slate-500" />
                                                    <textarea
                                                        id="reg-address"
                                                        name="address"
                                                        rows={2}
                                                        value={formData.address}
                                                        onChange={handleChange}
                                                        placeholder="City / Street address"
                                                        className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                                                    />
                                                </div>
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>

                                {/* Navigation Buttons */}
                                <div className="flex items-center gap-3 pt-6 mt-6 border-t border-slate-800/80">
                                    {step > 1 && (
                                        <button
                                            type="button"
                                            onClick={handlePrev}
                                            className="px-5 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-sm transition-colors inline-flex items-center gap-1.5"
                                        >
                                            <ArrowLeft size={16} />
                                            <span>Back</span>
                                        </button>
                                    )}

                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="flex-1 py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 disabled:opacity-50 text-white font-bold text-sm shadow-xl shadow-emerald-950/50 transition-all flex items-center justify-center gap-2"
                                    >
                                        {loading ? (
                                            <>
                                                <Loader2 size={17} className="animate-spin" />
                                                <span>Submitting...</span>
                                            </>
                                        ) : step < 3 ? (
                                            <>
                                                <span>Continue</span>
                                                <ArrowRight size={17} />
                                            </>
                                        ) : (
                                            <>
                                                <CheckCircle2 size={17} />
                                                <span>Complete Registration</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                            </form>

                            <p className="text-center text-xs text-slate-400 mt-6">
                                Already a registered member?{' '}
                                <Link to="/login" className="text-emerald-400 font-bold hover:underline">
                                    Sign in here
                                </Link>
                            </p>
                        </>
                    )}
                </motion.div>
            </main>

            <Footer />
        </div>
    );
}
