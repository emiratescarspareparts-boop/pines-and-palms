'use client';

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';

const cleanWhatsAppPhone = (phone = '') => {
    let digits = String(phone).replace(/\D/g, '');
    if (digits.startsWith('05') && digits.length === 10) {
        digits = '971' + digits.slice(1);
    }
    return digits;
};

function AdminQuotesContent() {
    const searchParams = useSearchParams();
    const refFilter = searchParams.get('ref') || '';

    const [adminSecret, setAdminSecret] = useState('');
    const [secretInput, setSecretInput] = useState('');
    const [inquiries, setInquiries] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [customPrices, setCustomPrices] = useState({});
    const [sendingId, setSendingId] = useState('');
    const [bannerMsg, setBannerMsg] = useState('');

    useEffect(() => {
        const saved = sessionStorage.getItem('ec_quotes_admin_secret');
        if (saved) setAdminSecret(saved);
    }, []);

    const fetchAdminData = useCallback(
        async (secretToUse) => {
            if (!secretToUse) return;
            setLoading(true);
            setError('');
            try {
                const url = refFilter
                    ? `/api/quotes/admin-data?ref=${encodeURIComponent(refFilter)}`
                    : '/api/quotes/admin-data';

                const res = await fetch(url, {
                    headers: { 'x-admin-secret': secretToUse },
                });
                const json = await res.json();
                if (!res.ok) {
                    if (res.status === 401) {
                        sessionStorage.removeItem('ec_quotes_admin_secret');
                        setAdminSecret('');
                    }
                    throw new Error(json.message || 'Failed to load quotes.');
                }
                setInquiries(json.inquiries || []);

                const initialPrices = {};
                (json.inquiries || []).forEach((inq) => {
                    inq.quotes.forEach((q) => {
                        initialPrices[q.quoteId] = q.customerPriceAED;
                    });
                });
                setCustomPrices(initialPrices);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        },
        [refFilter]
    );

    useEffect(() => {
        if (adminSecret) {
            fetchAdminData(adminSecret);
        }
    }, [adminSecret, fetchAdminData]);

    const handleLogin = (e) => {
        e.preventDefault();
        const trimmed = secretInput.trim();
        if (!trimmed) return;
        sessionStorage.setItem('ec_quotes_admin_secret', trimmed);
        setAdminSecret(trimmed);
    };

    const handleApproveAndEmailSupplier = async (inquiry, quote) => {
        const finalPrice = Number(
            customPrices[quote.quoteId] || quote.customerPriceAED
        );

        const confirmed = window.confirm(
            `Send official selection email to ${quote.supplierName} (${quote.supplierEmail})?\n\n` +
            `Part: ${quote.partItem}\n` +
            `Brand: ${quote.brandName} (${quote.partType})\n` +
            `Supplier Price: AED ${quote.supplierPriceAED}\n` +
            `Customer Quote Price: AED ${finalPrice}`
        );

        if (!confirmed) return;

        setSendingId(quote.quoteId);
        setBannerMsg('');
        try {
            const res = await fetch('/api/quotes/select-winner', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-admin-secret': adminSecret,
                },
                body: JSON.stringify({
                    inquiryRefNo: inquiry.refNo,
                    quoteId: quote.quoteId,
                    finalCustomerPriceAED: finalPrice,
                }),
            });
            const json = await res.json();
            if (!res.ok) throw new Error(json.message || 'Email send failed.');

            setBannerMsg(json.message);
            await fetchAdminData(adminSecret);
        } catch (err) {
            alert(err.message);
        } finally {
            setSendingId('');
        }
    };

    const buildBuyerWhatsAppUrl = (inquiry) => {
        const waPhone = cleanWhatsAppPhone(inquiry.contact);
        const vehicleTitle = `${inquiry.year} ${inquiry.brand} ${inquiry.model}`.trim();

        // Include winning quotes if selected, otherwise include lowest Genuine & Aftermarket options
        const winners = inquiry.quotes.filter((q) => q.isWinner);
        const quotesToSend = winners.length > 0 ? winners : inquiry.quotes;

        const lines = [
            `Hello, regarding your inquiry *Ref: ${inquiry.refNo}* for *${vehicleTitle}* (${inquiry.partList}) on EMIRATES-CAR:`,
            ``,
        ];

        quotesToSend.forEach((q) => {
            const price = customPrices[q.quoteId] || q.customerPriceAED;
            const typeLabel =
                q.partType === 'GENUINE'
                    ? `Genuine OEM`
                    : `Aftermarket (${q.brandName})`;
            lines.push(
                `• *${q.partItem}* — ${typeLabel} (${q.condition}): *AED ${price}* (${q.warrantyDays} days warranty)`
            );
        });

        lines.push(``, `Please let us know if you would like to confirm the order.`);

        return `https://api.whatsapp.com/send?phone=${waPhone}&text=${encodeURIComponent(
            lines.join('\n')
        )}`;
    };

    if (!adminSecret) {
        return (
            <main className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
                <form
                    onSubmit={handleLogin}
                    className="max-w-sm w-full bg-white border border-slate-200 rounded-xl p-6 shadow-sm"
                >
                    <span className="text-xs font-bold uppercase tracking-wider text-blue-500">
                        EMIRATES-CAR Internal
                    </span>
                    <h1 className="text-xl font-bold text-blue-900 mt-1 mb-4">
                        Quotes Admin Login
                    </h1>
                    {error && (
                        <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded p-2.5 mb-3">
                            {error}
                        </p>
                    )}
                    <input
                        type="password"
                        required
                        placeholder="Enter Admin Secret Key"
                        value={secretInput}
                        onChange={(e) => setSecretInput(e.target.value)}
                        className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm mb-3 focus:outline-none focus:border-blue-600"
                    />
                    <button
                        type="submit"
                        className="w-full bg-blue-800 hover:bg-blue-900 text-white font-bold py-2.5 rounded-lg text-sm transition"
                    >
                        Access Dashboard
                    </button>
                </form>
            </main>
        );
    }

    return (
        <main className="min-h-screen bg-slate-50 py-6 px-3 xxs:px-4 md:px-8">
            <div className="max-w-6xl mx-auto">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
                    <div>
                        <span className="text-xs font-bold uppercase tracking-wider text-blue-500">
                            EMIRATES-CAR Procurement Control
                        </span>
                        <h1 className="text-xl md:text-2xl font-bold text-blue-900">
                            Supplier Bids & Winner Selection
                        </h1>
                    </div>
                    <button
                        type="button"
                        onClick={() => fetchAdminData(adminSecret)}
                        disabled={loading}
                        className="self-start sm:self-auto bg-white border border-blue-300 text-blue-800 hover:bg-blue-50 font-bold px-4 py-2 rounded-lg text-xs xxs:text-sm"
                    >
                        {loading ? 'Refreshing...' : '↻ Refresh Bids'}
                    </button>
                </div>

                {bannerMsg && (
                    <div className="mb-5 bg-green-50 border border-green-300 text-green-800 rounded-xl p-4 text-sm font-semibold">
                        ✓ {bannerMsg}
                    </div>
                )}

                {error && (
                    <div className="mb-5 bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm">
                        {error}
                    </div>
                )}

                {!loading && inquiries.length === 0 && (
                    <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-slate-600 text-sm">
                        No dispatched inquiries found yet.
                    </div>
                )}

                <div className="space-y-6">
                    {inquiries.map((inq) => {
                        const vehicleTitle = `${inq.year} ${inq.brand} ${inq.model}`.trim();
                        const genuineQuotes = inq.quotes
                            .filter((q) => q.partType === 'GENUINE')
                            .sort((a, b) => a.supplierPriceAED - b.supplierPriceAED);
                        const aftermarketQuotes = inq.quotes
                            .filter((q) => q.partType === 'AFTERMARKET')
                            .sort((a, b) => a.supplierPriceAED - b.supplierPriceAED);

                        return (
                            <section
                                key={inq.refNo}
                                className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden"
                            >
                                {/* Inquiry Header */}
                                <div className="bg-slate-900 text-white p-4 xxs:p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="bg-blue-600 text-white text-xs font-bold px-2.5 py-1 rounded">
                                                Ref #{inq.refNo}
                                            </span>
                                            <span className="text-xs text-slate-300">
                                                {inq.address || 'UAE'} • {inq.contact}
                                            </span>
                                        </div>
                                        <h2 className="text-lg font-bold mt-1.5">{vehicleTitle}</h2>
                                        <p className="text-xs xxs:text-sm text-blue-200 mt-0.5">
                                            Parts: <strong>{inq.partList}</strong>
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2.5">
                                        <span className="bg-slate-800 border border-slate-700 text-xs font-semibold px-3 py-2 rounded-lg">
                                            Replies: {inq.repliedCount} / {inq.dispatchedCount} Suppliers
                                        </span>

                                        {inq.quotes.length > 0 && inq.contact && (
                                            <a
                                                href={buildBuyerWhatsAppUrl(inq)}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="bg-green-600 hover:bg-green-700 text-white font-bold text-xs xxs:text-sm px-4 py-2 rounded-lg transition"
                                            >
                                                WhatsApp Buyer →
                                            </a>
                                        )}
                                    </div>
                                </div>

                                {/* Quotes Body */}
                                <div className="p-4 xxs:p-5">
                                    {inq.quotes.length === 0 ? (
                                        <p className="text-sm text-slate-500 italic">
                                            Waiting for suppliers to submit their quotes...
                                        </p>
                                    ) : (
                                        <div className="space-y-6">
                                            {[
                                                { title: 'Genuine OEM Bids', list: genuineQuotes },
                                                { title: 'Aftermarket Brand Bids', list: aftermarketQuotes },
                                            ].map(
                                                (group) =>
                                                    group.list.length > 0 && (
                                                        <div key={group.title}>
                                                            <h3 className="text-sm font-bold uppercase tracking-wide text-blue-800 mb-3">
                                                                {group.title} ({group.list.length})
                                                            </h3>
                                                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                                                                {group.list.map((q) => (
                                                                    <div
                                                                        key={q.quoteId}
                                                                        className={`border rounded-xl p-4 ${q.isWinner
                                                                                ? 'border-green-500 bg-green-50/40'
                                                                                : 'border-slate-200 bg-slate-50/50'
                                                                            }`}
                                                                    >
                                                                        <div className="flex items-start justify-between gap-2">
                                                                            <div>
                                                                                <span className="text-xs font-bold text-blue-600 uppercase">
                                                                                    {q.partItem}
                                                                                </span>
                                                                                <h4 className="font-bold text-slate-900 text-base">
                                                                                    {q.brandName}
                                                                                    {q.partNumber ? ` (${q.partNumber})` : ''}
                                                                                </h4>
                                                                                <p className="text-xs text-slate-600 mt-0.5">
                                                                                    Supplier: <strong>{q.supplierName}</strong> ({q.supplierCountry})
                                                                                </p>
                                                                            </div>
                                                                            {q.isWinner && (
                                                                                <span className="bg-green-600 text-white text-[11px] font-bold px-2.5 py-1 rounded-full">
                                                                                    WINNER EMAILED
                                                                                </span>
                                                                            )}
                                                                        </div>

                                                                        <div className="mt-3 pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                                                                            <div>
                                                                                <span className="text-slate-500 block">
                                                                                    Supplier Cost
                                                                                </span>
                                                                                <span className="text-base font-bold text-slate-900">
                                                                                    AED {q.supplierPriceAED}
                                                                                </span>
                                                                            </div>

                                                                            <div>
                                                                                <label className="text-slate-500 block">
                                                                                    Customer Quote (AED)
                                                                                </label>
                                                                                <input
                                                                                    type="number"
                                                                                    value={
                                                                                        customPrices[q.quoteId] ??
                                                                                        q.customerPriceAED
                                                                                    }
                                                                                    onChange={(e) =>
                                                                                        setCustomPrices((prev) => ({
                                                                                            ...prev,
                                                                                            [q.quoteId]: e.target.value,
                                                                                        }))
                                                                                    }
                                                                                    className="w-28 border border-slate-300 rounded px-2 py-1 font-bold text-blue-900 bg-white"
                                                                                />
                                                                            </div>

                                                                            <div className="text-right">
                                                                                <span className="block font-semibold text-slate-700">
                                                                                    {q.condition} • {q.warrantyDays}d warranty
                                                                                </span>
                                                                                <span className="text-slate-500">
                                                                                    {q.availability.replaceAll('_', ' ')}
                                                                                </span>
                                                                            </div>
                                                                        </div>

                                                                        {q.notes && (
                                                                            <p className="mt-2 text-xs text-slate-600 bg-white border border-slate-200 rounded p-2">
                                                                                Note: {q.notes}
                                                                            </p>
                                                                        )}

                                                                        <div className="mt-3 flex justify-end">
                                                                            <button
                                                                                type="button"
                                                                                disabled={sendingId === q.quoteId}
                                                                                onClick={() =>
                                                                                    handleApproveAndEmailSupplier(inq, q)
                                                                                }
                                                                                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition ${q.isWinner
                                                                                        ? 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                                                                                        : 'bg-blue-800 hover:bg-blue-900 text-white'
                                                                                    }`}
                                                                            >
                                                                                {sendingId === q.quoteId
                                                                                    ? 'Sending Email...'
                                                                                    : q.isWinner
                                                                                        ? 'Resend Selection Email'
                                                                                        : 'Approve & Email Supplier'}
                                                                            </button>
                                                                        </div>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    )
                                            )}
                                        </div>
                                    )}
                                </div>
                            </section>
                        );
                    })}
                </div>
            </div>
        </main>
    );
}

export default function AdminQuotesPage() {
    return (
        <Suspense
            fallback={
                <div className="min-h-screen bg-slate-50 flex items-center justify-center">
                    <p className="text-blue-800 font-semibold">Loading admin panel...</p>
                </div>
            }
        >
            <AdminQuotesContent />
        </Suspense>
    );
}