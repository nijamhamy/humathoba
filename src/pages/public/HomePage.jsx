import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { motion, AnimatePresence } from 'framer-motion';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import logoImg from '../../assets/logo.png';
import collegeImg from '../../assets/college.webp';
import {
    Users,
    Calendar,
    Newspaper,
    ArrowRight,
    Quote,
    Image as ImageIcon,
    ChevronLeft,
    ChevronRight,
    ShieldCheck,
    User,
    X,
    Maximize2,
    MapPin,
    Clock,
    Award,
    Globe2,
    Sparkles,
    ExternalLink,
    ThumbsUp,
    BookOpen,
    CreditCard,
    Phone,
    Navigation,
} from 'lucide-react';
import { supabase } from '../../supabaseClient';
import { formatDateSafe, getLocalDateISO } from '../../utils/imageUtils';

const FACEBOOK_PAGE_URL = 'https://www.facebook.com/MajlisulHamiyyeen/';
const COLLEGE_MAP_QUERY = 'Al Hamiya Arabic College, CRCJ+63F, Kalmunai 32300, Sri Lanka';
const COLLEGE_MAP_EMBED = `https://maps.google.com/maps?q=${encodeURIComponent(COLLEGE_MAP_QUERY)}&t=&z=16&ie=UTF8&iwloc=&output=embed`;
const COLLEGE_MAP_LINK = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(COLLEGE_MAP_QUERY)}`;

const DEFAULT_LEADER_MESSAGES = [
    {
        role: 'President',
        title: '"Fostering Lifelong Ties & Serving Our Alma Mater"',
        message:
            '"Majlisul Hamiyyeen serves as a bridge between past memories and future aspirations. Through our collective effort, we strive to support Al Hamiya Arabic College and empower our alumni network across the world."',
        name: 'President, Majlisul Hamiyyeen',
        image_url: '',
        accent: 'emerald',
    },
    {
        role: 'General Secretary',
        title: '"Strengthening Administrative Excellence & Connectivity"',
        message:
            '"Communication and organized action are the backbones of our association. We are committed to maintaining transparent channels, executing planned alumni initiatives, and keeping our global network vibrant."',
        name: 'General Secretary, Majlisul Hamiyyeen',
        image_url: '',
        accent: 'cyan',
    },
    {
        role: 'Treasurer',
        title: '"Ensuring Financial Integrity & Sustainable Growth"',
        message:
            '"Every contribution from our alumni directly fuels scholarships, campus developments, and community welfare programs. We remain dedicated to full financial accountability and impactful investments."',
        name: 'Treasurer, Majlisul Hamiyyeen',
        image_url: '',
        accent: 'teal',
    },
];

/* =========================================================
   Utility hooks & animation presets
   ========================================================= */

function shuffleArray(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

function useCountUp(target, inView, duration = 1200) {
    const [value, setValue] = useState(0);

    useEffect(() => {
        if (!inView) return;
        if (!target) {
            setValue(0);
            return;
        }
        let start = null;
        let frameId;
        const step = (timestamp) => {
            if (start === null) start = timestamp;
            const progress = Math.min((timestamp - start) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            setValue(Math.round(eased * target));
            if (progress < 1) frameId = requestAnimationFrame(step);
        };
        frameId = requestAnimationFrame(step);
        return () => cancelAnimationFrame(frameId);
    }, [inView, target, duration]);

    return value;
}

function useAutoGlideScroll({ speed = 0.45, enabled = true } = {}) {
    const ref = useRef(null);
    const isMouseDown = useRef(false);
    const isPaused = useRef(false);
    const startX = useRef(0);
    const scrollLeftRef = useRef(0);
    const draggedRef = useRef(false);
    const resumeTimerRef = useRef(null);

    const pauseTemporarily = (ms = 2400) => {
        isPaused.current = true;
        if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
        resumeTimerRef.current = setTimeout(() => {
            isPaused.current = false;
        }, ms);
    };

    useEffect(() => {
        if (!enabled) return;
        const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
        if (mq.matches) return;

        let rafId;
        let carry = 0;

        const tick = () => {
            const el = ref.current;
            if (el && !isPaused.current && !isMouseDown.current) {
                const maxScroll = el.scrollWidth - el.clientWidth;
                if (maxScroll > 10) {
                    carry += speed;
                    if (carry >= 1) {
                        const step = Math.floor(carry);
                        carry -= step;
                        el.scrollLeft += step;
                        // Seamless infinite wrap at midpoint (when items are doubled)
                        const half = el.scrollWidth / 2;
                        if (el.scrollLeft >= half) {
                            el.scrollLeft -= half;
                        }
                    }
                }
            }
            rafId = requestAnimationFrame(tick);
        };

        rafId = requestAnimationFrame(tick);
        return () => {
            cancelAnimationFrame(rafId);
            if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
        };
    }, [speed, enabled]);

    const handleMouseDown = (e) => {
        const slider = ref.current;
        if (!slider) return;
        isMouseDown.current = true;
        isPaused.current = true;
        draggedRef.current = false;
        startX.current = e.pageX - slider.offsetLeft;
        scrollLeftRef.current = slider.scrollLeft;
    };
    const handleMouseEnter = () => {
        isPaused.current = true;
    };
    const handleMouseLeave = () => {
        isMouseDown.current = false;
        isPaused.current = false;
    };
    const handleMouseUp = () => {
        isMouseDown.current = false;
        pauseTemporarily(1800);
    };
    const handleMouseMove = (e) => {
        if (!isMouseDown.current) return;
        e.preventDefault();
        const slider = ref.current;
        if (!slider) return;
        const x = e.pageX - slider.offsetLeft;
        const walk = (x - startX.current) * 1.4;
        if (Math.abs(walk) > 6) draggedRef.current = true;
        slider.scrollLeft = scrollLeftRef.current - walk;
    };
    const handleTouchStart = () => {
        isPaused.current = true;
    };
    const handleTouchEnd = () => {
        pauseTemporarily(2500);
    };

    const hasDragged = () => draggedRef.current;

    const scrollByAmount = (direction) => {
        const slider = ref.current;
        if (!slider) return;
        pauseTemporarily(2600);
        const amount = Math.min(slider.clientWidth * 0.78, 380);
        slider.scrollBy({ left: direction * amount, behavior: 'smooth' });
    };

    return {
        ref,
        hasDragged,
        scrollByAmount,
        events: {
            onMouseDown: handleMouseDown,
            onMouseEnter: handleMouseEnter,
            onMouseLeave: handleMouseLeave,
            onMouseUp: handleMouseUp,
            onMouseMove: handleMouseMove,
            onTouchStart: handleTouchStart,
            onTouchEnd: handleTouchEnd,
        },
    };
}

const fadeUp = {
    hidden: { opacity: 0, y: 24 },
    visible: (delay = 0) => ({
        opacity: 1,
        y: 0,
        transition: { duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] },
    }),
};

function FacebookIcon({ className = 'w-4 h-4' }) {
    return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
            <path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.91h2.54V9.85c0-2.52 1.49-3.91 3.78-3.91 1.09 0 2.24.2 2.24.2v2.47h-1.26c-1.24 0-1.63.78-1.63 1.57v1.88h2.78l-.44 2.91h-2.34V22c4.78-.76 8.43-4.92 8.43-9.94Z" />
        </svg>
    );
}

/* =========================================================
   Sub-components
   ========================================================= */

function Eyebrow({ color = 'emerald', children }) {
    const colorMap = {
        emerald: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/25',
        teal: 'text-teal-400 bg-teal-500/10 border-teal-500/25',
        cyan: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/25',
        blue: 'text-sky-400 bg-sky-500/10 border-sky-500/25',
    };
    return (
        <span
            className={`inline-flex items-center gap-2 text-[11px] sm:text-xs font-bold uppercase tracking-wider px-3.5 py-1.5 rounded-full border ${
                colorMap[color] || colorMap.emerald
            }`}
        >
            <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
            {children}
        </span>
    );
}

function SectionHeader({ eyebrow, eyebrowColor, title, subtitle, linkTo, linkLabel, onPrev, onNext }) {
    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
                <Eyebrow color={eyebrowColor}>{eyebrow}</Eyebrow>
                <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white tracking-tight">
                    {title}
                </h2>
                {subtitle && <p className="text-xs sm:text-sm text-slate-400 max-w-xl">{subtitle}</p>}
            </div>

            <div className="flex items-center gap-2.5 self-start sm:self-end">
                {onPrev && onNext && (
                    <div className="flex items-center gap-1.5">
                        <button
                            type="button"
                            onClick={onPrev}
                            aria-label={`Scroll ${title} left`}
                            className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-emerald-400 transition-colors"
                        >
                            <ChevronLeft size={18} />
                        </button>
                        <button
                            type="button"
                            onClick={onNext}
                            aria-label={`Scroll ${title} right`}
                            className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-emerald-400 transition-colors"
                        >
                            <ChevronRight size={18} />
                        </button>
                    </div>
                )}

                {linkTo && (
                    <Link
                        to={linkTo}
                        className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-emerald-600 border border-slate-800 hover:border-emerald-500 text-xs font-bold text-slate-200 hover:text-white transition-all inline-flex items-center gap-1.5 group"
                    >
                        <span>{linkLabel}</span>
                        <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
                    </Link>
                )}
            </div>
        </div>
    );
}

function StatCard({ icon: Icon, value, label, accent, loading, index }) {
    const [inView, setInView] = useState(false);
    const counted = useCountUp(value, inView);

    const accentMap = {
        emerald: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
        teal: 'bg-teal-500/15 text-teal-400 border-teal-500/30',
        cyan: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30',
        amber: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.45, delay: index * 0.08 }}
            onViewportEnter={() => setInView(true)}
            className="bg-slate-900/80 border border-slate-800/90 hover:border-emerald-500/40 rounded-2xl p-5 flex items-center gap-4 backdrop-blur-md transition-all shadow-lg"
        >
            <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${accentMap[accent]}`}>
                <Icon size={22} />
            </div>
            <div className="min-w-0">
                {loading ? (
                    <div className="h-7 w-16 rounded-lg bg-slate-800 animate-pulse mb-1" />
                ) : (
                    <p className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                        {counted.toLocaleString()}
                        {value > 0 ? '+' : ''}
                    </p>
                )}
                <p className="text-xs font-medium text-slate-400 truncate">{label}</p>
            </div>
        </motion.div>
    );
}

function ExecutiveCarousel({ leaderMessages }) {
    const [activeIndex, setActiveIndex] = useState(0);
    const [paused, setPaused] = useState(false);

    useEffect(() => {
        if (paused || leaderMessages.length <= 1) return;
        const timer = setInterval(() => {
            setActiveIndex((prev) => (prev + 1) % leaderMessages.length);
        }, 7000);
        return () => clearInterval(timer);
    }, [paused, leaderMessages.length]);

    const current = leaderMessages[activeIndex] || leaderMessages[0];

    return (
        <div
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            className="relative bg-gradient-to-br from-slate-900 via-slate-900/90 to-emerald-950/30 border border-slate-800 rounded-3xl p-6 sm:p-10 lg:p-12 overflow-hidden shadow-2xl"
        >
            <div className="absolute -top-24 -right-24 w-72 h-72 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

            {/* Top Controls Row */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-8 relative z-10">
                <Eyebrow color={current.accent || 'emerald'}>Executive Leadership Addresses</Eyebrow>

                <div className="flex items-center gap-2">
                    {leaderMessages.map((m, idx) => (
                        <button
                            key={m.role}
                            type="button"
                            onClick={() => setActiveIndex(idx)}
                            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all border ${
                                idx === activeIndex
                                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                    : 'bg-slate-950/60 text-slate-400 border-slate-800 hover:text-white'
                            }`}
                        >
                            {m.role}
                        </button>
                    ))}
                </div>
            </div>

            <AnimatePresence mode="wait">
                <motion.div
                    key={activeIndex}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -14 }}
                    transition={{ duration: 0.35 }}
                    className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10"
                >
                    {/* Portrait */}
                    <div className="lg:col-span-4 flex flex-col items-center text-center">
                        <div className="relative">
                            <div className="absolute -inset-1.5 rounded-3xl bg-gradient-to-tr from-emerald-500 via-teal-400 to-cyan-500 opacity-30 blur-md" />
                            <div className="relative w-36 h-36 sm:w-44 sm:h-44 rounded-3xl bg-slate-950 border-2 border-emerald-500/40 overflow-hidden flex items-center justify-center shadow-2xl">
                                {current.image_url ? (
                                    <img
                                        src={current.image_url}
                                        alt={current.name}
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <User size={52} className="text-emerald-400/70" />
                                )}
                            </div>
                        </div>
                        <h3 className="text-base sm:text-lg font-extrabold text-white mt-4">{current.name}</h3>
                        <p className="text-xs font-semibold text-emerald-400 mt-0.5">{current.role}</p>
                    </div>

                    {/* Message */}
                    <div className="lg:col-span-8 space-y-4">
                        <Quote size={34} className="text-emerald-500/40" />
                        <h4 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-white leading-snug">
                            {current.title}
                        </h4>
                        <p className="text-sm sm:text-base text-slate-300 leading-relaxed whitespace-pre-line">
                            {current.message}
                        </p>
                    </div>
                </motion.div>
            </AnimatePresence>
        </div>
    );
}

function GalleryLightbox({ photos, index, onClose, onNext, onPrev }) {
    const touchStartX = useRef(null);
    const photo = photos[index];

    useEffect(() => {
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const handleKey = (e) => {
            if (e.key === 'Escape') onClose();
            if (e.key === 'ArrowRight') onNext();
            if (e.key === 'ArrowLeft') onPrev();
        };
        window.addEventListener('keydown', handleKey);
        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', handleKey);
        };
    }, [onClose, onNext, onPrev]);

    if (!photo) return null;

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label="Gallery photo preview"
            className="fixed inset-0 z-[80] bg-slate-950/95 backdrop-blur-xl flex flex-col items-center justify-center p-4"
            onClick={onClose}
            onTouchStart={(e) => {
                touchStartX.current = e.touches[0].clientX;
            }}
            onTouchEnd={(e) => {
                if (touchStartX.current === null) return;
                const diff = touchStartX.current - e.changedTouches[0].clientX;
                if (diff > 50) onNext();
                else if (diff < -50) onPrev();
                touchStartX.current = null;
            }}
        >
            <button
                type="button"
                onClick={onClose}
                aria-label="Close lightbox"
                className="absolute top-4 right-4 p-2.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white border border-slate-700 z-10"
            >
                <X size={20} />
            </button>

            {photos.length > 1 && (
                <>
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            onPrev();
                        }}
                        aria-label="Previous photo"
                        className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 p-3 rounded-full bg-slate-900/90 hover:bg-emerald-600 text-white border border-slate-700 z-10"
                    >
                        <ChevronLeft size={22} />
                    </button>
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            onNext();
                        }}
                        aria-label="Next photo"
                        className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 p-3 rounded-full bg-slate-900/90 hover:bg-emerald-600 text-white border border-slate-700 z-10"
                    >
                        <ChevronRight size={22} />
                    </button>
                </>
            )}

            <div className="max-w-5xl max-h-[85vh] flex flex-col items-center gap-3" onClick={(e) => e.stopPropagation()}>
                <img
                    src={photo.image_url}
                    alt={photo.title || 'Alumni gallery photo'}
                    className="max-h-[75vh] max-w-full object-contain rounded-2xl shadow-2xl border border-slate-800"
                />
                <div className="text-center">
                    <p className="text-sm font-bold text-white">{photo.title || 'Untitled Photo'}</p>
                    <p className="text-xs text-slate-400">
                        {index + 1} / {photos.length}
                        {photo.category ? ` · ${photo.category}` : ''}
                    </p>
                </div>
            </div>
        </div>
    );
}

/* =========================================================
   Main HomePage Component
   ========================================================= */

export default function HomePage() {
    const [stats, setStats] = useState({ members: 0, posts: 0, gallery: 0, events: 0 });
    const [recentPosts, setRecentPosts] = useState([]);
    const [recentGallery, setRecentGallery] = useState([]);
    const [upcomingEvents, setUpcomingEvents] = useState([]);
    const [leaderMessages, setLeaderMessages] = useState(DEFAULT_LEADER_MESSAGES);
    const [admissionBanner, setAdmissionBanner] = useState(null);
    const [loading, setLoading] = useState(true);
    const [lightboxIndex, setLightboxIndex] = useState(null);

    const galleryScroll = useAutoGlideScroll({
        speed: 0.55,
        enabled: !loading && recentGallery.length > 1 && lightboxIndex === null,
    });
    const postsScroll = useAutoGlideScroll({
        speed: 0.42,
        enabled: !loading && recentPosts.length > 1,
    });

    useEffect(() => {
        const fetchHomeData = async () => {
            setLoading(true);
            try {
                const today = getLocalDateISO();

                const [
                    { count: memberCount },
                    { count: postCount },
                    { count: galleryCount },
                    { count: eventCount },
                    { data: postsData },
                    { data: galleryPool },
                    { data: eventsData },
                    { data: siteSettings },
                ] = await Promise.all([
                    supabase.from('users').select('*', { count: 'exact', head: true }).eq('approval_status', 'approved'),
                    supabase.from('blog_posts').select('*', { count: 'exact', head: true }).eq('status', 'published'),
                    supabase.from('gallery').select('*', { count: 'exact', head: true }),
                    supabase.from('events').select('*', { count: 'exact', head: true }),
                    supabase
                        .from('blog_posts')
                        .select('id, title, content, featured_image_url, images, author_name, published_at, created_at, status')
                        .eq('status', 'published')
                        .order('created_at', { ascending: false })
                        .limit(12),
                    supabase.from('gallery').select('*').order('created_at', { ascending: false }).limit(80),
                    supabase
                        .from('events')
                        .select('*')
                        .gte('event_date', today)
                        .order('event_date', { ascending: true })
                        .limit(3),
                    supabase.from('site_settings').select('*'),
                ]);

                setStats({
                    members: memberCount || 0,
                    posts: postCount || 0,
                    gallery: galleryCount || 0,
                    events: eventCount || 0,
                });

                setRecentPosts(postsData || []);
                setRecentGallery(shuffleArray(galleryPool || []).slice(0, 15));
                setUpcomingEvents(eventsData || []);

                if (siteSettings && siteSettings.length > 0) {
                    const pres = siteSettings.find((s) => s.key === 'president_address')?.value;
                    const sec = siteSettings.find((s) => s.key === 'secretary_address')?.value;
                    const treas = siteSettings.find((s) => s.key === 'treasurer_address')?.value;
                    const adm = siteSettings.find((s) => s.key === 'college_admission')?.value;

                    setLeaderMessages([
                        { ...DEFAULT_LEADER_MESSAGES[0], ...(pres && typeof pres === 'object' ? pres : {}), accent: 'emerald' },
                        { ...DEFAULT_LEADER_MESSAGES[1], ...(sec && typeof sec === 'object' ? sec : {}), accent: 'cyan' },
                        { ...DEFAULT_LEADER_MESSAGES[2], ...(treas && typeof treas === 'object' ? treas : {}), accent: 'teal' },
                    ]);

                    if (adm && typeof adm === 'object' && adm.is_open) {
                        setAdmissionBanner(adm);
                    }
                }
            } catch (err) {
                console.error('Error loading homepage data:', err);
            } finally {
                setLoading(false);
            }
        };

        fetchHomeData();
    }, []);

    const openLightbox = useCallback(
        (item) => {
            if (galleryScroll.hasDragged()) return;
            const idx = recentGallery.findIndex((p) => p.id === item.id);
            setLightboxIndex(idx >= 0 ? idx : 0);
        },
        [recentGallery, galleryScroll]
    );

    const closeLightbox = useCallback(() => setLightboxIndex(null), []);
    const nextPhoto = useCallback(() => {
        setLightboxIndex((prev) => (prev === null ? prev : (prev + 1) % recentGallery.length));
    }, [recentGallery.length]);
    const prevPhoto = useCallback(() => {
        setLightboxIndex((prev) => (prev === null ? prev : (prev === 0 ? recentGallery.length - 1 : prev - 1)));
    }, [recentGallery.length]);

    const alumniPillars = [
        {
            icon: Globe2,
            title: 'Global Alumni Directory',
            desc: 'Reconnect with classmates, scholars, and professionals across batches worldwide.',
            to: '/directory',
            cta: 'Explore Directory',
            accent: 'emerald',
        },
        {
            icon: CreditCard,
            title: 'Digital Membership ID',
            desc: 'Apply for your verified Majlisul Hamiyyeen digital membership card and portal access.',
            to: '/register',
            cta: 'Apply Now',
            accent: 'teal',
        },
        {
            icon: BookOpen,
            title: 'News & College Heritage',
            desc: 'Read official college updates, community stories, and alumni achievements.',
            to: '/blog',
            cta: 'Read News',
            accent: 'cyan',
        },
        {
            icon: Award,
            title: 'Events, Polls & Live Streams',
            desc: 'Participate in reunions, cast votes in association polls, and watch live broadcasts.',
            to: '/login',
            cta: 'Open Member Portal',
            accent: 'amber',
        },
    ];

    return (
        <div className="bg-slate-950 min-h-screen text-slate-100 flex flex-col justify-between font-sans selection:bg-emerald-500 selection:text-white overflow-x-hidden">
            <Helmet>
                <title>Majlisul Hamiyyeen | Al Hamiya Arabic College Old Boys Association</title>
                <meta
                    name="description"
                    content="Official alumni portal of Majlisul Hamiyyeen — Al Hamiya Arabic College Old Boys Association. Connect with global alumni, explore gallery memories, news, and events."
                />
            </Helmet>

            <Navbar />

            <main className="flex-grow pt-16 sm:pt-[72px]">
                {/* Live Scrolling Admission Open Ticker (auto-hides when admin sets Admission CLOSED) */}
                {admissionBanner?.is_open && (
                    <Link
                        to="/admission"
                        className="block bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-600 hover:from-emerald-500 hover:to-teal-500 border-b border-emerald-400/40 overflow-hidden py-2 transition-colors"
                    >
                        <div className="animate-marquee flex items-center gap-10 whitespace-nowrap text-xs font-extrabold text-white tracking-wide">
                            {[0, 1, 2, 3].map((i) => (
                                <span key={i} className="inline-flex items-center gap-3">
                                    <span className="px-2 py-0.5 rounded-full bg-white text-emerald-700 text-[10px] font-black uppercase">
                                        ADMISSIONS OPEN
                                    </span>
                                    <span>{admissionBanner.title || 'Admissions Open — Click here to Apply Now!'}</span>
                                    <span className="underline underline-offset-2 text-amber-200">Apply Now →</span>
                                </span>
                            ))}
                        </div>
                    </Link>
                )}

                {/* =========================================================
                    1. ULTIMATE CINEMATIC ALUMNI HERO (100% Responsive Full-Viewport Balance)
                   ========================================================= */}
                <section className="relative min-h-[calc(100vh-4rem)] sm:min-h-[calc(100vh-4.5rem)] flex flex-col justify-between py-8 sm:py-10 lg:py-12 px-4 sm:px-6 lg:px-8 overflow-hidden">
                    {/* Animated Ambient Orbs + Subtle Grid */}
                    <motion.div
                        aria-hidden="true"
                        animate={{ opacity: [0.75, 1, 0.75], scale: [1, 1.04, 1] }}
                        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
                        className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(16,185,129,0.16),transparent_55%),radial-gradient(circle_at_80%_65%,rgba(6,182,212,0.12),transparent_45%)] pointer-events-none"
                    />
                    <div
                        aria-hidden="true"
                        className="absolute inset-0 opacity-[0.045] pointer-events-none"
                        style={{
                            backgroundImage:
                                'linear-gradient(to right, #34d399 1px, transparent 1px), linear-gradient(to bottom, #34d399 1px, transparent 1px)',
                            backgroundSize: '48px 48px',
                        }}
                    />

                    <div className="max-w-5xl mx-auto my-auto relative z-10 text-center space-y-4 sm:space-y-5 py-4">
                        {/* Floating Crest Logo */}
                        <motion.div
                            initial={{ opacity: 0, scale: 0.85 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                            className="flex justify-center"
                        >
                            <motion.div
                                animate={{ y: [0, -5, 0] }}
                                transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                                className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl sm:rounded-3xl bg-white border-2 border-emerald-400/50 p-1.5 shadow-2xl shadow-emerald-950/80"
                            >
                                <img
                                    src={logoImg}
                                    alt="Majlisul Hamiyyeen Crest"
                                    className="w-full h-full object-contain"
                                />
                            </motion.div>
                        </motion.div>

                        <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={0.08}>
                            <Eyebrow color="emerald">Al Hamiya Arabic College Old Boys Association</Eyebrow>
                        </motion.div>

                        <motion.h1
                            variants={fadeUp}
                            initial="hidden"
                            animate="visible"
                            custom={0.16}
                            className="text-3xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-[1.08] text-balance"
                        >
                            Uniting Alumni of <br />
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400">
                                Majlisul Hamiyyeen
                            </span>
                        </motion.h1>

                        <motion.p
                            variants={fadeUp}
                            initial="hidden"
                            animate="visible"
                            custom={0.24}
                            className="text-slate-300 text-xs sm:text-base max-w-2xl mx-auto leading-relaxed"
                        >
                            A global brotherhood of graduates dedicated to preserving our college heritage, supporting future scholars, and strengthening lifelong bonds across generations.
                        </motion.p>

                        {/* Primary CTAs + Official Facebook Page CTA */}
                        <motion.div
                            variants={fadeUp}
                            initial="hidden"
                            animate="visible"
                            custom={0.32}
                            className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-1 max-w-sm sm:max-w-none mx-auto"
                        >
                            <Link
                                to="/register"
                                className="px-6 py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-bold text-xs sm:text-sm shadow-xl shadow-emerald-950/60 transition-all flex items-center justify-center gap-2 group"
                            >
                                <span>Join Association</span>
                                <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                            </Link>

                            <Link
                                to="/directory"
                                className="px-6 py-3 rounded-2xl bg-slate-900/90 hover:bg-slate-800 text-white border border-slate-700/80 font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-2"
                            >
                                <Users size={15} className="text-emerald-400" />
                                <span>Alumni Directory</span>
                            </Link>

                            <a
                                href={FACEBOOK_PAGE_URL}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-6 py-3 rounded-2xl bg-[#1877F2]/15 hover:bg-[#1877F2] text-sky-300 hover:text-white border border-[#1877F2]/40 font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 shadow-lg"
                            >
                                <FacebookIcon className="w-4 h-4" />
                                <span>Like on Facebook</span>
                            </a>
                        </motion.div>

                        {/* Feature Trust Pills */}
                        <motion.div
                            variants={fadeUp}
                            initial="hidden"
                            animate="visible"
                            custom={0.4}
                            className="flex flex-wrap items-center justify-center gap-2 pt-2 text-[11px] font-semibold text-slate-400"
                        >
                            {[
                                'Global Alumni Network',
                                'Verified Digital ID Cards',
                                'Community Polls & Live Streams',
                                'Kalmunai, Sri Lanka',
                            ].map((pill) => (
                                <span
                                    key={pill}
                                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900/70 border border-slate-800/90"
                                >
                                    <Sparkles size={11} className="text-emerald-400" />
                                    {pill}
                                </span>
                            ))}
                        </motion.div>
                    </div>
                    {/* Integrated Live Impact Stats Strip inside Hero Footer for zero wasted space */}
                    <div className="max-w-7xl mx-auto w-full relative z-10 pt-6 sm:pt-8">
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                            <StatCard icon={Users} value={stats.members} label="Verified Alumni" accent="emerald" loading={loading} index={0} />
                            <StatCard icon={Calendar} value={stats.events} label="Alumni Events" accent="amber" loading={loading} index={1} />
                            <StatCard icon={ImageIcon} value={stats.gallery} label="Gallery Memories" accent="teal" loading={loading} index={2} />
                            <StatCard icon={Newspaper} value={stats.posts} label="Published News" accent="cyan" loading={loading} index={3} />
                        </div>
                    </div>
                </section>

                {/* =========================================================
                    3. ALUMNI PILLARS (INSTITUTIONAL GRID)
                   ========================================================= */}
                <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-10">
                    <div className="text-center max-w-2xl mx-auto space-y-3">
                        <Eyebrow color="teal">Our Alumni Ecosystem</Eyebrow>
                        <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
                            Built for Lifelong Connection &amp; Service
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                            Everything our alumni need to stay connected with Al Hamiya Arabic College — from verified member profiles to live events and official broadcasts.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                        {alumniPillars.map((pillar, idx) => {
                            const Icon = pillar.icon;
                            return (
                                <motion.div
                                    key={pillar.title}
                                    initial={{ opacity: 0, y: 24 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true, amount: 0.25 }}
                                    transition={{ duration: 0.45, delay: idx * 0.08 }}
                                    whileHover={{ y: -5 }}
                                    className="bg-slate-900/80 border border-slate-800 hover:border-emerald-500/40 rounded-3xl p-6 flex flex-col justify-between gap-5 shadow-xl transition-colors"
                                >
                                    <div className="space-y-4">
                                        <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 flex items-center justify-center">
                                            <Icon size={22} />
                                        </div>
                                        <h3 className="text-base font-bold text-white">{pillar.title}</h3>
                                        <p className="text-xs text-slate-400 leading-relaxed">{pillar.desc}</p>
                                    </div>

                                    <Link
                                        to={pillar.to}
                                        className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400 hover:text-emerald-300 group w-fit"
                                    >
                                        <span>{pillar.cta}</span>
                                        <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
                                    </Link>
                                </motion.div>
                            );
                        })}
                    </div>
                </section>

                {/* =========================================================
                    3.5. OUR ALMA MATER — AL HAMIYA ARABIC COLLEGE SHOWCASE
                   ========================================================= */}
                <section className="py-10 sm:py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
                    <motion.div
                        initial={{ opacity: 0, y: 24 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.2 }}
                        transition={{ duration: 0.55 }}
                        className="relative rounded-3xl overflow-hidden border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900/95 to-emerald-950/35 shadow-2xl"
                    >
                        <div className="grid grid-cols-1 lg:grid-cols-12">
                            {/* Campus Aerial Photo */}
                            <div className="lg:col-span-6 relative min-h-[260px] sm:min-h-[340px] lg:min-h-[420px] overflow-hidden group">
                                <img
                                    src={collegeImg}
                                    alt="Al Hamiya Arabic College, Kalmunai Campus"
                                    loading="lazy"
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent lg:bg-gradient-to-r lg:from-transparent lg:via-slate-950/10 lg:to-slate-900/90" />

                                <div className="absolute top-4 left-4 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-950/80 backdrop-blur-md border border-emerald-500/40 text-emerald-300 text-[11px] font-bold shadow-lg">
                                    <MapPin size={13} className="text-emerald-400" />
                                    <span>Kalmunai 32300, Sri Lanka</span>
                                </div>

                                <div className="absolute bottom-4 left-4 right-4 flex items-center gap-3">
                                    <div className="w-11 h-11 rounded-xl bg-white p-1 border border-emerald-400/50 shadow-lg shrink-0">
                                        <img src={logoImg} alt="Crest" className="w-full h-full object-contain" />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-sm sm:text-base font-extrabold text-white drop-shadow">
                                            Al Hamiya Arabic College
                                        </p>
                                        <p className="text-[11px] text-emerald-300 font-semibold">
                                            Our Proud Alma Mater · Plus Code: CRCJ+63F
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Campus Details + Interactive Google Map */}
                            <div className="lg:col-span-6 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
                                <div className="space-y-4">
                                    <Eyebrow color="emerald">Our Alma Mater</Eyebrow>
                                    <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-snug">
                                        Al Hamiya Arabic College, <span className="text-emerald-400">Kalmunai</span>
                                    </h2>
                                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                                        A beacon of Islamic scholarship and character building on Sri Lanka&apos;s eastern coast. Visit our campus or connect directly with the college administration.
                                    </p>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                                        <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1">
                                            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                                                <MapPin size={12} /> Campus Address
                                            </p>
                                            <p className="text-xs text-slate-200 leading-relaxed">
                                                Rest House Road, Kalmunai 32300, Sri Lanka (CRCJ+63F)
                                            </p>
                                        </div>

                                        <a
                                            href="tel:+94672229047"
                                            className="p-3.5 rounded-2xl bg-slate-950/80 hover:bg-slate-900 border border-slate-800 hover:border-emerald-500/40 space-y-1 transition-colors block"
                                        >
                                            <p className="text-[10px] font-bold uppercase tracking-wider text-teal-400 flex items-center gap-1.5">
                                                <Phone size={12} /> College Office
                                            </p>
                                            <p className="text-sm font-mono font-bold text-white">+94 672 229 047</p>
                                            <p className="text-[10px] text-slate-400">Tap to call directly</p>
                                        </a>
                                    </div>
                                </div>

                                {/* Embedded Interactive Google Map */}
                                <div className="rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 h-44 sm:h-48 shadow-inner">
                                    <iframe
                                        title="Al Hamiya Arabic College Location Map"
                                        src={COLLEGE_MAP_EMBED}
                                        className="w-full h-full border-0"
                                        loading="lazy"
                                        referrerPolicy="no-referrer-when-downgrade"
                                    />
                                </div>

                                <div className="flex flex-wrap items-center gap-3">
                                    <a
                                        href={COLLEGE_MAP_LINK}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-2 shadow-lg shadow-emerald-950/50 transition-all"
                                    >
                                        <Navigation size={14} />
                                        <span>Get Directions on Google Maps</span>
                                    </a>
                                    <Link
                                        to="/about"
                                        className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                                    >
                                        <span>About Our College</span>
                                        <ArrowRight size={13} />
                                    </Link>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </section>

                {/* =========================================================
                    4. EXECUTIVE LEADERSHIP ADDRESSES CAROUSEL
                   ========================================================= */}
                <section className="py-10 sm:py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
                    <ExecutiveCarousel leaderMessages={leaderMessages} />
                </section>

                {/* =========================================================
                    5. UPCOMING ALUMNI EVENTS (LIVE FROM SUPABASE)
                   ========================================================= */}
                {upcomingEvents.length > 0 && (
                    <section className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-8">
                        <SectionHeader
                            eyebrow="Upcoming Schedule"
                            eyebrowColor="emerald"
                            title="Upcoming Alumni Events"
                            subtitle="Join our upcoming conventions, reunions, and gatherings."
                            linkTo="/login"
                            linkLabel="RSVP in Portal"
                        />

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                            {upcomingEvents.map((ev, idx) => (
                                <motion.div
                                    key={ev.id}
                                    initial={{ opacity: 0, y: 20 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true, amount: 0.2 }}
                                    transition={{ duration: 0.45, delay: idx * 0.08 }}
                                    className="bg-slate-900/80 border border-slate-800 hover:border-emerald-500/40 rounded-3xl p-6 flex flex-col justify-between gap-4 shadow-xl"
                                >
                                    <div className="space-y-3">
                                        <span className="inline-block px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                                            {ev.category || 'Alumni Event'}
                                        </span>
                                        <h3 className="text-lg font-bold text-white leading-snug">{ev.title}</h3>
                                        {ev.description && (
                                            <p className="text-xs text-slate-400 line-clamp-3 leading-relaxed">
                                                {ev.description}
                                            </p>
                                        )}
                                    </div>

                                    <div className="pt-4 border-t border-slate-800/80 space-y-2 text-xs text-slate-300">
                                        <div className="flex items-center gap-2">
                                            <Calendar size={14} className="text-emerald-400 shrink-0" />
                                            <span>{formatDateSafe(ev.event_date)}</span>
                                            {ev.event_time && (
                                                <>
                                                    <Clock size={13} className="text-slate-500 ml-1 shrink-0" />
                                                    <span>{ev.event_time}</span>
                                                </>
                                            )}
                                        </div>
                                        {ev.location && (
                                            <div className="flex items-center gap-2">
                                                <MapPin size={14} className="text-emerald-400 shrink-0" />
                                                <span className="truncate">{ev.location}</span>
                                            </div>
                                        )}
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    </section>
                )}

                {/* =========================================================
                    6. PHOTO GALLERY RAIL
                   ========================================================= */}
                <section className="py-12 sm:py-16 space-y-6 sm:space-y-8 overflow-hidden">
                    <SectionHeader
                        eyebrow="Photo Gallery"
                        eyebrowColor="teal"
                        title="Memorable Moments"
                        subtitle="Highlights from reunions, college milestones, and alumni gatherings."
                        linkTo="/gallery"
                        linkLabel="Explore Gallery"
                        onPrev={() => galleryScroll.scrollByAmount(-1)}
                        onNext={() => galleryScroll.scrollByAmount(1)}
                    />

                    {loading ? (
                        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex gap-4 overflow-hidden">
                            {[1, 2, 3, 4].map((n) => (
                                <div key={n} className="w-[260px] sm:w-[310px] aspect-video rounded-2xl bg-slate-900 border border-slate-800 animate-pulse shrink-0" />
                            ))}
                        </div>
                    ) : recentGallery.length > 0 ? (
                        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
                            <div
                                aria-hidden="true"
                                className="hidden sm:block pointer-events-none absolute left-4 lg:left-8 top-0 bottom-0 w-10 bg-gradient-to-r from-slate-950 to-transparent z-10"
                            />
                            <div
                                aria-hidden="true"
                                className="hidden sm:block pointer-events-none absolute right-4 lg:right-8 top-0 bottom-0 w-10 bg-gradient-to-l from-slate-950 to-transparent z-10"
                            />
                            <div
                                ref={galleryScroll.ref}
                                {...galleryScroll.events}
                                className="flex gap-4 sm:gap-5 overflow-x-auto scrollbar-none py-2 cursor-grab active:cursor-grabbing select-none"
                            >
                                {(recentGallery.length > 2 ? [...recentGallery, ...recentGallery] : recentGallery).map((item, idx) => (
                                    <button
                                        key={`${item.id}-${idx}`}
                                        type="button"
                                        onClick={() => openLightbox(item)}
                                        className="w-[240px] sm:w-[300px] lg:w-[320px] shrink-0 bg-slate-900 border border-slate-800 hover:border-emerald-500/40 rounded-2xl overflow-hidden aspect-video relative group shadow-lg text-left transition-all hover:-translate-y-1"
                                    >
                                        <img
                                            src={item.image_url}
                                            alt={item.title || 'Alumni gathering photo'}
                                            loading="lazy"
                                            draggable={false}
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 pointer-events-none"
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-transparent flex flex-col justify-end p-3.5">
                                            <p className="text-xs font-bold text-white truncate">{item.title || 'Gallery Photo'}</p>
                                            {item.category && (
                                                <span className="text-[10px] text-emerald-400 font-semibold">{item.category}</span>
                                            )}
                                        </div>
                                        <div className="absolute top-2.5 right-2.5 p-1.5 rounded-full bg-slate-950/75 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                                            <Maximize2 size={14} />
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </div>
                    ) : (
                        <p className="text-center text-xs text-slate-500 py-8">No gallery photos uploaded yet.</p>
                    )}
                </section>

                {/* =========================================================
                    7. LATEST NEWS & ARTICLES RAIL
                   ========================================================= */}
                <section className="py-12 sm:py-16 space-y-6 sm:space-y-8 overflow-hidden">
                    <SectionHeader
                        eyebrow="News & Articles"
                        eyebrowColor="cyan"
                        title="Latest Announcements"
                        subtitle="Official stories, OBA notices, and community highlights."
                        linkTo="/blog"
                        linkLabel="View All News"
                        onPrev={() => postsScroll.scrollByAmount(-1)}
                        onNext={() => postsScroll.scrollByAmount(1)}
                    />

                    {loading ? (
                        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex gap-4 overflow-hidden">
                            {[1, 2, 3, 4].map((n) => (
                                <div key={n} className="w-[270px] sm:w-[320px] h-72 rounded-3xl bg-slate-900 border border-slate-800 animate-pulse shrink-0" />
                            ))}
                        </div>
                    ) : recentPosts.length > 0 ? (
                        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
                            <div
                                aria-hidden="true"
                                className="hidden sm:block pointer-events-none absolute left-4 lg:left-8 top-0 bottom-0 w-10 bg-gradient-to-r from-slate-950 to-transparent z-10"
                            />
                            <div
                                aria-hidden="true"
                                className="hidden sm:block pointer-events-none absolute right-4 lg:right-8 top-0 bottom-0 w-10 bg-gradient-to-l from-slate-950 to-transparent z-10"
                            />
                            <div
                                ref={postsScroll.ref}
                                {...postsScroll.events}
                                className="flex gap-4 sm:gap-5 overflow-x-auto scrollbar-none py-2 cursor-grab active:cursor-grabbing select-none"
                            >
                                {(recentPosts.length > 2 ? [...recentPosts, ...recentPosts] : recentPosts).map((post, idx) => {
                                    const cover =
                                        (Array.isArray(post.images) && post.images.length > 0 && post.images[0]) ||
                                        post.featured_image_url ||
                                        null;
                                    return (
                                        <article
                                            key={`${post.id}-${idx}`}
                                            className="w-[265px] sm:w-[310px] lg:w-[330px] shrink-0 bg-slate-900/85 border border-slate-800 hover:border-emerald-500/40 rounded-3xl overflow-hidden flex flex-col shadow-xl group transition-all hover:-translate-y-1"
                                        >
                                            <Link
                                                to={`/blog/${post.id}`}
                                                onClick={(e) => postsScroll.hasDragged() && e.preventDefault()}
                                                className="relative h-44 bg-slate-950 overflow-hidden block"
                                            >
                                                {cover ? (
                                                    <img
                                                        src={cover}
                                                        alt={post.title}
                                                        loading="lazy"
                                                        draggable={false}
                                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 pointer-events-none"
                                                    />
                                                ) : (
                                                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-600">
                                                        <Newspaper size={32} className="opacity-50" />
                                                    </div>
                                                )}
                                                <span className="absolute top-3 left-3 bg-slate-950/80 backdrop-blur-md text-emerald-400 text-[10px] font-bold px-2.5 py-1 rounded-full border border-slate-800">
                                                    {(post.author_name || 'Admin').replace(/^By\s+/i, '')}
                                                </span>
                                            </Link>

                                            <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                                                <div className="space-y-2">
                                                    <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                                                        <Calendar size={12} className="text-emerald-400" />
                                                        <span>{formatDateSafe(post.published_at || post.created_at)}</span>
                                                    </div>
                                                    <Link
                                                        to={`/blog/${post.id}`}
                                                        onClick={(e) => postsScroll.hasDragged() && e.preventDefault()}
                                                    >
                                                        <h3 className="text-sm sm:text-base font-bold text-white line-clamp-2 group-hover:text-emerald-400 transition-colors">
                                                            {post.title}
                                                        </h3>
                                                    </Link>
                                                    <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                                                        {post.content}
                                                    </p>
                                                </div>

                                                <Link
                                                    to={`/blog/${post.id}`}
                                                    onClick={(e) => postsScroll.hasDragged() && e.preventDefault()}
                                                    className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400 hover:text-emerald-300 w-fit"
                                                >
                                                    <span>Read Full Article</span>
                                                    <ArrowRight size={13} />
                                                </Link>
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>
                        </div>
                    ) : (
                        <p className="text-center text-xs text-slate-500 py-8">No articles published yet.</p>
                    )}
                </section>

                {/* =========================================================
                    8. OFFICIAL FACEBOOK COMMUNITY & JOIN CTA
                   ========================================================= */}
                <section className="py-14 sm:py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
                    <motion.div
                        initial={{ opacity: 0, y: 24 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.2 }}
                        transition={{ duration: 0.55 }}
                        className="relative rounded-3xl overflow-hidden border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-[#1877F2]/15 p-6 sm:p-10 lg:p-12 shadow-2xl"
                    >
                        <div className="absolute -bottom-24 -right-24 w-80 h-80 bg-[#1877F2]/15 rounded-full blur-3xl pointer-events-none" />
                        <div className="absolute -top-24 -left-24 w-72 h-72 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
                            {/* Left: Facebook Community Info + CTAs */}
                            <div className="lg:col-span-7 space-y-5">
                                <Eyebrow color="blue">Official Social Community</Eyebrow>
                                <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white tracking-tight leading-tight">
                                    Follow <span className="text-sky-400">Majlisul Hamiyyeen</span> on Facebook
                                </h2>
                                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-xl">
                                    Stay connected daily with live event photos, community announcements, alumni milestones, and interactive discussions on our official Facebook page.
                                </p>

                                <div className="flex flex-wrap items-center gap-3 pt-1">
                                    <a
                                        href={FACEBOOK_PAGE_URL}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="px-6 py-3.5 rounded-2xl bg-[#1877F2] hover:bg-[#166fe5] text-white font-bold text-xs sm:text-sm shadow-xl shadow-sky-950/50 transition-all inline-flex items-center gap-2.5"
                                    >
                                        <ThumbsUp size={16} />
                                        <span>Like &amp; Follow Our Facebook Page</span>
                                        <ExternalLink size={14} />
                                    </a>

                                    <Link
                                        to="/register"
                                        className="px-6 py-3.5 rounded-2xl bg-emerald-600/20 hover:bg-emerald-600 border border-emerald-500/40 text-emerald-300 hover:text-white font-bold text-xs sm:text-sm transition-all inline-flex items-center gap-2"
                                    >
                                        <ShieldCheck size={16} />
                                        <span>Become a Verified Member</span>
                                    </Link>
                                </div>
                            </div>

                            {/* Right: Official Facebook Page Card */}
                            <div className="lg:col-span-5">
                                <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-xl">
                                    <div className="flex items-center gap-3.5">
                                        <div className="w-14 h-14 rounded-2xl bg-white border border-emerald-400/40 p-1 shrink-0 shadow-md">
                                            <img
                                                src={logoImg}
                                                alt="Majlisul Hamiyyeen"
                                                className="w-full h-full object-contain"
                                            />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-1.5">
                                                <h3 className="text-sm sm:text-base font-extrabold text-white truncate">
                                                    Majlisul Hamiyyeen
                                                </h3>
                                                <span className="w-4 h-4 rounded-full bg-[#1877F2] text-white inline-flex items-center justify-center shrink-0">
                                                    <FacebookIcon className="w-2.5 h-2.5" />
                                                </span>
                                            </div>
                                            <p className="text-[11px] text-slate-400 truncate">
                                                facebook.com/MajlisulHamiyyeen
                                            </p>
                                        </div>
                                    </div>

                                    <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-900">
                                        <iframe
                                            title="Majlisul Hamiyyeen Official Facebook Page"
                                            src={`https://www.facebook.com/plugins/page.php?href=${encodeURIComponent(
                                                FACEBOOK_PAGE_URL
                                            )}&tabs=&width=420&height=130&small_header=false&adapt_container_width=true&hide_cover=false&show_facepile=true`}
                                            className="w-full h-[130px] border-0 overflow-hidden"
                                            scrolling="no"
                                            allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                                            loading="lazy"
                                        />
                                    </div>

                                    <a
                                        href={FACEBOOK_PAGE_URL}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-[#1877F2] border border-slate-700 hover:border-[#1877F2] text-xs font-bold text-slate-200 hover:text-white transition-all flex items-center justify-center gap-2"
                                    >
                                        <FacebookIcon className="w-4 h-4" />
                                        <span>Open Official Facebook Page</span>
                                        <ExternalLink size={13} />
                                    </a>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </section>
            </main>

            <Footer />

            {lightboxIndex !== null && recentGallery.length > 0 && (
                <GalleryLightbox
                    photos={recentGallery}
                    index={lightboxIndex}
                    onClose={closeLightbox}
                    onNext={nextPhoto}
                    onPrev={prevPhoto}
                />
            )}
        </div>
    );
}
