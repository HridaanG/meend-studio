import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';

export default defineConfig({
  output: 'static',
  integrations: [
    // Preact is registered strictly for the future interactive audio island.
    // All page structure and content remain zero-JS .astro components.
    preact(),
  ],
});
