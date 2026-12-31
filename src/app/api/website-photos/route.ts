import { NextResponse } from 'next/server';
import { uploadCardImage } from '@/lib/firebase-storage';
import { rateLimit, clientKey } from '@/lib/rate-limit';

/**
 * Hosts one couple photo for the wedding website gallery and returns its URL.
 *
 * Called from the details page, which customers fill in before they log in or
 * pay, so like /api/cards/upload it is unauthenticated and rate limited
 * instead. The browser shrinks each photo to a JPEG/WebP data URL first; the
 * storage helper only accepts raster image data URLs and caps them at 8 MB.
 */
export async function POST(req: Request) {
    try {
        const limit = rateLimit(clientKey(req, 'website-photo'), { limit: 40, windowMs: 10 * 60 * 1000 });
        if (!limit.ok) {
            return NextResponse.json(
                { success: false, error: 'Too many uploads. Please try again in a few minutes.' },
                { status: 429, headers: { 'Retry-After': String(limit.retryAfterSec) } }
            );
        }

        const { dataUrl } = await req.json();
        if (!dataUrl || typeof dataUrl !== 'string') {
            return NextResponse.json({ success: false, error: 'No photo received' }, { status: 400 });
        }

        const url = await uploadCardImage(dataUrl, 'photo', 'website-photos');
        return NextResponse.json({ success: true, url });
    } catch (error: any) {
        console.error('Website photo upload failed:', error?.message);
        return NextResponse.json({ success: false, error: 'Upload failed. Please try another photo.' }, { status: 500 });
    }
}
