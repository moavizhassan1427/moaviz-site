// Vellmarch website: everything is served as static files.
// This small script runs only for the Demos page (see "run_worker_first" in
// wrangler.jsonc). It shows the audio player for the example call only once
// the recording, /demo-hvac-call.mp3, has been added to the site.
const AUDIO_PATH = '/demo-hvac-call.mp3';

export default {
  async fetch(request, env) {
    const page = await env.ASSETS.fetch(request);
    const type = page.headers.get('content-type') || '';
    if (!page.ok || !type.includes('text/html')) return page;

    const audio = await env.ASSETS.fetch(new Request(new URL(AUDIO_PATH, request.url), { method: 'HEAD' }));
    if (audio.ok) return page;

    // No recording yet: remove the player so visitors never see an empty one.
    return new HTMLRewriter()
      .on('[data-demo-audio]', { element(el) { el.remove(); } })
      .transform(page);
  },
};
