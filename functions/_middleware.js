// Only used by the old Cloudflare Pages copy (moaviz-site.pages.dev). The real site runs from worker.js.
// Sends every visitor of that copy to the real website, so internal files stay private and the form works.
export function onRequest({ request, next }) {
  const url = new URL(request.url);
  if (!url.hostname.endsWith('.pages.dev')) return next();
  const internal = /^\/(server|functions|README|CHATBOT|worker|wrangler)/i.test(url.pathname);
  return Response.redirect('https://vellmarch.com' + (internal ? '/' : url.pathname + url.search), 301);
}
