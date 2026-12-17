import crypto from 'crypto'
import { google } from 'googleapis';

const sheets = google.sheets('v4');

const SPREADSHEET_ID = process.env.EMIRATES_CAR_DATABASE_ID;
const CUSTOMER_TAB = process.env.CUSTOMER_SHEET_NAME || 'emirates-car-sheet'
const SUPPLIERS_TAB = process.env.SUPPLIERS_SHEET_NAME || 'supplier-sheets'
const DISPATCHES_TAB = 'Dispatches';
const QUOTES_TAB = 'Quotes';
const safeStr = (val) => (val === null || val === undefined ? '' : String(val).trim());

const privateKey = (process.env.EMIRATES_CAR_FORMS_PRIVATE_KEY || '').replace(/\\n/g, '\n');
if (!privateKey || !process.env.EMIRATES_CAR_CLIENT_EMAIL) {
    throw new Error('Missing Google Sheets service account credentials in .env.local');
}
export function getSheetsAuth() {
    const scopes = ['https://www.googleapis.com/auth/spreadsheets'];
    return new google.auth.JWT(
        process.env.EMIRATES_CAR_CLIENT_EMAIL,
        null,
        process.env.EMIRATES_CAR_FORMS_PRIVATE_KEY.replace(/\\n/g, '\n'),
        scopes,
        null
    );
}

/**
 * Finds verified suppliers with valid emails matching the requested car make.
 * Supplier columns:
 * A:Timestamp | B:RefNo | C:Email | D:WhatsApp | E:Country | F:PartsType | G:Condition | H:Makes | I:Description | J:BusinessName | K:Verified
 */

export async function getMatchingSuppliers(auth, make = '') {
    const res = await sheets.spreadsheets.values.get({
        auth,
        spreadsheetId: SPREADSHEET_ID,
        range: `${SUPPLIERS_TAB}!A2:K`,
    });

    const rows = res.data.values || [];
    const targetMake = String(make).trim().toLowerCase();

    return rows
        .map((row) => ({
            refNo: (row[1] || '').trim(),
            email: (row[2] || '').trim(),
            whatsapp: (row[3] || '').trim(),
            country: (row[4] || '').trim(),
            partsType: (row[5] || '').trim(),
            condition: (row[6] || '').trim(),
            makes: (row[7] || '').trim(),
            businessName: (row[9] || '').trim() || (row[1] || '').trim(),
            verified: String(row[10] || '').trim().toUpperCase() === 'TRUE',
        }))
        .filter((sup) => {
            if (!sup.verified) return false;
            if (!sup.email || !sup.email.includes('@')) return false;
            if (!targetMake) return true;

            const supportedMakes = sup.makes
                .toLowerCase()
                .split(',')
                .map((m) => m.trim());

            return (
                supportedMakes.includes(targetMake) ||
                supportedMakes.includes('all') ||
                supportedMakes.some((m) => m && targetMake.includes(m))
            );
        });
}

/**
 * Generates unique magic tokens and batch-appends all dispatches in ONE API call.
 */

export async function createDispatchesBatch(auth, inquiryRefNo, suppliers) {
    if (!suppliers.length) return [];

    const sentAt = new Date().toISOString();
    const dispatches = suppliers.map((sup) => ({
        token: 'q_' + crypto.randomBytes(16).toString('hex'),
        inquiryRefNo,
        supplierRefNo: sup.refNo,
        supplierEmail: sup.email,
        businessName: sup.businessName,
        sentAt,
    }));

    const values = dispatches.map((d) => [
        d.token,
        d.inquiryRefNo,
        d.supplierRefNo,
        d.supplierEmail,
        d.sentAt,
        '', // SubmittedAt (empty until supplier submits)
        'SENT',
    ]);

    await sheets.spreadsheets.values.append({
        auth,
        spreadsheetId: SPREADSHEET_ID,
        range: `${DISPATCHES_TAB}!A:G`,
        valueInputOption: 'USER_ENTERED',
        requestBody: { values },
    });

    return dispatches;
}

/**
 * Validates a magic token and fetches safe inquiry details (hiding buyer phone/address).
 */

export async function getDispatchAndInquiryByToken(auth, token) {
    if (!token || typeof token !== 'string') return null;

    const [dispRes, inqRes, supRes] = await Promise.all([
        sheets.spreadsheets.values.get({
            auth,
            spreadsheetId: SPREADSHEET_ID,
            range: `${DISPATCHES_TAB}!A2:G`,
        }),
        sheets.spreadsheets.values.get({
            auth,
            spreadsheetId: SPREADSHEET_ID,
            range: `${CUSTOMER_TAB}!A2:M`,
        }),
        sheets.spreadsheets.values.get({
            auth,
            spreadsheetId: SPREADSHEET_ID,
            range: `${SUPPLIERS_TAB}!A2:K`,
        }),
    ]);

    const dispRows = dispRes.data.values || [];
    const dispIndex = dispRows.findIndex((r) => (r[0] || '').trim() === token.trim());
    if (dispIndex === -1) return null;

    const dispRow = dispRows[dispIndex];
    const dispatch = {
        rowNumber: dispIndex + 2,
        token: dispRow[0],
        inquiryRefNo: (dispRow[1] || '').trim(),
        supplierRefNo: (dispRow[2] || '').trim(),
        supplierEmail: (dispRow[3] || '').trim(),
        sentAt: dispRow[4] || '',
        submittedAt: (dispRow[5] || '').trim(),
        status: (dispRow[6] || '').trim(),
    };

    const inqRows = inqRes.data.values || [];
    const inqRow = inqRows.find((r) => (r[1] || '').trim() === dispatch.inquiryRefNo);
    if (!inqRow) return null;

    const supRows = supRes.data.values || [];
    const supRow = supRows.find((r) => (r[1] || '').trim() === dispatch.supplierRefNo);

    return {
        dispatch,
        supplierName: supRow
            ? safeStr(supRow[9]) || safeStr(supRow[1]) || dispatch.supplierRefNo
            : dispatch.supplierRefNo,
        // Safe public fields ONLY (never expose buyer contact, email, or address to suppliers)
        inquiry: {
            refNo: (inqRow[1] || '').trim(),
            brand: (inqRow[3] || '').trim(),
            partList: (inqRow[6] || '').trim(),
            year: (inqRow[7] || '').trim(),
            model: (inqRow[8] || '').trim(),
            condition: (inqRow[10] || '').trim(),
            timing: (inqRow[11] || '').trim(),
        },
    };

}

export async function saveSupplierQuotesBatch(auth, { dispatch, supplierName, quotes }) {
    const submittedAt = new Date().toISOString();
    const baseId = `QT-${dispatch.inquiryRefNo}-${Date.now().toString().slice(-4)}`;

    const values = quotes.map((q, idx) => [
        `${baseId}-${idx + 1}`,
        dispatch.inquiryRefNo,
        dispatch.supplierRefNo,
        supplierName,
        q.partItem,
        q.partType, // 'GENUINE' | 'AFTERMARKET'
        q.brandName,
        q.partNumber || '',
        Number(q.supplierPriceAED),
        Number(q.customerPriceAED), // Default +20% markup, editable by admin
        q.condition,
        q.availability,
        Number(q.warrantyDays || 0),
        q.notes || '',
        'FALSE', // IsWinner
        '', // WinnerEmailedAt
    ]);
    await Promise.all([
        sheets.spreadsheets.values.append({
            auth,
            spreadsheetId: SPREADSHEET_ID,
            range: `${QUOTES_TAB}!A:P`,
            valueInputOption: 'USER_ENTERED',
            requestBody: { values },
        }),
        sheets.spreadsheets.values.update({
            auth,
            spreadsheetId: SPREADSHEET_ID,
            range: `${DISPATCHES_TAB}!F${dispatch.rowNumber}:G${dispatch.rowNumber}`,
            valueInputOption: 'USER_ENTERED',
            requestBody: {
                values: [[submittedAt, 'SUBMITTED']],
            },
        }),
    ]);
}

/**
 * Fetches recent inquiries along with dispatch counts and submitted Genuine/Aftermarket quotes.
 */
export async function getAdminQuotesOverview(auth, filterRefNo = '') {
    const [inqRes, dispRes, quoteRes, supRes] = await Promise.all([
        sheets.spreadsheets.values.get({
            auth,
            spreadsheetId: SPREADSHEET_ID,
            range: `${CUSTOMER_TAB}!A2:M`,
        }),
        sheets.spreadsheets.values.get({
            auth,
            spreadsheetId: SPREADSHEET_ID,
            range: `${DISPATCHES_TAB}!A2:G`,
        }),
        sheets.spreadsheets.values.get({
            auth,
            spreadsheetId: SPREADSHEET_ID,
            range: `${QUOTES_TAB}!A2:P`,
        }),
        sheets.spreadsheets.values.get({
            auth,
            spreadsheetId: SPREADSHEET_ID,
            range: `${SUPPLIERS_TAB}!A2:K`,
        }),
    ]);

    const supMap = new Map();
    (supRes.data.values || []).forEach((r) => {
        const ref = (r[1] || '').trim();
        if (ref) {
            supMap.set(ref, {
                refNo: ref,
                email: (r[2] || '').trim(),
                whatsapp: (r[3] || '').trim(),
                country: (r[4] || '').trim(),
                businessName: (r[9] || r[1] || '').trim(),
            });
        }
    });

    const dispByInq = new Map();
    (dispRes.data.values || []).forEach((r) => {
        const inqRef = (r[1] || '').trim();
        if (!inqRef) return;
        if (!dispByInq.has(inqRef)) dispByInq.set(inqRef, []);
        dispByInq.get(inqRef).push({
            supplierRefNo: (r[2] || '').trim(),
            status: (r[6] || '').trim(),
        });
    });

    const quotesByInq = new Map();
    (quoteRes.data.values || []).forEach((r, idx) => {
        const inqRef = (r[1] || '').trim();
        if (!inqRef) return;
        const supRef = (r[2] || '').trim();
        const supplier = supMap.get(supRef) || {};

        if (!quotesByInq.has(inqRef)) quotesByInq.set(inqRef, []);
        quotesByInq.get(inqRef).push({
            rowNumber: idx + 2,
            quoteId: (r[0] || '').trim(),
            inquiryRefNo: inqRef,
            supplierRefNo: supRef,
            supplierName: (r[3] || supplier.businessName || supRef).trim(),
            supplierEmail: supplier.email || '',
            supplierCountry: supplier.country || '',
            partItem: (r[4] || '').trim(),
            partType: (r[5] || '').trim(), // 'GENUINE' | 'AFTERMARKET'
            brandName: (r[6] || '').trim(),
            partNumber: (r[7] || '').trim(),
            supplierPriceAED: Number(r[8] || 0),
            customerPriceAED: Number(r[9] || 0),
            condition: (r[10] || '').trim(),
            availability: (r[11] || '').trim(),
            warrantyDays: Number(r[12] || 0),
            notes: (r[13] || '').trim(),
            isWinner: String(r[14] || '').trim().toUpperCase() === 'TRUE',
            winnerEmailedAt: (r[15] || '').trim(),
        });
    });

    const inqRows = inqRes.data.values || [];
    // Show most recent 40 inquiries (or specific ref if ?ref= is passed)
    const sliceStart = filterRefNo ? 0 : Math.max(0, inqRows.length - 40);

    return inqRows
        .slice(sliceStart)
        .reverse()
        .map((r) => {
            const refNo = (r[1] || '').trim();
            const dispatches = dispByInq.get(refNo) || [];
            const quotes = quotesByInq.get(refNo) || [];

            return {
                timestamp: r[0] || '',
                refNo,
                customerEmail: (r[2] || '').trim(),
                brand: (r[3] || '').trim(),
                contact: (r[4] || '').trim(),
                description: (r[5] || '').trim(),
                partList: (r[6] || '').trim(),
                year: (r[7] || '').trim(),
                model: (r[8] || '').trim(),
                address: (r[9] || '').trim(),
                condition: (r[10] || '').trim(),
                dispatchedCount: dispatches.length,
                repliedCount: dispatches.filter((d) => d.status === 'SUBMITTED').length,
                quotes,
            };
        })
        .filter((inq) => {
            if (!inq.refNo) return false;
            if (filterRefNo) return inq.refNo === filterRefNo.trim();
            return inq.dispatchedCount > 0 || inq.quotes.length > 0;
        });
}

/**
 * Updates the final customer price, marks IsWinner = TRUE, and records WinnerEmailedAt.
 */
export async function markQuoteAsWinner(auth, { rowNumber, finalCustomerPriceAED }) {
    const emailedAt = new Date().toISOString();

    await Promise.all([
        sheets.spreadsheets.values.update({
            auth,
            spreadsheetId: SPREADSHEET_ID,
            range: `${QUOTES_TAB}!J${rowNumber}`,
            valueInputOption: 'USER_ENTERED',
            requestBody: { values: [[Number(finalCustomerPriceAED)]] },
        }),
        sheets.spreadsheets.values.update({
            auth,
            spreadsheetId: SPREADSHEET_ID,
            range: `${QUOTES_TAB}!O${rowNumber}:P${rowNumber}`,
            valueInputOption: 'USER_ENTERED',
            requestBody: { values: [['TRUE', emailedAt]] },
        }),
    ]);

    return emailedAt;
}