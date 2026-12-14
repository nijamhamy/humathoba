import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { motion } from 'framer-motion';
import {
    GraduationCap,
    ExternalLink,
    CheckCircle2,
    Clock,
    MapPin,
    Phone,
    Navigation,
    FileText,
    Calendar,
    Sparkles,
    Lock,
    Loader2,
    ArrowRight,
    Bell,
} from 'lucide-react';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import logoImg from '../../assets/logo.png';
import admissionImg from '../../assets/admission-students.jpg';
import { supabase } from '../../supabaseClient';

export const DEFAULT_ADMISSION_CONFIG = {
    is_open: true,
    title: 'Admissions Open for Academic Year 2026–2027 — Al Hamiya Arabic College, Kalmunai',
    academic_year: '2026–2027',
    form_url: '',
    button_label: 'Apply Now via Google Form',
    deadline: '',
    open_message:
        'Applications are now invited from eligible students for the upcoming academic intake at Al Hamiya Arabic College. Complete the official online Google Form below to register your application.',
    closed_message:
        'Admissions for the current academic intake are now closed. Thank you for your interest in Al Hamiya Arabic College. Please stay connected with our website and official Facebook page for the next intake announcement.',
    requirements: [
        'Copy of Birth Certificate & National Identity Card (if applicable)',
        'Recent school leaving certificate / academic transcripts',
        'Two recent passport-size photographs',
        'Guardian contact details and character recommendation',
    ],
    contact_phone: '+94 672 229 047',
    contact_address: 'Rest House Road, Kalmunai 32300, Sri Lanka (CRCJ+63F)',
};

const COLLEGE_MAP_LINK =
    'https://www.google.com/maps/search/?api=1&query=Al+Hamiya+Arabic+College,+CRCJ%2B63F,+Kalmunai+32300,+Sri+Lanka';
const FACEBOOK_PAGE_URL = 'https://www.facebook.com/MajlisulHamiyyeen/';

export default function AdmissionPage() {
    const [config, setConfig] = useState(DEFAULT_ADMISSION_CONFIG);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchAdmissionConfig = async () => {
            setLoading(true);
            try {
                const { data, error } = await supabase
                    .from('site_settings')
                    .select('value')
                    .eq('key', 'college_admission')
                    .maybeSingle();

                if (!error && data?.value && typeof data.value === 'object') {
                    setConfig({ ...DEFAULT_ADMISSION_CONFIG, ...data.value });
                }
            } catch (err) {
                console.error('Error loading admission settings:', err?.message);
            } finally {
                setLoading(false);
            }
        };

        fetchAdmissionConfig();
    }, []);

    const requirementsList = Array.isArray(config.requirements)
        ? config.requirements.filter((r) => String(r || '').trim().length > 0)
        : [];

    const tickerText = config.title?.trim() || `Admissions Open ${config.academic_year || ''}`;

    return (
        <div className="bg-slate-950 min-h-screen text-slate-100 flex flex-col justify-between font-sans selection:bg-emerald-500 selection:text-white overflow-x-hidden">
            <Helmet>
                <title>Admissions | Al Hamiya Arabic College — Majlisul Hamiyyeen</title>
                <meta
                    name="description"
                    content="Official student admissions portal for Al Hamiya Arabic College, Kalmunai. Check intake status, requirements, and apply online."
                />
            </Helmet>

            <Navbar />

            <main className="flex-grow pt-16 sm:pt-[72px]">
                {/* Live Scrolling Marquee Ticker when Admission is OPEN */}
                {!loading && config.is_open && (
                    <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-600 border-b border-emerald-400/40 overflow-hidden py-2.5 shadow-lg">
                        <div className="animate-marquee flex items-center gap-10 whitespace-nowrap text-xs sm:text-sm font-extrabold text-white tracking-wide">
                            {[0, 1, 2, 3].map((i) => (
                                <span key={i} className="inline-flex items-center gap-3">
                                    <span className="px-2 py-0.5 rounded-full bg-white text-emerald-700 text-[10px] font-black uppercase">
                                        LIVE
                                    </span>
                                    <span>{tickerText}</span>
                                    <Sparkles size={14} className="text-amber-300" />
                                </span>
                            ))}
                        </div>
                    </div>
                )}

                {loading ? (
                    <div className="py-32 flex flex-col items-center justify-center gap-3 text-emerald-400">
                        <Loader2 size={34} className="animate-spin" />
                        <p className="text-xs text-slate-400">Loading admission details...</p>
                    </div>
                ) : (
                    <>
                        {/* Hero Banner with Campus Background */}
                        <section className="relative py-10 sm:py-16 px-4 sm:px-6 lg:px-8 overflow-hidden">
                            <div
                                aria-hidden="true"
                                className={`absolute inset-0 pointer-events-none ${
                                    config.is_open
                                        ? 'bg-[radial-gradient(circle_at_top,rgba(16,185,129,0.16),transparent_55%)]'
                                        : 'bg-[radial-gradient(circle_at_top,rgba(244,63,94,0.12),transparent_55%)]'
                                }`}
                            />

                            <div className="max-w-7xl mx-auto relative z-10">
                                <motion.div
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.5 }}
                                    className="rounded-3xl overflow-hidden border border-slate-800 bg-slate-900/90 shadow-2xl grid grid-cols-1 lg:grid-cols-12"
                                >
                                    {/* Left: Status + Title + CTA */}
                                    <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-between gap-6">
                                        <div className="space-y-4">
                                            <div className="flex flex-wrap items-center gap-2.5">
                                                {config.is_open ? (
                                                    <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-extrabold uppercase tracking-wider">
                                                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                                                        Admissions Open
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-extrabold uppercase tracking-wider">
                                                        <Lock size={12} />
                                                        Admissions Closed
                                                    </span>
                                                )}

                                                {config.academic_year && (
                                                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-950 border border-slate-800 text-slate-300 text-xs font-bold">
                                                        <GraduationCap size={14} className="text-emerald-400" />
                                                        Intake {config.academic_year}
                                                    </span>
                                                )}
                                            </div>

                                            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-tight">
                                                {config.is_open ? (
                                                    <>
                                                        {config.title || 'Admissions Open'}
                                                    </>
                                                ) : (
                                                    <>
                                                        Admissions Are{' '}
                                                        <span className="text-rose-400">Currently Closed</span>
                                                    </>
                                                )}
                                            </h1>

                                            <p className="text-xs sm:text-base text-slate-300 leading-relaxed whitespace-pre-line">
                                                {config.is_open ? config.open_message : config.closed_message}
                                            </p>

                                            {config.is_open && config.deadline && (
                                                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-bold">
                                                    <Calendar size={14} />
                                                    <span>Application Deadline: {config.deadline}</span>
                                                </div>
                                            )}
                                        </div>

                                        {/* Action Buttons */}
                                        <div className="flex flex-wrap items-center gap-3 pt-2">
                                            {config.is_open ? (
                                                config.form_url ? (
                                                    <a
                                                        href={config.form_url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="px-7 py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-extrabold text-sm shadow-xl shadow-emerald-950/60 transition-all inline-flex items-center gap-2.5 group"
                                                    >
                                                        <span>{config.button_label || 'Apply Now via Google Form'}</span>
                                                        <ExternalLink size={16} className="group-hover:translate-x-0.5 transition-transform" />
                                                    </a>
                                                ) : (
                                                    <Link
                                                        to="/contact"
                                                        className="px-7 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-sm shadow-xl transition-all inline-flex items-center gap-2"
                                                    >
                                                        <span>Contact College Office to Apply</span>
                                                        <ArrowRight size={16} />
                                                    </Link>
                                                )
                                            ) : (
                                                <a
                                                    href={FACEBOOK_PAGE_URL}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="px-6 py-3.5 rounded-2xl bg-[#1877F2] hover:bg-[#166fe5] text-white font-bold text-xs sm:text-sm shadow-xl inline-flex items-center gap-2 transition-all"
                                                >
                                                    <Bell size={15} />
                                                    <span>Follow Facebook for Next Intake</span>
                                                    <ExternalLink size={14} />
                                                </a>
                                            )}

                                            <a
                                                href={`tel:${(config.contact_phone || '+94672229047').replace(/\s+/g, '')}`}
                                                className="px-5 py-3.5 rounded-2xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-white font-bold text-xs sm:text-sm inline-flex items-center gap-2 transition-colors"
                                            >
                                                <Phone size={15} className="text-emerald-400" />
                                                <span>{config.contact_phone || '+94 672 229 047'}</span>
                                            </a>
                                        </div>
                                    </div>

                                    {/* Right: Al Hamiya Students Assembly Photo */}
                                    <div className="lg:col-span-5 relative min-h-[260px] sm:min-h-[340px] overflow-hidden group">
                                        <img
                                            src={admissionImg}
                                            alt="Al Hamiya Arabic College Students Assembly"
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent" />
                                        <div className="absolute bottom-5 left-5 right-5 flex items-center gap-3">
                                            <div className="w-12 h-12 rounded-2xl bg-white p-1 border border-emerald-400/50 shadow-lg shrink-0">
                                                <img src={logoImg} alt="Crest" className="w-full h-full object-contain" />
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-sm sm:text-base font-extrabold text-white">
                                                    Al Hamiya Arabic College
                                                </p>
                                                <p className="text-[11px] text-emerald-300 font-semibold truncate">
                                                    Rest House Road, Kalmunai 32300
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>
                            </div>
                        </section>

                        {/* Requirements & Madrasa Contact Details Grid */}
                        <section className="pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                                {/* Admission Requirements / Checklist */}
                                <motion.div
                                    initial={{ opacity: 0, y: 20 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true }}
                                    transition={{ duration: 0.45 }}
                                    className="lg:col-span-7 bg-slate-900/80 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-5 shadow-xl"
                                >
                                    <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
                                        <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
                                            <FileText size={18} />
                                        </div>
                                        <div>
                                            <h2 className="text-lg font-extrabold text-white">
                                                {config.is_open ? 'Required Documents & Guidelines' : 'Admission Guidelines'}
                                            </h2>
                                            <p className="text-xs text-slate-400">
                                                Keep these items ready when applying for admission.
                                            </p>
                                        </div>
                                    </div>

                                    {requirementsList.length > 0 ? (
                                        <ul className="space-y-3">
                                            {requirementsList.map((item, idx) => (
                                                <li
                                                    key={idx}
                                                    className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800/80 text-xs sm:text-sm text-slate-200"
                                                >
                                                    <CheckCircle2 size={17} className="text-emerald-400 shrink-0 mt-0.5" />
                                                    <span>{item}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    ) : (
                                        <p className="text-xs text-slate-400">
                                            Contact the Al Hamiya Arabic College administration office for detailed admission guidelines.
                                        </p>
                                    )}
                                </motion.div>

                                {/* Official Madrasa Contact Card */}
                                <motion.div
                                    initial={{ opacity: 0, y: 20 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true }}
                                    transition={{ duration: 0.45, delay: 0.08 }}
                                    className="lg:col-span-5 bg-slate-900/80 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-5 shadow-xl"
                                >
                                    <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
                                        <div className="w-10 h-10 rounded-xl bg-teal-500/15 border border-teal-500/30 text-teal-400 flex items-center justify-center shrink-0">
                                            <Phone size={18} />
                                        </div>
                                        <div>
                                            <h2 className="text-lg font-extrabold text-white">College Admission Office</h2>
                                            <p className="text-xs text-slate-400">Direct contact for parents &amp; applicants</p>
                                        </div>
                                    </div>

                                    <div className="space-y-4 text-xs sm:text-sm">
                                        <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1.5">
                                            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                                                <MapPin size={12} /> Address
                                            </p>
                                            <p className="text-slate-200 leading-relaxed">
                                                {config.contact_address || DEFAULT_ADMISSION_CONFIG.contact_address}
                                            </p>
                                        </div>

                                        <a
                                            href={`tel:${(config.contact_phone || '+94672229047').replace(/\s+/g, '')}`}
                                            className="block p-4 rounded-2xl bg-slate-950/80 hover:bg-slate-900 border border-slate-800 hover:border-emerald-500/40 space-y-1 transition-colors"
                                        >
                                            <p className="text-[10px] font-bold uppercase tracking-wider text-teal-400 flex items-center gap-1.5">
                                                <Phone size={12} /> College Office Phone
                                            </p>
                                            <p className="text-base font-mono font-extrabold text-white">
                                                {config.contact_phone || '+94 672 229 047'}
                                            </p>
                                        </a>

                                        <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1">
                                            <p className="text-[10px] font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                                                <Clock size={12} /> Current Status
                                            </p>
                                            <p className={`font-bold ${config.is_open ? 'text-emerald-400' : 'text-rose-400'}`}>
                                                {config.is_open
                                                    ? 'Online Applications Open'
                                                    : 'Applications Currently Closed'}
                                            </p>
                                        </div>
                                    </div>

                                    <a
                                        href={COLLEGE_MAP_LINK}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="w-full py-3 px-4 rounded-xl bg-slate-800 hover:bg-emerald-600 text-white text-xs font-bold transition-colors flex items-center justify-center gap-2"
                                    >
                                        <Navigation size={14} />
                                        <span>Get Directions on Google Maps</span>
                                    </a>
                                </motion.div>
                            </div>
                        </section>
                    </>
                )}
            </main>

            <Footer />
        </div>
    );
}
