import React from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { motion } from 'framer-motion';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import logoImg from '../../assets/logo.png';
import collegeImg from '../../assets/college.webp';
import {
    Award,
    Target,
    Heart,
    BookOpen,
    Users,
    ArrowRight,
    Globe2,
    Sparkles,
    GraduationCap,
    ExternalLink,
    MapPin,
    Phone,
    Navigation,
} from 'lucide-react';

const fadeUp = {
    hidden: { opacity: 0, y: 24 },
    visible: (delay = 0) => ({
        opacity: 1,
        y: 0,
        transition: { duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] },
    }),
};

const CORE_PILLARS = [
    {
        icon: Award,
        title: 'Academic Excellence',
        desc: 'Supporting Islamic higher education, scholarly mentorship, and student scholarship initiatives.',
        accent: 'emerald',
    },
    {
        icon: Users,
        title: 'Global Brotherhood',
        desc: 'Strengthening lifelong connections among Al Hamiya graduates across Sri Lanka and worldwide.',
        accent: 'teal',
    },
    {
        icon: BookOpen,
        title: 'Community Service',
        desc: 'Engaging in charitable, social welfare, and educational development programs.',
        accent: 'cyan',
    },
];

const HIGHLIGHTS = [
    {
        icon: GraduationCap,
        title: 'Rich Institutional Legacy',
        desc: 'Rooted in the proud heritage of Al Hamiya Arabic College, Kalmunai — nurturing generations of scholars and community leaders.',
    },
    {
        icon: Globe2,
        title: 'Worldwide Alumni Reach',
        desc: 'Connecting alumni working and serving across Sri Lanka, the Middle East, Europe, and beyond.',
    },
    {
        icon: Sparkles,
        title: 'Modern Digital Portal',
        desc: 'Equipped with verified digital membership ID cards, live voting polls, event RSVPs, and instant news updates.',
    },
];

export default function AboutPage() {
    return (
        <div className="bg-slate-950 min-h-screen text-slate-100 flex flex-col justify-between font-sans selection:bg-emerald-500 selection:text-white overflow-x-hidden">
            <Helmet>
                <title>About Us | Majlisul Hamiyyeen — Al Hamiya Arabic College OBA</title>
                <meta
                    name="description"
                    content="Learn about Majlisul Hamiyyeen, the Old Boys Association of Al Hamiya Arabic College — our mission, vision, heritage, and core values."
                />
            </Helmet>

            <Navbar />

            <main className="flex-grow pt-16 sm:pt-[72px]">
                {/* Ambient Hero */}
                <section className="relative py-10 sm:py-14 px-4 sm:px-6 lg:px-8 overflow-hidden">
                    <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(16,185,129,0.14),transparent_55%),radial-gradient(circle_at_80%_60%,rgba(6,182,212,0.08),transparent_45%)] pointer-events-none"
                    />
                    <div
                        aria-hidden="true"
                        className="absolute inset-0 opacity-[0.04] pointer-events-none"
                        style={{
                            backgroundImage:
                                'linear-gradient(to right, #34d399 1px, transparent 1px), linear-gradient(to bottom, #34d399 1px, transparent 1px)',
                            backgroundSize: '48px 48px',
                        }}
                    />

                    <div className="max-w-4xl mx-auto text-center relative z-10 space-y-6">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.88 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ duration: 0.55 }}
                            className="flex justify-center"
                        >
                            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-white border-2 border-emerald-400/50 p-2 shadow-2xl shadow-emerald-950/70">
                                <img src={logoImg} alt="Majlisul Hamiyyeen Crest" className="w-full h-full object-contain" />
                            </div>
                        </motion.div>

                        <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={0.08}>
                            <span className="inline-flex items-center gap-2 text-[11px] sm:text-xs font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-4 py-1.5 rounded-full border border-emerald-500/25">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                                About Our Association
                            </span>
                        </motion.div>

                        <motion.h1
                            variants={fadeUp}
                            initial="hidden"
                            animate="visible"
                            custom={0.16}
                            className="text-3xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-tight text-balance"
                        >
                            Preserving Heritage, <br />
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400">
                                Inspiring the Future
                            </span>
                        </motion.h1>

                        <motion.p
                            variants={fadeUp}
                            initial="hidden"
                            animate="visible"
                            custom={0.24}
                            className="text-slate-300 text-sm sm:text-lg max-w-2xl mx-auto leading-relaxed"
                        >
                            Majlisul Hamiyyeen is the Old Boys Association (OBA) of Al Hamiya Arabic College, dedicated to bringing together alumni from across the globe to foster brotherhood, scholarly excellence, and community advancement.
                        </motion.p>
                    </div>
                </section>

                {/* Campus Heritage Photo Banner */}
                <section className="py-4 sm:py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.2 }}
                        transition={{ duration: 0.5 }}
                        className="relative rounded-3xl overflow-hidden border border-slate-800 bg-slate-900 shadow-2xl grid grid-cols-1 lg:grid-cols-12"
                    >
                        <div className="lg:col-span-7 relative min-h-[240px] sm:min-h-[320px] overflow-hidden">
                            <img
                                src={collegeImg}
                                alt="Al Hamiya Arabic College Campus, Kalmunai"
                                loading="lazy"
                                className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
                            <span className="absolute bottom-4 left-4 px-3.5 py-1.5 rounded-full bg-slate-950/80 backdrop-blur-md border border-emerald-500/40 text-xs font-bold text-emerald-300">
                                Al Hamiya Arabic College · Kalmunai 32300
                            </span>
                        </div>
                        <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-center space-y-4">
                            <h2 className="text-xl sm:text-2xl font-extrabold text-white">
                                Our Campus in Kalmunai
                            </h2>
                            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                                Situated on Rest House Road in Kalmunai, Al Hamiya Arabic College has shaped generations of scholars, educators, and leaders serving communities worldwide.
                            </p>
                            <div className="space-y-2 text-xs text-slate-300 pt-1">
                                <p className="flex items-start gap-2">
                                    <MapPin size={15} className="text-emerald-400 shrink-0 mt-0.5" />
                                    <span>Rest House Road, Kalmunai 32300, Sri Lanka (CRCJ+63F)</span>
                                </p>
                                <a
                                    href="tel:+94672229047"
                                    className="flex items-center gap-2 text-emerald-300 hover:text-emerald-200 font-mono font-semibold"
                                >
                                    <Phone size={14} className="shrink-0" />
                                    <span>+94 672 229 047</span>
                                </a>
                            </div>
                            <a
                                href="https://www.google.com/maps/search/?api=1&query=Al+Hamiya+Arabic+College,+CRCJ%2B63F,+Kalmunai+32300,+Sri+Lanka"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold w-fit transition-colors"
                            >
                                <Navigation size={14} />
                                <span>View Campus on Google Maps</span>
                            </a>
                        </div>
                    </motion.div>
                </section>

                {/* Mission & Vision Cards */}
                <section className="py-8 sm:py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
                        <motion.div
                            initial={{ opacity: 0, y: 24 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, amount: 0.25 }}
                            transition={{ duration: 0.5 }}
                            whileHover={{ y: -4 }}
                            className="bg-gradient-to-br from-slate-900 via-slate-900/90 to-emerald-950/30 border border-slate-800 hover:border-emerald-500/40 rounded-3xl p-7 sm:p-9 space-y-4 shadow-xl transition-colors"
                        >
                            <div className="w-13 h-13 w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
                                <Target size={24} />
                            </div>
                            <h2 className="text-xl sm:text-2xl font-extrabold text-white">Our Mission</h2>
                            <p className="text-slate-300 text-sm leading-relaxed">
                                To build a vibrant global network of alumni who actively contribute to the growth of Al Hamiya Arabic College, provide mentorship and career guidance to students, and support impactful social welfare projects.
                            </p>
                        </motion.div>

                        <motion.div
                            initial={{ opacity: 0, y: 24 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, amount: 0.25 }}
                            transition={{ duration: 0.5, delay: 0.1 }}
                            whileHover={{ y: -4 }}
                            className="bg-gradient-to-br from-slate-900 via-slate-900/90 to-teal-950/30 border border-slate-800 hover:border-teal-500/40 rounded-3xl p-7 sm:p-9 space-y-4 shadow-xl transition-colors"
                        >
                            <div className="w-12 h-12 rounded-2xl bg-teal-500/15 border border-teal-500/30 text-teal-400 flex items-center justify-center">
                                <Heart size={24} />
                            </div>
                            <h2 className="text-xl sm:text-2xl font-extrabold text-white">Our Vision</h2>
                            <p className="text-slate-300 text-sm leading-relaxed">
                                To be a leading Islamic alumni association that empowers its members intellectually and spiritually while leaving a lasting positive impact on our college and wider society.
                            </p>
                        </motion.div>
                    </div>
                </section>

                {/* Core Pillars */}
                <section className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
                    <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 sm:p-10 lg:p-12 backdrop-blur-md space-y-10 shadow-2xl">
                        <div className="text-center space-y-2.5 max-w-xl mx-auto">
                            <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-teal-400 bg-teal-500/10 px-3.5 py-1 rounded-full border border-teal-500/25">
                                Core Values
                            </span>
                            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">Our Core Pillars</h2>
                            <p className="text-xs sm:text-sm text-slate-400">
                                The timeless principles that guide Majlisul Hamiyyeen forward.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                            {CORE_PILLARS.map((pillar, idx) => {
                                const Icon = pillar.icon;
                                return (
                                    <motion.div
                                        key={pillar.title}
                                        initial={{ opacity: 0, y: 20 }}
                                        whileInView={{ opacity: 1, y: 0 }}
                                        viewport={{ once: true, amount: 0.25 }}
                                        transition={{ duration: 0.45, delay: idx * 0.08 }}
                                        className="bg-slate-950/70 border border-slate-800/80 rounded-2xl p-6 text-center space-y-3 hover:border-emerald-500/30 transition-colors"
                                    >
                                        <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 flex items-center justify-center">
                                            <Icon size={24} />
                                        </div>
                                        <h3 className="text-base font-bold text-white">{pillar.title}</h3>
                                        <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">{pillar.desc}</p>
                                    </motion.div>
                                );
                            })}
                        </div>
                    </div>
                </section>

                {/* Institutional Highlights */}
                <section className="py-8 sm:py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                        {HIGHLIGHTS.map((item, idx) => {
                            const Icon = item.icon;
                            return (
                                <motion.div
                                    key={item.title}
                                    initial={{ opacity: 0, y: 20 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true, amount: 0.25 }}
                                    transition={{ duration: 0.45, delay: idx * 0.08 }}
                                    className="bg-slate-900/70 border border-slate-800 rounded-3xl p-6 space-y-3"
                                >
                                    <Icon size={24} className="text-emerald-400" />
                                    <h3 className="text-base font-bold text-white">{item.title}</h3>
                                    <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">{item.desc}</p>
                                </motion.div>
                            );
                        })}
                    </div>
                </section>

                {/* CTA Banner */}
                <section className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.25 }}
                        transition={{ duration: 0.5 }}
                        className="bg-gradient-to-r from-emerald-950/60 via-slate-900 to-teal-950/60 border border-emerald-500/25 rounded-3xl p-8 sm:p-12 text-center space-y-5 shadow-2xl"
                    >
                        <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
                            Ready to Reconnect with Your Alma Mater?
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto">
                            Register as a verified alumni member to access the directory, digital membership ID card, community polls, and upcoming reunions.
                        </p>
                        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                            <Link
                                to="/register"
                                className="px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs sm:text-sm shadow-lg shadow-emerald-950/50 transition-all inline-flex items-center gap-2"
                            >
                                <span>Join Association</span>
                                <ArrowRight size={15} />
                            </Link>
                            <Link
                                to="/directory"
                                className="px-6 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white font-bold text-xs sm:text-sm transition-all"
                            >
                                Browse Directory
                            </Link>
                            <a
                                href="https://www.facebook.com/MajlisulHamiyyeen/"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-6 py-3 rounded-2xl bg-[#1877F2]/15 hover:bg-[#1877F2] border border-[#1877F2]/40 text-sky-300 hover:text-white font-bold text-xs sm:text-sm transition-all inline-flex items-center gap-1.5"
                            >
                                <span>Facebook Page</span>
                                <ExternalLink size={13} />
                            </a>
                        </div>
                    </motion.div>
                </section>
            </main>

            <Footer />
        </div>
    );
}
