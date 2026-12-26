# v2 Content Handoff Checklist

JSON files cannot hold comments, so all factual placeholders across `src/content/` and `src/data/site.ts` are tracked here for the founders to replace before public launch.

<!-- NEED: Replace placeholder city ("Mumbai"), legal name, email, Instagram handle, and WhatsApp number in src/data/site.ts -->

<!-- NEED: Founder 1 — Replace placeholder name, role, bio (<= 70 words), edgeTag, photo (/media/placeholders/founder-kabir.svg), and external streaming link in src/content/founders/kabir-sen.json -->

<!-- NEED: Founder 2 — Replace placeholder name, role, bio (<= 70 words), edgeTag, photo (/media/placeholders/founder-aarav.svg), and external link in src/content/founders/aarav-mehta.json -->

<!-- NEED: Real collaborator quote (or remove the blockquote in src/pages/index.astro Band 04 until a real joint session quote exists) -->

<!-- NEED: Replace seeded tracks in src/content/tracks/*.json with real titles, artists, years, BPM, key/mood, originTag (catalog | study | wip), liner notes (<= 2 sentences), roleCredits, externalUrl, and cover artwork in public/media/ -->

<!-- NEED: Replace test WAV audio fixtures in public/media/test-audio/ with real 15s studio reel, real Sketch/Final A/B pair, and 4 real synced stems, then run `npm run audio:peaks` to rebuild src/data/peaks/ -->

<!-- NEED: Review and update the 4 curated listening references in src/content/listening-notes/notes.json with real outbound URLs -->

<!-- NEED: Connect src/lib/inquiry.ts submitInquiryStub to a real Astro Server Action or SSR API route (e.g. Resend/Postmark) so /book inquiries send email -->
