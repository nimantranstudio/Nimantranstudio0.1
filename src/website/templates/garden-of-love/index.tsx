'use client';

import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Heart, Send } from 'lucide-react';
import rs from '@/app/rsvp/[id]/rsvp.module.css';
import type { WebsiteTemplateProps } from '../types';
import { WebsiteTemplateFonts } from '../shared/fonts';
import { useWeddingTemplateData } from '../shared/useWeddingTemplateData';
import { TemplateAudioToggle, type ChromeThemeVars } from '../shared/TemplateChrome';
import { parseWeddingDate } from '@/lib/format-date';
import { readSiteOptions, sortEventsByDate } from '@/app/rsvp/[id]/components/EventCard';
import './royale.css';

const ASSET_BASE = '/website-templates/garden-of-love/royale';
/** Seal pop + cord fade, then the vertical unroll + open-out (match royale.css .gol-gate timings). */
const SEAL_BREAK_MS = 650;
const SCROLL_UNROLL_MS = 2200;

const ROYALE_CHROME_THEME: ChromeThemeVars = {
    bg: '#fde5c9',
    surface: '#fdf2e1',
    ink: '#560f31',
    muted: '#8c5a2c',
    accent: '#800033',
    border: 'rgba(254, 182, 105, 0.55)',
    fontDisplay: '"Fraunces", Georgia, serif',
    fontSans: '"Sora", system-ui, sans-serif',
};

const DAYS_LIST = Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, '0'));
const MONTHS_LIST = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const MONTHS_LONG = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
];

const CONFETTI_BEADS = [
    `${ASSET_BASE}/confetti1.svg`,
    `${ASSET_BASE}/confetti2.svg`,
    `${ASSET_BASE}/confetti3.svg`,
];

interface GalleryItemConfig {
    id: string;
    kind: 'photo' | 'story';
    orient?: 'portrait' | 'landscape';
    hang: number;
    caption?: string;
    photoUrl?: string;
    storyText?: string;
}

function getCeremonyIllustration(title: string, eventType?: string, index = 0): string {
    const t = `${title} ${eventType || ''}`.toLowerCase();
    if (t.includes('ring') || t.includes('engagement') || t.includes('roka') || t.includes('sagai')) {
        return `${ASSET_BASE}/ring_ceremony.webp`;
    }
    if (t.includes('mehendi') || t.includes('mehndi') || t.includes('henna')) {
        return `${ASSET_BASE}/mehendi.webp`;
    }
    if (t.includes('haldi') || t.includes('turmeric') || t.includes('pithi') || t.includes('tel')) {
        return `${ASSET_BASE}/haldi.webp`;
    }
    if (t.includes('sangeet') || t.includes('music') || t.includes('cocktail') || t.includes('garba') || t.includes('dandiya')) {
        return `${ASSET_BASE}/sangeet.webp`;
    }
    if (t.includes('reception') || t.includes('dinner') || t.includes('party') || t.includes('banquet')) {
        return `${ASSET_BASE}/reception.webp`;
    }
    if (t.includes('vivaah') || t.includes('vivah') || t.includes('wedding') || t.includes('shaadi') || t.includes('phera') || t.includes('muhurtham') || t.includes('lagna')) {
        return `${ASSET_BASE}/vivaah.webp`;
    }
    const fallbacks = [
        `${ASSET_BASE}/ring_ceremony.webp`,
        `${ASSET_BASE}/mehendi.webp`,
        `${ASSET_BASE}/haldi.webp`,
        `${ASSET_BASE}/sangeet.webp`,
        `${ASSET_BASE}/vivaah.webp`,
        `${ASSET_BASE}/reception.webp`,
    ];
    return fallbacks[index % fallbacks.length];
}

/** Ceremony card title: just the event's own name ("Haldi Ceremony" -> "Haldi",
 *  "Grand Reception" -> "Reception"); the section heading already says "Ceremonies". */
function shortEventName(title: string, eventType?: string): string {
    const filler = /\b(ceremony|ceremonies|night|function|celebrations?|party|grand|the)\b/gi;
    const cleaned = (title || '').replace(filler, ' ').replace(/\s+/g, ' ').trim();
    const name = cleaned || (eventType || '').replace(filler, ' ').trim() || 'Wedding';
    return name.charAt(0).toUpperCase() + name.slice(1);
}

function splitParentsPair(raw?: string | null, fallbackA?: string, fallbackB?: string): { a: string; b?: string } {
    const cleaned = cleanTextLocal(raw);
    if (!cleaned) {
        return { a: fallbackA || '', b: fallbackB };
    }
    const parts = cleaned
        .split(/\s+(?:&|and)\s+/i)
        .map((p) => p.trim())
        .filter(Boolean);
    if (parts.length >= 2) {
        const firstHasHonorific = /\b(mr|mrs|smt|shri|sri|dr|late)\b/i.test(parts[0]);
        const secondHasHonorific = /\b(mr|mrs|smt|shri|sri|dr|late)\b/i.test(parts[1]);
        if (!firstHasHonorific && !secondHasHonorific) {
            return { a: `Shri ${parts[0]}`, b: `Smt. ${parts[1]}` };
        }
        return { a: parts[0], b: parts.slice(1).join(' & ') };
    }
    return { a: cleaned };
}

export default function GardenOfLoveTemplate({ wedding, isPreview = false }: WebsiteTemplateProps) {
    const data = useWeddingTemplateData(wedding, isPreview);
    const rawWedding = wedding as any;

    const rootRef = useRef<HTMLDivElement | null>(null);
    const gateRef = useRef<HTMLDivElement | null>(null);

    const dateSectionRef = useRef<HTMLElement | null>(null);
    const dateStageRef = useRef<HTMLDivElement | null>(null);
    const dayStripRef = useRef<HTMLDivElement | null>(null);
    const monthStripRef = useRef<HTMLDivElement | null>(null);
    const yearStripRef = useRef<HTMLDivElement | null>(null);
    const dayPlaqueRef = useRef<HTMLDivElement | null>(null);
    const monthPlaqueRef = useRef<HTMLDivElement | null>(null);
    const yearPlaqueRef = useRef<HTMLDivElement | null>(null);
    const lotusCrownRef = useRef<HTMLImageElement | null>(null);

    const galleryScrollRef = useRef<HTMLDivElement | null>(null);
    const galleryHintRef = useRef<HTMLDivElement | null>(null);


    // 1. Gate Opening State (Exact royale-app.js choreography)
    const [isGateOpen, setIsGateOpen] = useState(false);
    const [isGateHidden, setIsGateHidden] = useState(false);
    const [scrollPhase, setScrollPhase] = useState<'sealed' | 'breaking' | 'unrolling' | 'open'>(
        'sealed'
    );
    const scrollTimersRef = useRef<number[]>([]);
    const [guestGreeting, setGuestGreeting] = useState('Dear Guest');

    useEffect(() => {
        if (typeof window === 'undefined') return;
        const params = new URLSearchParams(window.location.search);
        const toParam = (params.get('to') || params.get('guest') || '').trim();
        if (toParam) {
            setGuestGreeting(toParam);
        }
        if (params.get('opened') === 'true') {
            setIsGateOpen(true);
            setIsGateHidden(true);
        }

        // Preload confetti SVGs so first burst is never blank
        CONFETTI_BEADS.forEach((src) => {
            const img = new Image();
            img.src = src;
        });
    }, []);

    // Lock document scroll while the gate cover is closed
    useEffect(() => {
        if (typeof document === 'undefined') return;
        if (!isGateOpen && !isGateHidden) {
            const prevOverflow = document.body.style.overflow;
            document.body.style.overflow = 'hidden';
            return () => {
                document.body.style.overflow = prevOverflow;
            };
        } else {
            document.body.style.overflow = '';
        }
    }, [isGateOpen, isGateHidden]);

    const handleOpenGate = useCallback(() => {
        if (isGateOpen) return;
        setIsGateOpen(true);
        data.setIsCoverOpen(true);
    }, [isGateOpen, data]);

    // The scroll opening: sealed -> breaking (seal pops) -> unrolling -> open
    const handleBreakSeal = useCallback(() => {
        if (scrollPhase !== 'sealed') return;
        const reduced =
            typeof window !== 'undefined' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reduced) {
            setScrollPhase('open');
            return;
        }
        setScrollPhase('breaking');
        scrollTimersRef.current.push(
            window.setTimeout(() => setScrollPhase('unrolling'), SEAL_BREAK_MS),
            window.setTimeout(() => setScrollPhase('open'), SEAL_BREAK_MS + SCROLL_UNROLL_MS)
        );
    }, [scrollPhase]);

    useEffect(() => {
        const timers = scrollTimersRef.current;
        return () => timers.forEach((t) => window.clearTimeout(t));
    }, []);

    // Once the scroll has unrolled, the opening stays on as the first section
    // of the page and the rest of the site continues below it.
    useEffect(() => {
        if (scrollPhase === 'open') handleOpenGate();
    }, [scrollPhase, handleOpenGate]);

    const handleScrollCue = useCallback(() => {
        const next = gateRef.current?.nextElementSibling as HTMLElement | null;
        if (next) next.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, []);


    // 2. Dynamic Couple & Lineage Values
    const brideDisplay = data.brideName || 'Anjali';
    const groomDisplay = data.groomName || 'Rahul';

    // RSVP + thank-you (same as Royal Sanctuary). Names follow "Creating Invite For".
    const coupleFirst = data.primaryName || brideDisplay;
    const coupleSecond = data.secondaryName || groomDisplay;
    // Preview / sample sites show the thank-you without saving anything.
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

    // ─── Field mapping: same sources as Royal Sanctuary (RSVPForm) ───
    // Display options (sort order, calendar button) from Wedding.siteOptions.
    const siteOptions = readSiteOptions(rawWedding?.siteOptions);
    const eventsList = useMemo(
        () => (siteOptions.sortEventsByDate ? sortEventsByDate(data.events) : data.events),
        [data.events, siteOptions.sortEventsByDate]
    );
    // The wedding's own invitation message, if the couple wrote one.
    const inviteMessage = cleanTextLocal(rawWedding?.invitationMessage);
    // Only a real wedding date drives the date reveal: no made-up date.
    const hasWeddingDate = Boolean(parseWeddingDate(data.primaryDateStr));

    const groomParentsSplit = useMemo(
        () =>
            splitParentsPair(
                data.rawGroomParents || data.groomParentsFormatted
            ),
        [data.rawGroomParents, data.groomParentsFormatted]
    );

    const brideParentsSplit = useMemo(
        () =>
            splitParentsPair(
                data.rawBrideParents || data.brideParentsFormatted
            ),
        [data.rawBrideParents, data.brideParentsFormatted]
    );

    // 3. Unrolling Scrolls (Exact royale-app.js IntersectionObserver threshold: 0.35)
    const scrollRefs = useRef<Record<string, HTMLElement | null>>({});
    const [armedScrolls, setArmedScrolls] = useState(false);
    const [unrolledScrolls, setUnrolledScrolls] = useState<Record<string, boolean>>({});

    useEffect(() => {
        if (typeof window === 'undefined') return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        setArmedScrolls(true);
        const io = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    const key = (entry.target as HTMLElement).dataset.scrollKey;
                    if (key) {
                        setUnrolledScrolls((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
                        io.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.35 }
        );

        Object.values(scrollRefs.current).forEach((el) => {
            if (el) io.observe(el);
        });

        return () => io.disconnect();
    }, []);

    // 4. Date Reveal (Exact royale-date-reveal.js slot dials + knock + 52 howdah confetti beads)
    const targetWeddingDate = useMemo(() => {
        const parsed = parseWeddingDate(data.primaryDateStr);
        if (parsed) {
            return {
                year: parsed.getFullYear(),
                month: parsed.getMonth() + 1,
                day: parsed.getDate(),
            };
        }
        const fallback = new Date();
        fallback.setDate(fallback.getDate() + 15);
        return {
            year: fallback.getFullYear(),
            month: fallback.getMonth() + 1,
            day: fallback.getDate(),
        };
    }, [data.primaryDateStr]);

    const [datePhase, setDatePhase] = useState<'idle' | 'revealing' | 'revealed'>('idle');
    const [btnPressed, setBtnPressed] = useState(false);
    const [saidDateText, setSaidDateText] = useState('');
    const dateSpentRef = useRef(false);

    const spawnHowdahConfetti = useCallback(() => {
        const stage = dateStageRef.current;
        if (!stage || typeof window === 'undefined') return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        const elephants = stage.querySelectorAll<HTMLElement>('.royale-date__elephant');
        if (!elephants.length) return;

        const layer = document.createElement('div');
        layer.className = 'royale-date__confetti';
        layer.setAttribute('aria-hidden', 'true');
        stage.appendChild(layer);

        const box = stage.getBoundingClientRect();
        const unit = box.width / 100;
        const rand = (lo: number, hi: number) => lo + Math.random() * (hi - lo);

        elephants.forEach((el) => {
            const r = el.getBoundingClientRect();
            const isLeft = el.classList.contains('royale-date__elephant--left');
            const x = r.left - box.left + r.width * (isLeft ? 0.42 : 0.58);
            const y = r.top - box.top + r.height * 0.08;
            const dir = isLeft ? 1 : -1;

            for (let i = 0; i < 26; i++) {
                const flakeEl = document.createElement('i');
                const arcEl = document.createElement('i');
                const beadEl = document.createElement('img');
                const w = rand(1.6, 3.1) * unit;

                flakeEl.className = 'ryd-flake';
                arcEl.className = 'ryd-flake__arc';
                beadEl.className = 'ryd-flake__bead';
                beadEl.src = CONFETTI_BEADS[(Math.random() * CONFETTI_BEADS.length) | 0];
                beadEl.alt = '';

                flakeEl.style.left = `${x.toFixed(1)}px`;
                flakeEl.style.top = `${y.toFixed(1)}px`;
                flakeEl.style.setProperty('--w', `${w.toFixed(1)}px`);
                flakeEl.style.setProperty(
                    '--dx',
                    `${((rand(6, 30) * dir + rand(-6, 6)) * unit).toFixed(1)}px`
                );
                flakeEl.style.setProperty('--rise', `${(-rand(12, 30) * unit).toFixed(1)}px`);
                flakeEl.style.setProperty('--fall', `${(rand(10, 30) * unit).toFixed(1)}px`);
                flakeEl.style.setProperty('--rot', `${(rand(-540, 540) | 0)}deg`);
                flakeEl.style.setProperty('--dur', `${rand(2200, 3400).toFixed(0)}ms`);
                flakeEl.style.setProperty('--delay', `${rand(0, 420).toFixed(0)}ms`);

                arcEl.appendChild(beadEl);
                flakeEl.appendChild(arcEl);
                layer.appendChild(flakeEl);
            }
        });

        window.setTimeout(() => {
            if (layer.parentNode) layer.parentNode.removeChild(layer);
        }, 4200);
    }, []);

    const handleRevealDate = useCallback(() => {
        if (dateSpentRef.current) return;
        dateSpentRef.current = true;

        setDatePhase('revealing');
        setBtnPressed(true);
        window.setTimeout(() => setBtnPressed(false), 180);

        const dayCells = { all: DAYS_LIST, index: Math.max(0, targetWeddingDate.day - 1) };
        const monthCells = { all: MONTHS_LIST, index: Math.max(0, targetWeddingDate.month - 1) };
        const yearsAll: string[] = [];
        for (let y = targetWeddingDate.year - 4; y <= targetWeddingDate.year + 3; y++) {
            yearsAll.push(String(y));
        }
        const yearCells = {
            all: yearsAll,
            index: Math.max(0, yearsAll.indexOf(String(targetWeddingDate.year))),
        };

        const reduced =
            typeof window !== 'undefined' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        const announceText = `${targetWeddingDate.day} ${
            MONTHS_LONG[targetWeddingDate.month - 1] || ''
        } ${targetWeddingDate.year}`;

        if (reduced) {
            const pairs: Array<[HTMLDivElement | null, HTMLDivElement | null, { all: string[]; index: number }]> = [
                [dayPlaqueRef.current, dayStripRef.current, dayCells],
                [monthPlaqueRef.current, monthStripRef.current, monthCells],
                [yearPlaqueRef.current, yearStripRef.current, yearCells],
            ];
            pairs.forEach(([plaque, strip, cells], i) => {
                if (!plaque || !strip) return;
                strip.innerHTML = `<span class="royale-date__cell">${cells.all[cells.index]}</span>`;
                plaque.classList.add('is-fading');
                window.setTimeout(() => plaque.classList.add('is-shown'), 90 + i * 260);
            });
            setSaidDateText(announceText);
            window.setTimeout(() => {
                setDatePhase('revealed');
            }, 90 + 2 * 260 + 420);
            return;
        }

        const rollStrip = (
            strip: HTMLDivElement | null,
            cells: { all: string[]; index: number },
            loops: number,
            duration: number
        ) => {
            if (!strip) return;
            let seq: string[] = [''];
            for (let l = 0; l < loops; l++) seq = seq.concat(cells.all);
            seq = seq.concat(cells.all.slice(0, cells.index + 1));

            strip.innerHTML = seq
                .map((v) => `<span class="royale-date__cell">${v}</span>`)
                .join('');
            strip.style.transition = 'none';
            strip.style.transform = 'translateY(0)';
            void strip.offsetHeight;
            strip.style.transition = `transform ${duration}ms cubic-bezier(0.16, 1, 0.3, 1)`;
            strip.style.transform = `translateY(calc(${-(seq.length - 1)} * var(--cell-h)))`;
        };

        rollStrip(dayStripRef.current, dayCells, 2, 1750);
        rollStrip(monthStripRef.current, monthCells, 2, 2250);
        rollStrip(yearStripRef.current, yearCells, 2, 2750);

        window.setTimeout(() => {
            spawnHowdahConfetti();
            [dayPlaqueRef.current, monthPlaqueRef.current, yearPlaqueRef.current].forEach(
                (plaque, i) => {
                    if (!plaque) return;
                    window.setTimeout(() => {
                        plaque.classList.add('is-set');
                        window.setTimeout(() => plaque.classList.remove('is-set'), 420);
                    }, 90 + i * 90);
                }
            );
        }, 2750);

        window.setTimeout(() => {
            setDatePhase('revealed');
            setSaidDateText(announceText);
        }, 2750 + 420);
    }, [targetWeddingDate, spawnHowdahConfetti]);

    // 5. Parallax Drifts for Lotus Crown & Pavilion (royale-scroll.js)
    useEffect(() => {
        if (typeof window === 'undefined') return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        let rafId = 0;
        const updateDrifts = () => {
            rafId = 0;
            const vh = window.innerHeight || 1;
            if (lotusCrownRef.current) {
                const r = lotusCrownRef.current.getBoundingClientRect();
                const p = Math.min(1, Math.max(0, 1 - (r.top + r.height * 0.5) / (vh + r.height)));
                const yPct = 6 - p * 12;
                lotusCrownRef.current.style.transform = `translate3d(0, ${yPct.toFixed(2)}%, 0)`;
            }
        };

        const onScroll = () => {
            if (!rafId) rafId = window.requestAnimationFrame(updateDrifts);
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        updateDrifts();
        return () => {
            window.removeEventListener('scroll', onScroll);
            if (rafId) window.cancelAnimationFrame(rafId);
        };
    }, []);

    // 6. Hanging 3D Picture Frame Gallery Items & Physics (Exact royale-gallery.js)
    const galleryFrames: GalleryItemConfig[] = useMemo(() => {
        const imgs = data.customGalleryImages || [];
        const rawStory = cleanTextLocal(rawWedding?.story) || '';
        const storyChunks = rawStory
            ? rawStory.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean)
            : [];

        const frames: GalleryItemConfig[] = [
            {
                id: 'gf-1',
                kind: 'photo',
                orient: 'portrait',
                hang: 118,
                caption: '#howitstarted',
                photoUrl: imgs[0],
            },
            {
                id: 'gf-2',
                kind: 'photo',
                orient: 'landscape',
                hang: 150,
                caption: '#adventures',
                photoUrl: imgs[1],
            },
            {
                id: 'gf-3',
                kind: 'story',
                hang: 86,
                storyText:
                    storyChunks[0] ||
                    'Some stories begin with grand gestures. Ours started with a simple conversation.',
            },
            {
                id: 'gf-4',
                kind: 'photo',
                orient: 'portrait',
                hang: 132,
                caption: '#thelittlethings',
                photoUrl: imgs[2],
            },
            {
                id: 'gf-5',
                kind: 'photo',
                orient: 'landscape',
                hang: 100,
                caption: '#everyday',
                photoUrl: imgs[3],
            },
            {
                id: 'gf-6',
                kind: 'story',
                hang: 120,
                storyText:
                    storyChunks[1] ||
                    "Friendship grew into something more, and we realized life's best moments were the ones we shared together.",
            },
            {
                id: 'gf-7',
                kind: 'photo',
                orient: 'portrait',
                hang: 150,
                caption: '#foreverbegins',
                photoUrl: imgs[4],
            },
            {
                id: 'gf-8',
                kind: 'photo',
                orient: 'landscape',
                hang: 92,
                caption: '#usforever',
                photoUrl: imgs[5],
            },
        ];
        // Only frames that have a photo, and a story card only between photos.
        const withPhotos = frames.filter((f) => f.kind !== 'photo' || !!f.photoUrl);
        return withPhotos.filter(
            (f, i) => f.kind !== 'story' || withPhotos.slice(i + 1).some((n) => n.kind === 'photo')
        );
    }, [data.customGalleryImages, rawWedding?.story]);

    useEffect(() => {
        const viewport = galleryScrollRef.current;
        const hint = galleryHintRef.current;
        if (!viewport || typeof window === 'undefined') return;

        const frames = Array.from(viewport.querySelectorAll<HTMLElement>('.gframe'));
        if (!frames.length) return;

        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const items = frames.map((el, i) => {
            const hang = parseFloat(el.style.getPropertyValue('--hang')) || 110;
            const scale = Math.sqrt(110 / hang);
            return {
                el,
                body: el.querySelector<HTMLElement>('.gframe__body'),
                angle: 0,
                vel: 0,
                yaw: 0,
                yawVel: 0,
                stiffness: 0.055 * scale * (0.92 + ((i * 7) % 5) * 0.04),
                damping: 0.885,
                phase: i * 1.3,
                freq: 0.0014 * scale,
            };
        });

        let lastScroll = viewport.scrollLeft;
        let lastT = performance.now();
        let vSmooth = 0;
        let rafId = 0;
        let inView = false;

        const MAX_ANGLE = 20;
        const MAX_YAW = 26;
        const IMPULSE = 0.22;
        const YAW_IMPULSE = 0.28;
        const IDLE_AMP = 0.9;
        const IDLE_YAW = 2.2;

        const tick = (now: number) => {
            const dt = Math.min(40, Math.max(4, now - lastT));
            lastT = now;

            const s = viewport.scrollLeft;
            const vInstant = ((s - lastScroll) / dt) * 16.67;
            lastScroll = s;
            vSmooth += (vInstant - vSmooth) * 0.35;

            for (const it of items) {
                it.vel += -vSmooth * IMPULSE * it.stiffness;
                it.vel += -it.stiffness * it.angle;
                it.vel *= it.damping;
                it.angle += it.vel;
                if (it.angle > MAX_ANGLE) {
                    it.angle = MAX_ANGLE;
                    it.vel *= 0.4;
                }
                if (it.angle < -MAX_ANGLE) {
                    it.angle = -MAX_ANGLE;
                    it.vel *= 0.4;
                }

                it.yawVel += -vSmooth * YAW_IMPULSE * it.stiffness;
                it.yawVel += -it.stiffness * 0.85 * it.yaw;
                it.yawVel *= it.damping;
                it.yaw += it.yawVel;
                if (it.yaw > MAX_YAW) {
                    it.yaw = MAX_YAW;
                    it.yawVel *= 0.4;
                }
                if (it.yaw < -MAX_YAW) {
                    it.yaw = -MAX_YAW;
                    it.yawVel *= 0.4;
                }

                const idle = Math.sin(now * it.freq + it.phase) * IDLE_AMP;
                const idleYaw = Math.cos(now * it.freq * 0.85 + it.phase) * IDLE_YAW;

                it.el.style.transform = `rotate(${(it.angle + idle).toFixed(2)}deg)`;
                if (it.body) {
                    it.body.style.transform = `rotateY(${(it.yaw + idleYaw).toFixed(2)}deg)`;
                }
            }

            if (inView) {
                rafId = window.requestAnimationFrame(tick);
            } else {
                rafId = 0;
            }
        };

        const start = () => {
            if (!reduced && !rafId) {
                lastT = performance.now();
                lastScroll = viewport.scrollLeft;
                rafId = window.requestAnimationFrame(tick);
            }
        };

        const io = new IntersectionObserver(
            (entries) => {
                inView = entries[0]?.isIntersecting ?? false;
                if (inView) start();
            },
            { threshold: 0.05 }
        );
        io.observe(viewport);

        let hintHidden = false;
        const onScroll = () => {
            if (!hintHidden && hint && viewport.scrollLeft > 8) {
                hintHidden = true;
                hint.classList.add('is-hidden');
            }
            if (inView) start();
        };
        viewport.addEventListener('scroll', onScroll, { passive: true });

        // Drag-to-scroll on desktop
        let dragging = false;
        let startX = 0;
        let scrollStart = 0;

        const onMouseDown = (e: MouseEvent) => {
            if (e.button !== 0) return;
            dragging = true;
            startX = e.pageX;
            scrollStart = viewport.scrollLeft;
            viewport.classList.add('is-dragging');
            e.preventDefault();
        };
        const onMouseMove = (e: MouseEvent) => {
            if (!dragging) return;
            viewport.scrollLeft = scrollStart - (e.pageX - startX);
        };
        const onMouseUp = () => {
            if (!dragging) return;
            dragging = false;
            viewport.classList.remove('is-dragging');
        };

        viewport.addEventListener('mousedown', onMouseDown);
        window.addEventListener('mousemove', onMouseMove);
        window.addEventListener('mouseup', onMouseUp);

        return () => {
            io.disconnect();
            viewport.removeEventListener('scroll', onScroll);
            viewport.removeEventListener('mousedown', onMouseDown);
            window.removeEventListener('mousemove', onMouseMove);
            window.removeEventListener('mouseup', onMouseUp);
            if (rafId) window.cancelAnimationFrame(rafId);
        };
    }, [galleryFrames.length]);

    // 7. Ceremonies Cards IntersectionObserver Rise (royale-app.js threshold: 0.25)
    const ceremonyCardRefs = useRef<Record<string, HTMLElement | null>>({});
    const [armedCeremonies, setArmedCeremonies] = useState(false);
    const [visibleCeremonies, setVisibleCeremonies] = useState<Record<string, boolean>>({});

    useEffect(() => {
        if (typeof window === 'undefined') return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        setArmedCeremonies(true);
        const io = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    const id = (entry.target as HTMLElement).dataset.ceremonyId;
                    if (id) {
                        setVisibleCeremonies((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
                        io.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.25 }
        );

        Object.values(ceremonyCardRefs.current).forEach((el) => {
            if (el) io.observe(el);
        });

        return () => io.disconnect();
    }, [eventsList.length]);

    return (
        <div ref={rootRef} className={`royale-root${isGateOpen ? ' is-open' : ''}`}>
            <WebsiteTemplateFonts />

            {/* Page background: a blurred wash of the opening's temple stage, fixed behind the whole site */}
            <div className="royale-pagebg" aria-hidden="true">
                <div className="royale-pagebg__fill" />
                <PageParticles />
            </div>

            {/* Floating background music controller */}
            <TemplateAudioToggle
                audioUrl={data.audioUrl}
                autoPlayTrigger={isGateOpen || scrollPhase !== 'sealed'}
                disabled={isPreview}
                theme={ROYALE_CHROME_THEME}
            />

            {/* ===================================================================
                1. THE OPENING: sealed scroll. Tap the wax seal, the scroll
                   unrolls vertically, then opens out to fill the screen.
               =================================================================== */}
            {!isGateHidden && (
                <div
                    ref={gateRef}
                    className="gol-gate"
                    data-phase={scrollPhase}
                    id="ryGate"
                    role={scrollPhase === 'open' ? 'region' : 'dialog'}
                    aria-modal={scrollPhase === 'open' ? undefined : true}
                    aria-label="Wedding invitation"
                >
                    <GateBackdrop />

                    <div className="gol-gate__closed">
                        <img
                            className="gol-gate__sprite"
                            src={`${ASSET_BASE}/scroll-closed.webp`}
                            alt=""
                            draggable={false}
                        />
                        <img
                            className="gol-gate__seal"
                            src={`${ASSET_BASE}/seal.webp`}
                            alt=""
                            draggable={false}
                        />
                        <button
                            type="button"
                            className="gol-gate__seal-btn"
                            onClick={handleBreakSeal}
                            disabled={scrollPhase !== 'sealed'}
                            aria-label="Tap the seal to open the invitation"
                        />
                    </div>

                    <p className="gol-gate__hint" aria-hidden="true">
                        Tap the seal to open
                    </p>

                    <div className="gol-scroll" aria-hidden={scrollPhase !== 'open'}>
                        <div className="gol-scroll__paper">
                            <div className="gol-scroll__border">
                                {(['tl', 'tr', 'bl', 'br'] as const).map((corner) => (
                                    <img
                                        key={corner}
                                        className={`gol-scroll__sprig gol-scroll__sprig--${corner}`}
                                        src={`${ASSET_BASE}/scroll-sprig.webp`}
                                        alt=""
                                        draggable={false}
                                    />
                                ))}
                                <div className="gol-scroll__content">
                                    <p className="gol-scroll__mantra" lang="sa">
                                        श्री गणेशाय नमः
                                    </p>
                                    <p className="gol-scroll__guest">{guestGreeting}</p>
                                    <p className="gol-scroll__note">
                                        we cordially invite you to grace the auspicious
                                        occasion of the marriage of
                                    </p>
                                    <p className="gol-scroll__names">
                                        <span>{coupleFirst}</span>
                                        <span className="gol-scroll__amp">&amp;</span>
                                        <span>{coupleSecond}</span>
                                    </p>
                                    {data.formattedPrimaryDate ? (
                                        <p className="gol-scroll__date">
                                            {data.formattedPrimaryDate}
                                        </p>
                                    ) : null}
                                    {inviteMessage ? (
                                        <p className="gol-scroll__message">&ldquo;{inviteMessage}&rdquo;</p>
                                    ) : null}
                                </div>
                            </div>
                        </div>
                        <span className="gol-scroll__roller gol-scroll__roller--top" aria-hidden="true" />
                        <span
                            className="gol-scroll__roller gol-scroll__roller--bottom"
                            aria-hidden="true"
                        />
                    </div>

                    <button
                        type="button"
                        className="gol-gate__cue"
                        onClick={handleScrollCue}
                        tabIndex={scrollPhase === 'open' ? 0 : -1}
                        aria-hidden={scrollPhase !== 'open'}
                    >
                        <span>Scroll to explore</span>
                        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                            <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    </button>
                </div>
            )}

            {/* ===================================================================
                3. THE FAMILIES: Unrolling Maroon & Gold Scrolls
               =================================================================== */}
            <section className="royale-scrolls royale-families" aria-label="The families">
                {/* Groom Family Scroll */}
                <article
                    ref={(el) => {
                        scrollRefs.current['groom'] = el;
                    }}
                    data-scroll-key="groom"
                    className={`royale-scroll${armedScrolls ? ' is-armed' : ''}${
                        unrolledScrolls['groom'] ? ' is-unrolled' : ''
                    }`}
                    id="ryGroomCard"
                    data-card="groomFamily"
                >
                    <img
                        className="royale-scroll__bloom"
                        src={`${ASSET_BASE}/floral2.webp`}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        decoding="async"
                    />
                    <div className="royale-scroll__window">
                        <div className="royale-scroll__sheet">
                            <h2 className="royale-scroll__name" id="ryGroomCardName">
                                {groomDisplay}
                            </h2>

                            {groomParentsSplit.a && (
                            <p className="royale-scroll__block">
                                <span className="royale-scroll__rel" id="ryGroomRelLabel">
                                    Son of
                                </span>
                                <span className="royale-scroll__elder" id="ryGroomParentA">
                                    {groomParentsSplit.a}
                                </span>
                                {groomParentsSplit.b && (
                                    <>
                                        <span className="royale-scroll__amp">&amp;</span>
                                        <span className="royale-scroll__elder" id="ryGroomParentB">
                                            {groomParentsSplit.b}
                                        </span>
                                    </>
                                )}
                            </p>
                            )}

                            <p className="royale-scroll__block">
                                <span className="royale-scroll__rel" id="ryGroomGrandLabel">
                                    With the blessings of
                                </span>
                                <span className="royale-scroll__elder" id="ryGroomGrandA">
                                    All Elders &amp; Loved Ones
                                </span>
                            </p>

                            <img
                                className="royale-scroll__divider"
                                src={`${ASSET_BASE}/divider.webp`}
                                alt=""
                                aria-hidden="true"
                                loading="lazy"
                                decoding="async"
                            />
                        </div>
                    </div>

                    <div className="royale-scroll__rod royale-scroll__rod--top" aria-hidden="true">
                        <img
                            className="royale-scroll__knob royale-scroll__knob--left"
                            src={`${ASSET_BASE}/knob-left.svg`}
                            alt=""
                            draggable={false}
                        />
                        <img
                            className="royale-scroll__roll"
                            src={`${ASSET_BASE}/roll-top1.svg`}
                            alt=""
                            draggable={false}
                        />
                        <img
                            className="royale-scroll__knob royale-scroll__knob--right"
                            src={`${ASSET_BASE}/knob-right.svg`}
                            alt=""
                            draggable={false}
                        />
                    </div>
                    <div className="royale-scroll__roller" aria-hidden="true">
                        <div className="royale-scroll__rod royale-scroll__rod--bottom">
                            <img
                                className="royale-scroll__knob royale-scroll__knob--left"
                                src={`${ASSET_BASE}/knob-left.svg`}
                                alt=""
                                draggable={false}
                            />
                            <img
                                className="royale-scroll__roll"
                                src={`${ASSET_BASE}/roll-top1.svg`}
                                alt=""
                                draggable={false}
                            />
                            <img
                                className="royale-scroll__knob royale-scroll__knob--right"
                                src={`${ASSET_BASE}/knob-right.svg`}
                                alt=""
                                draggable={false}
                            />
                        </div>
                    </div>
                </article>

                {/* Bride Family Scroll */}
                <article
                    ref={(el) => {
                        scrollRefs.current['bride'] = el;
                    }}
                    data-scroll-key="bride"
                    className={`royale-scroll${armedScrolls ? ' is-armed' : ''}${
                        unrolledScrolls['bride'] ? ' is-unrolled' : ''
                    }`}
                    id="ryBrideCard"
                    data-card="brideFamily"
                    style={data.brideFirst ? { order: -1 } : undefined}
                >
                    <img
                        className="royale-scroll__bloom"
                        src={`${ASSET_BASE}/floral2.webp`}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        decoding="async"
                    />
                    <div className="royale-scroll__window">
                        <div className="royale-scroll__sheet">
                            <h2 className="royale-scroll__name" id="ryBrideCardName">
                                {brideDisplay}
                            </h2>

                            {brideParentsSplit.a && (
                            <p className="royale-scroll__block">
                                <span className="royale-scroll__rel" id="ryBrideRelLabel">
                                    Daughter of
                                </span>
                                <span className="royale-scroll__elder" id="ryBrideParentA">
                                    {brideParentsSplit.a}
                                </span>
                                {brideParentsSplit.b && (
                                    <>
                                        <span className="royale-scroll__amp">&amp;</span>
                                        <span className="royale-scroll__elder" id="ryBrideParentB">
                                            {brideParentsSplit.b}
                                        </span>
                                    </>
                                )}
                            </p>
                            )}

                            <p className="royale-scroll__block">
                                <span className="royale-scroll__rel" id="ryBrideGrandLabel">
                                    With the blessings of
                                </span>
                                <span className="royale-scroll__elder" id="ryBrideGrandA">
                                    All Elders &amp; Loved Ones
                                </span>
                            </p>

                            <img
                                className="royale-scroll__divider"
                                src={`${ASSET_BASE}/divider.webp`}
                                alt=""
                                aria-hidden="true"
                                loading="lazy"
                                decoding="async"
                            />
                        </div>
                    </div>

                    <div className="royale-scroll__rod royale-scroll__rod--top" aria-hidden="true">
                        <img
                            className="royale-scroll__knob royale-scroll__knob--left"
                            src={`${ASSET_BASE}/knob-left.svg`}
                            alt=""
                            draggable={false}
                        />
                        <img
                            className="royale-scroll__roll"
                            src={`${ASSET_BASE}/roll-top1.svg`}
                            alt=""
                            draggable={false}
                        />
                        <img
                            className="royale-scroll__knob royale-scroll__knob--right"
                            src={`${ASSET_BASE}/knob-right.svg`}
                            alt=""
                            draggable={false}
                        />
                    </div>
                    <div className="royale-scroll__roller" aria-hidden="true">
                        <div className="royale-scroll__rod royale-scroll__rod--bottom">
                            <img
                                className="royale-scroll__knob royale-scroll__knob--left"
                                src={`${ASSET_BASE}/knob-left.svg`}
                                alt=""
                                draggable={false}
                            />
                            <img
                                className="royale-scroll__roll"
                                src={`${ASSET_BASE}/roll-top1.svg`}
                                alt=""
                                draggable={false}
                            />
                            <img
                                className="royale-scroll__knob royale-scroll__knob--right"
                                src={`${ASSET_BASE}/knob-right.svg`}
                                alt=""
                                draggable={false}
                            />
                        </div>
                    </div>
                </article>
            </section>

            {/* ===================================================================
                4. THE DATE REVEAL: Rolling Dials & Elephant Howdah Confetti
               =================================================================== */}
            {hasWeddingDate && (
            <section
                ref={dateSectionRef}
                className={`royale-date${datePhase === 'revealing' ? ' is-revealing' : ''}${
                    datePhase === 'revealed' ? ' is-revealed' : ''
                }`}
                id="ryDateReveal"
                aria-label="The date"
            >
                <div ref={dateStageRef} className="royale-date__stage">
                    <img
                        ref={lotusCrownRef}
                        className="royale-date__crown"
                        src={`${ASSET_BASE}/lotus_bunch.png`}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        decoding="async"
                    />

                    <div className="royale-date__plaques" role="group" aria-label="Wedding date">
                        <div
                            ref={dayPlaqueRef}
                            className="royale-date__plaque"
                            data-dial="day"
                        >
                            <span className="royale-date__cap">Date</span>
                            <div className="royale-date__window">
                                <div
                                    ref={dayStripRef}
                                    className="royale-date__strip"
                                    data-strip
                                />
                            </div>
                        </div>
                        <div
                            ref={monthPlaqueRef}
                            className="royale-date__plaque"
                            data-dial="month"
                        >
                            <span className="royale-date__cap">Month</span>
                            <div className="royale-date__window">
                                <div
                                    ref={monthStripRef}
                                    className="royale-date__strip"
                                    data-strip
                                />
                            </div>
                        </div>
                        <div
                            ref={yearPlaqueRef}
                            className="royale-date__plaque"
                            data-dial="year"
                        >
                            <span className="royale-date__cap">Year</span>
                            <div className="royale-date__window">
                                <div
                                    ref={yearStripRef}
                                    className="royale-date__strip"
                                    data-strip
                                />
                            </div>
                        </div>
                    </div>

                    <img
                        className="royale-date__elephant royale-date__elephant--left"
                        src={`${ASSET_BASE}/elephant.png`}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        decoding="async"
                    />
                    <img
                        className="royale-date__elephant royale-date__elephant--right"
                        src={`${ASSET_BASE}/elephant.png`}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        decoding="async"
                    />

                    <div className="royale-date__action">
                        <button
                            className={`royale-date__btn ry-plaque${
                                btnPressed ? ' is-pressed' : ''
                            }`}
                            id="ryRevealBtn"
                            type="button"
                            disabled={datePhase !== 'idle'}
                            onClick={handleRevealDate}
                        >
                            <svg
                                className="ry-plaque__frame"
                                viewBox="0 0 300 78"
                                fill="none"
                                focusable="false"
                            >
                                <g filter="url(#ryRevealInset)">
                                    <path
                                        className="ry-plaque__fill"
                                        d="M8 34C6.5 36.5 6 38.5 4 39C6 39.5 6.5 41.5 8 44C9.5 46.5 10 49 12.5 49C12.6667 53.3333 15.8 62 27 62C26.8333 66 28.6 74 37 74H263C271.4 74 273.167 66 273 62C284.2 62 287.333 53.3333 287.5 49C290 49 290.5 46.5 292 44C293.5 41.5 294 39.5 296 39C294 38.5 293.5 36.5 292 34C290.5 31.5 290 29 287.5 29C287.333 24.6667 284.2 16 273 16C273.167 12 271.4 4 263 4H37C28.6 4 26.8333 12 27 16C15.8 16 12.6667 24.6667 12.5 29C10 29 9.5 31.5 8 34Z"
                                    />
                                    <path
                                        d="M263 2C267.981 2 271.145 4.44 272.937 7.4854C274.202 9.6369 274.772 12.0548 274.947 14.085C280.075 14.5379 283.629 16.7741 285.938 19.6123C287.975 22.1148 288.979 24.9996 289.342 27.3438C289.618 27.4542 289.883 27.588 290.135 27.751C290.87 28.2274 291.393 28.8593 291.789 29.4531C292.178 30.0368 292.511 30.6895 292.8 31.2598C293.105 31.8629 293.384 32.4193 293.715 32.9707C294.122 33.6496 294.46 34.2913 294.745 34.8311C295.042 35.3931 295.268 35.8159 295.495 36.1689C295.917 36.8249 296.177 36.9825 296.485 37.0596C297.376 37.2822 298 38.0823 298 39C298 39.9177 297.376 40.7178 296.485 40.9404C296.177 41.0175 295.917 41.1751 295.495 41.8311C295.268 42.1841 295.042 42.6069 294.745 43.1689C294.46 43.7087 294.122 44.3504 293.715 45.0293C293.384 45.5807 293.105 46.1371 292.8 46.7402C292.511 47.3105 292.178 47.9632 291.789 48.5469C291.393 49.1407 290.87 49.7726 290.135 50.249C289.883 50.4119 289.618 50.5449 289.342 50.6553C288.979 52.9996 287.975 55.8849 285.938 58.3877C283.629 61.2258 280.075 63.4611 274.947 63.9141C274.772 65.9444 274.203 68.3627 272.937 70.5146C271.145 73.56 267.981 76 263 76H37C32.0188 76 28.8553 73.56 27.0635 70.5146C25.7974 68.3627 25.2269 65.9445 25.0518 63.9141C19.925 63.4609 16.3713 61.2257 14.0615 58.3877C12.0246 55.8848 11.0201 52.9997 10.6572 50.6553C10.3815 50.5449 10.1163 50.4118 9.8652 50.249C9.1302 49.7726 8.6068 49.1407 8.2109 48.5469C7.8218 47.9632 7.4891 47.3105 7.2002 46.7402C6.8946 46.1371 6.616 45.5807 6.2852 45.0293C5.8778 44.3504 5.5402 43.7087 5.2549 43.1689C4.9578 42.6069 4.7319 42.1841 4.5049 41.8311C4.0831 41.1751 3.8229 41.0175 3.5146 40.9404C2.6244 40.7178 2 39.9177 2 39C2 38.0823 2.6244 37.2822 3.5146 37.0596C3.8229 36.9825 4.0831 36.8249 4.5049 36.1689C4.7319 35.8159 4.9578 35.3931 5.2549 34.8311C5.5402 34.2913 5.8778 33.6496 6.2852 32.9707C6.616 32.4193 6.8946 31.8629 7.2002 31.2598C7.4891 30.6895 7.8218 30.0368 8.2109 29.4531C8.6068 28.8593 9.1302 28.2274 9.8652 27.751C10.1164 27.5882 10.3814 27.4541 10.6572 27.3438C11.0202 24.9995 12.0248 22.1148 14.0615 19.6123C16.3713 16.7743 19.9249 14.5381 25.0518 14.085C25.227 12.0548 25.7976 9.6369 27.0635 7.4854C28.8553 4.44 32.0188 2 37 2H263Z"
                                        stroke="url(#ryRevealEdge)"
                                        strokeWidth="4"
                                        strokeLinejoin="round"
                                    />
                                </g>
                                <defs>
                                    <filter
                                        id="ryRevealInset"
                                        x="0"
                                        y="0"
                                        width="300"
                                        height="86"
                                        filterUnits="userSpaceOnUse"
                                        colorInterpolationFilters="sRGB"
                                    >
                                        <feFlood floodOpacity="0" result="BackgroundImageFix" />
                                        <feBlend
                                            mode="normal"
                                            in="SourceGraphic"
                                            in2="BackgroundImageFix"
                                            result="shape"
                                        />
                                        <feColorMatrix
                                            in="SourceAlpha"
                                            type="matrix"
                                            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
                                            result="hardAlpha"
                                        />
                                        <feOffset dy="8" />
                                        <feGaussianBlur stdDeviation="6" />
                                        <feComposite
                                            in2="hardAlpha"
                                            operator="arithmetic"
                                            k2="-1"
                                            k3="1"
                                        />
                                        <feColorMatrix
                                            type="matrix"
                                            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.25 0"
                                        />
                                        <feBlend
                                            mode="normal"
                                            in2="shape"
                                            result="effect1_innerShadow"
                                        />
                                    </filter>
                                    <linearGradient
                                        id="ryRevealEdge"
                                        x1="315"
                                        y1="39"
                                        x2="-9"
                                        y2="38.9999"
                                        gradientUnits="userSpaceOnUse"
                                    >
                                        <stop className="ry-plaque__edge" />
                                        <stop className="ry-plaque__shine" offset="0.183134" />
                                        <stop className="ry-plaque__edge" offset="0.525864" />
                                        <stop className="ry-plaque__shine" offset="0.790922" />
                                        <stop className="ry-plaque__edge" offset="1" />
                                    </linearGradient>
                                </defs>
                            </svg>
                            <span className="ry-plaque__label">Reveal the Date</span>
                        </button>
                        <p
                            className="royale-date__after"
                            id="ryRevealAfter"
                            hidden={datePhase !== 'revealed'}
                        >
                            Save the Date
                        </p>
                    </div>

                    <p className="royale-date__said" id="ryRevealSaid" aria-live="polite">
                        {saidDateText}
                    </p>
                </div>
            </section>
            )}

            {/* ===================================================================
                6. THE HANGING 3D PICTURE FRAME GALLERY
               =================================================================== */}
            {galleryFrames.some((f) => f.kind === 'photo') && (
            <section className="royale-gallery" aria-label="Our story in pictures">
                <img
                    className="royale-gallery__divider"
                    src={`${ASSET_BASE}/divider3.png`}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                />

                <div
                    ref={galleryScrollRef}
                    className="royale-gallery__scroll"
                    id="ryGalleryScroll"
                >
                    <div className="royale-gallery__track">
                        <div className="royale-gallery__rail" aria-hidden="true" />

                        {galleryFrames.map((item) => {
                            if (item.kind === 'story') {
                                return (
                                    <div
                                        key={item.id}
                                        className="gframe gframe--story"
                                        style={{ '--hang': `${item.hang}px` } as React.CSSProperties}
                                    >
                                        <span className="gframe__hook" aria-hidden="true" />
                                        <svg
                                            className="gframe__cord"
                                            viewBox="0 0 100 100"
                                            preserveAspectRatio="none"
                                            aria-hidden="true"
                                            focusable="false"
                                        >
                                            <path d="M50 0L0 100M50 0L100 100" />
                                            <path
                                                className="gframe__twist"
                                                d="M50 0L0 100M50 0L100 100"
                                            />
                                        </svg>
                                        <div className="gframe__body">
                                            <span className="gframe__side gframe__side--top" />
                                            <span className="gframe__side gframe__side--right" />
                                            <span className="gframe__side gframe__side--bottom" />
                                            <span className="gframe__side gframe__side--left" />
                                            <div className="gframe__face">
                                                <div className="gframe__lip">
                                                    <div className="gframe__mat gframe__story">
                                                        <p>{item.storyText}</p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            }

                            return (
                                <div
                                    key={item.id}
                                    className={`gframe gframe--${item.orient || 'portrait'}`}
                                    style={{ '--hang': `${item.hang}px` } as React.CSSProperties}
                                >
                                    <span className="gframe__hook" aria-hidden="true" />
                                    <svg
                                        className="gframe__cord"
                                        viewBox="0 0 100 100"
                                        preserveAspectRatio="none"
                                        aria-hidden="true"
                                        focusable="false"
                                    >
                                        <path d="M50 0L0 100M50 0L100 100" />
                                        <path
                                            className="gframe__twist"
                                            d="M50 0L0 100M50 0L100 100"
                                        />
                                    </svg>
                                    <div className="gframe__body">
                                        <span className="gframe__side gframe__side--top" />
                                        <span className="gframe__side gframe__side--right" />
                                        <span className="gframe__side gframe__side--bottom" />
                                        <span className="gframe__side gframe__side--left" />
                                        <div className="gframe__face">
                                            <div className="gframe__lip">
                                                <figure className="gframe__mat">
                                                    <div className="gframe__photo">
                                                        {item.photoUrl ? (
                                                            <img
                                                                src={item.photoUrl}
                                                                alt={item.caption || ''}
                                                                loading="lazy"
                                                                style={{
                                                                    width: '100%',
                                                                    height: '100%',
                                                                    objectFit: 'cover',
                                                                    display: 'block',
                                                                }}
                                                            />
                                                        ) : (
                                                            <span className="gframe__placeholder">
                                                                Your photo here
                                                            </span>
                                                        )}
                                                    </div>
                                                    {item.caption && (
                                                        <figcaption className="gframe__caption">
                                                            {item.caption}
                                                        </figcaption>
                                                    )}
                                                </figure>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                <div
                    ref={galleryHintRef}
                    className="ry-hint royale-gallery__hint"
                    id="ryGalleryHint"
                    aria-hidden="true"
                >
                    <span className="ry-hint__arrows">
                        <i />
                        <i />
                        <i />
                    </span>
                    <span className="ry-hint__arrows">
                        <i />
                        <i />
                        <i />
                    </span>
                </div>
            </section>
            )}

            {/* ===================================================================
                7. THE CEREMONIES: Scalloped Arch Cards & Gold Row Dividers
               =================================================================== */}
            <svg className="ryc-defs" aria-hidden="true" focusable="false" width="0" height="0">
                <defs>
                    <clipPath id="ryCeremonyPanel" clipPathUnits="objectBoundingBox">
                        <path d="M0.50047 0.0716 C0.5067 0.07833 0.52707 0.09459 0.55866 0.10578 C0.58899 0.11652 0.59364 0.14244 0.59213 0.15549 H0.59352 C0.65435 0.15549 0.70366 0.19235 0.70366 0.23782 C0.70366 0.24823 0.70107 0.25819 0.69635 0.26736 C0.78331 0.26859 0.85329 0.32166 0.85329 0.38695 C0.85329 0.40617 0.84722 0.42434 0.83644 0.44043 C0.87135 0.45545 0.89485 0.48361 0.89485 0.51588 V0.91356 H0.10515 V0.51588 C0.10515 0.48361 0.12865 0.45545 0.16356 0.44043 C0.15278 0.42434 0.14671 0.40617 0.14671 0.38695 C0.14671 0.32166 0.21669 0.26859 0.30364 0.26736 C0.29893 0.25819 0.29634 0.24823 0.29634 0.23782 C0.29634 0.19235 0.34565 0.15549 0.40648 0.15549 H0.40882 C0.4073 0.14244 0.41195 0.11652 0.44228 0.10578 C0.47387 0.09459 0.49423 0.07833 0.50047 0.0716 Z" />
                    </clipPath>
                </defs>
            </svg>

            <section className="royale-ceremonies" aria-label="Ceremonies">
                <h2 className="ryc-title">Ceremonies</h2>

                <div className="ryc-grid">
                    {eventsList.map((evt, idx) => {
                        const artSrc = getCeremonyIllustration(evt.displayTitle, evt.eventType, idx);
                        const isRowDivider = (idx + 1) % 3 === 0;
                        const mapHref =
                            evt.mapLink && /^https?:\/\//i.test(evt.mapLink)
                                ? evt.mapLink
                                : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                                      evt.venueText || 'Wedding Venue'
                                  )}`;

                        return (
                            <React.Fragment key={evt.id}>
                                <article
                                    ref={(el) => {
                                        ceremonyCardRefs.current[evt.id] = el;
                                    }}
                                    data-ceremony-id={evt.id}
                                    className={`ryc-card${armedCeremonies ? ' is-armed' : ''}${
                                        visibleCeremonies[evt.id] ? ' is-shown' : ''
                                    }`}
                                >
                                    <div className="ryc-card__inner">
                                        <div className="ryc-card__artwell">
                                            <img
                                                className="ryc-card__art"
                                                src={artSrc}
                                                alt=""
                                                aria-hidden="true"
                                                loading="lazy"
                                                decoding="async"
                                            />
                                        </div>
                                        <h3 className="ryc-card__name">{shortEventName(evt.displayTitle, evt.eventType)}</h3>
                                        <div className="ryc-card__foot">
                                            <div className="ryc-card__where">
                                                <p className="ryc-card__venue">{evt.venueText}</p>
                                                <a
                                                    className="ryc-card__map"
                                                    href={mapHref}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    aria-label={`${evt.displayTitle} venue on the map`}
                                                >
                                                    <img
                                                        src={`${ASSET_BASE}/location.svg`}
                                                        alt=""
                                                        aria-hidden="true"
                                                        loading="lazy"
                                                        decoding="async"
                                                    />
                                                </a>
                                            </div>
                                            <p className="ryc-card__when">
                                                <span className="ryc-card__date">
                                                    {evt.shortDateLabel}
                                                </span>
                                                {evt.formattedTime && (
                                                    <span className="ryc-card__time">
                                                        {evt.formattedTime.replace(
                                                            /\s*onwards$/i,
                                                            ''
                                                        )}
                                                    </span>
                                                )}
                                            </p>
                                        </div>
                                    </div>
                                </article>

                                <img
                                    className={`ryc-divider${
                                        isRowDivider ? ' ryc-divider--row' : ''
                                    }`}
                                    src={`${ASSET_BASE}/divider2.png`}
                                    alt=""
                                    aria-hidden="true"
                                    loading="lazy"
                                    decoding="async"
                                />
                            </React.Fragment>
                        );
                    })}
                </div>

                <img
                    className="ry-tear ry-tear--bottom"
                    src={`${ASSET_BASE}/section_divider.svg`}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                />
            </section>

            {/* ===================================================================
                8. CLOSING SCROLL: With Best Compliments
               =================================================================== */}
            <section
                className="royale-scrolls royale-closing"
                aria-label="Compliments and a note"
            >
                <article
                    ref={(el) => {
                        scrollRefs.current['compliments'] = el;
                    }}
                    data-scroll-key="compliments"
                    className={`royale-scroll${armedScrolls ? ' is-armed' : ''}${
                        unrolledScrolls['compliments'] ? ' is-unrolled' : ''
                    }`}
                    id="ryComplimentCard"
                    data-card="compliments"
                >
                    <img
                        className="royale-scroll__bloom"
                        src={`${ASSET_BASE}/floral2.webp`}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        decoding="async"
                    />
                    <div className="royale-scroll__window">
                        <div className="royale-scroll__sheet">
                            <h2 className="royale-scroll__name" id="ryComplimentLead">
                                With Best Compliments From:
                            </h2>

                            <div className="royale-scroll__lines" id="ryComplimentLines">
                                {(data.brideFirst
                                    ? [data.brideParentsFormatted, data.groomParentsFormatted]
                                    : [data.groomParentsFormatted, data.brideParentsFormatted]
                                )
                                    .filter(Boolean)
                                    .map((parents) => (
                                        <p className="royale-scroll__line" key={parents}>
                                            {`${parents} & Family`}
                                        </p>
                                    ))}
                                <p className="royale-scroll__line">
                                    All Near &amp; Dear Relatives &amp; Friends
                                </p>
                            </div>

                            <img
                                className="royale-scroll__divider"
                                src={`${ASSET_BASE}/divider.webp`}
                                alt=""
                                aria-hidden="true"
                                loading="lazy"
                                decoding="async"
                            />
                        </div>
                    </div>

                    <div className="royale-scroll__rod royale-scroll__rod--top" aria-hidden="true">
                        <img
                            className="royale-scroll__knob royale-scroll__knob--left"
                            src={`${ASSET_BASE}/knob-left.svg`}
                            alt=""
                            draggable={false}
                        />
                        <img
                            className="royale-scroll__roll"
                            src={`${ASSET_BASE}/roll-top1.svg`}
                            alt=""
                            draggable={false}
                        />
                        <img
                            className="royale-scroll__knob royale-scroll__knob--right"
                            src={`${ASSET_BASE}/knob-right.svg`}
                            alt=""
                            draggable={false}
                        />
                    </div>
                    <div className="royale-scroll__roller" aria-hidden="true">
                        <div className="royale-scroll__rod royale-scroll__rod--bottom">
                            <img
                                className="royale-scroll__knob royale-scroll__knob--left"
                                src={`${ASSET_BASE}/knob-left.svg`}
                                alt=""
                                draggable={false}
                            />
                            <img
                                className="royale-scroll__roll"
                                src={`${ASSET_BASE}/roll-top1.svg`}
                                alt=""
                                draggable={false}
                            />
                            <img
                                className="royale-scroll__knob royale-scroll__knob--right"
                                src={`${ASSET_BASE}/knob-right.svg`}
                                alt=""
                                draggable={false}
                            />
                        </div>
                    </div>
                </article>
            </section>

            {/* ===================================================================
                11. RSVP + THANK YOU: the same form and footer as Royal Sanctuary
               =================================================================== */}
            <section className="gol-rsvp-band" id="rsvp" aria-label="RSVP">
                <div className="gol-rsvp-inner">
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
                                                            layoutId="gol-active-pill"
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
                                    <p className="gol-rsvp-preview-note">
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

                    {/* Thank-you footer, as Royal Sanctuary */}
                    <footer className={`${rs.websiteFooter} gol-rsvp-thanks`}>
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
                                With love, {coupleFirst} &amp; {coupleSecond}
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
        </div>
    );
}

function cleanTextLocal(val?: unknown): string {
    if (!val || typeof val !== 'string') return '';
    return val.trim();
}

/* ---------------------------------------------------------------------------
   Opening backdrop: the temple-stage artwork (opening-stage.webp) behind the
   sealed scroll. Pointer/touch moves a warm light, tilts the scroll and
   shifts the stage a little; gold dust and petals drift aside; the lamps in
   the art flicker; a tap anywhere throws a small burst of gold sparks.
   --------------------------------------------------------------------------- */

/** Lamp flames in the artwork, as % of the 736x981 image, with glow size (% of width). */
const GATE_LAMPS: Array<{ x: number; y: number; s: number }> = [
    { x: 21.3, y: 32.8, s: 9 },
    { x: 78.4, y: 32.8, s: 9 },
    { x: 17, y: 57.8, s: 10 },
    { x: 82.6, y: 57.8, s: 10 },
    { x: 24.2, y: 83.5, s: 6 },
    { x: 75.9, y: 83.5, s: 6 },
    { x: 28.5, y: 87.4, s: 5 },
    { x: 71.6, y: 87.4, s: 5 },
    { x: 50.3, y: 84, s: 7 },
];

function GateBackdrop() {
    const rootRef = useRef<HTMLDivElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        const root = rootRef.current;
        const gate = root?.parentElement;
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!root || !gate || !canvas || !ctx) return;
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        let w = 0;
        let h = 0;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const resize = () => {
            w = gate.clientWidth;
            h = gate.clientHeight;
            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(h * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        resize();

        type Mote = {
            x: number;
            y: number;
            vx: number;
            vy: number;
            r: number;
            tw: number;
            kind: 'dust' | 'petal' | 'spark';
            rot: number;
            vr: number;
            life: number;
            hue: string;
        };
        const rand = (a: number, b: number) => a + Math.random() * (b - a);
        // the roses, jasmine and marigold of the stage
        const PETAL_HUES = ['#b5122e', '#d22a45', '#f6efdc', '#e9a23b'];
        const makeDust = (anyY = true): Mote => ({
            x: rand(0, w),
            y: anyY ? rand(0, h) : h + 10,
            vx: rand(-0.08, 0.08),
            vy: rand(-0.35, -0.08),
            r: rand(0.6, 2.2),
            tw: rand(0, Math.PI * 2),
            kind: 'dust',
            rot: 0,
            vr: 0,
            life: 1,
            hue: '#ffd98a',
        });
        const makePetal = (anyY = true): Mote => ({
            x: rand(0, w),
            y: anyY ? rand(0, h) : -20,
            vx: rand(-0.2, 0.2),
            vy: rand(0.25, 0.6),
            r: rand(4, 7.5),
            tw: rand(0, Math.PI * 2),
            kind: 'petal',
            rot: rand(0, Math.PI * 2),
            vr: rand(-0.02, 0.02),
            life: 1,
            hue: PETAL_HUES[Math.floor(Math.random() * PETAL_HUES.length)],
        });
        const area = Math.min(Math.max(0.4, (w * h) / (1280 * 720)), 1.6);
        const motes: Mote[] = [
            ...Array.from({ length: Math.round(50 * area) }, () => makeDust()),
            ...Array.from({ length: Math.round(12 * area) }, () => makePetal()),
        ];

        const pointer = { x: -9999, y: -9999, tx: 0, ty: 0, gx: 0, gy: 0, active: false };

        const draw = (t: number) => {
            ctx.clearRect(0, 0, w, h);
            for (const m of motes) {
                if (m.kind === 'dust') {
                    ctx.globalAlpha = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t / 700 + m.tw));
                    ctx.fillStyle = m.hue;
                    ctx.shadowColor = 'rgba(255, 210, 120, 0.9)';
                    ctx.shadowBlur = m.r * 4;
                    ctx.beginPath();
                    ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
                    ctx.fill();
                } else if (m.kind === 'spark') {
                    ctx.globalAlpha = Math.max(0, m.life);
                    ctx.fillStyle = '#ffe3a1';
                    ctx.shadowColor = 'rgba(255, 200, 100, 1)';
                    ctx.shadowBlur = 8;
                    ctx.beginPath();
                    ctx.arc(m.x, m.y, m.r * m.life + 0.4, 0, Math.PI * 2);
                    ctx.fill();
                } else {
                    ctx.globalAlpha = 0.9;
                    ctx.shadowBlur = 0;
                    ctx.save();
                    ctx.translate(m.x, m.y);
                    ctx.rotate(m.rot);
                    ctx.scale(1, 0.55 + 0.45 * Math.abs(Math.sin(t / 900 + m.tw)));
                    ctx.fillStyle = m.hue;
                    ctx.beginPath();
                    ctx.ellipse(0, 0, m.r, m.r * 0.55, 0, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                }
            }
            ctx.globalAlpha = 1;
            ctx.shadowBlur = 0;
        };

        if (reduced) {
            draw(0);
            return;
        }

        let raf = 0;
        const step = (t: number) => {
            pointer.gx += (pointer.tx - pointer.gx) * 0.06;
            pointer.gy += (pointer.ty - pointer.gy) * 0.06;
            gate.style.setProperty('--gx', pointer.gx.toFixed(3));
            gate.style.setProperty('--gy', pointer.gy.toFixed(3));
            gate.style.setProperty('--mx', `${((pointer.gx + 1) / 2) * 100}%`);
            gate.style.setProperty('--my', `${((pointer.gy + 1) / 2) * 100}%`);

            for (let i = motes.length - 1; i >= 0; i--) {
                const m = motes[i];
                if (pointer.active) {
                    const dx = m.x - pointer.x;
                    const dy = m.y - pointer.y;
                    const d2 = dx * dx + dy * dy;
                    if (d2 < 130 * 130 && d2 > 1) {
                        const d = Math.sqrt(d2);
                        const f = (1 - d / 130) * 0.9;
                        m.vx += (dx / d) * f;
                        m.vy += (dy / d) * f;
                    }
                }
                if (m.kind === 'dust') {
                    m.vx = m.vx * 0.96 + Math.sin(t / 2000 + m.tw) * 0.004;
                    m.vy = m.vy * 0.96 - 0.012;
                } else if (m.kind === 'petal') {
                    m.vx = m.vx * 0.97 + Math.sin(t / 1300 + m.tw) * 0.012;
                    m.vy = m.vy * 0.97 + 0.016;
                    m.rot += m.vr + m.vx * 0.01;
                } else {
                    m.vx *= 0.94;
                    m.vy = m.vy * 0.94 + 0.03;
                    m.life -= 0.018;
                }
                m.x += m.vx;
                m.y += m.vy;
                if (m.kind === 'spark' && m.life <= 0) motes.splice(i, 1);
                else if (m.kind === 'dust' && (m.y < -10 || m.x < -20 || m.x > w + 20)) motes[i] = makeDust(false);
                else if (m.kind === 'petal' && (m.y > h + 20 || m.x < -30 || m.x > w + 30)) motes[i] = makePetal(false);
            }
            draw(t);
            if (running) raf = requestAnimationFrame(step);
        };
        // the opening stays on the page once open: only animate while it is in view
        let running = false;
        const start = () => {
            if (running) return;
            running = true;
            raf = requestAnimationFrame(step);
        };
        const stop = () => {
            running = false;
            cancelAnimationFrame(raf);
        };
        const io = new IntersectionObserver(([entry]) => (entry?.isIntersecting ? start() : stop()));
        io.observe(gate);
        start();

        const onMove = (e: PointerEvent) => {
            const rect = gate.getBoundingClientRect();
            pointer.x = e.clientX - rect.left;
            pointer.y = e.clientY - rect.top;
            pointer.tx = (pointer.x / rect.width) * 2 - 1;
            pointer.ty = (pointer.y / rect.height) * 2 - 1;
            pointer.active = true;
        };
        const onLeave = () => {
            pointer.active = false;
            pointer.tx = 0;
            pointer.ty = 0;
        };
        const onDown = (e: PointerEvent) => {
            onMove(e);
            for (let i = 0; i < 26; i++) {
                const a = (i / 26) * Math.PI * 2 + rand(-0.15, 0.15);
                const s = rand(1.6, 4.4);
                motes.push({
                    x: pointer.x,
                    y: pointer.y,
                    vx: Math.cos(a) * s,
                    vy: Math.sin(a) * s,
                    r: rand(1.2, 2.8),
                    tw: 0,
                    kind: 'spark',
                    rot: 0,
                    vr: 0,
                    life: 1,
                    hue: '',
                });
            }
            if (e.pointerType !== 'mouse') window.setTimeout(onLeave, 900);
        };

        gate.addEventListener('pointermove', onMove);
        gate.addEventListener('pointerleave', onLeave);
        gate.addEventListener('pointerdown', onDown);
        window.addEventListener('resize', resize);
        return () => {
            stop();
            io.disconnect();
            gate.removeEventListener('pointermove', onMove);
            gate.removeEventListener('pointerleave', onLeave);
            gate.removeEventListener('pointerdown', onDown);
            window.removeEventListener('resize', resize);
        };
    }, []);

    return (
        <div ref={rootRef} className="gol-backdrop" aria-hidden="true">
            <div className="gol-backdrop__fill" />
            <div className="gol-backdrop__stage">
                <img
                    className="gol-backdrop__art"
                    src={`${ASSET_BASE}/opening-stage.webp`}
                    alt=""
                    draggable={false}
                />
                {GATE_LAMPS.map((l, i) => (
                    <span
                        key={`${l.x}-${l.y}`}
                        className="gol-backdrop__lamp"
                        style={
                            {
                                left: `${l.x}%`,
                                top: `${l.y}%`,
                                '--s': `${l.s}%`,
                                '--d': `${(i * 0.37) % 1.3}s`,
                            } as React.CSSProperties
                        }
                    />
                ))}
            </div>
            <div className="gol-backdrop__glow" />
            <canvas ref={canvasRef} className="gol-backdrop__canvas" />
        </div>
    );
}

/* ---------------------------------------------------------------------------
   Page particles: the opening's gold dust and petals, carried on into the
   fixed page background behind the rest of the site. Dust rises, petals
   fall and sway, both ease away from the pointer. Off for reduced motion
   and paused while the tab is hidden.
   --------------------------------------------------------------------------- */
function PageParticles() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        let w = 0;
        let h = 0;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const resize = () => {
            w = window.innerWidth;
            h = window.innerHeight;
            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(h * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        resize();

        type P = { x: number; y: number; vx: number; vy: number; r: number; tw: number; petal: boolean; rot: number; hue: string };
        const rand = (a: number, b: number) => a + Math.random() * (b - a);
        const HUES = ['#b5122e', '#d22a45', '#f6efdc', '#e9a23b'];
        const make = (petal: boolean, anyY = true): P => ({
            x: rand(0, w),
            y: anyY ? rand(0, h) : petal ? -16 : h + 8,
            vx: rand(-0.12, 0.12),
            vy: petal ? rand(0.25, 0.55) : rand(-0.3, -0.08),
            r: petal ? rand(3.5, 6.5) : rand(0.6, 2),
            tw: rand(0, Math.PI * 2),
            petal,
            rot: rand(0, Math.PI * 2),
            hue: petal ? HUES[Math.floor(Math.random() * HUES.length)] : '#ffd98a',
        });
        const area = Math.min(Math.max(0.4, (w * h) / (1280 * 720)), 1.5);
        const parts: P[] = [
            ...Array.from({ length: Math.round(40 * area) }, () => make(false)),
            ...Array.from({ length: Math.round(9 * area) }, () => make(true)),
        ];
        const pointer = { x: -9999, y: -9999 };

        let raf = 0;
        const step = (t: number) => {
            ctx.clearRect(0, 0, w, h);
            for (let i = 0; i < parts.length; i++) {
                const p = parts[i];
                const dx = p.x - pointer.x;
                const dy = p.y - pointer.y;
                const d2 = dx * dx + dy * dy;
                if (d2 < 120 * 120 && d2 > 1) {
                    const d = Math.sqrt(d2);
                    const f = (1 - d / 120) * 0.6;
                    p.vx += (dx / d) * f;
                    p.vy += (dy / d) * f;
                }
                if (p.petal) {
                    p.vx = p.vx * 0.97 + Math.sin(t / 1300 + p.tw) * 0.012;
                    p.vy = p.vy * 0.97 + 0.014;
                    p.rot += 0.01 + p.vx * 0.01;
                } else {
                    p.vx = p.vx * 0.96 + Math.sin(t / 2000 + p.tw) * 0.004;
                    p.vy = p.vy * 0.96 - 0.011;
                }
                p.x += p.vx;
                p.y += p.vy;
                if (p.petal ? p.y > h + 20 : p.y < -10) parts[i] = make(p.petal, false);
                else if (p.x < -30 || p.x > w + 30) parts[i] = make(p.petal, false);

                if (p.petal) {
                    ctx.globalAlpha = 0.85;
                    ctx.shadowBlur = 0;
                    ctx.save();
                    ctx.translate(p.x, p.y);
                    ctx.rotate(p.rot);
                    ctx.scale(1, 0.55 + 0.45 * Math.abs(Math.sin(t / 900 + p.tw)));
                    ctx.fillStyle = p.hue;
                    ctx.beginPath();
                    ctx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                } else {
                    ctx.globalAlpha = 0.3 + 0.55 * (0.5 + 0.5 * Math.sin(t / 700 + p.tw));
                    ctx.fillStyle = p.hue;
                    ctx.shadowColor = 'rgba(255, 210, 120, 0.9)';
                    ctx.shadowBlur = p.r * 4;
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
            ctx.globalAlpha = 1;
            ctx.shadowBlur = 0;
            raf = requestAnimationFrame(step);
        };
        const start = () => {
            cancelAnimationFrame(raf);
            if (!document.hidden) raf = requestAnimationFrame(step);
        };
        start();

        const onMove = (e: PointerEvent) => {
            pointer.x = e.clientX;
            pointer.y = e.clientY;
        };
        const onLeave = () => {
            pointer.x = -9999;
            pointer.y = -9999;
        };
        window.addEventListener('pointermove', onMove, { passive: true });
        document.addEventListener('pointerleave', onLeave);
        document.addEventListener('visibilitychange', start);
        window.addEventListener('resize', resize);
        return () => {
            cancelAnimationFrame(raf);
            window.removeEventListener('pointermove', onMove);
            document.removeEventListener('pointerleave', onLeave);
            document.removeEventListener('visibilitychange', start);
            window.removeEventListener('resize', resize);
        };
    }, []);

    return <canvas ref={canvasRef} className="royale-pagebg__particles" />;
}
