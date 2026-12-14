import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
    Upload,
    Trash2,
    Loader2,
    ImageIcon,
    Search,
    Filter,
    X,
    CheckCircle2,
    FolderPlus,
    Layers,
    Images,
    Maximize2,
    Pencil,
    Plus,
    ChevronLeft,
    ChevronRight,
    RefreshCw,
    AlertCircle,
    LinkIcon,
} from 'lucide-react';
import { supabase } from '../../../supabaseClient';
import AdminLayout from '../../../components/layout/AdminLayout';
import { useToast } from '../../../components/ui/ToastProvider';
import {
    uploadImageSmart,
    deleteStorageImageIfOwned,
    isValidHttpUrl,
    isLikelyImageFile,
    snapshotFileToMemory,
} from '../../../utils/imageUtils';

const DEFAULT_CATEGORIES = ['Events', 'Campus', 'Graduation', 'Sports', 'Gatherings'];
const STORAGE_BUCKET = 'gallery-images';

export default function ManageImages() {
    const { toast, confirm } = useToast();

    const [images, setImages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [fetchError, setFetchError] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('all');

    // Open album view & lightbox
    const [openAlbumKey, setOpenAlbumKey] = useState(null);
    const [lightboxIndex, setLightboxIndex] = useState(null);

    // Bulk upload modal (also supports adding photos to an existing album!)
    const [showUploadModal, setShowUploadModal] = useState(false);
    const [targetExistingAlbum, setTargetExistingAlbum] = useState(null); // { batch_id, title, category, year_tag } | null
    const [pendingFiles, setPendingFiles] = useState([]); // [{ id, file, url, previewUrl, isObjectUrl, title }]
    const [urlInput, setUrlInput] = useState('');
    const [batchTitle, setBatchTitle] = useState('');
    const [batchCategory, setBatchCategory] = useState('Events');
    const [batchYear, setBatchYear] = useState(String(new Date().getFullYear()));
    const [uploading, setUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState({ done: 0, total: 0 });

    // Edit Album modal
    const [editingAlbum, setEditingAlbum] = useState(null);
    const [albumEditForm, setAlbumEditForm] = useState({ title: '', category: 'Events', year_tag: '' });
    const [savingAlbumEdit, setSavingAlbumEdit] = useState(false);

    // Edit Single Photo modal
    const [editingPhoto, setEditingPhoto] = useState(null);
    const [photoEditForm, setPhotoEditForm] = useState({ title: '', category: 'Events', year_tag: '' });
    const [savingPhotoEdit, setSavingPhotoEdit] = useState(false);

    const fileInputRef = useRef(null);
    const pendingFilesRef = useRef([]);

    useEffect(() => {
        pendingFilesRef.current = pendingFiles;
    }, [pendingFiles]);

    useEffect(() => {
        return () => {
            pendingFilesRef.current.forEach((item) => {
                if (item.isObjectUrl && item.previewUrl) URL.revokeObjectURL(item.previewUrl);
            });
        };
    }, []);

    const fetchImages = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        setFetchError('');
        try {
            const { data, error } = await supabase
                .from('gallery')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;
            setImages(data || []);
        } catch (err) {
            console.error('Error fetching gallery images:', err?.message);
            setFetchError(err?.message || 'Failed to load gallery photos.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchImages();
    }, [fetchImages]);

    // Dynamic categories combining defaults + any custom categories in DB
    const categories = useMemo(() => {
        const set = new Set(DEFAULT_CATEGORIES);
        images.forEach((img) => {
            if (img.category) set.add(img.category);
        });
        return Array.from(set);
    }, [images]);

    // Group images into albums by batch_id (fallback to single-photo key)
    const albums = useMemo(() => {
        const map = new Map();
        images.forEach((img) => {
            const key = img.batch_id || `single-${img.id}`;
            if (!map.has(key)) {
                map.set(key, {
                    key,
                    batch_id: img.batch_id || null,
                    title: img.batch_title || img.title || 'Untitled Album',
                    category: img.category || 'Events',
                    year_tag: img.year_tag || '',
                    cover: img.image_url,
                    created_at: img.created_at,
                    photos: [],
                });
            }
            map.get(key).photos.push(img);
        });
        return Array.from(map.values());
    }, [images]);

    // Filter albums by category AND search across both album title AND individual photo captions
    const filteredAlbums = useMemo(() => {
        const q = searchTerm.trim().toLowerCase();
        return albums.filter((album) => {
            if (categoryFilter !== 'all' && album.category !== categoryFilter) return false;
            if (!q) return true;
            if (album.title?.toLowerCase().includes(q)) return true;
            if (String(album.year_tag || '').includes(q)) return true;
            return album.photos.some((p) => p.title?.toLowerCase().includes(q));
        });
    }, [albums, categoryFilter, searchTerm]);

    const activeAlbum = useMemo(
        () => albums.find((a) => a.key === openAlbumKey) || null,
        [albums, openAlbumKey]
    );

    // Clear stale openAlbumKey if the album was emptied/deleted
    useEffect(() => {
        if (openAlbumKey && !activeAlbum) {
            setOpenAlbumKey(null);
            setLightboxIndex(null);
        }
    }, [openAlbumKey, activeAlbum]);

    // Keyboard navigation for lightbox & Escape close for modals
    useEffect(() => {
        const onKeyDown = (e) => {
            if (lightboxIndex !== null && activeAlbum) {
                if (e.key === 'Escape') setLightboxIndex(null);
                else if (e.key === 'ArrowRight') {
                    setLightboxIndex((i) => (i + 1) % activeAlbum.photos.length);
                } else if (e.key === 'ArrowLeft') {
                    setLightboxIndex((i) => (i - 1 + activeAlbum.photos.length) % activeAlbum.photos.length);
                }
                return;
            }
            if (e.key === 'Escape') {
                if (editingPhoto && !savingPhotoEdit) setEditingPhoto(null);
                else if (editingAlbum && !savingAlbumEdit) setEditingAlbum(null);
                else if (showUploadModal && !uploading) handleCloseUploadModal();
                else if (openAlbumKey) setOpenAlbumKey(null);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [lightboxIndex, activeAlbum, editingPhoto, savingPhotoEdit, editingAlbum, savingAlbumEdit, showUploadModal, uploading, openAlbumKey]);

    // --- Upload Modal Helpers ---
    const openNewAlbumUploadModal = () => {
        setTargetExistingAlbum(null);
        setBatchTitle('');
        setBatchCategory('Events');
        setBatchYear(String(new Date().getFullYear()));
        setUrlInput('');
        setShowUploadModal(true);
    };

    const openAddToAlbumModal = (album) => {
        setTargetExistingAlbum(album);
        setBatchTitle(album.title);
        setBatchCategory(album.category || 'Events');
        setBatchYear(String(album.year_tag || new Date().getFullYear()));
        setUrlInput('');
        setShowUploadModal(true);
    };

    const handleCloseUploadModal = () => {
        pendingFiles.forEach((item) => {
            if (item.isObjectUrl && item.previewUrl) URL.revokeObjectURL(item.previewUrl);
        });
        setPendingFiles([]);
        setBatchTitle('');
        setUrlInput('');
        setTargetExistingAlbum(null);
        setUploadProgress({ done: 0, total: 0 });
        setShowUploadModal(false);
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

        const newEntries = await Promise.all(
            validFiles.map(async (rawFile) => {
                const safeFile = await snapshotFileToMemory(rawFile);
                return {
                    id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                    file: safeFile,
                    url: null,
                    previewUrl: URL.createObjectURL(safeFile),
                    isObjectUrl: true,
                    title: (rawFile.name || 'Photo').replace(/\.[^/.]+$/, ''),
                };
            })
        );

        setPendingFiles((prev) => [...prev, ...newEntries]);
    };

    const handleAddImageUrl = () => {
        const trimmed = urlInput.trim();
        if (!trimmed) return;
        if (!isValidHttpUrl(trimmed)) {
            toast.error('Please enter a valid http:// or https:// image URL.');
            return;
        }
        setPendingFiles((prev) => [
            ...prev,
            {
                id: `url-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                file: null,
                url: trimmed,
                previewUrl: trimmed,
                isObjectUrl: false,
                title: batchTitle.trim() || 'Gallery Photo',
            },
        ]);
        setUrlInput('');
    };

    const handlePendingTitleChange = (id, newTitle) => {
        setPendingFiles((prev) => prev.map((item) => (item.id === id ? { ...item, title: newTitle } : item)));
    };

    const handleRemovePendingFile = (id) => {
        setPendingFiles((prev) => {
            const removed = prev.find((item) => item.id === id);
            if (removed?.isObjectUrl && removed.previewUrl) URL.revokeObjectURL(removed.previewUrl);
            return prev.filter((item) => item.id !== id);
        });
    };

    const handleUploadBatch = async () => {
        if (pendingFiles.length === 0) {
            toast.error('Please select at least one photo or add an image URL.');
            return;
        }
        if (!batchTitle.trim()) {
            toast.error('Please enter an album title.');
            return;
        }

        const parsedYear = parseInt(batchYear, 10);
        const safeYear =
            !Number.isNaN(parsedYear) && parsedYear >= 1950 && parsedYear <= 2100
                ? parsedYear
                : new Date().getFullYear();

        setUploading(true);
        setUploadProgress({ done: 0, total: pendingFiles.length });

        const batchId = targetExistingAlbum?.batch_id || crypto.randomUUID();

        // If adding to a legacy single-photo album that didn't have a batch_id yet, assign it one
        if (targetExistingAlbum && !targetExistingAlbum.batch_id && targetExistingAlbum.photos.length > 0) {
            const existingIds = targetExistingAlbum.photos.map((p) => p.id);
            await supabase
                .from('gallery')
                .update({ batch_id: batchId, batch_title: batchTitle.trim() })
                .in('id', existingIds);
        }

        let successCount = 0;
        const failedEntries = [];

        for (const entry of pendingFiles) {
            try {
                let imageUrl = entry.url;
                if (entry.file) {
                    const uploaded = await uploadImageSmart(entry.file, {
                        bucket: STORAGE_BUCKET,
                        folder: 'albums',
                        maxDimension: 1400,
                        quality: 0.82,
                    });
                    imageUrl = uploaded.url;
                }

                const { error } = await supabase.from('gallery').insert([
                    {
                        title: entry.title?.trim() || 'Untitled Photo',
                        image_url: imageUrl,
                        category: batchCategory || 'Events',
                        year_tag: safeYear,
                        batch_id: batchId,
                        batch_title: batchTitle.trim(),
                    },
                ]);

                if (error) throw error;
                successCount++;
                if (entry.isObjectUrl && entry.previewUrl) URL.revokeObjectURL(entry.previewUrl);
            } catch (err) {
                console.error(`Failed to upload "${entry.title}":`, err?.message);
                failedEntries.push(entry);
            } finally {
                setUploadProgress((prev) => ({ ...prev, done: prev.done + 1 }));
            }
        }

        setUploading(false);
        await fetchImages(true);

        if (failedEntries.length === 0) {
            toast.success(`Uploaded ${successCount} photo(s) successfully!`);
            if (targetExistingAlbum) setOpenAlbumKey(batchId);
            handleCloseUploadModal();
        } else {
            // Keep failed entries in queue so admin can retry them!
            setPendingFiles(failedEntries);
            toast.warning(
                `Uploaded ${successCount} photo(s). ${failedEntries.length} failed and remain in the queue for retry.`
            );
        }
    };

    // --- Edit Album Metadata (Rename, Category, Year across all photos in album) ---
    const openEditAlbumModal = (album) => {
        setEditingAlbum(album);
        setAlbumEditForm({
            title: album.title || '',
            category: album.category || 'Events',
            year_tag: album.year_tag ? String(album.year_tag) : String(new Date().getFullYear()),
        });
    };

    const handleSaveAlbumEdit = async (e) => {
        e.preventDefault();
        if (!editingAlbum) return;
        const trimmedTitle = albumEditForm.title.trim();
        if (!trimmedTitle) {
            toast.error('Album title cannot be empty.');
            return;
        }
        const parsedYear = parseInt(albumEditForm.year_tag, 10);
        const safeYear =
            !Number.isNaN(parsedYear) && parsedYear >= 1950 && parsedYear <= 2100
                ? parsedYear
                : null;

        setSavingAlbumEdit(true);
        try {
            const ids = editingAlbum.photos.map((p) => p.id);
            const updates = {
                batch_title: trimmedTitle,
                category: albumEditForm.category || 'Events',
                year_tag: safeYear,
            };

            const { error } = await supabase.from('gallery').update(updates).in('id', ids);
            if (error) throw error;

            setImages((prev) =>
                prev.map((img) => (ids.includes(img.id) ? { ...img, ...updates } : img))
            );
            toast.success('Album details updated!');
            setEditingAlbum(null);
        } catch (err) {
            toast.error(`Failed to update album: ${err?.message}`);
        } finally {
            setSavingAlbumEdit(false);
        }
    };

    // --- Edit Single Photo Caption / Metadata ---
    const openEditPhotoModal = (photo) => {
        setEditingPhoto(photo);
        setPhotoEditForm({
            title: photo.title || '',
            category: photo.category || 'Events',
            year_tag: photo.year_tag ? String(photo.year_tag) : '',
        });
    };

    const handleSavePhotoEdit = async (e) => {
        e.preventDefault();
        if (!editingPhoto) return;
        const trimmedTitle = photoEditForm.title.trim();
        if (!trimmedTitle) {
            toast.error('Photo caption cannot be empty.');
            return;
        }
        const parsedYear = parseInt(photoEditForm.year_tag, 10);
        const safeYear =
            !Number.isNaN(parsedYear) && parsedYear >= 1950 && parsedYear <= 2100
                ? parsedYear
                : null;

        setSavingPhotoEdit(true);
        try {
            const updates = {
                title: trimmedTitle,
                category: photoEditForm.category || 'Events',
                year_tag: safeYear,
            };
            const { error } = await supabase
                .from('gallery')
                .update(updates)
                .eq('id', editingPhoto.id);
            if (error) throw error;

            setImages((prev) =>
                prev.map((img) => (img.id === editingPhoto.id ? { ...img, ...updates } : img))
            );
            toast.success('Photo updated successfully!');
            setEditingPhoto(null);
        } catch (err) {
            toast.error(`Failed to update photo: ${err?.message}`);
        } finally {
            setSavingPhotoEdit(false);
        }
    };

    // --- Delete Single Photo ---
    const handleDeleteImage = async (photo) => {
        const ok = await confirm({
            title: 'Delete Photo Permanently?',
            message: `Remove "${photo.title || 'this photo'}" from the live gallery?`,
            confirmText: 'Delete Photo',
            variant: 'danger',
        });
        if (!ok) return;

        try {
            const { error } = await supabase.from('gallery').delete().eq('id', photo.id);
            if (error) throw error;

            await deleteStorageImageIfOwned(photo.image_url, STORAGE_BUCKET);
            setImages((prev) => prev.filter((img) => img.id !== photo.id));
            toast.success('Photo deleted from gallery.');
        } catch (err) {
            toast.error(`Failed to delete photo: ${err?.message}`);
        }
    };

    // --- Delete Whole Album ---
    const handleDeleteAlbum = async (album) => {
        const ok = await confirm({
            title: 'Delete Entire Album?',
            message: `Delete "${album.title}" and all ${album.photos.length} photo(s) permanently?`,
            confirmText: `Delete ${album.photos.length} Photo(s)`,
            variant: 'danger',
        });
        if (!ok) return;

        try {
            const ids = album.photos.map((p) => p.id);
            const { error } = await supabase.from('gallery').delete().in('id', ids);
            if (error) throw error;

            for (const p of album.photos) {
                await deleteStorageImageIfOwned(p.image_url, STORAGE_BUCKET);
            }

            setImages((prev) => prev.filter((img) => !ids.includes(img.id)));
            if (openAlbumKey === album.key) setOpenAlbumKey(null);
            toast.success(`Deleted album "${album.title}".`);
        } catch (err) {
            toast.error(`Failed to delete album: ${err?.message}`);
        }
    };

    return (
        <AdminLayout title="Photo Gallery">
            <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
                    <div>
                        <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
                            <Images size={22} className="text-emerald-400 shrink-0" />
                            <span>Photo Gallery &amp; Albums</span>
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-400 mt-1">
                            Upload photos in bulk as albums, edit album info &amp; captions, add photos, or remove items.
                        </p>
                    </div>

                    <div className="flex items-center gap-2.5">
                        <button
                            type="button"
                            onClick={() => fetchImages()}
                            aria-label="Refresh gallery"
                            className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white transition-colors"
                        >
                            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                        </button>
                        <button
                            type="button"
                            onClick={openNewAlbumUploadModal}
                            className="flex-1 sm:flex-none px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/40"
                        >
                            <FolderPlus size={16} />
                            <span>Upload Album</span>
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
                            onClick={() => fetchImages()}
                            className="px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 font-semibold text-xs"
                        >
                            Retry
                        </button>
                    </div>
                )}

                {/* Search & Category Filter Row */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="relative flex-1 max-w-md">
                        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Search by album title, caption, or year..."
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

                    <div className="flex flex-wrap items-center gap-2.5">
                        <div className="relative flex items-center">
                            <Filter size={14} className="absolute left-3 text-slate-400 pointer-events-none" />
                            <select
                                aria-label="Filter by category"
                                value={categoryFilter}
                                onChange={(e) => setCategoryFilter(e.target.value)}
                                className="pl-9 pr-4 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-emerald-500"
                            >
                                <option value="all">All Categories</option>
                                {categories.map((cat) => (
                                    <option key={cat} value={cat}>
                                        {cat}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-semibold text-slate-300 flex items-center gap-2">
                            <Layers size={14} className="text-emerald-400" />
                            <span>
                                {filteredAlbums.length} Album{filteredAlbums.length === 1 ? '' : 's'} · {images.length} Photo{images.length === 1 ? '' : 's'}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Albums Grid */}
                {loading ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                        {[1, 2, 3, 4].map((n) => (
                            <div
                                key={n}
                                className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden animate-pulse"
                            >
                                <div className="aspect-[4/3] bg-slate-800" />
                                <div className="p-4 space-y-2">
                                    <div className="h-4 bg-slate-800 rounded w-3/4" />
                                    <div className="h-3 bg-slate-800/70 rounded w-1/2" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : filteredAlbums.length === 0 ? (
                    <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-12 text-center space-y-3">
                        <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-800 flex items-center justify-center text-slate-500">
                            <ImageIcon size={26} />
                        </div>
                        <h2 className="text-lg font-bold text-white">No Albums Found</h2>
                        <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto">
                            {searchTerm || categoryFilter !== 'all'
                                ? 'No albums or photos match your current filter.'
                                : 'Start building the OBA gallery by uploading your first photo album.'}
                        </p>
                        <button
                            type="button"
                            onClick={openNewAlbumUploadModal}
                            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white inline-flex items-center gap-2"
                        >
                            <Upload size={14} /> Upload First Album
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                        {filteredAlbums.map((album) => (
                            <div
                                key={album.key}
                                className="bg-slate-900 border border-slate-800 hover:border-emerald-500/40 rounded-2xl overflow-hidden flex flex-col transition-all shadow-lg group"
                            >
                                {/* Clickable Cover */}
                                <button
                                    type="button"
                                    onClick={() => setOpenAlbumKey(album.key)}
                                    className="relative aspect-[4/3] bg-slate-950 overflow-hidden text-left w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                                >
                                    <img
                                        src={album.cover}
                                        alt={album.title}
                                        loading="lazy"
                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
                                    <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-slate-950/80 border border-slate-700/70 text-[10px] font-bold text-emerald-400 backdrop-blur-md">
                                        {album.category}
                                    </span>
                                    <span className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-slate-950/80 border border-slate-700/70 text-[10px] font-bold text-white flex items-center gap-1 backdrop-blur-md">
                                        <Images size={11} className="text-emerald-400" />
                                        {album.photos.length}
                                    </span>
                                </button>

                                {/* Always-Visible Metadata & Mobile-Friendly Actions */}
                                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                                    <div className="min-w-0">
                                        <h3
                                            onClick={() => setOpenAlbumKey(album.key)}
                                            className="text-sm font-bold text-white truncate cursor-pointer hover:text-emerald-400 transition-colors"
                                        >
                                            {album.title}
                                        </h3>
                                        <p className="text-[11px] text-slate-400 mt-0.5">
                                            {[album.year_tag, `${album.photos.length} photo${album.photos.length === 1 ? '' : 's'}`]
                                                .filter(Boolean)
                                                .join(' · ')}
                                        </p>
                                    </div>

                                    <div className="flex items-center gap-2 pt-2 border-t border-slate-800/80">
                                        <button
                                            type="button"
                                            onClick={() => setOpenAlbumKey(album.key)}
                                            className="flex-1 py-2 px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white transition-colors"
                                        >
                                            Open
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => openEditAlbumModal(album)}
                                            aria-label={`Edit album ${album.title}`}
                                            title="Edit album details"
                                            className="p-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 transition-colors"
                                        >
                                            <Pencil size={14} />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleDeleteAlbum(album)}
                                            aria-label={`Delete album ${album.title}`}
                                            title="Delete album"
                                            className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 transition-colors"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Album Detail Modal */}
            {activeAlbum && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label={activeAlbum.title}
                    className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 animate-fadeIn"
                    onClick={() => setOpenAlbumKey(null)}
                >
                    <div
                        className="w-full max-w-6xl max-h-[92vh] bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Sticky Album Header */}
                        <div className="px-4 sm:px-6 py-4 border-b border-slate-800 bg-slate-900/95 flex flex-wrap items-center justify-between gap-3 shrink-0">
                            <div className="min-w-0 flex-1">
                                <h2 className="text-base sm:text-xl font-extrabold text-white truncate">
                                    {activeAlbum.title}
                                </h2>
                                <p className="text-xs text-slate-400 mt-0.5">
                                    {[activeAlbum.category, activeAlbum.year_tag, `${activeAlbum.photos.length} photo(s)`]
                                        .filter(Boolean)
                                        .join(' · ')}
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => openAddToAlbumModal(activeAlbum)}
                                    className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5"
                                >
                                    <Plus size={14} /> Add Photos
                                </button>
                                <button
                                    type="button"
                                    onClick={() => openEditAlbumModal(activeAlbum)}
                                    className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5"
                                >
                                    <Pencil size={13} /> Edit Album
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleDeleteAlbum(activeAlbum)}
                                    className="px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-bold flex items-center gap-1.5"
                                >
                                    <Trash2 size={13} /> Delete Album
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setOpenAlbumKey(null)}
                                    aria-label="Close album view"
                                    className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
                                >
                                    <X size={18} />
                                </button>
                            </div>
                        </div>

                        {/* Photos Grid inside Album */}
                        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                                {activeAlbum.photos.map((photo, idx) => (
                                    <div
                                        key={photo.id}
                                        className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden flex flex-col"
                                    >
                                        <div className="relative aspect-[4/3] bg-slate-900 overflow-hidden">
                                            <img
                                                src={photo.image_url}
                                                alt={photo.title || 'Gallery photo'}
                                                loading="lazy"
                                                onClick={() => setLightboxIndex(idx)}
                                                className="w-full h-full object-cover cursor-pointer hover:scale-105 transition-transform duration-300"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setLightboxIndex(idx)}
                                                aria-label="View full size"
                                                className="absolute top-2 right-2 p-1.5 rounded-lg bg-slate-950/80 hover:bg-emerald-600 text-white transition-colors"
                                            >
                                                <Maximize2 size={13} />
                                            </button>
                                        </div>

                                        {/* Always-visible caption + edit/delete buttons (mobile-friendly!) */}
                                        <div className="p-3 flex items-center justify-between gap-2">
                                            <p className="text-xs font-medium text-slate-200 truncate flex-1" title={photo.title}>
                                                {photo.title || 'Untitled Photo'}
                                            </p>
                                            <div className="flex items-center gap-1 shrink-0">
                                                <button
                                                    type="button"
                                                    onClick={() => openEditPhotoModal(photo)}
                                                    aria-label="Edit photo caption"
                                                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-emerald-600 text-slate-300 hover:text-white transition-colors"
                                                >
                                                    <Pencil size={13} />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteImage(photo)}
                                                    aria-label="Delete photo"
                                                    className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-600 text-rose-400 hover:text-white transition-colors"
                                                >
                                                    <Trash2 size={13} />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Fullscreen Lightbox */}
            {activeAlbum && lightboxIndex !== null && activeAlbum.photos[lightboxIndex] && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Photo lightbox"
                    className="fixed inset-0 z-[60] bg-black/95 backdrop-blur-md flex flex-col items-center justify-center p-4"
                    onClick={() => setLightboxIndex(null)}
                >
                    <button
                        type="button"
                        onClick={() => setLightboxIndex(null)}
                        aria-label="Close lightbox"
                        className="absolute top-4 right-4 p-2.5 rounded-full bg-slate-900/80 hover:bg-slate-800 text-white z-10"
                    >
                        <X size={20} />
                    </button>

                    {activeAlbum.photos.length > 1 && (
                        <>
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setLightboxIndex(
                                        (lightboxIndex - 1 + activeAlbum.photos.length) % activeAlbum.photos.length
                                    );
                                }}
                                aria-label="Previous photo"
                                className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-slate-900/80 hover:bg-emerald-600 text-white z-10"
                            >
                                <ChevronLeft size={22} />
                            </button>
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setLightboxIndex((lightboxIndex + 1) % activeAlbum.photos.length);
                                }}
                                aria-label="Next photo"
                                className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-slate-900/80 hover:bg-emerald-600 text-white z-10"
                            >
                                <ChevronRight size={22} />
                            </button>
                        </>
                    )}

                    <div
                        className="max-w-5xl max-h-[82vh] flex flex-col items-center gap-3"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <img
                            src={activeAlbum.photos[lightboxIndex].image_url}
                            alt={activeAlbum.photos[lightboxIndex].title || 'Photo'}
                            className="max-h-[75vh] max-w-full object-contain rounded-xl shadow-2xl"
                        />
                        <div className="text-center">
                            <p className="text-sm font-bold text-white">
                                {activeAlbum.photos[lightboxIndex].title || 'Untitled Photo'}
                            </p>
                            <p className="text-xs text-slate-400">
                                {lightboxIndex + 1} of {activeAlbum.photos.length}
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Upload / Add Photos Modal */}
            {showUploadModal && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Upload gallery photos"
                    className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-fadeIn"
                    onClick={() => !uploading && handleCloseUploadModal()}
                >
                    <div
                        className="w-full max-w-3xl max-h-[92vh] bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-scaleIn"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
                            <div className="min-w-0">
                                <h2 className="text-base sm:text-lg font-extrabold text-white truncate">
                                    {targetExistingAlbum
                                        ? `Add Photos to "${targetExistingAlbum.title}"`
                                        : 'Upload New Photo Album'}
                                </h2>
                                <p className="text-[11px] text-slate-400">
                                    Images are automatically optimized for fast loading on all devices.
                                </p>
                            </div>
                            <button
                                type="button"
                                disabled={uploading}
                                onClick={handleCloseUploadModal}
                                aria-label="Close upload modal"
                                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
                            {/* Album Metadata */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div className="sm:col-span-3">
                                    <label htmlFor="album-title-input" className="block text-xs font-bold text-slate-300 mb-1.5">
                                        Album Title *
                                    </label>
                                    <input
                                        id="album-title-input"
                                        type="text"
                                        disabled={Boolean(targetExistingAlbum)}
                                        value={batchTitle}
                                        onChange={(e) => setBatchTitle(e.target.value)}
                                        placeholder="e.g., Annual Reunion Dinner 2026"
                                        className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 disabled:opacity-60"
                                    />
                                </div>

                                <div className="sm:col-span-2">
                                    <label htmlFor="album-category-input" className="block text-xs font-bold text-slate-300 mb-1.5">
                                        Category
                                    </label>
                                    <select
                                        id="album-category-input"
                                        value={batchCategory}
                                        onChange={(e) => setBatchCategory(e.target.value)}
                                        className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
                                    >
                                        {categories.map((cat) => (
                                            <option key={cat} value={cat}>
                                                {cat}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label htmlFor="album-year-input" className="block text-xs font-bold text-slate-300 mb-1.5">
                                        Year
                                    </label>
                                    <input
                                        id="album-year-input"
                                        type="number"
                                        min="1950"
                                        max="2100"
                                        value={batchYear}
                                        onChange={(e) => setBatchYear(e.target.value)}
                                        className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
                                    />
                                </div>
                            </div>

                            {/* File Picker */}
                            <div
                                onClick={() => fileInputRef.current?.click()}
                                className="border-2 border-dashed border-slate-700 hover:border-emerald-500/60 bg-slate-950/60 rounded-2xl p-6 text-center cursor-pointer transition-colors"
                            >
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="image/*"
                                    multiple
                                    onChange={handleFilesSelected}
                                    className="hidden"
                                />
                                <Upload size={26} className="mx-auto text-emerald-400 mb-2" />
                                <p className="text-sm font-bold text-white">
                                    Select Photos from Device
                                </p>
                                <p className="text-xs text-slate-400 mt-1">
                                    Select multiple photos at once — JPG, PNG, WebP supported
                                </p>
                            </div>

                            {/* Or Paste Image URL */}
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
                                        placeholder="Or paste an external image URL (https://...)"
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

                            {/* Pending Queue with Caption Editors */}
                            {pendingFiles.length > 0 && (
                                <div className="space-y-3">
                                    <p className="text-xs font-bold text-slate-300">
                                        Ready to Upload ({pendingFiles.length} photo{pendingFiles.length === 1 ? '' : 's'})
                                    </p>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        {pendingFiles.map((entry) => (
                                            <div
                                                key={entry.id}
                                                className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-950 border border-slate-800"
                                            >
                                                <img
                                                    src={entry.previewUrl}
                                                    alt={entry.title}
                                                    className="w-16 h-16 rounded-lg object-cover shrink-0 bg-slate-900"
                                                />
                                                <div className="flex-1 min-w-0">
                                                    <input
                                                        type="text"
                                                        value={entry.title}
                                                        onChange={(e) => handlePendingTitleChange(entry.id, e.target.value)}
                                                        placeholder="Photo caption..."
                                                        className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-emerald-500"
                                                    />
                                                </div>
                                                <button
                                                    type="button"
                                                    disabled={uploading}
                                                    onClick={() => handleRemovePendingFile(entry.id)}
                                                    aria-label="Remove from queue"
                                                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 shrink-0"
                                                >
                                                    <X size={15} />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Progress Bar */}
                            {uploading && (
                                <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-2">
                                    <div className="flex items-center justify-between text-xs font-bold text-emerald-300">
                                        <span className="flex items-center gap-2">
                                            <Loader2 size={14} className="animate-spin" /> Uploading photos...
                                        </span>
                                        <span>
                                            {uploadProgress.done} / {uploadProgress.total}
                                        </span>
                                    </div>
                                    <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                                        <div
                                            className="h-full bg-emerald-500 transition-all duration-300"
                                            style={{
                                                width: `${
                                                    uploadProgress.total
                                                        ? Math.round((uploadProgress.done / uploadProgress.total) * 100)
                                                        : 0
                                                }%`,
                                            }}
                                        />
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="px-5 py-4 border-t border-slate-800 flex items-center justify-end gap-3 shrink-0">
                            <button
                                type="button"
                                disabled={uploading}
                                onClick={handleCloseUploadModal}
                                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs sm:text-sm font-bold"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={uploading || pendingFiles.length === 0}
                                onClick={handleUploadBatch}
                                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs sm:text-sm font-bold flex items-center gap-2 shadow-lg shadow-emerald-950/40"
                            >
                                {uploading ? (
                                    <>
                                        <Loader2 size={15} className="animate-spin" />
                                        <span>Uploading...</span>
                                    </>
                                ) : (
                                    <>
                                        <CheckCircle2 size={15} />
                                        <span>
                                            Upload {pendingFiles.length > 0 ? `(${pendingFiles.length})` : ''}
                                        </span>
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Edit Album Metadata Modal */}
            {editingAlbum && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Edit album details"
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn"
                    onClick={() => !savingAlbumEdit && setEditingAlbum(null)}
                >
                    <div
                        className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5 animate-scaleIn"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between">
                            <h2 className="text-lg font-extrabold text-white">Edit Album Details</h2>
                            <button
                                type="button"
                                onClick={() => setEditingAlbum(null)}
                                aria-label="Close"
                                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <form onSubmit={handleSaveAlbumEdit} className="space-y-4">
                            <div>
                                <label htmlFor="edit-album-title" className="block text-xs font-bold text-slate-300 mb-1.5">
                                    Album Title *
                                </label>
                                <input
                                    id="edit-album-title"
                                    type="text"
                                    required
                                    value={albumEditForm.title}
                                    onChange={(e) => setAlbumEditForm((f) => ({ ...f, title: e.target.value }))}
                                    className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label htmlFor="edit-album-cat" className="block text-xs font-bold text-slate-300 mb-1.5">
                                        Category
                                    </label>
                                    <select
                                        id="edit-album-cat"
                                        value={albumEditForm.category}
                                        onChange={(e) => setAlbumEditForm((f) => ({ ...f, category: e.target.value }))}
                                        className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
                                    >
                                        {categories.map((cat) => (
                                            <option key={cat} value={cat}>
                                                {cat}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label htmlFor="edit-album-year" className="block text-xs font-bold text-slate-300 mb-1.5">
                                        Year
                                    </label>
                                    <input
                                        id="edit-album-year"
                                        type="number"
                                        min="1950"
                                        max="2100"
                                        value={albumEditForm.year_tag}
                                        onChange={(e) => setAlbumEditForm((f) => ({ ...f, year_tag: e.target.value }))}
                                        className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
                                    />
                                </div>
                            </div>

                            <div className="flex justify-end gap-2.5 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setEditingAlbum(null)}
                                    className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={savingAlbumEdit}
                                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-xs font-bold text-white flex items-center gap-1.5"
                                >
                                    {savingAlbumEdit ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                                    <span>Save Album</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Edit Single Photo Modal */}
            {editingPhoto && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Edit photo caption"
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn"
                    onClick={() => !savingPhotoEdit && setEditingPhoto(null)}
                >
                    <div
                        className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5 animate-scaleIn"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between">
                            <h2 className="text-lg font-extrabold text-white">Edit Photo Details</h2>
                            <button
                                type="button"
                                onClick={() => setEditingPhoto(null)}
                                aria-label="Close"
                                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="aspect-[16/9] rounded-2xl overflow-hidden bg-slate-950 border border-slate-800">
                            <img
                                src={editingPhoto.image_url}
                                alt={editingPhoto.title}
                                className="w-full h-full object-contain"
                            />
                        </div>

                        <form onSubmit={handleSavePhotoEdit} className="space-y-4">
                            <div>
                                <label htmlFor="edit-photo-title" className="block text-xs font-bold text-slate-300 mb-1.5">
                                    Photo Caption *
                                </label>
                                <input
                                    id="edit-photo-title"
                                    type="text"
                                    required
                                    value={photoEditForm.title}
                                    onChange={(e) => setPhotoEditForm((f) => ({ ...f, title: e.target.value }))}
                                    className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label htmlFor="edit-photo-cat" className="block text-xs font-bold text-slate-300 mb-1.5">
                                        Category
                                    </label>
                                    <select
                                        id="edit-photo-cat"
                                        value={photoEditForm.category}
                                        onChange={(e) => setPhotoEditForm((f) => ({ ...f, category: e.target.value }))}
                                        className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
                                    >
                                        {categories.map((cat) => (
                                            <option key={cat} value={cat}>
                                                {cat}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label htmlFor="edit-photo-year" className="block text-xs font-bold text-slate-300 mb-1.5">
                                        Year
                                    </label>
                                    <input
                                        id="edit-photo-year"
                                        type="number"
                                        min="1950"
                                        max="2100"
                                        value={photoEditForm.year_tag}
                                        onChange={(e) => setPhotoEditForm((f) => ({ ...f, year_tag: e.target.value }))}
                                        className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
                                    />
                                </div>
                            </div>

                            <div className="flex justify-end gap-2.5 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setEditingPhoto(null)}
                                    className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={savingPhotoEdit}
                                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-xs font-bold text-white flex items-center gap-1.5"
                                >
                                    {savingPhotoEdit ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                                    <span>Save Photo</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
