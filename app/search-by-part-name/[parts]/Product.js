'use client';

import React, { useMemo } from 'react';
import { Fira_Sans } from 'next/font/google';
import Image from 'next/image';
import Link from 'next/link';

const firaSans = Fira_Sans({
    weight: ['400', '700'],
    subsets: ['latin'],
    display: 'swap',
    variable: '--font-fira-sans',
});

function normalizePartName(value) {
    if (!value) return '';
    let str = String(value);
    try {
        str = decodeURIComponent(str);
    } catch {
        // Keep raw string if already decoded or malformed percent sign
    }
    return str
        .replace(/\+/g, ' ')
        .replace(/[-_]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();
}

function formatPartLabel(value) {
    if (!value) return 'Auto Parts';
    let str = String(value);
    try {
        str = decodeURIComponent(str);
    } catch {
        // Keep raw string
    }
    return str.replace(/\+/g, ' ').replace(/\s+/g, ' ').trim();
}

export default function Product({ products = [], parts = '' }) {
    const displayPart = formatPartLabel(parts);
    const targetKey = normalizePartName(parts);

    const visibleProducts = useMemo(() => {
        if (!Array.isArray(products) || !targetKey) return [];
        return products.filter((product) => {
            if (!product) return false;
            const subcatKey = normalizePartName(product.subcategory);
            const partNameKey = normalizePartName(product.partname);
            return subcatKey === targetKey || partNameKey === targetKey;
        });
    }, [products, targetKey]);

    const listJsonLd = useMemo(() => {
        if (!visibleProducts.length) return null;
        return {
            '@context': 'https://schema.org',
            '@type': 'ItemList',
            name: `${displayPart} Spare Parts`,
            numberOfItems: visibleProducts.length,
            itemListElement: visibleProducts.slice(0, 30).map((product, index) => {
                const compat =
                    Array.isArray(product.compatibility) && product.compatibility.length > 0
                        ? product.compatibility[0]
                        : null;
                const make = compat?.make || '';
                const model = compat?.model || '';
                const years = compat?.years || '';
                const titleText = [make, model, years, product.partname]
                    .filter(Boolean)
                    .join(' ')
                    .trim();

                return {
                    '@type': 'ListItem',
                    position: index + 1,
                    item: {
                        '@type': 'Product',
                        name: titleText || product.partname || displayPart,
                        mpn: product.partnumber || undefined,
                        sku: product.item_specifics?.sku || product.partnumber || undefined,
                        brand: product.item_specifics?.Brand
                            ? { '@type': 'Brand', name: product.item_specifics.Brand }
                            : undefined,
                        category: product.category || 'Auto Spare Parts',
                        offers:
                            product.pricing?.price != null
                                ? {
                                    '@type': 'Offer',
                                    priceCurrency: product.pricing.currency || 'AED',
                                    price: product.pricing.price,
                                    availability: 'https://schema.org/InStock',
                                }
                                : undefined,
                    },
                };
            }),
        };
    }, [visibleProducts, displayPart]);

    return (
        <section
            aria-labelledby="product-results-heading"
            data-component="part-product-list"
            data-part-filter={displayPart}
            className="s:mt-5 xs:mt-5 xxs:mt-5 sm:mt-7 mt-12 s:mx-2 xs:mx-3 xxs:mx-3 sm:mx-3 mx-5"
        >
            {listJsonLd && (
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(listJsonLd) }}
                />
            )}

            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <h2 id="product-results-heading" className="text-2xl font-bold text-slate-900">
                    {displayPart} Products
                </h2>
                <p className="text-sm font-medium text-slate-600" role="status" aria-live="polite">
                    {visibleProducts.length} {visibleProducts.length === 1 ? 'Result' : 'Results'}
                </p>
            </div>

            <ul className="grid s:grid-cols-2 xs:grid-cols-2 xxs:grid-cols-2 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 xxl:grid-cols-5 s:gap-2 xs:gap-2 xxs:gap-2 sm:gap-2 md:gap-2 lg:gap-3 xl:gap-3 xxl:gap-3 gap-6">
                {visibleProducts.length > 0 ? (
                    visibleProducts.map((product, idx) => {
                        const compat =
                            Array.isArray(product.compatibility) && product.compatibility.length > 0
                                ? product.compatibility[0]
                                : null;

                        const make = compat?.make || '';
                        const model = compat?.model || '';
                        const years = compat?.years || '';
                        const partLabel = product.partname || displayPart;
                        const titleText = [make, model, years, partLabel].filter(Boolean).join(' ').trim();

                        const slug = `${partLabel}-${make}-${model}${years ? `-${years}` : ''}-${product.partnumber || ''
                            }-${product.id ?? idx}`;

                        const detailHref = `/search-by-make/${encodeURIComponent(make)}/${encodeURIComponent(
                            model
                        )}/${encodeURIComponent(product.category || 'Auto Parts')}/${encodeURIComponent(
                            displayPart
                        )}/${encodeURIComponent(slug)}`;

                        const imgSrc =
                            product.image && String(product.image).trim()
                                ? String(product.image).trim()
                                : '/img/car-spare-parts.png';

                        return (
                            <li
                                key={product.id ?? `${slug}-${idx}`}
                                className="flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white transition-shadow hover:shadow-md"
                                itemScope
                                itemType="https://schema.org/Product"
                            >
                                <Link
                                    href={detailHref}
                                    className="flex h-full flex-col"
                                    title={titleText}
                                >
                                    <figure className="relative aspect-square w-full bg-white">
                                        <Image
                                            src={imgSrc}
                                            alt={titleText || partLabel}
                                            fill
                                            className="object-contain p-2"
                                            itemProp="image"
                                        />
                                    </figure>

                                    <figcaption className="flex flex-1 flex-col justify-between p-3">
                                        <div>
                                            <h3 className="line-clamp-3 text-sm font-semibold text-slate-900" itemProp="name">
                                                {titleText}
                                            </h3>
                                            {product.pricing?.price != null && (
                                                <p
                                                    className={`mt-1.5 text-sm font-bold text-blue-600 ${firaSans.className}`}
                                                >
                                                    {product.pricing.currency || 'AED'} {product.pricing.price}
                                                </p>
                                            )}
                                        </div>

                                        {product.partnumber && (
                                            <p className="mt-2 text-xs text-slate-600">
                                                Part #: <span itemProp="mpn">{product.partnumber}</span>
                                            </p>
                                        )}

                                        <meta itemProp="brand" content={product.item_specifics?.Brand || ''} />
                                        <meta itemProp="category" content={product.category || 'Auto Parts'} />
                                        <meta
                                            itemProp="description"
                                            content={`${partLabel} compatible with ${make} ${model} ${years}`.trim()}
                                        />
                                    </figcaption>
                                </Link>

                                {product.pricing?.price != null && (
                                    <div itemProp="offers" itemScope itemType="https://schema.org/Offer">
                                        <meta
                                            itemProp="priceCurrency"
                                            content={product.pricing.currency || 'AED'}
                                        />
                                        <meta itemProp="price" content={product.pricing.price} />
                                        <link itemProp="availability" href="https://schema.org/InStock" />
                                        <meta
                                            itemProp="sku"
                                            content={product.item_specifics?.sku || product.partnumber || ''}
                                        />
                                    </div>
                                )}
                            </li>
                        );
                    })
                ) : (
                    <li className="col-span-full py-4 text-center text-sm text-slate-600">
                        No products found for &ldquo;{displayPart}&rdquo;.
                    </li>
                )}
            </ul>
        </section>
    );
}