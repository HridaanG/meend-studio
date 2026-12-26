# v2 Content Handoff Checklist

JSON files cannot hold comments, so all factual placeholders across `src/content/` and `src/data/site.ts` are tracked here for replacement before public launch.

<!-- NEED: Replace placeholder city ("Mumbai"), email, Instagram handle, and WhatsApp number in src/data/site.ts -->

<!-- NEED: Founder 1 (Mrigank Singh) — Confirm final bio (<= 70 words), real portrait photo, and real streaming/profile URL in src/content/founders/mrigank-singh.json -->

<!-- NEED: Founder 2 (Darsh Obhan) — Confirm final bio (<= 70 words), real portrait photo, and real profile URL in src/content/founders/darsh-obhan.json -->

<!-- NEED: Replace seeded tracks in src/content/tracks/*.json with confirmed titles, artists, years, BPM, key/mood, originTag (catalog | study | wip), liner notes (<= 2 sentences), roleCredits, and externalUrl -->

<!-- NEED: Add dedicated Evangelion rescore audio cue & peak JSON for src/content/tracks/evangelion-rescore.json (currently points to test clip nadi-ke-us-paar.wav) -->

<!-- NEED: Replace test WAV audio fixtures in public/media/test-audio/ with real 15s studio reel, real Sketch/Final A/B pair, and 4 real synced stems, then run `npm run audio:peaks` to rebuild src/data/peaks/ -->

<!-- NEED: Add real studio photography (portraits, desk/room shots, release sleeves) when v2 visual assets arrive -->

<!-- NEED: Review and update the 4 curated listening references in src/content/listening-notes/notes.json with real outbound URLs -->

<!-- NEED: Connect src/lib/inquiry.ts submitInquiryStub to a real Astro Server Action or SSR API route (e.g. Resend/Postmark) so /book inquiries send email -->
