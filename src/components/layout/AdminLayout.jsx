import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, ShieldCheck, Bell, Globe } from 'lucide-react';
import AdminSidebar from '../admin/AdminSidebar';
import { useAuth } from '../../context/AuthContext';

export default function AdminLayout({ children, title = 'Admin Panel' }) {
    const [mobileOpen, setMobileOpen] = useState(false);
    const { profile, user } = useAuth();

    useEffect(() => {
        if (!mobileOpen) return;
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') setMobileOpen(false);
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [mobileOpen]);

    const displayName = profile?.full_name || 'Administrator';
    const displayEmail = user?.email || 'admin@majlisulhamiyyeen.com';
    const initial = (displayName || displayEmail || 'A').charAt(0).toUpperCase();

    return (
        <div className="min-h-screen bg-slate-950 text-slate-100 flex font-sans">
            {/* Fixed Left Sidebar (desktop) & Slide-in Drawer (mobile/tablet) */}
            <AdminSidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />

            {/* Right Pane */}
            <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
                {/* Truly Fixed Top Bar on EVERY Admin Page (never scrolls away) */}
                <header className="fixed top-0 left-0 right-0 lg:left-64 z-30 h-16 bg-slate-900/95 backdrop-blur-md border-b border-slate-800/90 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 shadow-lg shadow-slate-950/40">
                    <div className="flex items-center gap-3 min-w-0">
                        <button
                            type="button"
                            onClick={() => setMobileOpen(true)}
                            aria-label="Open admin menu"
                            className="lg:hidden p-2 -ml-1 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition-colors shrink-0"
                        >
                            <Menu size={20} />
                        </button>

                        <div className="flex items-center gap-2.5 min-w-0">
                            <div className="lg:hidden w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                                <ShieldCheck size={16} />
                            </div>
                            <div className="min-w-0">
                                <p className="hidden sm:block text-[10px] font-bold uppercase tracking-wider text-emerald-400 leading-none">
                                    Majlisul Hamiyyeen Admin
                                </p>
                                <h2 className="text-sm sm:text-base font-extrabold text-white truncate leading-tight sm:mt-0.5">
                                    {title}
                                </h2>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                        <Link
                            to="/"
                            title="Visit Public Website"
                            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 text-xs font-semibold text-slate-300 hover:text-white transition-colors"
                        >
                            <Globe size={14} className="text-emerald-400" />
                            <span>Website</span>
                        </Link>

                        <Link
                            to="/admin/notifications"
                            aria-label="Broadcast announcements"
                            title="Broadcast Announcements"
                            className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 text-slate-300 hover:text-amber-400 transition-colors"
                        >
                            <Bell size={17} />
                        </Link>

                        <div className="flex items-center gap-2.5 pl-2 sm:pl-3 border-l border-slate-800">
                            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-emerald-600/20 border border-emerald-500/30 text-emerald-400 flex items-center justify-center font-bold text-xs sm:text-sm shrink-0">
                                {initial}
                            </div>
                            <div className="hidden md:block text-left min-w-0 max-w-[180px]">
                                <p className="text-xs font-bold text-white truncate">{displayName}</p>
                                <p className="text-[10px] text-emerald-400 font-mono truncate">{displayEmail}</p>
                            </div>
                        </div>
                    </div>
                </header>

                {/* Scrollable Page Content (padded below fixed 64px top bar) */}
                <main className="flex-1 min-w-0 pt-16">
                    {children}
                </main>
            </div>
        </div>
    );
}
