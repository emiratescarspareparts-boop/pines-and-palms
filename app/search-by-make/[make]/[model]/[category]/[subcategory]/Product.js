"use client";

import { Fira_Sans } from "next/font/google";
import React, { useMemo, useState } from "react";
import { PartInquiryModal } from "../../../../../../components/PartInquiryForm"; // adjust relative path if needed

const firaSans = Fira_Sans({
    weight: ["400", "700"],
    subsets: ["latin"],
    display: "swap",
    variable: "--font-fira-sans",
});

export default function Product({ make, products = [], model, subcategory }) {
    const [searchQuery, setSearchQuery] = useState("");
    const [showAll, setShowAll] = useState(false);
    const [selectedRow, setSelectedRow] = useState(null);

    const isBattery = decodeURIComponent(subcategory || "") === "Battery";

    const visibleProducts = useMemo(() => {
        return products.filter((product) =>
            product.compatibility?.some(
                (c) =>
                    c.make?.toLowerCase() === make.toLowerCase() &&
                    c.model?.toLowerCase() === model.toLowerCase()
            )
        );
    }, [products, make, model]);

    const getProductCompatibility = (product) => {
        const modelYearsMap = {};

        product.compatibility?.forEach((compat) => {
            if (
                compat.make?.toLowerCase() === make.toLowerCase() &&
                compat.model &&
                compat.years
            ) {
                const mod = compat.model;
                const yearString = compat.years.toString();

                if (!modelYearsMap[mod]) {
                    modelYearsMap[mod] = new Set();
                }

                if (yearString.includes(",")) {
                    yearString.split(",").forEach((y) => {
                        const year = y.trim();
                        if (year) modelYearsMap[mod].add(year);
                    });
                } else if (yearString.includes("-")) {
                    const [start, end] = yearString
                        .split("-")
                        .map((y) => parseInt(y.trim(), 10));
                    for (let year = start; year <= end; year++) {
                        modelYearsMap[mod].add(year.toString());
                    }
                } else {
                    modelYearsMap[mod].add(yearString.trim());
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

    const getMakeModelYearsOfProduct = (product) => {
        const yearsSet = new Set();

        product.compatibility?.forEach((compat) => {
            if (
                compat.make?.toLowerCase() === make.toLowerCase() &&
                compat.model?.toLowerCase() === model.toLowerCase() &&
                compat.years
            ) {
                const yearString = compat.years.toString();

                if (yearString.includes(",")) {
                    yearString.split(",").forEach((y) => {
                        const year = y.trim();
                        if (year) yearsSet.add(year);
                    });
                } else if (yearString.includes("-")) {
                    const [start, end] = yearString
                        .split("-")
                        .map((y) => parseInt(y.trim(), 10));
                    for (let year = start; year <= end; year++) {
                        yearsSet.add(year.toString());
                    }
                } else {
                    yearsSet.add(yearString.trim());
                }
            }
        });

        return Array.from(yearsSet)
            .sort((a, b) => parseInt(a, 10) - parseInt(b, 10))
            .join(", ");
    };

    const filteredProducts = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return visibleProducts;

        return visibleProducts.filter((product) => {
            const partName = (product.partname || "").toLowerCase();
            const partNumber = String(product.partnumber || "").toLowerCase();
            const brand = (
                product.item_specifics?.Brand ||
                product.brand ||
                ""
            ).toLowerCase();
            const years = getMakeModelYearsOfProduct(product).toLowerCase();

            return (
                partName.includes(q) ||
                partNumber.includes(q) ||
                brand.includes(q) ||
                years.includes(q)
            );
        });
    }, [visibleProducts, searchQuery]);

    if (visibleProducts.length === 0) return null;

    const isFiltering = searchQuery.trim() !== "";

    return (
        <section
            className={`mt-10 mx-4 xs:mx-2 sm:mx-3 ${firaSans.className}`}
            aria-labelledby="parts-table-heading"
        >
            {/* Header + Live Search Filter */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                <div>
                    <h2
                        id="parts-table-heading"
                        className="text-2xl xs:text-xl font-bold text-gray-900"
                    >
                        Available {make} {model} {subcategory} Parts ({filteredProducts.length})
                    </h2>
                    <p className="text-sm text-gray-600">
                        Click &ldquo;{isBattery ? "Order Now" : "Get Best Price"}&rdquo; on any part number to check stock &amp; UAE delivery pricing.
                    </p>
                </div>

                <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setShowAll(false);
                    }}
                    placeholder="Search part name, OEM #, or year..."
                    aria-label="Filter parts table"
                    className="border border-gray-300 rounded-md px-3 py-2 text-sm w-full sm:w-72 bg-white focus:outline-none focus:border-blue-600"
                />
            </div>

            {/* Responsive Table — All rows stay in SSR HTML; rows >= 20 use CSS hidden class */}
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
                                    product.compatibility.find(
                                        (c) =>
                                            c.make?.toLowerCase() === make.toLowerCase() &&
                                            c.model?.toLowerCase() === model.toLowerCase()
                                    ) ||
                                    product.compatibility.find(
                                        (c) => c.make?.toLowerCase() === make.toLowerCase()
                                    ) ||
                                    null;

                                const compatibilityString = getProductCompatibility(product);
                                const yearString = getMakeModelYearsOfProduct(product);

                                const rawBrand = String(
                                    product.item_specifics?.Brand || product.brand || ""
                                ).trim();
                                const brandLabel =
                                    rawBrand && !/^\d+$/.test(rawBrand)
                                        ? rawBrand
                                        : "OEM / Aftermarket";

                                const numericPrice = Number(product.pricing?.price || 0);
                                const hasPrice = numericPrice > 1;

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
                                                {make} {model} {yearString ? `(${yearString})` : ""}
                                            </span>
                                            <meta itemProp="brand" content={brandLabel} />
                                            <meta itemProp="category" content={product.category} />
                                            <meta
                                                itemProp="description"
                                                content={`${product.partname} compatible with ${make} ${compat?.model || model} ${yearString}`}
                                            />
                                        </td>

                                        {/* OEM / Part Number */}
                                        <td className="py-3 px-4 font-mono text-xs text-gray-800 whitespace-nowrap">
                                            <span itemProp="mpn">{product.partnumber || "—"}</span>
                                        </td>

                                        {/* Compatibility */}
                                        <td className="py-3 px-4 text-gray-700">
                                            <span itemProp="compatibility">
                                                {compatibilityString || compat?.years || `${make} ${model}`}
                                            </span>
                                        </td>

                                        {/* Brand & Pricing */}
                                        <td className="py-3 px-4 whitespace-nowrap">
                                            <span className="block text-xs text-gray-600">{brandLabel}</span>
                                            <span className="font-bold text-blue-600">
                                                {hasPrice
                                                    ? `${product.pricing.currency} ${numericPrice.toLocaleString()}`
                                                    : "Price on Request"}
                                            </span>

                                            {hasPrice && (
                                                <div itemProp="offers" itemScope itemType="https://schema.org/Offer">
                                                    <meta itemProp="priceCurrency" content={product.pricing.currency} />
                                                    <meta itemProp="price" content={String(numericPrice)} />
                                                    <link itemProp="availability" href="https://schema.org/InStock" />
                                                    <meta itemProp="sku" content={String(product.sku || product.partnumber)} />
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
                                                        yearString,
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
                                    No matching parts found for &ldquo;{searchQuery}&rdquo;. Try clearing your filter or use the inquiry form above.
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
                            : `Show All ${filteredProducts.length} ${make} ${model} ${subcategory} Parts`}
                    </button>
                </div>
            )}

            {/* Single Shared PartInquiryModal Instance */}
            <PartInquiryModal
                isOpen={Boolean(selectedRow)}
                onClose={() => setSelectedRow(null)}
                product={selectedRow?.product}
                subcategory={subcategory}
                vehicle={
                    selectedRow
                        ? `${make} ${model}${selectedRow.yearString ? ` (${selectedRow.yearString})` : ""}`
                        : `${make} ${model}`
                }
            />
        </section>
    );
}