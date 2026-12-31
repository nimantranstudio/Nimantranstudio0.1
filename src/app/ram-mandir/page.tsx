import type { Metadata } from 'next';
import RamMandirTemplate from '@/website/templates/ram-mandir';
import { getSampleWedding } from '@/website/templates/sample-wedding';

export const metadata: Metadata = {
    title: 'Ram Mandir | A Divine Wedding Theme — Nimantran Studio',
    description:
        'A beautifully crafted wedding invitation inspired by the divine beauty of Ram Mandir.',
    openGraph: {
        title: 'Ram Mandir | A Divine Wedding Theme',
        description:
            'A beautifully crafted wedding invitation inspired by the divine beauty of Ram Mandir.',
        images: ['/website-templates/ram-mandir/thumb.webp'],
    },
};

export default function RamMandirStandalonePage() {
    const sampleWedding = getSampleWedding();
    return <RamMandirTemplate wedding={sampleWedding} isPreview />;
}
