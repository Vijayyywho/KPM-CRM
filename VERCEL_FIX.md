# 🚀 Fixing ClickUp API 404s on Vercel

If you've switched to Vercel, you need a slightly different setup than Netlify.

### 1. Create the Vercel Proxy Function
Create a file at `api/clickup-api.ts`. Vercel automatically detects files in the `api/` folder as serverless functions.

### 2. Configure Rewrites
I've created a `vercel.json` file in your root folder. This maps your frontend calls to the function:

```json
{
  "rewrites": [
    {
      "source": "/clickup-api/:path*",
      "destination": "/api/clickup-api?path=:path*"
    },
    {
      "source": "/(.*)",
      "destination": "/"
    }
  ]
}
```

### 3. Secure Your API Key in Vercel
1. Go to your **Vercel Dashboard**.
2. Select your project > **Settings** > **Environment Variables**.
3. Add a new variable:
   - **Key**: `CLICKUP_API_KEY`
   - **Value**: `pk_your_actual_key_here`
4. **Important**: Ensure there is NO `VITE_` prefix.

### 4. Deploying
Push your changes to GitHub. Vercel will pick up `vercel.json` and the `api/` folder automatically.

```powershell
git add .
git commit -m "Add Vercel API proxy"
git push origin main
```

Your `/clickup-api` calls will now be handled by Vercel's backend, keeping your API key safe and fixing the 404 errors!
