import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
    FileText,
    Plus,
    Trash2,
    Eye,
    Search,
    X,
    Loader2,
    CheckCircle2,
    Clock,
    Upload,
    UserCheck,
    Calendar,
    Images,
    Star,
    LinkIcon,
    ThumbsUp,
    ThumbsDown,
    Pencil,
    RefreshCw,
    AlertCircle,
    Send,
    FileEdit,
} from 'lucide-react';
import { supabase } from '../../supabaseClient';
import AdminLayout from '../../components/layout/AdminLayout';
import { useToast } from '../../components/ui/ToastProvider';
import {
    uploadImageSmart,
    deleteStorageImageIfOwned,
    generateUniqueSlug,
    formatDateSafe,
    isValidHttpUrl,
    isLikelyImageFile,
    snapshotFileToMemory,
} from '../../utils/imageUtils';

const TABS = [
    { key: 'all', label: 'All Articles' },
    { key: 'published', label: 'Published' },
    { key: 'pending', label: 'Pending Review' },
    { key: 'draft', label: 'Drafts' },
    { key: 'rejected', label: 'Rejected' },
];

const STORAGE_BUCKET = 'blog-images';

const getPostImages = (post) => {
    if (!post) return [];
    if (Array.isArray(post.images) && post.images.length > 0) return post.images.filter(Boolean);
    if (post.featured_image_url) return [post.featured_image_url];
    return [];
};

const statusBadgeStyle = (status) => {
    switch (status) {
        case 'published':
            return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
        case 'pending':
            return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
        case 'rejected':
            return 'bg-rose-500/15 text-rose-400 border-rose-500/30';
        default:
            return 'bg-slate-700/60 text-slate-300 border-slate-600/50';
    }
};

export default function ManageContent() {
    const { toast, confirm } = useToast();

    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [fetchError, setFetchError] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [activeTab, setActiveTab] = useState('all');

    // Create / Edit modal state
    const [showModal, setShowModal] = useState(false);
    const [editingPost, setEditingPost] = useState(null); // null = create mode, object = edit mode
    const [submitting, setSubmitting] = useState(false);
    const [uploadProgress, setUploadProgress] = useState({ done: 0, total: 0 });

    // Review drawer & action states
    const [reviewPost, setReviewPost] = useState(null);
    const [busyPostId, setBusyPostId] = useState(null);

    // Multi-image queue: [{ id, file: File|null, url: string|null, previewUrl: string, isObjectUrl: boolean }]
    const [pendingImages, setPendingImages] = useState([]);
    const [urlInput, setUrlInput] = useState('');
    const fileInputRef = useRef(null);
    const pendingImagesRef = useRef([]);

    const [formData, setFormData] = useState({
        title: '',
        author_name: 'Admin',
        content: '',
        status: 'published',
    });

    useEffect(() => {
        pendingImagesRef.current = pendingImages;
    }, [pendingImages]);

    // Revoke any object URLs on unmount to prevent memory leaks
    useEffect(() => {
        return () => {
            pendingImagesRef.current.forEach((img) => {
                if (img.isObjectUrl && img.previewUrl) URL.revokeObjectURL(img.previewUrl);
            });
        };
    }, []);

    // Close modals/drawer on Escape key
    useEffect(() => {
        if (!showModal && !reviewPost) return;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') {
                if (showModal && !submitting) closeModal();
                else if (reviewPost) setReviewPost(null);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [showModal, reviewPost, submitting]);

    const fetchPosts = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        setFetchError('');
        try {
            const { data, error } = await supabase
                .from('blog_posts')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;
            setPosts(data || []);
        } catch (err) {
            console.error('Error fetching blog posts:', err?.message);
            setFetchError(err?.message || 'Failed to load news articles.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchPosts();
    }, [fetchPosts]);

    const clearPendingImages = () => {
        pendingImages.forEach((img) => {
            if (img.isObjectUrl && img.previewUrl) URL.revokeObjectURL(img.previewUrl);
        });
        setPendingImages([]);
    };

    const closeModal = () => {
        clearPendingImages();
        setEditingPost(null);
        setUrlInput('');
        setUploadProgress({ done: 0, total: 0 });
        setFormData({
            title: '',
            author_name: 'Admin',
            content: '',
            status: 'published',
        });
        setShowModal(false);
    };

    const openCreateModal = () => {
        clearPendingImages();
        setEditingPost(null);
        setUrlInput('');
        setFormData({
            title: '',
            author_name: 'Admin',
            content: '',
            status: 'published',
        });
        setShowModal(true);
    };

    const openEditModal = (post) => {
        clearPendingImages();
        setEditingPost(post);
        setUrlInput('');
        setFormData({
            title: post.title || '',
            author_name: (post.author_name || 'Admin').replace(/^By\s+/i, ''),
            content: post.content || '',
            status: post.status || 'published',
        });
        const existing = getPostImages(post).map((url, idx) => ({
            id: `existing-${idx}-${Date.now()}`,
            file: null,
            url,
            previewUrl: url,
            isObjectUrl: false,
        }));
        setPendingImages(existing);
        setReviewPost(null);
        setShowModal(true);
    };

    const handleChange = (e) => {
        setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleFilesSelected = async (e) => {
        const files = Array.from(e.target.files || []);
        if (fileInputRef.current) fileInputRef.current.value = '';
        if (files.length === 0) return;

        const validFiles = files.filter((f) => isLikelyImageFile(f));
        if (validFiles.length < files.length) {
            toast.warning('Some non-image files were skipped.');
        }
        if (validFiles.length === 0) return;

        // Immediately snapshot file bytes into RAM so Android/iOS photo-picker URIs
        // cannot expire while the user types or switches apps before saving.
        const newEntries = await Promise.all(
            validFiles.map(async (rawFile) => {
                const safeFile = await snapshotFileToMemory(rawFile);
                return {
                    id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                    file: safeFile,
                    url: null,
                    previewUrl: URL.createObjectURL(safeFile),
                    isObjectUrl: true,
                };
            })
        );

        setPendingImages((prev) => [...prev, ...newEntries]);
    };

    const handleAddImageUrl = () => {
        const trimmed = urlInput.trim();
        if (!trimmed) return;
        if (!isValidHttpUrl(trimmed)) {
            toast.error('Please enter a valid http:// or https:// image URL.');
            return;
        }
        setPendingImages((prev) => [
            ...prev,
            {
                id: `url-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                file: null,
                url: trimmed,
                previewUrl: trimmed,
                isObjectUrl: false,
            },
        ]);
        setUrlInput('');
    };

    const handleRemovePendingImage = (id) => {
        setPendingImages((prev) => {
            const target = prev.find((img) => img.id === id);
            if (target?.isObjectUrl && target.previewUrl) {
                URL.revokeObjectURL(target.previewUrl);
            }
            return prev.filter((img) => img.id !== id);
        });
    };

    const handleSetAsCover = (index) => {
        if (index === 0) return;
        setPendingImages((prev) => {
            const next = [...prev];
            const [picked] = next.splice(index, 1);
            next.unshift(picked);
            return next;
        });
    };

    // Create or Update article
    const handleSavePost = async (e) => {
        e.preventDefault();
        const trimmedTitle = formData.title.trim();
        const trimmedContent = formData.content.trim();

        if (!trimmedTitle) {
            toast.error('Please enter an article title.');
            return;
        }
        if (!trimmedContent) {
            toast.error('Please write the article content.');
            return;
        }

        // If user typed a valid URL in urlInput and forgot to click Add, include it automatically
        const imagesQueue = [...pendingImages];
        if (urlInput.trim() && isValidHttpUrl(urlInput.trim())) {
            imagesQueue.push({
                id: `auto-url-${Date.now()}`,
                file: null,
                url: urlInput.trim(),
                previewUrl: urlInput.trim(),
                isObjectUrl: false,
            });
        }

        setSubmitting(true);
        const filesToUpload = imagesQueue.filter((img) => img.file);
        setUploadProgress({ done: 0, total: filesToUpload.length });

        const uploadedUrlsForRollback = [];

        try {
            const resolvedImages = [];
            for (const entry of imagesQueue) {
                if (entry.file) {
                    const { url, storagePath } = await uploadImageSmart(entry.file, {
                        bucket: STORAGE_BUCKET,
                        folder: 'articles',
                        maxDimension: 1400,
                        quality: 0.84,
                    });
                    resolvedImages.push(url);
                    if (storagePath) uploadedUrlsForRollback.push(url);
                    setUploadProgress((prev) => ({ ...prev, done: prev.done + 1 }));
                } else if (entry.url) {
                    resolvedImages.push(entry.url);
                }
            }

            const cleanAuthor = formData.author_name.trim() || 'Admin';

            if (editingPost) {
                const payload = {
                    title: trimmedTitle,
                    content: trimmedContent,
                    author_name: cleanAuthor,
                    status: formData.status,
                    featured_image_url: resolvedImages[0] || null,
                    images: resolvedImages,
                    published_at:
                        formData.status === 'published'
                            ? editingPost.published_at || new Date().toISOString()
                            : editingPost.published_at,
                };

                const { data: updated, error } = await supabase
                    .from('blog_posts')
                    .update(payload)
                    .eq('id', editingPost.id)
                    .select()
                    .maybeSingle();

                if (error) throw error;

                // Clean up any storage images removed during edit
                const oldImages = getPostImages(editingPost);
                const removedImages = oldImages.filter((u) => !resolvedImages.includes(u));
                for (const removedUrl of removedImages) {
                    await deleteStorageImageIfOwned(removedUrl, STORAGE_BUCKET);
                }

                setPosts((prev) =>
                    prev.map((p) => (p.id === editingPost.id ? updated || { ...p, ...payload } : p))
                );
                toast.success('Article updated successfully!');
            } else {
                const payload = {
                    title: trimmedTitle,
                    slug: generateUniqueSlug(trimmedTitle, 'news'),
                    content: trimmedContent,
                    featured_image_url: resolvedImages[0] || null,
                    images: resolvedImages,
                    author_name: cleanAuthor,
                    status: formData.status,
                    published_at: formData.status === 'published' ? new Date().toISOString() : null,
                };

                const { data: inserted, error } = await supabase
                    .from('blog_posts')
                    .insert([payload])
                    .select()
                    .maybeSingle();

                if (error) throw error;

                if (inserted) {
                    setPosts((prev) => [inserted, ...prev]);
                } else {
                    await fetchPosts(true);
                }
                toast.success(
                    formData.status === 'published'
                        ? 'Article published to News & Blog!'
                        : 'Article saved as draft!'
                );
            }

            closeModal();
        } catch (err) {
            // Rollback newly uploaded storage files if DB write failed
            for (const url of uploadedUrlsForRollback) {
                await deleteStorageImageIfOwned(url, STORAGE_BUCKET);
            }
            console.error('Error saving article:', err);
            toast.error(`Failed to save article: ${err?.message || 'Unknown error'}`);
        } finally {
            setSubmitting(false);
            setUploadProgress({ done: 0, total: 0 });
        }
    };

    // Update status (Publish / Approve / Reject / Unpublish to Draft)
    const handleUpdateStatus = async (post, nextStatus) => {
        setBusyPostId(post.id);
        try {
            const updates = {
                status: nextStatus,
                ...(nextStatus === 'published'
                    ? { published_at: post.published_at || new Date().toISOString() }
                    : {}),
            };

            const { error } = await supabase
                .from('blog_posts')
                .update(updates)
                .eq('id', post.id);

            if (error) throw error;

            setPosts((prev) =>
                prev.map((p) => (p.id === post.id ? { ...p, ...updates } : p))
            );
            setReviewPost((prev) => (prev?.id === post.id ? { ...prev, ...updates } : prev));

            const labels = {
                published: 'Article published live!',
                rejected: 'Article marked as rejected.',
                draft: 'Article moved to drafts.',
            };
            toast.success(labels[nextStatus] || 'Status updated.');
        } catch (err) {
            toast.error(`Status update failed: ${err?.message}`);
        } finally {
            setBusyPostId(null);
        }
    };

    const handleDeletePost = async (post) => {
        const ok = await confirm({
            title: 'Delete Article Permanently?',
            message: `"${post.title}" and its uploaded images will be permanently removed.`,
            confirmText: 'Delete Article',
            variant: 'danger',
        });
        if (!ok) return;

        setBusyPostId(post.id);
        try {
            const { error } = await supabase.from('blog_posts').delete().eq('id', post.id);
            if (error) throw error;

            // Clean up storage images
            const imgs = getPostImages(post);
            for (const url of imgs) {
                await deleteStorageImageIfOwned(url, STORAGE_BUCKET);
            }

            setPosts((prev) => prev.filter((p) => p.id !== post.id));
            if (reviewPost?.id === post.id) setReviewPost(null);
            toast.success('Article deleted permanently.');
        } catch (err) {
            toast.error(`Failed to delete article: ${err?.message}`);
        } finally {
            setBusyPostId(null);
        }
    };

    const counts = useMemo(
        () => ({
            all: posts.length,
            published: posts.filter((p) => p.status === 'published').length,
            pending: posts.filter((p) => p.status === 'pending').length,
            draft: posts.filter((p) => p.status === 'draft').length,
            rejected: posts.filter((p) => p.status === 'rejected').length,
        }),
        [posts]
    );

    const filteredPosts = useMemo(() => {
        const q = searchTerm.trim().toLowerCase();
        return posts.filter((p) => {
            if (activeTab !== 'all' && p.status !== activeTab) return false;
            if (!q) return true;
            return (
                p.title?.toLowerCase().includes(q) ||
                p.author_name?.toLowerCase().includes(q) ||
                p.content?.toLowerCase().includes(q)
            );
        });
    }, [posts, activeTab, searchTerm]);

    return (
        <AdminLayout title="News & Articles">
            <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
                    <div>
                        <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
                            <FileText size={22} className="text-emerald-400 shrink-0" />
                            <span>News &amp; Articles Manager</span>
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-400 mt-1">
                            Create, edit, publish, review member submissions, and manage article galleries.
                        </p>
                    </div>

                    <div className="flex items-center gap-2.5">
                        <button
                            type="button"
                            onClick={() => fetchPosts()}
                            aria-label="Refresh articles"
                            className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white transition-colors"
                        >
                            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                        </button>
                        <button
                            type="button"
                            onClick={openCreateModal}
                            className="flex-1 sm:flex-none px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/40"
                        >
                            <Plus size={16} />
                            <span>New Article</span>
                        </button>
                    </div>
                </div>

                {/* Error Banner */}
                {fetchError && (
                    <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-xs sm:text-sm">
                        <div className="flex items-center gap-2.5">
                            <AlertCircle size={18} className="text-rose-400 shrink-0" />
                            <span>{fetchError}</span>
                        </div>
                        <button
                            type="button"
                            onClick={() => fetchPosts()}
                            className="px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 font-semibold text-xs"
                        >
                            Retry
                        </button>
                    </div>
                )}

                {/* Tabs & Search */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 lg:pb-0">
                        {TABS.map((tab) => {
                            const active = activeTab === tab.key;
                            const count = counts[tab.key] || 0;
                            return (
                                <button
                                    key={tab.key}
                                    type="button"
                                    onClick={() => setActiveTab(tab.key)}
                                    className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 border ${
                                        active
                                            ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40'
                                            : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white hover:border-slate-700'
                                    }`}
                                >
                                    <span>{tab.label}</span>
                                    <span
                                        className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold ${
                                            tab.key === 'pending' && count > 0
                                                ? 'bg-amber-500 text-slate-950'
                                                : active
                                                    ? 'bg-emerald-500/20 text-emerald-300'
                                                    : 'bg-slate-800 text-slate-400'
                                        }`}
                                    >
                                        {count}
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    <div className="relative w-full lg:w-80">
                        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Search title, author, or content..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-9 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                        />
                        {searchTerm && (
                            <button
                                type="button"
                                onClick={() => setSearchTerm('')}
                                aria-label="Clear search"
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white"
                            >
                                <X size={14} />
                            </button>
                        )}
                    </div>
                </div>

                {/* Articles Grid */}
                {loading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                        {[1, 2, 3, 4, 5, 6].map((n) => (
                            <div
                                key={n}
                                className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden animate-pulse"
                            >
                                <div className="h-44 bg-slate-800/80" />
                                <div className="p-5 space-y-3">
                                    <div className="h-4 bg-slate-800 rounded w-3/4" />
                                    <div className="h-3 bg-slate-800/70 rounded w-full" />
                                    <div className="h-3 bg-slate-800/70 rounded w-2/3" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : filteredPosts.length === 0 ? (
                    <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-12 text-center space-y-3">
                        <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-800 flex items-center justify-center text-slate-500">
                            <FileText size={26} />
                        </div>
                        <h2 className="text-lg font-bold text-white">No Articles Found</h2>
                        <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto">
                            {searchTerm
                                ? `No articles match "${searchTerm}". Try clearing your search filter.`
                                : activeTab === 'pending'
                                    ? 'There are no pending member submissions awaiting review.'
                                    : 'Get started by creating and publishing your first news article.'}
                        </p>
                        <div className="pt-2 flex items-center justify-center gap-2.5 flex-wrap">
                            {searchTerm && (
                                <button
                                    type="button"
                                    onClick={() => setSearchTerm('')}
                                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white"
                                >
                                    Clear Search
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={openCreateModal}
                                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white inline-flex items-center gap-1.5"
                            >
                                <Plus size={14} /> Create Article
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                        {filteredPosts.map((post) => {
                            const imgs = getPostImages(post);
                            const cover = imgs[0] || null;
                            const isBusy = busyPostId === post.id;

                            return (
                                <article
                                    key={post.id}
                                    className="bg-slate-900 border border-slate-800/90 hover:border-emerald-500/40 rounded-2xl overflow-hidden flex flex-col transition-all shadow-lg"
                                >
                                    {/* Cover Image */}
                                    <div className="relative h-44 bg-slate-950 overflow-hidden shrink-0">
                                        {cover ? (
                                            <img
                                                src={cover}
                                                alt={post.title}
                                                loading="lazy"
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <div className="w-full h-full flex flex-col items-center justify-center text-slate-600 gap-1.5">
                                                <FileText size={28} />
                                                <span className="text-[11px] font-medium">No Cover Image</span>
                                            </div>
                                        )}

                                        {/* Status Badge */}
                                        <span
                                            className={`absolute top-3 left-3 px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-wider border backdrop-blur-md ${statusBadgeStyle(
                                                post.status
                                            )}`}
                                        >
                                            {post.status || 'draft'}
                                        </span>

                                        {/* Photo count badge */}
                                        {imgs.length > 1 && (
                                            <span className="absolute top-3 right-3 px-2 py-1 rounded-lg bg-slate-950/80 border border-slate-700/70 text-[10px] font-bold text-white flex items-center gap-1 backdrop-blur-md">
                                                <Images size={11} className="text-emerald-400" />
                                                {imgs.length}
                                            </span>
                                        )}
                                    </div>

                                    {/* Content */}
                                    <div className="p-5 flex-1 flex flex-col">
                                        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400 mb-2">
                                            <span className="inline-flex items-center gap-1 min-w-0 truncate">
                                                <UserCheck size={12} className="text-emerald-400 shrink-0" />
                                                <span className="truncate">
                                                    {(post.author_name || 'Admin').replace(/^By\s+/i, '')}
                                                </span>
                                            </span>
                                            <span className="inline-flex items-center gap-1 shrink-0">
                                                <Calendar size={12} className="text-slate-500" />
                                                {formatDateSafe(post.published_at || post.created_at)}
                                            </span>
                                        </div>

                                        <h3 className="text-base font-bold text-white line-clamp-2 leading-snug mb-2">
                                            {post.title}
                                        </h3>

                                        <p className="text-xs text-slate-400 line-clamp-3 leading-relaxed flex-1 mb-4">
                                            {post.content}
                                        </p>

                                        {/* Card Actions */}
                                        <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() => openEditModal(post)}
                                                disabled={isBusy}
                                                className="flex-1 min-w-[80px] py-2 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
                                            >
                                                <Pencil size={13} />
                                                <span>Edit</span>
                                            </button>

                                            {post.status === 'pending' && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleUpdateStatus(post, 'published')}
                                                    disabled={isBusy}
                                                    className="flex-1 min-w-[90px] py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
                                                >
                                                    {isBusy ? <Loader2 size={13} className="animate-spin" /> : <ThumbsUp size={13} />}
                                                    <span>Approve</span>
                                                </button>
                                            )}

                                            {post.status === 'draft' && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleUpdateStatus(post, 'published')}
                                                    disabled={isBusy}
                                                    className="flex-1 min-w-[90px] py-2 px-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
                                                >
                                                    <Send size={13} />
                                                    <span>Publish</span>
                                                </button>
                                            )}

                                            <button
                                                type="button"
                                                onClick={() => setReviewPost(post)}
                                                aria-label="Inspect article"
                                                title="Inspect full article"
                                                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
                                            >
                                                <Eye size={15} />
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => handleDeletePost(post)}
                                                disabled={isBusy}
                                                aria-label="Delete article"
                                                title="Delete article"
                                                className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 transition-colors"
                                            >
                                                <Trash2 size={15} />
                                            </button>
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Full Review Drawer */}
            {reviewPost && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Article preview"
                    className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm animate-fadeIn"
                    onClick={() => setReviewPost(null)}
                >
                    <div
                        className="w-full max-w-2xl bg-slate-900 border-l border-slate-800 h-full flex flex-col shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
                            <div className="flex items-center gap-2.5 min-w-0">
                                <span
                                    className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase border shrink-0 ${statusBadgeStyle(
                                        reviewPost.status
                                    )}`}
                                >
                                    {reviewPost.status || 'draft'}
                                </span>
                                <h2 className="text-sm sm:text-base font-bold text-white truncate">
                                    Article Inspector
                                </h2>
                            </div>
                            <button
                                type="button"
                                onClick={() => setReviewPost(null)}
                                aria-label="Close inspector"
                                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
                            <div>
                                <h3 className="text-xl sm:text-2xl font-extrabold text-white leading-snug">
                                    {reviewPost.title}
                                </h3>
                                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 mt-2">
                                    <span className="inline-flex items-center gap-1.5">
                                        <UserCheck size={13} className="text-emerald-400" />
                                        {(reviewPost.author_name || 'Admin').replace(/^By\s+/i, '')}
                                    </span>
                                    <span className="inline-flex items-center gap-1.5">
                                        <Calendar size={13} className="text-slate-500" />
                                        {formatDateSafe(reviewPost.published_at || reviewPost.created_at)}
                                    </span>
                                </div>
                            </div>

                            {getPostImages(reviewPost).length > 0 && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {getPostImages(reviewPost).map((img, i) => (
                                        <div
                                            key={i}
                                            className={`relative rounded-xl overflow-hidden border border-slate-800 bg-slate-950 ${
                                                i === 0 ? 'sm:col-span-2 max-h-72' : 'h-40'
                                            }`}
                                        >
                                            <img
                                                src={img}
                                                alt={`Attachment ${i + 1}`}
                                                className="w-full h-full object-cover"
                                            />
                                            {i === 0 && (
                                                <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-emerald-600/90 text-[10px] font-bold text-white">
                                                    Cover Photo
                                                </span>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}

                            <div className="p-4 sm:p-5 rounded-2xl bg-slate-950/70 border border-slate-800/80 text-sm text-slate-200 whitespace-pre-line break-words leading-relaxed">
                                {reviewPost.content}
                            </div>
                        </div>

                        {/* Action Bar (wraps cleanly on small phones) */}
                        <div className="p-4 sm:p-5 border-t border-slate-800 bg-slate-950/60 flex flex-wrap items-center gap-2.5 shrink-0">
                            <button
                                type="button"
                                onClick={() => openEditModal(reviewPost)}
                                className="flex-1 min-w-[110px] py-2.5 px-4 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5"
                            >
                                <Pencil size={14} /> Edit Article
                            </button>

                            {reviewPost.status !== 'published' ? (
                                <button
                                    type="button"
                                    disabled={busyPostId === reviewPost.id}
                                    onClick={() => handleUpdateStatus(reviewPost, 'published')}
                                    className="flex-1 min-w-[130px] py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                                >
                                    <CheckCircle2 size={14} /> Approve &amp; Publish
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    disabled={busyPostId === reviewPost.id}
                                    onClick={() => handleUpdateStatus(reviewPost, 'draft')}
                                    className="flex-1 min-w-[120px] py-2.5 px-4 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-xs font-bold flex items-center justify-center gap-1.5"
                                >
                                    <Clock size={14} /> Move to Draft
                                </button>
                            )}

                            {reviewPost.status === 'pending' && (
                                <button
                                    type="button"
                                    disabled={busyPostId === reviewPost.id}
                                    onClick={() => handleUpdateStatus(reviewPost, 'rejected')}
                                    className="py-2.5 px-4 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-bold flex items-center justify-center gap-1.5"
                                >
                                    <ThumbsDown size={14} /> Reject
                                </button>
                            )}

                            {reviewPost.status === 'published' && (
                                <Link
                                    to={`/blog/${reviewPost.id}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5"
                                >
                                    <Eye size={14} /> Live View
                                </Link>
                            )}

                            <button
                                type="button"
                                onClick={() => handleDeletePost(reviewPost)}
                                className="py-2.5 px-4 rounded-xl bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                            >
                                <Trash2 size={14} /> Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Create / Edit Article Modal */}
            {showModal && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label={editingPost ? 'Edit article' : 'Create new article'}
                    className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-fadeIn"
                    onClick={() => !submitting && closeModal()}
                >
                    <div
                        className="w-full max-w-2xl max-h-[92vh] bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-scaleIn"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Modal Header */}
                        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
                            <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                                    {editingPost ? <FileEdit size={18} /> : <Plus size={18} />}
                                </div>
                                <div className="min-w-0">
                                    <h2 className="text-base sm:text-lg font-extrabold text-white truncate">
                                        {editingPost ? 'Update News Article' : 'Publish New Article'}
                                    </h2>
                                    <p className="text-[11px] text-slate-400 truncate">
                                        {editingPost
                                            ? 'Edit content, cover photos, author, or publication status.'
                                            : 'Write an announcement or news story with multiple photos.'}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                disabled={submitting}
                                onClick={closeModal}
                                aria-label="Close modal"
                                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <form onSubmit={handleSavePost} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
                            <div>
                                <label htmlFor="article-title" className="block text-xs font-bold text-slate-300 mb-1.5">
                                    Article Headline *
                                </label>
                                <input
                                    id="article-title"
                                    type="text"
                                    name="title"
                                    required
                                    value={formData.title}
                                    onChange={handleChange}
                                    placeholder="e.g., Annual General Meeting 2026 Highlights"
                                    className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label htmlFor="article-author" className="block text-xs font-bold text-slate-300 mb-1.5">
                                        Author Name
                                    </label>
                                    <input
                                        id="article-author"
                                        type="text"
                                        name="author_name"
                                        value={formData.author_name}
                                        onChange={handleChange}
                                        placeholder="e.g., Admin or Editorial Committee"
                                        className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-emerald-300 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                                    />
                                </div>

                                <div>
                                    <label htmlFor="article-status" className="block text-xs font-bold text-slate-300 mb-1.5">
                                        Publication Status
                                    </label>
                                    <select
                                        id="article-status"
                                        name="status"
                                        value={formData.status}
                                        onChange={handleChange}
                                        className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
                                    >
                                        <option value="published">Published (Live on Website)</option>
                                        <option value="draft">Draft (Hidden)</option>
                                        <option value="pending">Pending Review</option>
                                        {editingPost && <option value="rejected">Rejected</option>}
                                    </select>
                                </div>
                            </div>

                            {/* Multi-Photo Upload Section */}
                            <div className="space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <label className="text-xs font-bold text-slate-300">
                                        Article Photos ({pendingImages.length})
                                    </label>
                                    <span className="text-[11px] text-slate-400">
                                        First photo is used as Cover Thumbnail
                                    </span>
                                </div>

                                {/* Upload Dropzone */}
                                <div
                                    onClick={() => fileInputRef.current?.click()}
                                    className="border-2 border-dashed border-slate-700 hover:border-emerald-500/60 bg-slate-950/60 rounded-2xl p-4 text-center cursor-pointer transition-colors"
                                >
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept="image/*"
                                        multiple
                                        onChange={handleFilesSelected}
                                        className="hidden"
                                    />
                                    <Upload size={22} className="mx-auto text-emerald-400 mb-1.5" />
                                    <p className="text-xs font-semibold text-white">
                                        Click to upload one or more photos
                                    </p>
                                    <p className="text-[11px] text-slate-400 mt-0.5">
                                        Automatically optimized for fast web &amp; mobile loading
                                    </p>
                                </div>

                                {/* Paste Image URL (uses type="text" so partial text never blocks form submission) */}
                                <div className="flex flex-col sm:flex-row gap-2">
                                    <div className="relative flex-1">
                                        <LinkIcon size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                                        <input
                                            type="text"
                                            value={urlInput}
                                            onChange={(e) => setUrlInput(e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    e.preventDefault();
                                                    handleAddImageUrl();
                                                }
                                            }}
                                            placeholder="Or paste an image URL (https://...)"
                                            className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                                        />
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleAddImageUrl}
                                        className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white shrink-0"
                                    >
                                        Add URL
                                    </button>
                                </div>

                                {/* Thumbnails Preview */}
                                {pendingImages.length > 0 && (
                                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
                                        {pendingImages.map((img, idx) => (
                                            <div
                                                key={img.id}
                                                className={`relative rounded-xl overflow-hidden border bg-slate-950 aspect-[4/3] ${
                                                    idx === 0 ? 'border-emerald-500 ring-2 ring-emerald-500/30' : 'border-slate-800'
                                                }`}
                                            >
                                                <img
                                                    src={img.previewUrl}
                                                    alt={`Preview ${idx + 1}`}
                                                    className="w-full h-full object-cover"
                                                />
                                                {idx === 0 ? (
                                                    <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-md bg-emerald-600 text-[10px] font-bold text-white flex items-center gap-1">
                                                        <Star size={10} className="fill-current" /> Cover
                                                    </span>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleSetAsCover(idx)}
                                                        className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-md bg-slate-950/85 hover:bg-emerald-600 text-[10px] font-bold text-white transition-colors"
                                                    >
                                                        Set Cover
                                                    </button>
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemovePendingImage(img.id)}
                                                    aria-label="Remove photo"
                                                    className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-rose-600/90 hover:bg-rose-500 text-white"
                                                >
                                                    <X size={12} />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Content Textarea */}
                            <div>
                                <label htmlFor="article-content" className="block text-xs font-bold text-slate-300 mb-1.5">
                                    Article Content *
                                </label>
                                <textarea
                                    id="article-content"
                                    name="content"
                                    required
                                    rows={7}
                                    value={formData.content}
                                    onChange={handleChange}
                                    placeholder="Write the full news update or announcement here..."
                                    className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 leading-relaxed resize-y"
                                />
                            </div>

                            {/* Upload progress */}
                            {submitting && uploadProgress.total > 0 && (
                                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
                                    <Loader2 size={14} className="animate-spin" />
                                    <span>
                                        Uploading images ({uploadProgress.done} / {uploadProgress.total})...
                                    </span>
                                </div>
                            )}

                            {/* Footer Buttons */}
                            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-800">
                                <button
                                    type="button"
                                    disabled={submitting}
                                    onClick={closeModal}
                                    className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs sm:text-sm font-bold"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs sm:text-sm font-bold flex items-center gap-2 shadow-lg shadow-emerald-950/40"
                                >
                                    {submitting ? (
                                        <>
                                            <Loader2 size={15} className="animate-spin" />
                                            <span>{editingPost ? 'Saving Changes...' : 'Saving...'}</span>
                                        </>
                                    ) : editingPost ? (
                                        <>
                                            <CheckCircle2 size={15} />
                                            <span>Save Updates</span>
                                        </>
                                    ) : formData.status === 'draft' ? (
                                        <>
                                            <Clock size={15} />
                                            <span>Save as Draft</span>
                                        </>
                                    ) : (
                                        <>
                                            <Send size={15} />
                                            <span>Publish Article</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
