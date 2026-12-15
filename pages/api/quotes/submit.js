import {
    getSheetsAuth,
    getDispatchAndInquiryByToken,
    saveSupplierQuotesBatch,
} from '../../../public/lib/quote-sheet';

const JUNK_BRAND_WORDS = new Set([
    'china',
    'chinese',
    'best',
    'good',
    'aaa',
    'copy',
    'original',
    'genuine',
    'oem',
    'any',
    'na',
    'n/a',
    'none',
    'test',
    'xxx',
]);

const ALLOWED_CONDITIONS = new Set(['New', 'Used', 'Refurbished']);
const ALLOWED_AVAILABILITY = new Set([
    'IN_STOCK_TODAY',
    'NEXT_DAY',
    '2_3_DAYS',
]);

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ message: 'Method not allowed' });
    }

    try {
        const { token, confirmedDeclaration, quotes } = req.body || {};

        if (!token || typeof token !== 'string') {
            return res.status(400).json({ message: 'Invalid quote token.' });
        }

        if (confirmedDeclaration !== true) {
            return res.status(400).json({
                message: 'You must confirm stock availability and brand authenticity.',
            });
        }

        if (!Array.isArray(quotes) || quotes.length === 0 || quotes.length > 6) {
            return res.status(400).json({
                message: 'Please submit between 1 and 6 quote options.',
            });
        }

        const auth = getSheetsAuth();
        const record = await getDispatchAndInquiryByToken(auth, token);

        if (!record) {
            return res.status(404).json({ message: 'Invalid or expired quote link.' });
        }

        if (
            record.dispatch.submittedAt ||
            record.dispatch.status === 'SUBMITTED'
        ) {
            return res.status(409).json({
                message: 'Quotes have already been submitted for this request.',
            });
        }

        const markupPercent = Number(process.env.QUOTE_MARKUP_PERCENT || 20);
        const cleanedQuotes = [];

        for (let i = 0; i < quotes.length; i++) {
            const item = quotes[i];
            const rowLabel = `Option #${i + 1}`;

            const partItem = String(item.partItem || '').trim();
            const partType = String(item.partType || '').trim().toUpperCase();
            let brandName = String(item.brandName || '').trim();
            const partNumber = String(item.partNumber || '').trim();
            const supplierPriceAED = Number(item.supplierPriceAED);
            const condition = String(item.condition || '').trim();
            const availability = String(item.availability || '').trim();
            const warrantyDays = Number(item.warrantyDays || 0);
            const notes = String(item.notes || '').trim().slice(0, 250);

            if (partItem.length < 2) {
                return res.status(400).json({
                    message: `${rowLabel}: Please select or specify the part item.`,
                });
            }

            if (partType !== 'GENUINE' && partType !== 'AFTERMARKET') {
                return res.status(400).json({
                    message: `${rowLabel}: Select either GENUINE or AFTERMARKET.`,
                });
            }

            if (partType === 'GENUINE') {
                brandName = `${record.inquiry.brand} Genuine (OEM)`;
            } else {
                if (brandName.length < 2) {
                    return res.status(400).json({
                        message: `${rowLabel}: Enter the Aftermarket brand name (e.g., Denso, Bosch, KYB).`,
                    });
                }
                if (JUNK_BRAND_WORDS.has(brandName.toLowerCase())) {
                    return res.status(400).json({
                        message: `${rowLabel}: "${brandName}" is not a valid manufacturer brand name.`,
                    });
                }
            }

            if (
                !Number.isFinite(supplierPriceAED) ||
                supplierPriceAED < 15 ||
                supplierPriceAED > 50000
            ) {
                return res.status(400).json({
                    message: `${rowLabel}: Enter a valid price between AED 15 and AED 50,000.`,
                });
            }

            if (!ALLOWED_CONDITIONS.has(condition)) {
                return res.status(400).json({
                    message: `${rowLabel}: Select a valid part condition.`,
                });
            }

            if (!ALLOWED_AVAILABILITY.has(availability)) {
                return res.status(400).json({
                    message: `${rowLabel}: Select stock availability.`,
                });
            }

            if (!Number.isFinite(warrantyDays) || warrantyDays < 0 || warrantyDays > 365) {
                return res.status(400).json({
                    message: `${rowLabel}: Invalid warranty days.`,
                });
            }

            // Round customer price up to nearest 5 AED for clean quoting
            const rawCustomerPrice = supplierPriceAED * (1 + markupPercent / 100);
            const customerPriceAED = Math.ceil(rawCustomerPrice / 5) * 5;

            cleanedQuotes.push({
                partItem,
                partType,
                brandName,
                partNumber,
                supplierPriceAED,
                customerPriceAED,
                condition,
                availability,
                warrantyDays,
                notes,
            });
        }

        await saveSupplierQuotesBatch(auth, {
            dispatch: record.dispatch,
            supplierName: record.supplierName,
            quotes: cleanedQuotes,
        });

        res.setHeader('X-Robots-Tag', 'noindex');
        return res.status(201).json({
            message: 'Quotes submitted successfully.',
            count: cleanedQuotes.length,
        });
    } catch (error) {
        console.error('Quote submit error:', error);
        return res.status(500).json({ message: 'Failed to submit quotes.' });
    }
}