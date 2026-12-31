import type { WebsiteTemplate } from './types';

/**
 * Every wedding website design customers can choose. Adding a design is a new
 * folder under src/website/templates plus one entry here — the selection,
 * preview, details and review pages read this list and never need changing.
 */
export const WEBSITE_TEMPLATES: WebsiteTemplate[] = [
    {
        id: 'ram-mandir',
        name: 'Ram Mandir — A Divine Wedding Theme',
        tagline: 'Sacred temple architecture, swinging bells, waving saffron flag & peacock gardens',
        description:
            'A divine wedding invitation inspired by the sacred beauty of Ram Mandir with interactive temple bells, waving flag, flocking birds, arched ceremony pillars, rotating couple gallery, venue maps, countdown and WhatsApp RSVP.',
        thumbnail: '/website-templates/ram-mandir/thumb.webp',
        price: 999,
        status: 'active',
        load: () => import('./ram-mandir'),
    },
    {
        id: 'royal-sanctuary',
        name: 'Royal Sanctuary',
        tagline: 'A golden lotus seal that opens into your celebration',
        description:
            'Guests tap the golden seal to open your invitation, then see every ceremony with a countdown, venue maps, add-to-calendar, music, an optional photo gallery and RSVP.',
        thumbnail: '/website-templates/royal-sanctuary/thumb.webp',
        // Display price. Checkout charges WebsiteTemplate.salePricePaise (99900) from the database.
        price: 999,
        status: 'active',
        load: () => import('./royal-sanctuary'),
    },
    {
        id: 'royal-heritage',
        name: 'The Royal Heritage',
        tagline: 'Knock on the haveli door and step into a royal celebration',
        description:
            'Guests knock to open carved haveli doors onto a palace hero, a marigold save-the-date, a countdown under a toran, ceremony cards in marigold frames, an optional photo gallery and RSVP.',
        thumbnail: '/website-templates/royal-heritage/thumb.webp',
        price: 999,
        status: 'active',
        load: () => import('./royal-heritage'),
    },
    {
        id: 'modern-romance',
        name: 'The Modern Romance',
        tagline: 'A curtain-opening film with your names in gold',
        description:
            'Guests tap to watch the curtains open on a short film with your names and date, then see your families in gold frames, ceremony cards on a jewel-toned frame, an optional photo gallery and RSVP.',
        thumbnail: '/website-templates/modern-romance/thumb.webp',
        price: 999,
        status: 'active',
        load: () => import('./modern-romance'),
    },
    {
        id: 'garden-of-love',
        name: 'The Garden of Love',
        tagline: 'Break the Ganesha seal and unroll your invitation',
        description:
            'Guests tap the Ganesha seal to unroll a scroll on a temple stage, then see family scrolls, a date reveal, ceremonies one after another, an optional photo gallery and RSVP, with petals drifting throughout.',
        thumbnail: '/website-templates/garden-of-love/thumb.webp',
        price: 999,
        status: 'active',
        load: () => import('./garden-of-love'),
    },
    {
        id: 'blossom-oud',
        name: 'Blossom & Oud',
        tagline: 'A pearl clutch that opens onto silk and pearls',
        description:
            'Guests open a pearl clutch onto ivory silk, then see your families, a save-the-date hidden under pearls they brush aside, a ceremony road map with framed ceremony cards, an optional photo gallery and RSVP.',
        thumbnail: '/website-templates/blossom-oud/thumb.webp',
        price: 999,
        status: 'active',
        load: () => import('./blossom-oud'),
    },
    {
        id: 'midnight-velour',
        name: 'Midnight Velour',
        tagline: 'Golden curtains part on a starry midnight sky',
        description:
            'Golden curtains part on a starry navy night: your families\' card, a save-the-date ring with an orbiting sparkle, a live countdown, ceremonies on midnight frames, an optional photo gallery and RSVP.',
        thumbnail: '/website-templates/midnight-velour/thumb.webp',
        price: 999,
        status: 'active',
        load: () => import('./midnight-velour'),
    },
];

export const DEFAULT_TEMPLATE_ID = WEBSITE_TEMPLATES[0].id;

export function getWebsiteTemplate(id: string | null | undefined): WebsiteTemplate | undefined {
    if (!id) return undefined;
    return WEBSITE_TEMPLATES.find((t) => t.id === id);
}
