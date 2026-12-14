import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, LogIn, ShieldCheck, LogOut, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import logoImg from '../../assets/logo.png';

const NAV_LINKS = [
    { to: '/', label: 'Home', end: true },
    { to: '/about', label: 'About Us' },
    { to: '/admission', label: 'Admission' },
    { to: '/directory', label: 'Directory' },
    { to: '/gallery', label: 'Gallery' },
    { to: '/blog', label: 'News & Articles' },
    { to: '/contact', label: 'Contact' },
];

export default function Navbar() {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const { user, isAdmin, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    // Close mobile menu on route change
    useEffect(() => {
        setMobileMenuOpen(false);
    }, [location.pathname]);

    // Close mobile menu on Escape
    useEffect(() => {
        if (!mobileMenuOpen) return;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') setMobileMenuOpen(false);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [mobileMenuOpen]);

    const handleLogout = async () => {
        setMobileMenuOpen(false);
        await logout();
        navigate('/login');
    };

    const desktopLinkClass = ({ isActive }) =>
        `transition-colors relative py-1 ${
            isActive
                ? 'text-emerald-400 font-bold after:content-[""] after:absolute after:left-0 after:right-0 after:-bottom-1 after:h-0.5 after:bg-emerald-400 after:rounded-full'
                : 'text-slate-300 hover:text-emerald-400'
        }`;

    const mobileLinkClass = ({ isActive }) =>
        `block py-2.5 px-3 rounded-xl transition-colors ${
            isActive
                ? 'bg-emerald-500/15 text-emerald-400 font-bold'
                : 'text-slate-300 hover:text-emerald-400 hover:bg-slate-900/70'
        }`;

    return (
        <header className="fixed top-0 left-0 right-0 z-50 bg-slate-950/85 backdrop-blur-md border-b border-slate-800/80 font-sans shadow-2xl">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between gap-3 h-16 sm:h-[72px]">
                    {/* Brand Logo */}
                    <Link to="/" className="flex items-center gap-3 group min-w-0">
                        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-white border border-emerald-400/40 flex items-center justify-center shadow-lg shadow-emerald-950/50 overflow-hidden p-1 transition-transform duration-300 group-hover:scale-105 shrink-0">
                            <img
                                src={logoImg}
                                alt="Majlisul Hamiyyeen Logo"
                                className="w-full h-full object-contain"
                            />
                        </div>
                        <div className="flex flex-col justify-center min-w-0">
                            <span className="text-sm sm:text-lg font-extrabold text-white tracking-tight leading-snug group-hover:text-emerald-400 transition-colors truncate">
                                Majlisul Hamiyyeen
                            </span>
                            <span className="text-[9px] sm:text-[11px] text-emerald-400 font-bold tracking-wider sm:tracking-widest uppercase truncate">
                                Al Hamiya Arabic College OBA
                            </span>
                        </div>
                    </Link>

                    {/* Desktop Nav Links */}
                    <nav className="hidden lg:flex items-center gap-6 xl:gap-8 text-xs font-semibold" aria-label="Main navigation">
                        {NAV_LINKS.map((item) => (
                            <NavLink key={item.to} to={item.to} end={item.end} className={desktopLinkClass}>
                                {item.label}
                            </NavLink>
                        ))}
                    </nav>

                    {/* User Auth & Portal Buttons */}
                    <div className="hidden lg:flex items-center gap-3 shrink-0">
                        {user ? (
                            <div className="flex items-center gap-2.5">
                                {isAdmin ? (
                                    <Link
                                        to="/admin/dashboard"
                                        className="px-4 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold flex items-center gap-1.5 hover:bg-emerald-500/20 transition-all shadow-md"
                                    >
                                        <ShieldCheck size={16} />
                                        <span>Admin Panel</span>
                                    </Link>
                                ) : (
                                    <Link
                                        to="/member/dashboard"
                                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-lg shadow-emerald-900/40 transition-all"
                                    >
                                        <LayoutDashboard size={16} />
                                        <span>Member Portal</span>
                                    </Link>
                                )}

                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    aria-label="Sign out"
                                    title="Sign out"
                                    className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-rose-400 transition-colors shadow-inner"
                                >
                                    <LogOut size={18} />
                                </button>
                            </div>
                        ) : (
                            <div className="flex items-center gap-2.5">
                                <Link
                                    to="/login"
                                    className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 text-xs font-semibold transition-all flex items-center gap-1.5"
                                >
                                    <LogIn size={15} />
                                    <span>Login</span>
                                </Link>

                                <Link
                                    to="/register"
                                    className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-lg shadow-emerald-900/40 transition-all"
                                >
                                    Join OBA
                                </Link>
                            </div>
                        )}
                    </div>

                    {/* Mobile / Tablet Menu Button */}
                    <div className="lg:hidden shrink-0">
                        <button
                            type="button"
                            onClick={() => setMobileMenuOpen((prev) => !prev)}
                            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                            aria-expanded={mobileMenuOpen}
                            aria-controls="mobile-nav-menu"
                            className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                        >
                            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
                        </button>
                    </div>
                </div>
            </div>

            {/* Mobile Dropdown Menu */}
            {mobileMenuOpen && (
                <div
                    id="mobile-nav-menu"
                    className="lg:hidden bg-slate-950/95 backdrop-blur-xl border-b border-slate-800 px-4 sm:px-6 pt-3 pb-6 space-y-1 text-sm font-medium animate-fadeIn max-h-[calc(100vh-5rem)] overflow-y-auto"
                >
                    {NAV_LINKS.map((item) => (
                        <NavLink
                            key={item.to}
                            to={item.to}
                            end={item.end}
                            onClick={() => setMobileMenuOpen(false)}
                            className={mobileLinkClass}
                        >
                            {item.label}
                        </NavLink>
                    ))}

                    <div className="pt-4 mt-3 border-t border-slate-800 flex flex-col gap-2.5">
                        {user ? (
                            <>
                                {isAdmin ? (
                                    <Link
                                        to="/admin/dashboard"
                                        onClick={() => setMobileMenuOpen(false)}
                                        className="w-full py-3 text-center rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold flex items-center justify-center gap-2"
                                    >
                                        <ShieldCheck size={16} />
                                        <span>Admin Panel</span>
                                    </Link>
                                ) : (
                                    <Link
                                        to="/member/dashboard"
                                        onClick={() => setMobileMenuOpen(false)}
                                        className="w-full py-3 text-center rounded-xl bg-emerald-600 text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-lg shadow-emerald-900/40"
                                    >
                                        <LayoutDashboard size={16} />
                                        <span>Member Portal</span>
                                    </Link>
                                )}

                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    className="w-full py-3 text-center rounded-xl bg-rose-500/10 text-rose-400 text-xs font-semibold flex items-center justify-center gap-2"
                                >
                                    <LogOut size={16} />
                                    <span>Sign Out</span>
                                </button>
                            </>
                        ) : (
                            <>
                                <Link
                                    to="/login"
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="w-full py-3 text-center rounded-xl bg-slate-900 border border-slate-800 text-slate-200 text-xs font-semibold"
                                >
                                    Login
                                </Link>
                                <Link
                                    to="/register"
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="w-full py-3 text-center rounded-xl bg-emerald-600 text-white text-xs font-semibold shadow-lg shadow-emerald-900/40"
                                >
                                    Join OBA
                                </Link>
                            </>
                        )}
                    </div>
                </div>
            )}
        </header>
    );
}
