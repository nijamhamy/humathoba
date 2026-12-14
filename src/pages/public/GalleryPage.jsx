import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Helmet } from 'react-helmet-async';
import { motion } from 'framer-motion';
import {
    ImageIcon,
    Calendar,
    X,
    ChevronLeft,
    ChevronRight,
    Maximize2,
    Images,
    ArrowLeft,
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

export default function GalleryPage() {
    const [images, setImages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [fetchError, setFetchError] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('All');

    const [openAlbumKey, setOpenAlbumKey] = useState(null);
    const [lightboxIndex, setLightboxIndex] = useState(null);
    const touchStartX = useRef(null);

    const fetchGallery = async () => {
        setLoading(true);
        setFetchError('');
        try {
            const { data, error } = await supabase
                .from('gallery')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;
            setImages(data || []);
        } catch (err) {
            console.error('Error fetching gallery:', err.message);
            setFetchError('Unable to load gallery photos right now.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchGallery();
    }, []);

    const categories = useMemo(() => {
        const set = new Set(['All']);
        images.forEach((img) => {
            if (img.category) set.add(img.category);
        });
        return Array.from(set);
    }, [images]);

    const albums = useMemo(() => {
        const map = new Map();
        images.forEach((img) => {
            const key = img.batch_id || `single-${img.id}`;
            if (!map.has(key)) {
                map.set(key, {
                    key,
                    title: img.batch_title || img.title || 'Alumni Album',
                    category: img.category || 'Events',
                    year_tag: img.year_tag || '',
                    cover: img,
                    photos: [],
                    count: 0,
                });
            }
            const album = map.get(key);
            album.photos.push(img);
            album.count = album.photos.length;
        });
        return Array.from(map.values());
    }, [images]);

    const filteredAlbums = useMemo(
        () =>
            selectedCategory === 'All'
                ? albums
                : albums.filter((a) => a.category === selectedCategory),
        [albums, selectedCategory]
    );

    const activeAlbum = useMemo(
        () => albums.find((a) => a.key === openAlbumKey) || null,
        [albums, openAlbumKey]
    );

    const lightboxPhotos = activeAlbum ? activeAlbum.photos : [];

    const closeAlbumView = () => {
        setOpenAlbumKey(null);
        setLightboxIndex(null);
    };

    const nextPhoto = useCallback(() => {
        setLightboxIndex((prev) => (prev === null || lightboxPhotos.length === 0 ? prev : (prev + 1) % lightboxPhotos.length));
    }, [lightboxPhotos.length]);

    const prevPhoto = useCallback(() => {
        setLightboxIndex((prev) =>
            prev === null || lightboxPhotos.length === 0
                ? prev
                : (prev - 1 + lightboxPhotos.length) % lightboxPhotos.length
        );
    }, [lightboxPhotos.length]);

    useEffect(() => {
        const onKeyDown = (e) => {
            if (lightboxIndex !== null) {
                if (e.key === 'Escape') setLightboxIndex(null);
                if (e.key === 'ArrowRight') nextPhoto();
                if (e.key === 'ArrowLeft') prevPhoto();
            } else if (activeAlbum && e.key === 'Escape') {
                closeAlbumView();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [lightboxIndex, activeAlbum, nextPhoto, prevPhoto]);

    const openAlbum = (album) => {
        setOpenAlbumKey(album.key);
        if (album.count === 1) {
            setLightboxIndex(0);
        }
    };

    return (
        <div className="bg-slate-950 min-h-screen text-slate-100 flex flex-col justify-between font-sans selection:bg-emerald-500 selection:text-white overflow-x-hidden">
            <Helmet>
                <title>Photo Gallery | Majlisul Hamiyyeen OBA</title>
                <meta
                    name="description"
                    content="Explore memorable photos and event albums from Al Hamiya Arabic College Old Boys Association."
                />
            </Helmet>

            <Navbar />

            <main className="flex-grow pt-16 sm:pt-[72px]">
                {/* Ambient Hero */}
                <section className="relative py-8 sm:py-12 px-4 sm:px-6 lg:px-8 overflow-hidden">
                    <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(20,184,166,0.14),transparent_55%)] pointer-events-none"
                    />
                    <div className="max-w-3xl mx-auto text-center relative z-10 space-y-4">
                        <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={0}>
                            <span className="inline-flex items-center gap-2 text-[11px] sm:text-xs font-bold uppercase tracking-wider text-teal-400 bg-teal-500/10 px-4 py-1.5 rounded-full border border-teal-500/25">
                                <span className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-pulse" />
                                Memories &amp; Moments
                            </span>
                        </motion.div>

                        <motion.h1
                            variants={fadeUp}
                            initial="hidden"
                            animate="visible"
                            custom={0.08}
                            className="text-3xl sm:text-5xl font-black text-white tracking-tight"
                        >
                            Photo <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400">Gallery</span>
                        </motion.h1>

                        <motion.p
                            variants={fadeUp}
                            initial="hidden"
                            animate="visible"
                            custom={0.16}
                            className="text-slate-300 text-sm sm:text-base leading-relaxed"
                        >
                            Relive reunions, graduation milestones, campus events, and cherished gatherings of Majlisul Hamiyyeen.
                        </motion.p>
                    </div>
                </section>

                {/* Category Filter Pills + Albums Grid */}
                <section className="pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-8">
                    <div className="flex flex-wrap items-center justify-center gap-2">
                        {categories.map((cat) => (
                            <button
                                key={cat}
                                type="button"
                                onClick={() => setSelectedCategory(cat)}
                                className={`px-4 py-2 rounded-full text-xs font-bold border transition-all ${
                                    selectedCategory === cat
                                        ? 'bg-emerald-600 text-white border-emerald-500 shadow-lg shadow-emerald-950/40'
                                        : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700 hover:text-white'
                                }`}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>

                    {loading ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                            {[1, 2, 3, 4, 5, 6].map((n) => (
                                <div key={n} className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden animate-pulse">
                                    <div className="aspect-video bg-slate-800" />
                                    <div className="p-5 space-y-2">
                                        <div className="h-3 bg-slate-800 rounded w-1/4" />
                                        <div className="h-5 bg-slate-800 rounded w-3/4" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : fetchError ? (
                        <div className="bg-rose-500/10 border border-rose-500/30 rounded-3xl p-10 text-center text-rose-200 space-y-3">
                            <p className="text-sm font-medium">{fetchError}</p>
                            <button
                                type="button"
                                onClick={fetchGallery}
                                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold"
                            >
                                Retry
                            </button>
                        </div>
                    ) : filteredAlbums.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                            {filteredAlbums.map((album, idx) => (
                                <motion.button
                                    key={album.key}
                                    type="button"
                                    initial={{ opacity: 0, y: 20 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true, amount: 0.15 }}
                                    transition={{ duration: 0.4, delay: Math.min(idx * 0.04, 0.25) }}
                                    whileHover={{ y: -5 }}
                                    onClick={() => openAlbum(album)}
                                    className="bg-slate-900/80 border border-slate-800 hover:border-emerald-500/40 rounded-3xl overflow-hidden group shadow-xl flex flex-col text-left transition-colors"
                                >
                                    <div className="relative overflow-hidden aspect-video w-full bg-slate-950">
                                        <img
                                            src={album.cover.image_url}
                                            alt={album.title}
                                            loading="lazy"
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                        />
                                        {album.year_tag && (
                                            <div className="absolute top-3 right-3 bg-slate-950/80 backdrop-blur-md px-2.5 py-1 rounded-full text-[10px] font-bold text-emerald-400 border border-slate-800 flex items-center gap-1">
                                                <Calendar size={11} />
                                                <span>{album.year_tag}</span>
                                            </div>
                                        )}
                                        {album.count > 1 && (
                                            <div className="absolute top-3 left-3 bg-emerald-600/90 backdrop-blur-md px-2.5 py-1 rounded-full text-[10px] font-bold text-white flex items-center gap-1 shadow-md">
                                                <Images size={11} />
                                                <span>{album.count} photos</span>
                                            </div>
                                        )}
                                        <div className="absolute inset-0 bg-slate-950/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                            <div className="bg-emerald-600/90 p-3 rounded-full shadow-lg text-white">
                                                <Maximize2 size={18} />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="p-5 space-y-2 w-full">
                                        <span className="inline-block text-[10px] uppercase tracking-wider font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
                                            {album.category || 'Event'}
                                        </span>
                                        <h2 className="text-base font-bold text-white line-clamp-1 group-hover:text-emerald-400 transition-colors">
                                            {album.title}
                                        </h2>
                                    </div>
                                </motion.button>
                            ))}
                        </div>
                    ) : (
                        <div className="py-20 text-center bg-slate-900/50 border border-slate-800 rounded-3xl p-8 space-y-3">
                            <ImageIcon size={40} className="mx-auto text-slate-600" />
                            <h2 className="text-base font-bold text-slate-300">No Photos Found</h2>
                            <p className="text-xs text-slate-400 max-w-sm mx-auto">
                                No gallery images uploaded yet for this category.
                            </p>
                        </div>
                    )}
                </section>
            </main>

            {/* Album Detail Overlay */}
            {activeAlbum && lightboxIndex === null && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label={activeAlbum.title}
                    className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-xl overflow-y-auto animate-fadeIn"
                >
                    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
                        <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-4 sticky top-0 pt-2 bg-slate-950/95 backdrop-blur-xl z-10">
                            <div className="flex items-center gap-3 min-w-0">
                                <button
                                    type="button"
                                    onClick={closeAlbumView}
                                    aria-label="Back to gallery"
                                    className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white shrink-0"
                                >
                                    <ArrowLeft size={18} />
                                </button>
                                <div className="min-w-0">
                                    <h2 className="text-lg sm:text-xl font-extrabold text-white truncate">
                                        {activeAlbum.title}
                                    </h2>
                                    <p className="text-xs text-slate-400">
                                        {[`${activeAlbum.count} photos`, activeAlbum.category, activeAlbum.year_tag]
                                            .filter(Boolean)
                                            .join(' · ')}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={closeAlbumView}
                                aria-label="Close album"
                                className="p-2 rounded-full bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 shrink-0"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 pb-10">
                            {activeAlbum.photos.map((photo, index) => (
                                <button
                                    key={photo.id}
                                    type="button"
                                    onClick={() => setLightboxIndex(index)}
                                    className="relative aspect-square rounded-2xl overflow-hidden bg-slate-900 border border-slate-800 hover:border-emerald-500/40 group"
                                >
                                    <img
                                        src={photo.image_url}
                                        alt={photo.title || 'Gallery photo'}
                                        loading="lazy"
                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                    />
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* Fullscreen Lightbox */}
            {activeAlbum && lightboxIndex !== null && lightboxPhotos[lightboxIndex] && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Photo lightbox"
                    className="fixed inset-0 z-[70] bg-black/95 backdrop-blur-xl flex flex-col items-center justify-center p-4"
                    onClick={() => (activeAlbum.count === 1 ? closeAlbumView() : setLightboxIndex(null))}
                    onTouchStart={(e) => {
                        touchStartX.current = e.touches[0].clientX;
                    }}
                    onTouchEnd={(e) => {
                        if (touchStartX.current === null) return;
                        const diff = touchStartX.current - e.changedTouches[0].clientX;
                        if (diff > 50) nextPhoto();
                        else if (diff < -50) prevPhoto();
                        touchStartX.current = null;
                    }}
                >
                    <button
                        type="button"
                        onClick={() => (activeAlbum.count === 1 ? closeAlbumView() : setLightboxIndex(null))}
                        aria-label="Close lightbox"
                        className="absolute top-4 right-4 p-2.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white border border-slate-700 z-10"
                    >
                        <X size={20} />
                    </button>

                    {lightboxPhotos.length > 1 && (
                        <>
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    prevPhoto();
                                }}
                                aria-label="Previous photo"
                                className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 p-3 rounded-full bg-slate-900/90 hover:bg-emerald-600 text-white border border-slate-700 z-10"
                            >
                                <ChevronLeft size={22} />
                            </button>
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    nextPhoto();
                                }}
                                aria-label="Next photo"
                                className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 p-3 rounded-full bg-slate-900/90 hover:bg-emerald-600 text-white border border-slate-700 z-10"
                            >
                                <ChevronRight size={22} />
                            </button>
                        </>
                    )}

                    <div
                        className="max-w-5xl max-h-[85vh] flex flex-col items-center gap-3"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <img
                            src={lightboxPhotos[lightboxIndex].image_url}
                            alt={lightboxPhotos[lightboxIndex].title || 'Photo'}
                            className="max-h-[75vh] max-w-full object-contain rounded-2xl shadow-2xl border border-slate-800"
                        />
                        <div className="text-center">
                            <p className="text-sm font-bold text-white">
                                {lightboxPhotos[lightboxIndex].title || activeAlbum.title}
                            </p>
                            <p className="text-xs text-slate-400">
                                {lightboxIndex + 1} / {lightboxPhotos.length}
                            </p>
                        </div>
                    </div>
                </div>
            )}

            <Footer />
        </div>
    );
}
