import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { motion } from 'framer-motion';
import {
    Newspaper,
    Calendar,
    ArrowRight,
    Search,
    UserCheck,
    Images,
    X,
} from 'lucide-react';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import { supabase } from '../../supabaseClient';
import { formatDateSafe } from '../../utils/imageUtils';

const fadeUp = {
    hidden: { opacity: 0, y: 20 },
    visible: (delay = 0) => ({
        opacity: 1,
        y: 0,
        transition: { duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] },
    }),
};

const getPostImages = (post) => {
    if (Array.isArray(post?.images) && post.images.length > 0) return post.images.filter(Boolean);
    if (post?.featured_image_url) return [post.featured_image_url];
    return [];
};

export default function BlogPage() {
    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [fetchError, setFetchError] = useState('');
    const [searchTerm, setSearchTerm] = useState('');

    const fetchPublishedPosts = async () => {
        setLoading(true);
        setFetchError('');
        try {
            const { data, error } = await supabase
                .from('blog_posts')
                .select('*')
                .eq('status', 'published')
                .order('created_at', { ascending: false });

            if (error) throw error;
            setPosts(data || []);
        } catch (err) {
            console.error('Error fetching blog posts:', err.message);
            setFetchError('Unable to load news articles right now.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPublishedPosts();
    }, []);

    const filteredPosts = useMemo(() => {
        const q = searchTerm.trim().toLowerCase();
        if (!q) return posts;
        return posts.filter(
            (post) =>
                post.title?.toLowerCase().includes(q) ||
                post.content?.toLowerCase().includes(q) ||
                post.author_name?.toLowerCase().includes(q)
        );
    }, [posts, searchTerm]);

    const featuredPost = !searchTerm && filteredPosts.length > 0 ? filteredPosts[0] : null;
    const gridPosts = featuredPost ? filteredPosts.slice(1) : filteredPosts;

    return (
        <div className="bg-slate-950 min-h-screen text-slate-100 flex flex-col justify-between font-sans selection:bg-emerald-500 selection:text-white overflow-x-hidden">
            <Helmet>
                <title>News &amp; Articles | Majlisul Hamiyyeen OBA</title>
                <meta
                    name="description"
                    content="Read the latest college news, announcements, and alumni stories from Majlisul Hamiyyeen."
                />
            </Helmet>

            <Navbar />

            <main className="flex-grow pt-16 sm:pt-[72px]">
                {/* Ambient Hero */}
                <section className="relative py-8 sm:py-12 px-4 sm:px-6 lg:px-8 overflow-hidden">
                    <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(6,182,212,0.13),transparent_55%)] pointer-events-none"
                    />
                    <div className="max-w-3xl mx-auto text-center relative z-10 space-y-4">
                        <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={0}>
                            <span className="inline-flex items-center gap-2 text-[11px] sm:text-xs font-bold uppercase tracking-wider text-cyan-400 bg-cyan-500/10 px-4 py-1.5 rounded-full border border-cyan-500/25">
                                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                                News &amp; Updates
                            </span>
                        </motion.div>

                        <motion.h1
                            variants={fadeUp}
                            initial="hidden"
                            animate="visible"
                            custom={0.08}
                            className="text-3xl sm:text-5xl font-black text-white tracking-tight"
                        >
                            Latest <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400">News &amp; Articles</span>
                        </motion.h1>

                        <motion.p
                            variants={fadeUp}
                            initial="hidden"
                            animate="visible"
                            custom={0.16}
                            className="text-slate-300 text-sm sm:text-base leading-relaxed"
                        >
                            Stay informed with official Al Hamiya Arabic College announcements, OBA updates, and inspiring alumni stories.
                        </motion.p>

                        {/* Search Bar */}
                        <motion.div
                            variants={fadeUp}
                            initial="hidden"
                            animate="visible"
                            custom={0.22}
                            className="max-w-lg mx-auto pt-3 relative"
                        >
                            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 mt-1.5 text-slate-400" />
                            <input
                                type="text"
                                aria-label="Search news and articles"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Search articles, announcements, or authors..."
                                className="w-full bg-slate-900/90 border border-slate-800 rounded-2xl pl-12 pr-10 py-3.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 shadow-xl"
                            />
                            {searchTerm && (
                                <button
                                    type="button"
                                    onClick={() => setSearchTerm('')}
                                    aria-label="Clear search"
                                    className="absolute right-3 top-1/2 -translate-y-1/2 mt-1.5 text-slate-400 hover:text-white p-1"
                                >
                                    <X size={16} />
                                </button>
                            )}
                        </motion.div>
                    </div>
                </section>

                {/* Articles Content */}
                <section className="pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-10">
                    {loading ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                            {[1, 2, 3, 4, 5, 6].map((n) => (
                                <div key={n} className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden animate-pulse">
                                    <div className="aspect-video bg-slate-800" />
                                    <div className="p-6 space-y-3">
                                        <div className="h-3 bg-slate-800 rounded w-1/2" />
                                        <div className="h-5 bg-slate-800 rounded w-3/4" />
                                        <div className="h-3 bg-slate-800/70 rounded w-full" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : fetchError ? (
                        <div className="bg-rose-500/10 border border-rose-500/30 rounded-3xl p-10 text-center text-rose-200 space-y-3">
                            <p className="text-sm font-medium">{fetchError}</p>
                            <button
                                type="button"
                                onClick={fetchPublishedPosts}
                                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold"
                            >
                                Retry
                            </button>
                        </div>
                    ) : filteredPosts.length > 0 ? (
                        <>
                            {/* Featured Lead Story */}
                            {featuredPost && (
                                <motion.article
                                    initial={{ opacity: 0, y: 24 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.5 }}
                                    className="bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/25 border border-slate-800 hover:border-emerald-500/40 rounded-3xl overflow-hidden shadow-2xl grid grid-cols-1 lg:grid-cols-12 group transition-colors"
                                >
                                    <Link
                                        to={`/blog/${featuredPost.id}`}
                                        className="lg:col-span-6 relative aspect-video lg:aspect-auto lg:min-h-[340px] bg-slate-950 overflow-hidden block"
                                    >
                                        {getPostImages(featuredPost)[0] ? (
                                            <img
                                                src={getPostImages(featuredPost)[0]}
                                                alt={featuredPost.title}
                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-slate-700">
                                                <Newspaper size={56} />
                                            </div>
                                        )}
                                        <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-emerald-600 text-[10px] font-extrabold uppercase tracking-wider text-white shadow-lg">
                                            Featured Story
                                        </span>
                                    </Link>

                                    <div className="lg:col-span-6 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-5">
                                        <div className="space-y-4">
                                            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 font-medium">
                                                <span className="inline-flex items-center gap-1.5">
                                                    <Calendar size={14} className="text-emerald-400" />
                                                    {formatDateSafe(featuredPost.published_at || featuredPost.created_at)}
                                                </span>
                                                <span className="inline-flex items-center gap-1.5 text-emerald-400 font-semibold">
                                                    <UserCheck size={14} />
                                                    {(featuredPost.author_name || 'Admin').replace(/^By\s+/i, '')}
                                                </span>
                                            </div>

                                            <Link to={`/blog/${featuredPost.id}`} className="block">
                                                <h2 className="text-2xl sm:text-3xl font-extrabold text-white group-hover:text-emerald-400 transition-colors leading-snug">
                                                    {featuredPost.title}
                                                </h2>
                                            </Link>

                                            <p className="text-xs sm:text-sm text-slate-300 line-clamp-4 leading-relaxed">
                                                {featuredPost.content}
                                            </p>
                                        </div>

                                        <Link
                                            to={`/blog/${featuredPost.id}`}
                                            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold w-fit shadow-lg shadow-emerald-950/40 transition-all"
                                        >
                                            <span>Read Full Story</span>
                                            <ArrowRight size={15} />
                                        </Link>
                                    </div>
                                </motion.article>
                            )}

                            {/* Remaining Articles Grid */}
                            {gridPosts.length > 0 && (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                                    {gridPosts.map((post, idx) => {
                                        const imgs = getPostImages(post);
                                        const cover = imgs[0];
                                        return (
                                            <motion.article
                                                key={post.id}
                                                initial={{ opacity: 0, y: 20 }}
                                                whileInView={{ opacity: 1, y: 0 }}
                                                viewport={{ once: true, amount: 0.15 }}
                                                transition={{ duration: 0.4, delay: Math.min(idx * 0.04, 0.25) }}
                                                whileHover={{ y: -5 }}
                                                className="bg-slate-900/80 border border-slate-800 hover:border-emerald-500/40 rounded-3xl overflow-hidden group flex flex-col justify-between shadow-xl transition-colors"
                                            >
                                                <Link to={`/blog/${post.id}`} className="relative aspect-video overflow-hidden block bg-slate-950">
                                                    {cover ? (
                                                        <img
                                                            src={cover}
                                                            alt={post.title}
                                                            loading="lazy"
                                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                                        />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center text-slate-700">
                                                            <Newspaper size={44} />
                                                        </div>
                                                    )}

                                                    {imgs.length > 1 && (
                                                        <div className="absolute top-3 left-3 bg-slate-950/80 backdrop-blur-md px-2.5 py-1 rounded-full text-[10px] font-bold text-emerald-400 border border-slate-800 flex items-center gap-1">
                                                            <Images size={11} />
                                                            <span>{imgs.length} photos</span>
                                                        </div>
                                                    )}
                                                </Link>

                                                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                                                    <div className="space-y-3">
                                                        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400 font-medium">
                                                            <span className="inline-flex items-center gap-1.5 shrink-0">
                                                                <Calendar size={12} className="text-emerald-400" />
                                                                {formatDateSafe(post.published_at || post.created_at)}
                                                            </span>
                                                            <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold min-w-0">
                                                                <UserCheck size={12} className="shrink-0" />
                                                                <span className="truncate">
                                                                    {(post.author_name || 'Admin').replace(/^By\s+/i, '')}
                                                                </span>
                                                            </span>
                                                        </div>

                                                        <Link to={`/blog/${post.id}`} className="block">
                                                            <h3 className="text-lg font-bold text-white group-hover:text-emerald-400 transition-colors line-clamp-2">
                                                                {post.title}
                                                            </h3>
                                                        </Link>

                                                        <p className="text-slate-400 text-xs line-clamp-3 leading-relaxed">
                                                            {post.content}
                                                        </p>
                                                    </div>

                                                    <div className="pt-4 border-t border-slate-800/80">
                                                        <Link
                                                            to={`/blog/${post.id}`}
                                                            className="inline-flex items-center gap-2 text-xs font-bold text-emerald-400 hover:text-emerald-300"
                                                        >
                                                            <span>Read Full Article</span>
                                                            <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                                                        </Link>
                                                    </div>
                                                </div>
                                            </motion.article>
                                        );
                                    })}
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="py-20 text-center bg-slate-900/50 border border-slate-800 rounded-3xl p-8 space-y-3">
                            <Newspaper size={40} className="mx-auto text-slate-600" />
                            <h2 className="text-base font-bold text-white">No News Articles Found</h2>
                            <p className="text-xs sm:text-sm text-slate-400 max-w-sm mx-auto">
                                {searchTerm
                                    ? `No articles matched "${searchTerm}".`
                                    : 'No news or blog updates have been published yet.'}
                            </p>
                            {searchTerm && (
                                <button
                                    type="button"
                                    onClick={() => setSearchTerm('')}
                                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                                >
                                    Clear Search
                                </button>
                            )}
                        </div>
                    )}
                </section>
            </main>

            <Footer />
        </div>
    );
}
