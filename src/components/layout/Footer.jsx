import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, Phone, Award, MapPin } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import logoImg from '../../assets/logo.png';

export default function Footer() {
    const { user, isAdmin } = useAuth();

    return (
        <footer className="bg-slate-950 border-t border-slate-800/80 py-12 px-4 sm:px-6 lg:px-8 font-sans text-slate-400 text-xs">
            <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8">
                {/* Col 1: Brand Info */}
                <div className="space-y-4">
                    <Link to="/" className="flex items-center gap-3.5 group">
                        <div className="w-11 h-11 rounded-xl bg-white border border-emerald-400/40 flex items-center justify-center shadow-lg shadow-emerald-950/50 overflow-hidden p-1 shrink-0">
                            <img
                                src={logoImg}
                                alt="Majlisul Hamiyyeen Logo"
                                className="w-full h-full object-contain"
                            />
                        </div>
                        <div className="min-w-0">
                            <span className="text-sm font-bold text-white tracking-tight block leading-tight group-hover:text-emerald-400 transition-colors">
                                Majlisul Hamiyyeen
                            </span>
                            <span className="text-[10px] text-emerald-400 font-bold tracking-wider uppercase">
                                Al Hamiya College OBA
                            </span>
                        </div>
                    </Link>
                    <p className="leading-relaxed text-slate-400 text-xs">
                        Al Hamiya Arabic College Old Boys Association (OBA). Uniting alumni around the globe to support our college and community.
                    </p>
                    <a
                        href="https://www.facebook.com/MajlisulHamiyyeen/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#1877F2]/15 hover:bg-[#1877F2] border border-[#1877F2]/40 text-sky-300 hover:text-white text-xs font-bold transition-all"
                    >
                        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="w-3.5 h-3.5">
                            <path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.91h2.54V9.85c0-2.52 1.49-3.91 3.78-3.91 1.09 0 2.24.2 2.24.2v2.47h-1.26c-1.24 0-1.63.78-1.63 1.57v1.88h2.78l-.44 2.91h-2.34V22c4.78-.76 8.43-4.92 8.43-9.94Z" />
                        </svg>
                        <span>Follow on Facebook</span>
                    </a>
                </div>

                {/* Col 2: Quick Links */}
                <div className="space-y-3">
                    <h4 className="text-white font-bold text-xs uppercase tracking-wider">Quick Navigation</h4>
                    <ul className="space-y-2 text-xs">
                        <li><Link to="/about" className="hover:text-emerald-400 transition-colors">About Us</Link></li>
                        <li><Link to="/admission" className="hover:text-emerald-400 transition-colors">College Admission</Link></li>
                        <li><Link to="/directory" className="hover:text-emerald-400 transition-colors">Alumni Directory</Link></li>
                        <li><Link to="/gallery" className="hover:text-emerald-400 transition-colors">Photo Gallery</Link></li>
                        <li><Link to="/blog" className="hover:text-emerald-400 transition-colors">News &amp; Articles</Link></li>
                    </ul>
                </div>

                {/* Col 3: Portal Links */}
                <div className="space-y-3">
                    <h4 className="text-white font-bold text-xs uppercase tracking-wider">Member Portal</h4>
                    <ul className="space-y-2 text-xs">
                        {user ? (
                            <li>
                                <Link
                                    to={isAdmin ? '/admin/dashboard' : '/member/dashboard'}
                                    className="text-emerald-400 font-semibold hover:text-emerald-300 transition-colors"
                                >
                                    {isAdmin ? 'Admin Panel' : 'My Member Dashboard'}
                                </Link>
                            </li>
                        ) : (
                            <>
                                <li><Link to="/login" className="hover:text-emerald-400 transition-colors">Member Login</Link></li>
                                <li><Link to="/register" className="hover:text-emerald-400 transition-colors">New Registration</Link></li>
                            </>
                        )}
                        <li><Link to="/contact" className="hover:text-emerald-400 transition-colors">Contact Support</Link></li>
                    </ul>
                </div>

                {/* Col 4: College Address */}
                <div className="space-y-3">
                    <h4 className="text-white font-bold text-xs uppercase tracking-wider">Al Hamiya Arabic College</h4>
                    <p className="leading-relaxed text-xs flex items-start gap-2">
                        <MapPin size={14} className="text-emerald-400 shrink-0 mt-0.5" />
                        <span>
                            Rest House Road,<br />
                            Kalmunai 32300, Sri Lanka<br />
                            <span className="text-slate-500 font-mono text-[11px]">CRCJ+63F</span>
                        </span>
                    </p>
                    <a
                        href="tel:+94672229047"
                        className="inline-flex items-center gap-2 text-xs text-emerald-400 hover:text-emerald-300 font-mono font-semibold transition-colors"
                    >
                        <Phone size={13} />
                        <span>+94 672 229 047</span>
                    </a>
                    <div>
                        <a
                            href="https://www.google.com/maps/search/?api=1&query=Al+Hamiya+Arabic+College,+CRCJ%2B63F,+Kalmunai+32300,+Sri+Lanka"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11px] text-slate-300 hover:text-emerald-400 underline underline-offset-4 transition-colors"
                        >
                            View Campus on Google Maps →
                        </a>
                    </div>
                </div>
            </div>

            {/* Bottom Copyright & Developer Credit Bar */}
            <div className="max-w-7xl mx-auto pt-8 mt-8 border-t border-slate-900 flex flex-col lg:flex-row items-center justify-between gap-4 text-center lg:text-left text-xs">
                <p className="text-slate-400">&copy; {new Date().getFullYear()} Majlisul Hamiyyeen OBA. All rights reserved.</p>

                <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-slate-400">
                    <span className="inline-flex items-center gap-1">
                        Developed with <Heart size={13} className="text-rose-500 fill-rose-500" /> by
                    </span>
                    <span className="text-emerald-400 font-bold inline-flex items-center gap-1 flex-wrap justify-center">
                        <Award size={13} className="shrink-0" />
                        <span>AM Nijam Hami</span>
                        <span className="text-slate-400 font-normal">(B.Sc. in Computer Science (Hons))</span>
                    </span>
                    <a
                        href="tel:+94779977706"
                        className="text-slate-300 hover:text-emerald-400 transition-colors inline-flex items-center gap-1"
                    >
                        <Phone size={12} /> 0779977706
                    </a>
                </div>
            </div>
        </footer>
    );
}
