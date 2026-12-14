import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { motion } from 'framer-motion';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import collegeImg from '../../assets/college.webp';
import {
    Mail,
    Phone,
    MapPin,
    Send,
    Loader2,
    CheckCircle2,
    AlertCircle,
    ExternalLink,
    Navigation,
} from 'lucide-react';
import { supabase } from '../../supabaseClient';
import emailjs from '@emailjs/browser';

const EMAILJS_SERVICE_ID = 'service_yhykq4g';
const EMAILJS_TEMPLATE_ID = 'template_tjwvjyl';
const EMAILJS_PUBLIC_KEY = '4Uzv_TP__x4I7ZHue';
const FACEBOOK_PAGE_URL = 'https://www.facebook.com/MajlisulHamiyyeen/';
const COLLEGE_MAP_QUERY = 'Al Hamiya Arabic College, CRCJ+63F, Kalmunai 32300, Sri Lanka';
const COLLEGE_MAP_EMBED = `https://maps.google.com/maps?q=${encodeURIComponent(COLLEGE_MAP_QUERY)}&t=&z=16&ie=UTF8&iwloc=&output=embed`;
const COLLEGE_MAP_LINK = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(COLLEGE_MAP_QUERY)}`;

const fadeUp = {
    hidden: { opacity: 0, y: 20 },
    visible: (delay = 0) => ({
        opacity: 1,
        y: 0,
        transition: { duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] },
    }),
};

export default function ContactPage() {
    const [loading, setLoading] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        subject: '',
        message: '',
    });

    const handleChange = (e) => {
        setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setErrorMsg('');

        try {
            await emailjs.send(
                EMAILJS_SERVICE_ID,
                EMAILJS_TEMPLATE_ID,
                {
                    name: formData.name.trim(),
                    email: formData.email.trim(),
                    subject: formData.subject.trim(),
                    message: formData.message.trim(),
                },
                EMAILJS_PUBLIC_KEY
            );

            const { error: dbErr } = await supabase.from('contact_messages').insert([
                {
                    name: formData.name.trim(),
                    email: formData.email.trim(),
                    subject: formData.subject.trim(),
                    message: formData.message.trim(),
                    created_at: new Date().toISOString(),
                },
            ]);
            if (dbErr) {
                console.warn('Supabase contact log skipped:', dbErr.message);
            }

            setSubmitted(true);
            setFormData({ name: '', email: '', subject: '', message: '' });
        } catch (err) {
            console.error('EmailJS send failed:', err);
            setErrorMsg('Something went wrong while sending your message. Please try again or email us directly.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="bg-slate-950 min-h-screen text-slate-100 flex flex-col justify-between font-sans selection:bg-emerald-500 selection:text-white overflow-x-hidden">
            <Helmet>
                <title>Contact Us | Majlisul Hamiyyeen OBA</title>
                <meta
                    name="description"
                    content="Get in touch with the Majlisul Hamiyyeen Old Boys Association executive committee."
                />
            </Helmet>

            <Navbar />

            <main className="flex-grow pt-16 sm:pt-[72px]">
                {/* Ambient Hero */}
                <section className="relative py-8 sm:py-12 px-4 sm:px-6 lg:px-8 overflow-hidden">
                    <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(16,185,129,0.14),transparent_55%)] pointer-events-none"
                    />
                    <div className="max-w-3xl mx-auto text-center relative z-10 space-y-4">
                        <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={0}>
                            <span className="inline-flex items-center gap-2 text-[11px] sm:text-xs font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-4 py-1.5 rounded-full border border-emerald-500/25">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                                Get In Touch
                            </span>
                        </motion.div>

                        <motion.h1
                            variants={fadeUp}
                            initial="hidden"
                            animate="visible"
                            custom={0.08}
                            className="text-3xl sm:text-5xl font-black text-white tracking-tight"
                        >
                            Contact <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400">Association</span>
                        </motion.h1>

                        <motion.p
                            variants={fadeUp}
                            initial="hidden"
                            animate="visible"
                            custom={0.16}
                            className="text-slate-300 text-sm sm:text-base leading-relaxed"
                        >
                            Have questions, suggestions, or want to reach the Majlisul Hamiyyeen executive committee? Send us a message anytime.
                        </motion.p>
                    </div>
                </section>

                {/* Main Grid */}
                <section className="pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                        {/* Contact Info Cards */}
                        <div className="lg:col-span-4 space-y-4">
                            <motion.div
                                initial={{ opacity: 0, y: 18 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.4 }}
                                className="bg-slate-900/80 border border-slate-800 hover:border-emerald-500/40 rounded-3xl p-6 space-y-3 shadow-lg transition-colors"
                            >
                                <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
                                    <MapPin size={20} />
                                </div>
                                <h2 className="text-base font-bold text-white">College Address</h2>
                                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                                    Al Hamiya Arabic College,<br />
                                    Rest House Road, Kalmunai 32300,<br />
                                    Sri Lanka (CRCJ+63F).
                                </p>
                                <a
                                    href={COLLEGE_MAP_LINK}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400 hover:text-emerald-300 pt-1"
                                >
                                    <Navigation size={13} /> Open in Google Maps
                                </a>
                            </motion.div>

                            <motion.div
                                initial={{ opacity: 0, y: 18 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.4, delay: 0.06 }}
                                className="bg-slate-900/80 border border-slate-800 hover:border-teal-500/40 rounded-3xl p-6 space-y-3 shadow-lg transition-colors"
                            >
                                <div className="w-11 h-11 rounded-2xl bg-teal-500/15 border border-teal-500/30 text-teal-400 flex items-center justify-center">
                                    <Mail size={20} />
                                </div>
                                <h2 className="text-base font-bold text-white">Email Address</h2>
                                <a
                                    href="mailto:contact.obahamiya@gmail.com"
                                    className="block text-xs sm:text-sm text-slate-300 hover:text-emerald-400 font-mono break-all transition-colors"
                                >
                                    contact.obahamiya@gmail.com
                                </a>
                            </motion.div>

                            <motion.div
                                initial={{ opacity: 0, y: 18 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.4, delay: 0.12 }}
                                className="bg-slate-900/80 border border-slate-800 hover:border-cyan-500/40 rounded-3xl p-6 space-y-3 shadow-lg transition-colors"
                            >
                                <div className="w-11 h-11 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 flex items-center justify-center">
                                    <Phone size={20} />
                                </div>
                                <h2 className="text-base font-bold text-white">College &amp; OBA Phone</h2>
                                <div className="space-y-1.5">
                                    <a
                                        href="tel:+94672229047"
                                        className="block text-xs sm:text-sm text-white hover:text-emerald-400 font-mono font-bold transition-colors"
                                    >
                                        +94 672 229 047 <span className="text-[11px] font-sans font-normal text-slate-400">(College)</span>
                                    </a>
                                    <a
                                        href="tel:+94789977706"
                                        className="block text-xs sm:text-sm text-slate-300 hover:text-emerald-400 font-mono transition-colors"
                                    >
                                        +94 78 99 77 706 <span className="text-[11px] font-sans font-normal text-slate-400">(OBA Support)</span>
                                    </a>
                                </div>
                            </motion.div>

                            <motion.a
                                href={FACEBOOK_PAGE_URL}
                                target="_blank"
                                rel="noopener noreferrer"
                                initial={{ opacity: 0, y: 18 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.4, delay: 0.18 }}
                                className="block bg-[#1877F2]/10 hover:bg-[#1877F2]/20 border border-[#1877F2]/35 rounded-3xl p-6 space-y-2 shadow-lg transition-all group"
                            >
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-bold text-sky-300 group-hover:text-white">
                                        Official Facebook Page
                                    </span>
                                    <ExternalLink size={15} className="text-sky-400" />
                                </div>
                                <p className="text-xs text-slate-300">
                                    Follow &amp; message us directly at facebook.com/MajlisulHamiyyeen
                                </p>
                            </motion.a>
                        </div>

                        {/* Contact Form */}
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.5 }}
                            className="lg:col-span-8 bg-slate-900/80 border border-slate-800 rounded-3xl p-6 sm:p-10 backdrop-blur-md shadow-2xl"
                        >
                            {submitted ? (
                                <div className="py-12 text-center space-y-4">
                                    <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                                        <CheckCircle2 size={34} />
                                    </div>
                                    <h2 className="text-2xl font-extrabold text-white">Message Sent!</h2>
                                    <p className="text-xs sm:text-sm text-slate-300 max-w-md mx-auto leading-relaxed">
                                        Thank you for reaching out to Majlisul Hamiyyeen. Our committee will respond to your message shortly.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => setSubmitted(false)}
                                        className="mt-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold transition-colors"
                                    >
                                        Send Another Message
                                    </button>
                                </div>
                            ) : (
                                <form onSubmit={handleSubmit} className="space-y-5">
                                    <div className="border-b border-slate-800 pb-4">
                                        <h2 className="text-lg sm:text-xl font-extrabold text-white">Send Us a Direct Message</h2>
                                        <p className="text-xs text-slate-400 mt-1">
                                            Fill out the form below and we will get back to you via email.
                                        </p>
                                    </div>

                                    {errorMsg && (
                                        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2.5">
                                            <AlertCircle size={16} className="shrink-0 mt-0.5" />
                                            <span>{errorMsg}</span>
                                        </div>
                                    )}

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <label htmlFor="contact-name" className="block text-xs font-bold text-slate-300 mb-1.5">
                                                Your Full Name *
                                            </label>
                                            <input
                                                id="contact-name"
                                                type="text"
                                                name="name"
                                                required
                                                value={formData.name}
                                                onChange={handleChange}
                                                placeholder="Enter your name"
                                                className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                                            />
                                        </div>

                                        <div>
                                            <label htmlFor="contact-email" className="block text-xs font-bold text-slate-300 mb-1.5">
                                                Email Address *
                                            </label>
                                            <input
                                                id="contact-email"
                                                type="email"
                                                name="email"
                                                required
                                                value={formData.email}
                                                onChange={handleChange}
                                                placeholder="you@example.com"
                                                className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label htmlFor="contact-subject" className="block text-xs font-bold text-slate-300 mb-1.5">
                                            Subject *
                                        </label>
                                        <input
                                            id="contact-subject"
                                            type="text"
                                            name="subject"
                                            required
                                            value={formData.subject}
                                            onChange={handleChange}
                                            placeholder="How can we help?"
                                            className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                                        />
                                    </div>

                                    <div>
                                        <label htmlFor="contact-message" className="block text-xs font-bold text-slate-300 mb-1.5">
                                            Message *
                                        </label>
                                        <textarea
                                            id="contact-message"
                                            name="message"
                                            rows={5}
                                            required
                                            value={formData.message}
                                            onChange={handleChange}
                                            placeholder="Write your inquiry or message here..."
                                            className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 leading-relaxed resize-y"
                                        />
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 disabled:opacity-60 text-white font-bold text-sm shadow-xl shadow-emerald-950/50 transition-all flex items-center justify-center gap-2"
                                    >
                                        {loading ? (
                                            <>
                                                <Loader2 size={16} className="animate-spin" />
                                                <span>Sending Message...</span>
                                            </>
                                        ) : (
                                            <>
                                                <Send size={16} />
                                                <span>Send Message</span>
                                            </>
                                        )}
                                    </button>
                                </form>
                            )}
                        </motion.div>
                    </div>

                    {/* Campus Photo + Interactive Google Map Strip */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.5 }}
                        className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
                    >
                        <div className="lg:col-span-5 rounded-3xl overflow-hidden border border-slate-800 bg-slate-900 relative min-h-[240px] shadow-xl">
                            <img
                                src={collegeImg}
                                alt="Al Hamiya Arabic College, Kalmunai"
                                loading="lazy"
                                className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-transparent flex flex-col justify-end p-5">
                                <p className="text-base font-extrabold text-white">Al Hamiya Arabic College</p>
                                <p className="text-xs text-emerald-300">Rest House Road, Kalmunai 32300 (CRCJ+63F)</p>
                            </div>
                        </div>

                        <div className="lg:col-span-7 rounded-3xl overflow-hidden border border-slate-800 bg-slate-900 min-h-[280px] shadow-xl">
                            <iframe
                                title="Al Hamiya Arabic College Google Map"
                                src={COLLEGE_MAP_EMBED}
                                className="w-full h-full min-h-[280px] border-0"
                                loading="lazy"
                                referrerPolicy="no-referrer-when-downgrade"
                            />
                        </div>
                    </motion.div>
                </section>
            </main>

            <Footer />
        </div>
    );
}
