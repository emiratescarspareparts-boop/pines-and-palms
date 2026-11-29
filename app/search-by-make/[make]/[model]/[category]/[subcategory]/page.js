import productsFile from "../../../../../../public/products.json";
import { Fira_Sans, Playfair_Display } from "next/font/google";
import SearchModel from "../../../../../../components/SearchModel";
import Link from "next/link";
import Image from "next/image";
import SearchCity from "../../../../../../components/SearchCity";
import CarData from "../../../../../../public/lib/car-data.json";
import partsData from "../../../../../../public/lib/filteredparts.json";
import CitiesData from "../../../../../../public/lib/cities.json";
import Product from "./Product";
import FormBattery from "../../../../../../components/FormBattery";
import { notFound } from "next/navigation";
import { BadgeCheck, Car, Clock, LinkIcon, MapPin, Recycle } from "lucide-react";
import subCityBattery from "../../../../../../public/lib/subCityBattery";
import subCity from "../../../../../../public/lib/subCity.json";
import FormMakeModelRender from "../../../../../../components/FormMakeModelRender";
import PartsTypesSection from "../../../../../../components/PartsTypeSection";

export const revalidate = 604800; // 7 days ISR cache
export const dynamic = "force-static";
export const fetchCache = "force-cache";
export const dynamicParams = true;

const playfair_display = Playfair_Display({
    subsets: ["latin"],
    display: "swap",
    variable: "--font-playfair-display",
});

const firaSans = Fira_Sans({
    weight: ["400", "700"],
    subsets: ["latin"],
    display: "swap",
    variable: "--font-fira-sans",
});

const excludedMakes = [
    "Buick", "Eagle", "Lotus", "Plymouth", "Pontiac", "Saab",
    "Geo", "Oldsmobile", "Isuzu", "Saturn", "Corbin", "Holden",
    "Spyker", "Spyker Cars", "Aston Martin", "Panoz", "Foose", "Morgan", "Aptera",
    "Smart", "SRT", "Roush Performance", "Pagani", "Mobility Ventures LLC",
    "RUF Automobile", "Koenigsegg", "Karma", "Polestar", "STI", "Kandi", "Abarth",
    "Dorcen", "Foton", "W Motors", "Opel", "Skoda", "Hillman", "Austin", "Fillmore",
    "Maybach", "Merkur", "Rambler", "Shelby", "Studebaker", "Great Wall GWM", "Zeekr",
    "ZNA", "GAC", "Gs7", "Hongqi", "W Motor", "JAC", "Jaecoo", "Jetour", "TANK",
    "Soueast", "Zarooq Motors", "Changan", "Maxus", "Haval", "Zotye", "Sandstorm",
    "Chery", "Geely", "BAIC", "Bestune", "Fairthorpe", "Seres", "Subaru",
];

const excludedMakesSet = new Set(excludedMakes);

const topMakes = new Set([
    "Toyota", "Honda", "BMW", "Mercedes-Benz", "Nissan", "Ford",
    "Audi", "Hyundai", "Kia", "Lexus", "Volkswagen", "Jeep",
    "Land Rover", "Porsche", "Chevrolet", "Dodge", "Mitsubishi",
    "Infiniti", "Cadillac", "GMC", "Volvo",
]);

const selectedParts = [
    // Tier 1
    "Battery", "Engine Assembly", "Gearbox", "Radiator",
    "AC Compressor", "Alternator", "Suspension", "Shock Absorber",
    "Headlight Assembly", "Bumpers", "Brake Disc", "Turbocharger",
    // Tier 2
    "Steering Rack", "Water Pump", "Fuel Pump", "Starter",
    "Taillight", "Axle Assembly", "Lower Control Arm", "Upper Control Arm",
    "Catalytic Convertor", "AC Condenser", "Wheel", "Mirrors", "Steering Box",
];

const selectedPartsSet = new Set(selectedParts.map((p) => p.toLowerCase()));

export function generateStaticParams() {
    const unique = new Set();
    const params = [];

    for (let i = 0; i < CarData.length; i++) {
        const car = CarData[i];
        if (!car.seo || excludedMakesSet.has(car.make)) continue;
        if (!topMakes.has(car.make)) continue;

        for (let j = 0; j < selectedParts.length; j++) {
            const subcategory = selectedParts[j];
            const partEntry = partsData.find(
                (p) => p.parts?.toLowerCase() === subcategory.toLowerCase()
            );
            if (!partEntry?.category) continue;

            const key = `${car.make}|${car.model}|${partEntry.category}|${subcategory}`;
            if (!unique.has(key)) {
                unique.add(key);
                params.push({
                    make: car.make,
                    model: car.model,
                    category: partEntry.category,
                    subcategory,
                });
            }
        }
    }

    return params;
}

export function generateMetadata({ params }) {
    const make = decodeURIComponent(params.make);
    const model = decodeURIComponent(params.model);
    const category = decodeURIComponent(params.category);
    const subcategory = decodeURIComponent(params.subcategory);

    const isSelectedPart = selectedPartsSet.has(subcategory.toLowerCase());

    const matchingProducts = productsFile.filter((product) => {
        if (product.category !== category || product.subcategory !== subcategory) {
            return false;
        }
        return product.compatibility?.some(
            (compat) => compat.make === make && compat.model === model
        );
    });

    if (!isSelectedPart && matchingProducts.length === 0) {
        notFound();
    }

    const imageMake = getMakeImage(make, model);
    const canonicalUrl = `https://www.emirates-car.com/search-by-make/${encodeURIComponent(make)}/${encodeURIComponent(model)}/${encodeURIComponent(category)}/${encodeURIComponent(subcategory)}`;

    const now = new Date();
    const endOfYear = new Date(now.getFullYear(), 11, 31).toISOString().split("T")[0];

    const productData = matchingProducts.map((product, index) => {
        const productUrl = `https://www.emirates-car.com/search-by-make/${encodeURIComponent(make)}/${encodeURIComponent(model)}/${encodeURIComponent(category)}/${encodeURIComponent(subcategory)}/${product.partname}-${product.partnumber}-${product.id}`;
        return { product, productUrl, index };
    });

    const productNodes = productData.map(({ product, productUrl }) => ({
        "@type": "Product",
        "@id": `${productUrl}#product`,
        name: `${product.partname} ${product.partnumber} ${make} ${model}`,
        url: productUrl,
        image: `https://www.emirates-car.com${product.image}`,
        description: `${product.partname} compatible with ${make} ${model}`,
        mpn: String(product.partnumber),
        sku: product.item_specifics?.sku || String(product.partnumber),
        brand: {
            "@type": "Brand",
            name: product.item_specifics?.Brand || make,
        },
        offers: {
            "@type": "Offer",
            url: productUrl,
            priceCurrency: product.pricing.currency,
            ...(parseFloat(product.pricing?.price) > 100 && {
                price: parseFloat(product.pricing.price),
                priceValidUntil: endOfYear,
            }),
            availability: "https://schema.org/InStock",
            itemCondition: "https://schema.org/NewCondition",
        },
        isAccessoryOrSparePartFor: {
            "@type": "Car",
            brand: { "@type": "Brand", name: make },
            model: model,
        },
    }));

    const listItems = productData.map(({ productUrl, index }) => ({
        "@type": "ListItem",
        position: index + 1,
        item: { "@id": `${productUrl}#product` },
    }));

    const schema = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "CollectionPage",
                name: `${make} ${model} ${subcategory} | EMIRATESCAR`,
                url: canonicalUrl,
                description: `Buy ${subcategory} for ${make} ${model}. New, used & aftermarket parts with fast UAE delivery.`,
                ...(listItems.length > 0 && {
                    mainEntity: {
                        "@type": "ItemList",
                        itemListElement: listItems,
                    },
                }),
            },
            ...productNodes,
            {
                "@type": "Organization",
                "@id": "https://www.emirates-car.com",
                name: "Emirates Car",
                url: "https://www.emirates-car.com",
            },
            {
                "@type": "BreadcrumbList",
                itemListElement: [
                    { "@type": "ListItem", position: 1, name: "Home", item: "https://www.emirates-car.com/" },
                    { "@type": "ListItem", position: 2, name: "Car Makes", item: "https://www.emirates-car.com/search-by-make/" },
                    { "@type": "ListItem", position: 3, name: `${make} Spare Parts`, item: `https://www.emirates-car.com/search-by-make/${encodeURIComponent(make)}` },
                    { "@type": "ListItem", position: 4, name: `${make} ${model}`, item: `https://www.emirates-car.com/search-by-make/${encodeURIComponent(make)}/${encodeURIComponent(model)}` },
                    { "@type": "ListItem", position: 5, name: `${make} ${model} ${category}`, item: `https://www.emirates-car.com/search-by-make/${encodeURIComponent(make)}/${encodeURIComponent(model)}/${encodeURIComponent(category)}` },
                    { "@type": "ListItem", position: 6, name: `${make} ${model} ${subcategory}`, item: canonicalUrl },
                ],
            },
        ],
    };

    return {
        title: `${make} ${model} ${subcategory} UAE | Genuine & Aftermarket – EMIRATES CAR`,
        description: `Looking for ${make} ${model} ${subcategory} in UAE? We supply genuine OEM, used, and quality aftermarket options with delivery across all Emirates. Submit an inquiry for a fast quote.`,
        openGraph: {
            title: `${make} ${model} ${subcategory} | Genuine & Aftermarket Parts UAE`,
            description: `Looking for ${make} ${model} ${subcategory} in UAE? We supply genuine OEM, used, and quality aftermarket options with delivery across all Emirates.`,
            images: [
                {
                    url: `https://www.emirates-car.com/img/car-logos/${imageMake?.[0] || "default.png"}`,
                    width: 800,
                    height: 600,
                    alt: `${make} ${model} ${subcategory}`,
                },
            ],
            url: canonicalUrl,
            siteName: "EMIRATESCAR",
            type: "website",
            locale: "en_US",
        },
        keywords: `${subcategory} for ${make} ${model} in dubai, buy ${make} ${model} ${subcategory} online UAE`,
        alternates: { canonical: canonicalUrl },
        robots: {
            index: true,
            follow: true,
            googleBot: {
                index: true,
                follow: true,
                noimageindex: false,
                "max-video-preview": -1,
                "max-image-preview": "large",
                "max-snippet": -1,
            },
        },
        other: {
            "product:brand": make,
            "product:model": model,
            "product:category": `Vehicle Parts & Accessories > ${make} > ${model} > ${category} > ${subcategory}`,
            "script:ld+json": JSON.stringify(schema),
        },
    };
}

function getMakeImage(make, model) {
    try {
        const imagesMap = {};
        const result = [];
        for (let i = 0; i < CarData.length; i++) {
            const item = CarData[i];
            if (
                item.make?.toLowerCase() === make.toLowerCase() &&
                item.model?.toLowerCase() === model.toLowerCase() &&
                item.img &&
                !imagesMap[item.img]
            ) {
                imagesMap[item.img] = true;
                result.push(item.img);
            }
        }
        return result;
    } catch (e) {
        console.error("Error loading image:", e.message);
        return [];
    }
}

function getPartsByCategory(category, currentSubcategory) {
    if (!category) return [];
    return partsData.filter(
        (item) =>
            item.category?.toLowerCase() === category.toLowerCase() &&
            item.parts?.toLowerCase() !== currentSubcategory.toLowerCase()
    );
}

// Curated to top UAE makes only to prevent crawl-budget & Vercel image bloat
function getTopMakesList() {
    const uniqueMakes = {};
    for (let i = 0; i < CarData.length; i++) {
        const car = CarData[i];
        if (
            car.make &&
            topMakes.has(car.make) &&
            !excludedMakesSet.has(car.make) &&
            !uniqueMakes[car.make]
        ) {
            uniqueMakes[car.make] = car;
        }
    }
    return Object.values(uniqueMakes);
}

// Curated to indexable (seo: true) models for the brand
function getCuratedModels(make) {
    const seenModels = {};
    const result = [];
    for (let i = 0; i < CarData.length; i++) {
        const item = CarData[i];
        if (
            item.make === make &&
            item.model &&
            item.seo === true &&
            !seenModels[item.model]
        ) {
            seenModels[item.model] = true;
            result.push(item);
        }
    }
    return result;
}

export default function SubcategoryPage({ params }) {
    const make = decodeURIComponent(params.make);
    const model = decodeURIComponent(params.model);
    const category = decodeURIComponent(params.category);
    const subcategory = decodeURIComponent(params.subcategory);

    const normalize = (v) =>
        v?.toString().toLowerCase().trim().replace(/\s+/g, " ") || "";

    const isSelectedPart = selectedPartsSet.has(normalize(subcategory));
    const hasSEO = CarData.some(
        (car) => car.make === make && car.model === model && car.seo === true
    );

    const productMatches = productsFile.filter((p) => {
        const matchesMakeModel = p.compatibility?.some(
            (c) =>
                normalize(c.make) === normalize(make) &&
                normalize(c.model) === normalize(model)
        );
        return (
            matchesMakeModel &&
            normalize(p.category) === normalize(category) &&
            normalize(p.subcategory) === normalize(subcategory)
        );
    });

    if (!(hasSEO && isSelectedPart) && productMatches.length === 0) {
        notFound();
    }

    const isBattery = normalize(subcategory) === "battery";
    const partLabel = isBattery ? "Battery Replacement" : subcategory.replace(/-/g, " ");
    const modelsform = CarData;
    const cities = CitiesData;
    const relatedCategories = getPartsByCategory(category, subcategory);
    const curatedModels = getCuratedModels(make);
    const topMakeArray = getTopMakesList();

    const allGenerations =
        CarData.find(
            (car) =>
                car.make === make &&
                car.model === model &&
                Array.isArray(car.generations) &&
                car.generations.length > 0
        )?.generations || [];

    // Filter out very old pre-1998 generations unless they are the only ones available
    const modernGenerations = allGenerations.filter(
        (gen) => (gen.end ?? new Date().getFullYear()) >= 1998
    );
    const generations = modernGenerations.length > 0 ? modernGenerations : allGenerations;
    const currentYear = new Date().getFullYear();

    return (
        <div className="p-6 xs:p-3 xxs:p-3 s:p-3 sm:p-4 max-w-6xl mx-auto">
            {/* 1. HERO H1 + PRE-FILLED INQUIRY FORM (ABOVE THE FOLD) */}
            <section className="mt-8 xs:pt-3 s:pt-3">
                <div className="mx-auto xl:ml-20 lg:px-8 xs:px-3">
                    <h1
                        className={`mt-3 text-5xl lg:text-4xl sm:text-xl xs:text-2xl xxs:text-xl md:text-2xl font-head font-extrabold ${playfair_display.className}`}
                    >
                        {isBattery ? (
                            <>
                                {make} {model}{" "}
                                <span className="inline-flex items-center">
                                    Battery Replacement Services in UAE – Dubai &amp; Sharjah
                                    <a href="#myBatteryForm" aria-label="Jump to battery form">
                                        <LinkIcon className="text-blue-500 h-10 w-10 ml-2" />
                                    </a>
                                </span>
                            </>
                        ) : (
                            <>
                                {make} {model}{" "}
                                <span className="text-blue-600">{partLabel}</span> – Genuine, Used &amp; Aftermarket in UAE
                            </>
                        )}
                    </h1>

                    {isBattery ? (
                        <p
                            className={`mt-4 text-xl font-sans text-gray-700 xs:text-base xl:text-lg ${firaSans.className}`}
                        >
                            Car Battery Replacement in Dubai and Sharjah made easy at Home, Office, or Roadside with safe old-battery disposal. Submit your inquiry below for{" "}
                            <span className="font-bold">"{make} {model} battery replacement in Dubai"</span> or{" "}
                            <span className="font-bold">"{make} {model} battery replacement in Sharjah"</span>.
                        </p>
                    ) : (
                        <p
                            className={`mt-4 text-lg font-sans text-gray-700 xs:text-base ${firaSans.className}`}
                        >
                            Select your {make} {model} year below to get fast price quotes for genuine OEM, used, and aftermarket {partLabel.toLowerCase()} with delivery across Dubai, Sharjah, Abu Dhabi, and all UAE emirates.
                        </p>
                    )}
                </div>

                <div className="mt-6">
                    {isBattery ? (
                        <div className="grid grid-cols-2 xs:grid-cols-1 xxs:grid-cols-1 mx-auto xl:px-10 xs:px-3 xxs:px-4 md:px-5 lg:px-6 border-2 p-5 rounded-sm">
                            <div className="mt-10 xs:mt-3">
                                <h2 className={`font-bold text-3xl xs:text-2xl ${playfair_display.className}`}>
                                    {make} {model} On-Site Battery Replacement in Dubai &amp; Sharjah
                                </h2>
                                <ul className="space-y-3 mt-5">
                                    <li className="flex items-start gap-3">
                                        <Clock className="w-5 h-5 text-blue-600 flex-shrink-0 mt-1" />
                                        <span>24/7 emergency car battery replacement services available round the clock</span>
                                    </li>
                                    <li className="flex items-start gap-3">
                                        <Car className="w-5 h-5 text-red-600 flex-shrink-0 mt-1" />
                                        <span>On-site car battery replacement at your location for maximum convenience</span>
                                    </li>
                                    <li className="flex items-start gap-3">
                                        <MapPin className="w-5 h-5 text-black flex-shrink-0 mt-1" />
                                        <span>Fast dispatch across Dubai and Sharjah</span>
                                    </li>
                                    <li className="flex items-start gap-3">
                                        <BadgeCheck className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-1" />
                                        <span>Instant professional installation by certified technicians</span>
                                    </li>
                                    <li className="flex items-start gap-3">
                                        <Recycle className="w-5 h-5 text-green-600 flex-shrink-0 mt-1" />
                                        <span>Safe old battery recycling &amp; disposal</span>
                                    </li>
                                </ul>
                            </div>
                            <div>
                                <FormBattery formsData={modelsform} />
                            </div>
                        </div>
                    ) : (
                        <div className="sm:max-w-xl lg:max-w-2xl md:max-w-xl xl:max-w-2xl mx-auto xs:mx-3 xxs:mx-3 sm:mx-5">
                            <FormMakeModelRender
                                formsData={modelsform}
                                mke={make}
                                modl={model}
                                page={`/${make}/${model}/${category}/${subcategory}`}
                            />
                        </div>
                    )}
                </div>
            </section>

            {/* 2. AVAILABLE SKUS / PRODUCT LISTINGS (WHEN IN CATALOG) */}
            {productMatches.length > 0 && (
                <section className="mt-10">
                    <Product
                        make={make}
                        model={model}
                        subcategory={subcategory}
                        products={productMatches}
                        allProducts={productMatches}
                    />
                </section>
            )}

            {/* 3. GENERATIONS & MODEL YEARS (FITMENT SELECTOR) */}
            {generations.length > 0 && (
                <section className="mt-12" aria-labelledby="generations-heading">
                    <h2
                        id="generations-heading"
                        className={`font-bold text-center text-3xl xs:text-2xl my-3 ${playfair_display.className}`}
                    >
                        <span className="text-blue-600">
                            {make} {model} {partLabel}
                        </span>{" "}
                        by Generation &amp; Model Year
                    </h2>
                    <p className={`text-center text-gray-700 max-w-3xl mx-auto ${firaSans.className}`}>
                        We supply genuine, used, and aftermarket {make} {model} {partLabel.toLowerCase()} across UAE for every generation below. Select your model year to request a quote.
                    </p>

                    <div className="grid md:grid-cols-2 gap-5 mt-8 mx-4 xl:mx-10">
                        {generations.map((gen) => {
                            const end = gen.end ?? currentYear;
                            const years = Array.from(
                                { length: end - gen.start + 1 },
                                (_, i) => gen.start + i
                            );
                            const range = gen.end ? `${gen.start}–${gen.end}` : `${gen.start}–Present`;

                            return (
                                <div key={gen.generation} className="border rounded-md bg-white p-5 shadow-sm">
                                    <h3 className="text-lg font-semibold text-gray-900">
                                        {gen.generation} {make} {model} {partLabel}{" "}
                                        <span className="text-blue-600">({range})</span>
                                    </h3>
                                    <ul className="flex flex-wrap gap-2 mt-4">
                                        {years.map((year) => (
                                            <li key={year}>
                                                <a
                                                    href={isBattery ? "#myBatteryForm" : "#myForm"}
                                                    className="block border rounded-full bg-gray-50 px-4 py-1.5 text-sm font-medium text-gray-800 hover:border-blue-600 hover:text-blue-600"
                                                >
                                                    {`${year} ${make} ${model} ${partLabel}`}
                                                </a>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            );
                        })}
                    </div>
                </section>
            )}

            {/* 4. SIMILAR PARTS IN THE SAME CATEGORY (FIXED SMART ROUTING & ANCHORS) */}
            {relatedCategories.length > 0 && (
                <section className="mt-12 shadow-sm mx-4 lg:max-w-4xl lg:mx-auto xl:mx-10 bg-bglight px-10 xs:px-3 xxs:px-3 rounded-sm">
                    <div className="container py-6">
                        <h2 className={`font-bold text-center text-3xl xs:text-2xl my-3 ${playfair_display.className}`}>
                            Similar {category} Parts for {make} {model}
                        </h2>

                        <ul className="grid grid-cols-3 md:grid-cols-3 sm:grid-cols-2 xs:grid-cols-2 xxs:grid-cols-2 gap-3 xs:gap-2 mt-6">
                            {relatedCategories.map((item, i) => {
                                const hasDedicatedPage =
                                    hasSEO && selectedPartsSet.has(item.parts.toLowerCase());

                                const href = hasDedicatedPage
                                    ? `/search-by-make/${encodeURIComponent(make)}/${encodeURIComponent(model)}/${encodeURIComponent(item.category)}/${encodeURIComponent(item.parts)}`
                                    : `/search-by-part-name/${encodeURIComponent(item.parts)}`;

                                // Keep anchor text honest: full model+part for dedicated pages, generic part name for generic pages
                                const anchorLabel = hasDedicatedPage
                                    ? `${make} ${model} ${item.parts}`
                                    : item.parts;

                                return (
                                    <li key={i} className="h-full">
                                        <Link
                                            href={href}
                                            title={anchorLabel}
                                            className="block border border-blue-800 hover:border-blue-900 bg-white rounded-sm h-full p-3 text-center"
                                        >
                                            <span className="text-center text-black text-base font-medium hover:text-blue-600 font-sans underline">
                                                {anchorLabel}
                                            </span>
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                </section>
            )}

            {/* 5. CONDITION & QUALITY COMPARISON (GENUINE VS AFTERMARKET VS USED) */}
            <section className="mt-12">
                <PartsTypesSection
                    make={make}
                    model={model}
                    category={category}
                    partName={subcategory}
                    subcategory={subcategory}
                />
            </section>

            {/* 6. BATTERY TIPS (BATTERY PAGES ONLY) */}
            {isBattery && (
                <section className="mt-10 px-4">
                    <h2 className={`text-3xl md:text-2xl font-semibold xs:text-2xl py-3 ${playfair_display.className}`}>
                        Common {make} {model} Battery Replacement Signs
                    </h2>
                    <p className={`text-lg font-sans text-gray-700 ${firaSans.className}`}>
                        Dimming headlights, slow engine cranking, or a battery older than 3–4 years in UAE heat are strong signs you need a replacement. Longer drives help maintain charge, and keeping terminals clean prevents premature corrosion.
                    </p>
                </section>
            )}

            {/* 7. GEO-AVAILABILITY ACROSS UAE */}
            {isBattery ? (
                <section className="mt-12">
                    <h2 className={`font-bold text-3xl text-center xs:text-2xl my-3 ${playfair_display.className}`}>
                        <span className="text-blue-600">{make} {model} {subcategory}</span> Replacement Areas in Dubai &amp; Sharjah
                    </h2>
                    <ul className="grid grid-cols-4 md:grid-cols-4 lg:grid-cols-5 mx-4 my-8 gap-2 font-sans">
                        {subCityBattery.map((city) => (
                            <li key={city.id} className="border rounded-md bg-white shadow-sm hover:shadow transition-shadow">
                                <Link
                                    href="/car-battery-replacement-services-in-uae"
                                    title={`${make} ${model} ${subcategory} in ${city.city}`}
                                    className="flex items-center gap-2 p-2 text-sm font-medium"
                                >
                                    <MapPin size={20} color="darkblue" />
                                    <span>{city.city}</span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </section>
            ) : (
                <section className="mt-12">
                    <h2 className={`font-bold text-3xl text-center xs:text-2xl my-3 ${playfair_display.className}`}>
                        Delivery of <span className="text-blue-600">{make} {model} {partLabel}</span> Across UAE
                    </h2>
                    <SearchCity cities={cities} />
                    <ul className="grid grid-cols-4 md:grid-cols-3 sm:grid-cols-2 xs:grid-cols-2 xxs:grid-cols-2 gap-4 xs:gap-2 mt-8">
                        {subCity.map((city) => (
                            <li key={city.id} className="border rounded-md bg-white shadow-sm hover:shadow transition-shadow">
                                <Link
                                    href={`/search-by-brands-in-uae/${encodeURIComponent(make)}/${encodeURIComponent(city.city)}`}
                                    title={`${make} ${model} ${partLabel} in ${city.city}`}
                                    className="block p-3 text-center"
                                >
                                    <h3 className="text-base font-semibold underline">
                                        {make} {model} {partLabel} <span className="text-blue-600">{city.city}</span>
                                    </h3>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            {/* 8. CURATED OTHER MODELS FOR THIS MAKE (INDEXABLE MODELS ONLY, FIXED ANCHOR BUG) */}
            {curatedModels.length > 0 && (
                <section className="mt-12 shadow-sm mx-4 lg:max-w-4xl lg:mx-auto xl:mx-10 bg-bglight px-10 xs:px-3 xxs:px-3 rounded-sm">
                    <div className="container py-6">
                        <h2 className={`font-bold text-center text-3xl xs:text-2xl my-3 ${playfair_display.className}`}>
                            Search <span className="text-blue-600">{partLabel}</span> for Popular {make} Models
                        </h2>
                        <SearchModel make={make} subcategory={subcategory} car={curatedModels} />

                        <ul className="grid grid-cols-4 md:grid-cols-3 sm:grid-cols-3 xs:grid-cols-2 xxs:grid-cols-2 gap-3 xs:gap-2 mt-8">
                            {curatedModels.map((post, i) => {
                                const href = isBattery
                                    ? "/car-battery-replacement-services-in-uae"
                                    : `/search-by-make/${encodeURIComponent(post.make)}/${encodeURIComponent(post.model)}/${encodeURIComponent(category)}/${encodeURIComponent(subcategory)}`;

                                return (
                                    <li key={i} className="h-full">
                                        <Link
                                            href={href}
                                            title={`${post.make} ${post.model} ${partLabel}`}
                                            className="block border border-blue-800 hover:border-blue-900 bg-white rounded-sm h-full p-3 text-center"
                                        >
                                            <span className="text-center text-black text-base font-medium hover:text-blue-600 font-sans underline">
                                                {post.make} {post.model.replace("%2F", "/")}{" "}
                                                <span className="text-blue-600">{partLabel}</span>
                                            </span>
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                </section>
            )}

            {/* 9. CURATED TOP BRANDS FOR THIS PART (TOP 21 MAKES ONLY, UNOPTIMIZED LOGOS TO SAVE VERCEL QUOTA) */}
            <section
                aria-labelledby={`all-${make}-${model}-${subcategory}-brands`}
                className="mt-12 shadow-sm mx-4 lg:max-w-4xl lg:mx-auto xl:mx-10 bg-bglight px-8 md:px-12 xs:px-3 rounded-sm"
            >
                <h2
                    id={`all-${make}-${model}-${subcategory}-brands`}
                    className={`text-3xl text-center md:text-2xl xs:text-xl font-semibold py-5 ${playfair_display.className}`}
                >
                    Search <span className="text-blue-600">{partLabel}</span> for Popular Car Brands in UAE
                </h2>

                <ul className="grid grid-cols-4 md:grid-cols-3 xs:grid-cols-2 xxs:grid-cols-2 sm:grid-cols-3 gap-4 xs:gap-2 pb-8">
                    {topMakeArray.map((p, i) => {
                        const href = isBattery
                            ? "/car-battery-replacement-services-in-uae"
                            : `/search-by-make/${encodeURIComponent(p.make)}/parts/${encodeURIComponent(subcategory)}`;

                        return (
                            <li key={i} className="list-none">
                                <Link
                                    href={href}
                                    title={`${p.make} ${partLabel}`}
                                    className="flex flex-col items-center justify-center border hover:border-blue-600 p-3 rounded-sm bg-white h-full"
                                >
                                    <Image
                                        alt={`${p.make} logo`}
                                        src={`/img/car-logos/${p.img}`}
                                        height={70}
                                        width={70}
                                        unoptimized
                                        className="object-contain"
                                    />
                                    <span
                                        className={`mt-2 px-3 py-1 text-sm font-medium font-sans text-white bg-blue-600 rounded-sm hover:bg-blue-700 text-center ${firaSans.className}`}
                                    >
                                        {p.make} {partLabel}
                                    </span>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            </section>
        </div>
    );
}