import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
    Calendar,
    MapPin,
    Clock,
    Plus,
    X,
    Pencil,
    Trash2,
    Loader2,
    Users,
    CheckCircle2,
    XCircle,
    Search,
    RefreshCw,
    AlertCircle,
} from 'lucide-react';
import { supabase } from '../../supabaseClient';
import AdminLayout from '../../components/layout/AdminLayout';
import { useToast } from '../../components/ui/ToastProvider';
import { generateUniqueSlug, getLocalDateISO } from '../../utils/imageUtils';

const CATEGORY_OPTIONS = ['Convention', 'Reunion', 'Meeting', 'Workshop', 'Ceremony', 'Sports', 'Other'];

const emptyEvent = {
    title: '',
    description: '',
    category: 'Convention',
    event_date: '',
    event_time: '',
    location: '',
};

const formatTime12h = (timeStr) => {
    if (!timeStr) return '';
    const [hStr, mStr] = String(timeStr).split(':');
    const h = parseInt(hStr, 10);
    if (Number.isNaN(h)) return timeStr;
    const ampm = h >= 12 ? 'PM' : 'AM';
    const hour12 = h % 12 || 12;
    return `${hour12}:${mStr || '00'} ${ampm}`;
};

export default function AdminEvents() {
    const { toast, confirm } = useToast();

    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [fetchError, setFetchError] = useState('');
    const [saving, setSaving] = useState(false);

    const [searchTerm, setSearchTerm] = useState('');
    const [timeFilter, setTimeFilter] = useState('all'); // 'all' | 'upcoming' | 'past'

    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [formData, setFormData] = useState(emptyEvent);

    const [rsvpCounts, setRsvpCounts] = useState({});
    const [attendanceModal, setAttendanceModal] = useState(null);

    const fetchEvents = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        setFetchError('');
        try {
            const { data, error } = await supabase
                .from('events')
                .select('*')
                .order('event_date', { ascending: true });

            if (error) throw error;
            setEvents(data || []);

            const { data: rsvpData, error: rsvpErr } = await supabase
                .from('event_rsvps')
                .select('event_id, status');

            if (!rsvpErr) {
                const counts = {};
                (rsvpData || []).forEach((r) => {
                    if (!counts[r.event_id]) counts[r.event_id] = { attending: 0, not_attending: 0 };
                    if (r.status === 'attending') counts[r.event_id].attending += 1;
                    else counts[r.event_id].not_attending += 1;
                });
                setRsvpCounts(counts);
            }
        } catch (err) {
            console.error('Error loading events:', err);
            setFetchError(err?.message || 'Failed to load events.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchEvents();
    }, [fetchEvents]);

    useEffect(() => {
        if (!showModal && !attendanceModal) return;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') {
                if (showModal && !saving) closeModal();
                else if (attendanceModal) setAttendanceModal(null);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [showModal, saving, attendanceModal]);

    const openAttendanceModal = async (ev) => {
        setAttendanceModal({ event: ev, attending: [], notAttending: [], loading: true });
        try {
            const { data, error } = await supabase
                .from('event_rsvps')
                .select('status, users(full_name, email, batch_year, occupation)')
                .eq('event_id', ev.id)
                .order('responded_at', { ascending: false });

            if (error) throw error;

            const attending = (data || []).filter((r) => r.status === 'attending');
            const notAttending = (data || []).filter((r) => r.status === 'not_attending');
            setAttendanceModal({ event: ev, attending, notAttending, loading: false });
        } catch (err) {
            toast.error(`Failed to load attendance list: ${err?.message}`);
            setAttendanceModal(null);
        }
    };

    const openAddModal = () => {
        setEditingId(null);
        setFormData(emptyEvent);
        setShowModal(true);
    };

    const openEditModal = (ev) => {
        setEditingId(ev.id);
        setFormData({
            title: ev.title || '',
            description: ev.description || '',
            category: ev.category || 'Convention',
            event_date: ev.event_date || '',
            event_time: ev.event_time || '',
            location: ev.location || '',
        });
        setShowModal(true);
    };

    const closeModal = () => {
        setShowModal(false);
        setEditingId(null);
        setFormData(emptyEvent);
    };

    const handleSaveEvent = async (e) => {
        e.preventDefault();
        if (!formData.title.trim()) {
            toast.error('Please enter an event title.');
            return;
        }
        setSaving(true);
        try {
            const basePayload = {
                title: formData.title.trim(),
                description: formData.description.trim(),
                category: formData.category || 'Convention',
                event_date: formData.event_date,
                event_time: formData.event_time,
                location: formData.location.trim(),
            };

            if (editingId) {
                // Preserve existing slug when updating so shared links never break
                const { error } = await supabase
                    .from('events')
                    .update(basePayload)
                    .eq('id', editingId);
                if (error) throw error;
                toast.success('Event updated successfully!');
            } else {
                const { error } = await supabase.from('events').insert([
                    {
                        ...basePayload,
                        slug: generateUniqueSlug(basePayload.title, 'event'),
                    },
                ]);
                if (error) throw error;
                toast.success('Event created and published to member schedule!');
            }

            closeModal();
            fetchEvents(true);
        } catch (err) {
            toast.error(`Failed to save event: ${err?.message}`);
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteEvent = async (ev) => {
        const ok = await confirm({
            title: 'Delete Event?',
            message: `Delete "${ev.title}" and remove it from the member schedule?`,
            confirmText: 'Delete Event',
            variant: 'danger',
        });
        if (!ok) return;

        try {
            await supabase.from('event_rsvps').delete().eq('event_id', ev.id);
            const { error } = await supabase.from('events').delete().eq('id', ev.id);
            if (error) throw error;
            setEvents((prev) => prev.filter((e) => e.id !== ev.id));
            setRsvpCounts((prev) => {
                const next = { ...prev };
                delete next[ev.id];
                return next;
            });
            toast.success('Event deleted.');
        } catch (err) {
            toast.error(`Failed to delete event: ${err?.message}`);
        }
    };

    const today = getLocalDateISO();

    const filteredEvents = useMemo(() => {
        const q = searchTerm.trim().toLowerCase();
        return events.filter((ev) => {
            const isPast = ev.event_date && ev.event_date < today;
            if (timeFilter === 'upcoming' && isPast) return false;
            if (timeFilter === 'past' && !isPast) return false;
            if (!q) return true;
            return (
                ev.title?.toLowerCase().includes(q) ||
                ev.location?.toLowerCase().includes(q) ||
                ev.category?.toLowerCase().includes(q)
            );
        });
    }, [events, timeFilter, searchTerm, today]);

    return (
        <AdminLayout title="Events & RSVPs">
            <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
                    <div>
                        <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
                            <Calendar size={22} className="text-emerald-400 shrink-0" />
                            <span>Events &amp; Attendance Manager</span>
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-400 mt-1">
                            Schedule reunions, conventions, and meetings and track member RSVPs.
                        </p>
                    </div>

                    <div className="flex items-center gap-2.5">
                        <button
                            type="button"
                            onClick={() => fetchEvents()}
                            aria-label="Refresh events"
                            className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white"
                        >
                            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                        </button>
                        <button
                            type="button"
                            onClick={openAddModal}
                            className="flex-1 sm:flex-none px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/40"
                        >
                            <Plus size={16} />
                            <span>Create Event</span>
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
                            onClick={() => fetchEvents()}
                            className="px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 font-semibold text-xs"
                        >
                            Retry
                        </button>
                    </div>
                )}

                {/* Filter & Search */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5">
                        {[
                            { key: 'all', label: `All (${events.length})` },
                            { key: 'upcoming', label: `Upcoming (${events.filter((e) => !e.event_date || e.event_date >= today).length})` },
                            { key: 'past', label: `Past (${events.filter((e) => e.event_date && e.event_date < today).length})` },
                        ].map((tab) => (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => setTimeFilter(tab.key)}
                                className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
                                    timeFilter === tab.key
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
                            placeholder="Search events or location..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                        />
                    </div>
                </div>

                {/* Events Grid */}
                {loading ? (
                    <div className="flex items-center justify-center py-20 text-emerald-400">
                        <Loader2 size={32} className="animate-spin" />
                    </div>
                ) : filteredEvents.length === 0 ? (
                    <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-12 text-center space-y-3">
                        <Calendar size={32} className="mx-auto text-slate-600" />
                        <h2 className="text-lg font-bold text-white">No Events Found</h2>
                        <p className="text-xs sm:text-sm text-slate-400">
                            {searchTerm ? 'No events match your search.' : 'Create your first alumni event to share with members.'}
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                        {filteredEvents.map((ev) => {
                            const isPast = ev.event_date && ev.event_date < today;
                            const counts = rsvpCounts[ev.id] || { attending: 0, not_attending: 0 };

                            return (
                                <div
                                    key={ev.id}
                                    className="bg-slate-900 border border-slate-800 hover:border-emerald-500/40 rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-lg transition-all"
                                >
                                    <div className="space-y-3">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="px-2.5 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-bold text-emerald-400 uppercase">
                                                {ev.category || 'Event'}
                                            </span>
                                            <span
                                                className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                                                    isPast
                                                        ? 'bg-slate-800 text-slate-400'
                                                        : 'bg-sky-500/15 text-sky-400'
                                                }`}
                                            >
                                                {isPast ? 'Past' : 'Upcoming'}
                                            </span>
                                        </div>

                                        <div>
                                            <h3 className="text-base font-bold text-white leading-snug">
                                                {ev.title}
                                            </h3>
                                            {ev.description && (
                                                <p className="text-xs text-slate-400 mt-1.5 line-clamp-3 leading-relaxed">
                                                    {ev.description}
                                                </p>
                                            )}
                                        </div>

                                        <div className="space-y-1.5 text-xs text-slate-300 pt-1">
                                            <div className="flex items-center gap-2">
                                                <Calendar size={14} className="text-emerald-400 shrink-0" />
                                                <span>{ev.event_date || 'Date TBA'}</span>
                                                {ev.event_time && (
                                                    <>
                                                        <Clock size={13} className="text-slate-500 ml-1 shrink-0" />
                                                        <span>{formatTime12h(ev.event_time)}</span>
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
                                    </div>

                                    <div className="pt-3 border-t border-slate-800/80 space-y-3">
                                        <button
                                            type="button"
                                            onClick={() => openAttendanceModal(ev)}
                                            className="w-full py-2 px-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-200 flex items-center justify-between transition-colors"
                                        >
                                            <span className="flex items-center gap-1.5">
                                                <Users size={14} className="text-emerald-400" />
                                                View RSVPs
                                            </span>
                                            <span className="flex items-center gap-2 text-[11px]">
                                                <span className="text-emerald-400 font-bold">{counts.attending} Going</span>
                                                <span className="text-slate-600">·</span>
                                                <span className="text-rose-400 font-bold">{counts.not_attending} No</span>
                                            </span>
                                        </button>

                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() => openEditModal(ev)}
                                                className="flex-1 py-2 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5"
                                            >
                                                <Pencil size={13} /> Edit
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDeleteEvent(ev)}
                                                aria-label="Delete event"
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

            {/* Create / Edit Event Modal */}
            {showModal && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label={editingId ? 'Edit event' : 'Create event'}
                    className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-fadeIn"
                    onClick={() => !saving && closeModal()}
                >
                    <div
                        className="w-full max-w-lg max-h-[90vh] bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-scaleIn"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between shrink-0">
                            <h2 className="text-lg font-extrabold text-white">
                                {editingId ? 'Update Event' : 'Create New Event'}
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

                        <form onSubmit={handleSaveEvent} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
                            <div>
                                <label htmlFor="ev-title" className="block text-xs font-bold text-slate-300 mb-1.5">
                                    Event Title *
                                </label>
                                <input
                                    id="ev-title"
                                    type="text"
                                    required
                                    value={formData.title}
                                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                    placeholder="e.g., Annual Alumni Convention 2026"
                                    className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
                                />
                            </div>

                            <div>
                                <label htmlFor="ev-category" className="block text-xs font-bold text-slate-300 mb-1.5">
                                    Category
                                </label>
                                <select
                                    id="ev-category"
                                    value={formData.category}
                                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                                    className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
                                >
                                    {CATEGORY_OPTIONS.map((c) => (
                                        <option key={c} value={c}>
                                            {c}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label htmlFor="ev-date" className="block text-xs font-bold text-slate-300 mb-1.5">
                                        Event Date *
                                    </label>
                                    <input
                                        id="ev-date"
                                        type="date"
                                        required
                                        value={formData.event_date}
                                        onChange={(e) => setFormData({ ...formData, event_date: e.target.value })}
                                        className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="ev-time" className="block text-xs font-bold text-slate-300 mb-1.5">
                                        Event Time
                                    </label>
                                    <input
                                        id="ev-time"
                                        type="time"
                                        value={formData.event_time}
                                        onChange={(e) => setFormData({ ...formData, event_time: e.target.value })}
                                        className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
                                    />
                                </div>
                            </div>

                            <div>
                                <label htmlFor="ev-location" className="block text-xs font-bold text-slate-300 mb-1.5">
                                    Location / Venue *
                                </label>
                                <input
                                    id="ev-location"
                                    type="text"
                                    required
                                    value={formData.location}
                                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                                    placeholder="e.g., Al Hamiya College Main Hall, Kalmunai"
                                    className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
                                />
                            </div>

                            <div>
                                <label htmlFor="ev-desc" className="block text-xs font-bold text-slate-300 mb-1.5">
                                    Event Description
                                </label>
                                <textarea
                                    id="ev-desc"
                                    rows={3}
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                    placeholder="Agenda, dress code, or special notes..."
                                    className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
                                />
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
                                    disabled={saving}
                                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-xs font-bold text-white flex items-center gap-2"
                                >
                                    {saving ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                                    <span>{editingId ? 'Save Changes' : 'Publish Event'}</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Attendance List Modal */}
            {attendanceModal && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Event attendance list"
                    className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-fadeIn"
                    onClick={() => setAttendanceModal(null)}
                >
                    <div
                        className="w-full max-w-xl max-h-[88vh] bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-scaleIn"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
                            <div className="min-w-0">
                                <h2 className="text-base sm:text-lg font-extrabold text-white truncate">
                                    RSVP Attendance
                                </h2>
                                <p className="text-xs text-slate-400 truncate">{attendanceModal.event.title}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setAttendanceModal(null)}
                                aria-label="Close"
                                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-5 space-y-5">
                            {attendanceModal.loading ? (
                                <div className="py-12 flex justify-center text-emerald-400">
                                    <Loader2 size={28} className="animate-spin" />
                                </div>
                            ) : (
                                <>
                                    <div>
                                        <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5 mb-2.5">
                                            <CheckCircle2 size={14} /> Attending ({attendanceModal.attending.length})
                                        </h3>
                                        {attendanceModal.attending.length === 0 ? (
                                            <p className="text-xs text-slate-500">No members confirmed yet.</p>
                                        ) : (
                                            <div className="space-y-2">
                                                {attendanceModal.attending.map((r, i) => (
                                                    <div
                                                        key={i}
                                                        className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2"
                                                    >
                                                        <div className="min-w-0">
                                                            <p className="text-xs font-bold text-white truncate">
                                                                {r.users?.full_name || 'Member'}
                                                            </p>
                                                            <p className="text-[11px] text-slate-400 truncate">
                                                                {r.users?.email}
                                                            </p>
                                                        </div>
                                                        {r.users?.batch_year && (
                                                            <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 text-[10px] font-bold shrink-0">
                                                                Batch {r.users.batch_year}
                                                            </span>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>

                                    <div>
                                        <h3 className="text-xs font-extrabold uppercase tracking-wider text-rose-400 flex items-center gap-1.5 mb-2.5">
                                            <XCircle size={14} /> Not Attending ({attendanceModal.notAttending.length})
                                        </h3>
                                        {attendanceModal.notAttending.length === 0 ? (
                                            <p className="text-xs text-slate-500">None declined.</p>
                                        ) : (
                                            <div className="space-y-2">
                                                {attendanceModal.notAttending.map((r, i) => (
                                                    <div
                                                        key={i}
                                                        className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2"
                                                    >
                                                        <div className="min-w-0">
                                                            <p className="text-xs font-bold text-white truncate">
                                                                {r.users?.full_name || 'Member'}
                                                            </p>
                                                            <p className="text-[11px] text-slate-400 truncate">
                                                                {r.users?.email}
                                                            </p>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
