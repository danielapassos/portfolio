# Working on this portfolio

This repository is a reusable Next.js portfolio. The sample runs locally without a login, API key or database. Work in the builder’s own copy and use their deployment target. The live portfolio linked in the README is a separate project.

## Start here

1. Read the request, `README.md`, `NOTICE.md` and the files for the interaction you are changing. Check `git status --short`. Preserve edits already in the checkout.
2. Use Node.js 24 LTS or Node.js 22.18+ on the 22 line. Use npm and the checked-in lockfile. Run `npm ci` on a fresh checkout, then `npm run dev`. Visit `http://localhost:3000`.
3. The App Router lives in `src/app`. Components use TypeScript, React and CSS modules. Reuse the site header, font declarations and CSS variables. Keep visible controls and their accessible names in sync.
4. Decide whether the request covers a local edit, a preview or a production release. Use the requested destination when the builder names one. A production push can trigger an existing host’s deployment.

## Personalize a fork

| Change | Files to start with |
| --- | --- |
| Name, bio, work and contact | `src/components/about.tsx`, `work.tsx`, `contact.tsx`, `wordmark.tsx`, `site-footer.tsx` and `src/lib/shortcuts.ts` |
| Card artwork, text and controls | `src/components/passport/id-front.tsx`, `portrait.tsx`, `card-edition.ts`, `card-options.tsx` and `passport.tsx` |
| Writing, feed and metadata | `src/content/writing.json`, `lead-devrel.json`, `src/lib/posts.ts`, `src/app/layout.tsx`, `src/app/feed.xml/route.ts` and `src/app/sitemap.ts` |
| Contributions and releases | `src/lib/github.ts`, `src/content/contributions.json` and `src/content/receipts.json` |
| Postcards and stamps | `src/content/countries.json`, `src/content/clubs.json`, `src/lib/stamp-collection.ts` and `src/components/postcards/` |
| Asset picker | `public/kit/`, `public/buttons/` and `public/stamps/` |
| Motion and sound | `src/components/effects/`, `src/components/passport/`, `src/components/receipt/`, `src/lib/sounds.ts` and `src/components/sound-toggle.tsx` |

- Search for the example name, domain, handle and social links across the app, accessible descriptions, images, receipt printing code, fallback snapshot and asset gallery. Replace them with the builder’s details. Keep author credits and license notices intact.
- Use a portrait or illustration cleared for public display. Keep document scans, document numbers, raw photo files, secrets, personal exports and unpublished drafts out of the project. Everything in `public/` and the static output can be downloaded by visitors. Review [reuse terms](NOTICE.md) before shipping.
- Use `.env.example` as a reference. For local overrides use an ignored environment file. Set `SITE_URL` to the final origin including `https://` for canonical links, sitemap and RSS. If you only learn the origin after creating the site, set it and rebuild. `PORTFOLIO_GITHUB_USER` is an optional public handle. Replace the local calendar and its fallback profile link even if you configure live data. A failed request falls back to that snapshot.
- Writing uses trusted local HTML. Review pasted markup, URLs and media first. Keep slugs unique, add meaningful alt text and confirm the three short receipt labels in `src/lib/posts.ts` still match the chosen articles. The sample excludes original films. Update chapter timings and captions when replacing video.
- Analytics are off by default and the demo requests no indexing. Update metadata, social previews, indexing and tracking for the intended audience. Use host access settings to restrict a private site.

## Edit the interactions

### ID and stamps

- Set `defaultCard` in `src/components/passport/card-edition.ts` to `'shuffle'`, `'ltu'`, `'rg'`, `'cin'` or `'classic'`. A visitor’s saved choice overrides that default. The script in the root layout selects a front before paint. Keep its validation consistent with `readPreference`. Shuffle uses one of each design per round and prevents consecutive repeats across rounds. Test a fresh profile, a pinned front, re-enabling shuffle and a returning visitor with storage blocked.
- Preserve the `#id`, `#visas` and `#stickers` targets, Escape behavior, focus order and touch gestures. The stickers open beside the flip control and surround the card. Check both touch targets and the stamp picker on the reverse at phone and desktop widths. The sticker positions are percentages. Changes to the ID aspect ratio also affect stamp placement.
- Travel reads the four shared AVIF sheets. Clubs, Vintage, Post, Labels, Retro and Coffee use four rows of six WebPs each. To add an album, include its name in `collections`, use a distinct name for each group in the catalog and extend the album tests. Keep IDs unique across collections. For artwork with its own die-cut edge, use the `cutout` shape. The `round` and `square` shapes add a paper backing. For a replacement, update the corresponding row in `src/content/clubs.json` and add a transparent 480 × 480 WebP in `public/stamps/`. Run `npm run render:catalog`. If changing the row size, update layout, keyboard navigation, tray pagination and tests together.
- The postcard editor preloads just the current collectible tray. Verify that a saved 1683 × 935 PNG includes stamps added from earlier trays. Check drag, resize, rotate, undo, redo and reset on a phone.

### 3D buttons

- Set `portfolioRepo` to change the fork link in the home header and footer. Edit `profiles` in `src/lib/shortcuts.ts` to update both the contact dock and the snowy bio. The draw in `pickSnowLinks` selects one to three distinct links on 25% of loads. For a local preview, temporarily change the probability to 1. Restore the intended probability before committing. Keep the draw stable across theme changes, clearing and replay.
- The landing spots in `src/components/about.module.css` avoid the bio, skier and clear control. Keep them clear when changing the typography. Motion shares the powder clock in `snow-dump.ts`. Test interruption, reduced motion and keyboard focus. Run `npm run test:e2e -- tests/shortcuts.spec.mjs`.
- `scripts/button-shapes.mjs` pairs each hue with SVG geometry in a 100 × 100 box. Use a unique lowercase key safe for a filename. Run `npm run render:buttons` to regenerate the transparent 384 × 384 WebPs and the catalog. The gallery also works offline, so keep its paths relative and avoid network dependencies.
- Use links for destinations and buttons for actions. Preserve keyboard focus, touch targets, hover and press feedback and the reduced-motion rules in `public/buttons/button.css`.

### Receipts and the local photo editor

- The three styles share the reading list. `src/components/receipt/designs.ts` defines paper dimensions and link positions. Keep `print.ts`, the list hit areas and the mesh in `ribbon.ts` aligned. Check all three prints and their saved PNGs, including Canvas 2D fallback.
- For a private preview, run `npm run dev` on localhost, choose **Portrait** and use **Add photo**. A local JPG, PNG or WebP up to 8 MB and 40 megapixels is cropped in memory. Replacing, removing or reloading discards the local preview. Keep the picker and file handlers gated to local development. Do not add an upload endpoint.
- If the builder wants the portrait to appear on their site, use **Save portrait layer**. Only place their approved transparent layer at `public/images/receipts/portrait.png` and set `portraitLayerSrc` in `designs.ts` to `'/images/receipts/portrait.png'`. That image is public and can still identify the subject. Leave the path unset to use the sample. Downloading a receipt saves the finished print, not a reusable layer.

### Snow and audio

- For an opening effect, set `PORTFOLIO_OPENING_EFFECT` in `.env.local` or the build environment. Keep selection on the server. The light tunnel runs from the initial HTML, so keep its function self-contained. Use `npm run render:tunnel` if you change the shading formula. Run `npm run test:e2e -- tests/effects.spec.mjs` with the same setting as the optimized build.
- `snowdrift.ts` measures text after wrapping. `snow-dump.ts` animates the drop. `powder.tsx` replays normalized strokes when `snow-worker.ts` finishes. Keep stroke boundaries, resize handling and the clear button intact. `npm run render:snow` regenerates texture assets only when they need to change.
- Test the jump with keyboard and pointer, brush before the worker finishes, and verify reduced motion. Sleep or stop animation work offscreen. The speaker lives in the home footer. Sound starts enabled by default and must respect saved mute, browser gesture requirements and hidden tabs. A browser emulator cannot establish physical iPhone Silent Mode behavior.

## Verify changes

Stop the dev server before producing another build in the same checkout. The two build modes share `.next/`.

```sh
npm run lint
npm run check
npm run build
npx playwright install chromium --only-shell
npm run test:e2e
```

Playwright starts the regular production build on port 3187. Run `npm run test:e2e -- tests/kit.spec.mjs` for card settings, the postcard, receipt exports and asset downloads. Snow tests use the sample bio and specific pointer coordinates. If the text or fonts change, remeasure the boundary and keep assertions on both sides of it.

Check a narrow phone and a desktop, both color schemes, keyboard navigation and reduced motion. Verify there are no failed requests or horizontal overflow. For a static host, also run `npm run build:site` and serve `out/` over HTTP. A local example is `python3 -m http.server 4173 --bind 127.0.0.1 --directory out`. Hard-reload a writing page, `/projects/postcard-studio/` and `/kit/index.html`. Check `/feed.xml` and `/sitemap.xml`. The static build uses directory routes and refreshes the calendar at build time. Configure host redirects for `/archive` and `/p/:slug` if those older URLs must resolve.

## Ship the site

When asked to publish without a named host, use Sites in Codex or ChatGPT. For other agents use Vercel for a full Next.js deployment or Cloudflare for a static site. Keep the builder’s existing project, domain and audience when updating it. Avoid creating duplicate sites.

### Codex or ChatGPT with Sites

1. Open the current Sites integration and follow its publishing instructions. For an existing Site, open its source checkout and preserve its project ID and audience. For a new Site, register it in the builder’s workspace. Use the owner-private audience by default unless the builder requested a different audience.
2. Work in the Site’s source directory. Bring in the reviewed application source, lockfile, configs, scripts and public assets. Keep the Site’s own hosting metadata. Exclude other checkouts, credentials, local environment files, caches, dependencies and earlier output. Never copy someone else’s project ID.
3. Configure a static Site with `static.directory` set to `out` in `.openai/hosting.json`. Use the Sites project-ID helper with the returned ID and `--static-directory out` if creating it. Keep this identity in the builder’s Site checkout.
4. In the Site workflow run `npm ci` and `npm run build:site` before packaging. Verify `out/index.html`, `out/_next/` and the nested routes. Use the integrated workflow to package, save and deploy the matching version. For a save-only request, stop after saving.
5. Follow any pending status to a terminal result. Return the Site URL and audience from the integration. A local development address is only a preview. If the Site integration is unavailable, retain the verified static build and explain which hosting access is missing.

### Vercel

Use the builder’s connected [Vercel Next.js project](https://vercel.com/docs/frameworks/full-stack/nextjs). Set the project root to this directory, the framework to Next.js and the build command to `npm run build`. Leave the framework output setting at its default. Configure build environment values for the correct preview or production scope. Preview with the integration or `vercel deploy` in the linked project. For an authorized production release, promote the tested deployment or use `vercel deploy --prod` with the intended production environment. Check the returned domain and build status.

### Cloudflare

For [Cloudflare Pages](https://developers.cloudflare.com/pages/framework-guides/nextjs/deploy-a-static-nextjs-site/), connect the builder’s repository, choose the intended branch, use Node.js 24, set the build command to `npm run build:site` and the output directory to `out`. For an existing [Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/) project, point the asset directory at `./out` and run the same build before deploying through the project’s established workflow. Keep real 404s for missing pages. Preview the output before switching a production domain.

Report the URL or artifact, the changes, tests performed, and any remaining limitations. Keep private photos, credentials and personal contact details out of the handoff.
