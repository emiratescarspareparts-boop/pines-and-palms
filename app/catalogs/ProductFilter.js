"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import React, { useState } from "react";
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

export default function ProductFilter({ products = [], allProducts = [], searchParams = {} }) {
    const router = useRouter();
    const [localQuery, setLocalQuery] = useState(searchParams?.search || "");
    const [suggestions, setSuggestions] = useState([]);
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const [categoryQuery, setCategoryQuery] = useState("");
    const [engineQuery, setEngineQuery] = useState("");
    const [compatQuery, setCompatQuery] = useState("");
    const [selectedCard, setSelectedCard] = useState(null);

    /** Extract selected filters */
    const selectedCategories = Array.isArray(searchParams?.["filter_car_parts[]"])
        ? searchParams["filter_car_parts[]"]
        : searchParams?.["filter_car_parts[]"]
            ? [searchParams["filter_car_parts[]"]]
            : [];

    const selectedEngines = Array.isArray(searchParams?.["engine[]"])
        ? searchParams["engine[]"]
        : searchParams?.["engine[]"]
            ? [searchParams["engine[]"]]
            : [];

    const selectedCompat = Array.isArray(searchParams?.["compatibility[]"])
        ? searchParams["compatibility[]"]
        : searchParams?.["compatibility[]"]
            ? [searchParams["compatibility[]"]]
            : [];

    const featuredOnly = searchParams?.featured === "true";

    const categoriesSet = new Set();
    const enginesSet = new Set();
    const compatSet = new Set();

    for (let i = 0; i < allProducts.length; i++) {
        const item = allProducts[i];

        if (item.category) {
            categoriesSet.add(item.category);
        }

        if (item.engine) {
            for (let j = 0; j < item.engine.length; j++) {
                enginesSet.add(item.engine[j]);
            }
        }

        if (item.compatibility) {
            for (let j = 0; j < item.compatibility.length; j++) {
                const c = item.compatibility[j];
                compatSet.add(
                    typeof c === "string"
                        ? c
                        : `${c.make} ${c.model}${c.years ? ` (${c.years})` : ""}`
                );
            }
        }
    }

    const categories = Array.from(categoriesSet);
    const engines = Array.from(enginesSet);
    const compatibilities = Array.from(compatSet);

    /** Search filtering for filter inputs */
    const filteredCategories = categories.filter((cat) =>
        cat.toLowerCase().includes(categoryQuery.toLowerCase())
    );

    const filteredEngines = engines.filter((eng) =>
        eng.toLowerCase().includes(engineQuery.toLowerCase())
    );

    const filteredCompatibilities = compatibilities.filter((comp) =>
        comp.toLowerCase().includes(compatQuery.toLowerCase())
    );

    /** Search bar logic */
    const updateURLAndFilter = (value) => {
        const params = new URLSearchParams(window.location.search);
        if (value && value.trim()) {
            params.set("search", value.trim());
        } else {
            params.delete("search");
        }
        setSuggestions([]);
        router.push(`?${params.toString()}`);
    };

    const handleSearchChange = (e) => {
        const value = e.target.value;
        setLocalQuery(value);

        if (!value.trim()) return setSuggestions([]);

        const q = value.toLowerCase();
        const matches = [];

        for (let i = 0; i < allProducts.length; i++) {
            const p = allProducts[i];
            let match = false;

            if (p.partname?.toLowerCase().includes(q)) {
                match = true;
            } else if (String(p.partnumber || "").toLowerCase().includes(q)) {
                match = true;
            } else if (p.engine) {
                for (let j = 0; j < p.engine.length; j++) {
                    if (p.engine[j].toLowerCase().includes(q)) {
                        match = true;
                        break;
                    }
                }
            } else if (p.compatibility) {
                for (let j = 0; j < p.compatibility.length; j++) {
                    const c = p.compatibility[j];
                    const str = `${c.make || ""} ${c.model || ""} ${c.years ?? ""}`.toLowerCase();
                    if (str.includes(q)) {
                        match = true;
                        break;
                    }
                }
            }

            if (match) {
                matches.push(p);
                if (matches.length === 6) break;
            }
        }

        setSuggestions(matches);
    };

    const handleKeyDown = (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            updateURLAndFilter(localQuery);
        }
    };

    const toggleDrawer = () => setIsDrawerOpen((prev) => !prev);

    return (
        <div>
            {/* Search Bar */}
            <section id="filter" className="sticky top-0 bg-white z-40 py-4 shadow-sm">
                <div className="max-w-7xl mx-auto px-4">
                    <div className="flex items-center relative w-full max-w-3xl mx-auto">
                        {/* Mobile Menu */}
                        <button
                            type="button"
                            onClick={toggleDrawer}
                            aria-label="Toggle filters"
                            className="mr-2 px-2 py-2 bg-blue-900 text-white rounded-full block lg:hidden"
                        >
                            {isDrawerOpen ? <X /> : <Menu />}
                        </button>

                        {/* Search Input */}
                        <input
                            type="text"
                            placeholder="Search products by name, number, engine, compatibility..."
                            value={localQuery}
                            onChange={handleSearchChange}
                            onKeyDown={handleKeyDown}
                            className="w-full px-4 py-2 border border-gray-300 rounded-full shadow-sm text-sm focus:outline-none focus:border-blue-600"
                        />

                        {/* Suggestions */}
                        {suggestions.length > 0 && (
                            <ul className="absolute top-full left-0 mt-1 w-full bg-white border rounded-md shadow-lg z-50 max-h-60 overflow-y-auto">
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
                                        <span className="text-gray-500">({s.partnumber})</span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>
            </section>

            {/* Filters + Results */}
            <div className="max-w-7xl mx-auto px-4">
                <div className="lg:grid lg:grid-cols-[20rem_1fr] xl:grid xl:grid-cols-[24rem_1fr] xxl:grid xxl:grid-cols-[28rem_1fr] md:grid md:grid-cols-[16rem_1fr] gap-6 xl:gap-4 xxl:gap-4 lg:gap-4">
                    {/* Sidebar Filters */}
                    <aside
                        className={`fixed top-0 left-0 h-full lg:w-80 xl:w-96 xxl:w-auto md:w-64 bg-white shadow-lg p-4 z-50
                        transform ${isDrawerOpen ? "translate-x-0" : "-translate-x-full"} transition-transform duration-300
                        lg:sticky lg:translate-x-0 lg:shadow-none lg:block lg:h-auto lg:top-16 lg:max-h-[calc(100vh-5rem)] lg:overflow-y-auto lg:z-auto
                        md:sticky md:translate-x-0 md:shadow-none md:block md:h-auto md:top-16 md:max-h-[calc(100vh-5rem)] md:overflow-y-auto md:z-auto`}
                    >
                        {/* Mobile close */}
                        <div className="lg:hidden flex justify-end p-4">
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
                            {/* Category */}
                            <fieldset>
                                <legend className={`font-bold my-3 text-xl ${playfair_display.className}`}>
                                    Category
                                </legend>
                                <input
                                    type="text"
                                    placeholder="Search category..."
                                    value={categoryQuery}
                                    onChange={(e) => setCategoryQuery(e.target.value)}
                                    className="w-full mb-2 px-3 py-2 border rounded-md text-sm"
                                />

                                {filteredCategories.map((cat) => (
                                    <label key={cat} className={`block ${firaSans.className}`}>
                                        <input
                                            type="checkbox"
                                            value={cat}
                                            name="filter_car_parts[]"
                                            defaultChecked={selectedCategories.includes(cat)}
                                            className="mr-2"
                                        />
                                        {cat}
                                    </label>
                                ))}
                            </fieldset>

                            <hr className="mt-5" />

                            {/* Engine */}
                            <fieldset>
                                <legend className={`font-bold my-3 text-xl ${playfair_display.className}`}>
                                    Engine
                                </legend>
                                <input
                                    type="text"
                                    placeholder="Search engine..."
                                    value={engineQuery}
                                    onChange={(e) => setEngineQuery(e.target.value)}
                                    className="w-full mb-2 px-3 py-2 border rounded-md text-sm"
                                />
                                {filteredEngines.map((eng) => (
                                    <label key={eng} className={`block ${firaSans.className}`}>
                                        <input
                                            type="checkbox"
                                            name="engine[]"
                                            value={eng}
                                            defaultChecked={selectedEngines.includes(eng)}
                                            className="mr-2"
                                        />
                                        {eng}
                                    </label>
                                ))}
                            </fieldset>

                            <hr className="mt-5" />

                            {/* Compatibility */}
                            <fieldset>
                                <legend className={`font-bold my-3 text-xl ${playfair_display.className}`}>
                                    Compatibility
                                </legend>
                                <input
                                    type="text"
                                    placeholder="Search compatibility..."
                                    value={compatQuery}
                                    onChange={(e) => setCompatQuery(e.target.value)}
                                    className="w-full mb-2 px-3 py-2 border rounded-md text-sm"
                                />
                                {filteredCompatibilities.map((comp, idx) => (
                                    <label key={idx} className={`block ${firaSans.className}`}>
                                        <input
                                            type="checkbox"
                                            name="compatibility[]"
                                            value={comp}
                                            defaultChecked={selectedCompat.includes(comp)}
                                            className="mr-2"
                                        />
                                        {comp}
                                    </label>
                                ))}
                            </fieldset>

                            <hr className="mt-5" />

                            {/* FEATURED ONLY FILTER */}
                            <fieldset>
                                <legend className={`font-bold my-3 text-xl ${playfair_display.className}`}>
                                    Featured
                                </legend>

                                <label className={`block ${firaSans.className}`}>
                                    <input
                                        type="checkbox"
                                        name="featured"
                                        value="true"
                                        defaultChecked={featuredOnly}
                                        className="mr-2"
                                    />
                                    Show Featured Only
                                </label>
                            </fieldset>

                            <hr className="mt-5" />

                            <button type="submit" className="mt-4 w-full bg-blue-600 text-white py-2 rounded">
                                Apply Filters
                            </button>
                        </form>
                    </aside>

                    {/* Product Card Grid (No /slug links; opens PartInquiryModal on click) */}
                    <section>
                        <h2 className={`text-4xl font-bold mb-4 ${playfair_display.className}`}>
                            Featured Products
                        </h2>

                        <p className="mb-4">{products.length} Results</p>

                        <ul className="grid grid-cols-3 md:grid-cols-2 xl:grid-cols-4 gap-6">
                            {products.length > 0 ? (
                                products.map((product) => {
                                    const compat = product.compatibility?.[0];
                                    const make = compat?.make || "";
                                    const model = compat?.model || "";
                                    const vehicleLabel = [
                                        make,
                                        model,
                                        compat?.years ? `(${compat.years})` : "",
                                    ]
                                        .filter(Boolean)
                                        .join(" ");

                                    const numericPrice = Number(product.pricing?.price || 0);
                                    const hasPrice = numericPrice > 1;
                                    const isBattery =
                                        (product.subcategory || "").toLowerCase() === "battery";

                                    return (
                                        <li
                                            key={product.id}
                                            onClick={() =>
                                                setSelectedCard({
                                                    product,
                                                    vehicleLabel,
                                                })
                                            }
                                            role="button"
                                            tabIndex={0}
                                            onKeyDown={(e) => {
                                                if (e.key === "Enter" || e.key === " ") {
                                                    e.preventDefault();
                                                    setSelectedCard({ product, vehicleLabel });
                                                }
                                            }}
                                            className="flex flex-col justify-between border rounded-lg overflow-hidden bg-white hover:shadow-md transition-shadow cursor-pointer"
                                        >
                                            <div>
                                                <figure className="relative w-full aspect-square bg-white">
                                                    <Image
                                                        src={product.image}
                                                        alt={product.partname}
                                                        fill
                                                        className="object-contain"
                                                    />
                                                </figure>
                                                <figcaption className="p-3">
                                                    <h3 className={`font-semibold line-clamp-3 text-gray-900 ${firaSans.className}`}>
                                                        {product.partname}
                                                    </h3>
                                                    {vehicleLabel && (
                                                        <p className="text-xs text-gray-500 mt-1">
                                                            {vehicleLabel}
                                                        </p>
                                                    )}
                                                    <p className="text-sm text-gray-600 mt-1">
                                                        Part #: {product.partnumber}
                                                    </p>
                                                    <p className={`text-sm font-bold text-blue-600 mt-1 ${firaSans.className}`}>
                                                        {hasPrice
                                                            ? `${product.pricing.currency} ${numericPrice.toLocaleString()}`
                                                            : "Price on Request"}
                                                    </p>
                                                </figcaption>
                                            </div>

                                            <div className="px-3 pb-3">
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setSelectedCard({
                                                            product,
                                                            vehicleLabel,
                                                        });
                                                    }}
                                                    className="w-full rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-bold py-2.5 shadow-sm transition focus:outline-none focus:ring-2 focus:ring-green-600/40"
                                                >
                                                    {isBattery ? "Order Now" : "Get Best Price"}
                                                </button>
                                            </div>
                                        </li>
                                    );
                                })
                            ) : (
                                <p className="col-span-full text-center text-gray-600">
                                    No products found for &ldquo;{localQuery}&rdquo;
                                </p>
                            )}
                        </ul>
                    </section>
                </div>
            </div>

            {/* Single Shared PartInquiryModal */}
            <PartInquiryModal
                isOpen={Boolean(selectedCard)}
                onClose={() => setSelectedCard(null)}
                product={selectedCard?.product}
                subcategory={selectedCard?.product?.subcategory || ""}
                vehicle={selectedCard?.vehicleLabel || ""}
            />
        </div>
    );
}