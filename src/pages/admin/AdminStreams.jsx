import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
    Video,
    Plus,
    Trash2,
    Radio,
    Loader2,
    X,
    Pencil,
    Power,
    RefreshCw,
    AlertCircle,
    CheckCircle2,
} from 'lucide-react';
import { supabase } from '../../supabaseClient';
import AdminLayout from '../../components/layout/AdminLayout';
import { useToast } from '../../components/ui/ToastProvider';
import { parseEmbedUrl } from '../../utils/imageUtils';

export default function AdminStreams() {
    const { toast, confirm } = useToast();

    const [streams, setStreams] = useState([]);
    const [loading, setLoading] = useState(true);
    const [fetchError, setFetchError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [togglingId, setTogglingId] = useState(null);

    const [showModal, setShowModal] = useState(false);
    const [editingStream, setEditingStream] = useState(null);
    const [title, setTitle] = useState('');
    const [streamUrl, setStreamUrl] = useState('');
    const [isLive, setIsLive] = useState(true);

    const fetchStreams = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        setFetchError('');
        try {
            const { data, error } = await supabase
                .from('live_streams')
                .select('*')
                .order('created_at', { ascending: false });
            if (error) throw error;
            setStreams(data || []);
        } catch (err) {
            console.error('Error fetching streams:', err?.message);
            setFetchError(err?.message || 'Failed to load live streams.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchStreams();
    }, [fetchStreams]);

    useEffect(() => {
        if (!showModal) return;
        const onKeyDown = (e) => {
            if (e.key === 'Escape' && !submitting) closeModal();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [showModal, submitting]);

    const previewEmbedUrl = useMemo(() => parseEmbedUrl(streamUrl), [streamUrl]);

    const closeModal = () => {
        setShowModal(false);
        setEditingStream(null);
        setTitle('');
        setStreamUrl('');
        setIsLive(true);
    };

    const openCreateModal = () => {
        setEditingStream(null);
        setTitle('');
        setStreamUrl('');
        setIsLive(true);
        setShowModal(true);
    };

    const openEditModal = (stream) => {
        setEditingStream(stream);
        setTitle(stream.title || '');
        setStreamUrl(stream.stream_url || '');
        setIsLive(Boolean(stream.is_live));
        setShowModal(true);
    };

    const handleSaveStream = async (e) => {
        e.preventDefault();
        const trimmedTitle = title.trim();
        if (!trimmedTitle) {
            toast.error('Please enter a stream title.');
            return;
        }
        const embedUrl = parseEmbedUrl(streamUrl);
        if (!embedUrl) {
            toast.error('Please enter a valid YouTube, Vimeo, or HTTPS embed URL.');
            return;
        }

        setSubmitting(true);
        try {
            const payload = {
                title: trimmedTitle,
                stream_url: embedUrl,
                is_live: isLive,
            };

            if (editingStream) {
                const { error } = await supabase
                    .from('live_streams')
                    .update(payload)
                    .eq('id', editingStream.id);
                if (error) throw error;
                toast.success('Stream updated successfully!');
            } else {
                const { error } = await supabase.from('live_streams').insert([payload]);
                if (error) throw error;
                toast.success('Live stream published!');
            }

            closeModal();
            fetchStreams(true);
        } catch (err) {
            toast.error(`Failed to save stream: ${err?.message}`);
        } finally {
            setSubmitting(false);
        }
    };

    const handleToggleLive = async (stream) => {
        setTogglingId(stream.id);
        try {
            const nextLive = !stream.is_live;
            const { error } = await supabase
                .from('live_streams')
                .update({ is_live: nextLive })
                .eq('id', stream.id);
            if (error) throw error;
            setStreams((prev) =>
                prev.map((s) => (s.id === stream.id ? { ...s, is_live: nextLive } : s))
            );
            toast.success(nextLive ? 'Stream is now LIVE.' : 'Stream set to offline.');
        } catch (err) {
            toast.error(`Failed to update status: ${err?.message}`);
        } finally {
            setTogglingId(null);
        }
    };

    const handleDeleteStream = async (stream) => {
        const ok = await confirm({
            title: 'Delete Live Stream?',
            message: `Remove "${stream.title}" permanently?`,
            confirmText: 'Delete Stream',
            variant: 'danger',
        });
        if (!ok) return;

        try {
            const { error } = await supabase.from('live_streams').delete().eq('id', stream.id);
            if (error) throw error;
            setStreams((prev) => prev.filter((s) => s.id !== stream.id));
            toast.success('Stream deleted.');
        } catch (err) {
            toast.error(`Failed to delete stream: ${err?.message}`);
        }
    };

    return (
        <AdminLayout title="Live Streams">
            <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
                    <div>
                        <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
                            <Video size={22} className="text-emerald-400 shrink-0" />
                            <span>Live Streams &amp; Broadcasts</span>
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-400 mt-1">
                            Embed YouTube or Vimeo live broadcasts, toggle live status, or edit stream details.
                        </p>
                    </div>

                    <div className="flex items-center gap-2.5">
                        <button
                            type="button"
                            onClick={() => fetchStreams()}
                            aria-label="Refresh streams"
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
                            <span>Add Stream</span>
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
                            onClick={() => fetchStreams()}
                            className="px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 font-semibold text-xs"
                        >
                            Retry
                        </button>
                    </div>
                )}

                {loading ? (
                    <div className="flex items-center justify-center py-20 text-emerald-400">
                        <Loader2 size={32} className="animate-spin" />
                    </div>
                ) : streams.length === 0 ? (
                    <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-12 text-center space-y-3">
                        <Video size={32} className="mx-auto text-slate-600" />
                        <h2 className="text-lg font-bold text-white">No Streams Configured</h2>
                        <p className="text-xs sm:text-sm text-slate-400">
                            Add a YouTube or Vimeo broadcast URL to stream directly inside the Member Portal.
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {streams.map((stream) => {
                            const safeUrl = parseEmbedUrl(stream.stream_url) || stream.stream_url;
                            return (
                                <div
                                    key={stream.id}
                                    className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden flex flex-col shadow-lg"
                                >
                                    <div className="aspect-video bg-black relative">
                                        <iframe
                                            src={safeUrl}
                                            title={stream.title}
                                            className="w-full h-full border-0"
                                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                            allowFullScreen
                                        />
                                    </div>

                                    <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-2 mb-1">
                                                <span
                                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${
                                                        stream.is_live
                                                            ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                                                            : 'bg-slate-800 text-slate-400 border-slate-700'
                                                    }`}
                                                >
                                                    <Radio size={10} className={stream.is_live ? 'animate-pulse' : ''} />
                                                    {stream.is_live ? 'LIVE' : 'OFFLINE'}
                                                </span>
                                            </div>
                                            <h3 className="text-sm sm:text-base font-bold text-white truncate">
                                                {stream.title}
                                            </h3>
                                        </div>

                                        <div className="flex items-center gap-2 shrink-0">
                                            <button
                                                type="button"
                                                disabled={togglingId === stream.id}
                                                onClick={() => handleToggleLive(stream)}
                                                className={`px-3 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 ${
                                                    stream.is_live
                                                        ? 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/30 text-amber-300'
                                                        : 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/30 text-emerald-300'
                                                }`}
                                            >
                                                {togglingId === stream.id ? (
                                                    <Loader2 size={13} className="animate-spin" />
                                                ) : (
                                                    <Power size={13} />
                                                )}
                                                <span>{stream.is_live ? 'Set Offline' : 'Go Live'}</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => openEditModal(stream)}
                                                aria-label="Edit stream"
                                                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200"
                                            >
                                                <Pencil size={14} />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDeleteStream(stream)}
                                                aria-label="Delete stream"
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

            {/* Add / Edit Stream Modal */}
            {showModal && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label={editingStream ? 'Edit stream' : 'Add live stream'}
                    className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-fadeIn"
                    onClick={() => !submitting && closeModal()}
                >
                    <div
                        className="w-full max-w-lg max-h-[90vh] bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-scaleIn"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between shrink-0">
                            <h2 className="text-lg font-extrabold text-white">
                                {editingStream ? 'Update Live Stream' : 'Add Live Broadcast'}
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

                        <form onSubmit={handleSaveStream} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
                            <div>
                                <label htmlFor="stream-title" className="block text-xs font-bold text-slate-300 mb-1.5">
                                    Broadcast Title *
                                </label>
                                <input
                                    id="stream-title"
                                    type="text"
                                    required
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    placeholder="e.g., Annual General Meeting Live"
                                    className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                                />
                            </div>

                            <div>
                                <label htmlFor="stream-url" className="block text-xs font-bold text-slate-300 mb-1.5">
                                    YouTube / Vimeo URL or Embed Code *
                                </label>
                                <input
                                    id="stream-url"
                                    type="text"
                                    required
                                    value={streamUrl}
                                    onChange={(e) => setStreamUrl(e.target.value)}
                                    placeholder="https://youtube.com/watch?v=... or https://vimeo.com/..."
                                    className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                                />
                                <p className="text-[11px] text-slate-400 mt-1">
                                    Supports YouTube watch/live/shorts/youtu.be, Vimeo links, or full iframe embed snippets.
                                </p>
                            </div>

                            <label className="flex items-center gap-2.5 cursor-pointer select-none">
                                <input
                                    type="checkbox"
                                    checked={isLive}
                                    onChange={(e) => setIsLive(e.target.checked)}
                                    className="w-4 h-4 rounded border-slate-700 bg-slate-950 text-emerald-500 focus:ring-emerald-500"
                                />
                                <span className="text-xs font-bold text-slate-200">
                                    Show as LIVE in Member Portal immediately
                                </span>
                            </label>

                            {previewEmbedUrl && (
                                <div className="space-y-1.5">
                                    <p className="text-[11px] font-bold text-emerald-400">Live Preview</p>
                                    <div className="aspect-video rounded-xl overflow-hidden bg-black border border-slate-800">
                                        <iframe
                                            src={previewEmbedUrl}
                                            title="Stream preview"
                                            className="w-full h-full border-0"
                                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                            allowFullScreen
                                        />
                                    </div>
                                </div>
                            )}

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
                                    <span>{editingStream ? 'Save Changes' : 'Publish Stream'}</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
