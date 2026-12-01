# Sayuri Kose — Portfolio Website

Minimalist journalist, editor, and translator portfolio designed with a 3-column square photo grid, 1-click project pages with photo viewer/lightbox, selected works archive, bilingual about/contact pages, and zero build dependencies.

## Features
- **Zero-build static site** — Pure HTML, CSS, vanilla JavaScript, and JSON data files. Deploys directly to **GitHub Pages** or **Cloudflare Pages** for **\$0/month**.
- **Visual Editing with Pages CMS** — Pre-configured `.pages.yml` lets you log in with GitHub at [app.pagescms.org](https://app.pagescms.org) to add new projects, upload photos, reorder the grid, or edit your bio/email from any browser without touching code.
- **Self-hosted optimized photos** — All project photographs are stored locally inside `images/projects/` (no dependency on Studio.Design).
- **SEO & Legacy Link Support** — Includes Open Graph metadata, JSON-LD `Person` schema, `sitemap.xml`, `robots.txt`, and automatic redirects for old `/home` and `/work` URLs.

## Quick Customization (Before Publishing)
Open `data/site.json` (or edit **Site Info, About & Contact** in Pages CMS) and replace:
```json
"email": "hello@sayurikose.com"
```
with your actual contact email address.

## Free Hosting on GitHub Pages (\$0/month)
1. Create a free account on [github.com](https://github.com) and create a new **public** repository (for example, `sayurikose-portfolio`).
2. Upload all files in this folder to the repository (or push via Git).
3. Go to **Settings → Pages** in your GitHub repository:
   - Under **Build and deployment → Source**, choose **Deploy from a branch**.
   - Select **Branch: `main`**, folder **`/ (root)`**, and click **Save**.
4. Your site will be live within ~1 minute at `https://<your-username>.github.io/sayurikose-portfolio/`.

### Connecting `sayurikose.com`
1. In GitHub **Settings → Pages → Custom domain**, enter `sayurikose.com` and click **Save**.
2. In your domain registrar's DNS settings (where you pay for `sayurikose.com`), add these DNS records:
   - Four **A** records for `@` (root domain) pointing to GitHub Pages:
     - `185.199.108.153`
     - `185.199.109.153`
     - `185.199.110.153`
     - `185.199.111.153`
   - One **CNAME** record for `www` pointing to `<your-username>.github.io`
3. Wait 10–30 minutes for DNS propagation, then check **Enforce HTTPS** in GitHub Pages settings.

*(Alternative: Connect the same GitHub repository to **Cloudflare Pages** for free global CDN + automatic HTTPS—leave the build command empty and set the output directory to `/`.)*

## Adding New Projects Yourself (No Code)
1. Go to [app.pagescms.org](https://app.pagescms.org) and sign in with your GitHub account.
2. Select your portfolio repository — Pages CMS automatically reads `.pages.yml`.
3. Click **Projects → Add item**:
   - Upload your **Cover Photo** (automatically cropped to a clean square on the grid).
   - Enter Title, Year/Date, Role, Location, Description, optional Additional Photos, Credits, and Related Links.
   - Drag items to reorder how they appear in the 3-column grid.
4. Click **Save** — GitHub Pages automatically updates your live site within ~30–60 seconds.
