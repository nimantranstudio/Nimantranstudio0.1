'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Heart, MapPin, Send } from 'lucide-react';
import type { WebsiteTemplateProps } from '../types';
import { openMapsForVenue, useWeddingTemplateData } from '../shared/useWeddingTemplateData';
import { sortEventsByDate } from '@/app/rsvp/[id]/components/EventCard';
import rs from '@/app/rsvp/[id]/rsvp.module.css';
import { parseWeddingDate } from '@/lib/format-date';
import { CoupleGallery } from '../shared/CoupleGallery';
import './midnight-velour.css';

const ASSET_BASE = '/website-templates/midnight-velour/assets';

// Little twinkles scattered around the save-the-date ring: [left %, top %, delay s].
const SDATE_TWINKLES: Array<[number, number, number]> = [
    [14, 30, 0], [22, 14, 1.4], [40, 6, 2.6], [66, 9, 0.8], [82, 22, 2.1], [88, 46, 0.3],
    [80, 70, 1.8], [62, 80, 2.9], [36, 80, 1.1], [16, 64, 2.4], [8, 46, 0.6], [72, 40, 3.2],
];

export default function MidnightVelourTemplate({
    wedding,
    isPreview = false,
}: WebsiteTemplateProps) {
    const data = useWeddingTemplateData(wedding, isPreview);
    const { brideName, groomName, brideFirst, primaryDateStr, events } = data;

    // ─── Field mapping: same sources & fallbacks as Royal Sanctuary / Modern Romance ───
    // Names from the details form, in "Creating Invite For" order (Wedding.brideFirst).
    const displayBride = brideName.split(' ')[0] || brideName;
    const displayGroom = groomName.split(' ')[0] || groomName;
    const coupleFirst = brideFirst ? displayBride : displayGroom;
    const coupleSecond = brideFirst ? displayGroom : displayBride;
    // Not a real wedding: keeps the template's sample map.
    const isDefaultSample = !wedding?.id || wedding.id === 'sample' || wedding.id === 'preview';

    // Wedding date as DD.MM.YYYY (empty when none is set).
    const formattedDateDot = useMemo(() => {
        const d = parseWeddingDate(primaryDateStr);
        if (!d) return '';
        const dd = String(d.getDate()).padStart(2, '0');
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        return `${dd}.${mm}.${d.getFullYear()}`;
    }, [primaryDateStr]);

    // Families: full names and parents as entered ("Mr. & Mrs." added to bare names).
    const familyBlocks = useMemo(() => {
        const bride = {
            key: 'bride',
            name: brideName,
            rel: 'Daughter of',
            parents: data.brideParentsFormatted || data.rawBrideParents || '',
        };
        const groom = {
            key: 'groom',
            name: groomName,
            rel: 'Son of',
            parents: data.groomParentsFormatted || data.rawGroomParents || '',
        };
        return brideFirst ? [bride, groom] : [groom, bride];
    }, [
        brideFirst,
        brideName,
        groomName,
        data.brideParentsFormatted,
        data.rawBrideParents,
        data.groomParentsFormatted,
        data.rawGroomParents,
    ]);

    // Ceremonies: every event the couple added, in date order.
    const ceremonies = useMemo(() => sortEventsByDate(events), [events]);

    // Save the date: the wedding date inside the gold ring (hidden when no date is set).
    const saveDate = useMemo(() => {
        const d = parseWeddingDate(primaryDateStr);
        if (!d) return null;
        return {
            weekday: d.toLocaleDateString('en-GB', { weekday: 'long' }),
            day: String(d.getDate()),
            monthYear: d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }),
        };
    }, [primaryDateStr]);

    // RSVP: preview / sample sites show the thank-you without saving anything.
    const rsvpIsPreview = isDefaultSample || isPreview;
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

    // Preloader & Golden Stage Curtain state
    const [preloaderFading, setPreloaderFading] = useState(false);
    const [preloaderHidden, setPreloaderHidden] = useState(false);
    const [curtainsOpen, setCurtainsOpen] = useState(false);
    const [curtainsRemoved, setCurtainsRemoved] = useState(false);
    const [dotCount, setDotCount] = useState(1);

    // Hide the page scrollbar while this design is shown (the page still
    // scrolls). Without it a bar shows down the side of the design previews.
    useEffect(() => {
        const html = document.documentElement;
        html.classList.add('mv-hide-scrollbar');
        return () => html.classList.remove('mv-hide-scrollbar');
    }, []);

    // Animate Loading... dots
    useEffect(() => {
        if (preloaderHidden) return;
        const interval = setInterval(() => {
            setDotCount((prev) => (prev >= 3 ? 1 : prev + 1));
        }, 500);
        return () => clearInterval(interval);
    }, [preloaderHidden]);

    // Trigger preloader fade and golden curtain opening sequence
    const triggerOpeningSequence = () => {
        if (preloaderFading) return;
        setPreloaderFading(true);
        setTimeout(() => {
            setPreloaderHidden(true);
        }, 600);
        setTimeout(() => {
            setCurtainsOpen(true);
        }, 1000);
        setTimeout(() => {
            setCurtainsRemoved(true);
        }, 4200);
    };

    useEffect(() => {
        const timer = setTimeout(() => {
            triggerOpeningSequence();
        }, 2200);
        return () => clearTimeout(timer);
    }, []);

    // Live Countdown Timer (#rec2225136933)
    const targetTimestamp = useMemo(
        () => parseWeddingDate(primaryDateStr, data.primaryTimeStr)?.getTime() ?? 0,
        [primaryDateStr, data.primaryTimeStr]
    );

    const [countdown, setCountdown] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

    useEffect(() => {
        const updateTimer = () => {
            const now = Date.now();
            const diff = Math.max(0, targetTimestamp - now);
            const days = Math.floor(diff / (1000 * 60 * 60 * 24));
            const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
            const minutes = Math.floor((diff / (1000 * 60)) % 60);
            const seconds = Math.floor((diff / 1000) % 60);
            setCountdown({ days, hours, minutes, seconds });
        };
        updateTimer();
        const id = setInterval(updateTimer, 1000);
        return () => clearInterval(id);
    }, [targetTimestamp]);

    // IntersectionObserver for scroll reveal animations (.mv-anim)
    const rootRef = useRef<HTMLDivElement | null>(null);
    useEffect(() => {
        const root = rootRef.current;
        if (!root) return;
        const elements = Array.from(root.querySelectorAll<HTMLElement>('.mv-anim'));
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        const el = entry.target as HTMLElement;
                        const delay = Number(el.dataset.delay || '0');
                        if (delay > 0) {
                            setTimeout(() => {
                                el.classList.add('is-visible');
                            }, delay);
                        } else {
                            el.classList.add('is-visible');
                        }
                        observer.unobserve(el);
                    }
                });
            },
            { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
        );

        elements.forEach((el) => observer.observe(el));
        return () => observer.disconnect();
    }, []);

    const scrollToInvitationCard = () => {
        const el = document.getElementById('mv-dear-section');
        if (el) {
            el.scrollIntoView({ behavior: 'smooth' });
        }
    };

    return (
        <div className="mv-root" ref={rootRef}>
            <div
                className="mv-page-bg"
                style={{ backgroundImage: `url(${ASSET_BASE}/page-bg.webp)` }}
                aria-hidden="true"
            />
            {/* ================================================================
                RECORD 10: PRELOADER & PARTING GOLDEN CURTAINS (#rec2225137013)
               ================================================================ */}
            {!preloaderHidden && (
                <div
                    className={`mv-preloader ${preloaderFading ? 'is-fading' : ''}`}
                    onClick={triggerOpeningSequence}
                    title="Click to enter"
                >
                    <img
                        src={`${ASSET_BASE}/preloader-logo.png`}
                        alt="Monogram"
                        className="mv-preloader-logo"
                    />
                    <div className="mv-preloader-text">
                        Loading
                        <span className="mv-preloader-dots">{'.'.repeat(dotCount)}</span>
                    </div>
                </div>
            )}

            {!curtainsRemoved && (
                <div className="mv-curtain-overlay" aria-hidden="true">
                    <div
                        className={`mv-curtain mv-left-curtain ${
                            curtainsOpen ? 'open-left' : ''
                        }`}
                    />
                    <div
                        className={`mv-curtain mv-right-curtain ${
                            curtainsOpen ? 'open-right' : ''
                        }`}
                    />
                </div>
            )}

            {/* ================================================================
                RECORD 1: HERO — starry floral arch (#rec2225136913)
               ================================================================ */}
            <section className="mv-record mv-rec-hero">
                <div className="mv-stage mv-rec-hero">
                    <div className="mv-hero-video-wrap">
                        <img
                            className="mv-hero-video"
                            src={`${ASSET_BASE}/hero-arch.webp`}
                            alt=""
                        />
                    </div>

                    <div className="mv-hero-top-gradient" />
                    <div className="mv-hero-bottom-gradient" />

                    <div
                        className="mv-hero-names mv-anim mv-anim-fadein"
                        data-delay="350"
                    >
                        {coupleFirst} &amp; {coupleSecond}
                    </div>

                    <div
                        className="mv-hero-date mv-anim mv-anim-fadein"
                        data-delay="350"
                    >
                        {formattedDateDot}
                    </div>

                    <div
                        className="mv-hero-scroll-text mv-anim mv-anim-fadein"
                        data-delay="350"
                        onClick={scrollToInvitationCard}
                    >
                        Scroll down
                    </div>

                    <div
                        className="mv-hero-scroll-arrow"
                        onClick={scrollToInvitationCard}
                        role="button"
                        aria-label="Scroll down"
                    >
                        <svg
                            role="presentation"
                            width="100%"
                            height="100%"
                            viewBox="0 0 25 16"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                        >
                            <path
                                d="M1.5 1.99997L12.5 13L23.5 1.99997"
                                stroke="#E2CD96"
                                strokeWidth="3"
                            />
                        </svg>
                    </div>
                </div>
            </section>

            {/* ================================================================
                RECORD 2: FAMILIES — the bride's and groom's parents
               ================================================================ */}
            <section id="mv-dear-section" className="mv-record mv-family">
                <div className="mv-family__card mv-anim mv-anim-fadeinup" data-delay="350">
                    <h2 className="mv-family__title">Together with their families</h2>
                    {familyBlocks.map((f, i) => (
                        <React.Fragment key={f.key}>
                            {i === 1 && <p className="mv-family__amp">&amp;</p>}
                            <div className="mv-family__person">
                                <h3 className="mv-family__name">{f.name}</h3>
                                {f.parents && (
                                    <>
                                        <p className="mv-family__rel">{f.rel}</p>
                                        <p className="mv-family__parents">{f.parents}</p>
                                    </>
                                )}
                            </div>
                        </React.Fragment>
                    ))}
                    <p className="mv-family__closing">
                        request the pleasure of your company to celebrate their wedding
                    </p>
                    {data.invitationMessage && (
                        <p className="mv-family__message">&ldquo;{data.invitationMessage}&rdquo;</p>
                    )}
                    <img
                        src={`${ASSET_BASE}/floral-dear.png`}
                        alt=""
                        className="mv-family__floral mv-anim mv-anim-fadeinleft"
                        data-delay="350"
                    />
                </div>
            </section>

            {/* ================================================================
                SAVE THE DATE — the wedding date inside the gold ring
               ================================================================ */}
            {saveDate && (
                <section className="mv-record mv-sdate" aria-label="Save the date">
                    <h2 className="mv-sdate__title mv-anim mv-anim-fadein" data-delay="200">
                        Save the Date
                    </h2>
                    <div className="mv-sdate__ring mv-anim mv-anim-fadein" data-delay="300">
                        <img
                            className="mv-sdate__img"
                            src={`${ASSET_BASE}/save-date-ring.webp`}
                            alt=""
                            width={736}
                            height={724}
                            loading="lazy"
                        />
                        {/* sparkles travelling around the ring, with a short trail */}
                        {[0, 1, 2, 3].map((k) => (
                            <span key={k} className={`mv-sdate__orbit mv-sdate__orbit--${k}`} aria-hidden="true">
                                <span className="mv-sdate__spark" />
                            </span>
                        ))}
                        {SDATE_TWINKLES.map(([x, y, d], k) => (
                            <span
                                key={`t${k}`}
                                className="mv-sdate__twinkle"
                                style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s` }}
                                aria-hidden="true"
                            />
                        ))}
                        <div className="mv-sdate__date">
                            <span className="mv-sdate__weekday">{saveDate.weekday}</span>
                            <span className="mv-sdate__day">{saveDate.day}</span>
                            <span className="mv-sdate__month">{saveDate.monthYear}</span>
                        </div>
                    </div>
                </section>
            )}

            {/* ================================================================
                RECORD 3: COUNTDOWN (#rec2225136933)
               ================================================================ */}
            <section className="mv-record mv-rec-countdown">
                <div className="mv-stage mv-rec-countdown">
                    <div
                        className="mv-countdown-title mv-anim mv-anim-fadein"
                        data-delay="300"
                    >
                        Let&apos;s enjoy this event in
                    </div>

                    <div
                        className="mv-countdown-box mv-anim mv-anim-fadein"
                        data-delay="300"
                    >
                        <div className="mv-countdown-unit">
                            <div className="mv-countdown-number">{countdown.days}</div>
                            <div className="mv-countdown-label">Days</div>
                        </div>
                        <div className="mv-countdown-colon">:</div>
                        <div className="mv-countdown-unit">
                            <div className="mv-countdown-number">{countdown.hours}</div>
                            <div className="mv-countdown-label">Hours</div>
                        </div>
                        <div className="mv-countdown-colon">:</div>
                        <div className="mv-countdown-unit">
                            <div className="mv-countdown-number">{countdown.minutes}</div>
                            <div className="mv-countdown-label">Minutes</div>
                        </div>
                        <div className="mv-countdown-colon">:</div>
                        <div className="mv-countdown-unit">
                            <div className="mv-countdown-number">{countdown.seconds}</div>
                            <div className="mv-countdown-label">Seconds</div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ================================================================
                RECORD 4: CEREMONIES — each event's details on the floral frame
               ================================================================ */}
            {ceremonies.length > 0 && (
                <section className="mv-record mv-cer" aria-label="Ceremonies">
                    <h2 className="mv-cer__heading mv-anim mv-anim-fadein" data-delay="200">
                        Event timeline
                    </h2>
                    <div className="mv-cer__list">
                        {ceremonies.map((ev, i) => (
                            <article
                                key={ev.id || i}
                                className="mv-cer__card mv-anim mv-anim-fadeinup"
                                data-delay="200"
                            >
                                <img
                                    className="mv-cer__frame"
                                    src={`${ASSET_BASE}/ceremony-frame.webp`}
                                    alt=""
                                    width={736}
                                    height={736}
                                    loading="lazy"
                                />
                                <div className="mv-cer__content">
                                    <h3 className="mv-cer__name">{ev.displayTitle}</h3>
                                    {ev.formattedDate && <p className="mv-cer__date">{ev.formattedDate}</p>}
                                    {ev.formattedTime && <p className="mv-cer__time">{ev.formattedTime}</p>}
                                    {ev.venueText && (
                                        <>
                                            <span className="mv-cer__rule" aria-hidden="true" />
                                            <p className="mv-cer__venue">{ev.venueText}</p>
                                        </>
                                    )}
                                    {ev.hasVenueLocation && (
                                        <button
                                            type="button"
                                            className="mv-cer__map"
                                            onClick={() => openMapsForVenue(ev.mapLink, ev.venueText)}
                                        >
                                            <MapPin size={13} aria-hidden="true" />
                                            View on map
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
                coupleLabel={`${coupleFirst} & ${coupleSecond}`}
                eyebrow="Moments under the stars"
                className="mv-gallery"
            />

            <section className="mv-rsvp-band" id="rsvp" aria-label="RSVP">
              <div className="mv-rsvp-inner">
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
                                    layoutId="mv-active-pill"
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
                        <p className="mv-rsvp-preview-note">(Preview — responses are recorded once the site is live.)</p>
                      )}
                    </div>
                  )}
                </section>
      
                <div className={rs.ornamentDivider} aria-hidden="true">
                  <div className={rs.ornamentLine} />
                  <span>✦ ❦ ✦</span>
                  <div className={rs.ornamentLine} />
                </div>
      
                <footer className={`${rs.websiteFooter} mv-rsvp-thanks`}>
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
