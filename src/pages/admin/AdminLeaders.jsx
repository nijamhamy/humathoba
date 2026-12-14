import React, { useEffect, useState } from 'react';
import {
    Quote,
    Camera,
    Save,
    Loader2,
    CheckCircle2,
    UserCheck,
    RefreshCw,
} from 'lucide-react';
import { supabase } from '../../supabaseClient';
import AdminLayout from '../../components/layout/AdminLayout';
import { useToast } from '../../components/ui/ToastProvider';
import { uploadImageSmart } from '../../utils/imageUtils';

const DEFAULT_EXECUTIVES = {
    president: {
        roleLabel: 'President',
        title: '"Fostering Lifelong Ties & Serving Our Alma Mater"',
        message:
            '"Majlisul Hamiyyeen serves as a bridge between past memories and future aspirations. Through our collective effort, we strive to support Al Hamiya Arabic College and empower our alumni network across the world."',
        name: 'President, Majlisul Hamiyyeen',
        image_url: '',
    },
    secretary: {
        roleLabel: 'General Secretary',
        title: '"Strengthening Administrative Excellence & Connectivity"',
        message:
            '"Communication and organized action are the backbones of our association. We are committed to maintaining transparent channels, executing planned alumni initiatives, and keeping our global network vibrant."',
        name: 'General Secretary, Majlisul Hamiyyeen',
        image_url: '',
    },
    treasurer: {
        roleLabel: 'Treasurer',
        title: '"Ensuring Financial Integrity & Sustainable Growth"',
        message:
            '"Every contribution from our alumni directly fuels scholarships, campus developments, and community welfare programs. We remain dedicated to full financial accountability and impactful investments."',
        name: 'Treasurer, Majlisul Hamiyyeen',
        image_url: '',
    },
};

const ROLE_TABS = [
    { key: 'president', label: 'President' },
    { key: 'secretary', label: 'General Secretary' },
    { key: 'treasurer', label: 'Treasurer' },
];

export default function AdminLeaders() {
    const { toast } = useToast();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [selectedRole, setSelectedRole] = useState('president');
    const [executiveData, setExecutiveData] = useState(DEFAULT_EXECUTIVES);
    const [leaderFile, setLeaderFile] = useState(null);
    const [leaderPreview, setLeaderPreview] = useState(null);

    const fetchAddresses = async () => {
        setLoading(true);
        try {
            const { data, error } = await supabase.from('site_settings').select('*');
            if (error) throw error;

            if (data && data.length > 0) {
                const pres = data.find((s) => s.key === 'president_address')?.value;
                const sec = data.find((s) => s.key === 'secretary_address')?.value;
                const treas = data.find((s) => s.key === 'treasurer_address')?.value;

                setExecutiveData({
                    president: { ...DEFAULT_EXECUTIVES.president, ...(pres || {}) },
                    secretary: { ...DEFAULT_EXECUTIVES.secretary, ...(sec || {}) },
                    treasurer: { ...DEFAULT_EXECUTIVES.treasurer, ...(treas || {}) },
                });
            }
        } catch (err) {
            console.error('Error fetching executive addresses:', err?.message);
            toast.error('Failed to load executive addresses.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAddresses();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const active = executiveData[selectedRole];

    const handleFieldChange = (field, value) => {
        setExecutiveData((prev) => ({
            ...prev,
            [selectedRole]: {
                ...prev[selectedRole],
                [field]: value,
            },
        }));
    };

    const handleFileSelect = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (!file.type?.startsWith('image/')) {
            toast.error('Please select a valid image file.');
            return;
        }
        setLeaderFile(file);
        const reader = new FileReader();
        reader.onloadend = () => setLeaderPreview(reader.result);
        reader.readAsDataURL(file);
    };

    const handleSave = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const payload = {
                title: active.title?.trim() || '',
                message: active.message?.trim() || '',
                name: active.name?.trim() || '',
                image_url: active.image_url || '',
            };

            if (leaderFile) {
                const uploaded = await uploadImageSmart(leaderFile, {
                    bucket: 'blog-images',
                    folder: 'leaders',
                    maxDimension: 800,
                    quality: 0.85,
                });
                payload.image_url = uploaded.url;
            }

            const dbKey = `${selectedRole}_address`;
            const { error } = await supabase
                .from('site_settings')
                .upsert({ key: dbKey, value: payload }, { onConflict: 'key' });

            if (error) throw error;

            setExecutiveData((prev) => ({
                ...prev,
                [selectedRole]: { ...prev[selectedRole], ...payload },
            }));
            setLeaderFile(null);
            setLeaderPreview(null);
            toast.success(`${ROLE_TABS.find((r) => r.key === selectedRole)?.label}'s address updated live!`);
        } catch (err) {
            toast.error(`Failed to update address: ${err?.message}`);
        } finally {
            setSaving(false);
        }
    };

    return (
        <AdminLayout title="Executive Addresses">
            <div className="max-w-6xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
                    <div>
                        <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
                            <Quote size={22} className="text-emerald-400 shrink-0" />
                            <span>Executive Leadership Addresses</span>
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-400 mt-1">
                            Update the President, General Secretary, and Treasurer messages and portraits shown on the homepage.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={fetchAddresses}
                        aria-label="Refresh addresses"
                        className="self-start sm:self-auto p-2.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white"
                    >
                        <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                    </button>
                </div>

                {/* Role Switch Tabs */}
                <div className="flex flex-wrap gap-2">
                    {ROLE_TABS.map((tab) => (
                        <button
                            key={tab.key}
                            type="button"
                            onClick={() => {
                                setSelectedRole(tab.key);
                                setLeaderFile(null);
                                setLeaderPreview(null);
                            }}
                            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold border transition-all ${
                                selectedRole === tab.key
                                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40 shadow-md'
                                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {loading ? (
                    <div className="py-20 flex justify-center text-emerald-400">
                        <Loader2 size={32} className="animate-spin" />
                    </div>
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
                        {/* Editor Form */}
                        <form
                            onSubmit={handleSave}
                            className="lg:col-span-3 bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 space-y-5 shadow-xl"
                        >
                            {/* Photo Uploader */}
                            <div className="flex flex-col sm:flex-row items-center gap-4 pb-4 border-b border-slate-800">
                                <div className="relative group shrink-0">
                                    <div className="w-24 h-24 rounded-2xl bg-slate-950 border-2 border-emerald-500/40 overflow-hidden flex items-center justify-center">
                                        {leaderPreview || active.image_url ? (
                                            <img
                                                src={leaderPreview || active.image_url}
                                                alt={active.name}
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <UserCheck size={32} className="text-slate-600" />
                                        )}
                                    </div>
                                    <label className="absolute -bottom-2 -right-2 p-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer shadow-lg">
                                        <Camera size={14} />
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={handleFileSelect}
                                            className="hidden"
                                        />
                                    </label>
                                </div>
                                <div className="text-center sm:text-left">
                                    <h2 className="text-sm font-bold text-white">Leader Portrait Photo</h2>
                                    <p className="text-xs text-slate-400 mt-1">
                                        Upload a clear portrait photo. Automatically compressed for fast homepage loading.
                                    </p>
                                </div>
                            </div>

                            <div>
                                <label htmlFor="leader-name" className="block text-xs font-bold text-slate-300 mb-1.5">
                                    Leader Name &amp; Title *
                                </label>
                                <input
                                    id="leader-name"
                                    type="text"
                                    required
                                    value={active.name || ''}
                                    onChange={(e) => handleFieldChange('name', e.target.value)}
                                    className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
                                />
                            </div>

                            <div>
                                <label htmlFor="leader-headline" className="block text-xs font-bold text-slate-300 mb-1.5">
                                    Address Headline *
                                </label>
                                <input
                                    id="leader-headline"
                                    type="text"
                                    required
                                    value={active.title || ''}
                                    onChange={(e) => handleFieldChange('title', e.target.value)}
                                    className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
                                />
                            </div>

                            <div>
                                <label htmlFor="leader-message" className="block text-xs font-bold text-slate-300 mb-1.5">
                                    Full Message *
                                </label>
                                <textarea
                                    id="leader-message"
                                    rows={5}
                                    required
                                    value={active.message || ''}
                                    onChange={(e) => handleFieldChange('message', e.target.value)}
                                    className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500 leading-relaxed"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={saving}
                                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/40"
                            >
                                {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                                <span>{saving ? 'Saving Address...' : 'Save & Publish to Homepage'}</span>
                            </button>
                        </form>

                        {/* Live Homepage Preview Card */}
                        <div className="lg:col-span-2 bg-slate-900/70 border border-slate-800 rounded-3xl p-5 sm:p-6 space-y-4">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                                <CheckCircle2 size={12} /> Live Homepage Preview
                            </span>

                            <div className="flex items-center gap-3.5">
                                <div className="w-16 h-16 rounded-2xl bg-slate-950 border border-slate-800 overflow-hidden flex items-center justify-center shrink-0">
                                    {leaderPreview || active.image_url ? (
                                        <img
                                            src={leaderPreview || active.image_url}
                                            alt={active.name}
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <UserCheck size={24} className="text-slate-600" />
                                    )}
                                </div>
                                <div className="min-w-0">
                                    <p className="text-sm font-bold text-white truncate">{active.name || 'Leader Name'}</p>
                                    <p className="text-xs text-emerald-400 font-semibold">
                                        {ROLE_TABS.find((r) => r.key === selectedRole)?.label}
                                    </p>
                                </div>
                            </div>

                            <h3 className="text-base font-extrabold text-white leading-snug">
                                {active.title || 'Address Headline'}
                            </h3>
                            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed whitespace-pre-line">
                                {active.message || 'Your message preview will appear here...'}
                            </p>
                        </div>
                    </div>
                )}
            </div>
        </AdminLayout>
    );
}
