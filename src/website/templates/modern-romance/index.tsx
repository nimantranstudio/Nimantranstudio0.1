'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Heart, Send } from 'lucide-react';
import rs from '@/app/rsvp/[id]/rsvp.module.css';
import type { WebsiteTemplateProps } from '../types';
import { WebsiteTemplateFonts } from '../shared/fonts';
import { useWeddingTemplateData } from '../shared/useWeddingTemplateData';
import { formatDisplayTime, parseWeddingDate } from '@/lib/format-date';
import { readSiteOptions, sortEventsByDate } from '@/app/rsvp/[id]/components/EventCard';
import './saat-phere.css';

/* ==========================================================================
   CONSTANTS & CSS MODULE MAPPINGS (Exact Shagun Studio Saat Phere Modules)
   ========================================================================== */

const ART_BASE = '/website-templates/modern-romance/saat-phere/art';
const GALLERY_BASE = '/website-templates/modern-romance/saat-phere/gallery';
const DEFAULT_AUDIO_SRC = '/website-templates/modern-romance/saat-phere/saat-phere-audio.mp3';

const SP_CLASSES = {
    site: 'styles_site__6nk_f',
    overlays: 'styles_overlays__8cHQa',
    preloader: 'styles_preloader__WjEnH',
    band: 'styles_band__JwXka',
    eyebrow: 'styles_eyebrow__f_xQP',
    deva: 'styles_deva__C1AnM',
    eyebrowLatin: 'styles_eyebrowLatin__qzara',
    heading: 'styles_heading__gJ0f3',
    hero: 'styles_hero__Vrz_7',
    toran: 'styles_toran__fWi4P',
    toranSway: 'styles_toranSway__v4ElP',
    heroScene: 'styles_heroScene__7CXSl',
    scene: 'styles_scene__JSJeJ',
    cornerFloral: 'styles_cornerFloral__XytMf',
    petals: 'styles_petals__ovAiW',
    heroCopy: 'styles_heroCopy__kM0UZ',
    heroStack: 'styles_heroStack__p5h3I',
    heroKicker: 'styles_heroKicker__CLSV8',
    names: 'styles_names__R_8sU',
    nameLine: 'styles_nameLine__U7snQ',
    amp: 'styles_amp__Bnf6F',
    heroDate: 'styles_heroDate__jFVhr',
    heroWhen: 'styles_heroWhen___TQof',
    heroWhere: 'styles_heroWhere__vLfkU',
    heroTagline: 'styles_heroTagline__3PGyl',
    scrollHint: 'styles_scrollHint__SzR2a',
    hintPulse: 'styles_hintPulse__K8HhH',
    muhurat: 'styles_muhurat__CS7Iy styles_band__JwXka',
    muhuratStack: 'styles_muhuratStack__hbToF',
    plaquePanel: 'styles_plaquePanel__ceOOB',
    plaqueScratch: 'styles_plaqueScratch__q4HX2',
    plaque: 'styles_plaque___uM90',
    plaqueWeekday: 'styles_plaqueWeekday__UogqO',
    plaqueDay: 'styles_plaqueDay__3Iqqt',
    plaqueMonth: 'styles_plaqueMonth__r_mJY',
    plaqueRevealed: 'styles_plaqueRevealed__xlZw7',
    plaquePop: 'styles_plaquePop__P3C5T',
    muhuratHint: 'styles_muhuratHint__VR9ta',
    hintFaded: 'styles_hintFaded__DrF1o',
    muhuratPetals: 'styles_muhuratPetals__vMqzT',
    srOnly: 'styles_srOnly__UIAeo',
    countdownBand: 'styles_countdownBand__fn41w styles_band__JwXka',
    countdownStack: 'styles_countdownStack__7sNgG',
    countdownPulse: 'styles_countdownPulse__Rita0',
    countdownRing: 'styles_countdownRing__AG_JG',
    countdownSpin: 'styles_countdownSpin__eJBQg',
    countdown: 'styles_countdown__t1oVi',
    invite: 'styles_invite__9LmD0 styles_band__JwXka',
    inviteFloral: 'styles_inviteFloral__8HRnz',
    panel: 'styles_panel__22UNF',
    panelMotif: 'styles_panelMotif__PCXNm',
    inviteText: 'styles_inviteText__01A5j',
    families: 'styles_families__bDdrK styles_band__JwXka',
    familiesMotif: 'styles_familiesMotif__w1KRU',
    familyGrid: 'styles_familyGrid__9AyMa',
    familyCard: 'styles_familyCard__wmaT3',
    familyRole: 'styles_familyRole__HnIxU',
    familyName: 'styles_familyName__XqFBC',
    grandparents: 'styles_grandparents__7HzRC',
    familyKnot: 'styles_familyKnot__0f78_',
    blessing: 'styles_blessing__7KyCd',
    events: 'styles_events__ubIDr styles_band__JwXka',
    eventsToran: 'styles_eventsToran__P_uyv',
    eventList: 'styles_eventList__7scIx',
    eventCard: 'styles_eventCard__d4ryZ',
    eventSprig: 'styles_eventSprig__KwlfP',
    eventFrame: 'styles_eventFrame__h7Iye',
    eventMotif: 'styles_eventMotif__2J2h9',
    eventName: 'styles_eventName__T_gJL',
    eventWhen: 'styles_eventWhen__cx0_p',
    eventVenue: 'styles_eventVenue__ym1tc',
    eventDesc: 'styles_eventDesc__FZmMo',
    dress: 'styles_dress__ZHAKt',
    dressLabel: 'styles_dressLabel__KruDB',
    dressList: 'styles_dressList__wAQ56',
    dressChip: 'styles_dressChip__LqmQL',
    dressDot: 'styles_dressDot__nTg2F',
    eventActions: 'styles_eventActions__rG2DL',
    story: 'styles_story__2iete styles_band__JwXka',
    storyCouple: 'styles_storyCouple__l_4aA',
    storyText: 'styles_storyText__jscwB',
    storyTags: 'styles_storyTags__jM8rK',
    storyTag: 'styles_storyTag__Tt1KE',
    storyHashtag: 'styles_storyHashtag__o4h8O',
    gallery: 'styles_gallery__YeZrD styles_band__JwXka',
    galleryGrid: 'styles_galleryGrid__kGivW',
    frame: 'styles_frame__zjbPP',
    frameSpan: 'styles_frameSpan__tPHOq',
    frameZoom: 'styles_frameZoom__Pv7jn',
    framePlaceholder: 'styles_framePlaceholder__1F9ib',
    travel: 'styles_travel__ub4VP styles_band__JwXka',
    infoGrid: 'styles_infoGrid__0Dkk4',
    infoCard: 'styles_infoCard__KR9aM',
    infoHead: 'styles_infoHead__Oc15f',
    infoMaps: 'styles_infoMaps__YOIDy',
    venueRow: 'styles_venueRow__NkMR5',
    venueAddr: 'styles_venueAddr__Z9vkt',
    venueActions: 'styles_venueActions__Rx_Aw',
    ghostBtn: 'styles_ghostBtn__k6BKj',
    rsvp: 'styles_rsvp__fiYcK styles_band__JwXka',
    rsvpFloral: 'styles_rsvpFloral__a3dOO',
    rsvpCard: 'styles_rsvpCard__laatn',
    rsvpIntro: 'styles_rsvpIntro__yRl2C',
    rsvpLink: 'styles_rsvpLink__AEsTQ',
    finale: 'styles_finale__dGChC styles_band__JwXka',
    finaleToran: 'styles_finaleToran__gEHez',
    diyaLamp: 'styles_diyaLamp__qGw7Z',
    diyaFlicker: 'styles_diyaFlicker__kuwiw',
    hashtag: 'styles_hashtag__FMtN_',
    finaleNames: 'styles_finaleNames__WNBgy',
    finaleStamp: 'styles_finaleStamp__aZO91',
    calRow: 'styles_calRow__RAtrG',
    credit: 'styles_credit__Pr2ws',
    creditBrand: 'styles_creditBrand__no4rk',
    floatRsvp: 'styles_floatRsvp__ndmF1',
    floatSticky: 'styles_floatSticky__68u6S',
    floatFixed: 'styles_floatFixed__cBqwa',
    floatOpen: 'styles_floatOpen__ncy5z',
} as const;

const DECOR_CLASSES = {
    frame: 'decor_frame__Cb2sc',
    divider: 'decor_divider__tadpM',
} as const;

const MOTION_CLASSES = {
    srOnly: 'motion_srOnly__BurUg',
    decorEntrance: 'motion_decorEntrance__xAu08',
    decorEntranceRotate: 'motion_decorEntranceRotate__KP5WN',
    scratchRoot: 'motion_scratchRoot__pYuzO',
    scratchCanvas: 'motion_scratchCanvas__FXJIz',
    scratchCanvasGone: 'motion_scratchCanvasGone__zphIy',
    preloader: 'motion_preloader__Ec5fh',
    preloaderFixed: 'motion_preloaderFixed__j03lZ',
    preloaderLeaving: 'motion_preloaderLeaving__TQTx1',
    preloaderMonogram: 'motion_preloaderMonogram__TfOQY',
    preloaderBar: 'motion_preloaderBar__I4WRg',
    preloaderFill: 'motion_preloaderFill__XiLwt',
} as const;

/* ==========================================================================
   SAAT PHERE THEME VARIABLES (Module 51930 + Module 44365)
   ========================================================================== */

const SAAT_PHERE_THEME_VARS: React.CSSProperties = {
    '--wed-page-bg': '#FBF0D6',
    '--wed-surface': '#FFFAEE',
    '--wed-surface-alt': '#F7E7C2',
    '--sp-blush': '#F3DDAA',
    '--wed-ink': '#47161F',
    '--wed-ink-soft': '#6E4A50',
    '--wed-accent': '#A8325B',
    '--wed-accent-deep': '#8E2549',
    '--wed-gold': '#C9973B',
    '--wed-gold-soft': '#F2B33D',
    '--wed-frame-line': 'rgba(168, 50, 91, 0.28)',
    '--wed-scrim': 'rgba(71, 22, 31, 0.55)',
    '--wed-gold-text': '#7b5613',
    '--wed-on-accent': '#FFFAF1',
    '--wed-font-display': "'Rozha One', 'Playfair Display', Georgia, serif",
    '--wed-font-heading': "'Rozha One', 'Playfair Display', Georgia, serif",
    '--wed-font-label': "'Poppins', 'Helvetica Neue', Arial, sans-serif",
    '--wed-font-body': "'Poppins', 'Helvetica Neue', Arial, sans-serif",
    '--wed-font-script': "'Amita', 'Apple Chancery', cursive",
    '--wed-size-display': 'clamp(30px, 10.5cqw, 66px)',
    '--wed-size-heading': 'clamp(20px, 5.4cqw, 36px)',
    '--wed-size-label': 'clamp(10px, 2.7cqw, 13px)',
    '--wed-size-body': 'clamp(14px, 3.6cqw, 17px)',
    '--wed-size-script': 'clamp(22px, 6.4cqw, 40px)',
    '--wed-size-display-fb': '40.95px',
    '--wed-size-heading-fb': '21.06px',
    '--wed-size-label-fb': '10.53px',
    '--wed-size-body-fb': '14.04px',
    '--wed-size-script-fb': '24.96px',
    '--wed-ease-out': 'cubic-bezier(0.22, 1, 0.36, 1)',
    '--wed-ease-in-out': 'cubic-bezier(0.65, 0, 0.35, 1)',
    '--wed-ease-soft': 'cubic-bezier(0.4, 0, 0.2, 1)',
    '--wed-dur-fast': '180ms',
    '--wed-dur-base': '420ms',
    '--wed-dur-slow': '900ms',
    '--wed-dur-ceremonial': '1600ms',
    '--wed-space-xs': 'clamp(6px, 1.5cqw, 10px)',
    '--wed-space-sm': 'clamp(12px, 3cqw, 18px)',
    '--wed-space-md': 'clamp(20px, 5cqw, 32px)',
    '--wed-space-lg': 'clamp(36px, 9cqw, 64px)',
    '--wed-space-xl': 'clamp(56px, 14cqw, 104px)',
    '--wed-space-xs-fb': '5.85px',
    '--wed-space-sm-fb': '11.7px',
    '--wed-space-md-fb': '19.5px',
    '--wed-space-lg-fb': '35.1px',
    '--wed-space-xl-fb': '54.6px',
} as React.CSSProperties;

/* ==========================================================================
   SHAGUN STUDIO SAAT PHERE PREVIEW DEFAULTS
   ========================================================================== */

const DEFAULT_SAAT_PHERE_GALLERY = [
    `${GALLERY_BASE}/engagement.webp`,
    `${GALLERY_BASE}/palace.webp`,
    `${GALLERY_BASE}/jhoola.webp`,
    `${GALLERY_BASE}/golden-hour.webp`,
];

/* ==========================================================================
   DATE, CALENDAR, & HELPER FUNCTIONS (Modules 99126, 76668, 29111)
   ========================================================================== */

function parseLocalDate(str?: string): Date | null {
    return parseWeddingDate(str);
}

/** Local calendar date as YYYY-MM-DD. */
function toIsoDate(d: Date): string {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Event map: the couple's own map link when given, otherwise a search for the venue (as Royal Sanctuary). */
function buildEventMapHref(mapLink?: string, venue?: string): string {
    const link = (mapLink || '').trim();
    if (link && !/^(null|undefined|venue details to follow)$/i.test(link)) {
        return /^https?:\/\//i.test(link) ? link : `https://${link}`;
    }
    return venue ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue)}` : '';
}

function parseDateParts(str?: string) {
    const d = parseLocalDate(str);
    if (!d) return null;
    return {
        day: String(d.getDate()).padStart(2, '0'),
        month: d.toLocaleDateString('en-IN', { month: 'long' }),
        weekday: d.toLocaleDateString('en-IN', { weekday: 'long' }),
        year: String(d.getFullYear()),
    };
}

function parseEventDateTime(dateStr?: string, timeStr?: string): Date | null {
    if (!dateStr) return null;
    const cleanDate = dateStr.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) {
        const parsed = new Date(cleanDate);
        return Number.isNaN(parsed.getTime()) ? null : parsed;
    }
    const cleanTime = timeStr && /^\d{2}:\d{2}$/.test(timeStr.trim()) ? timeStr.trim() : '11:00';
    const dt = new Date(`${cleanDate}T${cleanTime}:00`);
    return Number.isNaN(dt.getTime()) ? null : dt;
}

function toIcsUtcStamp(d: Date): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;
}

function buildGoogleCalendarHref({
    title,
    date,
    time,
    location,
    description,
    durationHours = 3,
}: {
    title: string;
    date?: string;
    time?: string;
    location?: string;
    description?: string;
    durationHours?: number;
}): string {
    const start = parseEventDateTime(date, time);
    if (!start) return '#';
    const end = new Date(start.getTime() + durationHours * 3600000);
    const params = new URLSearchParams({
        action: 'TEMPLATE',
        text: title,
        dates: `${toIcsUtcStamp(start)}/${toIcsUtcStamp(end)}`,
        details: description || '',
        location: location || '',
    });
    return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function findScrollContainer(el: HTMLElement | null): HTMLElement | null {
    let cur = el?.parentElement ?? null;
    while (cur && cur !== document.body && cur !== document.documentElement) {
        const s = window.getComputedStyle(cur);
        const oy = s.overflowY;
        if ((oy === 'auto' || oy === 'scroll' || oy === 'overlay') && cur.clientHeight > 0) {
            return cur;
        }
        cur = cur.parentElement;
    }
    return null;
}

/* ==========================================================================
   DECORATIVE & MOTION PRIMITIVES (Modules 23778, 31582, 53014, 21569, 35165, 79002)
   ========================================================================== */

function OrnateFrame({
    borderImage,
    slice = 80,
    thickness = 'clamp(16px, 5cqw, 36px)',
    outset = '0px',
    repeat = 'stretch',
    padding,
    className,
    style,
    children,
}: {
    borderImage: string;
    slice?: number | string;
    thickness?: string;
    outset?: string;
    repeat?: string;
    padding?: string;
    className?: string;
    style?: React.CSSProperties;
    children?: React.ReactNode;
}) {
    const fallbackThickness = useMemo(() => {
        const m = /^clamp\(\s*([^,]+),\s*([0-9.]+)cqw\s*,\s*([^)]+)\)$/.exec(thickness.trim());
        if (!m) return undefined;
        const min = parseFloat(m[1]);
        const cqw = parseFloat(m[2]);
        const max = parseFloat(m[3]);
        if (Number.isNaN(min) || Number.isNaN(cqw) || Number.isNaN(max)) return undefined;
        const px = Math.min(max, Math.max(min, (cqw * 390) / 100));
        return `${Math.round(px * 100) / 100}px`;
    }, [thickness]);

    return (
        <div
            className={[DECOR_CLASSES.frame, className].filter(Boolean).join(' ')}
            style={{
                position: 'relative',
                boxSizing: 'border-box',
                borderStyle: 'solid',
                borderColor: 'transparent',
                borderWidth: 'var(--of-thickness)',
                borderImageSource: `url(${borderImage})`,
                borderImageSlice: `${slice} fill`,
                borderImageWidth: 'var(--of-thickness)',
                borderImageOutset: outset,
                borderImageRepeat: repeat,
                padding: padding ?? 'var(--wed-space-md)',
                '--of-thickness': thickness,
                '--of-thickness-fb': fallbackThickness ?? thickness,
                ...style,
            } as React.CSSProperties}
        >
            {children}
        </div>
    );
}

function PaperTextureOverlay({
    src,
    tilePx = 320,
    opacity = 0.25,
    blend = 'multiply',
    zIndex = 0,
}: {
    src: string;
    tilePx?: number;
    opacity?: number;
    blend?: React.CSSProperties['mixBlendMode'];
    zIndex?: number;
}) {
    return (
        <div
            aria-hidden="true"
            style={{
                position: 'absolute',
                inset: 0,
                backgroundImage: `url(${src})`,
                backgroundRepeat: 'repeat',
                backgroundSize: `${tilePx}px ${tilePx}px`,
                opacity,
                mixBlendMode: blend,
                pointerEvents: 'none',
                zIndex,
            }}
        />
    );
}

function CornerSprig({
    src,
    corner,
    widthPct = 28,
    maxPx = 220,
    offsetPx = 0,
    zIndex = 1,
    rotateDeg = 0,
    mirror = true,
    className,
    style,
}: {
    src: string;
    corner: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
    widthPct?: number;
    maxPx?: number;
    offsetPx?: number;
    zIndex?: number;
    rotateDeg?: number;
    /** Flip the art for right/bottom corners; false when the art is already drawn for that corner. */
    mirror?: boolean;
    className?: string;
    style?: React.CSSProperties;
}) {
    const pos: React.CSSProperties = {
        position: 'absolute',
        width: `min(${widthPct}%, ${maxPx}px)`,
        height: 'auto',
        pointerEvents: 'none',
        userSelect: 'none',
        zIndex,
    };
    const transforms: string[] = [];
    if (corner.startsWith('top')) pos.top = offsetPx;
    else pos.bottom = offsetPx;
    if (corner.endsWith('left')) pos.left = offsetPx;
    else pos.right = offsetPx;

    if (mirror) {
        if (corner === 'top-right') transforms.push('scaleX(-1)');
        else if (corner === 'bottom-left') transforms.push('scaleY(-1)');
        else if (corner === 'bottom-right') transforms.push('scale(-1, -1)');
    }
    if (rotateDeg) transforms.push(`rotate(${rotateDeg}deg)`);
    if (transforms.length) pos.transform = transforms.join(' ');

    return (
        <img
            src={src}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className={className}
            style={{ ...pos, ...style }}
        />
    );
}

function DecorEntrance({
    from = 'bottom',
    distance = 28,
    scaleFrom = 0.92,
    rotateFrom = 0,
    delay = 0,
    duration = 1100,
    threshold = 0.15,
    className,
    style,
    children,
}: {
    from?: 'left' | 'right' | 'top' | 'bottom' | 'scale';
    distance?: number;
    scaleFrom?: number;
    rotateFrom?: number;
    delay?: number;
    duration?: number;
    threshold?: number;
    className?: string;
    style?: React.CSSProperties;
    children: React.ReactNode;
}) {
    const ref = useRef<HTMLDivElement | null>(null);
    const [entered, setEntered] = useState(false);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        if (typeof IntersectionObserver === 'undefined') {
            setEntered(true);
            return;
        }
        const io = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    if (entry.isIntersecting) {
                        setEntered(true);
                        io.disconnect();
                        break;
                    }
                }
            },
            { threshold, rootMargin: '80px 0px 80px 0px' }
        );
        io.observe(el);
        return () => io.disconnect();
    }, [threshold]);

    let tx = 0;
    let ty = 0;
    if (!entered) {
        if (from === 'left') tx = -distance;
        else if (from === 'right') tx = distance;
        else if (from === 'top') ty = -distance;
        else if (from === 'bottom') ty = distance;
    }

    const scale = entered ? 1 : scaleFrom;
    const rot = entered ? 0 : rotateFrom;
    const classes = [
        MOTION_CLASSES.decorEntrance,
        rotateFrom !== 0 ? MOTION_CLASSES.decorEntranceRotate : '',
        className,
    ]
        .filter(Boolean)
        .join(' ');

    return (
        <div
            ref={ref}
            aria-hidden="true"
            className={classes}
            style={{
                opacity: entered ? 1 : 0,
                transform: `translate3d(${tx}px, ${ty}px, 0) scale(${scale})`,
                transitionProperty: 'opacity, transform',
                transitionDuration: `${duration}ms`,
                transitionTimingFunction: 'var(--wed-ease-out, cubic-bezier(0.22, 1, 0.36, 1))',
                transitionDelay: `${delay}ms`,
                willChange: entered ? 'auto' : 'opacity, transform',
                '--wed-enter-rot': `${rot}deg`,
                ...style,
            } as React.CSSProperties}
        >
            {children}
        </div>
    );
}

function AmbientPetalCanvas({
    count = 16,
    colors = ['#F08C1A', '#F2B33D', '#D14D7E', '#F7CDD3'],
    shape = 'petal',
    drift = 'down',
    speed = 1,
    wind = 0.25,
    sizeRange = [6, 14],
    opacityRange = [0.45, 0.9],
    zIndex = 2,
    paused = false,
    className,
}: {
    count?: number;
    colors?: string[];
    shape?: 'petal' | 'sparkle' | 'star';
    drift?: 'down' | 'up' | 'float';
    speed?: number;
    wind?: number;
    sizeRange?: [number, number];
    opacityRange?: [number, number];
    zIndex?: number;
    paused?: boolean;
    className?: string;
}) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const colorsKey = colors.join('|');
    const [minSize, maxSize] = sizeRange;
    const [minOp, maxOp] = opacityRange;

    useEffect(() => {
        if (paused) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        let width = 0;
        let height = 0;

        const resize = () => {
            const rect = canvas.getBoundingClientRect();
            width = Math.max(1, rect.width);
            height = Math.max(1, rect.height);
            canvas.width = Math.round(width * dpr);
            canvas.height = Math.round(height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        resize();

        const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
        ro?.observe(canvas);

        const palette = colorsKey ? colorsKey.split('|') : ['#f4b183'];
        const rand = (a: number, b: number) => a + Math.random() * (b - a);

        const spawn = (randomY: boolean) => {
            const size = rand(minSize, maxSize);
            const vyBase =
                drift === 'up'
                    ? -rand(0.25, 0.7) * speed
                    : drift === 'float'
                      ? rand(-0.2, 0.2) * speed
                      : rand(0.35, 0.95) * speed;
            return {
                x: rand(0, width || 360),
                y: randomY ? rand(0, height || 640) : drift === 'up' ? (height || 640) + size : -size,
                vx: rand(-0.25, 0.25) + wind * 0.4,
                vy: vyBase,
                size,
                rot: rand(0, Math.PI * 2),
                vrot: rand(-0.018, 0.018),
                swayAmp: rand(0.3, 1.1),
                swayFreq: rand(0.008, 0.022),
                phase: rand(0, Math.PI * 2),
                color: palette[Math.floor(Math.random() * palette.length)] || '#f4b183',
                opacity: rand(minOp, maxOp),
            };
        };

        const particles = Array.from({ length: count }, () => spawn(true));
        let inView = true;
        const io =
            typeof IntersectionObserver !== 'undefined'
                ? new IntersectionObserver(([entry]) => {
                      inView = entry?.isIntersecting ?? true;
                  })
                : null;
        io?.observe(canvas);

        let raf = 0;
        let tick = 0;
        const draw = () => {
            raf = requestAnimationFrame(draw);
            if (!inView || document.hidden) return;
            tick += 1;
            ctx.clearRect(0, 0, width, height);

            for (let i = 0; i < particles.length; i++) {
                const p = particles[i];
                p.phase += p.swayFreq;
                p.x += p.vx + Math.sin(p.phase) * p.swayAmp;
                p.y += p.vy;
                p.rot += p.vrot;

                const margin = p.size * 2;
                if (drift === 'down' && p.y > height + margin) {
                    particles[i] = spawn(false);
                    continue;
                }
                if (drift === 'up' && p.y < -margin) {
                    particles[i] = spawn(false);
                    continue;
                }
                if (drift === 'float' && (p.y < -margin || p.y > height + margin)) {
                    p.vy = -p.vy;
                }
                if (p.x > width + margin) p.x = -margin;
                else if (p.x < -margin) p.x = width + margin;

                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rot);
                ctx.globalAlpha =
                    shape === 'sparkle'
                        ? p.opacity * (0.55 + 0.45 * Math.sin(tick * 0.05 + p.phase))
                        : p.opacity;
                ctx.fillStyle = p.color;

                if (shape === 'petal') {
                    const s = p.size;
                    ctx.beginPath();
                    ctx.moveTo(0, -s * 0.6);
                    ctx.bezierCurveTo(s * 0.65, -s * 0.4, s * 0.65, s * 0.5, 0, s * 0.7);
                    ctx.bezierCurveTo(-s * 0.65, s * 0.5, -s * 0.65, -s * 0.4, 0, -s * 0.6);
                    ctx.closePath();
                    ctx.fill();
                } else {
                    const r = p.size * 0.5;
                    ctx.beginPath();
                    ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.restore();
            }
        };

        raf = requestAnimationFrame(draw);
        return () => {
            cancelAnimationFrame(raf);
            ro?.disconnect();
            io?.disconnect();
        };
    }, [count, colorsKey, shape, drift, speed, wind, minSize, maxSize, minOp, maxOp, paused]);

    return (
        <canvas
            ref={canvasRef}
            aria-hidden="true"
            className={className}
            style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                pointerEvents: 'none',
                zIndex,
            }}
        />
    );
}

/* ==========================================================================
   PRELOADER OVERLAY (Module 21569)
   ========================================================================== */

function PreloaderOverlay({
    monogram,
    WatchUrls,
    minDisplayMs = 550,
    maxWaitMs = 2600,
    className,
}: {
    monogram: string;
    WatchUrls: string[];
    minDisplayMs?: number;
    maxWaitMs?: number;
    className?: string;
}) {
    const rootRef = useRef<HTMLDivElement | null>(null);
    const [phase, setPhase] = useState<'visible' | 'leaving' | 'gone'>('visible');
    const [progress, setProgress] = useState(0);
    const [fixed, setFixed] = useState(false);
    const urlsKey = WatchUrls.join('|');

    useEffect(() => {
        const el = rootRef.current;
        if (!el) return;
        const sc = findScrollContainer(el);
        setFixed(!sc);
    }, []);

    useEffect(() => {
        let cancelled = false;
        const start = performance.now();
        const urls = urlsKey ? urlsKey.split('|').filter(Boolean) : [];
        let loaded = 0;
        const total = Math.max(1, urls.length);

        const finish = () => {
            if (cancelled) return;
            const elapsed = performance.now() - start;
            const wait = Math.max(0, minDisplayMs - elapsed);
            window.setTimeout(() => {
                if (cancelled) return;
                setPhase('leaving');
                window.setTimeout(() => {
                    if (!cancelled) setPhase('gone');
                }, 900);
            }, wait);
        };

        const timeout = window.setTimeout(finish, maxWaitMs);

        if (urls.length === 0) {
            setProgress(1);
            finish();
        } else {
            urls.forEach((src) => {
                const img = new Image();
                const done = () => {
                    if (cancelled) return;
                    loaded += 1;
                    setProgress(loaded / total);
                    if (loaded >= total) finish();
                };
                img.onload = () => {
                    if (typeof img.decode === 'function') {
                        img.decode().then(done, done);
                    } else {
                        done();
                    }
                };
                img.onerror = done;
                img.src = src;
            });
        }

        return () => {
            cancelled = true;
            window.clearTimeout(timeout);
        };
    }, [urlsKey, minDisplayMs, maxWaitMs]);

    if (phase === 'gone') return null;

    const classes = [
        MOTION_CLASSES.preloader,
        fixed ? MOTION_CLASSES.preloaderFixed : '',
        phase === 'leaving' ? MOTION_CLASSES.preloaderLeaving : '',
        className,
    ]
        .filter(Boolean)
        .join(' ');

    return (
        <div ref={rootRef} className={classes} role="status" aria-live="polite" aria-label="Loading invitation">
            <div className={MOTION_CLASSES.preloaderMonogram}>{monogram}</div>
            <div className={MOTION_CLASSES.preloaderBar}>
                <div
                    className={MOTION_CLASSES.preloaderFill}
                    style={{ width: `${Math.round(Math.max(0.15, progress) * 100)}%` }}
                />
            </div>
        </div>
    );
}

/* ==========================================================================
   OPENING COVER OVERLAY
   - Shows the opening still (curtained stage) full-screen.
   - Tap anywhere → calls onOpen() inside the tap (so the hero film may start
     with sound) and fades away, revealing the hero film underneath.
   ========================================================================== */

const OPENING_BASE = '/website-templates/modern-romance/saat-phere/opening';
const OPENING_POSTER = `${OPENING_BASE}/opening-poster.webp`;
const OPENING_FILM = `${OPENING_BASE}/opening.mp4`;
const OPENING_MELT_MS = 700;
/** Seconds into the film when the curtains have fully parted → reveal names. */
const NAMES_REVEAL_AT_SEC = 5.5;
/** Set on <html> while the hero film plays with sound, so music waits. */
const FILM_PLAYING_ATTR = 'data-mr-film-playing';

function OpeningCover({
    poster,
    onOpen,
    toLine = 'To our dearest guests',
}: {
    poster: string;
    onOpen: () => void;
    toLine?: string;
}) {
    const rootRef = useRef<HTMLDivElement | null>(null);
    const tapRef = useRef<HTMLButtonElement | null>(null);
    const [phase, setPhase] = useState<'closed' | 'leaving' | 'hidden'>('closed');
    const [fixed, setFixed] = useState(false);

    useEffect(() => {
        const el = rootRef.current;
        if (el) setFixed(!findScrollContainer(el));
    }, []);

    // Lock page scroll until the cover is tapped.
    useEffect(() => {
        if (phase !== 'closed') return;
        const el = rootRef.current;
        if (!el) return;
        const sc = findScrollContainer(el);
        if (sc) {
            const prev = sc.style.overflowY;
            sc.style.overflowY = 'hidden';
            return () => {
                sc.style.overflowY = prev;
            };
        }
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = prev;
        };
    }, [phase]);

    useEffect(() => {
        if (phase !== 'closed') return;
        const id = requestAnimationFrame(() => tapRef.current?.focus({ preventScroll: true }));
        return () => cancelAnimationFrame(id);
    }, [phase]);

    const open = useCallback(() => {
        if (phase !== 'closed') return;
        onOpen();
        setPhase('leaving');
    }, [phase, onOpen]);

    useEffect(() => {
        if (phase !== 'leaving') return;
        const id = window.setTimeout(() => setPhase('hidden'), OPENING_MELT_MS);
        return () => window.clearTimeout(id);
    }, [phase]);

    useEffect(() => {
        if (phase !== 'closed') return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') open();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [phase, open]);

    if (phase === 'hidden') return null;

    return (
        <div
            ref={rootRef}
            className={`mr-opening${fixed ? ' mr-opening--fixed' : ''}`}
            data-mr-opening=""
            data-phase={phase}
            role="dialog"
            aria-modal="true"
            aria-label="Open wedding invitation"
        >
            <button
                ref={tapRef}
                type="button"
                className="mr-opening__tap"
                onClick={open}
                disabled={phase !== 'closed'}
                aria-label={`${toLine}. Tap to open the invitation`}
            >
                <img
                    className="mr-opening__media"
                    src={poster}
                    alt=""
                    aria-hidden="true"
                    fetchPriority="high"
                    decoding="async"
                    draggable={false}
                />
                <span className="mr-opening__plate" aria-hidden="true">
                    {toLine && <span className="mr-opening__to">{toLine}</span>}
                    <span className="mr-opening__hint">
                        <span className="mr-opening__deva">खोलिए</span>
                        <span className="mr-opening__latin">Tap to open the invitation</span>
                    </span>
                </span>
            </button>
        </div>
    );
}

/* ==========================================================================
   GOLD-FOIL SCRATCH CARD FOR SHUBH MUHURAT DATE REVEAL (Module 79002)
   ========================================================================== */

function ScratchToReveal({
    foilImage,
    foilColor = '#C9973B',
    brushPx = 40,
    threshold = 0.45,
    hint = 'Scratch with your finger to reveal the date',
    onScratchStart,
    onReveal,
    className,
    style,
    children,
}: {
    foilImage: string;
    foilColor?: string;
    brushPx?: number;
    threshold?: number;
    hint?: string;
    onScratchStart?: () => void;
    onReveal?: () => void;
    className?: string;
    style?: React.CSSProperties;
    children: React.ReactNode;
}) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const [revealed, setRevealed] = useState(false);
    const isDrawingRef = useRef(false);
    const startedRef = useRef(false);
    const lastPosRef = useRef<{ x: number; y: number } | null>(null);
    const strokeCountRef = useRef(0);

    const completeReveal = () => {
        setRevealed((prev) => {
            if (!prev) onReveal?.();
            return true;
        });
    };

    const notifyStart = () => {
        if (!startedRef.current) {
            startedRef.current = true;
            onScratchStart?.();
        }
    };

    useEffect(() => {
        if (revealed) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        let img: HTMLImageElement | null = null;

        const paintFoil = () => {
            const rect = canvas.getBoundingClientRect();
            const w = Math.max(1, rect.width);
            const h = Math.max(1, rect.height);
            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(h * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.globalCompositeOperation = 'source-over';
            ctx.fillStyle = foilColor;
            ctx.fillRect(0, 0, w, h);

            if (img && img.complete && img.naturalWidth > 0) {
                const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
                const dw = img.naturalWidth * scale;
                const dh = img.naturalHeight * scale;
                ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
            }
        };

        paintFoil();
        img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = paintFoil;
        img.src = foilImage;

        const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(paintFoil) : null;
        ro?.observe(canvas);
        return () => ro?.disconnect();
    }, [foilImage, foilColor, revealed]);

    const scratchPoint = (x: number, y: number) => {
        const canvas = canvasRef.current;
        if (!canvas || revealed) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.globalCompositeOperation = 'destination-out';
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = brushPx;

        const last = lastPosRef.current;
        ctx.beginPath();
        if (last) {
            ctx.moveTo(last.x, last.y);
            ctx.lineTo(x, y);
            ctx.stroke();
        } else {
            ctx.arc(x, y, brushPx * 0.5, 0, Math.PI * 2);
            ctx.fill();
        }
        lastPosRef.current = { x, y };
        strokeCountRef.current += 1;

        if (strokeCountRef.current % 10 === 0) {
            try {
                const { width, height } = canvas;
                const data = ctx.getImageData(0, 0, width, height).data;
                let transparent = 0;
                let total = 0;
                for (let i = 3; i < data.length; i += 32) {
                    total += 1;
                    if (data[i] < 64) transparent += 1;
                }
                if (total > 0 && transparent / total >= threshold) {
                    completeReveal();
                }
            } catch {
                if (strokeCountRef.current > 45) completeReveal();
            }
        }
    };

    const getLocalCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
        const canvas = canvasRef.current;
        if (!canvas) return { x: 0, y: 0 };
        const rect = canvas.getBoundingClientRect();
        return {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
        };
    };

    const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
        if (revealed) return;
        isDrawingRef.current = true;
        lastPosRef.current = null;
        notifyStart();
        try {
            e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
            /* ignore */
        }
        const pt = getLocalCoords(e);
        scratchPoint(pt.x, pt.y);
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
        if (!isDrawingRef.current || revealed) return;
        const pt = getLocalCoords(e);
        scratchPoint(pt.x, pt.y);
    };

    const handlePointerEnd = () => {
        isDrawingRef.current = false;
        lastPosRef.current = null;
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            notifyStart();
            completeReveal();
        }
    };

    return (
        <div
            className={[MOTION_CLASSES.scratchRoot, className].filter(Boolean).join(' ')}
            style={style}
        >
            {children}
            <canvas
                ref={canvasRef}
                role="button"
                tabIndex={revealed ? -1 : 0}
                aria-label={hint}
                aria-hidden={revealed}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerEnd}
                onPointerCancel={handlePointerEnd}
                onKeyDown={handleKeyDown}
                className={[
                    MOTION_CLASSES.scratchCanvas,
                    revealed ? MOTION_CLASSES.scratchCanvasGone : '',
                ]
                    .filter(Boolean)
                    .join(' ')}
            />
        </div>
    );
}

/* ==========================================================================
   LIVE COUNTDOWN TIMER (Module 56425)
   ========================================================================== */

function computeCountdownParts(target: Date) {
    const diff = Math.max(0, target.getTime() - Date.now());
    return {
        days: Math.floor(diff / 86400000),
        hours: Math.floor((diff / 3600000) % 24),
        minutes: Math.floor((diff / 60000) % 60),
        seconds: Math.floor((diff / 1000) % 60),
    };
}

function CountdownTimer({ targetDate, className = '' }: { targetDate?: string; className?: string }) {
    const target = useMemo(() => {
        if (!targetDate) return null;
        const str = targetDate.includes('T') ? targetDate : `${targetDate}T11:00:00`;
        const d = new Date(str);
        return Number.isNaN(d.getTime()) ? null : d;
    }, [targetDate]);

    const [parts, setParts] = useState<{
        days: number;
        hours: number;
        minutes: number;
        seconds: number;
    } | null>(null);

    useEffect(() => {
        if (!target) return;
        const update = () => setParts(computeCountdownParts(target));
        update();
        const id = window.setInterval(update, 1000);
        return () => window.clearInterval(id);
    }, [target]);

    if (!target) return null;
    const pad = (n: number) => String(n).padStart(2, '0');

    return (
        <div className={`we-countdown ${className}`.trim()} aria-label="Countdown to wedding">
            <span>
                <strong>{parts ? pad(parts.days) : '—'}</strong>
                <small>Days</small>
            </span>
            <span>
                <strong>{parts ? pad(parts.hours) : '—'}</strong>
                <small>Hours</small>
            </span>
            <span>
                <strong>{parts ? pad(parts.minutes) : '—'}</strong>
                <small>Mins</small>
            </span>
            <span>
                <strong>{parts ? pad(parts.seconds) : '—'}</strong>
                <small>Secs</small>
            </span>
        </div>
    );
}

/* ==========================================================================
   WARM REGARDS SECTION (Module 14662)
   ========================================================================== */

/* ==========================================================================
   MUSIC TOGGLE BUTTON (Module 49963)
   ========================================================================== */

function MusicToggle({ src }: { src: string }) {
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const [playing, setPlaying] = useState(false);

    useEffect(() => {
        const audio = audioRef.current;
        if (!audio) return;
        let unlocked = false;

        const playAudio = () => {
            if (unlocked) return;
            audio
                .play()
                .then(() => {
                    unlocked = true;
                    setPlaying(true);
                    cleanupUnlock();
                })
                .catch(() => {});
        };

        const handleFirstGesture = (e: Event) => {
            const target = e.target;
            if (target instanceof Element && target.closest('.we-music-toggle, [data-mr-opening]')) return;
            if (document.documentElement.hasAttribute(FILM_PLAYING_ATTR)) return;
            playAudio();
        };

        const cleanupUnlock = () => {
            window.removeEventListener('pointerdown', handleFirstGesture);
            window.removeEventListener('keydown', handleFirstGesture);
            window.removeEventListener('touchstart', handleFirstGesture);
        };

        const handleMusicPlayEvent = () => {
            audio
                .play()
                .then(() => {
                    unlocked = true;
                    setPlaying(true);
                    cleanupUnlock();
                })
                .catch(() => {});
        };

        window.addEventListener('pointerdown', handleFirstGesture, { passive: true });
        window.addEventListener('touchstart', handleFirstGesture, { passive: true });
        window.addEventListener('keydown', handleFirstGesture);
        window.addEventListener('wed:music-play', handleMusicPlayEvent);

        return () => {
            cleanupUnlock();
            window.removeEventListener('wed:music-play', handleMusicPlayEvent);
        };
    }, [src]);

    const toggle = () => {
        const audio = audioRef.current;
        if (!audio) return;
        if (playing) {
            audio.pause();
            setPlaying(false);
        } else {
            audio
                .play()
                .then(() => setPlaying(true))
                .catch(() => setPlaying(false));
        }
    };

    return (
        <>
            <audio ref={audioRef} src={src} loop preload="none" />
            <button
                type="button"
                onClick={toggle}
                className={`we-music-toggle ${playing ? 'is-playing' : ''}`}
                aria-label={playing ? 'Pause background music' : 'Play background music'}
                title={playing ? 'Pause music' : 'Play music'}
            >
                {playing ? (
                    <span className="we-music-bars" aria-hidden="true">
                        <i />
                        <i />
                        <i />
                    </span>
                ) : (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M8 5v14l11-7z" />
                    </svg>
                )}
            </button>
        </>
    );
}

/* ==========================================================================
   MAIN SAAT PHERE REPLICA COMPONENT FOR MODERN ROMANCE (Module 92427)
   ========================================================================== */

export default function ModernRomance({ wedding, isPreview = false }: WebsiteTemplateProps) {
    const data = useWeddingTemplateData(wedding, isPreview);

    // ─── Field mapping: same sources & fallbacks as Royal Sanctuary (RSVPForm) ───
    // Names in "Creating Invite For" order (Wedding.brideFirst).
    const heroNameFirst = data.primaryName;
    const heroNameSecond = data.secondaryName;
    const coupleNames = data.orderedCoupleNames;

    // RSVP: preview / sample sites show the thank-you without saving anything.
    const rsvpIsPreview =
        isPreview || !wedding?.id || wedding.id === 'sample' || wedding.id === 'preview';
    const handleRsvpSubmit = (e: React.FormEvent) => {
        if (!rsvpIsPreview) {
            void data.handleSubmit(e);
            return;
        }
        e.preventDefault();
        if (!data.guestName.trim()) {
            data.setNameError(true);
            document.getElementById('rsvp-guest-name')?.focus();
            return;
        }
        data.setNameError(false);
        data.setStep('SUCCESS');
    };

    // Main wedding date & time (wedding event → primaryDate → weddingDate → date). No made-up fallback.
    const weddingDateObj = useMemo(() => parseWeddingDate(data.primaryDateStr), [data.primaryDateStr]);
    const weddingDateIso = weddingDateObj ? toIsoDate(weddingDateObj) : '';
    const countdownTarget = useMemo(() => {
        const d = parseWeddingDate(data.primaryDateStr, data.primaryTimeStr);
        if (!d) return '';
        const hasTime = Boolean(data.primaryTimeStr && /\d{1,2}[:.]\d{2}/.test(data.primaryTimeStr));
        const hh = String(hasTime ? d.getHours() : 11).padStart(2, '0');
        const mm = String(hasTime ? d.getMinutes() : 0).padStart(2, '0');
        return `${toIsoDate(d)}T${hh}:${mm}:00`;
    }, [data.primaryDateStr, data.primaryTimeStr]);
    const dateParts = useMemo(() => parseDateParts(weddingDateIso), [weddingDateIso]);
    const formattedDateLong = data.formattedPrimaryDate;

    // Personal invitation message (shown as entered); template copy only when none is set.
    const invitationMessage =
        data.invitationMessage ||
        'Together with our families, we invite you to join us as we take our seven steps together. Your presence, your laughter and your blessings are all we could wish for on this day.';

    // Parents — only what was entered, "Mr. & Mrs." added to bare names, in display order.
    const parentCards = [
        {
            role: data.brideFirst ? 'Daughter of' : 'Son of',
            parents: data.primaryParentsFormatted,
        },
        {
            role: data.brideFirst ? 'Son of' : 'Daughter of',
            parents: data.secondaryParentsFormatted,
        },
    ].filter((p) => Boolean(p.parents));
    const familyBlessing = 'Seek your blessings and warm wishes as their children begin a new chapter together.';

    // Events — every event the couple added (normalised by the shared hook exactly like
    // Royal Sanctuary's EventCard), honouring the wedding's site options.
    const siteOptions = useMemo(() => readSiteOptions(wedding.siteOptions), [wedding.siteOptions]);
    const eventsList = useMemo(
        () => (siteOptions.sortEventsByDate ? sortEventsByDate(data.events) : data.events),
        [siteOptions.sortEventsByDate, data.events]
    );

    // Gallery — the couple's photos; sample photos only on the sample/preview couple.
    const isSampleWedding = !wedding?.id || wedding.id === 'sample' || wedding.id === 'preview';
    const galleryPhotos = useMemo(() => {
        if (data.customGalleryImages.length > 0) return data.customGalleryImages;
        return isSampleWedding ? DEFAULT_SAAT_PHERE_GALLERY : [];
    }, [data.customGalleryImages, isSampleWedding]);

    // Resolve Audio
    const audioSrc =
        data.audioUrl && data.audioUrl !== '/music/shubha-aagaman.m4a'
            ? data.audioUrl
            : DEFAULT_AUDIO_SRC;

    // Interactive State
    const heroFilmRef = useRef<HTMLVideoElement | null>(null);
    const [namesShown, setNamesShown] = useState(false);
    const coverRef = useRef<HTMLElement | null>(null);
    const rsvpSectionRef = useRef<HTMLElement | null>(null);
    const floatBtnRef = useRef<HTMLButtonElement | null>(null);

    const [scratchStarted, setScratchStarted] = useState(false);
    const [dateRevealed, setDateRevealed] = useState(false);
    const [showMuhuratPetals, setShowMuhuratPetals] = useState(false);
    const [zoomedGalleryIdx, setZoomedGalleryIdx] = useState<number | null>(null);
    const [floatVisible, setFloatVisible] = useState(false);
    const [floatSticky, setFloatSticky] = useState(false);

    // Hero film: started from the opening-cover tap (so it can play with sound).
    // Background music waits until the film finishes.
    const musicStartedRef = useRef(false);
    const startMusicAfterFilm = useCallback(() => {
        document.documentElement.removeAttribute(FILM_PLAYING_ATTR);
        setNamesShown(true);
        if (musicStartedRef.current) return;
        musicStartedRef.current = true;
        window.dispatchEvent(new CustomEvent('wed:music-play'));
    }, []);

    const playHeroFilm = useCallback(() => {
        const v = heroFilmRef.current;
        if (!v) {
            startMusicAfterFilm();
            return;
        }
        document.documentElement.setAttribute(FILM_PLAYING_ATTR, '');
        v.currentTime = 0;
        v.muted = false;
        v.play().catch(() => {
            // Sound blocked → play silently rather than not at all.
            v.muted = true;
            v.play().catch(startMusicAfterFilm);
        });
    }, [startMusicAfterFilm]);

    useEffect(() => {
        return () => document.documentElement.removeAttribute(FILM_PLAYING_ATTR);
    }, []);

    // Muhurat petal burst timer on scratch card reveal (Module 92427 lines 323-328)
    useEffect(() => {
        if (!dateRevealed) return;
        setShowMuhuratPetals(true);
        const t = window.setTimeout(() => setShowMuhuratPetals(false), 5200);
        return () => window.clearTimeout(t);
    }, [dateRevealed]);

    // Floating RSVP pill observer (Module 92427 lines 329-364)
    useEffect(() => {
        const btn = floatBtnRef.current;
        if (btn) {
            setFloatSticky(Boolean(findScrollContainer(btn)));
        }
        const coverEl = coverRef.current;
        const rsvpEl = rsvpSectionRef.current;
        if (typeof IntersectionObserver === 'undefined' || !coverEl) return;

        let coverInView = true;
        let rsvpInView = false;
        const update = () => setFloatVisible(!coverInView && !rsvpInView);

        const io = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    if (entry.target === coverEl) coverInView = entry.isIntersecting;
                    else if (entry.target === rsvpEl) rsvpInView = entry.isIntersecting;
                }
                update();
            },
            { threshold: 0.08 }
        );
        io.observe(coverEl);
        if (rsvpEl) io.observe(rsvpEl);
        return () => io.disconnect();
    }, []);

    const preloadUrls = useMemo(
        () => [
            OPENING_POSTER,
        ],
        []
    );

    const monogram = [data.primaryInitial, data.secondaryInitial].filter(Boolean).join(' · ');

    return (
        <main className="published-page template-preview-page saat-phere-root">
            <WebsiteTemplateFonts />

            <div className={SP_CLASSES.site} style={SAAT_PHERE_THEME_VARS}>
                {/* 0. STICKY OVERLAYS: PRELOADER + OPENING IMAGE (tap → hero film) */}
                <div className={SP_CLASSES.overlays}>
                    <PreloaderOverlay
                        monogram={monogram}
                        WatchUrls={preloadUrls}
                        className={SP_CLASSES.preloader}
                    />
                    <OpeningCover poster={OPENING_POSTER} onOpen={playHeroFilm} />
                </div>

                {/* 1. HERO SECTION (#cover) — opening film */}
                <section
                    ref={coverRef}
                    className="mr-hero-film"
                    id="cover"
                    aria-label="Wedding invitation"
                >
                    <video
                        ref={heroFilmRef}
                        className="mr-hero-film__video"
                        poster={OPENING_POSTER}
                        playsInline
                        preload="auto"
                        disablePictureInPicture
                        onTimeUpdate={(e) => {
                            if (e.currentTarget.currentTime >= NAMES_REVEAL_AT_SEC) setNamesShown(true);
                        }}
                        onEnded={startMusicAfterFilm}
                        onError={startMusicAfterFilm}
                        aria-hidden="true"
                    >
                        <source src={OPENING_FILM} type="video/mp4" />
                    </video>
                    <div className="mr-hero-film__names" data-shown={namesShown ? '' : undefined}>
                        <h1 className="mr-hero-film__couple">
                            <span className="mr-hero-film__name">{heroNameFirst}</span>
                            <span className="mr-hero-film__amp" aria-hidden="true">
                                &amp;
                            </span>
                            <span className="mr-hero-film__name">{heroNameSecond}</span>
                        </h1>
                        {formattedDateLong && (
                            <p className="mr-hero-film__date">{formattedDateLong}</p>
                        )}
                    </div>
                    <span className="mr-hero-film__scroll" aria-hidden="true">
                        Scroll
                    </span>
                </section>

                {/* 2. SHUBH MUHURAT — INTERACTIVE GOLD-FOIL SCRATCH CARD (#muhurat) */}
                {dateParts && (
                    <section className={SP_CLASSES.muhurat} id="muhurat">
                        <span className={SP_CLASSES.eyebrow}>
                            <span className={SP_CLASSES.deva} lang="hi">
                                शुभ मुहूर्त
                            </span>
                            <span className={SP_CLASSES.eyebrowLatin}>The auspicious day</span>
                        </span>

                        <div className={SP_CLASSES.muhuratStack}>
                            {showMuhuratPetals && (
                                <AmbientPetalCanvas
                                    count={26}
                                    colors={['#F2B33D', '#C9973B', '#D14D7E', '#F08C1A']}
                                    speed={1.35}
                                    wind={0.28}
                                    sizeRange={[7, 15]}
                                    opacityRange={[0.6, 0.95]}
                                    zIndex={4}
                                    className={SP_CLASSES.muhuratPetals}
                                />
                            )}

                            <OrnateFrame
                                borderImage={`${ART_BASE}/frame-mandap.webp`}
                                slice="71"
                                thickness="clamp(16px, 5.2cqw, 34px)"
                                padding="clamp(18px, 5.5cqw, 34px) clamp(20px, 6cqw, 38px)"
                                className={SP_CLASSES.plaquePanel}
                            >
                                <ScratchToReveal
                                    foilImage={`${ART_BASE}/date-foil.webp`}
                                    foilColor="#C9973B"
                                    brushPx={40}
                                    threshold={0.45}
                                    hint="Scratch with your finger to reveal the wedding date"
                                    onScratchStart={() => setScratchStarted(true)}
                                    onReveal={() => setDateRevealed(true)}
                                    className={SP_CLASSES.plaqueScratch}
                                >
                                    <time
                                        dateTime={weddingDateIso}
                                        className={[
                                            SP_CLASSES.plaque,
                                            dateRevealed ? SP_CLASSES.plaqueRevealed : '',
                                        ]
                                            .filter(Boolean)
                                            .join(' ')}
                                    >
                                        <span className={SP_CLASSES.plaqueWeekday}>{dateParts.weekday}</span>
                                        <span className={SP_CLASSES.plaqueDay}>{dateParts.day}</span>
                                        <span className={SP_CLASSES.plaqueMonth}>
                                            {dateParts.month} {dateParts.year}
                                        </span>
                                    </time>
                                </ScratchToReveal>
                            </OrnateFrame>

                            {!dateRevealed && (
                                <p
                                    aria-hidden="true"
                                    className={[
                                        SP_CLASSES.muhuratHint,
                                        scratchStarted ? SP_CLASSES.hintFaded : '',
                                    ]
                                        .filter(Boolean)
                                        .join(' ')}
                                >
                                    Scratch away the gold
                                </p>
                            )}

                            <p className={SP_CLASSES.srOnly} role="status" aria-live="polite">
                                {dateRevealed ? `Wedding date revealed: ${formattedDateLong}` : ''}
                            </p>
                        </div>
                    </section>
                )}

                {/* 3. COUNTDOWN BAND ("Until the first phera") — needs a wedding date */}
                {countdownTarget && (
                <section className={SP_CLASSES.countdownBand} aria-label="Countdown to the wedding">
                    <span className={SP_CLASSES.eyebrow}>Until the first phera</span>
                    <div
                        className={[
                            SP_CLASSES.countdownStack,
                            dateRevealed ? SP_CLASSES.countdownPulse : '',
                        ]
                            .filter(Boolean)
                            .join(' ')}
                    >
                        <img
                            src={`${ART_BASE}/countdown-ornament.webp`}
                            alt=""
                            aria-hidden="true"
                            loading="lazy"
                            decoding="async"
                            className={SP_CLASSES.countdownRing}
                        />
                        <CountdownTimer targetDate={countdownTarget} className={SP_CLASSES.countdown} />
                    </div>
                </section>
                )}

                {/* 4. THE INVITATION (#invite) */}
                <section
                    className={SP_CLASSES.invite}
                    id="invite"
                    style={{ position: 'relative', overflow: 'hidden' }}
                >
                    <PaperTextureOverlay
                        src={`${ART_BASE}/paper-texture.webp`}
                        tilePx={300}
                        opacity={0.55}
                        blend="multiply"
                    />
                    <DecorEntrance from="left" distance={22} rotateFrom={-5}>
                        <CornerSprig
                            src={`${ART_BASE}/drape-left.webp`}
                            corner="top-left"
                            widthPct={30}
                            maxPx={260}
                            className="mr-invite-drape"
                        />
                    </DecorEntrance>
                    <DecorEntrance from="right" distance={22} rotateFrom={5} delay={120}>
                        <CornerSprig
                            src={`${ART_BASE}/drape-right.webp`}
                            corner="top-right"
                            widthPct={30}
                            maxPx={260}
                            mirror={false}
                            className="mr-invite-drape"
                        />
                    </DecorEntrance>

                    <span className={SP_CLASSES.eyebrow}>
                        <span className={SP_CLASSES.deva} lang="hi">
                            ॥ शुभ विवाह ॥
                        </span>
                        <span className={SP_CLASSES.eyebrowLatin}>The invitation</span>
                    </span>

                    <OrnateFrame
                        borderImage={`${ART_BASE}/frame-mandap.webp`}
                        slice="71"
                        thickness="clamp(16px, 5.2cqw, 34px)"
                        padding="clamp(22px, 6.5cqw, 44px) clamp(18px, 5.5cqw, 38px)"
                        className={SP_CLASSES.panel}
                    >
                        <img
                            src={`${ART_BASE}/motif-kalash.webp`}
                            alt=""
                            aria-hidden="true"
                            loading="lazy"
                            decoding="async"
                            className={SP_CLASSES.panelMotif}
                        />
                        <p className={SP_CLASSES.inviteText}>{invitationMessage}</p>
                    </OrnateFrame>
                </section>

                {/* 5. WITH THE BLESSINGS OF OUR FAMILIES (#families) — only parents that were entered */}
                {parentCards.length > 0 && (
                <section
                    className={SP_CLASSES.families}
                    id="families"
                    style={{ position: 'relative', overflow: 'hidden' }}
                >
                    <DecorEntrance from="bottom" distance={18} scaleFrom={0.9}>
                        <CornerSprig
                            src={`${ART_BASE}/motif-kalash.webp`}
                            corner="bottom-right"
                            widthPct={20}
                            offsetPx={8}
                            className={SP_CLASSES.familiesMotif}
                        />
                    </DecorEntrance>

                    <span className={SP_CLASSES.eyebrow}>With the blessings of our families</span>

                    <div className={SP_CLASSES.familyGrid}>
                        {parentCards.map((card, idx) => (
                            <React.Fragment key={card.role}>
                                {idx > 0 && (
                                    <span className={SP_CLASSES.familyKnot} aria-hidden="true">
                                        &amp;
                                    </span>
                                )}
                                <div className={SP_CLASSES.familyCard}>
                                    <span className={SP_CLASSES.familyRole}>{card.role}</span>
                                    <p className={SP_CLASSES.familyName}>{card.parents}</p>
                                </div>
                            </React.Fragment>
                        ))}
                    </div>

                    <p className={SP_CLASSES.blessing}>{familyBlessing}</p>
                </section>
                )}

                {/* 6. EVERY CELEBRATION — OUR EVENTS (#events) */}
                {eventsList.length > 0 && (
                <section
                    className={SP_CLASSES.events}
                    id="events"
                    style={{ position: 'relative', overflow: 'hidden' }}
                >
                    <PaperTextureOverlay
                        src={`${ART_BASE}/paper-texture.webp`}
                        tilePx={300}
                        opacity={0.45}
                        blend="multiply"
                    />

                    <span className={SP_CLASSES.eyebrow}>Every celebration</span>
                    <h2 className={SP_CLASSES.heading}>Our Events</h2>

                    <div className={SP_CLASSES.eventList}>
                        {eventsList.map((ev, idx) => {
                            const timeLabel = ev.time ? formatDisplayTime(ev.time) : '';
                            const formattedWhen = [ev.formattedDate, timeLabel ? `${timeLabel} onwards` : '']
                                .filter(Boolean)
                                .join(' · ');
                            const eventStart = siteOptions.eventAddToCalendar
                                ? parseWeddingDate(ev.date, ev.time)
                                : null;
                            const calArgs = {
                                title: `${ev.displayTitle} — ${coupleNames}`,
                                date: eventStart ? toIsoDate(eventStart) : '',
                                time: ev.time,
                                location: ev.hasVenueLocation ? ev.venueText : '',
                                description: ev.description,
                            };
                            const mapHref = ev.hasVenueLocation ? buildEventMapHref(ev.mapLink, ev.venueText) : '';

                            return (
                                <article
                                    key={ev.id || `${ev.displayTitle}-${idx}`}
                                    className={`${SP_CLASSES.eventCard} mr-event-card`}
                                    style={{ '--mr-event-frame': `url(${ART_BASE}/event-frame.webp)` } as React.CSSProperties}
                                >
                                    <div className="mr-event-card__body">
                                        <h3 className={SP_CLASSES.eventName}>{ev.displayTitle}</h3>
                                        {formattedWhen && (
                                            <p className={SP_CLASSES.eventWhen}>{formattedWhen}</p>
                                        )}
                                        <p className={SP_CLASSES.eventVenue}>{ev.venueText}</p>
                                        {ev.description && (
                                            <p className={SP_CLASSES.eventDesc}>{ev.description}</p>
                                        )}

                                        {(eventStart || mapHref) && (
                                        <div className={SP_CLASSES.eventActions}>
                                            {eventStart && (
                                            <a
                                                href={buildGoogleCalendarHref(calArgs)}
                                                target="_blank"
                                                rel="noreferrer"
                                            >
                                                <svg viewBox="0 0 16 16" aria-hidden="true">
                                                    <rect
                                                        x="2"
                                                        y="3.2"
                                                        width="12"
                                                        height="10.8"
                                                        rx="1.6"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        strokeWidth="1.3"
                                                    />
                                                    <path
                                                        d="M2 6.4h12M5.2 1.8v2.6M10.8 1.8v2.6"
                                                        stroke="currentColor"
                                                        strokeWidth="1.3"
                                                        strokeLinecap="round"
                                                    />
                                                </svg>
                                                Add to calendar
                                            </a>
                                            )}
                                            {mapHref && (
                                                <a
                                                    href={mapHref}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                >
                                                    <svg viewBox="0 0 16 16" aria-hidden="true">
                                                        <path
                                                            d="M8 1.6a4.6 4.6 0 0 0-4.6 4.6c0 3.4 4.6 8.2 4.6 8.2s4.6-4.8 4.6-8.2A4.6 4.6 0 0 0 8 1.6Zm0 6.4a1.8 1.8 0 1 1 0-3.6 1.8 1.8 0 0 1 0 3.6Z"
                                                            fill="none"
                                                            stroke="currentColor"
                                                            strokeWidth="1.3"
                                                        />
                                                    </svg>
                                                    {siteOptions.eventGetDirections ? 'Get Directions' : 'View Location on Maps'}
                                                </a>
                                            )}
                                        </div>
                                        )}
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                </section>
                )}

                {/* 9. A FEW FAVOURITES — OUR GALLERY (#gallery) */}
                {galleryPhotos.length > 0 && (
                <section className={SP_CLASSES.gallery} id="gallery">
                    <span className={SP_CLASSES.eyebrow}>A few favourites</span>
                    <h2 className={SP_CLASSES.heading}>Our Gallery</h2>

                    <div
                        className={SP_CLASSES.galleryGrid}
                        style={{ '--sp-gallery-cols': Math.min(galleryPhotos.length, 2) } as React.CSSProperties}
                    >
                        {galleryPhotos.map((src, idx) => {
                            const isOddLast =
                                galleryPhotos.length > 2 &&
                                galleryPhotos.length % 2 === 1 &&
                                idx === galleryPhotos.length - 1;
                            const isZoomed = zoomedGalleryIdx === idx;
                            return (
                                <figure
                                    key={`${src}-${idx}`}
                                    className={[
                                        SP_CLASSES.frame,
                                        isOddLast || isZoomed ? SP_CLASSES.frameSpan : '',
                                        isZoomed ? SP_CLASSES.frameZoom : '',
                                    ]
                                        .filter(Boolean)
                                        .join(' ')}
                                    role="button"
                                    tabIndex={0}
                                    aria-pressed={isZoomed}
                                    aria-label={isZoomed ? 'Shrink photo' : 'Enlarge photo'}
                                    onClick={() => setZoomedGalleryIdx(isZoomed ? null : idx)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' || e.key === ' ') {
                                            e.preventDefault();
                                            setZoomedGalleryIdx(isZoomed ? null : idx);
                                        }
                                    }}
                                >
                                    <img
                                        src={src}
                                        alt={coupleNames ? `${coupleNames}` : "Couple photo"}
                                        loading="lazy"
                                    />
                                </figure>
                            );
                        })}
                    </div>
                </section>
                )}

                {/* 11. RSVP — same design & behaviour as Royal Sanctuary ("Confirm Your Presence") */}
                <section ref={rsvpSectionRef} className="mr-rsvp-band" id="rsvp">
                    <div className="mr-rsvp-inner">
                        <section id="rsvp-section" className={rs.rsvpSection}>
                            {data.step === 'INVITE' ? (
                                <>
                                    <div className={rs.sectionHeaderWrap}>
                                        <span className={rs.sectionSubHead}>JOIN THE CELEBRATION</span>
                                        <h2 className={rs.sectionTitle}>Confirm Your Presence</h2>
                                        <p className={rs.sectionSubtitle}>
                                            Please let us know if you can join our celebration
                                        </p>
                                    </div>

                                    <form id="rsvp-form" className={rs.form} onSubmit={handleRsvpSubmit} noValidate>
                                        <div className={rs.field}>
                                            <label className={rs.fieldLabel}>
                                                <span>Will you be attending?</span>
                                            </label>
                                            <div className={rs.segmentedControl}>
                                                {(
                                                    [
                                                        { id: 'attending', label: "I'll be there 🎉" },
                                                        { id: 'maybe', label: 'Will try 🤞' },
                                                        { id: 'declined', label: 'Sending wishes 💛' },
                                                    ] as const
                                                ).map((opt) => (
                                                    <motion.button
                                                        key={opt.id}
                                                        type="button"
                                                        className={rs.segmentedTab}
                                                        data-active={data.status === opt.id}
                                                        aria-pressed={data.status === opt.id}
                                                        onClick={() => data.setStatus(opt.id)}
                                                        whileTap={{ scale: 0.96 }}
                                                    >
                                                        {data.status === opt.id && (
                                                            <motion.div
                                                                layoutId="mr-active-pill"
                                                                className={rs.segmentedPill}
                                                                transition={{ type: 'spring', bounce: 0.15, duration: 0.4 }}
                                                            />
                                                        )}
                                                        <span className={rs.segmentedLabel}>{opt.label}</span>
                                                    </motion.button>
                                                ))}
                                            </div>
                                            <div className={rs.feedbackMessage}>
                                                {data.status === 'attending' && "Can't wait to celebrate with you 🎉"}
                                                {data.status === 'maybe' && 'Hope you can make it 🤍'}
                                                {data.status === 'declined' && 'Your warm wishes mean so much 💛'}
                                            </div>
                                        </div>

                                        <div className={rs.field}>
                                            <label htmlFor="rsvp-guest-name" className={rs.fieldLabel}>
                                                <span>Your Full Name</span>
                                                {data.nameError && (
                                                    <span className={rs.fieldErrorText}>Name is required</span>
                                                )}
                                            </label>
                                            <input
                                                id="rsvp-guest-name"
                                                type="text"
                                                autoComplete="name"
                                                placeholder="e.g. Rahul Patil / The Sharma Family"
                                                className={`${rs.input} ${data.nameError ? rs.inputError : ''}`}
                                                value={data.guestName}
                                                onChange={(e) => {
                                                    data.setGuestName(e.target.value);
                                                    if (e.target.value.trim()) data.setNameError(false);
                                                }}
                                            />
                                        </div>

                                        <div className={rs.row}>
                                            <div className={rs.field}>
                                                <label className={rs.fieldLabel}>
                                                    <span>Total Guests</span>
                                                </label>
                                                <div className={rs.stepperWrap}>
                                                    <motion.button
                                                        type="button"
                                                        className={rs.stepperBtn}
                                                        onClick={data.decrementGuests}
                                                        disabled={data.adultCount <= 1}
                                                        aria-label="Fewer guests"
                                                        whileTap={{ scale: 0.92 }}
                                                    >
                                                        -
                                                    </motion.button>
                                                    <div className={rs.stepperValueBox}>
                                                        <AnimatePresence mode="popLayout" initial={false}>
                                                            <motion.span
                                                                key={data.adultCount}
                                                                className={rs.stepperValue}
                                                                initial={{ y: data.stepperDir === 'up' ? 12 : -12, opacity: 0 }}
                                                                animate={{ y: 0, opacity: 1 }}
                                                                exit={{ y: data.stepperDir === 'up' ? -12 : 12, opacity: 0 }}
                                                                transition={{ type: 'spring', bounce: 0, duration: 0.22 }}
                                                            >
                                                                {data.adultCount}
                                                            </motion.span>
                                                        </AnimatePresence>
                                                    </div>
                                                    <motion.button
                                                        type="button"
                                                        className={rs.stepperBtn}
                                                        onClick={data.incrementGuests}
                                                        aria-label="More guests"
                                                        whileTap={{ scale: 0.92 }}
                                                    >
                                                        +
                                                    </motion.button>
                                                </div>
                                            </div>

                                            <div className={rs.field}>
                                                <label htmlFor="rsvp-guest-phone" className={rs.fieldLabel}>
                                                    <span>Phone Number</span>
                                                </label>
                                                <input
                                                    id="rsvp-guest-phone"
                                                    type="tel"
                                                    autoComplete="tel"
                                                    placeholder="e.g. 9876543210"
                                                    className={rs.input}
                                                    value={data.phone}
                                                    onChange={(e) => data.setPhone(e.target.value)}
                                                />
                                            </div>
                                        </div>

                                        {data.formattedRsvpDeadline && (
                                            <p className={rs.deadlineNotice}>
                                                Kindly confirm your attendance by{' '}
                                                <strong>{data.formattedRsvpDeadline}</strong>
                                            </p>
                                        )}

                                        {data.submitError && (
                                            <div className={rs.errorMessage} role="alert">
                                                {data.submitError}
                                            </div>
                                        )}

                                        <motion.button
                                            type="submit"
                                            className={rs.submitButton}
                                            disabled={data.isSubmitting}
                                            whileTap={{ scale: 0.97 }}
                                        >
                                            {data.isSubmitting ? (
                                                <span className={rs.submittingWrap}>
                                                    <span className={rs.spinner} /> Sending Response…
                                                </span>
                                            ) : (
                                                <>
                                                    <Send size={18} /> Confirm My Presence
                                                </>
                                            )}
                                        </motion.button>
                                    </form>
                                </>
                            ) : (
                                <div className={rs.successContent} role="status">
                                    <div className={rs.successIcon}>
                                        <Check size={42} strokeWidth={3} />
                                    </div>
                                    <h2 className={rs.successTitle}>
                                        {data.step === 'ALREADY_REGISTERED'
                                            ? 'You have already responded'
                                            : `Thank You${data.guestName.trim() ? `, ${data.guestName.trim()}` : ''}!`}
                                    </h2>
                                    <p className={rs.successText}>
                                        {data.step === 'ALREADY_REGISTERED'
                                            ? 'We have your RSVP. Thank you for letting us know!'
                                            : data.status === 'declined'
                                              ? 'Thank you for your warm wishes. You will be missed, but your blessings mean the world to us.'
                                              : data.status === 'maybe'
                                                ? 'We hope you can make it — crossing our fingers to see you there!'
                                                : 'Your presence has been confirmed. We cannot wait to celebrate these joyous moments with you!'}
                                    </p>
                                    {data.status !== 'declined' && data.formattedPrimaryDate && (
                                        <div className={rs.seeYouBadge}>
                                            <span>See you on {data.formattedPrimaryDate}!</span>
                                        </div>
                                    )}
                                    {data.step === 'ALREADY_REGISTERED' && (
                                        <button
                                            type="button"
                                            className={rs.actionBtn}
                                            onClick={data.handleResetAndInvite}
                                        >
                                            Update my response
                                        </button>
                                    )}
                                    {data.step === 'SUCCESS' && rsvpIsPreview && (
                                        <p className="mr-rsvp-preview-note">
                                            (Preview — responses are recorded once the site is live.)
                                        </p>
                                    )}
                                </div>
                            )}
                        </section>

                        <div className={rs.ornamentDivider} aria-hidden="true">
                            <div className={rs.ornamentLine} />
                            <span>✦ ❦ ✦</span>
                            <div className={rs.ornamentLine} />
                        </div>

                        {/* 12. THANK YOU FOOTER — same as Royal Sanctuary */}
                        <footer className={rs.websiteFooter}>
                            <div className={rs.thankYouSection}>
                                <div className={rs.thankYouHeart}>
                                    <Heart size={22} fill="#C5A059" color="#C5A059" />
                                </div>
                                <span className={rs.thankYouEyebrow}>WITH GRATEFUL HEARTS</span>
                                <h2 className={rs.thankYouTitle}>Thank You</h2>
                                <div className={rs.thankYouDivider} aria-hidden="true">
                                    <div className={rs.thankYouDividerLine} />
                                    <span>✦</span>
                                    <div className={rs.thankYouDividerLine} />
                                </div>
                                <p className={rs.thankYouMessage}>
                                    Your presence and blessings will make our celebration complete. We would be
                                    honoured to share this beautiful beginning with you.
                                </p>
                                <p className={rs.thankYouSignoff}>
                                    With love, {heroNameFirst} &amp; {heroNameSecond}
                                </p>
                                <p className={rs.welcomingText}>Our families look forward to welcoming you</p>
                            </div>
                            <a href="/" className={rs.poweredByCard}>
                                crafted with love on
                                <img src="/logo.png" alt="Nimantran Studio" className={rs.brandLogo} />
                            </a>
                        </footer>
                    </div>
                </section>

                {/* 14. FLOATING RSVP PILL BUTTON */}
                <button
                    ref={floatBtnRef}
                    type="button"
                    className={[
                        SP_CLASSES.floatRsvp,
                        floatSticky ? SP_CLASSES.floatSticky : SP_CLASSES.floatFixed,
                        floatVisible ? SP_CLASSES.floatOpen : '',
                    ]
                        .filter(Boolean)
                        .join(' ')}
                    aria-label="Jump to RSVP"
                    onClick={() =>
                        rsvpSectionRef.current?.scrollIntoView({
                            behavior: 'smooth',
                            block: 'start',
                        })
                    }
                >
                    RSVP
                </button>
            </div>

            {/* 15. FLOATING MUSIC TOGGLE */}
            <MusicToggle src={audioSrc} />
        </main>
    );
}
