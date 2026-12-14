import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
    Plus,
    Trash2,
    Vote,
    Loader2,
    X,
    Radio,
    Users,
    Pencil,
    Search,
    RefreshCw,
    AlertCircle,
    CheckCircle2,
    Power,
} from 'lucide-react';
import { supabase } from '../../supabaseClient';
import AdminLayout from '../../components/layout/AdminLayout';
import { useToast } from '../../components/ui/ToastProvider';

export default function AdminPolls() {
    const { toast, confirm } = useToast();

    const [polls, setPolls] = useState([]);
    const [loading, setLoading] = useState(true);
    const [fetchError, setFetchError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [togglingId, setTogglingId] = useState(null);

    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'closed'

    // Create / Edit Modal
    const [showModal, setShowModal] = useState(false);
    const [editingPoll, setEditingPoll] = useState(null);
    const [pollTitle, setPollTitle] = useState('');
    const [pollDesc, setPollDescription] = useState('');
    const [options, setOptions] = useState([
        { id: 1, text: '' },
        { id: 2, text: '' },
    ]);

    // Live vote tallies: { [pollId]: { counts: { [optionId]: number }, total: number } }
    const [voteTallies, setVoteTallies] = useState({});
    const [liveConnected, setLiveConnected] = useState(false);
    const channelRef = useRef(null);

    const fetchPolls = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        setFetchError('');
        try {
            const { data, error } = await supabase
                .from('polls')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;
            setPolls(data || []);
        } catch (err) {
            console.error('Error fetching polls:', err?.message);
            setFetchError(err?.message || 'Failed to load polls.');
        } finally {
            setLoading(false);
        }
    }, []);

    const fetchVoteTallies = useCallback(async () => {
        try {
            // Paginate beyond Supabase's 1000-row default cap so tallies stay accurate
            let allVotes = [];
            let from = 0;
            const pageSize = 1000;
            while (true) {
                const { data, error } = await supabase
                    .from('poll_votes')
                    .select('poll_id, option_id')
                    .range(from, from + pageSize - 1);
                if (error) throw error;
                const batch = data || [];
                allVotes = allVotes.concat(batch);
                if (batch.length < pageSize) break;
                from += pageSize;
            }

            const tallies = {};
            allVotes.forEach((vote) => {
                if (!tallies[vote.poll_id]) {
                    tallies[vote.poll_id] = { counts: {}, total: 0 };
                }
                tallies[vote.poll_id].counts[vote.option_id] =
                    (tallies[vote.poll_id].counts[vote.option_id] || 0) + 1;
                tallies[vote.poll_id].total += 1;
            });

            setVoteTallies(tallies);
        } catch (err) {
            console.error('Error fetching vote tallies:', err?.message);
        }
    }, []);

    useEffect(() => {
        fetchPolls();
        fetchVoteTallies();

        const channel = supabase
            .channel('admin-poll-votes-live')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'poll_votes' }, () => {
                fetchVoteTallies();
            })
            .on('postgres_changes', { event: '*', schema: 'public', table: 'polls' }, () => {
                fetchPolls(true);
            })
            .subscribe((status) => {
                setLiveConnected(status === 'SUBSCRIBED');
            });

        channelRef.current = channel;
        return () => {
            if (channelRef.current) supabase.removeChannel(channelRef.current);
        };
    }, [fetchPolls, fetchVoteTallies]);

    useEffect(() => {
        if (!showModal) return;
        const onKeyDown = (e) => {
            if (e.key === 'Escape' && !submitting) closeModal();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [showModal, submitting]);

    const closeModal = () => {
        setShowModal(false);
        setEditingPoll(null);
        setPollTitle('');
        setPollDescription('');
        setOptions([
            { id: 1, text: '' },
            { id: 2, text: '' },
        ]);
    };

    const openCreateModal = () => {
        setEditingPoll(null);
        setPollTitle('');
        setPollDescription('');
        setOptions([
            { id: 1, text: '' },
            { id: 2, text: '' },
        ]);
        setShowModal(true);
    };

    const openEditModal = (poll) => {
        setEditingPoll(poll);
        setPollTitle(poll.title || '');
        setPollDescription(poll.description || '');
        const existingOpts =
            Array.isArray(poll.options) && poll.options.length >= 2
                ? poll.options.map((o, idx) => ({
                      id: o.id ?? idx + 1,
                      text: o.text || '',
                  }))
                : [
                      { id: 1, text: '' },
                      { id: 2, text: '' },
                  ];
        setOptions(existingOpts);
        setShowModal(true);
    };

    const handleAddOptionInput = () => {
        const nextId = options.reduce((max, o) => Math.max(max, Number(o.id) || 0), 0) + 1;
        setOptions((prev) => [...prev, { id: nextId, text: '' }]);
    };

    const handleRemoveOptionInput = (index) => {
        if (options.length <= 2) {
            toast.warning('A poll must have at least 2 options.');
            return;
        }
        setOptions((prev) => prev.filter((_, i) => i !== index));
    };

    const handleOptionChange = (text, index) => {
        setOptions((prev) => prev.map((opt, i) => (i === index ? { ...opt, text } : opt)));
    };

    const handleSavePoll = async (e) => {
        e.preventDefault();
        const trimmedTitle = pollTitle.trim();
        if (!trimmedTitle) {
            toast.error('Please enter a poll question/title.');
            return;
        }

        const cleanedOptions = options
            .map((o) => ({ id: o.id, text: o.text.trim() }))
            .filter((o) => o.text.length > 0);

        if (cleanedOptions.length < 2) {
            toast.error('Please provide at least 2 non-empty voting options.');
            return;
        }

        const uniqueTexts = new Set(cleanedOptions.map((o) => o.text.toLowerCase()));
        if (uniqueTexts.size !== cleanedOptions.length) {
            toast.error('Poll options must be unique.');
            return;
        }

        setSubmitting(true);
        try {
            if (editingPoll) {
                const { error } = await supabase
                    .from('polls')
                    .update({
                        title: trimmedTitle,
                        description: pollDesc.trim() || null,
                        options: cleanedOptions,
                    })
                    .eq('id', editingPoll.id);

                if (error) throw error;
                toast.success('Poll updated successfully!');
            } else {
                const { error } = await supabase.from('polls').insert([
                    {
                        title: trimmedTitle,
                        description: pollDesc.trim() || null,
                        options: cleanedOptions,
                        is_active: true,
                    },
                ]);

                if (error) throw error;
                toast.success('Voting poll published live!');
            }

            closeModal();
            fetchPolls(true);
        } catch (err) {
            toast.error(`Failed to save poll: ${err?.message}`);
        } finally {
            setSubmitting(false);
        }
    };

    const handleTogglePollStatus = async (poll) => {
        setTogglingId(poll.id);
        try {
            const nextStatus = !poll.is_active;
            const { error } = await supabase
                .from('polls')
                .update({ is_active: nextStatus })
                .eq('id', poll.id);

            if (error) throw error;
            setPolls((prev) =>
                prev.map((p) => (p.id === poll.id ? { ...p, is_active: nextStatus } : p))
            );
            toast.success(nextStatus ? 'Poll re-opened for voting.' : 'Poll closed.');
        } catch (err) {
            toast.error(`Failed to update poll status: ${err?.message}`);
        } finally {
            setTogglingId(null);
        }
    };

    const handleDeletePoll = async (poll) => {
        const ok = await confirm({
            title: 'Delete Poll Permanently?',
            message: `Delete "${poll.title}" and all associated votes?`,
            confirmText: 'Delete Poll',
            variant: 'danger',
        });
        if (!ok) return;

        try {
            // Remove votes first in case FK lacks ON DELETE CASCADE
            await supabase.from('poll_votes').delete().eq('poll_id', poll.id);
            const { error } = await supabase.from('polls').delete().eq('id', poll.id);
            if (error) throw error;
            setPolls((prev) => prev.filter((p) => p.id !== poll.id));
            toast.success('Poll deleted.');
        } catch (err) {
            toast.error(`Failed to delete poll: ${err?.message}`);
        }
    };

    const filteredPolls = useMemo(() => {
        const q = searchTerm.trim().toLowerCase();
        return polls.filter((poll) => {
            if (statusFilter === 'active' && !poll.is_active) return false;
            if (statusFilter === 'closed' && poll.is_active) return false;
            if (!q) return true;
            return (
                poll.title?.toLowerCase().includes(q) ||
                poll.description?.toLowerCase().includes(q)
            );
        });
    }, [polls, statusFilter, searchTerm]);

    return (
        <AdminLayout title="Community Polls">
            <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
                    <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                            <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
                                <Vote size={22} className="text-emerald-400 shrink-0" />
                                <span>Community Polls</span>
                            </h1>
                            <span
                                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                                    liveConnected
                                        ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                                        : 'bg-slate-800 text-slate-400 border-slate-700'
                                }`}
                            >
                                <Radio size={10} className={liveConnected ? 'animate-pulse' : ''} />
                                {liveConnected ? 'LIVE SYNC' : 'CONNECTING'}
                            </span>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-400 mt-1">
                            Create, edit, open/close member polls and monitor real-time voting results.
                        </p>
                    </div>

                    <div className="flex items-center gap-2.5">
                        <button
                            type="button"
                            onClick={() => {
                                fetchPolls();
                                fetchVoteTallies();
                            }}
                            aria-label="Refresh polls"
                            className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white"
                        >
                            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                        </button>
                        <button
                            type="button"
                            onClick={openCreateModal}
                            className="flex-1 sm:flex-none px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/40"
                        >
                            <Plus size={16} />
                            <span>Create Poll</span>
                        </button>
                    </div>
                </div>

                {fetchError && (
                    <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-xs sm:text-sm">
                        <div className="flex items-center gap-2.5">
                            <AlertCircle size={18} className="text-rose-400 shrink-0" />
                            <span>{fetchError}</span>
                        </div>
                        <button
                            type="button"
                            onClick={() => fetchPolls()}
                            className="px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 font-semibold text-xs"
                        >
                            Retry
                        </button>
                    </div>
                )}

                {/* Filter & Search Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5">
                        {[
                            { key: 'all', label: `All (${polls.length})` },
                            { key: 'active', label: `Active (${polls.filter((p) => p.is_active).length})` },
                            { key: 'closed', label: `Closed (${polls.filter((p) => !p.is_active).length})` },
                        ].map((tab) => (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => setStatusFilter(tab.key)}
                                className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
                                    statusFilter === tab.key
                                        ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40'
                                        : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    <div className="relative w-full sm:w-72">
                        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Search polls..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                        />
                    </div>
                </div>

                {/* Polls Grid */}
                {loading ? (
                    <div className="flex items-center justify-center py-20 text-emerald-400">
                        <Loader2 size={32} className="animate-spin" />
                    </div>
                ) : filteredPolls.length === 0 ? (
                    <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-12 text-center space-y-3">
                        <Vote size={32} className="mx-auto text-slate-600" />
                        <h2 className="text-lg font-bold text-white">No Polls Found</h2>
                        <p className="text-xs sm:text-sm text-slate-400">
                            {searchTerm ? 'Try adjusting your search query.' : 'Create your first community poll to engage members.'}
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                        {filteredPolls.map((poll) => {
                            const tally = voteTallies[poll.id] || { counts: {}, total: 0 };
                            const pollOpts = Array.isArray(poll.options) ? poll.options : [];
                            const isToggling = togglingId === poll.id;

                            return (
                                <div
                                    key={poll.id}
                                    className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4 shadow-lg"
                                >
                                    <div className="space-y-4">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0 flex-1">
                                                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                                                    <span
                                                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${
                                                            poll.is_active
                                                                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                                                                : 'bg-slate-800 text-slate-400 border-slate-700'
                                                        }`}
                                                    >
                                                        {poll.is_active ? 'Active Voting' : 'Closed'}
                                                    </span>
                                                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400">
                                                        <Users size={12} className="text-emerald-400" />
                                                        {tally.total} vote{tally.total === 1 ? '' : 's'}
                                                    </span>
                                                </div>
                                                <h3 className="text-base sm:text-lg font-bold text-white leading-snug break-words">
                                                    {poll.title}
                                                </h3>
                                                {poll.description && (
                                                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                                                        {poll.description}
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        {/* Live Progress Bars */}
                                        <div className="space-y-2.5">
                                            {pollOpts.map((opt) => {
                                                const count = tally.counts[opt.id] || 0;
                                                const pct = tally.total > 0 ? Math.round((count / tally.total) * 100) : 0;
                                                return (
                                                    <div key={opt.id} className="space-y-1">
                                                        <div className="flex items-center justify-between gap-2 text-xs">
                                                            <span className="font-medium text-slate-200 truncate">
                                                                {opt.text}
                                                            </span>
                                                            <span className="text-slate-400 font-bold shrink-0">
                                                                {count} ({pct}%)
                                                            </span>
                                                        </div>
                                                        <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                                                            <div
                                                                className="h-full bg-gradient-to-r from-emerald-600 to-teal-400 transition-all duration-500"
                                                                style={{ width: `${pct}%` }}
                                                            />
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* Footer Actions */}
                                    <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                                        <button
                                            type="button"
                                            disabled={isToggling}
                                            onClick={() => handleTogglePollStatus(poll)}
                                            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors flex items-center gap-1.5 ${
                                                poll.is_active
                                                    ? 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/30 text-amber-300'
                                                    : 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/30 text-emerald-300'
                                            }`}
                                        >
                                            {isToggling ? (
                                                <Loader2 size={13} className="animate-spin" />
                                            ) : (
                                                <Power size={13} />
                                            )}
                                            <span>{poll.is_active ? 'Close Voting' : 'Re-open Poll'}</span>
                                        </button>

                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() => openEditModal(poll)}
                                                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5"
                                            >
                                                <Pencil size={13} /> Edit
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDeletePoll(poll)}
                                                aria-label="Delete poll"
                                                className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Create / Edit Poll Modal */}
            {showModal && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label={editingPoll ? 'Edit poll' : 'Create poll'}
                    className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-fadeIn"
                    onClick={() => !submitting && closeModal()}
                >
                    <div
                        className="w-full max-w-lg max-h-[90vh] bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-scaleIn"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between shrink-0">
                            <h2 className="text-lg font-extrabold text-white">
                                {editingPoll ? 'Update Voting Poll' : 'Create New Poll'}
                            </h2>
                            <button
                                type="button"
                                onClick={closeModal}
                                aria-label="Close modal"
                                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <form onSubmit={handleSavePoll} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
                            <div>
                                <label htmlFor="poll-title" className="block text-xs font-bold text-slate-300 mb-1.5">
                                    Poll Question / Title *
                                </label>
                                <input
                                    id="poll-title"
                                    type="text"
                                    required
                                    value={pollTitle}
                                    onChange={(e) => setPollTitle(e.target.value)}
                                    placeholder="e.g., Preferred venue for Annual Reunion 2026?"
                                    className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                                />
                            </div>

                            <div>
                                <label htmlFor="poll-desc" className="block text-xs font-bold text-slate-300 mb-1.5">
                                    Description (Optional)
                                </label>
                                <textarea
                                    id="poll-desc"
                                    rows={2}
                                    value={pollDesc}
                                    onChange={(e) => setPollDescription(e.target.value)}
                                    placeholder="Add brief context for voters..."
                                    className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                                />
                            </div>

                            <div className="space-y-2.5">
                                <div className="flex items-center justify-between">
                                    <label className="text-xs font-bold text-slate-300">
                                        Voting Options ({options.length})
                                    </label>
                                    <button
                                        type="button"
                                        onClick={handleAddOptionInput}
                                        className="text-xs font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
                                    >
                                        <Plus size={13} /> Add Option
                                    </button>
                                </div>

                                {options.map((opt, idx) => (
                                    <div key={opt.id} className="flex items-center gap-2">
                                        <input
                                            type="text"
                                            required
                                            value={opt.text}
                                            onChange={(e) => handleOptionChange(e.target.value, idx)}
                                            placeholder={`Option ${idx + 1}`}
                                            className="flex-1 px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                                        />
                                        {options.length > 2 && (
                                            <button
                                                type="button"
                                                onClick={() => handleRemoveOptionInput(idx)}
                                                aria-label={`Remove option ${idx + 1}`}
                                                className="p-2.5 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400"
                                            >
                                                <X size={15} />
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>

                            <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-800">
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-xs font-bold text-white flex items-center gap-2"
                                >
                                    {submitting ? (
                                        <Loader2 size={14} className="animate-spin" />
                                    ) : (
                                        <CheckCircle2 size={14} />
                                    )}
                                    <span>{editingPoll ? 'Save Changes' : 'Publish Poll'}</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
