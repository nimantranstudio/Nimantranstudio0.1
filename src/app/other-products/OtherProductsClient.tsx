'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { 
  ChevronDown, 
  ArrowRight, 
  Sparkles, 
  Download, 
  ShieldCheck, 
  FileSpreadsheet
} from 'lucide-react';
import styles from './other-products.module.css';


interface FaqItem {
  question: string;
  answer: string;
}

const FAQS: FaqItem[] = [
  {
    question: 'What language is the book in?',
    answer: 'Simple English with Hindi and Hinglish touches. Many message templates are in Hinglish, with some in Hindi (Devanagari).',
  },
  {
    question: 'Our wedding is very soon. Will it still help?',
    answer: 'Yes. Chapter 13 is a 30-day fast-track plan, and the countdown sheet works from any wedding date.',
  },
  {
    question: 'Do I need Excel?',
    answer: 'The planner works in Microsoft Excel and in Google Sheets (upload it to Google Drive). The eBook is a PDF and EPUB for any phone or computer.',
  },
  {
    question: 'Will this guarantee we stay within budget?',
    answer: 'No book can guarantee costs. It gives you a clear system, checklists and scripts; results depend on your choices, city, season and vendors. All prices in the book are examples.',
  },
  {
    question: 'Is it for a particular community?',
    answer: 'It is written for Indian weddings in general. The budget, guest, vendor and countdown systems work for any community.',
  },
  {
    question: 'When does the offer end?',
    answer: 'The Deepawali offer ends on 15 November 2026.',
  },
];

const CHARTS = [
  {
    src: '/images/other-products/shaadi-chart-1-Dg6_OBj5.jpg',
    title: 'Planned vs booked vs paid',
    desc: 'Spot an over-budget category before you book more.',
    alt: 'Planned vs booked vs paid chart from the Shaadi Planner dashboard (sample data)',
  },
  {
    src: '/images/other-products/shaadi-chart-2-ByOTckz8.jpg',
    title: 'Where the money goes',
    desc: "See each category's share of the booked total.",
    alt: 'Where the money goes chart from the Shaadi Planner dashboard (sample data)',
  },
  {
    src: '/images/other-products/shaadi-chart-3-CLOLTx6I.jpg',
    title: 'Payments by month',
    desc: 'Know how much leaves your account, month by month.',
    alt: 'Payments by month chart from the Shaadi Planner dashboard (sample data)',
  },
  {
    src: '/images/other-products/shaadi-chart-4-uHRHlXb9.jpg',
    title: 'RSVP status',
    desc: 'Yes, maybe, no and no reply, counted in people.',
    alt: 'RSVP status chart from the Shaadi Planner dashboard (sample data)',
  },
  {
    src: '/images/other-products/shaadi-chart-5-CTxTayxQ.jpg',
    title: 'Headcount per function',
    desc: 'Confirmed vs estimated guests for every function.',
    alt: 'Headcount per function chart from the Shaadi Planner dashboard (sample data)',
  },
  {
    src: '/images/other-products/shaadi-chart-6-g9AZl1r_.jpg',
    title: 'Countdown progress',
    desc: 'Tasks done, in progress and still to do.',
    alt: 'Countdown progress chart from the Shaadi Planner dashboard (sample data)',
  },
];

const DASH_PILLS = [
  'Dashboard with charts',
  'Budget',
  'Savings goals',
  'Payments log',
  'Guest list & RSVPs',
  'Vendors',
  'Shagun register',
  '90-day countdown',
  'Run sheet',
];

export default function OtherProductsClient() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const toggleFaq = (idx: number) => {
    setOpenFaq((prev) => (prev === idx ? null : idx));
  };

  return (
    <div className={styles.pageWrapper}>
      {/* Top Festive Announcement */}
      <aside className={styles.offerStrip} aria-label="Limited Time Offer">
        <div className={styles.offerStripInner}>
          <span className={styles.offerPill}>
            <Sparkles size={13} /> Deepawali Special
          </span>
          <span>Wedding Season 90-Day Planner Kit available at exclusive festival prices</span>
          <Link href="#pricing" className={styles.offerStripLink}>
            Deepawali offer →
          </Link>
        </div>
      </aside>

      {/* Hero Section */}
      <section className={styles.heroSection}>
        <div className={styles.container}>
          <div className={styles.heroGrid}>
            <div>
              <div className={styles.heroTag}>
                <span>🪔</span> Deepawali offer · Wedding season planner
              </div>
              <h1 className={styles.heroTitle}>
                Plan your family&apos;s wedding in 90 days,{' '}
                <span className={styles.goldHighlight}>within budget.</span>
              </h1>
              <p className={styles.heroSubtitle}>
                Tension-Free Shaadi: without loans, guest-list fights or vendor cheating.
              </p>
              <p className={styles.heroDesc}>
                A step-by-step eBook plus a ready Excel / Google Sheets planner for your budget, guests, vendors, shagun and countdown. Wedding in 30 days? The fast-track plan is inside.
              </p>

              <div className={styles.heroCtaGroup}>
                <button
                  type="button"
                  className={styles.ctaBtnPrimary}
                >
                  Get the Complete Kit @ ₹499 <ArrowRight size={18} />
                </button>
                <p className={styles.heroSecondaryText}>
                  or{' '}
                  <span className={styles.linkAccent}>
                    get the eBook only for ₹299
                  </span>{' '}
                  · Instant download
                </p>
              </div>

              <div className={styles.heroTrustBadges}>
                <div className={styles.trustBadgeItem}>
                  <Download size={16} color="#C8A951" /> Instant Digital Access
                </div>
                <div className={styles.trustBadgeItem}>
                  <FileSpreadsheet size={16} color="#C8A951" /> Excel &amp; Google Sheets
                </div>
                <div className={styles.trustBadgeItem}>
                  <ShieldCheck size={16} color="#C8A951" /> 100% Verified System
                </div>
              </div>
            </div>

            {/* Hero Image */}
            <div className={styles.heroImageFrame}>
              <Image
                src="/images/other-products/shaadi-hero-e2TdFJKl.jpg"
                alt="Tension-Free Shaadi eBook with the planner dashboard, marigold garlands and glowing diyas"
                width={600}
                height={800}
                priority
                className={styles.heroImage}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Sound Familiar? (Pain Points) */}
      <section className={styles.painSection}>
        <div className={styles.container}>
          <div className={styles.painGrid}>
            <div>
              <p className={styles.sectionEyebrow}>Common Shaadi Chaos</p>
              <h2 className={styles.sectionTitle}>Sound familiar?</h2>
              
              <div className={styles.painList}>
                <div className={styles.painCard}>
                  <span className={styles.goldDot} aria-hidden="true" />
                  <span className={styles.painCardText}>
                    “Budget itna tha, ho gaya itna?” Small extras keep adding up
                  </span>
                </div>
                <div className={styles.painCard}>
                  <span className={styles.goldDot} aria-hidden="true" />
                  <span className={styles.painCardText}>
                    Every relative adds “just a few” names to the guest list
                  </span>
                </div>
                <div className={styles.painCard}>
                  <span className={styles.goldDot} aria-hidden="true" />
                  <span className={styles.painCardText}>
                    Advance paid, and now the vendor doesn&apos;t pick up the phone
                  </span>
                </div>
                <div className={styles.painCard}>
                  <span className={styles.goldDot} aria-hidden="true" />
                  <span className={styles.painCardText}>
                    Everything is left for the last week, and nobody sleeps
                  </span>
                </div>
              </div>

              <div className={styles.statHighlightBox}>
                <p className={styles.statHighlightText}>
                  The average Indian wedding cost about ₹39.5 lakh in 2025 and costs rose about 8% in a year (WedMeGood). What saves families money is not luck. It is a written plan.
                </p>
                <p className={styles.statSubtext}>
                  Gain absolute clarity from day one with structured checkpoints.
                </p>
              </div>
            </div>

            <figure>
              <div className={styles.laptopMockupFrame}>
                <Image
                  src="/images/other-products/shaadi-laptop-B-zDAFex.jpg"
                  alt="The Shaadi Planner dashboard on a laptop: total budget, booked and paid tiles with budget charts (sample data)"
                  width={800}
                  height={550}
                  loading="lazy"
                  className={styles.laptopImage}
                />
              </div>
              <figcaption className={styles.laptopCaption}>
                Your whole wedding budget on one screen
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* What's Inside: 15 Chapters in 4 Parts */}
      <section className={styles.curriculumSection}>
        <div className={styles.container}>
          <div className={styles.curriculumHeader}>
            <p className={styles.curriculumEyebrow}>Comprehensive Blueprints</p>
            <h2 className={styles.curriculumTitle}>
              What&apos;s inside: 15 chapters in 4 parts
            </h2>
          </div>

          <div className={styles.partsGrid}>
            <div className={styles.partCard}>
              <span className={styles.partBadge}>PART 01</span>
              <h3 className={styles.partTitle}>Money without tension</h3>
              <p className={styles.partDesc}>
                A real-number budget with a 10% buffer, the hidden-cost checklist (GST, overtime, generator), funding without a loan, and smart jewellery and outfit choices.
              </p>
            </div>

            <div className={styles.partCard}>
              <span className={styles.partBadge}>PART 02</span>
              <h3 className={styles.partTitle}>Family without fights</h3>
              <p className={styles.partDesc}>
                Fair guest quotas and A/B/C lists, clear decision owners with calm scripts, a shagun register, and a legal, polite no to dowry.
              </p>
            </div>

            <div className={styles.partCard}>
              <span className={styles.partBadge}>PART 03</span>
              <h3 className={styles.partTitle}>Vendors without cheating</h3>
              <p className={styles.partDesc}>
                Venue checks, a 6-point vendor check, one-page agreements, staged payments, refunds, and WhatsApp RSVPs for a real headcount.
              </p>
            </div>

            <div className={styles.partCard}>
              <span className={styles.partBadge}>PART 04</span>
              <h3 className={styles.partTitle}>Countdown without chaos</h3>
              <p className={styles.partDesc}>
                A 90-day week-by-week plan, a 30-day fast-track, a wedding-week command centre and the after-shaadi checklist.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Take a Look Inside */}
      <section className={styles.peekSection}>
        <div className={styles.container}>
          <div className={styles.peekHeader}>
            <p className={styles.sectionEyebrow}>Inside the Pages</p>
            <h2 className={styles.sectionTitle}>Take a look inside</h2>
          </div>

          <div className={styles.peekImageFrame}>
            <Image
              src="/images/other-products/shaadi-look-inside-CXEpaQBX.jpg"
              alt="Three pages from Tension-Free Shaadi: budget split, shagun register and wedding-day run sheet"
              width={1400}
              height={816}
              loading="lazy"
              className={styles.peekImage}
            />
          </div>
        </div>
      </section>

      {/* Dashboard & Planner With Charts */}
      <section className={styles.dashboardSection}>
        <div className={styles.container}>
          <div className={styles.dashHeader}>
            <p className={styles.sectionEyebrow}>Live Smart Tracking</p>
            <h2 className={styles.dashTitle}>
              Plus a planner with a live dashboard{' '}
              <span className={styles.goldHighlight}>(in the kit)</span>
            </h2>
            <p className={styles.dashSubtitle}>
              Type your wedding date, budget and payments once. The dashboard turns them into charts: budget vs booked vs paid, where the money goes, payments by month, RSVPs, headcount per function and your countdown progress.
            </p>

            <div className={styles.dashPillsList}>
              {DASH_PILLS.map((pill) => (
                <span key={pill} className={styles.dashPill}>
                  {pill}
                </span>
              ))}
            </div>
          </div>

          {/* 6 Charts Grid */}
          <div className={styles.chartsGrid}>
            {CHARTS.map((chart) => (
              <figure key={chart.title} className={styles.chartCard}>
                <Image
                  src={chart.src}
                  alt={chart.alt}
                  width={576}
                  height={560}
                  loading="lazy"
                  className={styles.chartCardImage}
                />
                <figcaption className={styles.chartCardBody}>
                  <h3 className={styles.chartCardTitle}>{chart.title}</h3>
                  <p className={styles.chartCardDesc}>{chart.desc}</p>
                </figcaption>
              </figure>
            ))}
          </div>

          {/* Savings Goals Spotlight */}
          <div className={styles.savingsSpotlight}>
            <div>
              <p className={styles.sectionEyebrow}>FINANCIAL DISCIPLINE</p>
              <h3 className={styles.savingsTitle}>
                Savings goals that tell you what to save
              </h3>
              <p className={styles.savingsDesc}>
                Set targets for the wedding fund, jewellery, honeymoon, your buffer and the couple&apos;s first savings. The planner shows months left, what to save each month and whether you are on track.
              </p>
            </div>
            <div className={styles.savingsImageFrame}>
              <Image
                src="/images/other-products/shaadi-goals-cGbR2OQc.jpg"
                alt="Savings Goals tab with targets, progress bars, on-track status and a saved vs target chart (sample data)"
                width={900}
                height={550}
                loading="lazy"
                className={styles.savingsImage}
              />
            </div>
          </div>

          <p className={styles.chartsDisclaimer}>
            Charts show sample data. They update automatically from your own entries.
          </p>
        </div>
      </section>

      {/* Everything in the Complete Kit */}
      <section className={styles.kitSection}>
        <div className={styles.container}>
          <div className={styles.kitHeader}>
            <p className={styles.sectionEyebrow}>The Full Package</p>
            <h2 className={styles.sectionTitle}>Everything in the Complete Kit</h2>
          </div>

          <div className={styles.kitImageFrame}>
            <Image
              src="/images/other-products/shaadi-kit-Byu6QhPY.jpg"
              alt="The Tension-Free Shaadi eBook cover, a phone showing a page and a laptop with the planner dashboard"
              width={1600}
              height={1000}
              loading="lazy"
              className={styles.kitImage}
            />
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className={styles.pricingSection}>
        <div className={styles.container}>
          <div className={styles.pricingCard}>
            <div className={styles.pricingFestiveBadge}>
              <span>🪔</span> Deepawali Offer
            </div>
            <p className={styles.pricingOriginalPrice}>₹1,500</p>
            <div className={styles.pricingMainPrice}>
              <span className={styles.pricingMainPriceSymbol}>₹</span>299
            </div>
            <p className={styles.pricingPlanLabel}>eBook only (PDF + EPUB)</p>

            {/* Complete Kit Upgrade Card */}
            <div className={styles.completeKitHighlightBox}>
              <div className={styles.kitHighlightTitle}>
                <Sparkles size={18} color="#C8A951" /> Best value: the Complete Kit
              </div>
              <p className={styles.kitHighlightDesc}>
                eBook + Shaadi Planner (Excel / Google Sheets) with a live dashboard, charts and savings goals.
              </p>
              <div className={styles.kitHighlightPriceRow}>
                <span className={styles.kitOldPrice}>₹2,500</span>
                <span>Complete Kit:</span>
                <span className={styles.kitNewPrice}>₹499 total</span>
              </div>
            </div>

            {/* CTA Button */}
            <button
              type="button"
              className={styles.pricingCtaBtn}
            >
              Get the Complete Kit @ ₹499
            </button>

            <p className={styles.pricingSecondaryNote}>
              or{' '}
              <span className={styles.linkAccent}>
                get the eBook only for ₹299
              </span>{' '}
              · Instant download
            </p>

            <p className={styles.pricingFinePrint}>
              Offer valid till 15 November 2026. Instant digital download. Please read the FAQs before buying.
            </p>
          </div>
        </div>
      </section>

      {/* FAQs Section */}
      <section className={styles.faqSection}>
        <div className={styles.container}>
          <div className={styles.faqHeader}>
            <p className={styles.sectionEyebrow}>Common Questions</p>
            <h2 className={styles.sectionTitle}>FAQs</h2>
          </div>

          <div className={styles.faqList}>
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={faq.question}
                  className={`${styles.faqItem} ${isOpen ? styles.faqItemActive : ''}`}
                >
                  <button
                    type="button"
                    className={styles.faqQuestionBtn}
                    onClick={() => toggleFaq(idx)}
                    aria-expanded={isOpen}
                  >
                    <span>{faq.question}</span>
                    <ChevronDown
                      size={20}
                      className={`${styles.faqChevron} ${isOpen ? styles.faqChevronOpen : ''}`}
                    />
                  </button>
                  {isOpen && (
                    <div className={styles.faqAnswer}>
                      <p>{faq.answer}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <p className={styles.faqDisclaimer}>
            By Ashvi · AV Publications. General information only, not legal or financial advice.
          </p>
        </div>
      </section>

      {/* Mobile Sticky Bottom CTA */}
      <aside className={styles.stickyBottomBar} aria-label="Mobile Checkout Action">
        <div className={styles.stickyBarInner}>
          <div className={styles.stickyBarText}>
            <span className={styles.stickyBarTitle}>Tension-Free Shaadi</span>
            <span className={styles.stickyBarPrice}>from ₹299</span>
          </div>
          <button
            type="button"
            className={styles.stickyBarBtn}
          >
            Get the kit @ ₹499 →
          </button>
        </div>
      </aside>
    </div>
  );
}
