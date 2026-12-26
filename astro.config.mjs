import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  // Placeholder production origin — replace with your live domain in v2
  site: 'https://meend.studio',
  output: 'static',
  integrations: [
    // Preact is registered strictly for the audio engine and interactive craft-proof islands.
    preact(),
    sitemap(),
  ],
});
