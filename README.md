# portfolio

[Dani Bauer’s portfolio](https://www.danizer.es/) in Next.js, React and TypeScript. Flip the ID, peel a sticker, brush snow off my bio and pull on the reading receipt. The skier is a button.

[Run it](#run-it) · [Explore the components](#find-an-interaction) · [Snow tests](#reproduce-the-snow-tests) · [Adapt the demo](#adapt-the-demo) · [License](#license)

[![Snow landing on my bio, with the skier underneath](docs/snow.jpg)](https://www.danizer.es/#snow)

## Run it

Use Node.js 22.18+ on the 22 line, or Node.js 24 LTS, and npm. You can run the demo without an account or API keys.

```sh
git clone https://github.com/danielapassos/portfolio.git
cd portfolio
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). The demo uses a smiling computer for the portrait, short examples for the writing archive and a local contribution calendar. Sound starts after an interaction.

## Find an interaction

Select an image to try the demo on [danizer.es](https://www.danizer.es/). The links beneath it open the source.

[ID cards](#id-cards) · [Passport stamps](#passport-stamps) · [Stickers](#peelable-stickers) · [Postcard studio](#postcard-studio) · [Snow](#brushable-snow) · [Skier](#skiers-backflip)<br>[Calendar](#contribution-calendar) · [Developer funnel](#developer-funnel) · [Contact dock](#contact-dock) · [Reading receipt](#reading-receipt) · [Sound](#sound-effects)

### ID cards

[![Flip the ID. Three card fronts fan out behind the smiling computer portrait.](docs/components/id-cards.jpg)](https://www.danizer.es/#id)

On each page load, the ID [picks a random front](src/components/passport/card-edition.ts) before the browser paints it. All three designs share the same [flip animation](src/components/passport/passport.tsx).

<details>
<summary>Preview a specific card</summary>

Run this in your browser console. Use `rg` for the green card, `cin` for the blue one or `ltu` for the Lithuanian design.

```js
document.documentElement.dataset.card = 'rg'
```

</details>

### Passport stamps

[![Explore 23 passport stamps. An Italian scooter stamp expands as the others move aside.](docs/components/passport-stamps.jpg)](https://www.danizer.es/#visas)

Pick a stamp with the [arrow keys or a pointer](src/components/passport/visa-page.tsx). The [layout algorithm](src/components/passport/stamp-layout.ts) expands it toward the center of the card and nudges neighboring stamps aside.

### Peelable stickers

[![Open the sticker sheet. The corner of the Brasil sticker lifts beside a plane, a computer, tools and skis.](docs/components/peelable-stickers.jpg)](https://www.danizer.es/#stickers)

[Hold for 300 ms](src/components/passport/sticker-kit.tsx) to lift a sticker, then drag it onto the ID. The [saved coordinates](src/components/passport/sticker-layout.ts) are percentages, so the stickers stay put when the card resizes.

### Postcard studio

[![Make a postcard. A handwritten note reads “Wish you were here!” beside stamps from Italy, Brazil and the US.](docs/components/postcard-studio.jpg)](https://www.danizer.es/projects/postcard-studio)

The [editor](src/components/postcards/postcard-studio.tsx) and the [PNG exporter](src/components/postcards/artwork.ts) use the same stamp cutouts. [Rotation and placement](src/components/postcards/card.ts) use the postcard’s 1683 × 935 coordinate system.

### Brushable snow

[![Brush snow off my bio. Part of the last word is still buried in powder.](docs/components/brushable-snow.jpg)](https://www.danizer.es/#snow)

A DOM `Range` [measures each letter](src/components/passport/snowdrift.ts) after the text wraps. Start brushing while [the snow falls](src/components/passport/snow-dump.ts) and the [brush replays your strokes](src/components/passport/powder.tsx) when the worker finishes the detailed texture.

### Skier’s backflip

[![Trigger the skier’s backflip. Five frames trace the jump from takeoff to landing.](docs/components/skiers-backflip.jpg)](https://www.danizer.es/#snow)

Tab to the skier and press Space. A [button follows him across the canvas](src/components/passport/snowfall.tsx). His [710 ms flight](src/components/passport/skier.ts) follows the arc `4t(1 − t)` as `t` goes from 0 to 1.

### Contribution calendar

[![Explore the contribution calendar. Selecting a release day prints a small receipt for the snow feature.](docs/components/contribution-calendar.jpg)](https://www.danizer.es/#building)

Select a [release date](src/content/receipts.json) to print a [shipping receipt](src/components/receipt-printer.tsx). The [calendar](src/components/building.tsx) matches releases to [GitHub contributions](src/lib/parse-calendar.ts) by UTC day so the receipt stays with the right square as the weeks shift.

### Developer funnel

[![Choose a stage of the five-layer blue glass funnel. Onboarding is selected.](docs/components/developer-funnel.jpg)](https://www.danizer.es/writing/developer-funnels-in-developer-relations#funnel)

Each [glass layer](src/components/writing/developer-funnel.tsx) is an SVG inside a radio button’s label. [CSS](src/components/writing/developer-funnel.module.css) lifts the glass and reveals the [example for that stage](src/content/funnel.json) while the tap target stays put.

### Contact dock

[![Try the contact dock. A small silver panel shows my handle, a copy button and three social links.](docs/components/contact-dock.jpg)](https://www.danizer.es/#elsewhere)

When the browser blocks clipboard access, the [copy button](src/components/contact.tsx) turns into a text field with my handle already selected. The [display and keys](src/components/work.module.css) are CSS.

### Reading receipt

[![Pull the reading receipt. A wireframe and the printed slip show the same bend in the paper.](docs/components/reading-receipt.jpg)](https://www.danizer.es/#receipt)

The [printer](src/components/receipt/print.ts) lays out the articles and reading times on a canvas. Drag the paper to bend a [32 × 112 grid](src/components/receipt/ribbon.ts). The [renderer](src/components/receipt/renderer.ts) draws it with WebGL or Canvas 2D.

### Sound effects

[![Try the sound effects on the site. Four waveforms show the card flip, sticker peel, snowfall and receipt printer.](docs/components/sound-effects.jpg)](https://www.danizer.es/)

The [speaker button](src/components/sound-toggle.tsx) remembers your preference. The [audio code](src/lib/sounds.ts) pans the skier’s glide as he crosses the screen. The waveforms above come from the [actual clips](public/sounds).

## Reproduce the snow tests

The brush tracks two points per non-space character. When fewer than 8% remain, a gust clears the rest. At 720 × 900, my [Playwright test](tests/snow.spec.mjs) sweeps the first two lines and stops at x = 379 on the last one. Ten of 118 points remain. Moving one pixel to the right leaves nine.

The second test holds the web worker’s reply while you draw two strokes. Each point is stored as a fraction of the canvas dimensions, with `null` between strokes. The test samples three pixels before and after replay. Both holes must stay transparent, and the strip between them must stay covered.

Stop the dev server before building. The browser suite starts its own production server on port 3187.

```sh
npm run lint
npm run check
npm run build
npx playwright install chromium --only-shell
npm run test:e2e
```

To run just the snow tests, use `npm run test:e2e -- tests/snow.spec.mjs`. If you edit the bio or font, remeasure the pointer path. To regenerate the snow textures, run `npm run render:snow`.

## Adapt the demo

- Start with the [bio](src/components/about.tsx), [card text](src/components/passport/id-front.tsx), [portrait](src/components/passport/portrait.tsx), [work history](src/components/work.tsx) and [links](src/components/contact.tsx). Change the corresponding accessible labels too. Keep personal documents and document numbers out of your fork.
- [Writing](src/content/writing.json) and the [archive examples](src/content/lead-devrel.json) feed the homepage, RSS, sitemap and reading receipt. The renderer expects reviewed HTML from these local files. Never pass it untrusted input. The demo includes a [photo essay](src/components/writing/billboard-essay.tsx), a [funnel](src/components/writing/developer-funnel.tsx) and a [checklist](src/components/writing/checklist.tsx).
- The original films and portrait are omitted. If you add your own films, see [the player](src/components/writing/city-teasers.tsx) for chapter timing, credits and accessibility text. Update those alongside the media.
- See [.env.example](.env.example) for optional settings. Set `SITE_URL` for canonical links and RSS. Set `PORTFOLIO_GITHUB_USER` to load a public GitHub calendar. Replace the [fallback snapshot](src/content/contributions.json) and [release dates](src/content/receipts.json) together. The example dates refer to work on the live site.
- Analytics are off by default. The demo requests no indexing in [the root layout](src/app/layout.tsx). Review that setting, the metadata, social profiles, copy and artwork before publishing your own version.

## License

The original code, tests and build scripts use the [MIT License](LICENSE). You can reuse them in your own projects. Keep the copyright and license notice with the code.

The sample writing, branding, artwork and sounds have [separate terms](NOTICE.md). The bundled fonts keep their own licenses.

## Credits

[Kai Nair’s portfolio](https://ikeacrisp.com/) inspired the flip from an ID to passport stamps. [Scott Schiller’s SnowStorm](https://github.com/scottschiller/Snowstorm) is a fun way to study wind and pointer input.
