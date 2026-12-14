"use client";

import { Fira_Sans } from "next/font/google";
import React, { useMemo, useState } from "react";
import { PartInquiryModal } from "../../../components/PartInquiryForm";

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

export default function Product({ make, products = [], allProducts = [] }) {
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedModel, setSelectedModel] = useState("All");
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

    const availableModels = useMemo(() => {
        const set = new Set();
        visibleProducts.forEach((product) => {
            product.compatibility?.forEach((compat) => {
                if (
                    compat.make?.toLowerCase() === make?.toLowerCase() &&
                    compat.model
                ) {
                    set.add(compat.model.trim());
                }
            });
        });
        return ["All", ...Array.from(set)];
    }, [visibleProducts, make]);

    const filteredProducts = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();

        return visibleProducts.filter((product) => {
            if (selectedModel !== "All") {
                const matchesModel = product.compatibility?.some(
                    (c) =>
                        c.make?.toLowerCase() === make?.toLowerCase() &&
                        c.model?.trim().toLowerCase() === selectedModel.toLowerCase()
                );
                if (!matchesModel) return false;
            }

            if (!q) return true;

            const partName = (product.partname || "").toLowerCase();
            const partNumber = String(product.partnumber || "").toLowerCase();
            const subcat = (product.subcategory || "").toLowerCase();
            const brand = (
                product.item_specifics?.Brand ||
                product.brand ||
                ""
            ).toLowerCase();
            const compatSummary = getMakeCompatibilitySummary(product).toLowerCase();

            return (
                partName.includes(q) ||
                partNumber.includes(q) ||
                subcat.includes(q) ||
                brand.includes(q) ||
                compatSummary.includes(q)
            );
        });
    }, [visibleProducts, selectedModel, searchQuery, make]);

    if (visibleProducts.length === 0) return null;

    const isFiltering = searchQuery.trim() !== "" || selectedModel !== "All";

    return (
        <section
            className={`mt-12 mx-5 xs:mx-3 sm:mx-3 xxs:mx-3 ${firaSans.className}`}
            aria-labelledby="make-parts-table-heading"
        >
            {/* Header + Search Input */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                <div>
                    <h2
                        id="make-parts-table-heading"
                        className="text-2xl xs:text-xl font-bold text-gray-900"
                    >
                        {make} Spare Parts Catalog ({filteredProducts.length})
                    </h2>
                    <p className="text-sm text-gray-600">
                        Filter by model, part name, OEM #, or year and click &ldquo;Get Best Price&rdquo; for availability &amp; UAE delivery.
                    </p>
                </div>

                <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setShowAll(false);
                    }}
                    placeholder={`Search ${make} part name, OEM #, or year...`}
                    aria-label={`Search ${make} parts`}
                    className="border border-gray-300 rounded-md px-3 py-2 text-sm w-full sm:w-72 bg-white focus:outline-none focus:border-blue-600"
                />
            </div>

            {/* Model Filter Pills */}
            {availableModels.length > 2 && (
                <div className="flex flex-wrap gap-2 mb-4">
                    {availableModels.map((mod) => {
                        const active = selectedModel === mod;
                        return (
                            <button
                                key={mod}
                                type="button"
                                onClick={() => {
                                    setSelectedModel(mod);
                                    setShowAll(false);
                                }}
                                className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${active
                                    ? "bg-blue-600 text-white border-blue-600"
                                    : "bg-white text-gray-700 border-gray-300 hover:border-blue-600 hover:text-blue-600"
                                    }`}
                            >
                                {mod}
                            </button>
                        );
                    })}
                </div>
            )}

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
                                    product.compatibility.find(
                                        (c) => c.make?.toLowerCase() === make?.toLowerCase()
                                    ) || null;

                                const compatibilitySummary = getMakeCompatibilitySummary(product);
                                const displayYears = expandYears(compat?.years);
                                const vehicleLabel = [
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
                                        {/* Part Name & Model */}
                                        <td className="py-3 px-4 font-semibold text-gray-900">
                                            <span itemProp="name">{product.partname}</span>
                                            <span className="block text-xs font-normal text-gray-500">
                                                {vehicleLabel}
                                            </span>
                                            <meta itemProp="brand" content={brandLabel} />
                                            <meta itemProp="category" content={product.category} />
                                            <meta
                                                itemProp="description"
                                                content={`${product.partname} compatible with ${make} ${compat?.model || ""} ${displayYears}`}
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
                                                        vehicleLabel,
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
                                    No {make} parts matched &ldquo;{searchQuery}&rdquo;. Try clearing your filters or submit the inquiry form above.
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
                            : `Show All ${filteredProducts.length} ${make} Parts`}
                    </button>
                </div>
            )}

            {/* Single Shared PartInquiryModal */}
            <PartInquiryModal
                isOpen={Boolean(selectedRow)}
                onClose={() => setSelectedRow(null)}
                product={selectedRow?.product}
                subcategory={selectedRow?.product?.subcategory || ""}
                vehicle={selectedRow?.vehicleLabel || make}
            />
        </section>
    );
}