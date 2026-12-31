'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import './couple-gallery.css';

interface CoupleGalleryProps {
    /** Photo URLs. Nothing renders when empty. */
    photos: string[];
    /** Couple names for the photos' alt text, e.g. "Rahul & Anjali". */
    coupleLabel: string;
    eyebrow?: string;
    title?: string;
    /** Design-specific class (colours, frame, fonts) added to the section. */
    className?: string;
    id?: string;
}

/**
 * The couple's photo gallery for designs that had none (Blossom & Oud,
 * Midnight Velour, Royal Sanctuary). Each design restyles it through its own
 * class; this component only lays out the photos and opens one full screen
 * when tapped.
 */
export function CoupleGallery({
    photos,
    coupleLabel,
    eyebrow = 'Moments',
    title = 'Our Gallery',
    className = '',
    id = 'gallery',
}: CoupleGalleryProps) {
    const [open, setOpen] = useState<number | null>(null);

    useEffect(() => {
        if (open === null) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setOpen(null);
            if (e.key === 'ArrowRight') setOpen((i) => (i === null ? i : (i + 1) % photos.length));
            if (e.key === 'ArrowLeft') setOpen((i) => (i === null ? i : (i - 1 + photos.length) % photos.length));
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open, photos.length]);

    if (!photos.length) return null;

    return (
        <section className={`cg-section ${className}`} id={id} aria-label={title}>
            {eyebrow && <span className="cg-eyebrow">{eyebrow}</span>}
            <h2 className="cg-title">{title}</h2>
            <div className={`cg-grid cg-grid--${Math.min(photos.length, 6)}`}>
                {photos.map((src, idx) => (
                    <button
                        key={`${src}-${idx}`}
                        type="button"
                        className="cg-item"
                        onClick={() => setOpen(idx)}
                        aria-label={`Open photo ${idx + 1} of ${photos.length}`}
                    >
                        <img src={src} alt={`${coupleLabel}, photo ${idx + 1}`} loading="lazy" decoding="async" />
                    </button>
                ))}
            </div>

            {open !== null &&
                typeof document !== 'undefined' &&
                createPortal(
                    <div
                        className="cg-lightbox"
                        role="dialog"
                        aria-modal="true"
                        aria-label={`Photo ${open + 1} of ${photos.length}`}
                        onClick={() => setOpen(null)}
                    >
                        <img src={photos[open]} alt={`${coupleLabel}, photo ${open + 1}`} />
                        <button type="button" className="cg-lightbox__close" aria-label="Close photo">
                            ×
                        </button>
                        {photos.length > 1 && (
                            <>
                                <button
                                    type="button"
                                    className="cg-lightbox__nav cg-lightbox__nav--prev"
                                    aria-label="Previous photo"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setOpen((open - 1 + photos.length) % photos.length);
                                    }}
                                >
                                    ‹
                                </button>
                                <button
                                    type="button"
                                    className="cg-lightbox__nav cg-lightbox__nav--next"
                                    aria-label="Next photo"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setOpen((open + 1) % photos.length);
                                    }}
                                >
                                    ›
                                </button>
                            </>
                        )}
                    </div>,
                    document.body
                )}
        </section>
    );
}
