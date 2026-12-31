/**
 * The couple's photo gallery for the wedding website.
 *
 * Stored inside Wedding.siteOptions (JSON) as { showGallery, galleryImages },
 * so no database change is needed. A gallery section is shown only when the
 * couple ticked "Add our photos" AND uploaded at least one photo; otherwise
 * every design hides its gallery completely.
 */

export const MAX_GALLERY_PHOTOS = 6;

/**
 * Placeholder couple photos shown only on the sample site (design list and
 * "see full design"), never on a customer's website.
 */
export const SAMPLE_GALLERY_PHOTOS = [
    '/website-templates/modern-romance/saat-phere/gallery/engagement.webp',
    '/website-templates/modern-romance/saat-phere/gallery/palace.webp',
    '/website-templates/modern-romance/saat-phere/gallery/jhoola.webp',
    '/website-templates/modern-romance/saat-phere/gallery/golden-hour.webp',
];

/** Only photos we host ourselves (Firebase Storage) are ever rendered. */
const HOSTED_PHOTO = /^https:\/\/firebasestorage\.googleapis\.com\//;

function cleanList(raw: unknown): string[] {
    if (!Array.isArray(raw)) return [];
    return raw
        .filter((u): u is string => typeof u === 'string' && HOSTED_PHOTO.test(u))
        .slice(0, MAX_GALLERY_PHOTOS);
}

/** The gallery part of siteOptions to save from the details form, or null when off. */
export function galleryOptionsFromForm(formData: unknown): { showGallery: true; galleryImages: string[] } | null {
    const f = (formData && typeof formData === 'object' ? formData : {}) as {
        showGallery?: unknown;
        galleryImages?: unknown;
    };
    if (f.showGallery !== true) return null;
    const galleryImages = cleanList(f.galleryImages);
    return galleryImages.length ? { showGallery: true, galleryImages } : null;
}

/** True only for the sample couple, which shows placeholder photos. */
export function isSampleGallery(siteOptions: unknown): boolean {
    return !!siteOptions && typeof siteOptions === 'object' && (siteOptions as { sampleGallery?: unknown }).sampleGallery === true;
}

/** The photos to show, read from Wedding.siteOptions. Empty = hide the gallery. */
export function readGalleryImages(siteOptions: unknown): string[] {
    if (!siteOptions || typeof siteOptions !== 'object' || Array.isArray(siteOptions)) return [];
    const o = siteOptions as { showGallery?: unknown; galleryImages?: unknown };
    return o.showGallery === true ? cleanList(o.galleryImages) : [];
}
