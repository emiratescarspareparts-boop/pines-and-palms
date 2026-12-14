import '../../styles/globals.css';
import Navbar from '../../components/nav';

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#2563eb',
};

export const metadata = {
  metadataBase: new URL('https://www.emirates-car.com'),
  title: {
    default: 'Blog | Emirates-car.com',
    template: '%s | Emirates-car.com',
  },
  description:
    'Explore auto parts insights, car guides, and spare parts updates in the UAE at Emirates-car.com.',
  keywords: [
    'emirates-car blog',
    'auto parts updates',
    'car parts news',
    'UAE auto parts',
    'used car parts UAE',
  ],
  alternates: {
    canonical: '/blog',
  },
  openGraph: {
    title: 'Blog | Emirates-car.com',
    description:
      'Explore auto parts insights, car guides, and spare parts updates in the UAE at Emirates-car.com.',
    siteName: 'Emirates-car',
    url: 'https://www.emirates-car.com/blog',
    type: 'website',
    locale: 'en_AE',
    images: [
      {
        url: 'https://www.emirates-car.com/img/car-spare-parts.png',
        width: 1200,
        height: 630,
        alt: 'Auto Spare Parts on Emirates-car.com',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Blog | Emirates-car.com',
    description:
      'Explore auto parts insights, car guides, and spare parts updates in the UAE at Emirates-car.com.',
    images: ['https://www.emirates-car.com/img/car-spare-parts.png'],
  },
  icons: {
    icon: '/favicon.png',
    shortcut: '/icons/icon-96x96.png',
    apple: '/icons/icon-192x192.png',
    other: [
      {
        rel: 'apple-touch-icon-precomposed',
        url: '/icons/icon-152x152.png',
      },
    ],
  },
  category: 'automotive',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

const blogStructuredData = {
  '@context': 'https://schema.org',
  '@type': 'Blog',
  name: 'Emirates-car Blog',
  description:
    'Explore auto parts insights, car guides, and spare parts updates in the UAE at Emirates-car.com.',
  url: 'https://www.emirates-car.com/blog',
  publisher: {
    '@type': 'Organization',
    name: 'Emirates-car',
    url: 'https://www.emirates-car.com',
    logo: {
      '@type': 'ImageObject',
      url: 'https://www.emirates-car.com/img/avatar.png',
    },
  },
};

export default function BlogLayout({ children }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(blogStructuredData),
        }}
      />
      {children}
    </>
  );
}