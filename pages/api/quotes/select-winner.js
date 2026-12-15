import {
    getSheetsAuth,
    getAdminQuotesOverview,
    markQuoteAsWinner,
} from '../../../public/lib/quote-sheet';
import {
    createQuoteTransporter,
    sendWinnerSelectionEmail,
} from '../../../public/lib/quote-mailer';

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ message: 'Method not allowed' });
    }

    const secret = req.headers['x-admin-secret'];
    if (!process.env.QUOTES_ADMIN_SECRET || secret !== process.env.QUOTES_ADMIN_SECRET) {
        return res.status(401).json({ message: 'Unauthorized admin access.' });
    }

    try {
        const { inquiryRefNo, quoteId, finalCustomerPriceAED } = req.body || {};
        if (!inquiryRefNo || !quoteId) {
            return res.status(400).json({ message: 'Missing inquiryRefNo or quoteId.' });
        }

        const auth = getSheetsAuth();
        const inquiries = await getAdminQuotesOverview(auth, inquiryRefNo);
        const inquiry = inquiries[0];

        if (!inquiry) {
            return res.status(404).json({ message: 'Inquiry not found.' });
        }

        const quote = inquiry.quotes.find((q) => q.quoteId === quoteId);
        if (!quote) {
            return res.status(404).json({ message: 'Quote not found.' });
        }

        if (!quote.supplierEmail) {
            return res.status(400).json({
                message: 'Supplier does not have an email address on file.',
            });
        }

        const vehicleTitle = `${inquiry.year} ${inquiry.brand} ${inquiry.model}`.trim();
        const transporter = createQuoteTransporter();

        await sendWinnerSelectionEmail(transporter, {
            supplierEmail: quote.supplierEmail,
            supplierName: quote.supplierName,
            inquiryRefNo: inquiry.refNo,
            vehicleTitle,
            quote,
        });

        const emailedAt = await markQuoteAsWinner(auth, {
            rowNumber: quote.rowNumber,
            finalCustomerPriceAED: finalCustomerPriceAED || quote.customerPriceAED,
        });

        res.setHeader('X-Robots-Tag', 'noindex');
        return res.status(200).json({
            message: `Selection email sent to ${quote.supplierName} (${quote.supplierEmail}).`,
            emailedAt,
        });
    } catch (error) {
        console.error('Select winner error:', error);
        return res.status(500).json({ message: 'Failed to send winner email.' });
    }
}