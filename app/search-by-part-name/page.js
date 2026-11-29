import Link from 'next/link';
import Image from 'next/image';
import FormComponent from '../../components/FormComponent';
import Social from '../../components/Social';
import Spare from '../../public/img/car-spare-parts.png';
import SearchPartsComponent from '../../components/SearchPart';
import PartsData from '../../public/lib/parts.json';
import CitiesData from '../../public/lib/cities.json';
import CarData from '../../public/lib/car-data.json';
import PartsByCategory from '../../components/PartsByCategory';

export const revalidate = 1814400;
export const dynamic = 'force-static';
export const fetchCache = 'force-cache';
export const dynamicParams = false;

const SITE_URL = 'https://www.emirates-car.com';
const CANONICAL_PATH = '/search-by-part-name';

export function generateMetadata() {
  const title = 'Search Auto Spare Parts by Part Name in UAE | Emirates Car';
  const description =
    'Find genuine OEM, aftermarket, and used car spare parts by part name across Dubai, Sharjah, Abu Dhabi, and all UAE cities. Request fast quotes with VIN or model details.';

  return {
    title,
    description,
    alternates: {
      canonical: `${SITE_URL}${CANONICAL_PATH}`,
    },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}${CANONICAL_PATH}`,
      siteName: 'Emirates Car',
      type: 'website',
      locale: 'en_AE',
    },
  };
}

function toSlug(value) {
  return encodeURIComponent(String(value || '').trim());
}

export default function PartPage() {
  const cities = Array.isArray(CitiesData) ? CitiesData : [];
  const partsposts = Array.isArray(PartsData) ? PartsData : [];
  const modelsform = Array.isArray(CarData) ? CarData : [];

  const collectionJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Auto Spare Parts by Part Name in the UAE',
    url: `${SITE_URL}${CANONICAL_PATH}`,
    description:
      'Browse car spare part categories and request quotes across Dubai, Sharjah, Abu Dhabi, and the United Arab Emirates.',
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: partsposts.length,
      itemListElement: partsposts.slice(0, 50).map((post, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: `${post.parts} spare parts in UAE`,
        url: `${SITE_URL}/search-by-part-name/${toSlug(post.parts)}`,
      })),
    },
  };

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
        name: 'Search by Part Name',
        item: `${SITE_URL}${CANONICAL_PATH}`,
      },
    ],
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
          {/* Main Content Column */}
          <main className="w-full lg:w-3/4">
            <article className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <header className="border-b border-slate-100 pb-6">
                <nav aria-label="Breadcrumb" className="mb-3 text-xs font-medium text-slate-500">
                  <ol className="flex flex-wrap items-center gap-1.5">
                    <li>
                      <Link href="/" className="hover:text-blue-600 hover:underline">
                        Home
                      </Link>
                    </li>
                    <li aria-hidden="true">/</li>
                    <li className="font-semibold text-slate-800" aria-current="page">
                      <Link href="/search-by-part-name" className="hover:text-blue-600 hover:underline">
                        Search by Part Name
                      </Link>
                    </li>
                  </ol>
                </nav>

                <div className="flex items-center gap-3.5">
                  <Image
                    src={Spare}
                    alt="Auto spare parts catalog in the UAE"
                    height={48}
                    width={48}
                    className="h-12 w-12 shrink-0 object-contain"
                    priority
                  />
                  <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                    Auto Spare Parts in the UAE – OEM, Aftermarket & Used Car Parts
                  </h1>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                  Select a spare part category below to browse options or submit a quick quote request with your vehicle make, model, year, or chassis/VIN number.
                </p>
              </header>

              {/* Part Search & Directory */}
              <section aria-labelledby="part-categories-heading" className="mt-6">
                <h2 id="part-categories-heading" className="sr-only">
                  Spare Part Categories
                </h2>

                <SearchPartsComponent partsposts={partsposts} />

                <PartsByCategory partsposts={partsposts} />
              </section>

              {/* Social & Quote Request Form */}
              <section
                aria-labelledby="quote-request-heading"
                className="mt-10 rounded-xl border border-slate-200 bg-slate-50/70 p-5 sm:p-6"
              >
                <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <h2 id="quote-request-heading" className="text-lg font-bold text-slate-900">
                      Request a Spare Part Quote
                    </h2>
                    <p className="text-sm text-slate-600">
                      Compare availability and pricing across OEM, aftermarket, and used parts.
                    </p>
                  </div>
                  <Social />
                </div>

                <FormComponent
                  formsData={modelsform}
                  postFilter={partsposts}
                  page="/search-by-part-name"
                />
              </section>

              {/* Semantic Domain & Sourcing Information */}
              <section
                aria-labelledby="sourcing-info-heading"
                className="mt-10 space-y-6 border-t border-slate-100 pt-8 text-sm leading-relaxed text-slate-600 sm:text-base"
              >
                <div>
                  <h2 id="sourcing-info-heading" className="text-xl font-bold text-slate-900">
                    Multi-Origin Auto Parts Across the UAE
                  </h2>
                  <p className="mt-2">
                    We source replacement components for Japanese, American, German, Korean, Chinese, British, and French vehicles operating across the UAE, with fulfillment support across Dubai, Sharjah, Abu Dhabi, Ajman, Al Quoz, Deira, and Jumeirah.
                  </p>
                </div>

                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Part Conditions Available
                  </h3>
                  <ul className="mt-2 list-disc space-y-1.5 pl-5 text-slate-700">
                    <li>
                      <strong>Genuine / OEM Auto Spare Parts:</strong> Factory-spec components engineered for exact fitment and durability.
                    </li>
                    <li>
                      <strong>Aftermarket Auto Spare Parts:</strong> Cost-effective replacement options from established automotive manufacturers.
                    </li>
                    <li>
                      <strong>Used / Salvage Auto Spare Parts:</strong> Inspected pulled or pre-owned parts for budget-conscious repairs and older models.
                    </li>
                  </ul>
                </div>

                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Evolving Vehicle Needs &amp; Fitment Accuracy
                  </h3>
                  <p className="mt-2">
                    As UAE drivers balance traditional petrol and diesel vehicles with newer hybrid and electric models, verifying exact part numbers by vehicle make, model year, and chassis/VIN helps prevent fitment mismatches and speeds up sourcing.
                  </p>
                </div>
              </section>
            </article>
          </main>

          {/* Sidebar: UAE Cities */}
          <aside
            aria-label="UAE Cities Spare Parts Directory"
            className="w-full lg:w-1/4 lg:sticky lg:top-6"
          >
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="border-b border-slate-100 pb-3 text-base font-extrabold tracking-wide text-slate-900 uppercase">
                Search Parts by UAE City
              </h2>
              <ul className="mt-3 divide-y divide-slate-100">
                {cities.map((post, i) => {
                  const cityName = String(post.city || '').trim();
                  return (
                    <li key={post.id ?? `${cityName}-${i}`}>
                      <Link
                        href={`/search-by-cities-in-uae/${toSlug(cityName)}`}
                        title={`Car spare parts in ${cityName}`}
                        className="flex items-center justify-between py-2.5 text-sm font-medium text-slate-700 transition hover:text-blue-600"
                      >
                        <span className="flex items-center gap-2">
                          <i className="far fa-compass text-blue-500" aria-hidden="true" />
                          {cityName}
                        </span>
                        <span className="text-xs text-slate-400" aria-hidden="true">
                          &rarr;
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}