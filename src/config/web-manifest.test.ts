import { describe, expect, it } from 'vitest';
import strings from '../../content/strings/pt-BR.json';
import { APP_DESCRIPTION, APP_NAME } from './app.ts';
import { webManifest } from './web-manifest.ts';

/** Only the paths are used; nothing is loaded. */
const publicFiles = Object.keys(import.meta.glob('../../public/icons/*'));

describe('webManifest', () => {
  it('uses the name of the app from the configuration', () => {
    expect(webManifest('/')).toMatchObject({ name: APP_NAME, short_name: APP_NAME });
  });

  it('describes the app with its tagline', () => {
    expect(APP_DESCRIPTION).toBe(strings['app.tagline']);
  });

  it('opens and stays inside the path where the site is published', () => {
    const base = '/Projeto-Seminima/';
    expect(webManifest(base)).toMatchObject({ id: base, start_url: base, scope: base });
  });

  it('points to icons that exist, one of them safe to cut into other shapes', () => {
    const { icons } = webManifest('/');
    for (const { src, sizes } of icons) {
      expect(publicFiles).toContain(`../../public/${src}`);
      expect(src).toContain(sizes.split('x')[0]);
    }
    expect(icons.some((icon) => icon.purpose === 'maskable')).toBe(true);
  });
});
