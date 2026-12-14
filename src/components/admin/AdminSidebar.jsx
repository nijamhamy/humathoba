import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
    LayoutDashboard,
    Users,
    FileText,
    Image as ImageIcon,
    Calendar,
    Vote,
    Video,
    Quote,
    Megaphone,
    GraduationCap,
    LogOut,
    Home,
    X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import logoImg from '../../assets/logo.png';

const ADMIN_NAV_ITEMS = [
    { name: 'Overview', path: '/admin/dashboard', altPath: '/admin', icon: LayoutDashboard },
    { name: 'Members & ID Cards', path: '/admin/members', icon: Users },
    { name: 'Admissions', path: '/admin/admission', icon: GraduationCap },
    { name: 'News & Articles', path: '/admin/content', icon: FileText },
    { name: 'Photo Gallery', path: '/admin/images', icon: ImageIcon },
    { name: 'Events & RSVPs', path: '/admin/events', icon: Calendar },
    { name: 'Community Polls', path: '/admin/polls', icon: Vote },
    { name: 'Live Streams', path: '/admin/streams', icon: Video },
    { name: 'Executive Addresses', path: '/admin/leaders', icon: Quote },
    { name: 'Announcements', path: '/admin/notifications', icon: Megaphone },
];

export default function AdminSidebar({ mobileOpen = false, onClose }) {
    const location = useLocation();
    const navigate = useNavigate();
    const { logout, profile, user } = useAuth();

    const handleLogout = async () => {
        if (onClose) onClose();
        await logout();
        navigate('/login', { replace: true });
    };

    const isItemActive = (item) => {
        if (location.pathname === item.path) return true;
        if (item.altPath && location.pathname === item.altPath) return true;
        return false;
    };

    const sidebarInner = (
        <div className="flex flex-col h-full bg-slate-900 border-r border-slate-800/80 overflow-y-auto">
            {/* Brand Header */}
            <div className="px-5 py-5 border-b border-slate-800/80 flex items-center justify-between gap-3 shrink-0">
                <Link
                    to="/admin/dashboard"
                    onClick={onClose}
                    className="flex items-center gap-3 min-w-0"
                >
                    <div className="w-10 h-10 rounded-xl bg-white border border-emerald-400/40 flex items-center justify-center shadow-lg shadow-emerald-950/50 p-1 shrink-0 overflow-hidden">
                        <img src={logoImg} alt="Majlisul Hamiyyeen Logo" className="w-full h-full object-contain" />
                    </div>
                    <div className="min-w-0">
                        <h2 className="text-sm font-black tracking-tight text-white truncate">
                            OBA Admin
                        </h2>
                        <p className="text-[10px] text-emerald-400 font-semibold uppercase tracking-wider truncate">
                            Majlisul Hamiyyeen
                        </p>
                    </div>
                </Link>

                {onClose && (
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close navigation menu"
                        className="lg:hidden p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                    >
                        <X size={18} />
                    </button>
                )}
            </div>

            {/* Navigation Links */}
            <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Admin navigation">
                {ADMIN_NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const active = isItemActive(item);
                    return (
                        <Link
                            key={item.path}
                            to={item.path}
                            onClick={onClose}
                            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                                active
                                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-sm'
                                    : 'text-slate-400 hover:text-white hover:bg-slate-800/70 border border-transparent'
                            }`}
                        >
                            <Icon size={17} className="shrink-0" />
                            <span className="truncate">{item.name}</span>
                        </Link>
                    );
                })}
            </nav>

            {/* Admin Profile & Footer Actions */}
            <div className="p-3 border-t border-slate-800/80 space-y-1.5 shrink-0">
                {(profile?.full_name || user?.email) && (
                    <div className="px-3 py-2 mb-1 rounded-xl bg-slate-950/60 border border-slate-800/60">
                        <p className="text-xs font-bold text-white truncate">
                            {profile?.full_name || 'Administrator'}
                        </p>
                        <p className="text-[10px] text-slate-400 truncate">
                            {user?.email}
                        </p>
                    </div>
                )}

                <Link
                    to="/"
                    onClick={onClose}
                    className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800/70 transition-all"
                >
                    <Home size={16} className="shrink-0" />
                    <span>Visit Website</span>
                </Link>

                <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-all"
                >
                    <LogOut size={16} className="shrink-0" />
                    <span>Sign Out</span>
                </button>
            </div>
        </div>
    );

    return (
        <>
            {/* Desktop Fixed Sidebar */}
            <aside className="hidden lg:block fixed inset-y-0 left-0 z-30 w-64">
                {sidebarInner}
            </aside>

            {/* Mobile Slide-In Drawer */}
            {mobileOpen && (
                <div
                    className="fixed inset-0 z-50 lg:hidden flex"
                    role="dialog"
                    aria-modal="true"
                    aria-label="Admin navigation drawer"
                >
                    <div
                        className="fixed inset-0 bg-black/70 backdrop-blur-sm animate-fadeIn"
                        onClick={onClose}
                    />
                    <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl">
                        {sidebarInner}
                    </aside>
                </div>
            )}
        </>
    );
}
