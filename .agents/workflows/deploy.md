---
description: how to deploy the application to Vercel or Firebase
---

# Deployment Workflow

This workflow helps you prepare your application for production.

1. **Environment Check**
   Ensure your `.env` file contains the latest `VITE_CLICKUP_API_KEY` and Firebase configuration.

2. **Build the Application**
   Run the following command to generate the production bundle:
   ```bash
   npm run build
   ```

3. **Deploy to Vercel (CLI)**
   If you have the Vercel CLI installed:
   ```bash
   npx vercel --prod
   ```

4. **Deploy to Firebase Hosting**
   If you prefer Firebase:
   ```bash
   firebase deploy --only hosting
   ```

// turbo
5. **Install Deployment Dependencies**
   If you haven't yet, install the required CLIs:
   ```powershell
   npm install -g vercel firebase-tools
   ```
