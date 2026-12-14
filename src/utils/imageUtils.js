import { supabase } from '../supabaseClient';

const IMAGE_EXT_REGEX = /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i;

/**
 * Check if a File or Blob is an image (handles Android pickers that sometimes omit file.type).
 */
export const isLikelyImageFile = (file) => {
    if (!file) return false;
    if (file.type && file.type.startsWith('image/')) return true;
    if (typeof file.name === 'string' && IMAGE_EXT_REGEX.test(file.name)) return true;
    return false;
};

/**
 * Copy a File's bytes into an in-memory Blob/File immediately at selection time.
 * On Android Chrome & iOS Safari, temporary content:// URIs from the photo picker can be
 * revoked if the user switches apps (e.g., to copy text) before clicking Save.
 * Snapshotting the bytes into RAM prevents "Failed to read image file" (NotReadableError).
 */
export const snapshotFileToMemory = async (file) => {
    if (!file) return file;
    try {
        const buffer = await file.arrayBuffer();
        const mimeType =
            file.type && file.type.startsWith('image/')
                ? file.type
                : 'image/jpeg';
        const safeName = file.name || `photo-${Date.now()}.jpg`;
        try {
            return new File([buffer], safeName, {
                type: mimeType,
                lastModified: file.lastModified || Date.now(),
            });
        } catch {
            return new Blob([buffer], { type: mimeType });
        }
    } catch {
        // Fallback: try FileReader.readAsArrayBuffer
        try {
            const buffer = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(reader.result);
                reader.onerror = () => reject(new Error('ArrayBuffer read failed'));
                reader.readAsArrayBuffer(file);
            });
            const mimeType =
                file.type && file.type.startsWith('image/')
                    ? file.type
                    : 'image/jpeg';
            return new Blob([buffer], { type: mimeType });
        } catch {
            return file;
        }
    }
};

const blobToDataUrl = (blob) =>
    new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('Failed to convert image to data URL.'));
        reader.readAsDataURL(blob);
    });

const drawSourceToCompressedJpeg = (source, srcWidth, srcHeight, { maxDimension, quality }) =>
    new Promise((resolve, reject) => {
        let width = srcWidth || maxDimension;
        let height = srcHeight || maxDimension;

        if (width > maxDimension || height > maxDimension) {
            if (width > height) {
                height = Math.max(1, Math.round((height * maxDimension) / width));
                width = maxDimension;
            } else {
                width = Math.max(1, Math.round((width * maxDimension) / height));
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

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(source, 0, 0, width, height);

        const outputType = 'image/jpeg';
        let dataUrl = '';
        try {
            dataUrl = canvas.toDataURL(outputType, quality);
        } catch {
            dataUrl = '';
        }

        canvas.toBlob(
            (blob) => {
                // Free canvas backing store on mobile
                canvas.width = 0;
                canvas.height = 0;
                resolve({ blob, dataUrl, ext: 'jpg', contentType: outputType });
            },
            outputType,
            quality
        );
    });

const loadImageFromUrl = (url) =>
    new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Failed to decode image.'));
        img.src = url;
    });

/**
 * Compress an image File/Blob using an offscreen Canvas to keep uploads fast and lightweight.
 * Uses a multi-tier mobile-safe pipeline (createImageBitmap -> ObjectURL -> FileReader -> raw Blob fallback).
 */
export const compressImageFile = async (file, { maxDimension = 1400, quality = 0.82 } = {}) => {
    if (!file || (!(file instanceof Blob) && !isLikelyImageFile(file))) {
        throw new Error('Please select a valid image file.');
    }

    // Tier 1: createImageBitmap (fastest, lowest memory, auto-handles EXIF orientation on mobile)
    if (typeof createImageBitmap === 'function') {
        try {
            const bitmap = await createImageBitmap(file);
            try {
                return await drawSourceToCompressedJpeg(bitmap, bitmap.width, bitmap.height, {
                    maxDimension,
                    quality,
                });
            } finally {
                if (typeof bitmap.close === 'function') bitmap.close();
            }
        } catch {
            // Fall through to Tier 2
        }
    }

    // Tier 2: URL.createObjectURL + HTMLImageElement (avoids huge base64 memory spike)
    let objectUrl = null;
    try {
        objectUrl = URL.createObjectURL(file);
        const img = await loadImageFromUrl(objectUrl);
        return await drawSourceToCompressedJpeg(
            img,
            img.naturalWidth || img.width,
            img.naturalHeight || img.height,
            { maxDimension, quality }
        );
    } catch {
        // Fall through to Tier 3
    } finally {
        if (objectUrl) URL.revokeObjectURL(objectUrl);
    }

    // Tier 3: FileReader.readAsDataURL + HTMLImageElement
    try {
        const rawDataUrl = await blobToDataUrl(file);
        const img = await loadImageFromUrl(rawDataUrl);
        return await drawSourceToCompressedJpeg(
            img,
            img.naturalWidth || img.width,
            img.naturalHeight || img.height,
            { maxDimension, quality }
        );
    } catch {
        // Fall through to Tier 4
    }

    // Tier 4: Raw Blob fallback (if image is valid bytes e.g. HEIC/unusual format, still allow storage upload)
    try {
        const buffer = await file.arrayBuffer();
        const contentType = file.type && file.type.startsWith('image/') ? file.type : 'image/jpeg';
        const ext = (contentType.split('/')[1] || 'jpg').replace('jpeg', 'jpg');
        const rawBlob = new Blob([buffer], { type: contentType });
        const dataUrl = await blobToDataUrl(rawBlob).catch(() => '');
        return { blob: rawBlob, dataUrl, ext, contentType };
    } catch {
        throw new Error(
            'Could not read one of the selected photos. Please remove and re-select it from your gallery.'
        );
    }
};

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
