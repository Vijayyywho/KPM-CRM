# 🚀 Fixing ClickUp API 404s on Netlify

Since Netlify is a static host, your local Vite proxy doesn't exist in production. To fix this securely, we use **Netlify Functions** as a "middleman" (proxy).

### 1. Create the Serverless Function
Create a file at `netlify/functions/clickup-api.ts`. This function will:
- Receive your request.
- Attach your **Secret API Key** (hidden from the browser).
- Forward the request to ClickUp.

```typescript
// netlify/functions/clickup-api.ts
export const handler = async (event) => {
  const API_KEY = process.env.CLICKUP_API_KEY; // Managed in Netlify UI
  
  // Extract path (e.g., /list/123/task)
  const path = event.path.replace("/.netlify/functions/clickup-api", "");
  const url = `https://api.clickup.com/api/v2${path}${event.rawQuery ? "?" + event.rawQuery : ""}`;

  const response = await fetch(url, {
    method: event.httpMethod,
    headers: {
      "Authorization": API_KEY,
      "Content-Type": "application/json"
    },
    body: event.body
  });

  const data = await response.json();

  return {
    statusCode: response.status,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  };
};
```

### 2. Configure Redirects
I've created a `netlify.toml` file in your root folder. This map's your frontend calls to the function:

```toml
[[redirects]]
  from = "/clickup-api/*"
  to = "/.netlify/functions/clickup-api/:splat"
  status = 200
```
This means when your code calls `/clickup-api/list/123`, Netlify automatically sends it to your serverless function!

### 3. Secure Your API Key
1. Go to **Netlify > Site Settings > Environment Variables**.
2. Add `CLICKUP_API_KEY`. 
3. **Crucial**: Do NOT use `VITE_` prefix here. This ensures the key stays on the server and never reaches the user's browser.

### 4. Update Frontend
Your `clickupService.ts` now uses a simple relative path:
```javascript
const CLICKUP_BASE_URL = '/clickup-api';
// ... then in fetch ...
fetch(`${CLICKUP_BASE_URL}/list/${id}`)
```
This works in **both** local development (via Vite proxy) and production (via Netlify redirect)!
