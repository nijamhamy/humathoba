import React, { useState, useEffect, useMemo } from 'react';
import { Helmet } from 'react-helmet-async';
import { motion } from 'framer-motion';
import {
    Search,
    GraduationCap,
    Briefcase,
    MapPin,
    Mail,
    Phone,
    Users,
    Loader2,
    X,
    Building2,
    ChevronDown,
    Globe2,
    RotateCcw,
} from 'lucide-react';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import { supabase } from '../../supabaseClient';

const fadeUp = {
    hidden: { opacity: 0, y: 20 },
    visible: (delay = 0) => ({
        opacity: 1,
        y: 0,
        transition: { duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] },
    }),
};

export default function DirectoryPage() {
    const [members, setMembers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [fetchError, setFetchError] = useState('');

    const [searchQuery, setSearchQuery] = useState('');
    const [selectedBatch, setSelectedBatch] = useState('All');
    const [selectedCountry, setSelectedCountry] = useState('All');
    const [selectedMemberModal, setSelectedMemberModal] = useState(null);

    const fetchApprovedMembers = async () => {
        setLoading(true);
        setFetchError('');
        try {
            const { data, error } = await supabase
                .from('users')
                .select(
                    'id, member_code, full_name, email, phone, batch_year, occupation, company_name, country, district, address, profile_image_url, index_number'
                )
                .eq('approval_status', 'approved')
                .order('full_name', { ascending: true });

            if (error) throw error;
            setMembers(data || []);
        } catch (err) {
            console.error('Error fetching members directory:', err.message);
            setFetchError('Unable to load the alumni directory right now. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchApprovedMembers();
    }, []);

    useEffect(() => {
        if (!selectedMemberModal) return;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') setSelectedMemberModal(null);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [selectedMemberModal]);

    const batchOptions = useMemo(
        () => ['All', ...new Set(members.map((m) => m.batch_year).filter(Boolean).sort((a, b) => b - a))],
        [members]
    );

    const countryOptions = useMemo(
        () => [
            'All',
            ...[...new Set(members.map((m) => m.country).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
        ],
        [members]
    );

    const filteredMembers = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return members.filter((member) => {
            const matchesSearch =
                !q ||
                member.full_name?.toLowerCase().includes(q) ||
                member.occupation?.toLowerCase().includes(q) ||
                member.company_name?.toLowerCase().includes(q) ||
                member.country?.toLowerCase().includes(q) ||
                String(member.batch_year || '').includes(q);

            const matchesBatch = selectedBatch === 'All' || String(member.batch_year) === String(selectedBatch);
            const matchesCountry = selectedCountry === 'All' || member.country === selectedCountry;
            return matchesSearch && matchesBatch && matchesCountry;
        });
    }, [members, searchQuery, selectedBatch, selectedCountry]);

    const hasFilters = searchQuery || selectedBatch !== 'All' || selectedCountry !== 'All';

    return (
        <div className="bg-slate-950 min-h-screen text-slate-100 flex flex-col justify-between font-sans selection:bg-emerald-500 selection:text-white overflow-x-hidden">
            <Helmet>
                <title>Alumni Directory | Majlisul Hamiyyeen OBA</title>
                <meta
                    name="description"
                    content="Explore and connect with verified alumni members of Al Hamiya Arabic College around the globe."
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
                    <div className="max-w-4xl mx-auto text-center relative z-10 space-y-4">
                        <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={0}>
                            <span className="inline-flex items-center gap-2 text-[11px] sm:text-xs font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-4 py-1.5 rounded-full border border-emerald-500/25">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                                Global Alumni Network
                            </span>
                        </motion.div>

                        <motion.h1
                            variants={fadeUp}
                            initial="hidden"
                            animate="visible"
                            custom={0.08}
                            className="text-3xl sm:text-5xl font-black text-white tracking-tight"
                        >
                            Alumni <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400">Directory</span>
                        </motion.h1>

                        <motion.p
                            variants={fadeUp}
                            initial="hidden"
                            animate="visible"
                            custom={0.16}
                            className="text-slate-300 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed"
                        >
                            Find and reconnect with verified graduates of Al Hamiya Arabic College by batch year, profession, or country.
                        </motion.p>

                        {/* Quick Summary Pills */}
                        {!loading && members.length > 0 && (
                            <motion.div
                                variants={fadeUp}
                                initial="hidden"
                                animate="visible"
                                custom={0.22}
                                className="flex flex-wrap items-center justify-center gap-2.5 pt-2 text-xs font-semibold text-slate-300"
                            >
                                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-900/80 border border-slate-800">
                                    <Users size={13} className="text-emerald-400" />
                                    {members.length} Verified Members
                                </span>
                                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-900/80 border border-slate-800">
                                    <GraduationCap size={13} className="text-teal-400" />
                                    {Math.max(0, batchOptions.length - 1)} Batches
                                </span>
                                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-900/80 border border-slate-800">
                                    <Globe2 size={13} className="text-cyan-400" />
                                    {Math.max(0, countryOptions.length - 1)} Countries
                                </span>
                            </motion.div>
                        )}
                    </div>
                </section>

                {/* Filter & Directory Grid */}
                <section className="pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-8">
                    {/* Responsive Glass Filter Bar */}
                    <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-4 sm:p-5 backdrop-blur-md shadow-xl flex flex-col md:flex-row gap-3">
                        <div className="relative flex-1">
                            <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                aria-label="Search alumni members"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search by name, profession, batch, or country..."
                                className="w-full pl-11 pr-9 py-3 bg-slate-950 border border-slate-800 rounded-2xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                            />
                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() => setSearchQuery('')}
                                    aria-label="Clear search"
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
                                >
                                    <X size={15} />
                                </button>
                            )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 md:flex gap-3">
                            <div className="relative md:w-44">
                                <select
                                    aria-label="Filter by batch year"
                                    value={selectedBatch}
                                    onChange={(e) => setSelectedBatch(e.target.value)}
                                    className="w-full appearance-none pl-4 pr-10 py-3 bg-slate-950 border border-slate-800 rounded-2xl text-sm text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
                                >
                                    {batchOptions.map((b) => (
                                        <option key={b} value={b} className="bg-slate-900">
                                            {b === 'All' ? 'All Batches' : `Batch ${b}`}
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown size={15} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                            </div>

                            <div className="relative md:w-48">
                                <select
                                    aria-label="Filter by country"
                                    value={selectedCountry}
                                    onChange={(e) => setSelectedCountry(e.target.value)}
                                    className="w-full appearance-none pl-4 pr-10 py-3 bg-slate-950 border border-slate-800 rounded-2xl text-sm text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
                                >
                                    {countryOptions.map((c) => (
                                        <option key={c} value={c} className="bg-slate-900">
                                            {c === 'All' ? 'All Countries' : c}
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown size={15} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                            </div>

                            {hasFilters && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSearchQuery('');
                                        setSelectedBatch('All');
                                        setSelectedCountry('All');
                                    }}
                                    className="px-4 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 inline-flex items-center justify-center gap-1.5 shrink-0"
                                >
                                    <RotateCcw size={14} /> Reset
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Grid States */}
                    {loading ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                            {[1, 2, 3, 4, 5, 6].map((n) => (
                                <div key={n} className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 animate-pulse">
                                    <div className="flex items-center gap-4">
                                        <div className="w-14 h-14 rounded-2xl bg-slate-800" />
                                        <div className="space-y-2 flex-1">
                                            <div className="h-4 bg-slate-800 rounded w-3/4" />
                                            <div className="h-3 bg-slate-800/70 rounded w-1/2" />
                                        </div>
                                    </div>
                                    <div className="h-10 bg-slate-800/60 rounded-xl" />
                                </div>
                            ))}
                        </div>
                    ) : fetchError ? (
                        <div className="bg-rose-500/10 border border-rose-500/30 rounded-3xl p-10 text-center text-rose-200 space-y-3">
                            <p className="text-sm font-medium">{fetchError}</p>
                            <button
                                type="button"
                                onClick={fetchApprovedMembers}
                                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold"
                            >
                                Retry
                            </button>
                        </div>
                    ) : filteredMembers.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                            {filteredMembers.map((member, idx) => (
                                <motion.div
                                    key={member.id}
                                    initial={{ opacity: 0, y: 18 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true, amount: 0.15 }}
                                    transition={{ duration: 0.35, delay: Math.min(idx * 0.03, 0.25) }}
                                    whileHover={{ y: -4 }}
                                    onClick={() => setSelectedMemberModal(member)}
                                    className="bg-slate-900/80 border border-slate-800 hover:border-emerald-500/40 rounded-3xl p-6 flex flex-col justify-between cursor-pointer shadow-xl transition-colors"
                                >
                                    <div className="space-y-4">
                                        <div className="flex items-center gap-4">
                                            <div className="w-14 h-14 rounded-2xl bg-slate-950 border-2 border-emerald-500/35 overflow-hidden flex items-center justify-center shrink-0 shadow-md">
                                                {member.profile_image_url ? (
                                                    <img
                                                        src={member.profile_image_url}
                                                        alt={member.full_name}
                                                        loading="lazy"
                                                        className="w-full h-full object-cover"
                                                    />
                                                ) : (
                                                    <span className="text-xl font-black text-emerald-400 uppercase">
                                                        {member.full_name?.charAt(0) || 'A'}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="min-w-0">
                                                <h2 className="text-base font-bold text-white truncate">
                                                    {member.full_name}
                                                </h2>
                                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400 mt-0.5">
                                                    <GraduationCap size={13} />
                                                    Batch {member.batch_year || 'N/A'}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="space-y-2 text-xs text-slate-300">
                                            <div className="flex items-center gap-2">
                                                <Briefcase size={14} className="text-slate-500 shrink-0" />
                                                <span className="truncate">{member.occupation || 'Alumni Member'}</span>
                                            </div>
                                            {member.company_name && (
                                                <div className="flex items-center gap-2">
                                                    <Building2 size={14} className="text-slate-500 shrink-0" />
                                                    <span className="truncate">{member.company_name}</span>
                                                </div>
                                            )}
                                            <div className="flex items-center gap-2">
                                                <MapPin size={14} className="text-emerald-400 shrink-0" />
                                                <span className="truncate">
                                                    {member.district ? `${member.district}, ` : ''}
                                                    {member.country || 'Sri Lanka'}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="mt-5 pt-4 border-t border-slate-800/80 grid grid-cols-2 gap-2">
                                        {member.email ? (
                                            <a
                                                href={`mailto:${member.email}`}
                                                onClick={(e) => e.stopPropagation()}
                                                className="py-2 rounded-xl bg-slate-950 hover:bg-emerald-600 text-slate-300 hover:text-white border border-slate-800 hover:border-emerald-500 transition-all text-xs font-semibold flex items-center justify-center gap-1.5"
                                            >
                                                <Mail size={14} /> Email
                                            </a>
                                        ) : (
                                            <span className="py-2 rounded-xl bg-slate-950/50 text-slate-600 border border-slate-800/50 text-xs font-medium flex items-center justify-center gap-1.5">
                                                <Mail size={14} /> N/A
                                            </span>
                                        )}

                                        {member.phone ? (
                                            <a
                                                href={`tel:${member.phone}`}
                                                onClick={(e) => e.stopPropagation()}
                                                className="py-2 rounded-xl bg-slate-950 hover:bg-emerald-600 text-slate-300 hover:text-white border border-slate-800 hover:border-emerald-500 transition-all text-xs font-semibold flex items-center justify-center gap-1.5"
                                            >
                                                <Phone size={14} /> Call
                                            </a>
                                        ) : (
                                            <span className="py-2 rounded-xl bg-slate-950/50 text-slate-600 border border-slate-800/50 text-xs font-medium flex items-center justify-center gap-1.5">
                                                <Phone size={14} /> N/A
                                            </span>
                                        )}
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    ) : (
                        <div className="bg-slate-900/50 border border-slate-800 rounded-3xl p-12 text-center space-y-3">
                            <Users size={44} className="mx-auto text-slate-600" />
                            <h2 className="text-base font-bold text-white">No Members Found</h2>
                            <p className="text-xs sm:text-sm text-slate-400">
                                Try adjusting your search query or resetting the batch/country filters.
                            </p>
                            {hasFilters && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSearchQuery('');
                                        setSelectedBatch('All');
                                        setSelectedCountry('All');
                                    }}
                                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                                >
                                    Reset Filters
                                </button>
                            )}
                        </div>
                    )}
                </section>
            </main>

            {/* Member Profile Modal */}
            {selectedMemberModal && (
                <div
                    role="dialog"
                    aria-modal="true"
                    className="fixed inset-0 bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 animate-fadeIn"
                    onClick={() => setSelectedMemberModal(null)}
                >
                    <div
                        className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 max-w-md w-full max-h-[90vh] overflow-y-auto space-y-5 shadow-2xl animate-scaleIn"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                            <h3 className="text-base font-bold text-white">Member Profile Details</h3>
                            <button
                                type="button"
                                onClick={() => setSelectedMemberModal(null)}
                                aria-label="Close member details"
                                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="flex items-center gap-4">
                            <div className="w-16 h-16 rounded-2xl bg-slate-950 border-2 border-emerald-500/40 overflow-hidden flex items-center justify-center shrink-0">
                                {selectedMemberModal.profile_image_url ? (
                                    <img
                                        src={selectedMemberModal.profile_image_url}
                                        alt={selectedMemberModal.full_name}
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <span className="text-2xl font-black text-emerald-400 uppercase">
                                        {selectedMemberModal.full_name?.charAt(0)}
                                    </span>
                                )}
                            </div>
                            <div className="min-w-0">
                                <h4 className="text-lg font-extrabold text-white truncate">
                                    {selectedMemberModal.full_name}
                                </h4>
                                <p className="text-xs text-emerald-400 font-bold mt-0.5">
                                    Batch {selectedMemberModal.batch_year || 'N/A'}
                                </p>
                                {selectedMemberModal.member_code && (
                                    <p className="text-[11px] text-emerald-300 font-mono font-bold mt-0.5">
                                        Alumni ID: {selectedMemberModal.member_code}
                                    </p>
                                )}
                                {selectedMemberModal.index_number && (
                                    <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                                        Student ID: {selectedMemberModal.index_number}
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="space-y-3 pt-2 text-xs divide-y divide-slate-800/80">
                            <div className="pt-2 flex justify-between gap-3">
                                <span className="text-slate-400 flex items-center gap-1.5 shrink-0">
                                    <Mail size={14} className="text-slate-500" /> Email:
                                </span>
                                <span className="text-white font-mono text-right break-all">
                                    {selectedMemberModal.email || 'N/A'}
                                </span>
                            </div>
                            <div className="pt-2 flex justify-between gap-3">
                                <span className="text-slate-400 flex items-center gap-1.5 shrink-0">
                                    <Phone size={14} className="text-slate-500" /> Phone:
                                </span>
                                <span className="text-white text-right">{selectedMemberModal.phone || 'N/A'}</span>
                            </div>
                            <div className="pt-2 flex justify-between gap-3">
                                <span className="text-slate-400 flex items-center gap-1.5 shrink-0">
                                    <Briefcase size={14} className="text-slate-500" /> Occupation:
                                </span>
                                <span className="text-white text-right break-words">
                                    {selectedMemberModal.occupation || 'N/A'}
                                </span>
                            </div>
                            {selectedMemberModal.company_name && (
                                <div className="pt-2 flex justify-between gap-3">
                                    <span className="text-slate-400 flex items-center gap-1.5 shrink-0">
                                        <Building2 size={14} className="text-slate-500" /> Company:
                                    </span>
                                    <span className="text-white text-right break-words">
                                        {selectedMemberModal.company_name}
                                    </span>
                                </div>
                            )}
                            <div className="pt-2 flex justify-between gap-3">
                                <span className="text-slate-400 flex items-center gap-1.5 shrink-0">
                                    <MapPin size={14} className="text-slate-500" /> Country:
                                </span>
                                <span className="text-white text-right">
                                    {selectedMemberModal.country || 'Sri Lanka'}
                                </span>
                            </div>
                            {selectedMemberModal.district && (
                                <div className="pt-2 flex justify-between gap-3">
                                    <span className="text-slate-400 flex items-center gap-1.5 shrink-0">
                                        <MapPin size={14} className="text-emerald-500" /> District:
                                    </span>
                                    <span className="text-white text-right">
                                        {selectedMemberModal.district}
                                    </span>
                                </div>
                            )}
                        </div>

                        <button
                            type="button"
                            onClick={() => setSelectedMemberModal(null)}
                            className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition-colors"
                        >
                            Close Profile
                        </button>
                    </div>
                </div>
            )}

            <Footer />
        </div>
    );
}
