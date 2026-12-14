'use client';

import React, { useMemo, useState } from 'react';
import { Fira_Sans } from 'next/font/google';
import { PartInquiryModal } from '../../../components/PartInquiryForm';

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
    const isBattery = targetKey === 'battery';

    const [searchQuery, setSearchQuery] = useState('');
    const [showAll, setShowAll] = useState(false);
    const [selectedRow, setSelectedRow] = useState(null);

    const visibleProducts = useMemo(() => {
        if (!Array.isArray(products) || !targetKey) return [];
        return products.filter((product) => {
            if (!product) return false;
            const subcatKey = normalizePartName(product.subcategory);
            const partNameKey = normalizePartName(product.partname);
            return subcatKey === targetKey || partNameKey === targetKey;
        });
    }, [products, targetKey]);

    const getCompatibilitySummary = (product) => {
        if (!Array.isArray(product.compatibility) || product.compatibility.length === 0) {
            return '';
        }
        return product.compatibility
            .map((c) => {
                if (typeof c === 'string') return c.trim();
                const vehicle = [c.make, c.model].filter(Boolean).join(' ').trim();
                return vehicle ? `${vehicle}${c.years ? ` (${c.years})` : ''}` : '';
            })
            .filter(Boolean)
            .join(', ');
    };

    const filteredProducts = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return visibleProducts;

        return visibleProducts.filter((product) => {
            const partName = (product.partname || '').toLowerCase();
            const partNumber = String(product.partnumber || '').toLowerCase();
            const brand = (
                product.item_specifics?.Brand ||
                product.brand ||
                ''
            ).toLowerCase();
            const compatText = getCompatibilitySummary(product).toLowerCase();

            return (
                partName.includes(q) ||
                partNumber.includes(q) ||
                brand.includes(q) ||
                compatText.includes(q)
            );
        });
    }, [visibleProducts, searchQuery]);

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

    if (visibleProducts.length === 0) {
        return (
            <section
                aria-labelledby="product-results-heading"
                data-component="part-product-list"
                data-part-filter={displayPart}
                className={`s:mt-5 xs:mt-5 xxs:mt-5 sm:mt-7 mt-12 s:mx-2 xs:mx-3 xxs:mx-3 sm:mx-3 mx-5 ${firaSans.className}`}
            >
                <h2 id="product-results-heading" className="text-2xl font-bold text-slate-900 mb-2">
                    {displayPart} Products
                </h2>
                <p className="text-sm text-slate-600">
                    No products found for &ldquo;{displayPart}&rdquo;.
                </p>
            </section>
        );
    }

    const isFiltering = searchQuery.trim() !== '';

    return (
        <section
            aria-labelledby="product-results-heading"
            data-component="part-product-list"
            data-part-filter={displayPart}
            className={`s:mt-5 xs:mt-5 xxs:mt-5 sm:mt-7 mt-12 s:mx-2 xs:mx-3 xxs:mx-3 sm:mx-3 mx-5 ${firaSans.className}`}
        >
            {listJsonLd && (
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(listJsonLd) }}
                />
            )}

            {/* Header + Live Search Filter */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                <div>
                    <h2 id="product-results-heading" className="text-2xl xs:text-xl font-bold text-gray-900">
                        {displayPart} Products ({filteredProducts.length})
                    </h2>
                    <p className="text-sm text-gray-600" role="status" aria-live="polite">
                        {filteredProducts.length} {filteredProducts.length === 1 ? 'Result' : 'Results'} — click &ldquo;{isBattery ? 'Order Now' : 'Get Best Price'}&rdquo; for stock &amp; UAE delivery.
                    </p>
                </div>

                <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setShowAll(false);
                    }}
                    placeholder={`Search ${displayPart} by make, model, OEM #, or year...`}
                    aria-label={`Search ${displayPart} products`}
                    className="border border-gray-300 rounded-md px-3 py-2 text-sm w-full sm:w-72 bg-white focus:outline-none focus:border-blue-600"
                />
            </div>

            {/* Parts Table — All rows rendered in SSR HTML; rows >= 20 toggled via CSS hidden class */}
            <div className="overflow-x-auto border border-gray-200 rounded-md bg-white shadow-sm">
                <table className="w-full text-left border-collapse text-sm">
                    <thead>
                        <tr className="bg-gray-100 border-b border-gray-200 text-gray-800">
                            <th className="py-3 px-4 font-bold">Part Name</th>
                            <th className="py-3 px-4 font-bold">Part / OEM #</th>
                            <th className="py-3 px-4 font-bold">Compatibility</th>
                            <th className="py-3 px-4 font-bold">Brand / Price</th>
                            <th className="py-3 px-4 font-bold text-right">Action</th>
                        </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-200">
                        {filteredProducts.length > 0 ? (
                            filteredProducts.map((product, index) => {
                                const isHiddenRow = !showAll && !isFiltering && index >= 20;

                                const compat =
                                    Array.isArray(product.compatibility) && product.compatibility.length > 0
                                        ? product.compatibility[0]
                                        : null;

                                const compatSummary = getCompatibilitySummary(product);
                                const vehicleLabel = compat
                                    ? [compat.make, compat.model, compat.years ? `(${compat.years})` : '']
                                        .filter(Boolean)
                                        .join(' ')
                                    : '';

                                const rawBrand = String(
                                    product.item_specifics?.Brand || product.brand || ''
                                ).trim();
                                const brandLabel =
                                    rawBrand && !/^\d+$/.test(rawBrand)
                                        ? rawBrand
                                        : 'OEM / Aftermarket';

                                const numericPrice = Number(product.pricing?.price || 0);
                                const hasPrice = numericPrice > 1;
                                const partLabel = product.partname || displayPart;

                                return (
                                    <tr
                                        key={product.id ?? `${partLabel}-${index}`}
                                        className={`${isHiddenRow ? 'hidden' : ''} hover:bg-blue-50/50 transition-colors`}
                                        itemScope
                                        itemType="https://schema.org/Product"
                                    >
                                        {/* Part Name */}
                                        <td className="py-3 px-4 font-semibold text-gray-900">
                                            <span itemProp="name">{partLabel}</span>
                                            {vehicleLabel && (
                                                <span className="block text-xs font-normal text-gray-500">
                                                    {vehicleLabel}
                                                </span>
                                            )}
                                            <meta itemProp="brand" content={brandLabel} />
                                            <meta itemProp="category" content={product.category || 'Auto Parts'} />
                                            <meta
                                                itemProp="description"
                                                content={`${partLabel} compatible with ${compatSummary || displayPart}`.trim()}
                                            />
                                        </td>

                                        {/* OEM / Part Number */}
                                        <td className="py-3 px-4 font-mono text-xs text-gray-800 whitespace-nowrap">
                                            <span itemProp="mpn">{product.partnumber || '—'}</span>
                                        </td>

                                        {/* Compatibility */}
                                        <td className="py-3 px-4 text-gray-700">
                                            <span itemProp="compatibility">
                                                {compatSummary || 'Multiple Vehicles'}
                                            </span>
                                        </td>

                                        {/* Brand & Price */}
                                        <td className="py-3 px-4 whitespace-nowrap">
                                            <span className="block text-xs text-gray-600">
                                                {brandLabel}
                                            </span>
                                            <span className="font-bold text-blue-600">
                                                {hasPrice
                                                    ? `${product.pricing.currency || 'AED'} ${numericPrice.toLocaleString()}`
                                                    : 'Price on Request'}
                                            </span>

                                            {hasPrice && (
                                                <div
                                                    itemProp="offers"
                                                    itemScope
                                                    itemType="https://schema.org/Offer"
                                                >
                                                    <meta
                                                        itemProp="priceCurrency"
                                                        content={product.pricing.currency || 'AED'}
                                                    />
                                                    <meta
                                                        itemProp="price"
                                                        content={String(numericPrice)}
                                                    />
                                                    <link
                                                        itemProp="availability"
                                                        href="https://schema.org/InStock"
                                                    />
                                                    <meta
                                                        itemProp="sku"
                                                        content={String(product.item_specifics?.sku || product.partnumber || '')}
                                                    />
                                                </div>
                                            )}
                                        </td>

                                        {/* Action Button */}
                                        <td className="py-3 px-4 text-right whitespace-nowrap">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setSelectedRow({
                                                        product,
                                                        vehicleLabel: vehicleLabel || compatSummary,
                                                    })
                                                }
                                                className="rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-bold px-4 py-2 shadow-sm transition focus:outline-none focus:ring-2 focus:ring-green-600/40"
                                            >
                                                {isBattery ? 'Order Now' : 'Get Best Price'}
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })
                        ) : (
                            <tr>
                                <td colSpan={5} className="py-6 px-4 text-center text-gray-600">
                                    No {displayPart} products matched &ldquo;{searchQuery}&rdquo;. Try clearing your search.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Show All / Collapse Toggle */}
            {!isFiltering && filteredProducts.length > 20 && (
                <div className="mt-4 text-center">
                    <button
                        type="button"
                        onClick={() => setShowAll((prev) => !prev)}
                        className="inline-flex items-center gap-2 rounded-md border border-blue-600 bg-white px-5 py-2 text-sm font-semibold text-blue-600 hover:bg-blue-50 transition-colors"
                    >
                        {showAll
                            ? 'Show Top 20 Parts'
                            : `Show All ${filteredProducts.length} ${displayPart} Parts`}
                    </button>
                </div>
            )}

            {/* Single Shared PartInquiryModal */}
            <PartInquiryModal
                isOpen={Boolean(selectedRow)}
                onClose={() => setSelectedRow(null)}
                product={selectedRow?.product}
                subcategory={selectedRow?.product?.subcategory || displayPart}
                vehicle={selectedRow?.vehicleLabel || ''}
            />
        </section>
    );
}