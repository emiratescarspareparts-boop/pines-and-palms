"use client";

import { Fira_Sans } from "next/font/google";
import React, { useMemo, useState } from "react";
import { PartInquiryModal } from "../../../../components/PartInquiryForm";

const firaSans = Fira_Sans({
    weight: ["400", "700"],
    subsets: ["latin"],
    display: "swap",
    variable: "--font-fira-sans",
});

// Expands "2008-2011" -> "2008, 2009, 2010, 2011"
// Also handles "2005, 2008-2010" -> "2005, 2008, 2009, 2010"
const expandYears = (years) => {
    if (!years) return "";
    const result = [];

    years
        .toString()
        .split(",")
        .forEach((part) => {
            const p = part.trim();
            if (!p) return;

            if (p.includes("-")) {
                const [start, end] = p.split("-").map((y) => parseInt(y.trim(), 10));
                if (!isNaN(start) && !isNaN(end) && start <= end) {
                    for (let year = start; year <= end; year++) {
                        result.push(year.toString());
                    }
                    return;
                }
            }
            result.push(p);
        });

    return result.join(", ");
};

export default function Product({
    make,
    city = "",
    products = [],
    allProducts = [],
}) {
    const [searchQuery, setSearchQuery] = useState("");
    const [showAll, setShowAll] = useState(false);
    const [selectedRow, setSelectedRow] = useState(null);

    const sourceList = products.length > 0 ? products : allProducts;

    const visibleProducts = useMemo(() => {
        return sourceList.filter((product) =>
            product.compatibility?.some(
                (c) => c.make?.toLowerCase() === make?.toLowerCase()
            )
        );
    }, [sourceList, make]);

    const getMakeCompatibilitySummary = (product) => {
        const modelYearsMap = {};

        product.compatibility?.forEach((compat) => {
            if (
                compat.make?.toLowerCase() === make?.toLowerCase() &&
                compat.model
            ) {
                const mod = compat.model.trim();
                if (!modelYearsMap[mod]) {
                    modelYearsMap[mod] = new Set();
                }

                if (compat.years) {
                    compat.years
                        .toString()
                        .split(",")
                        .forEach((part) => {
                            const p = part.trim();
                            if (!p) return;
                            if (p.includes("-")) {
                                const [start, end] = p
                                    .split("-")
                                    .map((y) => parseInt(y.trim(), 10));
                                if (!isNaN(start) && !isNaN(end) && start <= end) {
                                    for (let year = start; year <= end; year++) {
                                        modelYearsMap[mod].add(year.toString());
                                    }
                                    return;
                                }
                            }
                            modelYearsMap[mod].add(p);
                        });
                }
            }
        });

        return Object.entries(modelYearsMap)
            .map(([mod, yearsSet]) => {
                const years = Array.from(yearsSet).sort(
                    (a, b) => parseInt(a, 10) - parseInt(b, 10)
                );
                if (years.length === 0) return mod;
                if (years.length === 1) return `${mod} (${years[0]})`;
                return `${mod} (${years[0]}-${years[years.length - 1]})`;
            })
            .join(", ");
    };

    const filteredProducts = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return visibleProducts;

        return visibleProducts.filter((product) => {
            const compat =
                product.compatibility?.find(
                    (c) => c.make?.toLowerCase() === make?.toLowerCase()
                ) || null;

            const partName = (product.partname || "").toLowerCase();
            const partNumber = String(product.partnumber || "").toLowerCase();
            const modelName = (compat?.model || "").toLowerCase();
            const compatSummary = getMakeCompatibilitySummary(product).toLowerCase();
            const brand = (
                product.item_specifics?.Brand ||
                product.brand ||
                ""
            ).toLowerCase();

            return (
                partName.includes(q) ||
                partNumber.includes(q) ||
                modelName.includes(q) ||
                compatSummary.includes(q) ||
                brand.includes(q)
            );
        });
    }, [visibleProducts, searchQuery, make]);

    if (visibleProducts.length === 0) return null;

    const isFiltering = searchQuery.trim() !== "";
    const locationSuffix = city ? ` in ${city}` : "";

    return (
        <section
            className={`mt-12 mx-5 xs:mx-3 sm:mx-3 xxs:mx-3 ${firaSans.className}`}
            aria-labelledby="make-location-parts-heading"
        >
            {/* Header + Live Search Filter */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                <div>
                    <h2
                        id="make-location-parts-heading"
                        className="text-2xl xs:text-xl font-bold text-gray-900"
                    >
                        {make} Spare Parts{locationSuffix} ({filteredProducts.length})
                    </h2>
                    <p className="text-sm text-gray-600">
                        Search by model, part name, OEM #, or year and click &ldquo;Get Best Price&rdquo; for availability{locationSuffix}.
                    </p>
                </div>

                <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setShowAll(false);
                    }}
                    placeholder={`Search ${make} model, part, or OEM #...`}
                    aria-label={`Search ${make} spare parts${locationSuffix}`}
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
                                    product.compatibility?.find(
                                        (c) => c.make?.toLowerCase() === make?.toLowerCase()
                                    ) || null;

                                const compatibilitySummary = getMakeCompatibilitySummary(product);
                                const displayYears = expandYears(compat?.years);
                                const fitmentText = [
                                    make,
                                    compat?.model || "",
                                    displayYears ? `(${displayYears})` : "",
                                ]
                                    .filter(Boolean)
                                    .join(" ");

                                const rawBrand = String(
                                    product.item_specifics?.Brand || product.brand || ""
                                ).trim();
                                const brandLabel =
                                    rawBrand && !/^\d+$/.test(rawBrand)
                                        ? rawBrand
                                        : "OEM / Aftermarket";

                                const numericPrice = Number(product.pricing?.price || 0);
                                const hasPrice = numericPrice > 1;
                                const isBattery =
                                    (product.subcategory || "").toLowerCase() === "battery";

                                return (
                                    <tr
                                        key={product.id}
                                        className={`${isHiddenRow ? "hidden" : ""} hover:bg-blue-50/50 transition-colors`}
                                        itemScope
                                        itemType="https://schema.org/Product"
                                    >
                                        {/* Part Name */}
                                        <td className="py-3 px-4 font-semibold text-gray-900">
                                            <span itemProp="name">{product.partname}</span>
                                            <span className="block text-xs font-normal text-gray-500">
                                                {fitmentText}
                                            </span>
                                            <meta itemProp="brand" content={brandLabel} />
                                            <meta itemProp="category" content={product.category} />
                                            <meta
                                                itemProp="description"
                                                content={`${product.partname} compatible with ${fitmentText}${locationSuffix}`}
                                            />
                                        </td>

                                        {/* OEM / Part Number */}
                                        <td className="py-3 px-4 font-mono text-xs text-gray-800 whitespace-nowrap">
                                            <span itemProp="mpn">{product.partnumber || "—"}</span>
                                        </td>

                                        {/* Compatibility */}
                                        <td className="py-3 px-4 text-gray-700">
                                            <span itemProp="compatibility">
                                                {compatibilitySummary || make}
                                            </span>
                                        </td>

                                        {/* Brand & Price */}
                                        <td className="py-3 px-4 whitespace-nowrap">
                                            <span className="block text-xs text-gray-600">
                                                {brandLabel}
                                            </span>
                                            <span className="font-bold text-blue-600">
                                                {hasPrice
                                                    ? `${product.pricing.currency} ${numericPrice.toLocaleString()}`
                                                    : "Price on Request"}
                                            </span>

                                            {hasPrice && (
                                                <div
                                                    itemProp="offers"
                                                    itemScope
                                                    itemType="https://schema.org/Offer"
                                                >
                                                    <meta
                                                        itemProp="priceCurrency"
                                                        content={product.pricing.currency}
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
                                                        content={String(product.sku || product.partnumber)}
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
                                                        fitmentText,
                                                    })
                                                }
                                                className="rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-bold px-4 py-2 shadow-sm transition focus:outline-none focus:ring-2 focus:ring-green-600/40"
                                            >
                                                {isBattery ? "Order Now" : "Get Best Price"}
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })
                        ) : (
                            <tr>
                                <td colSpan={5} className="py-6 px-4 text-center text-gray-600">
                                    No {make} parts matched &ldquo;{searchQuery}&rdquo;{locationSuffix}. Try clearing your search or submit the inquiry form above.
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
                            ? "Show Top 20 Parts"
                            : `Show All ${filteredProducts.length} ${make} Parts${locationSuffix}`}
                    </button>
                </div>
            )}

            {/* Single Shared PartInquiryModal */}
            <PartInquiryModal
                isOpen={Boolean(selectedRow)}
                onClose={() => setSelectedRow(null)}
                product={selectedRow?.product}
                subcategory={selectedRow?.product?.subcategory || ""}
                vehicle={
                    selectedRow
                        ? `${selectedRow.fitmentText}${locationSuffix}`
                        : `${make}${locationSuffix}`
                }
            />
        </section>
    );
}