# Deployment Guide

## Netlify Deployment

Your Victory Sports project is now ready for Netlify deployment.

### Quick Deploy

1. **Go to Netlify:** https://app.netlify.com/
2. **Click "Add new site" → "Import an existing project"**
3. **Connect to GitHub** and select the `dateflow4-max/victory-sports` repository
4. **Build settings are automatically configured** via `netlify.toml`:
   - Build command: `npm run build`
   - Publish directory: `dist`
   - Node version: 20

5. **Add environment variables** (if needed):
   - Go to Site settings → Environment variables
   - Add any required variables from your `.env.example`

6. **Deploy!** Netlify will automatically build and deploy your site

### Configuration Files

- **netlify.toml**: Main Netlify configuration
  - Build settings
  - Redirect rules for SPA routing
  - Development server settings

- **_redirects**: Fallback routing for client-side navigation

### Automatic Deployments

Once connected, Netlify will automatically deploy:
- Every push to the `main` branch (production)
- Preview deployments for pull requests

### Local Testing

Before deploying, test locally:
```bash
npm install
npm run build
npm run preview
```

### Custom Domain

To add a custom domain:
1. Go to Site settings → Domain management
2. Add your custom domain
3. Update DNS records as instructed by Netlify

## Repository

GitHub: https://github.com/dateflow4-max/victory-sports
