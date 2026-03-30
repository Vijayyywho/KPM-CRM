export const handler = async (event: any) => {
    const CLICK_UP_KEY = process.env.CLICKUP_API_KEY;

    if (!CLICK_UP_KEY) {
        return {
            statusCode: 500,
            body: JSON.stringify({ error: "CLICKUP_API_KEY not found in Netlify env" })
        };
    }

    // Pure path extraction
    const path = event.path.replace(/\/\.netlify\/functions\/clickup-api/, '');
    const url = `https://api.clickup.com/api/v2${path}${event.rawQuery ? '?' + event.rawQuery : ''}`;

    try {
        const response = await fetch(url, {
            method: event.httpMethod,
            headers: {
                'Authorization': CLICK_UP_KEY,
                'Content-Type': 'application/json'
            },
            body: event.body && event.httpMethod !== 'GET' ? event.body : undefined
        });

        const data = await response.json();

        return {
            statusCode: response.status,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        };
    } catch (error) {
        return {
            statusCode: 500,
            body: JSON.stringify({ error: "Proxy connection failed" })
        };
    }
};
