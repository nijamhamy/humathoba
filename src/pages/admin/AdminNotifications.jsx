import React, { useEffect, useState, useCallback } from 'react';
import {
    Megaphone,
    Plus,
    Pencil,
    Trash2,
    Loader2,
    X,
    Send,
    RefreshCw,
    AlertCircle,
    Calendar,
    CheckCircle2,
} from 'lucide-react';
import { supabase } from '../../supabaseClient';
import AdminLayout from '../../components/layout/AdminLayout';
import { useToast } from '../../components/ui/ToastProvider';
import { formatDateSafe } from '../../utils/imageUtils';

export default function AdminNotifications() {
    const { toast, confirm } = useToast();

    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [fetchError, setFetchError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const [showModal, setShowModal] = useState(false);
    const [editingItem, setEditingItem] = useState(null);
    const [title, setTitle] = useState('');
    const [message, setMessage] = useState('');

    const fetchNotifications = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        setFetchError('');
        try {
            const { data, error } = await supabase
                .from('notifications')
                .select('*')
                .order('created_at', { ascending: false });
            if (error) throw error;
            setItems(data || []);
        } catch (err) {
            console.error('Error loading announcements:', err?.message);
            setFetchError(err?.message || 'Failed to load announcements.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchNotifications();
    }, [fetchNotifications]);

    const closeModal = () => {
        setShowModal(false);
        setEditingItem(null);
        setTitle('');
        setMessage('');
    };

    const openCreateModal = () => {
        setEditingItem(null);
        setTitle('');
        setMessage('');
        setShowModal(true);
    };

    const openEditModal = (item) => {
        setEditingItem(item);
        setTitle(item.title || '');
        setMessage(item.message || '');
        setShowModal(true);
    };

    const handleSave = async (e) => {
        e.preventDefault();
        if (!title.trim() || !message.trim()) {
            toast.error('Please enter both a title and a message.');
            return;
        }
        setSubmitting(true);
        try {
            if (editingItem) {
                const { data, error } = await supabase
                    .from('notifications')
                    .update({
                        title: title.trim(),
                        message: message.trim(),
                    })
                    .eq('id', editingItem.id)
                    .select('id');
                if (error) throw error;
                if (!data || data.length === 0) {
                    throw new Error('Permission denied by Supabase RLS policy (missing UPDATE policy on notifications).');
                }
                toast.success('Announcement updated!');
            } else {
                const { error } = await supabase.from('notifications').insert([
                    {
                        title: title.trim(),
                        message: message.trim(),
                        target_role: 'all',
                    },
                ]);
                if (error) throw error;
                toast.success('Announcement broadcasted to all members!');
            }
            closeModal();
            fetchNotifications(true);
        } catch (err) {
            toast.error(`Failed to save announcement: ${err?.message}`);
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (item) => {
        const ok = await confirm({
            title: 'Delete Announcement?',
            message: `Remove "${item.title}" from the member portal notifications?`,
            confirmText: 'Delete',
            variant: 'danger',
        });
        if (!ok) return;

        try {
            const { data, error } = await supabase
                .from('notifications')
                .delete()
                .eq('id', item.id)
                .select('id');
            if (error) throw error;
            if (!data || data.length === 0) {
                throw new Error('Permission denied by Supabase RLS policy (missing DELETE policy on notifications).');
            }
            setItems((prev) => prev.filter((n) => n.id !== item.id));
            toast.success('Announcement deleted.');
        } catch (err) {
            toast.error(`Failed to delete: ${err?.message}`);
        }
    };

    return (
        <AdminLayout title="Announcements">
            <div className="max-w-5xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
                    <div>
                        <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
                            <Megaphone size={22} className="text-amber-400 shrink-0" />
                            <span>Broadcast Announcements</span>
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-400 mt-1">
                            Send, edit, or delete official announcements displayed inside the Member Portal.
                        </p>
                    </div>

                    <div className="flex items-center gap-2.5">
                        <button
                            type="button"
                            onClick={() => fetchNotifications()}
                            aria-label="Refresh announcements"
                            className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white"
                        >
                            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                        </button>
                        <button
                            type="button"
                            onClick={openCreateModal}
                            className="flex-1 sm:flex-none px-4 py-2.5 bg-amber-600 hover:bg-amber-500 text-white rounded-xl font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-amber-950/40"
                        >
                            <Plus size={16} />
                            <span>New Broadcast</span>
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
                            onClick={() => fetchNotifications()}
                            className="px-3 py-1.5 rounded-lg bg-rose-500/20 text-rose-200 font-semibold text-xs"
                        >
                            Retry
                        </button>
                    </div>
                )}

                {loading ? (
                    <div className="py-20 flex justify-center text-emerald-400">
                        <Loader2 size={32} className="animate-spin" />
                    </div>
                ) : items.length === 0 ? (
                    <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-12 text-center space-y-3">
                        <Megaphone size={32} className="mx-auto text-slate-600" />
                        <h2 className="text-lg font-bold text-white">No Announcements Yet</h2>
                        <p className="text-xs sm:text-sm text-slate-400">
                            Broadcast your first announcement to notify all alumni members.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {items.map((item) => (
                            <div
                                key={item.id}
                                className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 shadow-lg"
                            >
                                <div className="space-y-2 min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                                        <span className="px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/30 text-amber-300 font-bold uppercase text-[10px]">
                                            All Members
                                        </span>
                                        <span className="inline-flex items-center gap-1">
                                            <Calendar size={12} className="text-slate-500" />
                                            {formatDateSafe(item.created_at)}
                                        </span>
                                    </div>
                                    <h3 className="text-base font-bold text-white break-words">{item.title}</h3>
                                    <p className="text-xs sm:text-sm text-slate-300 whitespace-pre-line break-words leading-relaxed">
                                        {item.message}
                                    </p>
                                </div>

                                <div className="flex items-center gap-2 shrink-0 self-end sm:self-start">
                                    <button
                                        type="button"
                                        onClick={() => openEditModal(item)}
                                        className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5"
                                    >
                                        <Pencil size={13} /> Edit
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleDelete(item)}
                                        aria-label="Delete announcement"
                                        className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400"
                                    >
                                        <Trash2 size={14} />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Create / Edit Modal */}
            {showModal && (
                <div
                    role="dialog"
                    aria-modal="true"
                    className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-fadeIn"
                    onClick={() => !submitting && closeModal()}
                >
                    <div
                        className="w-full max-w-lg max-h-[90vh] bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-scaleIn"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
                            <h2 className="text-lg font-extrabold text-white">
                                {editingItem ? 'Edit Announcement' : 'Broadcast New Announcement'}
                            </h2>
                            <button
                                type="button"
                                onClick={closeModal}
                                aria-label="Close"
                                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <form onSubmit={handleSave} className="p-5 sm:p-6 space-y-4 overflow-y-auto">
                            <div>
                                <label htmlFor="notif-title" className="block text-xs font-bold text-slate-300 mb-1.5">
                                    Announcement Title *
                                </label>
                                <input
                                    id="notif-title"
                                    type="text"
                                    required
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    placeholder="e.g., Important AGM Notice"
                                    className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-amber-500"
                                />
                            </div>

                            <div>
                                <label htmlFor="notif-message" className="block text-xs font-bold text-slate-300 mb-1.5">
                                    Message Content *
                                </label>
                                <textarea
                                    id="notif-message"
                                    rows={5}
                                    required
                                    value={message}
                                    onChange={(e) => setMessage(e.target.value)}
                                    placeholder="Write the announcement details for all members..."
                                    className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-amber-500"
                                />
                            </div>

                            <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-800">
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
                                    className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-60 text-xs font-bold text-white flex items-center gap-2"
                                >
                                    {submitting ? (
                                        <Loader2 size={14} className="animate-spin" />
                                    ) : editingItem ? (
                                        <CheckCircle2 size={14} />
                                    ) : (
                                        <Send size={14} />
                                    )}
                                    <span>{editingItem ? 'Save Changes' : 'Broadcast Now'}</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
