'use client';

import { useRef, useState } from 'react';
import { ImagePlus, Loader2, X } from 'lucide-react';
import clsx from 'clsx';
import { MAX_GALLERY_PHOTOS } from '@/lib/website-gallery';
import styles from './WebsitePhotosField.module.css';

interface WebsitePhotosFieldProps {
    showGallery: boolean;
    photos: string[];
    onChange: (next: { showGallery: boolean; galleryImages: string[] }) => void;
}

/** Longest side a photo is shrunk to before upload: sharp on any screen, small to send. */
const MAX_SIDE = 1600;

/** Decodes a picked photo and re-encodes it as a JPEG data URL of at most MAX_SIDE px. */
async function shrinkPhoto(file: File): Promise<string> {
    const url = URL.createObjectURL(file);
    try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
            const el = new Image();
            el.onload = () => resolve(el);
            el.onerror = () => reject(new Error('unreadable'));
            el.src = url;
        });
        const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('unreadable');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL('image/jpeg', 0.86);
    } finally {
        URL.revokeObjectURL(url);
    }
}

/**
 * "Add our photos" on the details page. When ticked, the couple can upload up
 * to MAX_GALLERY_PHOTOS photos and every wedding website design shows them in a
 * gallery; when unticked, no design shows a gallery at all.
 */
export function WebsitePhotosField({ showGallery, photos, onChange }: WebsitePhotosFieldProps) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [uploading, setUploading] = useState(0);
    const [error, setError] = useState<string | null>(null);
    const remaining = MAX_GALLERY_PHOTOS - photos.length - uploading;

    const addFiles = async (files: FileList | null) => {
        if (!files?.length) return;
        setError(null);
        const picked = Array.from(files)
            .filter((f) => f.type.startsWith('image/'))
            .slice(0, Math.max(0, remaining));
        if (files.length > picked.length) {
            setError(`You can add up to ${MAX_GALLERY_PHOTOS} photos.`);
        }
        if (!picked.length) return;

        setUploading((n) => n + picked.length);
        let next = [...photos];
        for (const file of picked) {
            try {
                const dataUrl = await shrinkPhoto(file);
                const res = await fetch('/api/website-photos', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ dataUrl }),
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok || !data?.url) throw new Error(data?.error || 'Upload failed');
                next = [...next, data.url].slice(0, MAX_GALLERY_PHOTOS);
                onChange({ showGallery: true, galleryImages: next });
            } catch (e) {
                setError(
                    e instanceof Error && e.message === 'unreadable'
                        ? `"${file.name}" couldn't be opened. Please use a JPG or PNG photo.`
                        : `"${file.name}" didn't upload. Please try again.`
                );
            } finally {
                setUploading((n) => n - 1);
            }
        }
    };

    const removeAt = (idx: number) => {
        onChange({ showGallery, galleryImages: photos.filter((_, i) => i !== idx) });
    };

    return (
        <div className={styles.root}>
            <label className={styles.toggleRow}>
                <input
                    type="checkbox"
                    className={styles.checkbox}
                    checked={showGallery}
                    onChange={(e) => onChange({ showGallery: e.target.checked, galleryImages: photos })}
                />
                <span>
                    <span className={styles.toggleTitle}>Add our photos to the website</span>
                    <span className={styles.toggleHint}>
                        Show a photo gallery on your wedding website. Leave this unticked and the website won&apos;t
                        have a photo section.
                    </span>
                </span>
            </label>

            {showGallery && (
                <div className={styles.panel}>
                    <div className={styles.grid}>
                        {photos.map((src, idx) => (
                            <div key={src} className={styles.thumb}>
                                <img src={src} alt={`Your photo ${idx + 1}`} />
                                <button
                                    type="button"
                                    className={styles.remove}
                                    onClick={() => removeAt(idx)}
                                    aria-label={`Remove photo ${idx + 1}`}
                                >
                                    <X size={14} aria-hidden />
                                </button>
                            </div>
                        ))}
                        {Array.from({ length: uploading }).map((_, i) => (
                            <div key={`up-${i}`} className={clsx(styles.thumb, styles.thumbLoading)}>
                                <Loader2 size={20} className={styles.spin} aria-hidden />
                                <span className={styles.srOnly}>Uploading photo</span>
                            </div>
                        ))}
                        {remaining > 0 && (
                            <button type="button" className={styles.add} onClick={() => inputRef.current?.click()}>
                                <ImagePlus size={22} aria-hidden />
                                <span>Add photos</span>
                            </button>
                        )}
                    </div>
                    <p className={styles.meta}>
                        {photos.length} of {MAX_GALLERY_PHOTOS} photos
                        {photos.length === 0 && uploading === 0 ? ' · add at least one, or untick the box' : ''}
                    </p>
                    {error && (
                        <p className={styles.error} role="alert">
                            {error}
                        </p>
                    )}
                    <input
                        ref={inputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/*"
                        multiple
                        hidden
                        onChange={(e) => {
                            void addFiles(e.target.files);
                            e.target.value = '';
                        }}
                    />
                </div>
            )}
        </div>
    );
}
