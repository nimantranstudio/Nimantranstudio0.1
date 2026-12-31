import { Metadata } from 'next';
import OtherProductsClient from './OtherProductsClient';

export const metadata: Metadata = {
  title: 'Tension-Free Shaadi: 90-Day Wedding Planner | Nimantran Studio',
  description:
    "Plan your family's wedding in 90 days and stay within budget, without loans, guest-list fights or vendor cheating. eBook ₹299, complete kit with Excel/Google Sheets planner ₹499.",
  alternates: {
    canonical: 'https://www.nimantranstudio.in/other-products',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
    },
  },
  openGraph: {
    title: 'Tension-Free Shaadi: 90-Day Wedding Planner | Nimantran Studio',
    description:
      "Plan your family's wedding in 90 days and stay within budget, without loans, guest-list fights or vendor cheating. eBook ₹299, complete kit with Excel/Google Sheets planner ₹499.",
    url: 'https://www.nimantranstudio.in/other-products',
    siteName: 'Nimantran Studio',
    images: [
      {
        url: '/images/other-products/shaadi-hero-e2TdFJKl.jpg',
        width: 1200,
        height: 1600,
        alt: 'Tension-Free Shaadi eBook with the planner dashboard',
      },
    ],
    locale: 'en_IN',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Tension-Free Shaadi: 90-Day Wedding Planner | Nimantran Studio',
    description:
      "Plan your family's wedding in 90 days and stay within budget, without loans, guest-list fights or vendor cheating.",
    images: ['/images/other-products/shaadi-hero-e2TdFJKl.jpg'],
  },
};

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Product',
      name: 'Tension-Free Shaadi: 90-Day Wedding Planner Kit',
      description:
        "Plan your family's wedding in 90 days and stay within budget, without loans, guest-list fights or vendor cheating. Includes step-by-step eBook plus live Excel/Google Sheets planner with charts.",
      image: 'https://www.nimantranstudio.in/images/other-products/shaadi-hero-e2TdFJKl.jpg',
      brand: {
        '@type': 'Brand',
        name: 'Nimantran Studio',
      },
      offers: [
        {
          '@type': 'Offer',
          name: 'eBook Only',
          price: '299',
          priceCurrency: 'INR',
          priceValidUntil: '2026-11-15',
          availability: 'https://schema.org/InStock',
          url: 'https://www.nimantranstudio.in/other-products#pricing',
        },
        {
          '@type': 'Offer',
          name: 'Complete Kit (eBook + Excel / Google Sheets Planner)',
          price: '499',
          priceCurrency: 'INR',
          priceValidUntil: '2026-11-15',
          availability: 'https://schema.org/InStock',
          url: 'https://www.nimantranstudio.in/other-products#pricing',
        },
      ],
    },
    {
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'What language is the book in?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Simple English with Hindi and Hinglish touches. Many message templates are in Hinglish, with some in Hindi (Devanagari).',
          },
        },
        {
          '@type': 'Question',
          name: 'Our wedding is very soon. Will it still help?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes. Chapter 13 is a 30-day fast-track plan, and the countdown sheet works from any wedding date.',
          },
        },
        {
          '@type': 'Question',
          name: 'Do I need Excel?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'The planner works in Microsoft Excel and in Google Sheets (upload it to Google Drive). The eBook is a PDF and EPUB for any phone or computer.',
          },
        },
        {
          '@type': 'Question',
          name: 'Will this guarantee we stay within budget?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'No book can guarantee costs. It gives you a clear system, checklists and scripts; results depend on your choices, city, season and vendors. All prices in the book are examples.',
          },
        },
        {
          '@type': 'Question',
          name: 'Is it for a particular community?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'It is written for Indian weddings in general. The budget, guest, vendor and countdown systems work for any community.',
          },
        },
        {
          '@type': 'Question',
          name: 'When does the offer end?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'The Deepawali offer ends on 15 November 2026.',
          },
        },
      ],
    },
  ],
};

export default function OtherProductsPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <OtherProductsClient />
    </>
  );
}

