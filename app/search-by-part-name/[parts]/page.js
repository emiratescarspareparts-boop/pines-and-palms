import Image from 'next/image';
import React from 'react';
import Link from 'next/link';
import TenEntries from '../../../components/tenentries';
import Counter from '../../../components/service-countup';
import { notFound } from 'next/navigation';
import products from '../../../public/products.json';
import { Fira_Sans, Playfair_Display } from 'next/font/google';
import PartsData from '../../../public/lib/parts.json';
import CarData from '../../../public/lib/car-data.json';
import CitiesData from '../../../public/lib/cities.json';
import Product from './Product';
import FormRender from '../../../components/FormRender';

export const revalidate = 1814400;
export const dynamic = 'force-static';
export const fetchCache = 'force-cache';
export const dynamicParams = false;

const SITE_URL = 'https://www.emirates-car.com';

const playfair_display = Playfair_Display({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-playfair-display',
});

const firaSans = Fira_Sans({
  weight: ['400', '700'],
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-fira-sans',
});

const selectedParts = [
  // Tier 1
  'Battery',
  'Engine Assembly',
  'Gearbox',
  'Radiator',
  'AC Compressor',
  'Alternator',
  'Suspension',
  'Shock Absorber',
  'Headlight Assembly',
  'Bumpers',
  'Brake Disc',
  'Turbocharger',
  // Tier 2
  'Steering Rack',
  'Water Pump',
  'Fuel Pump',
  'Starter',
  'Taillight',
  'Axle Assembly',
  'Lower Control Arm',
  'Upper Control Arm',
  'Catalytic Convertor',
  'AC Condenser',
  'Wheel',
  'Mirrors',
];

const excludedMakes = new Set([
  'Buick',
  'Eagle',
  'Lotus',
  'Plymouth',
  'Pontiac',
  'Saab',
  'Subaru',
  'Alpha Romeo',
  'Geo',
  'Oldsmobile',
  'Isuzu',
  'Saturn',
  'Corbin',
  'Holden',
  'Spyker',
  'Spyker Cars',
  'Aston Martin',
  'Panoz',
  'Foose',
  'Morgan',
  'Aptera',
  'Smart',
  'SRT',
  'Roush Performance',
  'Pagani',
  'Mobility Ventures LLC',
  'RUF Automobile',
  'Koenigsegg',
  'Karma',
  'Polestar',
  'STI',
  'Kandi',
  'Abarth',
  'Dorcen',
  'Foton',
  'W Motors',
  'Opel',
  'Skoda',
  'Hillman',
  'Austin',
  'Fillmore',
  'Maybach',
  'Merkur',
  'Rambler',
  'Shelby',
  'Studebaker',
  'Great Wall GWM',
  'Zeekr',
  'ZNA',
  'GAC',
  'Gs7',
  'Hongqi',
  'W Motor',
  'JAC',
  'Jaecoo',
  'Jetour',
  'TANK',
  'Soueast',
  'Zarooq Motors',
  'Changan',
  'Maxus',
  'Haval',
  'Zotye',
  'Sandstorm',
  'Chery',
  'Geely',
  'BAIC',
  'Bestune',
]);

const STATIC_CITIES = [
  'Abu Dhabi',
  'Dubai',
  'Sharjah',
  'Deira',
  'Ajman',
  'Al Ain',
  'Al Quoz',
  'Al Fujairah',
];

function safeDecode(value) {
  try {
    return decodeURIComponent(String(value || '')).trim();
  } catch {
    return String(value || '').trim();
  }
}

export function generateStaticParams() {
  try {
    if (!Array.isArray(PartsData)) return [];
    return PartsData.filter((item) => item && item.parts).map((item) => ({
      parts: encodeURIComponent(String(item.parts).trim()),
    }));
  } catch (error) {
    console.error('Error generating static params from JSON:', error);
    return [];
  }
}

function getUniqueMakes() {
  if (!Array.isArray(CarData)) return [];
  const uniqueMakes = new Map();
  for (const car of CarData) {
    if (car && car.make && !uniqueMakes.has(car.make)) {
      uniqueMakes.set(car.make, car);
    }
  }
  return Array.from(uniqueMakes.values());
}

function getPartsData(rawPart) {
  const decodedPart = safeDecode(rawPart);
  if (!decodedPart) return null;

  if (Array.isArray(PartsData)) {
    const matched = PartsData.find(
      (item) =>
        item &&
        String(item.parts || '').toLowerCase() === decodedPart.toLowerCase()
    );
    if (matched) {
      return {
        ...matched,
        parts: String(matched.parts).trim(),
        img: matched.img || '/img/parts/car-spare-parts.png',
      };
    }
  }

  return {
    parts: decodedPart,
    category: 'Auto Parts',
    description: '',
    img: '/img/parts/car-spare-parts.png',
  };
}

export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const rawPart = resolvedParams?.parts || '';
  const partsData = getPartsData(rawPart);
  const partName = partsData?.parts || safeDecode(rawPart) || 'Auto Spare Parts';
  const encodedSlug = encodeURIComponent(partName);

  const title = `Car ${partName} Parts in UAE – Used, New, Genuine & Aftermarket | EMIRATESCAR`;
  const description = `Order ${partName} auto spare parts online in Dubai, Sharjah, Abu Dhabi, Ajman, Al Quoz, Deira, Al Ain & Fujairah. Compare genuine OEM, aftermarket, and used options.`;
  const canonicalUrl = `${SITE_URL}/search-by-part-name/${encodedSlug}`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: 'EMIRATESCAR',
      images: [
        {
          url: `${SITE_URL}/img/car-spare-parts.png`,
          width: 800,
          height: 600,
          alt: `${partName} spare parts in UAE`,
        },
      ],
      locale: 'en_AE',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [`${SITE_URL}/img/car-spare-parts.png`],
    },
  };
}

export default async function Parts({ params, searchParams }) {
  const resolvedParams = await params;
  const resolvedSearchParams = (await searchParams) || {};

  const partsData = getPartsData(resolvedParams?.parts);
  if (!partsData || !partsData.parts) {
    notFound();
  }

  const partName = partsData.parts;
  const encodedPart = encodeURIComponent(partName);
  const partSlugLower = partName.toLowerCase();

  let filteredProducts = Array.isArray(products)
    ? products.filter(
      (p) => String(p.subcategory || '').toLowerCase() === partSlugLower
    )
    : [];

  const {
    'filter_car_parts[]': categories = [],
    'engine[]': engines = [],
    'compatibility[]': compats = [],
  } = resolvedSearchParams;

  const selectedCategories = Array.isArray(categories)
    ? categories
    : categories
      ? [categories]
      : [];

  const selectedEngines = Array.isArray(engines)
    ? engines
    : engines
      ? [engines]
      : [];

  const selectedCompats = Array.isArray(compats)
    ? compats
    : compats
      ? [compats]
      : [];

  if (selectedCategories.length > 0) {
    filteredProducts = filteredProducts.filter((p) =>
      selectedCategories.includes(p.category)
    );
  }

  if (selectedEngines.length > 0) {
    filteredProducts = filteredProducts.filter((p) =>
      Array.isArray(p.engine) && p.engine.some((e) => selectedEngines.includes(e))
    );
  }

  if (selectedCompats.length > 0) {
    filteredProducts = filteredProducts.filter(
      (p) =>
        Array.isArray(p.compatibility) &&
        p.compatibility.some((c) =>
          selectedCompats.includes(
            `${c.make} ${c.model} ${c.years ? `(${c.years})` : ''}`.trim()
          )
        )
    );
  }

  const makesList = getUniqueMakes().filter((m) => !excludedMakes.has(m.make));
  const partsposts = Array.isArray(PartsData) ? PartsData : [];
  const modelsform = Array.isArray(CarData) ? CarData : [];
  const extraCities = Array.isArray(CitiesData)
    ? CitiesData.map((c) => (typeof c === 'string' ? c : c?.city)).filter(Boolean)
    : [];
  const locationsList = Array.from(new Set([...STATIC_CITIES, ...extraCities]));

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: `${SITE_URL}/`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Parts by Name',
        item: `${SITE_URL}/search-by-part-name`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: partName,
        item: `${SITE_URL}/search-by-part-name/${encodedPart}`,
      },
    ],
  };

  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: `${partName} Auto Spare Parts in UAE`,
    category: partsData.category || 'Auto Parts',
    description:
      partsData.description ||
      `New, genuine OEM, aftermarket, and used ${partName} replacement parts available across the UAE.`,
    image: `${SITE_URL}${partsData.img}`,
    brand: {
      '@type': 'Brand',
      name: 'EMIRATESCAR',
    },
    offers: {
      '@type': 'AggregateOffer',
      priceCurrency: 'AED',
      availability: 'https://schema.org/InStock',
      areaServed: {
        '@type': 'Country',
        name: 'United Arab Emirates',
      },
    },
  };

  return (
    <main
      className={`mx-auto max-w-7xl overflow-x-clip text-slate-900 s:px-2 xs:px-3 xxs:px-3.5 sm:px-5 md:px-6 lg:px-8 xl:px-8 xxl:px-10 s:py-4 xs:py-5 py-6 ${playfair_display.variable} ${firaSans.variable}`}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />

      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="mb-3 s:text-[11px] xs:text-xs text-xs font-medium text-slate-500">
        <ol className="flex flex-wrap items-center gap-1">
          <li>
            <Link href="/" className="hover:text-blue-600 hover:underline">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href="/search-by-part-name" className="hover:text-blue-600 hover:underline">
              Parts
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="font-semibold text-slate-800" aria-current="page">
            <Link href={`/search-by-part-name/${partName}`} className="hover:text-blue-600 hover:underline">
              {partName}
            </Link>
          </li>
        </ol>
      </nav>

      {/* Hero Section */}
      <header className="rounded-xl border border-slate-200 bg-white shadow-sm s:p-3 xs:p-4 xxs:p-5 sm:p-6 md:p-7 lg:p-8 xl:p-8 xxl:p-10">
        <div className="grid grid-cols-1 xl:grid-cols-2 xxl:grid-cols-2 items-center gap-6">
          <div className="lg:col-span-7">
            <p className="font-semibold uppercase tracking-wide text-blue-600 s:text-[10px] xs:text-xs text-xs">
              Expert Parts &middot; Seamless Performance
            </p>
            <h1
              className={`mt-2 font-bold tracking-tight text-slate-900 s:text-lg xs:text-xl xxs:text-2xl sm:text-2xl md:text-3xl lg:text-4xl xl:text-4xl xxl:text-5xl ${playfair_display.className}`}
            >
              Car <span className="text-blue-600">{partName}</span> in UAE &ndash; Used, New, Genuine &amp; Aftermarket
            </h1>
            <p className="mt-3 leading-relaxed text-slate-600 s:text-xs xs:text-xs xxs:text-sm sm:text-sm md:text-base lg:text-base xl:text-base xxl:text-lg">
              Source compatible {partName} replacements across Dubai, Sharjah, Abu Dhabi, and the UAE. Compare OEM, aftermarket, and inspected used options with VIN or vehicle model details.
            </p>
            <div className="mt-5 flex flex-wrap items-center s:gap-2 gap-3">
              <a
                href="#myForm"
                className="inline-flex items-center justify-center rounded-lg bg-blue-600 font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 s:w-full s:px-3 s:py-2 s:text-xs xs:px-4 xs:py-2 xs:text-sm px-5 py-2.5 text-sm"
              >
                Inquire Now
              </a>
              <a
                href="#by-make"
                className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white font-semibold text-slate-700 transition hover:bg-slate-50 s:w-full s:px-3 s:py-2 s:text-xs xs:px-4 xs:py-2 xs:text-sm px-4 py-2.5 text-sm"
              >
                Browse by Brand
              </a>
            </div>
          </div>

          <div className="flex justify-center lg:col-span-5">
            <Image
              src={partsData.img}
              alt={`${partName} spare part in UAE`}
              width={360}
              height={280}
              className="w-auto rounded-lg object-contain s:h-36 xs:h-44 xxs:h-48 sm:h-52 md:h-56 lg:h-64 xl:h-64 xxl:h-72"
              priority
            />
          </div>
        </div>
      </header>

      {/* Quote Inquiry Form */}
      <section id="myForm" aria-label="Request a spare part quote" className="s:mt-6 mt-8">
        <div className="mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white shadow-sm s:p-3 xs:p-4 xxs:p-4 sm:p-6 md:p-6 lg:p-7 xl:p-8 xxl:p-8">
          <FormRender
            formsData={modelsform}
            page={`/search-by-part-name/${encodedPart}`}
          />
        </div>
      </section>

      {/* Filtered Catalog Products (when present) */}
      {filteredProducts.length > 0 && (
        <section aria-label={`${partName} catalog options`} className="s:mt-6 mt-10">
          <Product
            parts={partName}
            allProducts={products}
            products={filteredProducts}
          />
        </section>
      )}
      {/* 1. Search part for make */}
      <section
        id="by-make"
        aria-labelledby="heading-by-make"
        className="rounded-xl border border-slate-200 bg-white shadow-sm s:mt-6 mt-10 s:p-3 xs:p-4 xxs:p-5 sm:p-6 md:p-7 lg:p-8 xl:p-8 xxl:p-10"
      >
        <h2
          id="heading-by-make"
          className={`font-bold tracking-tight text-slate-900 s:text-base xs:text-lg xxs:text-xl sm:text-2xl md:text-2xl lg:text-3xl xl:text-3xl xxl:text-4xl ${playfair_display.className}`}
        >
          {partName} by Car Brand in the UAE
        </h2>
        <p className="mt-1.5 text-slate-600 s:text-xs xs:text-xs xxs:text-sm sm:text-sm md:text-sm lg:text-sm xl:text-base xxl:text-base">
          Select a vehicle make to view {partName} availability and compatibility options.
        </p>

        <ul className="mt-5 grid s:grid-cols-1 xs:grid-cols-2 xxs:grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 xxl:grid-cols-6 s:gap-2 gap-3">
          {makesList.map((makeItem, idx) => {
            const makeName = String(makeItem.make).trim();
            const logoSrc = makeItem.img
              ? `/img/car-logos/${makeItem.img}`
              : '/img/car-spare-parts.png';

            return (
              <li key={makeItem.id ?? `${makeName}-${idx}`}>
                <Link
                  href={`/search-by-make/${encodeURIComponent(makeName)}/parts/${encodedPart}`}
                  title={`${makeName} ${partName} in UAE`}
                  className="group flex h-full flex-col items-center justify-between rounded-lg border border-slate-200 bg-slate-50/50 text-center transition hover:border-blue-600 hover:bg-blue-50/50 s:p-2 p-3"
                >
                  <Image
                    src={logoSrc}
                    alt={`${makeName} logo`}
                    width={72}
                    height={72}
                    className="object-contain s:h-10 s:w-10 xs:h-12 xs:w-12 h-14 w-14"
                  />
                  <span
                    className={`mt-2 font-semibold text-slate-800 group-hover:text-blue-700 s:text-[11px] xs:text-xs xxs:text-xs sm:text-sm md:text-sm lg:text-sm xl:text-sm xxl:text-base ${firaSans.className}`}
                  >
                    <span className="text-blue-600">{makeName}</span> {partName}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {/* 2. Search part in location */}
      <section
        id="by-location"
        aria-labelledby="heading-by-location"
        className="rounded-xl border border-slate-200 bg-white shadow-sm s:mt-6 mt-10 s:p-3 xs:p-4 xxs:p-5 sm:p-6 md:p-7 lg:p-8 xl:p-8 xxl:p-10"
      >
        <h2
          id="heading-by-location"
          className={`font-bold tracking-tight text-slate-900 s:text-base xs:text-lg xxs:text-xl sm:text-2xl md:text-2xl lg:text-3xl xl:text-3xl xxl:text-4xl ${playfair_display.className}`}
        >
          {partName} Availability by UAE City &amp; Area
        </h2>
        <p className="mt-1.5 text-slate-600 s:text-xs xs:text-xs xxs:text-sm sm:text-sm md:text-sm lg:text-sm xl:text-base xxl:text-base">
          Explore {partName} sourcing and delivery coverage across major Emirates and auto hubs.
        </p>

        <ul className="mt-5 grid s:grid-cols-1 xs:grid-cols-2 xxs:grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-4 xxl:grid-cols-4 s:gap-2 gap-3">
          {locationsList.map((city, idx) => (
            <li key={`${city}-${idx}`}>
              <Link
                href={`/search-by-cities-in-uae/${encodeURIComponent(city)}`}
                title={`${partName} in ${city}`}
                className={`flex h-full items-center justify-center rounded-lg border border-slate-200 bg-slate-50/70 text-center font-semibold text-slate-800 transition hover:border-blue-600 hover:bg-blue-50/60 hover:text-blue-700 s:px-2 s:py-2 s:text-[11px] xs:px-2.5 xs:py-2.5 xs:text-xs xxs:text-xs sm:text-sm md:text-sm lg:text-sm xl:text-sm xxl:text-base px-3 py-3 text-sm ${firaSans.className}`}
              >
                <span>
                  {partName} in <span className="text-blue-600">{city}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <div className="mt-6 overflow-hidden rounded-lg border border-slate-200">
          <iframe
            src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3722504.3860201286!2d51.71183150969869!3d24.337497293019872!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3e5e48dfb1ab12bd%3A0x33d32f56c0080aa7!2sUnited%20Arab%20Emirates!5e0!3m2!1sen!2sin!4v1641654109734!5m2!1sen!2sin"
            title={`${partName} sourcing map across the United Arab Emirates`}
            width="100%"
            className="block w-full border-0 s:h-52 xs:h-60 xxs:h-64 sm:h-72 md:h-80 lg:h-80 xl:h-96 xxl:h-96"
            allowFullScreen
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </section>

      {/* Recent Inquiries & Metrics */}
      <div className="s:mt-6 mt-10 s:space-y-6 space-y-8">
        <TenEntries />
        <Counter />
      </div>

      {/* 3. Search other parts */}
      <section
        id="other-parts"
        aria-labelledby="heading-other-parts"
        className="rounded-xl border border-slate-200 bg-white shadow-sm s:mt-6 mt-10 s:p-3 xs:p-4 xxs:p-5 sm:p-6 md:p-7 lg:p-8 xl:p-8 xxl:p-10"
      >
        <h2
          id="heading-other-parts"
          className={`font-bold tracking-tight text-slate-900 s:text-base xs:text-lg xxs:text-xl sm:text-2xl md:text-2xl lg:text-3xl xl:text-3xl xxl:text-4xl ${playfair_display.className}`}
        >
          Other Auto Spare Parts Available in the UAE
        </h2>
        <p className="mt-1.5 text-slate-600 s:text-xs xs:text-xs xxs:text-sm sm:text-sm md:text-sm lg:text-sm xl:text-base xxl:text-base">
          Need additional components alongside {partName}? Browse other auto spare parts below.
        </p>

        <ul className="mt-5 grid s:grid-cols-1 xs:grid-cols-2 xxs:grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-5 xxl:grid-cols-5 s:gap-2 gap-2.5">
          {partsposts.map((post, idx) => {
            const label = String(post?.parts || '').trim();
            if (!label) return null;

            const isAvailable = selectedParts.includes(label);
            const href = isAvailable
              ? `/search-by-part-name/${encodeURIComponent(label)}`
              : '/get-in-touch';

            return (
              <li key={post.id ?? `${label}-${idx}`}>
                <Link
                  href={href}
                  title={`${label} spare parts price in UAE`}
                  className="flex h-full items-center justify-center rounded-lg border border-slate-200 bg-slate-50/70 text-center font-medium text-slate-800 transition hover:border-blue-600 hover:bg-blue-50/60 hover:text-blue-700 s:px-2 s:py-2 s:text-[11px] xs:px-2.5 xs:py-2 xs:text-xs xxs:text-xs sm:text-sm md:text-sm lg:text-sm xl:text-sm xxl:text-base px-3 py-2.5 text-sm"
                >
                  <span>{label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}