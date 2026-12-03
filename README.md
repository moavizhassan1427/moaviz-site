# Moaviz Hassan — business website

Plain HTML, CSS and JavaScript. No build step, nothing to install.
Hosted free on Cloudflare (Workers). Every push to GitHub updates the live site in about a minute.

## What each file is

| File | What it is |
|---|---|
| `index.html` | Home page |
| `services.html` | Services & Pricing |
| `demos.html` | Demos |
| `about.html` | About |
| `faq.html` | FAQ |
| `contact.html` | Contact (form, Calendly, email, WhatsApp) |
| `privacy.html` | Privacy page (what the site collects). Update it if you add new tools |
| `404.html` | "Page not found" page |
| `css/style.css` | All colors, fonts and spacing. Colors are at the top: `--accent` is the blue, `--ink` the dark navy, `--bg` the page background |
| `fonts/` | The Archivo font, hosted on your site. Leave it alone. |
| `js/main.js` | Dark mode, accessibility menu, mobile menu, form, the floating dots in the background, and the swap that shows the MH logo instead of the chatbot's stock photo. You rarely need to touch it. |
| `assets/` | Images: logo icon (`favicon.svg`) and share image (`share-image.png`) |
| `_headers`, `wrangler.jsonc`, `.assetsignore` | Cloudflare settings. Leave them alone. |

## How to change text (easiest way: on GitHub, in your browser)

1. Go to your repository on github.com.
2. Click the file, for example `services.html`.
3. Click the **pencil icon** (Edit) at the top right.
4. Press `Ctrl + F` to find the words you want to change. Change only the words **between** the tags, for example
   `<h3>Website Chatbot</h3>` becomes `<h3>AI Chatbot</h3>`. Don't delete the `<...>` parts.
5. Click **Commit changes** (green button), then **Commit changes** again.
6. Wait about 1 minute and refresh your live site.

If you break something, open the file's **History** on GitHub and copy back the old version.

## How to change prices

Open `services.html` and search for `$297`, `$497` or `$697`. Each price is inside
`<span class="amount">$297</span>`. The line under it (`Then pay per conversation...`) is the usage text.
If you change the phone number fee ($10/month), also change it in `faq.html` ("How does billing work?").

## If you change the CSS or JS files

Browsers keep these files for up to an hour. After editing `css/style.css` or `js/main.js`,
change the number in `style.css?v=8` and `main.js?v=8` (in all 8 `.html` files) to the next number, e.g. `v=9`.
Then every visitor gets the new version right away.

## Things that appear on every page

The sidebar, footer and chatbot code are copied into all 8 `.html` files.
To change them everywhere at once, use VS Code (free): open the folder, press `Ctrl + Shift + H`
(Find and Replace in all files), and replace the old text with the new text.

## How to add images (demo screenshots)

1. In GitHub, open the `assets` folder → **Add file** → **Upload files**. Upload e.g. `hvac-demo.png`.
   Keep files small: under 300 KB. Shrink them for free at squoosh.app.
2. In `demos.html`, find the demo card and replace
   `Screenshot or video coming soon` with:
   `<img src="/assets/hvac-demo.png" alt="HVAC call agent demo" loading="lazy">`
3. For a video: on YouTube or Loom, click **Share → Embed**, copy the `<iframe ...>` code, and paste it in the same place.

## Hidden sections you can switch on later

- **Client testimonials** (`index.html`, search `CLIENT RESULTS`). Real quotes only, with permission.
- **Your story** (`about.html`, search `YOUR STORY`).
- To show either one: delete the first line of the comment (starts with `<!-- =====`) and the last line (ends with `===== -->`).

## The chatbot widget

Search for `AI WEBSITE CHATBOT` in each `.html` file and paste your embed code on the line below it.
It must go in all 8 files.

## The contact form (Formspree)

In `contact.html`, find `https://formspree.io/f/YOUR_FORM_ID` and replace `YOUR_FORM_ID` with your Formspree form ID.
The free plan allows 50 messages a month. Formspree emails each message to you.

## Share preview and Google basics

- Each page's Google title and description are at the top of the file: `<title>` and `<meta name="description">`.
- The image shown on LinkedIn/Facebook is `assets/share-image.png` (1200 × 630 px). Replace it with a file of the same name and size.
- LinkedIn caches previews. After changing it, paste your link into linkedin.com/post-inspector to refresh it.

## Connecting a custom domain later (e.g. moavizhassan.com)

1. Buy the domain. Cloudflare Registrar sells at cost price, with no markup.
2. Cloudflare dashboard → **Workers & Pages** → **moaviz-site** → **Settings** → **Domains & Routes** → **Add** → **Custom domain** → type it → follow the steps.
   If the domain is on Cloudflare already, it connects by itself. If you bought it elsewhere, Cloudflare tells you which DNS record to add there.
3. Then replace `https://moaviz-site.moavizhassan1427.workers.dev` with your new address in all files (VS Code `Ctrl + Shift + H`),
   including `sitemap.xml` and `robots.txt`, so Google and LinkedIn use the new address.
