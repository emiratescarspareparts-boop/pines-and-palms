'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';

const FALLBACK_IMG = '/img/parts/car-spare-parts.png';

function slugifyPart(partName) {
    return encodeURIComponent(String(partName || '').trim());
}

function groupPartsByCategory(items) {
    if (!Array.isArray(items) || items.length === 0) return [];

    const map = new Map();

    for (const item of items) {
        if (!item || !item.parts) continue;

        const category = String(item.category || 'General Spare Parts').trim() || 'General Spare Parts';
        const partName = String(item.parts).trim();
        const imgSrc = item.img && String(item.img).trim() ? String(item.img).trim() : FALLBACK_IMG;

        if (!map.has(category)) {
            map.set(category, {
                category,
                parts: [],
            });
        }

        map.get(category).parts.push({
            id: item.id,
            name: partName,
            description: item.description ? String(item.description).trim() : '',
            img: imgSrc,
        });
    }

    return Array.from(map.values());
}

export default function PartsByCategory({ partsposts = [] }) {
    const groupedCategories = useMemo(
        () => groupPartsByCategory(partsposts),
        [partsposts]
    );

    if (!groupedCategories.length) {
        return (
            <p className="mt-6 text-sm text-slate-600">
                No spare part categories available right now.
            </p>
        );
    }

    return (
        <div aria-label="Spare parts grouped by category" className="mt-8 space-y-8">
            {groupedCategories.map((group) => {
                const headingId = `category-${group.category
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, '-')
                    .replace(/(^-|-$)/g, '')}`;

                return (
                    <section
                        key={group.category}
                        aria-labelledby={headingId}
                        className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                            <h2
                                id={headingId}
                                className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl"
                            >
                                {group.category}
                            </h2>

                            <div className="flex items-center gap-3">
                                <span className="text-xs font-medium text-slate-500">
                                    {group.parts.length} {group.parts.length === 1 ? 'part' : 'parts'}
                                </span>
                                <Link
                                    href="/supplier-inquiry-form"
                                    className="text-xs font-semibold text-blue-700 underline-offset-4 hover:text-blue-800 hover:underline"
                                >
                                    Become a Supplier &rarr;
                                </Link>
                            </div>
                        </div>

                        <ul className="mt-4 grid grid-cols-4 xs:grid-cols-1 lg:grid-cols-3 xxs:grid-cols-1 xs:gap-1 xxs:gap-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
                            {group.parts.map((part, idx) => (
                                <li key={part.id ?? `${group.category}-${part.name}-${idx}`}>
                                    <Link
                                        href={`/search-by-part-name/${slugifyPart(part.name)}`}
                                        title={`${part.name} (${group.category}) spare parts in UAE`}
                                        className="group flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50/60 p-2.5 transition hover:border-blue-600 hover:bg-blue-50/60"
                                    >
                                        <Image
                                            src={part.img}
                                            alt={`${part.name} - ${group.category}`}
                                            width={44}
                                            height={44}
                                            className="h-11 w-11 shrink-0 rounded object-contain bg-white p-1 border border-slate-100"
                                        />
                                        <div className="min-w-0 flex-1">
                                            <span className="block truncate text-sm font-semibold text-blue-700 group-hover:text-blue-800 group-hover:underline">
                                                {part.name}
                                            </span>
                                            {part.description ? (
                                                <span className="block truncate text-xs text-slate-500">
                                                    {part.description}
                                                </span>
                                            ) : (
                                                <span className="block truncate text-xs text-slate-500">
                                                    {group.category} in UAE
                                                </span>
                                            )}
                                        </div>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </section>
                );
            })}
        </div>
    );
}