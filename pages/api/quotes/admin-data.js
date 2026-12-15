import { getSheetsAuth, getAdminQuotesOverview } from '../../../public/lib/quote-sheet';

export default async function handler(req, res) {
    if (req.method !== 'GET') {
        return res.status(405).json({ message: 'Method not allowed' });
    }

    const secret = req.headers['x-admin-secret'];
    if (!process.env.QUOTES_ADMIN_SECRET || secret !== process.env.QUOTES_ADMIN_SECRET) {
        return res.status(401).json({ message: 'Unauthorized admin access.' });
    }

    try {
        const auth = getSheetsAuth();
        const filterRef = typeof req.query.ref === 'string' ? req.query.ref : '';
        const inquiries = await getAdminQuotesOverview(auth, filterRef);

        res.setHeader('X-Robots-Tag', 'noindex');
        return res.status(200).json({ inquiries });
    } catch (error) {
        console.error('Admin quotes fetch error:', error);
        return res.status(500).json({ message: 'Failed to load admin quotes.' });
    }
}