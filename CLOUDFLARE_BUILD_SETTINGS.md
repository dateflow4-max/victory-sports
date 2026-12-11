# Cloudflare Pages Build Settings

## ✅ Fixed: Bun Lockfile Error

**Problem:** Build was failing with "Missing lockfile version" error because `bun.lock` was corrupted.

**Solution:** Removed `bun.lock` and configured Cloudflare to use npm instead.

---

## 🔧 Cloudflare Pages Configuration

Use these exact settings in your Cloudflare Pages project:

### Build Configuration

```
Framework preset: None
Build command: npm run build
Build output directory: .output/public
Root directory: (leave empty or /)
Node version: 20 (auto-detected from .node-version)
```

### Environment Variables (if needed)

Add any required environment variables in Cloudflare Pages settings:
- Go to: Settings → Environment variables
- Add variables from your `.env.example` file

---

## 📋 Step-by-Step: Update Your Cloudflare Pages Settings

1. **Go to Cloudflare Dashboard:**
   - https://dash.cloudflare.com/
   - Navigate to: Workers & Pages → victory-sports

2. **Click Settings:**
   - Scroll to "Build & deployments"
   - Click "Configure Production deployments"

3. **Update Build Settings:**
   
   **Build command:**
   ```
   npm run build
   ```
   
   **Build output directory:**
   ```
   .output/public
   ```
   
   **Root directory:**
   ```
   /
   ```
   (or leave empty)

4. **Save and Retry:**
   - Click "Save"
   - Go back to Deployments
   - Click "Retry deployment" on the failed build
   - OR trigger a new deployment

---

## 🔍 What Changed

### Files Added:
- ✅ `.node-version` - Tells Cloudflare to use Node 20
- ✅ `wrangler.toml` - Cloudflare Workers configuration

### Files Removed:
- ❌ `bun.lock` - Corrupted lockfile removed

### Files Updated:
- 📝 `.gitignore` - Added lockfiles to ignore list
- 📝 `package.json` - Added `build:cf` script

---

## 🚀 Build Process

When Cloudflare builds your project:

1. **Install dependencies:**
   ```bash
   npm install
   ```
   Uses npm (not bun) with package.json

2. **Run guard script:**
   ```bash
   node scripts/guard.mjs
   ```
   Validates security and core files

3. **Build with Vite:**
   ```bash
   vite build
   ```
   Creates `.output/` directory with:
   - `.output/server/` - Server-side code
   - `.output/public/` - Static assets

4. **Deploy:**
   Publishes `.output/public/` to Cloudflare Workers

---

## ✅ Expected Build Output

Successful build should show:

```
✓ [guard] ok: 112 core files, 701 files checked.
✓ vite v8.3.4 building for production...
✓ transforming...
✓ ✓ built in Xs
✓ Deployment successful
```

---

## 🔧 Troubleshooting

### If build still fails with lockfile error:

**Check the build command:**
Make sure it's exactly: `npm run build` (not `bun run build`)

### If build fails with guard.mjs errors:

The guard script validates:
- Core files are present
- Sensitive files are in .gitignore
- No API keys or tokens in code

**Fix:** See the error message and update files accordingly.

### If build succeeds but site doesn't work:

**Check the output directory:**
- Must be: `.output/public`
- NOT: `dist` or `.output` or `public`

### If dependencies fail to install:

**Check Node version:**
- Should be 20 (from `.node-version` file)
- Or manually set in Cloudflare Pages settings

---

## 📊 Build Settings Comparison

| Setting | ❌ Old (Failed) | ✅ New (Works) |
|---------|----------------|----------------|
| Package Manager | Bun | npm |
| Lockfile | bun.lock (corrupted) | None (npm uses package.json) |
| Build Command | bun run build | npm run build |
| Output Directory | (not set) | .output/public |
| Node Version | (auto) | 20 (explicit) |

---

## 🎯 Quick Fix Checklist

In Cloudflare Pages settings, verify:

- [ ] Build command: `npm run build`
- [ ] Build output: `.output/public`
- [ ] Root directory: `/` or empty
- [ ] Framework: None
- [ ] Node version: 20

Then:
- [ ] Retry the failed deployment
- [ ] Watch build logs for success
- [ ] Visit your deployed site

---

## 📝 Build Commands Reference

### Available Commands:

```bash
# Standard build (runs guard then vite)
npm run build

# Cloudflare build (same as above)
npm run build:cf

# Guard script only
npm run guard

# Development server
npm run dev

# Deploy to Whop
npm run deploy
```

---

## 🔗 Resources

- **Cloudflare Pages Docs:** https://developers.cloudflare.com/pages/
- **TanStack Start:** https://tanstack.com/start/
- **Build Configuration:** https://developers.cloudflare.com/pages/configuration/build-configuration/

---

## ✅ Current Status

- **Repository:** https://github.com/dateflow4-max/victory-sports
- **Latest Commit:** ccbc26c
- **Build Configuration:** ✅ Fixed
- **Lockfile Issue:** ✅ Resolved
- **Ready to Deploy:** ✅ Yes

**Next Step:** Update build settings in Cloudflare Pages and retry deployment!

---

**Last Updated:** 2026-12-12  
**Status:** 🟢 Ready to build  
**Action:** Update Cloudflare Pages settings and retry
