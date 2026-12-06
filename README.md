# Vellmarch — business website

Plain HTML, CSS and JavaScript. No build step, nothing to install.
Hosted free on Cloudflare (Workers). Every push to GitHub updates the live site in about a minute.

## What each file is

| File | What it is |
|---|---|
| `index.html` | Home page |
| `services.html` | Services & Pricing (setup fees, care plan, usage) |
| `demos.html` | Demos (try the chatbot, the example call, the call recording) |
| `about.html` | About (the founder) |
| `faq.html` | FAQ |
| `contact.html` | Contact (form, Calendly, email, LinkedIn, WhatsApp, Facebook) |
| `privacy.html` | Privacy page (what the site collects). Update it if you add new tools |
| `404.html` | "Page not found" page |
| `css/style.css` | All colors, fonts and spacing. Colors are at the top: `--accent` is the blue, `--ink` the dark navy, `--orange` the main buttons, `--bg` the page background |
| `fonts/` | The Archivo font (all text) and Space Grotesk (the "Vellmarch" name in the logo), hosted on your site. Leave them alone. |
| `js/main.js` | Dark mode, accessibility menu, mobile menu, form, the floating dots in the background, the "Open the chat" button, and the swap that shows the Vellmarch logo instead of the chatbot's stock photo. You rarely need to touch it. |
| `worker.js` | A small script that runs only for the Demos page. It shows the call recording player once `demo-hvac-call.mp3` exists. Leave it alone. |
| `assets/` | Images: logo icon (`favicon.svg`, `favicon-32.png`, `apple-touch-icon.png`), the logo for the chatbot (`vellmarch-avatar.png`) and the share image (`og-image.png`) |
| `CHATBOT.md` | The text to paste into your chatbot builder (name, greeting, what it knows). Not shown on the website. |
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

Prices are written in four places. Change all four, so the website and the chatbot say the same thing:

1. `services.html`: search for `$297`, `$497`, `$697` and `$97`. Each price is inside `<span class="amount">...</span>`.
   The line under each setup price starts with `Then the $97/month care plan`.
2. `faq.html`: the answer to "How does billing work?".
3. The page description at the top of `services.html` (`<meta name="description"` and `og:description`).
4. `CHATBOT.md`, then paste the new text into your chatbot builder.

## How to add your usage rates (when you have them)

The usage card on `services.html` explains the prepaid balance but shows no rates yet.

1. In `services.html`, search for `USAGE RATES`. The comment there shows where the rates go and has a ready example box.
2. Add the rates to the two lines above it, for example `Calls are billed at $X per minute, rounded up to the next minute`.
3. To show the example box, delete the first line of that comment (starts with `<!-- =====`) and the last line (ends with `===== -->`), then write real numbers in place of the words in capitals.
4. Add the same rates to "How does billing work?" in `faq.html` and to `CHATBOT.md` (then paste it into the chatbot builder).

## The demo call recording

1. Name the file exactly `demo-hvac-call.mp3`. Keep it under 25 MB (a 1 to 2 minute MP3 is about 1 to 3 MB).
2. On GitHub, open the top folder of the repository (where `index.html` is) → **Add file** → **Upload files** → drop the file → **Commit changes**.
3. About a minute later, a player shows under the example call on the Demos page. Until the file is there, the page shows no player at all.

## If you change the CSS or JS files

Browsers keep these files for up to an hour. After editing `css/style.css` or `js/main.js`,
change the number in `style.css?v=9` and `main.js?v=9` (in all 8 `.html` files) to the next number, e.g. `v=10`.
Then every visitor gets the new version right away.

## Things that appear on every page

The sidebar, footer and chatbot code are copied into all 8 `.html` files.
To change them everywhere at once, use VS Code (free): open the folder, press `Ctrl + Shift + H`
(Find and Replace in all files), and replace the old text with the new text.

## Hidden sections you can switch on later

- **Client testimonials** (`index.html`, search `CLIENT RESULTS`). Real quotes only, with permission.
- **Your story** (`about.html`, search `YOUR STORY`).
- **Usage example** (`services.html`, search `USAGE RATES`). See "How to add your usage rates" above.
- To show one: delete the first line of the comment (starts with `<!-- =====`) and the last line (ends with `===== -->`).

## The chatbot widget

The embed code is in all 8 `.html` files, under the comment `AI WEBSITE CHATBOT`.
The chatbot's name, greeting, photo and answers are set in your chatbot builder, not in these files.
`CHATBOT.md` has the text to paste there.

## The contact form (Formspree)

The form in `contact.html` sends to your Formspree form (`https://formspree.io/f/xljnrnld`), which emails each message to you.
The free plan allows 50 messages a month. A hidden "honeypot" field catches simple spam bots.
If a message never reaches your inbox, check the **Spam** tab of your form on formspree.io first.

## Share preview and Google basics

- Each page's Google title and description are at the top of the file: `<title>` and `<meta name="description">`.
- The image shown on LinkedIn/Facebook is `assets/og-image.png` (1200 × 630 px). Replace it with a file of the same name and size.
- LinkedIn caches previews. After changing it, paste your link into linkedin.com/post-inspector to refresh it.

## Connecting a custom domain later

1. Buy the domain. Cloudflare Registrar sells at cost price, with no markup.
2. Cloudflare dashboard → **Workers & Pages** → **moaviz-site** → **Settings** → **Domains & Routes** → **Add** → **Custom domain** → type it → follow the steps.
   If the domain is on Cloudflare already, it connects by itself. If you bought it elsewhere, Cloudflare tells you which DNS record to add there.
3. Then replace `https://moaviz-site.moavizhassan1427.workers.dev` with your new address in all files (VS Code `Ctrl + Shift + H`),
   including `sitemap.xml` and `robots.txt`, so Google and LinkedIn use the new address.
