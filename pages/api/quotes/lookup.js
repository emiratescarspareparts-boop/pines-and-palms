import {
    getSheetsAuth,
    getDispatchAndInquiryByToken,
} from '../../../public/lib/quote-sheet';

export default async function handler(req, res) {
    if (req.method !== 'GET') {
        return res.status(405).json({ message: 'Method not allowed' });
    }

    const { token } = req.query;
    if (!token || typeof token !== 'string') {
        return res.status(400).json({ message: 'Missing quote token.' });
    }

    try {
        const auth = getSheetsAuth();
        const record = await getDispatchAndInquiryByToken(auth, token);

        if (!record) {
            return res.status(404).json({ message: 'Invalid or expired quote link.' });
        }

        const alreadySubmitted =
            Boolean(record.dispatch.submittedAt) ||
            record.dispatch.status === 'SUBMITTED';

        res.setHeader('X-Robots-Tag', 'noindex');
        return res.status(200).json({
            alreadySubmitted,
            submittedAt: record.dispatch.submittedAt || null,
            supplierName: record.supplierName,
            inquiry: record.inquiry,
        });
    } catch (error) {
        console.error('Quote lookup error:', error);
        return res.status(500).json({ message: 'Failed to load quote request.' });
    }
}