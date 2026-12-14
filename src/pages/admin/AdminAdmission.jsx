import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    GraduationCap,
    Save,
    Loader2,
    ExternalLink,
    CheckCircle2,
    Lock,
    LinkIcon,
    Plus,
    Trash2,
    RefreshCw,
    Eye,
    Sparkles,
} from 'lucide-react';
import { supabase } from '../../supabaseClient';
import AdminLayout from '../../components/layout/AdminLayout';
import { useToast } from '../../components/ui/ToastProvider';
import { DEFAULT_ADMISSION_CONFIG } from '../public/AdmissionPage';
import { isValidHttpUrl } from '../../utils/imageUtils';

export default function AdminAdmission() {
    const { toast } = useToast();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [config, setConfig] = useState(DEFAULT_ADMISSION_CONFIG);
    const [newRequirement, setNewRequirement] = useState('');

    const fetchConfig = async () => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('site_settings')
                .select('value')
                .eq('key', 'college_admission')
                .maybeSingle();

            if (error) throw error;
            if (data?.value && typeof data.value === 'object') {
                setConfig({ ...DEFAULT_ADMISSION_CONFIG, ...data.value });
            }
        } catch (err) {
            console.error('Error loading admission config:', err?.message);
            toast.error('Could not load admission settings.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchConfig();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleChange = (field, value) => {
        setConfig((prev) => ({ ...prev, [field]: value }));
    };

    const handleAddRequirement = () => {
        const trimmed = newRequirement.trim();
        if (!trimmed) return;
        setConfig((prev) => ({
            ...prev,
            requirements: [...(Array.isArray(prev.requirements) ? prev.requirements : []), trimmed],
        }));
        setNewRequirement('');
    };

    const handleRemoveRequirement = (index) => {
        setConfig((prev) => ({
            ...prev,
            requirements: (prev.requirements || []).filter((_, i) => i !== index),
        }));
    };

    const handleSave = async (e) => {
        e.preventDefault();

        if (config.is_open && !config.title?.trim()) {
            toast.error('Please enter an Admission Title / Ticker Headline.');
            return;
        }
        if (config.form_url?.trim() && !isValidHttpUrl(config.form_url.trim())) {
            toast.error('Please enter a valid Google Form / application URL starting with https://');
            return;
        }

        setSaving(true);
        try {
            const payload = {
                ...config,
                title: config.title?.trim() || '',
                academic_year: config.academic_year?.trim() || '',
                form_url: config.form_url?.trim() || '',
                button_label: config.button_label?.trim() || 'Apply Now via Google Form',
                deadline: config.deadline?.trim() || '',
                open_message: config.open_message?.trim() || '',
                closed_message: config.closed_message?.trim() || '',
                contact_phone: config.contact_phone?.trim() || '+94 672 229 047',
                contact_address: config.contact_address?.trim() || DEFAULT_ADMISSION_CONFIG.contact_address,
                requirements: (config.requirements || []).map((r) => String(r).trim()).filter(Boolean),
                updated_at: new Date().toISOString(),
            };

            const { error } = await supabase
                .from('site_settings')
                .upsert({ key: 'college_admission', value: payload }, { onConflict: 'key' });

            if (error) throw error;

            setConfig(payload);
            toast.success(
                payload.is_open
                    ? 'Admissions set to OPEN and published live!'
                    : 'Admissions set to CLOSED and updated live!'
            );
        } catch (err) {
            toast.error(`Failed to save admission settings: ${err?.message}`);
        } finally {
            setSaving(false);
        }
    };

    return (
        <AdminLayout title="Admissions Control">
            <div className="max-w-6xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
                    <div>
                        <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
                            <GraduationCap size={22} className="text-emerald-400 shrink-0" />
                            <span>College Admissions Control</span>
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-400 mt-1">
                            Open or close admissions with one click, set your scrolling intake title, and attach your Google Form link.
                        </p>
                    </div>

                    <div className="flex items-center gap-2.5">
                        <button
                            type="button"
                            onClick={fetchConfig}
                            aria-label="Refresh settings"
                            className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white"
                        >
                            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                        </button>
                        <Link
                            to="/admission"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-bold text-emerald-400 inline-flex items-center gap-1.5"
                        >
                            <Eye size={15} />
                            <span>View Live Page</span>
                            <ExternalLink size={12} />
                        </Link>
                    </div>
                </div>

                {loading ? (
                    <div className="py-20 flex justify-center text-emerald-400">
                        <Loader2 size={32} className="animate-spin" />
                    </div>
                ) : (
                    <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                        {/* Left Column: Main Controls */}
                        <div className="lg:col-span-8 space-y-5">
                            {/* Status Toggle Card */}
                            <div
                                className={`p-5 sm:p-6 rounded-3xl border transition-all ${
                                    config.is_open
                                        ? 'bg-emerald-500/10 border-emerald-500/40'
                                        : 'bg-rose-500/10 border-rose-500/40'
                                }`}
                            >
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                    <div className="space-y-1">
                                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-300">
                                            Admission Portal Status
                                        </span>
                                        <h2 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
                                            {config.is_open ? (
                                                <>
                                                    <CheckCircle2 size={20} className="text-emerald-400" />
                                                    <span>Admissions OPEN</span>
                                                </>
                                            ) : (
                                                <>
                                                    <Lock size={20} className="text-rose-400" />
                                                    <span>Admissions CLOSED</span>
                                                </>
                                            )}
                                        </h2>
                                        <p className="text-xs text-slate-300">
                                            {config.is_open
                                                ? 'Scrolling intake banner and Google Form Apply button are visible live.'
                                                : 'Public page shows your Admissions Closed message and hides the Apply button.'}
                                        </p>
                                    </div>

                                    <div className="flex items-center gap-2 shrink-0">
                                        <button
                                            type="button"
                                            onClick={() => handleChange('is_open', true)}
                                            className={`px-4 py-2.5 rounded-xl text-xs font-extrabold transition-all border ${
                                                config.is_open
                                                    ? 'bg-emerald-600 text-white border-emerald-400 shadow-lg'
                                                    : 'bg-slate-900/80 text-slate-400 border-slate-700 hover:text-white'
                                            }`}
                                        >
                                            OPEN
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleChange('is_open', false)}
                                            className={`px-4 py-2.5 rounded-xl text-xs font-extrabold transition-all border ${
                                                !config.is_open
                                                    ? 'bg-rose-600 text-white border-rose-400 shadow-lg'
                                                    : 'bg-slate-900/80 text-slate-400 border-slate-700 hover:text-white'
                                            }`}
                                        >
                                            CLOSED
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* Intake Title & Google Form Link */}
                            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 space-y-4 shadow-xl">
                                <h3 className="text-sm font-extrabold text-white border-b border-slate-800 pb-3">
                                    Intake Details &amp; Google Form Link
                                </h3>

                                <div>
                                    <label htmlFor="adm-title" className="block text-xs font-bold text-slate-300 mb-1.5">
                                        Scrolling Banner &amp; Page Title *
                                    </label>
                                    <input
                                        id="adm-title"
                                        type="text"
                                        value={config.title || ''}
                                        onChange={(e) => handleChange('title', e.target.value)}
                                        placeholder="e.g., Admissions Open 2026–2027 — Al Hamiya Arabic College"
                                        className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
                                    />
                                    <p className="text-[11px] text-slate-400 mt-1">
                                        This headline smoothly scrolls in the live ticker banner when admissions are open.
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label htmlFor="adm-year" className="block text-xs font-bold text-slate-300 mb-1.5">
                                            Academic Year / Intake
                                        </label>
                                        <input
                                            id="adm-year"
                                            type="text"
                                            value={config.academic_year || ''}
                                            onChange={(e) => handleChange('academic_year', e.target.value)}
                                            placeholder="e.g., 2026–2027"
                                            className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
                                        />
                                    </div>

                                    <div>
                                        <label htmlFor="adm-deadline" className="block text-xs font-bold text-slate-300 mb-1.5">
                                            Closing Date / Deadline (Optional)
                                        </label>
                                        <input
                                            id="adm-deadline"
                                            type="text"
                                            value={config.deadline || ''}
                                            onChange={(e) => handleChange('deadline', e.target.value)}
                                            placeholder="e.g., April 30, 2027"
                                            className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label htmlFor="adm-url" className="block text-xs font-bold text-slate-300 mb-1.5">
                                        Google Form / Application Link (URL)
                                    </label>
                                    <div className="relative">
                                        <LinkIcon size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-400" />
                                        <input
                                            id="adm-url"
                                            type="text"
                                            value={config.form_url || ''}
                                            onChange={(e) => handleChange('form_url', e.target.value)}
                                            placeholder="https://forms.gle/your-google-form-link"
                                            className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-emerald-300 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label htmlFor="adm-btn" className="block text-xs font-bold text-slate-300 mb-1.5">
                                        Apply Button Text
                                    </label>
                                    <input
                                        id="adm-btn"
                                        type="text"
                                        value={config.button_label || ''}
                                        onChange={(e) => handleChange('button_label', e.target.value)}
                                        placeholder="Apply Now via Google Form"
                                        className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
                                    />
                                </div>

                                <div>
                                    <label htmlFor="adm-open-msg" className="block text-xs font-bold text-slate-300 mb-1.5">
                                        Message Shown When OPEN
                                    </label>
                                    <textarea
                                        id="adm-open-msg"
                                        rows={3}
                                        value={config.open_message || ''}
                                        onChange={(e) => handleChange('open_message', e.target.value)}
                                        className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
                                    />
                                </div>

                                <div>
                                    <label htmlFor="adm-closed-msg" className="block text-xs font-bold text-slate-300 mb-1.5">
                                        Message Shown When CLOSED
                                    </label>
                                    <textarea
                                        id="adm-closed-msg"
                                        rows={3}
                                        value={config.closed_message || ''}
                                        onChange={(e) => handleChange('closed_message', e.target.value)}
                                        className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
                                    />
                                </div>
                            </div>

                            {/* Required Documents / Guidelines Editor */}
                            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 space-y-4 shadow-xl">
                                <h3 className="text-sm font-extrabold text-white border-b border-slate-800 pb-3">
                                    Required Documents &amp; Guidelines
                                </h3>

                                <div className="flex flex-col sm:flex-row gap-2">
                                    <input
                                        type="text"
                                        value={newRequirement}
                                        onChange={(e) => setNewRequirement(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                e.preventDefault();
                                                handleAddRequirement();
                                            }
                                        }}
                                        placeholder="Add a requirement (e.g., Birth Certificate copy)..."
                                        className="flex-1 px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                                    />
                                    <button
                                        type="button"
                                        onClick={handleAddRequirement}
                                        className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-emerald-600 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors"
                                    >
                                        <Plus size={14} /> Add
                                    </button>
                                </div>

                                <ul className="space-y-2">
                                    {(config.requirements || []).map((req, idx) => (
                                        <li
                                            key={idx}
                                            className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200"
                                        >
                                            <span className="break-words flex-1">{req}</span>
                                            <button
                                                type="button"
                                                onClick={() => handleRemoveRequirement(idx)}
                                                aria-label="Remove requirement"
                                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 shrink-0"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>

                        {/* Right Column: Contact Details + Live Preview + Save */}
                        <div className="lg:col-span-4 space-y-5">
                            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-4 shadow-xl">
                                <h3 className="text-sm font-extrabold text-white border-b border-slate-800 pb-3">
                                    Madrasa Contact Info
                                </h3>

                                <div>
                                    <label htmlFor="adm-phone" className="block text-xs font-bold text-slate-300 mb-1.5">
                                        College Phone Number
                                    </label>
                                    <input
                                        id="adm-phone"
                                        type="text"
                                        value={config.contact_phone || ''}
                                        onChange={(e) => handleChange('contact_phone', e.target.value)}
                                        className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white font-mono focus:outline-none focus:border-emerald-500"
                                    />
                                </div>

                                <div>
                                    <label htmlFor="adm-addr" className="block text-xs font-bold text-slate-300 mb-1.5">
                                        College Address
                                    </label>
                                    <textarea
                                        id="adm-addr"
                                        rows={2}
                                        value={config.contact_address || ''}
                                        onChange={(e) => handleChange('contact_address', e.target.value)}
                                        className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                                    />
                                </div>
                            </div>

                            {/* Live Mini Preview */}
                            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-3 shadow-xl">
                                <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-400">
                                    <Sparkles size={12} /> Live Preview
                                </span>
                                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2.5">
                                    <span
                                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                                            config.is_open
                                                ? 'bg-emerald-500/20 text-emerald-400'
                                                : 'bg-rose-500/20 text-rose-400'
                                        }`}
                                    >
                                        {config.is_open ? 'Admissions Open' : 'Admissions Closed'}
                                    </span>
                                    <p className="text-sm font-bold text-white leading-snug">
                                        {config.is_open ? config.title || 'Admissions Open' : 'Admissions Currently Closed'}
                                    </p>
                                    <p className="text-[11px] text-slate-400 line-clamp-3">
                                        {config.is_open ? config.open_message : config.closed_message}
                                    </p>
                                    {config.is_open && (
                                        <div className="pt-1">
                                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-bold">
                                                {config.button_label || 'Apply Now'}
                                                <ExternalLink size={11} />
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={saving}
                                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 disabled:opacity-60 text-white font-extrabold text-sm shadow-xl shadow-emerald-950/50 transition-all flex items-center justify-center gap-2"
                            >
                                {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                                <span>{saving ? 'Saving Changes...' : 'Save & Publish Admission'}</span>
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </AdminLayout>
    );
}
