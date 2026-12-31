'use client';

export const dynamic = 'force-dynamic';

import { useWeddingStore } from '@/store/wedding-store';
import { Input } from '@/components/form/Input';
import { WebsitePhotosField } from '@/components/form/WebsitePhotosField';
import styles from './details.module.css';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, useEffect, Suspense } from 'react';
import clsx from 'clsx';
import { ChevronDown, Heart, ArrowUp, ArrowDown, Trash2, ExternalLink } from 'lucide-react';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { DEFAULT_EVENTS } from '@/lib/schemas/wedding-form';
import { motion, AnimatePresence } from 'framer-motion';
import { DEFAULT_TEMPLATE_ID, getWebsiteTemplate } from '@/website/templates/registry';
import { WebsiteDetailsPreview } from '@/website/components/WebsiteDetailsPreview';
import { payForWebsite } from '@/website/checkout';

// Motion variants for welcome popup transitions (animation-vocabulary / emil-design-eng / review-animations)
const overlayVariants = {
    hidden: { opacity: 0 },
    visible: { 
        opacity: 1, 
        transition: { duration: 0.3, ease: [0.23, 1, 0.32, 1] as const } 
    },
    exit: { 
        opacity: 0, 
        transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] as const } 
    }
};

const cardVariants = {
    hidden: { scale: 0.88, opacity: 0, y: 24 },
    visible: { 
        scale: 1, 
        opacity: 1, 
        y: 0, 
        transition: { 
            type: "spring" as const, 
            stiffness: 440,
            damping: 22,
            mass: 0.85,
            staggerChildren: 0.065,
            delayChildren: 0.08
        }
    },
    exit: { 
        scale: 0.95, 
        opacity: 0,
        y: -12,
        transition: { duration: 0.28, ease: [0.23, 1, 0.32, 1] as const } 
    }
};

const iconVariants = {
    hidden: { scale: 0.5, opacity: 0, rotate: -12 },
    visible: { 
        scale: 1, 
        opacity: 1, 
        rotate: 0,
        transition: { 
            type: "spring" as const, 
            stiffness: 500, 
            damping: 18,
            delay: 0.1
        }
    }
};

const itemVariants = {
    hidden: { y: 14, opacity: 0 },
    visible: { 
        y: 0, 
        opacity: 1, 
        transition: { 
            type: "spring" as const, 
            stiffness: 420, 
            damping: 24 
        }
    }
};


function DetailsContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const {
        formData,
        updateFormData,
        removeEvent,
        updateEvent,
        userPhone,
        setCheckoutComplete
    } = useWeddingStore();

    // Website journey (/websites → here → Razorpay → dashboard), set by
    // ?flow=website&template=<id>. The page previews the chosen website design
    // and "Publish and Pay" opens the payment window directly. The old card
    // flow is gone, so a link without a design falls back to the default one.
    const websiteTemplate =
        getWebsiteTemplate(searchParams.get('template')) ?? getWebsiteTemplate(DEFAULT_TEMPLATE_ID)!;

    // Studio Active Chapter State (1: Your Story, 2: The Wedding Ceremony, 3: Celebrate Every Moment, 4: Wedding Website & RSVP, 5: Photo Gallery)
    const [activeChapter, setActiveChapter] = useState<number>(1);
    
    // Focused field state for visual glows on preview
    const [focusedField, setFocusedField] = useState<string | null>(null);

    // Timeline Preview State
    const [activePreviewEventId, setActivePreviewEventId] = useState<string>('wedding');

    // Event Delete Confirmation State
    const [eventToDelete, setEventToDelete] = useState<{ id: string; name: string } | null>(null);

    // Welcome Overlay State
    const [showWelcomeOverlay, setShowWelcomeOverlay] = useState(false);
    const [isDetailsConfirmed, setIsDetailsConfirmed] = useState(false);
    // Website flow: idle → opening (creating the order) → publishing (paid, server finishing).
    const [publishState, setPublishState] = useState<'idle' | 'opening' | 'publishing'>('idle');
    const [publishError, setPublishError] = useState<string | null>(null);
    const dismissWelcomeOverlay = () => {
        setShowWelcomeOverlay(false);
        const newUrl = window.location.pathname;
        window.history.replaceState({}, '', newUrl);
    };

    useEffect(() => {
        if (searchParams.get('welcome') === 'true') {
            setShowWelcomeOverlay(true);
            
            // Smooth auto-dismiss after 2 seconds so user has time to read and enjoy the moment
            const timer = setTimeout(() => {
                dismissWelcomeOverlay();
            }, 2000);
            return () => {
                clearTimeout(timer);
            };
        }
    }, [searchParams]);

    // Website journey: the review checklist links straight to the chapter that needs attention.
    useEffect(() => {
        const chapter = Number(searchParams.get('chapter'));
        if (chapter >= 1 && chapter <= 5) setActiveChapter(chapter);
    }, [searchParams]);

    // Reorder Timeline events helper
    const moveEvent = (index: number, direction: 'up' | 'down') => {
        if (!formData.events) return;
        const newEvents = [...formData.events];
        const targetIndex = direction === 'up' ? index - 1 : index + 1;
        
        if (targetIndex < 0 || targetIndex >= newEvents.length) return;
        
        // Swap elements
        const temp = newEvents[index];
        newEvents[index] = newEvents[targetIndex];
        newEvents[targetIndex] = temp;

        updateFormData({ events: newEvents });
    };

    // Confirm and execute event deletion
    const handleConfirmDeleteEvent = () => {
        if (!eventToDelete) return;
        const deletedId = eventToDelete.id;
        removeEvent(deletedId);
        if (activePreviewEventId === deletedId) {
            setActivePreviewEventId('wedding');
        }
        setEventToDelete(null);
    };

    // Keyboard support: dismiss delete confirmation on Escape
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && eventToDelete) {
                setEventToDelete(null);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [eventToDelete]);

    // Standard ceremonies (Haldi, Mehendi, Sangeet, Reception) the couple has
    // deleted can be added back, in their usual place in the timeline.
    const missingDefaultEvents = DEFAULT_EVENTS.filter(
        (d) => !(formData.events || []).some((e) => e.id === d.id)
    );
    const restoreDefaultEvent = (id: string) => {
        const order = DEFAULT_EVENTS.map((d) => d.id);
        const restored = DEFAULT_EVENTS.find((d) => d.id === id);
        if (!restored) return;
        const events = [...(formData.events || [])];
        const myRank = order.indexOf(id);
        const insertAt = events.findIndex((e) => {
            const rank = order.indexOf(e.id);
            return rank !== -1 && rank > myRank;
        });
        if (insertAt === -1) events.push({ ...restored });
        else events.splice(insertAt, 0, { ...restored });
        updateFormData({ events });
        setActivePreviewEventId(id);
    };

    // Focus state listeners
    const handleFocus = (fieldName: string) => {
        setFocusedField(fieldName);
    };

    const handleBlur = () => {
        setFocusedField(null);
    };

    // Complete editing CTA
    const handleFinish = async () => {
        {
            // Opens Razorpay (UPI QR / apps) straight away. Once paid, the
            // server verifies it, saves the wedding, records Order + Payment,
            // publishes the WeddingWebsite and sends the WhatsApp link.
            if (publishState !== 'idle') return;
            setPublishError(null);
            setPublishState('opening');
            try {
                const result = await payForWebsite({
                    templateCode: websiteTemplate.id,
                    templateName: websiteTemplate.name,
                    formData: formData as any,
                    contact: formData.rsvpContact || userPhone,
                    onPaymentCaptured: () => setPublishState('publishing'),
                });
                if (result.status === 'dismissed') {
                    setPublishState('idle');
                    return;
                }
                setCheckoutComplete(result.weddingId, userPhone);
                router.push('/dashboard?welcome=true');
            } catch (err: any) {
                setPublishState('idle');
                setPublishError(err?.message || 'Something went wrong. Please try again.');
            }
        }
    };

    // "Who is the Bride?" vs "Who is the Groom?" form-field ordering only — purely
    // cosmetic. The card preview's primary/secondary ordering is InvitationCard's own
    // job (driven by the raw names below + invitationFor); it must not be duplicated
    // here by swapping which raw value is labeled "groom" vs "bride".
    const isBrideFirst = formData.invitationFor ? formData.invitationFor === 'bride' : formData.nameOrder === 'bride_first';

    return (
        <div className={styles.page}>
            <AnimatePresence>
                {showWelcomeOverlay && (
                    <motion.div
                        variants={overlayVariants}
                        initial="hidden"
                        animate="visible"
                        exit="exit"
                        className={styles.transitionOverlay}
                        style={{ zIndex: 10000 }}
                        onClick={dismissWelcomeOverlay}
                    >
                        <motion.div
                            variants={cardVariants}
                            className={styles.transitionContent}
                        >
                            {/* Golden Shine Beam - matching welcome popover */}
                            <motion.div
                                initial={{ x: '-150%', skewX: -30 }}
                                animate={{ x: '250%', skewX: -30 }}
                                transition={{
                                    repeat: Infinity,
                                    duration: 4,
                                    ease: [0.4, 0, 0.2, 1],
                                    repeatDelay: 1.5,
                                }}
                                className={styles.shineBeam}
                            />

                            <motion.div
                                variants={iconVariants}
                                className={styles.transitionIconWrapper}
                            >
                                <motion.div
                                    animate={{ y: [0, -6, 0], scale: [1, 1.06, 1] }}
                                    transition={{ repeat: Infinity, repeatType: "reverse", duration: 2.2, ease: [0.77, 0, 0.175, 1] }}
                                >
                                    <Heart className={styles.transitionHeartFilled} size={36} fill="#D4AF37" color="#D4AF37" />
                                </motion.div>
                            </motion.div>

                            <motion.h2
                                variants={itemVariants}
                                className={styles.transitionHeadline}
                            >
                                Great choice.
                            </motion.h2>

                            <motion.p
                                variants={itemVariants}
                                className={styles.transitionSupportingText}
                            >
                                Now let’s personalise your Nimantran.
                            </motion.p>

                            <motion.div
                                variants={itemVariants}
                                className={styles.reassuranceContainer}
                            >
                                <span className={styles.reassurancePrimary}>Setting up your wedding workspace…</span>
                                <span className={styles.reassuranceSecondary}>Everything will be ready in a moment.</span>
                            </motion.div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Event Delete Confirmation Modal (ui-ux-pro-max) */}
            <AnimatePresence>
                {eventToDelete && (
                    <motion.div 
                        className={styles.deleteModalOverlay}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                        onClick={() => setEventToDelete(null)}
                    >
                        <motion.div 
                            className={styles.deleteModalCard}
                            initial={{ scale: 0.94, opacity: 0, y: 14 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.96, opacity: 0, y: 8 }}
                            transition={{ type: "spring", bounce: 0.15, duration: 0.35 }}
                            onClick={(e) => e.stopPropagation()}
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="delete-event-modal-title"
                        >
                            <div className={styles.deleteIconWrapper}>
                                <Trash2 size={22} strokeWidth={2} />
                            </div>
                            <h3 id="delete-event-modal-title" className={styles.deleteModalTitle}>
                                Delete Event?
                            </h3>
                            <p className={styles.deleteModalText}>
                                Are you sure you want to delete <strong>&ldquo;{eventToDelete.name}&rdquo;</strong>? This event card and its schedule will be removed from your Nimantran.
                            </p>
                            <div className={styles.deleteModalActions}>
                                <button 
                                    type="button" 
                                    className={styles.deleteBtnConfirm}
                                    onClick={handleConfirmDeleteEvent}
                                >
                                    Yes, Delete Event
                                </button>
                                <button 
                                    type="button" 
                                    className={styles.deleteBtnCancel}
                                    onClick={() => setEventToDelete(null)}
                                >
                                    Cancel
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            <header className={styles.header}>
                <div className={styles.headerContainer}>
                    <Breadcrumbs
                        items={[
                            { label: 'Home', href: '/' },
                            { label: 'Wedding Websites', href: '/websites' },
                            { label: 'Wedding Details', active: true },
                        ]}
                    />

                </div>
            </header>

            <main className={styles.studioContainer}>
                {/* Live preview of the chosen website design */}
                <section className={styles.previewCol}>
                    <WebsiteDetailsPreview templateId={websiteTemplate.id} templateName={websiteTemplate.name} />
                </section>

                {/* Right Column Workspace (60%) */}
                <section className={styles.workspaceCol} style={{ position: 'relative' }}>
                    {/* CHAPTER 1: Your Story */}
                    <div className={clsx(
                        styles.chapter, 
                        activeChapter === 1 ? styles.chapterActive : styles.chapterCollapsed
                    )} onClick={() => activeChapter !== 1 && setActiveChapter(1)}>
                        
                        <div 
                            className={styles.chapterHeader}
                            onClick={(e) => {
                                if (activeChapter === 1) {
                                    e.stopPropagation();
                                    setActiveChapter(0);
                                }
                            }}
                        >
                            <div className={styles.chapterHeaderLeft}>
                                <div className={styles.chapterNumber}>1</div>
                                <h3 className={styles.chapterTitle}>Your Story</h3>
                            </div>
                            <ChevronDown size={18} className={styles.chapterToggleIcon} />
                        </div>

                        <AnimatePresence initial={false}>
                            {activeChapter === 1 && (
                                <motion.div
                                    key="body-1"
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    transition={{ type: "spring", bounce: 0, duration: 0.4 }}
                                    style={{ overflow: activeChapter === 1 ? 'visible' : 'hidden' }}
                                >
                                    <div className={styles.chapterBody}>
                                        <div className={styles.inviteForWrapper}>
                                            <label className={styles.studioLabel}>Creating Invite For</label>
                                            <div className={styles.segmentedControl} role="tablist" aria-label="Creating invite for">
                                                {(['bride', 'groom'] as const).map((side) => {
                                                    const isSelected = (formData.invitationFor || (isBrideFirst ? 'bride' : 'groom')) === side;
                                                    return (
                                                        <button
                                                            key={side}
                                                            type="button"
                                                            role="tab"
                                                            aria-selected={isSelected}
                                                            className={clsx(styles.segmentBtn, isSelected && styles.segmentBtnActive)}
                                                            onClick={() => updateFormData({
                                                                invitationFor: side,
                                                                nameOrder: side === 'bride' ? 'bride_first' : 'groom_first'
                                                            })}
                                                        >
                                                            {isSelected && (
                                                                <motion.div
                                                                    layoutId="activeInviteForIndicator"
                                                                    className={styles.segmentIndicator}
                                                                    transition={{ type: "spring", bounce: 0.12, duration: 0.35 }}
                                                                />
                                                            )}
                                                            <span className={styles.segmentLabel}>
                                                                {side === 'bride' ? 'Bride' : 'Groom'}
                                                            </span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>

                                        {isBrideFirst ? (
                                            <>
                                                <div className={clsx(styles.studioInputGroup, styles.split)}>
                                                    <div>
                                                        <label className={styles.studioLabel}>Who is the Bride?</label>
                                                        <Input
                                                            label="Bride's First Name"
                                                            hideLabel
                                                            value={formData.brideName}
                                                            onFocus={() => handleFocus('brideName')}
                                                            onBlur={handleBlur}
                                                            onChange={(e) => updateFormData({ brideName: e.target.value })}
                                                            placeholder="Bride Name"
                                                            maxLength={25}
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className={styles.studioLabel}>Bride's Parents</label>
                                                        <Input
                                                            label="Bride's Parents"
                                                            hideLabel
                                                            value={formData.brideParents || ''}
                                                            onFocus={() => handleFocus('brideParents')}
                                                            onBlur={handleBlur}
                                                            onChange={(e) => updateFormData({ brideParents: e.target.value })}
                                                            placeholder="e.g. Mr. & Mrs. Patel"
                                                        />
                                                    </div>
                                                </div>

                                                <div className={clsx(styles.studioInputGroup, styles.split)}>
                                                    <div>
                                                        <label className={styles.studioLabel}>Who is the Groom?</label>
                                                        <Input
                                                            label="Groom's First Name"
                                                            hideLabel
                                                            value={formData.groomName}
                                                            onFocus={() => handleFocus('groomName')}
                                                            onBlur={handleBlur}
                                                            onChange={(e) => updateFormData({ groomName: e.target.value })}
                                                            placeholder="Groom Name"
                                                            maxLength={25}
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className={styles.studioLabel}>Groom's Parents</label>
                                                        <Input
                                                            label="Groom's Parents"
                                                            hideLabel
                                                            value={formData.groomParents || ''}
                                                            onFocus={() => handleFocus('groomParents')}
                                                            onBlur={handleBlur}
                                                            onChange={(e) => updateFormData({ groomParents: e.target.value })}
                                                            placeholder="e.g. Mr. & Mrs. Sharma"
                                                        />
                                                    </div>
                                                </div>
                                            </>
                                        ) : (
                                            <>
                                                <div className={clsx(styles.studioInputGroup, styles.split)}>
                                                    <div>
                                                        <label className={styles.studioLabel}>Who is the Groom?</label>
                                                        <Input
                                                            label="Groom's First Name"
                                                            hideLabel
                                                            value={formData.groomName}
                                                            onFocus={() => handleFocus('groomName')}
                                                            onBlur={handleBlur}
                                                            onChange={(e) => updateFormData({ groomName: e.target.value })}
                                                            placeholder="Groom Name"
                                                            maxLength={25}
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className={styles.studioLabel}>Groom's Parents</label>
                                                        <Input
                                                            label="Groom's Parents"
                                                            hideLabel
                                                            value={formData.groomParents || ''}
                                                            onFocus={() => handleFocus('groomParents')}
                                                            onBlur={handleBlur}
                                                            onChange={(e) => updateFormData({ groomParents: e.target.value })}
                                                            placeholder="e.g. Mr. & Mrs. Sharma"
                                                        />
                                                    </div>
                                                </div>

                                                <div className={clsx(styles.studioInputGroup, styles.split)}>
                                                    <div>
                                                        <label className={styles.studioLabel}>Who is the Bride?</label>
                                                        <Input
                                                            label="Bride's First Name"
                                                            hideLabel
                                                            value={formData.brideName}
                                                            onFocus={() => handleFocus('brideName')}
                                                            onBlur={handleBlur}
                                                            onChange={(e) => updateFormData({ brideName: e.target.value })}
                                                            placeholder="Bride Name"
                                                            maxLength={25}
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className={styles.studioLabel}>Bride's Parents</label>
                                                        <Input
                                                            label="Bride's Parents"
                                                            hideLabel
                                                            value={formData.brideParents || ''}
                                                            onFocus={() => handleFocus('brideParents')}
                                                            onBlur={handleBlur}
                                                            onChange={(e) => updateFormData({ brideParents: e.target.value })}
                                                            placeholder="e.g. Mr. & Mrs. Patel"
                                                        />
                                                    </div>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    {/* CHAPTER 2: The Wedding Ceremony */}
                    <div className={clsx(
                        styles.chapter, 
                        activeChapter === 2 ? styles.chapterActive : styles.chapterCollapsed
                    )} onClick={() => activeChapter !== 2 && setActiveChapter(2)}>
                        
                        <div 
                            className={styles.chapterHeader}
                            onClick={(e) => {
                                if (activeChapter === 2) {
                                    e.stopPropagation();
                                    setActiveChapter(0);
                                }
                            }}
                        >
                            <div className={styles.chapterHeaderLeft}>
                                <div className={styles.chapterNumber}>2</div>
                                <h3 className={styles.chapterTitle}>The Wedding Ceremony</h3>
                            </div>
                            <ChevronDown size={18} className={styles.chapterToggleIcon} />
                        </div>

                        <AnimatePresence initial={false}>
                            {activeChapter === 2 && (
                                <motion.div
                                    key="body-2"
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    transition={{ type: "spring", bounce: 0, duration: 0.4 }}
                                    style={{ overflow: activeChapter === 2 ? 'visible' : 'hidden' }}
                                >
                                    <div className={styles.chapterBody}>
                                        <div className={clsx(styles.studioInputGroup, styles.split)}>
                                            <div>
                                                <label className={styles.studioLabel}>When is the Ceremony?</label>
                                                <Input
                                                    label="Primary Date"
                                                    hideLabel
                                                    type="date"
                                                    value={formData.primaryDate || ''}
                                                    onFocus={() => handleFocus('primaryDate')}
                                                    onBlur={handleBlur}
                                                    onChange={(e) => updateFormData({ primaryDate: e.target.value })}
                                                />
                                            </div>
                                            <div>
                                                <label className={styles.studioLabel}>At what time?</label>
                                                <Input
                                                    label="Primary Time"
                                                    hideLabel
                                                    type="time"
                                                    value={formData.primaryTime || ''}
                                                    onFocus={() => handleFocus('primaryTime')}
                                                    onBlur={handleBlur}
                                                    onChange={(e) => updateFormData({ primaryTime: e.target.value })}
                                                />
                                            </div>
                                        </div>

                                        <div className={styles.studioInputGroup}>
                                            <label className={styles.studioLabel}>Where is everyone gathering?</label>
                                            <Input
                                                label="Venue"
                                                hideLabel
                                                type="textarea"
                                                className={styles.studioTextarea}
                                                value={formData.defaultVenueName || ''}
                                                onFocus={() => handleFocus('defaultVenueName')}
                                                onBlur={handleBlur}
                                                onChange={(e) => updateFormData({ defaultVenueName: e.target.value })}
                                                placeholder="e.g. The Taj Palace, Mumbai"
                                            />
                                        </div>

                                        <div className={styles.mapsAutocompleteWrapper}>
                                            <div className={styles.mapsHeaderRow}>
                                                <label className={styles.studioLabel}>Google Maps Link</label>
                                                <a 
                                                    href="https://www.google.com/maps" 
                                                    target="_blank" 
                                                    className={styles.mapsLinkHelper}
                                                    rel="noopener noreferrer"
                                                >
                                                    Find on Maps <ExternalLink size={10} style={{ display: 'inline', marginLeft: '2px' }} />
                                                </a>
                                            </div>
                                            <Input
                                                label="Maps Link"
                                                hideLabel
                                                value={formData.primaryMapLink || ''}
                                                onFocus={() => handleFocus('primaryMapLink')}
                                                onBlur={handleBlur}
                                                onChange={(e) => updateFormData({ primaryMapLink: e.target.value })}
                                                placeholder="e.g. https://maps.google.com/..."
                                                helperText="Guests can tap this on their phone to navigate directly to the venue."
                                            />
                                        </div>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    {/* CHAPTER 3: Celebrate Every Moment */}
                    <div className={clsx(
                        styles.chapter, 
                        activeChapter === 3 ? styles.chapterActive : styles.chapterCollapsed
                    )} onClick={() => {
                        if (activeChapter !== 3) {
                            setActiveChapter(3);
                            if (formData.events && formData.events.length > 0) {
                                const eventExists = formData.events.some(e => e.id === activePreviewEventId);
                                if (!eventExists) {
                                    setActivePreviewEventId(formData.events[0].id);
                                }
                            }
                        }
                    }}>
                        
                        <div 
                            className={styles.chapterHeader}
                            onClick={(e) => {
                                if (activeChapter === 3) {
                                    e.stopPropagation();
                                    setActiveChapter(0);
                                }
                            }}
                        >
                            <div className={styles.chapterHeaderLeft}>
                                <div className={styles.chapterNumber}>3</div>
                                <h3 className={styles.chapterTitle}>Celebrate Every Moment</h3>
                            </div>
                            <ChevronDown size={18} className={styles.chapterToggleIcon} />
                        </div>

                        <AnimatePresence initial={false}>
                            {activeChapter === 3 && (
                                <motion.div
                                    key="body-3"
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    transition={{ type: "spring", bounce: 0, duration: 0.4 }}
                                    style={{ overflow: activeChapter === 3 ? 'visible' : 'hidden' }}
                                >
                                    <div className={styles.chapterBody}>
                                        <div className={styles.timelineBuilder}>
                                            {(formData.events || []).map((event, index) => {
                                                const isWeddingVenue = Boolean(
                                                    formData.defaultVenueName?.trim() && 
                                                    event.venue?.trim().toLowerCase() === formData.defaultVenueName?.trim().toLowerCase()
                                                );

                                                return (
                                                <div
                                                    className={clsx(
                                                        styles.timelineCard,
                                                        (focusedField === event.id || activePreviewEventId === event.id) && styles.timelineCardActive
                                                    )}
                                                    key={event.id}
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setActivePreviewEventId(event.id);
                                                    }}
                                                >
                                                    <div className={styles.timelineCardHeader}>
                                                        <div className={styles.timelineCardTitle}>{event.name}</div>
                                                        <div className={styles.timelineCardControls}>
                                                            <button 
                                                                className={styles.timelineBtn}
                                                                onClick={() => moveEvent(index, 'up')}
                                                                disabled={index === 0}
                                                                title="Move Up"
                                                            >
                                                                <ArrowUp size={14} />
                                                            </button>
                                                            <button 
                                                                className={styles.timelineBtn}
                                                                onClick={() => moveEvent(index, 'down')}
                                                                disabled={index === (formData.events || []).length - 1}
                                                                title="Move Down"
                                                            >
                                                                <ArrowDown size={14} />
                                                            </button>
                                                            <button 
                                                                type="button"
                                                                className={styles.timelineDeleteBtn}
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    setEventToDelete({
                                                                        id: event.id,
                                                                        name: event.name || `Event #${index + 1}`
                                                                    });
                                                                }}
                                                                title="Delete Event"
                                                            >
                                                                <Trash2 size={14} />
                                                            </button>
                                                        </div>
                                                    </div>

                                                    <div className={clsx(styles.studioInputGroup, styles.split)}>
                                                        <div>
                                                            <label className={styles.studioLabel}>Date</label>
                                                            <Input
                                                                label="Date"
                                                                hideLabel
                                                                type="date"
                                                                value={event.date || ''}
                                                                onFocus={() => { handleFocus(event.id); setActivePreviewEventId(event.id); }}
                                                                onBlur={handleBlur}
                                                                onChange={(e) => updateEvent(event.id, { date: e.target.value })}
                                                            />
                                                        </div>
                                                        <div>
                                                            <label className={styles.studioLabel}>Time</label>
                                                            <Input
                                                                label="Time"
                                                                hideLabel
                                                                type="time"
                                                                value={event.time || ''}
                                                                onFocus={() => { handleFocus(event.id); setActivePreviewEventId(event.id); }}
                                                                onBlur={handleBlur}
                                                                onChange={(e) => updateEvent(event.id, { time: e.target.value })}
                                                            />
                                                        </div>
                                                    </div>

                                                    <div className={styles.venueInputGroup}>
                                                        <label className={styles.studioLabel}>Venue</label>
                                                        <div className={styles.inlineAddressWrapper}>
                                                            <input
                                                                type="text"
                                                                id={`venue-${event.id}`}
                                                                className={clsx(
                                                                    styles.inlineAddressInput,
                                                                    focusedField === event.id && styles.inlineAddressInputFocused
                                                                )}
                                                                value={event.venue || ''}
                                                                placeholder={formData.defaultVenueName ? `e.g. ${formData.defaultVenueName}` : "e.g. The Taj Palace, Mumbai"}
                                                                onFocus={() => { handleFocus(event.id); setActivePreviewEventId(event.id); }}
                                                                onBlur={handleBlur}
                                                                onChange={(e) => updateEvent(event.id, { venue: e.target.value, isCustomVenue: !!e.target.value })}
                                                            />
                                                            <button
                                                                type="button"
                                                                className={clsx(
                                                                    styles.inlineSameAsAboveBtn,
                                                                    isWeddingVenue && styles.inlineSameAsAboveBtnActive
                                                                )}
                                                                onClick={() => {
                                                                    if (formData.defaultVenueName?.trim()) {
                                                                        updateEvent(event.id, {
                                                                            venue: formData.defaultVenueName,
                                                                            isCustomVenue: true,
                                                                            mapLink: formData.primaryMapLink || event.mapLink || ''
                                                                        });
                                                                    } else {
                                                                        const prevEvent = (formData.events || [])
                                                                            .slice(0, index)
                                                                            .reverse()
                                                                            .find(e => e.venue?.trim());

                                                                        if (prevEvent?.venue?.trim()) {
                                                                            updateEvent(event.id, {
                                                                                venue: prevEvent.venue,
                                                                                isCustomVenue: true,
                                                                                mapLink: prevEvent.mapLink || event.mapLink || ''
                                                                            });
                                                                        } else {
                                                                            setActiveChapter(2);
                                                                            setTimeout(() => handleFocus('defaultVenueName'), 150);
                                                                        }
                                                                    }
                                                                }}
                                                                title={
                                                                    isWeddingVenue 
                                                                        ? "Address matches Wedding Ceremony" 
                                                                        : formData.defaultVenueName?.trim()
                                                                        ? `Copy Wedding Address: ${formData.defaultVenueName}`
                                                                        : "Use Wedding Ceremony address (Add in Chapter 2)"
                                                                }
                                                            >
                                                                Same as above
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                                );
                                            })}
                                        </div>

                                        {missingDefaultEvents.length > 0 && (
                                            <div className={styles.restoreEvents}>
                                                <span className={styles.restoreEventsLabel}>Add a ceremony back</span>
                                                <div className={styles.restoreEventsList}>
                                                    {missingDefaultEvents.map((d) => (
                                                        <button
                                                            key={d.id}
                                                            type="button"
                                                            className={styles.restoreEventBtn}
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                restoreDefaultEvent(d.id);
                                                            }}
                                                        >
                                                            + {d.name}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    {/* CHAPTER 4: Wedding Website & RSVP */}
                    <div className={clsx(
                        styles.chapter, 
                        activeChapter === 4 ? styles.chapterActive : styles.chapterCollapsed
                    )} onClick={() => activeChapter !== 4 && setActiveChapter(4)}>
                        
                        <div 
                            className={styles.chapterHeader}
                            onClick={(e) => {
                                if (activeChapter === 4) {
                                    e.stopPropagation();
                                    setActiveChapter(0);
                                }
                            }}
                        >
                            <div className={styles.chapterHeaderLeft}>
                                <div className={styles.chapterNumber}>4</div>
                                <h3 className={styles.chapterTitle}>Wedding Website &amp; RSVP</h3>
                            </div>
                            <ChevronDown size={18} className={styles.chapterToggleIcon} />
                        </div>

                        <AnimatePresence initial={false}>
                            {activeChapter === 4 && (
                                <motion.div
                                    key="body-4"
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    transition={{ type: "spring", bounce: 0, duration: 0.4 }}
                                    style={{ overflow: activeChapter === 4 ? 'visible' : 'hidden' }}
                                >
                                    <div className={styles.chapterBody}>
                                        <div className={clsx(styles.studioInputGroup, styles.split)}>
                                            <div>
                                                <label className={styles.studioLabel}>Invitation Type</label>
                                                <select
                                                    className={styles.studioSelect}
                                                    value={formData.eventType || 'Wedding'}
                                                    onChange={(e) => {
                                                        const val = e.target.value;
                                                        updateFormData({ eventType: val });
                                                    }}
                                                >
                                                    <option value="Wedding">Wedding Ceremony</option>
                                                </select>
                                            </div>
                                            <div>
                                                <label className={styles.studioLabel}>RSVP Deadline Date</label>
                                                <Input
                                                    label="RSVP Deadline"
                                                    hideLabel
                                                    type="date"
                                                    value={formData.rsvpDeadline || ''}
                                                    onFocus={() => handleFocus('rsvpDeadline')}
                                                    onBlur={handleBlur}
                                                    onChange={(e) => updateFormData({ rsvpDeadline: e.target.value })}
                                                />
                                            </div>
                                        </div>

                                        <div className={styles.studioInputGroup}>
                                            <label className={styles.studioLabel}>Write a note guests will remember</label>
                                            <Input
                                                label="Welcome Message"
                                                hideLabel
                                                type="textarea"
                                                className={styles.studioTextarea}
                                                value={formData.invitationMessage || ''}
                                                onFocus={() => handleFocus('invitationMessage')}
                                                onBlur={handleBlur}
                                                placeholder="Ex: We can't wait to celebrate our special day with our dearest friends and family!"
                                                onChange={(e) => updateFormData({ invitationMessage: e.target.value })}
                                            />
                                        </div>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    {/* CHAPTER 5: Photo Gallery */}
                    <div className={clsx(
                        styles.chapter,
                        activeChapter === 5 ? styles.chapterActive : styles.chapterCollapsed
                    )} onClick={() => activeChapter !== 5 && setActiveChapter(5)}>

                        <div
                            className={styles.chapterHeader}
                            onClick={(e) => {
                                if (activeChapter === 5) {
                                    e.stopPropagation();
                                    setActiveChapter(0);
                                }
                            }}
                        >
                            <div className={styles.chapterHeaderLeft}>
                                <div className={styles.chapterNumber}>5</div>
                                <h3 className={styles.chapterTitle}>Photo Gallery</h3>
                            </div>
                            <ChevronDown size={18} className={styles.chapterToggleIcon} />
                        </div>

                        <AnimatePresence initial={false}>
                            {activeChapter === 5 && (
                                <motion.div
                                    key="body-5"
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    transition={{ type: "spring", bounce: 0, duration: 0.4 }}
                                    style={{ overflow: activeChapter === 5 ? 'visible' : 'hidden' }}
                                >
                                    <div className={styles.chapterBody}>
                                        <WebsitePhotosField
                                            showGallery={!!formData.showGallery}
                                            photos={formData.galleryImages || []}
                                            onChange={(next) => updateFormData(next)}
                                        />
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    {/* Final Unveiling Action Card */}
                    <div className={styles.actionCard}>
                        <h4 className={styles.actionHeadline}>
                            Publish your wedding website.
                        </h4>
                        <p className={styles.actionSubtext}>
                            Pay once and your website goes live, with its own link to share with guests on WhatsApp.
                        </p>

                        <div className={styles.actionGroup}>
                            <label className={styles.confirmationCheckboxRow}>
                                <input 
                                    type="checkbox"
                                    className={styles.confirmationInput}
                                    checked={isDetailsConfirmed}
                                    onChange={(e) => setIsDetailsConfirmed(e.target.checked)}
                                />
                                <span className={styles.confirmationLabelText}>
                                    Please review all your details for accuracy and spelling before generating.
                                </span>
                            </label>

                            <div className={styles.actionButtonRow}>
                                <button 
                                    className={styles.actionBtnPrimary} 
                                    onClick={handleFinish}
                                    disabled={publishState !== 'idle'}
                                    aria-busy={publishState !== 'idle' || undefined}
                                >
                                    {publishState === 'opening'
                                        ? 'Opening secure payment…'
                                        : publishState === 'publishing'
                                            ? 'Publishing your website…'
                                            : `Publish and Pay · ₹${websiteTemplate.price}`}
                                </button>
                            </div>
                            {publishError && (
                                <p role="alert" style={{ color: '#A1322B', fontSize: '0.95rem', textAlign: 'center', margin: 0 }}>
                                    {publishError}
                                </p>
                            )}
                        </div>
                    </div>
                </section>
            </main>
        </div>
    );
}

export default function DetailsPage() {
    return (
        <Suspense fallback={<div style={{ minHeight: '100vh', backgroundColor: '#FDFBF7' }} />}>
            <DetailsContent />
        </Suspense>
    );
}
