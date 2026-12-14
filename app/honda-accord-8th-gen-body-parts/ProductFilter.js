"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Fira_Sans, Playfair_Display } from "next/font/google";
import { Menu, X } from "lucide-react";
import { PartInquiryModal } from "../../components/PartInquiryForm";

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

export default function ProductFilter({
    make,
    model,
    products = [],
    allProducts = [],
    searchParams = {},
}) {
    const router = useRouter();
    const [localQuery, setLocalQuery] = useState(searchParams.search || "");
    const [suggestions, setSuggestions] = useState([]);
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const [categoryQuery, setCategoryQuery] = useState("");
    const [engineQuery, setEngineQuery] = useState("");
    const [compatQuery, setCompatQuery] = useState("");
    const [showAll, setShowAll] = useState(false);
    const [selectedRow, setSelectedRow] = useState(null);

    const sourceList = products.length > 0 ? products : allProducts;

    // Selected filters from URL
    const selectedCategories = Array.isArray(searchParams["categories"])
        ? searchParams["categories"]
        : searchParams["categories"]
            ? [searchParams["categories"]]
            : [];

    const selectedEngines = Array.isArray(searchParams["engine"])
        ? searchParams["engine"]
        : searchParams["engine"]
            ? [searchParams["engine"]]
            : [];

    const selectedCompat = Array.isArray(searchParams["compatibility"])
        ? searchParams["compatibility"]
        : searchParams["compatibility"]
            ? [searchParams["compatibility"]]
            : [];

    // Build filter sidebar options
    const categories = useMemo(
        () => [...new Set(sourceList.map((item) => item.category).filter(Boolean))],
        [sourceList]
    );

    const engines = useMemo(
        () => [...new Set(sourceList.flatMap((item) => item.engine || []).filter(Boolean))],
        [sourceList]
    );

    const compatibilities = useMemo(
        () => [
            ...new Set(
                sourceList.flatMap((item) =>
                    (item.compatibility || []).map((c) =>
                        typeof c === "string"
                            ? c
                            : `${c.make || ""} ${c.model || ""} ${c.years ? `(${c.years})` : ""}`.trim()
                    )
                ).filter(Boolean)
            ),
        ],
        [sourceList]
    );

    const filteredCategories = categories.filter((cat) =>
        cat.toLowerCase().includes(categoryQuery.toLowerCase())
    );

    const filteredEngines = engines.filter((eng) =>
        eng.toLowerCase().includes(engineQuery.toLowerCase())
    );

    const filteredCompatibilities = compatibilities.filter((comp) =>
        comp.toLowerCase().includes(compatQuery.toLowerCase())
    );

    const updateURLAndFilter = (searchValue) => {
        const params = new URLSearchParams();
        if (searchValue && searchValue.trim()) {
            params.set("search", searchValue.trim());
        }
        selectedCategories.forEach((c) => params.append("categories", c));
        selectedEngines.forEach((e) => params.append("engine", e));
        selectedCompat.forEach((cp) => params.append("compatibility", cp));

        setSuggestions([]);
        setShowAll(false);
        const queryString = params.toString();
        router.push(queryString ? `?${queryString}#filter` : "#filter", { scroll: false });
    };

    const handleSearchChange = (e) => {
        const value = e.target.value;
        setLocalQuery(value);
        setShowAll(false);

        if (!value.trim()) {
            setSuggestions([]);
            return;
        }

        const q = value.toLowerCase();
        const matches = sourceList
            .filter(
                (p) =>
                    (p.partname || "").toLowerCase().includes(q) ||
                    String(p.partnumber || "").toLowerCase().includes(q) ||
                    (p.engine || []).some((eng) => eng.toLowerCase().includes(q)) ||
                    (p.compatibility || []).some((c) =>
                        `${c.make || ""} ${c.model || ""} ${c.years ?? ""}`
                            .toLowerCase()
                            .includes(q)
                    )
            )
            .slice(0, 6);

        setSuggestions(matches);
    };

    const handleKeyDown = (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            updateURLAndFilter(localQuery);
        }
    };

    const toggleDrawer = () => setIsDrawerOpen((prev) => !prev);

    const getProductCompatibility = (product) => {
        if (!Array.isArray(product.compatibility)) return "";
        return product.compatibility
            .map((c) =>
                typeof c === "string"
                    ? c
                    : `${c.make || ""} ${c.model || ""} ${c.years ? `(${c.years})` : ""}`.trim()
            )
            .filter(Boolean)
            .join(", ");
    };

    const filteredProducts = useMemo(() => {
        const q = localQuery.trim().toLowerCase();

        return sourceList.filter((product) => {
            if (selectedCategories.length > 0 && !selectedCategories.includes(product.category)) {
                return false;
            }

            if (selectedEngines.length > 0) {
                const prodEngines = product.engine || [];
                const hasEngine = selectedEngines.some((eng) => prodEngines.includes(eng));
                if (!hasEngine) return false;
            }

            if (selectedCompat.length > 0) {
                const prodCompatLabels = (product.compatibility || []).map((c) =>
                    typeof c === "string"
                        ? c
                        : `${c.make || ""} ${c.model || ""} ${c.years ? `(${c.years})` : ""}`.trim()
                );
                const hasCompat = selectedCompat.some((sc) => prodCompatLabels.includes(sc));
                if (!hasCompat) return false;
            }

            if (!q) return true;

            const partName = (product.partname || "").toLowerCase();
            const partNumber = String(product.partnumber || "").toLowerCase();
            const brand = (product.item_specifics?.Brand || product.brand || "").toLowerCase();
            const compatText = getProductCompatibility(product).toLowerCase();
            const engineText = (product.engine || []).join(" ").toLowerCase();

            return (
                partName.includes(q) ||
                partNumber.includes(q) ||
                brand.includes(q) ||
                compatText.includes(q) ||
                engineText.includes(q)
            );
        });
    }, [sourceList, selectedCategories, selectedEngines, selectedCompat, localQuery]);

    const isFiltering =
        localQuery.trim() !== "" ||
        selectedCategories.length > 0 ||
        selectedEngines.length > 0 ||
        selectedCompat.length > 0;

    return (
        <div>
            {/* Sticky Search Bar */}
            <div id="filter" className="sticky top-0 bg-white z-40 py-4 shadow-sm">
                <div className="max-w-7xl mx-auto px-4">
                    <div className="flex items-center relative w-full max-w-3xl mx-auto">
                        {/* Mobile Filter Drawer Button */}
                        <button
                            type="button"
                            onClick={toggleDrawer}
                            aria-label="Toggle filters"
                            className="mr-2 px-2 py-2 bg-blue-900 text-white rounded-full block md:hidden"
                        >
                            {isDrawerOpen ? <X /> : <Menu />}
                        </button>

                        {/* Search Input */}
                        <input
                            type="text"
                            placeholder={`Search ${make || ""} ${model || ""} parts by name, OEM #, engine, compatibility...`.trim()}
                            value={localQuery}
                            onChange={handleSearchChange}
                            onKeyDown={handleKeyDown}
                            className="w-full px-4 py-2 border border-gray-300 rounded-full shadow-sm text-sm focus:outline-none focus:border-blue-600"
                        />

                        {/* Suggestions Dropdown */}
                        {suggestions.length > 0 && (
                            <ul className="absolute top-full left-0 mt-1 w-full bg-white border border-gray-200 rounded-md shadow-lg z-50 max-h-60 overflow-y-auto">
                                {suggestions.map((s) => (
                                    <li
                                        key={s.id}
                                        className="px-4 py-2 hover:bg-gray-100 cursor-pointer text-sm"
                                        onClick={() => {
                                            setLocalQuery(s.partname);
                                            updateURLAndFilter(s.partname);
                                        }}
                                    >
                                        {s.partname}{" "}
                                        {s.partnumber && (
                                            <span className="text-gray-500">({s.partnumber})</span>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>
            </div>

            {/* Filter Sidebar + Results Table */}
            <div className="max-w-7xl mx-auto px-4 mt-4">
                <div className="lg:grid lg:grid-cols-[20rem_1fr] md:grid md:grid-cols-[16rem_1fr] gap-6">
                    <aside
                        className={`fixed top-0 left-0 h-full w-72 md:w-64 lg:w-80 bg-white shadow-lg p-4 z-50
                        transform ${isDrawerOpen ? "translate-x-0" : "-translate-x-full"} transition-transform duration-300
                        md:sticky md:translate-x-0 md:shadow-none md:block md:h-auto md:top-16 md:max-h-[calc(100vh-5rem)] md:overflow-y-auto md:z-auto`}
                    >
                        <div className="md:hidden flex justify-end mb-2">
                            <button
                                type="button"
                                onClick={toggleDrawer}
                                aria-label="Close filters"
                                className="px-2 py-2 bg-blue-900 text-white rounded-full"
                            >
                                <X />
                            </button>
                        </div>

                        <form method="get">
                            {localQuery && (
                                <input type="hidden" name="search" value={localQuery} />
                            )}

                            <h4 className={`font-bold my-3 text-xl ${playfair_display.className}`}>
                                Category
                            </h4>
                            <input
                                type="text"
                                placeholder="Search Categories..."
                                value={categoryQuery}
                                onChange={(e) => setCategoryQuery(e.target.value)}
                                className="w-full mb-2 px-3 py-2 border border-gray-300 rounded-md text-sm"
                            />
                            <div className="max-h-48 overflow-y-auto space-y-1">
                                {filteredCategories.map((cat) => (
                                    <label key={cat} className={`block text-sm ${firaSans.className}`}>
                                        <input
                                            type="checkbox"
                                            name="categories"
                                            value={cat}
                                            defaultChecked={selectedCategories.includes(cat)}
                                            className="mr-2"
                                        />
                                        {cat}
                                    </label>
                                ))}
                            </div>
                            <hr className="mt-4" />

                            <h4 className={`font-bold my-3 text-xl ${playfair_display.className}`}>
                                Engine
                            </h4>
                            <input
                                type="text"
                                placeholder="Search engines..."
                                value={engineQuery}
                                onChange={(e) => setEngineQuery(e.target.value)}
                                className="w-full mb-2 px-3 py-2 border border-gray-300 rounded-md text-sm"
                            />
                            <div className="max-h-48 overflow-y-auto space-y-1">
                                {filteredEngines.map((eng) => (
                                    <label key={eng} className={`block text-sm ${firaSans.className}`}>
                                        <input
                                            type="checkbox"
                                            name="engine"
                                            value={eng}
                                            defaultChecked={selectedEngines.includes(eng)}
                                            className="mr-2"
                                        />
                                        {eng}
                                    </label>
                                ))}
                            </div>
                            <hr className="mt-4" />

                            <h4 className={`font-bold my-3 text-xl ${playfair_display.className}`}>
                                Compatibility
                            </h4>
                            <input
                                type="text"
                                placeholder="Search compatibility..."
                                value={compatQuery}
                                onChange={(e) => setCompatQuery(e.target.value)}
                                className="w-full mb-2 px-3 py-2 border border-gray-300 rounded-md text-sm"
                            />
                            <div className="max-h-48 overflow-y-auto space-y-1">
                                {filteredCompatibilities.map((comp, idx) => (
                                    <label key={idx} className={`block text-sm ${firaSans.className}`}>
                                        <input
                                            type="checkbox"
                                            name="compatibility"
                                            value={comp}
                                            defaultChecked={selectedCompat.includes(comp)}
                                            className="mr-2"
                                        />
                                        {comp}
                                    </label>
                                ))}
                            </div>
                            <hr className="mt-4" />

                            <button
                                type="submit"
                                className="mt-4 w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 rounded transition-colors"
                            >
                                Apply Filters
                            </button>
                        </form>
                    </aside>

                    {/* Results Table — All rows rendered in SSR HTML; rows >= 20 toggled via CSS hidden class */}
                    <section className={`lg:ml-0 ${firaSans.className}`}>
                        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 mb-4">
                            <div>
                                <h2
                                    className={`text-3xl md:text-2xl font-bold ${playfair_display.className}`}
                                >
                                    All{" "}
                                    <span className="text-blue-600">
                                        {[make, model].filter(Boolean).join(" ") || "Auto"}
                                    </span>{" "}
                                    Parts
                                </h2>
                                <p className="text-sm text-gray-600 mt-1">
                                    {filteredProducts.length} Results
                                </p>
                            </div>
                        </div>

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
                                            const compatSummary = getProductCompatibility(product);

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
                                                    <td className="py-3 px-4 font-semibold text-gray-900">
                                                        <span itemProp="name">{product.partname}</span>
                                                        <span className="block text-xs font-normal text-gray-500">
                                                            {product.subcategory || product.category}
                                                        </span>
                                                        <meta itemProp="brand" content={brandLabel} />
                                                        <meta itemProp="category" content={product.category} />
                                                    </td>

                                                    <td className="py-3 px-4 font-mono text-xs text-gray-800 whitespace-nowrap">
                                                        <span itemProp="mpn">{product.partnumber || "—"}</span>
                                                    </td>

                                                    <td className="py-3 px-4 text-gray-700">
                                                        <span itemProp="compatibility">
                                                            {compatSummary || [make, model].filter(Boolean).join(" ")}
                                                        </span>
                                                    </td>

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

                                                    <td className="py-3 px-4 text-right whitespace-nowrap">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setSelectedRow({
                                                                    product,
                                                                    vehicle: compatSummary || [make, model].filter(Boolean).join(" "),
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
                                                No {make || ""} products found for &ldquo;{localQuery}&rdquo;.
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
                                        : `Show All ${filteredProducts.length} Parts`}
                                </button>
                            </div>
                        )}
                    </section>
                </div>
            </div>

            {/* Single Shared PartInquiryModal */}
            <PartInquiryModal
                isOpen={Boolean(selectedRow)}
                onClose={() => setSelectedRow(null)}
                product={selectedRow?.product}
                subcategory={selectedRow?.product?.subcategory || ""}
                vehicle={selectedRow?.vehicle || [make, model].filter(Boolean).join(" ")}
            />
        </div>
    );
}