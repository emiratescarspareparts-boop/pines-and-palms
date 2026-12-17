'use client';

import React, { useEffect, useState, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';

const createEmptyQuote = (defaultPart = '') => ({
    id: Math.random().toString(36).slice(2, 9),
    partItem: defaultPart,
    partType: 'GENUINE',
    brandName: '',
    partNumber: '',
    supplierPriceAED: '',
    condition: 'New',
    availability: 'IN_STOCK_TODAY',
    warrantyDays: '30',
    notes: '',
});

function SupplierQuoteFormContent() {
    const searchParams = useSearchParams();
    const token = searchParams.get('token') || '';

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [data, setData] = useState(null);
    const [quotes, setQuotes] = useState([createEmptyQuote()]);
    const [confirmed, setConfirmed] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState('');
    const [submittedSuccess, setSubmittedSuccess] = useState(false);

    useEffect(() => {
        if (!token) {
            setError('Missing quote access token. Please use the link sent to your email.');
            setLoading(false);
            return;
        }

        fetch(`/api/quotes/lookup?token=${encodeURIComponent(token)}`)
            .then(async (res) => {
                const json = await res.json();
                if (!res.ok) throw new Error(json.message || 'Unable to load request.');
                return json;
            })
            .then((json) => {
                setData(json);
                const parsedParts = (json.inquiry?.partList || '')
                    .split(',')
                    .map((p) => p.trim())
                    .filter(Boolean);
                setQuotes([createEmptyQuote(parsedParts[0] || '')]);
            })
            .catch((err) => setError(err.message))
            .finally(() => setLoading(false));
    }, [token]);

    const partOptions = useMemo(() => {
        if (!data?.inquiry?.partList) return [];
        const items = data.inquiry.partList
            .split(',')
            .map((p) => p.trim())
            .filter(Boolean);
        if (items.length > 1) {
            return [...items, 'Complete Package (All Listed Parts)'];
        }
        return items;
    }, [data]);

    const updateQuote = (index, field, value) => {
        setQuotes((prev) =>
            prev.map((q, idx) => (idx === index ? { ...q, [field]: value } : q))
        );
    };

    const addQuoteOption = () => {
        if (quotes.length >= 6) return;
        setQuotes((prev) => [...prev, createEmptyQuote(partOptions[0] || '')]);
    };

    const removeQuoteOption = (index) => {
        if (quotes.length <= 1) return;
        setQuotes((prev) => prev.filter((_, idx) => idx !== index));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitError('');
        setSubmitting(true);

        try {
            const res = await fetch('/api/quotes/submit', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    token,
                    confirmedDeclaration: confirmed,
                    quotes,
                }),
            });
            const json = await res.json();
            if (!res.ok) {
                throw new Error(json.message || 'Failed to submit quotes.');
            }
            setSubmittedSuccess(true);
        } catch (err) {
            setSubmitError(err.message);
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
                <p className="text-blue-800 font-semibold text-base">
                    Loading inquiry details...
                </p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
                <div className="max-w-md w-full bg-white border border-red-200 rounded-xl p-6 shadow-sm text-center">
                    <h1 className="text-xl font-bold text-blue-900 mb-2">
                        Quote Link Unavailable
                    </h1>
                    <p className="text-sm text-red-600">{error}</p>
                </div>
            </div>
        );
    }

    if (data?.alreadySubmitted || submittedSuccess) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
                <div className="max-w-md w-full bg-white border border-blue-200 rounded-xl p-6 shadow-sm text-center">
                    <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center mx-auto mb-3 text-xl font-bold">
                        ✓
                    </div>
                    <h1 className="text-xl font-bold text-blue-900 mb-2">
                        Quote Recorded — Ref #{data?.inquiry?.refNo}
                    </h1>
                    <p className="text-sm text-slate-600 leading-relaxed">
                        Thank you, <span className="font-semibold">{data?.supplierName}</span>. Your prices have been submitted to the EMIRATES-CAR procurement team. If your bid is selected, you will receive a confirmation email directly.
                    </p>
                </div>
            </div>
        );
    }

    const { inquiry, supplierName } = data;
    const vehicleTitle = `${inquiry.year} ${inquiry.brand} ${inquiry.model}`.trim();

    return (
        <main className="min-h-screen bg-slate-50 py-6 px-3 xxs:px-4 md:px-8">
            <div className="max-w-3xl mx-auto">
                {/* Header Card */}
                <div className="bg-white border border-slate-200 rounded-xl p-4 xxs:p-6 shadow-sm mb-5">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-100 pb-4 mb-4">
                        <div>
                            <span className="text-xs font-bold uppercase tracking-wider text-blue-500">
                                EMIRATES-CAR Supplier Bidding Portal
                            </span>
                            <h1 className="text-lg xxs:text-xl md:text-2xl font-bold text-blue-900 mt-0.5">
                                {vehicleTitle}
                            </h1>
                        </div>
                        <span className="inline-block self-start sm:self-center bg-blue-50 text-blue-800 border border-blue-200 text-xs font-bold px-3 py-1.5 rounded-full">
                            Ref #{inquiry.refNo}
                        </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                        <div className="bg-slate-50 p-3 rounded-lg">
                            <span className="block text-xs font-semibold text-slate-500 uppercase">
                                Supplier
                            </span>
                            <span className="font-semibold text-slate-800">{supplierName}</span>
                        </div>
                        <div className="bg-slate-50 p-3 rounded-lg">
                            <span className="block text-xs font-semibold text-slate-500 uppercase">
                                Preferred Condition
                            </span>
                            <span className="font-semibold text-slate-800">
                                {inquiry.condition || 'Any (Genuine / Aftermarket)'}
                            </span>
                        </div>
                        <div className="bg-blue-50/60 border border-blue-100 p-3 rounded-lg sm:col-span-2">
                            <span className="block text-xs font-semibold text-blue-700 uppercase">
                                Requested Parts
                            </span>
                            <span className="font-bold text-blue-900 text-base">
                                {inquiry.partList}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Multi-Option Quote Form */}
                <form onSubmit={handleSubmit} className="space-y-4">
                    {quotes.map((quote, index) => (
                        <div
                            key={quote.id}
                            className="bg-white border border-slate-200 rounded-xl p-4 xxs:p-6 shadow-sm"
                        >
                            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                                <h2 className="text-base xxs:text-lg font-bold text-blue-800">
                                    Quote Option #{index + 1}
                                </h2>
                                {quotes.length > 1 && (
                                    <button
                                        type="button"
                                        onClick={() => removeQuoteOption(index)}
                                        className="text-xs font-semibold text-red-600 hover:text-red-800 px-2 py-1 rounded border border-red-200"
                                    >
                                        Remove
                                    </button>
                                )}
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {/* Part Item */}
                                <div className="md:col-span-2">
                                    <label className="block text-xs font-bold text-blue-900 uppercase mb-1">
                                        Part Item *
                                    </label>
                                    {partOptions.length > 0 ? (
                                        <select
                                            required
                                            value={quote.partItem}
                                            onChange={(e) =>
                                                updateQuote(index, 'partItem', e.target.value)
                                            }
                                            className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-blue-600"
                                        >
                                            {partOptions.map((opt) => (
                                                <option key={opt} value={opt}>
                                                    {opt}
                                                </option>
                                            ))}
                                        </select>
                                    ) : (
                                        <input
                                            type="text"
                                            required
                                            placeholder="Enter exact part name"
                                            value={quote.partItem}
                                            onChange={(e) =>
                                                updateQuote(index, 'partItem', e.target.value)
                                            }
                                            className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue-600"
                                        />
                                    )}
                                </div>

                                {/* Genuine vs Aftermarket Toggle */}
                                <div className="md:col-span-2">
                                    <label className="block text-xs font-bold text-blue-900 uppercase mb-1.5">
                                        Part Classification *
                                    </label>
                                    <div className="grid grid-cols-2 gap-2.5">
                                        {['GENUINE', 'AFTERMARKET'].map((type) => {
                                            const active = quote.partType === type;
                                            return (
                                                <button
                                                    key={type}
                                                    type="button"
                                                    onClick={() => updateQuote(index, 'partType', type)}
                                                    className={`py-2.5 px-3 rounded-lg text-xs xxs:text-sm font-bold border transition ${active
                                                            ? 'bg-blue-800 text-white border-blue-800'
                                                            : 'bg-white text-slate-700 border-slate-300 hover:border-blue-500'
                                                        }`}
                                                >
                                                    {type === 'GENUINE'
                                                        ? `${inquiry.brand} Genuine (OEM)`
                                                        : 'Aftermarket Brand'}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* Brand Name */}
                                <div>
                                    <label className="block text-xs font-bold text-blue-900 uppercase mb-1">
                                        Brand Name *
                                    </label>
                                    {quote.partType === 'GENUINE' ? (
                                        <input
                                            type="text"
                                            disabled
                                            value={`${inquiry.brand} Genuine (OEM)`}
                                            className="w-full border border-slate-200 bg-slate-100 text-slate-600 rounded-lg px-3 py-2.5 text-sm font-medium"
                                        />
                                    ) : (
                                        <input
                                            type="text"
                                            required
                                            placeholder="e.g. Denso, Bosch, KYB, TYC, Depo"
                                            value={quote.brandName}
                                            onChange={(e) =>
                                                updateQuote(index, 'brandName', e.target.value)
                                            }
                                            className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue-600"
                                        />
                                    )}
                                </div>

                                {/* OEM / Brand Part Number */}
                                <div>
                                    <label className="block text-xs font-bold text-blue-900 uppercase mb-1">
                                        Part Number (Recommended)
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="e.g. 53601-TG7-A01"
                                        value={quote.partNumber}
                                        onChange={(e) =>
                                            updateQuote(index, 'partNumber', e.target.value)
                                        }
                                        className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue-600"
                                    />
                                </div>

                                {/* Supplier Price AED */}
                                <div>
                                    <label className="block text-xs font-bold text-blue-900 uppercase mb-1">
                                        Your Net Price (AED) *
                                    </label>
                                    <input
                                        type="number"
                                        inputMode="decimal"
                                        min="15"
                                        max="50000"
                                        step="0.01"
                                        required
                                        placeholder="e.g. 450"
                                        value={quote.supplierPriceAED}
                                        onChange={(e) =>
                                            updateQuote(index, 'supplierPriceAED', e.target.value)
                                        }
                                        className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm font-bold text-blue-900 focus:outline-none focus:border-blue-600"
                                    />
                                </div>

                                {/* Condition */}
                                <div>
                                    <label className="block text-xs font-bold text-blue-900 uppercase mb-1">
                                        Item Condition *
                                    </label>
                                    <select
                                        value={quote.condition}
                                        onChange={(e) =>
                                            updateQuote(index, 'condition', e.target.value)
                                        }
                                        className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-blue-600"
                                    >
                                        <option value="New">New (Box Packed)</option>
                                        <option value="Used">Used / Clean Salvage</option>
                                        <option value="Refurbished">Refurbished</option>
                                    </select>
                                </div>

                                {/* Availability */}
                                <div>
                                    <label className="block text-xs font-bold text-blue-900 uppercase mb-1">
                                        Stock Availability *
                                    </label>
                                    <select
                                        value={quote.availability}
                                        onChange={(e) =>
                                            updateQuote(index, 'availability', e.target.value)
                                        }
                                        className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-blue-600"
                                    >
                                        <option value="IN_STOCK_TODAY">In Stock — Ready Today</option>
                                        <option value="NEXT_DAY">Available Next Day</option>
                                        <option value="2_3_DAYS">2 to 3 Days Order</option>
                                    </select>
                                </div>

                                {/* Warranty */}
                                <div>
                                    <label className="block text-xs font-bold text-blue-900 uppercase mb-1">
                                        Warranty *
                                    </label>
                                    <select
                                        value={quote.warrantyDays}
                                        onChange={(e) =>
                                            updateQuote(index, 'warrantyDays', e.target.value)
                                        }
                                        className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-blue-600"
                                    >
                                        <option value="0">No Warranty (Checking Only)</option>
                                        <option value="7">7 Days Warranty</option>
                                        <option value="30">30 Days (1 Month) Warranty</option>
                                        <option value="90">90 Days (3 Months) Warranty</option>
                                    </select>
                                </div>

                                {/* Optional Notes */}
                                <div className="md:col-span-2">
                                    <label className="block text-xs font-bold text-blue-900 uppercase mb-1">
                                        Remarks / Origin (Optional)
                                    </label>
                                    <input
                                        type="text"
                                        maxLength={250}
                                        placeholder="e.g. Made in Japan, complete with bulbs/ballast"
                                        value={quote.notes}
                                        onChange={(e) => updateQuote(index, 'notes', e.target.value)}
                                        className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue-600"
                                    />
                                </div>
                            </div>
                        </div>
                    ))}

                    {/* Add Another Brand/Option Button */}
                    {quotes.length < 6 && (
                        <button
                            type="button"
                            onClick={addQuoteOption}
                            className="w-full py-3 px-4 border-2 border-dashed border-blue-400 text-blue-700 hover:bg-blue-50 font-bold text-sm rounded-xl transition"
                        >
                            + Add Another Brand / Option (Genuine or Aftermarket)
                        </button>
                    )}

                    {/* Mandatory Strict Quality Declaration */}
                    <div className="bg-white border border-slate-200 rounded-xl p-4 xxs:p-5 shadow-sm">
                        <label className="flex items-start gap-3 cursor-pointer">
                            <input
                                type="checkbox"
                                required
                                checked={confirmed}
                                onChange={(e) => setConfirmed(e.target.checked)}
                                className="mt-1 h-4 w-4 accent-blue-800"
                            />
                            <span className="text-xs xxs:text-sm text-slate-700 leading-relaxed">
                                I confirm that the quoted item(s) are physically available at these exact AED prices and match the selected{' '}
                                <strong>Genuine</strong> or <strong>Aftermarket</strong> brand classification.
                            </span>
                        </label>

                        {submitError && (
                            <p className="mt-3 text-xs xxs:text-sm font-semibold text-red-600 bg-red-50 border border-red-200 rounded-lg p-3">
                                {submitError}
                            </p>
                        )}

                        <button
                            type="submit"
                            disabled={submitting}
                            className="mt-4 w-full bg-blue-800 hover:bg-blue-900 disabled:bg-blue-400 text-white font-bold py-3.5 px-6 rounded-xl text-sm xxs:text-base transition shadow-sm"
                        >
                            {submitting
                                ? 'Submitting Quotes...'
                                : `Submit ${quotes.length} Quote Option${quotes.length > 1 ? 's' : ''}`}
                        </button>
                    </div>
                </form>
            </div>
        </main>
    );
}

export default function QuotesPage() {
    return (
        <Suspense
            fallback={
                <div className="min-h-screen bg-slate-50 flex items-center justify-center">
                    <p className="text-blue-800 font-semibold">Loading portal...</p>
                </div>
            }
        >
            <SupplierQuoteFormContent />
        </Suspense>
    );
}