// Vellmarch website: everything is served as static files.
// 1. Visitors who land on the old workers.dev address are sent to vellmarch.com.
// 2. On the Demos page, the call recording player only shows once
//    /demo-hvac-call.mp3 has been added to the site.
const DOMAIN = 'https://vellmarch.com';
const AUDIO_PATH = '/demo-hvac-call.mp3';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname.endsWith('.workers.dev')) {
      return Response.redirect(DOMAIN + url.pathname + url.search, 301);
    }

    const page = await env.ASSETS.fetch(request);
    const isDemos = /^\/demos(\.html|\/)?$/.test(url.pathname);
    const type = page.headers.get('content-type') || '';
    if (!isDemos || !page.ok || !type.includes('text/html')) return page;

    const audio = await env.ASSETS.fetch(new Request(new URL(AUDIO_PATH, request.url), { method: 'HEAD' }));
    if (audio.ok) return page;

    // No recording yet: remove the player so visitors never see an empty one.
    return new HTMLRewriter()
      .on('[data-demo-audio]', { element(el) { el.remove(); } })
      .transform(page);
  },
};
