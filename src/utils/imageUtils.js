import { supabase } from '../supabaseClient';

/**
 * Compress an image File using an offscreen Canvas to keep uploads fast and lightweight.
 * Returns a Blob (JPEG/WebP) and a compressed dataUrl fallback.
 */
export const compressImageFile = (file, { maxDimension = 1400, quality = 0.82 } = {}) =>
    new Promise((resolve, reject) => {
        if (!file || !file.type?.startsWith('image/')) {
            reject(new Error('Please select a valid image file.'));
            return;
        }

        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Failed to read image file.'));
        reader.onload = (event) => {
            const img = new Image();
            img.onerror = () => reject(new Error('Invalid or corrupted image file.'));
            img.onload = () => {
                let { width, height } = img;
                if (width > maxDimension || height > maxDimension) {
                    if (width > height) {
                        height = Math.round((height * maxDimension) / width);
                        width = maxDimension;
                    } else {
                        width = Math.round((width * maxDimension) / height);
                        height = maxDimension;
                    }
                }

                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                if (!ctx) {
                    reject(new Error('Canvas context unavailable.'));
                    return;
                }

                ctx.drawImage(img, 0, 0, width, height);
                const outputType = 'image/jpeg';
                const dataUrl = canvas.toDataURL(outputType, quality);

                canvas.toBlob(
                    (blob) => {
                        resolve({ blob, dataUrl, ext: 'jpg', contentType: outputType });
                    },
                    outputType,
                    quality
                );
            };
            img.src = event.target.result;
        };
        reader.readAsDataURL(file);
    });

/**
 * Upload an image to Supabase Storage (compressed first).
 * If the storage bucket does not exist or rejects upload, gracefully falls back
 * to the compressed JPEG data URL so publishing/uploading never breaks.
 */
export const uploadImageSmart = async (
    file,
    { bucket = 'blog-images', folder = 'uploads', maxDimension = 1400, quality = 0.82 } = {}
) => {
    const { blob, dataUrl, ext, contentType } = await compressImageFile(file, {
        maxDimension,
        quality,
    });

    if (blob) {
        try {
            const fileName = `${folder}/${Date.now()}_${Math.random().toString(36).slice(2, 9)}.${ext}`;
            const { error: uploadError } = await supabase.storage
                .from(bucket)
                .upload(fileName, blob, {
                    cacheControl: '31536000',
                    upsert: false,
                    contentType,
                });

            if (!uploadError) {
                const { data } = supabase.storage.from(bucket).getPublicUrl(fileName);
                if (data?.publicUrl) {
                    return { url: data.publicUrl, storagePath: fileName, bucket };
                }
            }
        } catch (err) {
            console.warn(`Storage upload to "${bucket}" unavailable, using compressed fallback:`, err?.message);
        }
    }

    return { url: dataUrl, storagePath: null, bucket: null };
};

/**
 * Attempt to remove a Supabase Storage object if the URL belongs to our storage bucket.
 */
export const deleteStorageImageIfOwned = async (url, bucket = 'blog-images') => {
    if (!url || typeof url !== 'string' || url.startsWith('data:')) return;
    try {
        const marker = `/storage/v1/object/public/${bucket}/`;
        const idx = url.indexOf(marker);
        if (idx === -1) return;
        const path = decodeURIComponent(url.slice(idx + marker.length).split('?')[0]);
        if (path) {
            await supabase.storage.from(bucket).remove([path]);
        }
    } catch {
        // Non-fatal cleanup
    }
};

/**
 * Generate a collision-free URL slug, safe even for non-Latin titles (Tamil/Arabic).
 */
export const generateUniqueSlug = (title = '', prefix = 'post') => {
    const base = String(title || '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '')
        .slice(0, 60);
    const suffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    return `${base || prefix}-${suffix}`;
};

/**
 * Safe date formatting that never returns "Invalid Date".
 */
export const formatDateSafe = (dateInput, options = { month: 'short', day: 'numeric', year: 'numeric' }) => {
    if (!dateInput) return '—';
    const d = new Date(dateInput);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('en-US', options);
};

/**
 * Return local YYYY-MM-DD string (avoids UTC midnight date-shift bugs).
 */
export const getLocalDateISO = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
};

/**
 * Parse YouTube (watch, live, shorts, embed, youtu.be), Vimeo, or <iframe> HTML into a safe embeddable HTTPS URL.
 */
export const parseEmbedUrl = (input) => {
    if (!input || typeof input !== 'string') return null;
    let clean = input.trim();
    if (!clean) return null;

    // Extract src from <iframe> tag (supports single or double quotes)
    if (clean.toLowerCase().includes('<iframe')) {
        const match = clean.match(/src=["']([^"']+)["']/i);
        if (match && match[1]) {
            clean = match[1].trim();
        } else {
            return null;
        }
    }

    // Add https:// if protocol-less
    if (!/^https?:\/\//i.test(clean)) {
        if (/^(www\.)?(youtube\.com|youtu\.be|vimeo\.com|player\.vimeo\.com)/i.test(clean)) {
            clean = `https://${clean}`;
        } else {
            return null;
        }
    }

    try {
        const url = new URL(clean);
        if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;

        const host = url.hostname.toLowerCase();
        const pathParts = url.pathname.split('/').filter(Boolean);

        // YouTube handling
        if (host.includes('youtu.be')) {
            const videoId = pathParts[0];
            return videoId ? `https://www.youtube.com/embed/${videoId}` : null;
        }

        if (host.includes('youtube.com')) {
            if (pathParts[0] === 'embed' && pathParts[1]) {
                return `https://www.youtube.com/embed/${pathParts[1]}`;
            }
            if (url.searchParams.get('v')) {
                return `https://www.youtube.com/embed/${url.searchParams.get('v')}`;
            }
            if ((pathParts[0] === 'live' || pathParts[0] === 'shorts') && pathParts[1]) {
                return `https://www.youtube.com/embed/${pathParts[1]}`;
            }
        }

        // Vimeo handling
        if (host === 'vimeo.com' || host === 'www.vimeo.com') {
            const numericId = pathParts.find((p) => /^\d+$/.test(p));
            return numericId ? `https://player.vimeo.com/video/${numericId}` : null;
        }
        if (host === 'player.vimeo.com') {
            return url.toString();
        }

        return url.toString();
    } catch {
        return null;
    }
};

/**
 * Validate whether a string is a valid HTTP(S) URL.
 */
export const isValidHttpUrl = (value) => {
    try {
        const parsed = new URL(String(value || '').trim());
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
        return false;
    }
};
