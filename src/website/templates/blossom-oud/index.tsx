'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Heart, MapPin, Send } from 'lucide-react';
import rs from '@/app/rsvp/[id]/rsvp.module.css';
import { sortEventsByDate } from '@/app/rsvp/[id]/components/EventCard';
import type { WebsiteTemplateProps } from '../types';
import { openMapsForVenue, useWeddingTemplateData } from '../shared/useWeddingTemplateData';
import { parseWeddingDate } from '@/lib/format-date';
import { CoupleGallery } from '../shared/CoupleGallery';
import './blossom-oud.css';

const ASSET_BASE = '/website-templates/blossom-oud/assets';
/** How long the pearl overlay takes to fade into the invite. */
const PEARL_FADE_MS = 800;
/** Longest we wait for the opening film before showing the invite anyway. */
const PEARL_MAX_MS = 7000;

/** Card / timeline title: just the event's own name ("Haldi Ceremony" -> "Haldi"). */
function shortEventName(title: string, eventType?: string): string {
  const filler = /\b(ceremony|ceremonies|night|function|celebrations?|party|grand|the)\b/gi;
  const cleaned = (title || '').replace(filler, ' ').replace(/\s+/g, ' ').trim();
  const name = cleaned || (eventType || '').replace(filler, ' ').trim() || 'Wedding';
  return name.charAt(0).toUpperCase() + name.slice(1);
}

// Extra loose pearls scattered over the silk page background: [left %, top %, size px].
const BG_PEARLS: Array<[number, number, number]> = [
  [4, 6, 30],
  [7, 9, 17],
  [12, 4, 21],
  [18, 14, 42],
  [23, 10, 15],
  [9, 22, 23],
  [3, 33, 38],
  [14, 30, 17],
  [21, 38, 27],
  [6, 47, 19],
  [11, 55, 46],
  [17, 52, 17],
  [4, 63, 25],
  [20, 66, 34],
  [9, 74, 17],
  [14, 82, 40],
  [5, 90, 23],
  [22, 88, 19],
  [27, 95, 27],
  [33, 3, 19],
  [40, 8, 29],
  [46, 2, 17],
  [57, 6, 23],
  [63, 3, 38],
  [70, 9, 17],
  [78, 4, 25],
  [85, 8, 46],
  [93, 5, 21],
  [96, 14, 32],
  [89, 18, 17],
  [81, 22, 29],
  [94, 28, 19],
  [86, 35, 40],
  [78, 42, 17],
  [97, 45, 27],
  [90, 52, 19],
  [82, 58, 36],
  [95, 62, 17],
  [87, 70, 25],
  [79, 76, 42],
  [93, 80, 21],
  [85, 88, 30],
  [96, 94, 17],
  [74, 93, 23],
  [36, 92, 34],
  [44, 97, 19],
  [52, 93, 25],
  [60, 98, 17],
  [66, 91, 38],
  [30, 24, 21],
  [69, 27, 23],
  [28, 60, 19],
  [72, 64, 21],
];

export default function BlossomOudTemplate({
  wedding,
  isPreview = false,
}: WebsiteTemplateProps) {
  const data = useWeddingTemplateData(wedding, isPreview);
  const {
    brideName,
    groomName,
    primaryDateStr,
    events,
    brideFirst,
    rawBrideParents,
    rawGroomParents,
    brideParentsFormatted,
    groomParentsFormatted,
  } = data;

  // ─── Field mapping: same sources & fallbacks as Royal Sanctuary / Modern Romance ───
  // Names come from the details form (the sample site uses the shared sample couple).
  // First names on the stage, full names on the families card, both in
  // "Creating Invite For" order (Wedding.brideFirst).
  const displayBride = brideName.split(' ')[0] || brideName;
  const displayGroom = groomName.split(' ')[0] || groomName;
  const heroFirst = brideFirst ? displayBride : displayGroom;
  const heroSecond = brideFirst ? displayGroom : displayBride;

  // Personal invitation message, shown as entered (hidden when none is set).
  const invitationMessage = data.invitationMessage;

  // Music: the couple's own track when they picked one, otherwise this template's.
  const audioSrc =
    data.audioUrl && data.audioUrl !== '/music/shubha-aagaman.m4a'
      ? data.audioUrl
      : `${ASSET_BASE}/moghram-audio.mp3`;

  // First-screen date and time, in English, from the wedding itself.
  const displayDateLabel = useMemo(() => {
    const d = parseWeddingDate(primaryDateStr);
    return d ? d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  }, [primaryDateStr]);

  const displayTimeLabel = data.formattedPrimaryTime ? `from ${data.formattedPrimaryTime}` : '';

  // Ceremonies, always in date order (Haldi, Mehendi, Sangeet, Wedding, Reception…)
  const ceremonies = useMemo(
    () =>
      sortEventsByDate(events).map((ev) => ({
        ...ev,
        shortName: shortEventName(ev.displayTitle, ev.eventType),
        timeLabel: ev.formattedTime.replace(/\s*onwards$/i, ''),
        dateLabel: [ev.dayNumber, ev.monthShort].filter(Boolean).join(' '),
      })),
    [events]
  );

  // RSVP + thank-you (same as Royal Sanctuary); names follow "Creating Invite For".
  const coupleFirst = brideFirst ? displayBride : displayGroom;
  const coupleSecond = brideFirst ? displayGroom : displayBride;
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

  // Families, in the "Creating Invite For" order. Parents only as entered,
  // with "Mr. & Mrs." added to bare names (same as the other templates).
  const familyBlocks = useMemo(() => {
    const bride = {
      key: 'bride',
      name: brideName,
      rel: 'Daughter of',
      parents: brideParentsFormatted || rawBrideParents || '',
    };
    const groom = {
      key: 'groom',
      name: groomName,
      rel: 'Son of',
      parents: groomParentsFormatted || rawGroomParents || '',
    };
    return brideFirst ? [bride, groom] : [groom, bride];
  }, [
    brideFirst,
    brideName,
    groomName,
    rawBrideParents,
    rawGroomParents,
    brideParentsFormatted,
    groomParentsFormatted,
  ]);

  // Date for the pearl reveal card; the section hides when there is no date.
  const revealDate = useMemo(() => {
    const d = parseWeddingDate(primaryDateStr);
    if (!d) return null;
    return {
      weekday: d.toLocaleDateString('en-GB', { weekday: 'long' }),
      day: String(d.getDate()),
      monthYear: d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }),
      label: d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
    };
  }, [primaryDateStr]);

  // Envelope state
  const [envelopeOpening, setEnvelopeOpening] = useState(false);
  const [envelopeDone, setEnvelopeDone] = useState(false);
  // Pearl clutch opening: the film plays once, then the overlay fades away.
  const [pearlLeaving, setPearlLeaving] = useState(false);
  const pearlVideoRef = useRef<HTMLVideoElement | null>(null);
  const pearlTimersRef = useRef<number[]>([]);
  const inviteRevealed = pearlLeaving || envelopeDone;
  // The pearl stage zooms in once when the invite is revealed, then holds its last frame.
  const heroVideoRef = useRef<HTMLVideoElement | null>(null);
  useEffect(() => {
    const v = heroVideoRef.current;
    if (!inviteRevealed || !v) return;
    v.currentTime = 0;
    v.play().catch(() => {});
  }, [inviteRevealed]);

  // Audio state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [showAudioControl, setShowAudioControl] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  // Timeline scroll-scrubbing flower state
  const timelineRecRef = useRef<HTMLDivElement | null>(null);
  const [flowerOffset, setFlowerOffset] = useState({ p: 0, rot: 0 });

  // Countdown state
  const [countdown, setCountdown] = useState({
    days: 370,
    hours: 12,
    minutes: 25,
    seconds: 15,
  });

  const finishPearlOpening = useCallback(() => {
    setPearlLeaving((already) => {
      if (!already) {
        pearlTimersRef.current.push(window.setTimeout(() => setEnvelopeDone(true), PEARL_FADE_MS));
      }
      return true;
    });
  }, []);

  const handleOpenEnvelope = () => {
    if (envelopeOpening) return;
    setEnvelopeOpening(true);
    setShowAudioControl(true);

    const audio = audioRef.current;
    if (audio) {
      audio.muted = false;
      audio
        .play()
        .then(() => setIsPlayingAudio(true))
        .catch(() => setIsPlayingAudio(false));
    }

    const film = pearlVideoRef.current;
    if (film) {
      film.muted = true;
      film.currentTime = 0;
      film.play().catch(() => finishPearlOpening());
    } else {
      finishPearlOpening();
    }
    // Safety net: never leave a guest stuck on the clutch.
    pearlTimersRef.current.push(window.setTimeout(finishPearlOpening, PEARL_MAX_MS));
  };

  useEffect(() => {
    const timers = pearlTimersRef.current;
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, []);

  const handleToggleAudio = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      audio.muted = false;
      audio
        .play()
        .then(() => setIsPlayingAudio(true))
        .catch(() => {});
    } else {
      audio.pause();
      setIsPlayingAudio(false);
    }
  };

  // Countdown to the wedding's date and start time (midnight when no time is set)
  useEffect(() => {
    const targetTime = parseWeddingDate(primaryDateStr, data.primaryTimeStr)?.getTime() ?? NaN;

    const updateTimer = () => {
      const now = Date.now();
      const diff = targetTime - now;
      if (Number.isNaN(diff) || diff <= 0) {
        setCountdown({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        return;
      }
      setCountdown({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / 1000 / 60) % 60),
        seconds: Math.floor((diff / 1000) % 60),
      });
    };

    updateTimer();
    const timer = window.setInterval(updateTimer, 1000);
    return () => window.clearInterval(timer);
  }, [primaryDateStr, data.primaryTimeStr]);

  // Scroll-scrubbing flower along Timeline (#rec2443433773)
  useEffect(() => {
    const handleScroll = () => {
      const el = timelineRecRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      // Start scrubbing when timeline top enters lower half of viewport
      const startY = vh * 0.68;
      const endY = vh * 0.18;
      const rawProgress = (startY - rect.top) / (startY - endY + rect.height * 0.6);
      const progress = Math.max(0, Math.min(1, rawProgress));
      // Keyframes from Tilda SBS: my: 0 -> 80 -> 169 -> 247px, ro: 0 -> 44 -> 88 -> 134deg
      setFlowerOffset({ p: progress, rot: progress * 240 });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // IntersectionObserver for scroll-reveal elements
  useEffect(() => {
    const nodes = document.querySelectorAll(
      '.bo-reveal, .bo-reveal-zoom, .bo-reveal-left, .bo-reveal-right'
    );
    if (!nodes.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('bo-visible');
          }
        });
      },
      { threshold: 0.12 }
    );

    nodes.forEach((n) => observer.observe(n));
    return () => observer.disconnect();
  }, [inviteRevealed]);

  return (
    <div className={`blossom-oud-root ${!envelopeDone ? 'bo-locked' : ''}`}>
      {/* Page background: lilies and pearls on soft silk-grey, the two
          flower corners pinned to the screen corners at every size */}
      <div
        className="bo-page-bg"
        style={{ backgroundImage: `url(${ASSET_BASE}/page-bg.webp)` }}
        aria-hidden="true"
      >
        {BG_PEARLS.map(([x, y, s], i) => (
          <span
            key={i}
            className="bo-bg-pearl"
            style={
              {
                left: `${x}%`,
                top: `${y}%`,
                '--s': `${s}px`,
                animationDelay: `${(i * 0.7) % 9}s`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      {/* Background Audio Track */}
      <audio
        ref={audioRef}
        id="invitation-audio"
        src={audioSrc}
        loop
        preload="auto"
      />

      {/* Floating Olive-Sage Audio Play/Pause Control (#rec2443433703) */}
      {showAudioControl && (
        <button
          type="button"
          className="bo-audio-control"
          onClick={handleToggleAudio}
          aria-label={isPlayingAudio ? 'Pause music' : 'Play music'}
        >
          {isPlayingAudio ? (
            <svg viewBox="0 0 24 24" fill="#FFFFFF">
              <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="#FFFFFF">
              <path d="M8 5v14l11-7z" />
            </svg>
          )}
        </button>
      )}

      {/* ====================================================================
          OPENING — pearl clutch. A still of the closed clutch fills the
          screen; a tap plays the opening film once, then it fades into the
          invite below.
          ==================================================================== */}
      {!envelopeDone && (
        <div
          className={`bo-pearl${envelopeOpening ? ' is-playing' : ''}${pearlLeaving ? ' is-leaving' : ''}`}
          role="dialog"
          aria-modal="true"
          aria-label="Wedding invitation"
        >
          <div
            className="bo-pearl__backdrop"
            style={{ backgroundImage: `url(${ASSET_BASE}/pearl-poster.webp)` }}
            aria-hidden="true"
          />
          <div className="bo-pearl__glow" aria-hidden="true" />
          <div className="bo-pearl__stage">
            <video
              ref={pearlVideoRef}
              className="bo-pearl__film"
              poster={`${ASSET_BASE}/pearl-poster.webp`}
              muted
              playsInline
              preload="auto"
              aria-hidden="true"
              onEnded={finishPearlOpening}
              onError={() => {
                if (envelopeOpening) finishPearlOpening();
              }}
            >
              <source src={`${ASSET_BASE}/pearl-opening.webm`} type="video/webm" />
              <source src={`${ASSET_BASE}/pearl-opening.mp4`} type="video/mp4" />
            </video>
          </div>
          <button
            type="button"
            className="bo-pearl__tap"
            onClick={handleOpenEnvelope}
            disabled={envelopeOpening}
            aria-label="Tap to open the invitation"
          >
            <span className="bo-pearl__hint">
              <span className="bo-pearl__hint-pearl" aria-hidden="true" />
              Tap to open your invitation
            </span>
          </button>
        </div>
      )}

      {/* ====================================================================
          RECORD 3 (#rec2443433723) — Animated Video Hero with Canvas Fade
          ==================================================================== */}
      <div id="rec2443433723" className="r t-rec">
        <div className="t396">
          <div className="t396__artboard">
            <div className="t396__carrier" />
            <div className="t396__filter" />

            {/* Pearl frame (blurred copy behind fills wide screens) */}
            <div
              className="bo-hero-backdrop"
              style={{ backgroundImage: `url(${ASSET_BASE}/hero-stage-poster.webp)` }}
              aria-hidden="true"
            />
            <div className="t396__elem tn-elem" data-elem-id="1776948113983">
              <div className="tn-atom">
                <video
                  ref={heroVideoRef}
                  className="bo-hero-frame"
                  poster={`${ASSET_BASE}/hero-stage-poster.webp`}
                  muted
                  playsInline
                  preload="auto"
                  aria-hidden="true"
                >
                  <source src={`${ASSET_BASE}/hero-stage.webm`} type="video/webm" />
                  <source src={`${ASSET_BASE}/hero-stage.mp4`} type="video/mp4" />
                </video>
              </div>
            </div>

            {/* Couple Names */}
            <div
              className={`t396__elem tn-elem bo-reveal ${
                inviteRevealed ? 'bo-visible' : ''
              }`}
              data-elem-id="1779566247730000001"
              style={{ transitionDelay: inviteRevealed ? '0.35s' : '0s' }}
            >
              <div className="tn-atom">
                {heroFirst}
                <br />
                <br />
                <br />
                {heroSecond}
              </div>
            </div>

            {/* Ampersand */}
            <div
              className={`t396__elem tn-elem bo-reveal ${
                inviteRevealed ? 'bo-visible' : ''
              }`}
              data-elem-id="1779566247730000004"
              style={{ transitionDelay: inviteRevealed ? '0.5s' : '0s' }}
            >
              <div className="tn-atom">&amp;</div>
            </div>

            {/* Wedding Date */}
            <div
              className={`t396__elem tn-elem bo-reveal ${
                inviteRevealed ? 'bo-visible' : ''
              }`}
              data-elem-id="1779566247730000003"
              style={{ transitionDelay: inviteRevealed ? '0.65s' : '0s' }}
            >
              <div className="tn-atom">{displayDateLabel}</div>
            </div>

            {/* Wedding Start Time */}
            <div
              className={`t396__elem tn-elem bo-reveal ${
                inviteRevealed ? 'bo-visible' : ''
              }`}
              data-elem-id="1779626065755000001"
              style={{ transitionDelay: inviteRevealed ? '0.8s' : '0s' }}
            >
              <div className="tn-atom">{displayTimeLabel}</div>
            </div>
          </div>
        </div>
      </div>

      {/* ====================================================================
          FAMILIES — both families on the pearl frame
          ==================================================================== */}
      <section className="bo-family" aria-label="Our families">
        <div className="bo-family__card bo-reveal-zoom">
          <img
            className="bo-family__frame"
            src={`${ASSET_BASE}/pearl-frame-parents.webp`}
            alt=""
            width={880}
            height={1313}
            loading="lazy"
          />
          <div className="bo-family__content">
            <p className="bo-family__eyebrow">Together with their families</p>
            {familyBlocks.map((f, i) => (
              <React.Fragment key={f.key}>
                {i === 1 && <p className="bo-family__amp">&amp;</p>}
                <div className="bo-family__person">
                  <h3 className="bo-family__name">{f.name}</h3>
                  {f.parents && (
                    <>
                      <p className="bo-family__rel">{f.rel}</p>
                      <p className="bo-family__parents">{f.parents}</p>
                    </>
                  )}
                </div>
              </React.Fragment>
            ))}
            <p className="bo-family__closing">request the pleasure of your company</p>
          </div>
        </div>
        {invitationMessage && (
          <p className="bo-family__message">&ldquo;{invitationMessage}&rdquo;</p>
        )}
      </section>

      {/* ====================================================================
          REVEAL DATE — brush the pearls aside to find the date
          ==================================================================== */}
      {revealDate && (
        <section className="bo-sdate" aria-label="Save the date">
          <p className="bo-sdate__title">Save the Date</p>
          <PearlRevealCard date={revealDate} />
        </section>
      )}

      {/* ====================================================================
          RECORD 5 (#rec2443433753) — Countdown ("Ceremony")
          ==================================================================== */}
      <div id="rec2443433753" className="r t-rec">
        <div className="t396">
          <div className="t396__artboard">
            <div className="t396__carrier" />
            <div className="t396__filter" />

            <div
              className="t396__elem tn-elem bo-reveal"
              data-elem-id="1771277026942000001"
            >
              <div className="tn-atom">Ceremony</div>
            </div>

            <div
              className="t396__elem tn-elem bo-reveal-zoom"
              data-elem-id="1779543504626"
            >
              <div className="tn-atom">
                <img
                  className="tn-atom__img"
                  src={`${ASSET_BASE}/line-divider2.png`}
                  alt=""
                />
              </div>
            </div>

            <div
              className="t396__elem tn-elem bo-reveal"
              data-elem-id="1771277551711000001"
              style={{ transitionDelay: '0.2s' }}
            >
              <div className="tn-atom">
                <div id="countdownContainer">
                  <div className="time-block">
                    <div className="number">{countdown.days}</div>
                    <div className="label">Days</div>
                  </div>
                  <div className="separator">:</div>
                  <div className="time-block">
                    <div className="number">{countdown.hours}</div>
                    <div className="label">Hours</div>
                  </div>
                  <div className="separator">:</div>
                  <div className="time-block">
                    <div className="number">{countdown.minutes}</div>
                    <div className="label">Minutes</div>
                  </div>
                  <div className="separator">:</div>
                  <div className="time-block">
                    <div className="number">{countdown.seconds}</div>
                    <div className="label">Seconds</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ====================================================================
          ROAD MAP — every ceremony in date order on the gold spine
          ==================================================================== */}
      {ceremonies.length > 0 && (
        <section className="bo-road" aria-label="Wedding timeline">
          <h2 className="bo-section-title bo-reveal">Wedding Timeline</h2>
          <img className="bo-section-divider bo-reveal-zoom" src={`${ASSET_BASE}/line-divider2.png`} alt="" />
          <div className="bo-road__list" ref={timelineRecRef}>
            <span className="bo-road__spine" aria-hidden="true" />
            <img
              className="bo-road__flower"
              src={`${ASSET_BASE}/flower-decor.png`}
              alt=""
              aria-hidden="true"
              style={{
                top: `${(flowerOffset.p * 100).toFixed(2)}%`,
                transform: `translate(-50%, -50%) rotate(${flowerOffset.rot.toFixed(1)}deg)`,
              }}
            />
            <ol className="bo-road__rows">
              {ceremonies.map((ev, i) => (
                <li key={ev.id || i} className="bo-road__row">
                  <div className="bo-road__when bo-reveal-left" style={{ transitionDelay: `${i * 0.1}s` }}>
                    {ev.dateLabel && <span className="bo-road__date">{ev.dateLabel}</span>}
                    {ev.timeLabel && <span className="bo-road__time">{ev.timeLabel}</span>}
                  </div>
                  <img className="bo-road__node" src={`${ASSET_BASE}/timeline-diamond.png`} alt="" />
                  <div className="bo-road__what bo-reveal-right" style={{ transitionDelay: `${i * 0.1}s` }}>
                    {ev.shortName}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* ====================================================================
          CEREMONY DETAILS — one pearl frame per ceremony
          ==================================================================== */}
      {ceremonies.length > 0 && (
        <section className="bo-cer" aria-label="Ceremony details">
          <h2 className="bo-section-title bo-reveal">Ceremonies</h2>
          <img className="bo-section-divider bo-reveal-zoom" src={`${ASSET_BASE}/line-divider2.png`} alt="" />
          <div className="bo-cer__list">
            {ceremonies.map((ev, i) => (
              <article key={ev.id || i} className="bo-cer__card bo-reveal-zoom">
                <img
                  className="bo-cer__frame"
                  src={`${ASSET_BASE}/pearl-frame-ceremony.webp`}
                  alt=""
                  width={736}
                  height={1288}
                  loading="lazy"
                />
                <div className="bo-cer__content">
                  <h3 className="bo-cer__name">{ev.shortName}</h3>
                  {ev.formattedDate && (
                    <p className="bo-cer__date">
                      {ev.formattedDate}
                    </p>
                  )}
                  {ev.formattedTime && <p className="bo-cer__time">{ev.formattedTime}</p>}
                  <span className="bo-cer__rule" aria-hidden="true" />
                  <p className="bo-cer__venue">{ev.venueText}</p>
                  {ev.hasVenueLocation && (
                    <button
                      type="button"
                      className="bo-cer__map"
                      onClick={() => openMapsForVenue(ev.mapLink, ev.venueText)}
                    >
                      <MapPin size={14} aria-hidden="true" /> View on map
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Couple's photos — only when they added some (placeholders on the sample) */}
      <CoupleGallery
        photos={data.customGalleryImages}
        coupleLabel={`${heroFirst} & ${heroSecond}`}
        eyebrow="Cherished moments"
        className="bo-gallery"
      />

      {/* ====================================================================
          RSVP + THANK YOU — the same form and footer as Royal Sanctuary
          ==================================================================== */}
      <section className="bo-rsvp-band" id="rsvp" aria-label="RSVP">
        <div className="bo-rsvp-inner">
          <section id="rsvp-section" className={rs.rsvpSection}>
            {data.step === 'INVITE' ? (
              <>
                <div className={rs.sectionHeaderWrap}>
                  <span className={rs.sectionSubHead}>JOIN THE CELEBRATION</span>
                  <h2 className={rs.sectionTitle}>Confirm Your Presence</h2>
                  <p className={rs.sectionSubtitle}>Please let us know if you can join our celebration</p>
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
                              layoutId="bo-active-pill"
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
                      {data.nameError && <span className={rs.fieldErrorText}>Name is required</span>}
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
                      Kindly confirm your attendance by <strong>{data.formattedRsvpDeadline}</strong>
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
                  <button type="button" className={rs.actionBtn} onClick={data.handleResetAndInvite}>
                    Update my response
                  </button>
                )}
                {data.step === 'SUCCESS' && rsvpIsPreview && (
                  <p className="bo-rsvp-preview-note">(Preview — responses are recorded once the site is live.)</p>
                )}
              </div>
            )}
          </section>

          <div className={rs.ornamentDivider} aria-hidden="true">
            <div className={rs.ornamentLine} />
            <span>✦ ❦ ✦</span>
            <div className={rs.ornamentLine} />
          </div>

          <footer className={`${rs.websiteFooter} bo-rsvp-thanks`}>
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
                Your presence and blessings will make our celebration complete. We would be honoured to
                share this beautiful beginning with you.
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

/* ---------------------------------------------------------------------------
   Pearl reveal card: a cluster of pearls sits over the date on the card.
   Moving the mouse (or a finger) across them pushes them aside, they roll
   and bump into each other, and once most of the date is uncovered the
   rest roll away and the date glows.
   --------------------------------------------------------------------------- */
type RevealDateInfo = { weekday: string; day: string; monthYear: string; label: string };

/** Centre and size of the date area, as fractions of the card. */
const DATE_AREA = { cx: 0.474, cy: 0.455, w: 0.36, h: 0.27 };
/** Cells of pearl-sprites.webp (128px each): the golden pearl. */
const PEARL_SPRITES = [0];

function PearlRevealCard({ date }: { date: RevealDateInfo }) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!wrap || !canvas || !ctx) return;

    type Pearl = { x: number; y: number; vx: number; vy: number; r: number; tint: number; sprite: number };
    const sheet = new Image();
    sheet.src = `${ASSET_BASE}/pearl-sprites.webp`;
    sheet.onload = () => draw();
    let W = 0;
    let pearls: Pearl[] = [];
    let raf = 0;
    let running = false;
    let done = false;
    let clearing = 0;
    const pointer = { x: 0, y: 0, px: 0, py: 0, on: false };
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    // pearls are laid out in card fractions so a resize keeps them in place
    const seed = () => {
      const out: { fx: number; fy: number; fr: number; tint: number }[] = [];
      const ax = DATE_AREA.w * 0.66;
      const ay = DATE_AREA.h * 0.76;
      for (let tries = 0; tries < 9000 && out.length < 200; tries++) {
        const a = Math.random() * Math.PI * 2;
        const k = Math.sqrt(Math.random());
        const fx = DATE_AREA.cx + Math.cos(a) * ax * k;
        const fy = DATE_AREA.cy + Math.sin(a) * ay * k;
        const fr = 0.015 + Math.random() * 0.011;
        if (out.every((p) => Math.hypot(p.fx - fx, p.fy - fy) > (p.fr + fr) * 0.8)) {
          out.push({ fx, fy, fr, tint: Math.random() });
        }
      }
      return out;
    };
    const layout = seed();

    const resize = () => {
      const old = W;
      W = wrap.clientWidth;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(W * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!pearls.length) {
        pearls = layout.map((p) => ({
          x: p.fx * W,
          y: p.fy * W,
          vx: 0,
          vy: 0,
          r: p.fr * W,
          tint: p.tint,
          sprite: PEARL_SPRITES[Math.floor(p.tint * PEARL_SPRITES.length)],
        }));
      } else if (old) {
        const k = W / old;
        pearls.forEach((p) => { p.x *= k; p.y *= k; p.r *= k; });
      }
      draw();
    };

    const drawPearl = (p: Pearl) => {
      const { x, y, r } = p;
      // soft contact shadow on the card
      ctx.fillStyle = 'rgba(92, 62, 34, 0.2)';
      ctx.beginPath();
      ctx.ellipse(x + r * 0.2, y + r * 0.62, r * 0.9, r * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      if (sheet.complete && sheet.naturalWidth) {
        ctx.drawImage(sheet, p.sprite * 128, 0, 128, 128, x - r, y - r, r * 2, r * 2);
      } else {
        ctx.fillStyle = '#f3e6dc';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, W, W);
      // draw small pearls first so the big ones sit on top
      [...pearls].sort((a, b) => a.r - b.r).forEach(drawPearl);
    };

    // how much of the date area is still under pearls (0..1)
    const coverage = () => {
      const x0 = (DATE_AREA.cx - DATE_AREA.w * 0.42) * W;
      const y0 = (DATE_AREA.cy - DATE_AREA.h * 0.42) * W;
      const sw = DATE_AREA.w * 0.84 * W;
      const sh = DATE_AREA.h * 0.84 * W;
      let hit = 0;
      const N = 12;
      const M = 8;
      for (let i = 0; i < N; i++) {
        for (let j = 0; j < M; j++) {
          const sx = x0 + (sw * (i + 0.5)) / N;
          const sy = y0 + (sh * (j + 0.5)) / M;
          if (pearls.some((p) => (p.x - sx) ** 2 + (p.y - sy) ** 2 < p.r * p.r)) hit++;
        }
      }
      return hit / (N * M);
    };

    const step = () => {
      const pushR = W * 0.07;
      let moving = false;
      const ccx = DATE_AREA.cx * W;
      const ccy = DATE_AREA.cy * W;
      for (const p of pearls) {
        if (pointer.on) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const d = Math.hypot(dx, dy) || 0.001;
          const reach = pushR + p.r;
          if (d < reach) {
            const f = (1 - d / reach) * 1.6;
            p.vx += (dx / d) * f + (pointer.x - pointer.px) * 0.08;
            p.vy += (dy / d) * f + (pointer.y - pointer.py) * 0.08;
          }
        }
        if (clearing > 0) {
          const dx = p.x - ccx;
          const dy = p.y - ccy;
          const d = Math.hypot(dx, dy) || 0.001;
          if (d < W * 0.3) {
            p.vx += (dx / d) * 0.35;
            p.vy += (dy / d) * 0.35;
          }
        }
      }
      // pearls bump into each other
      for (let i = 0; i < pearls.length; i++) {
        const a = pearls[i];
        for (let j = i + 1; j < pearls.length; j++) {
          const b = pearls[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const min = a.r + b.r;
          const d2 = dx * dx + dy * dy;
          if (d2 < min * min && d2 > 0.0001) {
            const d = Math.sqrt(d2);
            const o = (min - d) / 2;
            const nx = dx / d;
            const ny = dy / d;
            a.x -= nx * o; a.y -= ny * o;
            b.x += nx * o; b.y += ny * o;
            const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
            if (rv < 0) {
              const imp = rv * 0.5;
              a.vx += nx * imp; a.vy += ny * imp;
              b.vx -= nx * imp; b.vy -= ny * imp;
            }
          }
        }
      }
      for (const p of pearls) {
        p.vx *= 0.88;
        p.vy *= 0.88;
        p.x += p.vx;
        p.y += p.vy;
        const lo = p.r + W * 0.02;
        const hi = W - p.r - W * 0.02;
        if (p.x < lo) { p.x = lo; p.vx *= -0.4; }
        if (p.x > hi) { p.x = hi; p.vx *= -0.4; }
        if (p.y < lo) { p.y = lo; p.vy *= -0.4; }
        if (p.y > hi) { p.y = hi; p.vy *= -0.4; }
        if (Math.abs(p.vx) + Math.abs(p.vy) > 0.03) moving = true;
      }
      pointer.px = pointer.x;
      pointer.py = pointer.y;
      if (clearing > 0) clearing--;
      draw();

      if (!done && coverage() < 0.3) {
        done = true;
        clearing = 50;
        setRevealed(true);
      }
      if (moving || pointer.on || clearing > 0) {
        raf = requestAnimationFrame(step);
      } else {
        running = false;
      }
    };

    const wake = () => {
      if (running) return;
      running = true;
      raf = requestAnimationFrame(step);
    };

    const toLocal = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * W };
    };
    const onMove = (e: PointerEvent) => {
      const q = toLocal(e);
      if (!pointer.on) { pointer.px = q.x; pointer.py = q.y; }
      pointer.x = q.x;
      pointer.y = q.y;
      pointer.on = true;
      wake();
    };
    const onLeave = () => { pointer.on = false; };
    const onDown = (e: PointerEvent) => {
      // a tap scatters the pearls around the touch point
      const q = toLocal(e);
      for (const p of pearls) {
        const dx = p.x - q.x;
        const dy = p.y - q.y;
        const d = Math.hypot(dx, dy) || 0.001;
        if (d < W * 0.16) {
          const f = (1 - d / (W * 0.16)) * 9;
          p.vx += (dx / d) * f;
          p.vy += (dy / d) * f;
        }
      }
      onMove(e);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointerleave', onLeave);
    canvas.addEventListener('pointerup', onLeave);
    canvas.addEventListener('pointercancel', onLeave);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('pointerup', onLeave);
      canvas.removeEventListener('pointercancel', onLeave);
    };
  }, []);

  return (
    <div className="bo-sdate__wrap">
      <div ref={wrapRef} className={`bo-sdate__card${revealed ? ' is-revealed' : ''}`}>
        <img
          className="bo-sdate__img"
          src={`${ASSET_BASE}/pearl-card-reveal.webp`}
          alt=""
          width={736}
          height={734}
          loading="lazy"
        />
        <div className="bo-sdate__date" aria-label={date.label}>
          <span className="bo-sdate__weekday">{date.weekday}</span>
          <span className="bo-sdate__day">{date.day}</span>
          <span className="bo-sdate__month">{date.monthYear}</span>
        </div>
        <canvas ref={canvasRef} className="bo-sdate__pearls" aria-hidden="true" />
      </div>
      <p className="bo-sdate__hint" aria-hidden={revealed}>
        {revealed ? 'We can\u2019t wait to celebrate with you' : 'Brush the pearls aside to reveal our date'}
      </p>
    </div>
  );
}
