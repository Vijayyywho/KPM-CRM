import type { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(req: VercelRequest, res: VercelResponse) {
    const CLICKUP_KEY = process.env.CLICKUP_API_KEY;

    if (!CLICKUP_KEY) {
        return res.status(500).json({ error: 'CLICKUP_API_KEY not defined in Vercel environment' });
    }

    // The path comes from the rewrite: /clickup-api/:path* -> /api/clickup-api?path=:path*
    const { path } = req.query;

    // Construct the ClickUp URL
    // We need to rebuild the query string for ClickUp as well
    const queryParams = new URLSearchParams(req.query as any);
    queryParams.delete('path'); // remove our internal 'path' param

    const queryString = queryParams.toString();
    const clickupUrl = `https://api.clickup.com/api/v2/${path}${queryString ? '?' + queryString : ''}`;

    try {
        const response = await fetch(clickupUrl, {
            method: req.method,
            headers: {
                'Authorization': CLICKUP_KEY,
                'Content-Type': 'application/json',
            },
            body: req.method !== 'GET' && req.method !== 'HEAD' ? JSON.stringify(req.body) : undefined,
        });

        const data = await response.json();
        return res.status(response.status).json(data);
    } catch (error) {
        console.error('Vercel Proxy Error:', error);
        return res.status(500).json({ error: 'Failed to proxy request to ClickUp' });
    }
}
