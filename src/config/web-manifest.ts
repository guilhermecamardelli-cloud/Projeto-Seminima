import { APP_DESCRIPTION, APP_NAME } from './app.ts';

/** The page color of the Compasso look, the default one (src/ui/base.css). */
const PAGE_COLOR = '#eef0f2';

/**
 * What the phone or the browser needs to install the app (US-1001). `base` is the path where
 * the site is published: on GitHub Pages it is the name of the repository (ADR-0010).
 */
export function webManifest(base: string) {
  return {
    id: base,
    name: APP_NAME,
    short_name: APP_NAME,
    description: APP_DESCRIPTION,
    lang: 'pt-BR',
    start_url: base,
    scope: base,
    display: 'standalone' as const,
    background_color: PAGE_COLOR,
    theme_color: PAGE_COLOR,
    icons: [
      { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      {
        src: 'icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable' as const,
      },
    ],
  };
}
