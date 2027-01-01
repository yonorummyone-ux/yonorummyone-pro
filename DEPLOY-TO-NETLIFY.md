# YonoRummyOne Pro (Final v2) — Netlify + Neon Setup Guide

## Step 1 — Neon Free PostgreSQL Database
1. https://neon.tech par free account banayein (GitHub login chalega) aur naya project create karein.
2. **Connect** tab se **Connection string** (`postgresql://...`) copy karein.
3. Left menu mein **SQL Editor** kholein, `database-setup.sql` ka poora code paste karein aur **Run** dabayein.

## Step 2 — GitHub par Upload karein (Phone se)
1. `yonorummyone-pro-netlify-v2.zip` ko phone mein **Extract / Unzip** karein.
2. GitHub par apni Netlify wali repository kholein (ya nayi repo banayein) aur `yonorummyone-pro-netlify-v2` folder ke andar ki saari files aur folders (`package.json`, `netlify.toml`, `index.html`, `src/`, `public/`, `netlify/`, `database-setup.sql`) upload karke commit kar dein.

## Step 3 — Netlify Deploy & Environment Variables
1. https://app.netlify.com -> **Add new site -> Import an existing project -> GitHub** -> apni repo select karein -> **Deploy site**.
2. **Site configuration -> Environment variables -> Add a variable** mein yeh 2 variables add karein:
   - `DATABASE_URL` = Step 1 wali Neon Connection String
   - `ADMIN_PASSWORD` = Apna strong password (default: `Admin@1234`)
3. **Deploys** tab mein jaakar **Trigger deploy -> Deploy site** dabayein.

## Step 4 — Admin Panel, 10 SEO FAQs & Phone App Install
- **Public Site:** `https://your-site.netlify.app/`
- **Admin Login:** `https://your-site.netlify.app/admin/login`
- **Google Sitemap:** `https://your-site.netlify.app/sitemap.xml`
- **10 SEO FAQs:** App Editor ke **FAQs** tab mein **Auto-Fill 10 SEO FAQs** dabayein ya unlimited FAQs add karein.
- **Upload & Publish:** Har tab ke upar aur neeche **Upload & Publish App to Live Website** button milega — tap karte hi live site update ho jaayegi.
- **Phone App Install:** Chrome mein site ya admin khol kar **Install Phone App** button (ya Chrome `⋮ -> Install app`) tap karein.
