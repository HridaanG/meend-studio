import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';
import sitemap from '@astrojs/sitemap';

const site = process.env.SITE_URL || 'https://meend.studio';
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  site,
  base,
  output: 'static',
  integrations: [
    // Preact is registered strictly for the audio engine, 3D feather, and craft-proof islands.
    preact(),
    sitemap(),
  ],
});
