[Portfolio website](https://www.danizer.es/) built with Next.js, React and TypeScript.


[![Snow landing on my bio, with the skier underneath](docs/snow.jpg)](https://www.danizer.es/#snow)

⬇️ Navigate<br>
[Run locally](#run-it) &nbsp; [Components](#find-an-interaction) &nbsp; [Asset kit](public/kit/README.md)<br>
[References](docs/references.md) &nbsp; [Agent guide](AGENTS.md) &nbsp; [License](#license)

## Run it

Use Node.js 22.18+ on the 22 line, or Node.js 24 LTS, and npm. You can run the demo without an account or API keys.

```sh
git clone https://github.com/danielapassos/portfolio.git
cd portfolio
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). The demo uses a smiling computer for the portrait, short examples for the writing archive and a local contribution calendar. With autoplay allowed, you’ll hear the foil as the card appears. Other browsers wait for the first tap, click or keypress.

The [agent guide](AGENTS.md) covers customization, tests and publishing with Sites, Vercel or Cloudflare.

## Find an interaction

The GIFs show the components in motion. Select a preview to open the live example or the matching files. Run this repo locally for the full kit.

<samp>[ID cards](#id-cards)               [Postcard studio](#postcard-studio)  [Skier’s backflip](#skiers-backflip)       [Contact dock](#contact-dock)   <br>
[Passport stamps](#passport-stamps)        [3D buttons](#3d-buttons)       [Contribution calendar](#contribution-calendar)  [Reading receipt](#reading-receipt)<br>
[Collectible stamps](#collectible-stamps)     [Brushable snow](#brushable-snow)   [Developer funnel](#developer-funnel)       [Sound effects](#sound-effects)  <br>
[Peelable stickers](#peelable-stickers)</samp>

Source links credit direct influences, related designs and tools. The [reference notes](docs/references.md) explain what each example shows.

### ID cards

<a href="https://www.danizer.es/#id"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/components/id-cards.jpg"><img src="docs/components/id-cards.gif" width="100%" alt="Four ID designs flip to a page of stamps."></picture></a>

Open **Card settings** above the ID. Turn **Shuffle on refresh** off to keep the current design or choose a specific card. With shuffle on, each round shows all four designs once in random order. A new round starts with a different card from the one you just saw. The browser remembers your choice.

To change the default for new visitors, set `defaultCard` in [card-edition.ts](src/components/passport/card-edition.ts) to `shuffle`, `ltu`, `rg`, `cin` or `classic` (the engraved blue ID). The front is selected before paint. All four share the [flip animation](src/components/passport/passport.tsx).

Kai Nair’s portfolio inspired the flip from an ID to passport stamps.

Source: [Portfolio by Kai Nair](https://ikeacrisp.com/)

### Passport stamps

<a href="https://www.danizer.es/#visas"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/components/passport-stamps.jpg"><img src="docs/components/passport-stamps.gif" width="100%" alt="A travel stamp expands as its neighbors move aside."></picture></a>

Flip the ID and explore the 23 travel stamps with the [arrow keys or a pointer](src/components/passport/visa-page.tsx). The [layout algorithm](src/components/passport/stamp-layout.ts) makes space for the selected stamp without covering the others. In this repo you can switch between **Travel**, **Clubs** and **Vintage**.

The [Cosmos references](docs/references.md#stamps) show the printed caps and coasters behind the two new collections.

Source: [Digital Stamp Collection by Marijana Pavlinić](https://marijanapav.com/stamps), [Portfolio by Kai Nair](https://ikeacrisp.com/)

### Collectible stamps

<a href="public/stamps/"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/components/collectible-stamps.jpg"><img src="docs/components/collectible-stamps.gif" width="100%" alt="A Maine Coon, a merged pull request and vineyard stamps give way to vintage caps and coasters."></picture></a>

Pick from [48 transparent stamps](public/stamps/). The sets include 1T Token Club, Merged, Napa Valley, Ridge, Aum Cellar, Heintz Cellar, Cat Person and Dog Person. The cat is a Maine Coon.

The [album](src/lib/stamp-collection.ts) and [postcard editor](src/components/postcards/postcard-studio.tsx) share one [catalog](src/content/clubs.json). The three links below credit the people who shared the reference images on Cosmos.

Source: [Milk cap pin by Arthur Coppens](https://www.cosmos.so/e/2086976841), [Beer coaster upload by killiankor](https://www.cosmos.so/e/688985244), [Dairy cap pin by littlepocketlife](https://www.cosmos.so/e/1397716693)

### Peelable stickers

<a href="https://www.danizer.es/#stickers"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/components/peelable-stickers.jpg"><img src="docs/components/peelable-stickers.gif" width="100%" alt="A sticker peels away and lands on the ID."></picture></a>

Select **Stickers** next to the flip icon to spread the stickers around the ID. Tap one to place it, or [hold for 300 ms](src/components/passport/sticker-kit.tsx) to lift it and drag it into place. The [saved coordinates](src/components/passport/sticker-layout.ts) are percentages, so the stickers stay put when the card resizes.

Source: [Sticker Peel by React Bits](https://reactbits.dev/animations/sticker-peel)

### Postcard studio

<a href="https://www.danizer.es/projects/postcard-studio"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/components/postcard-studio.jpg"><img src="docs/components/postcard-studio.gif" width="100%" alt="A handwritten postcard takes shape as travel stamps land on the paper."></picture></a>

Mix stamps from all three collections on one postcard. The [editor](src/components/postcards/postcard-studio.tsx) and [PNG exporter](src/components/postcards/artwork.ts) share the same artwork and [coordinates](src/components/postcards/card.ts), so the 1683 × 935 download matches the preview.

Source: [Postcard Studio by Dani Bauer](https://www.danizer.es/projects/postcard-studio), [Canvas export guide by MDN contributors](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toBlob)

### 3D buttons

<a href="public/buttons/icons/"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/components/3d-buttons.jpg"><img src="docs/components/3d-buttons.gif" width="100%" alt="Colorful 3D icons lift, compress and spring back."></picture></a>

Browse [60 transparent 3D icons](public/buttons/icons/) in the [asset kit](public/kit/README.md). Each one works on its own. Add the [optional CSS](public/buttons/button.css) for hover, press and reduced motion.

To draw a new icon, add a shape and hue in [button-shapes.mjs](scripts/button-shapes.mjs) and run `npm run render:buttons`. The [renderer](scripts/render-buttons.mjs) bakes the highlights into a 384 × 384 WebP. See [more icon and button references](docs/references.md#3d-buttons).

<a href="https://www.danizer.es/#snow"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/components/falling-buttons.jpg"><img src="docs/components/falling-buttons.gif" width="100%" alt="Three 3D buttons fall with the snow, bounce once and settle around the bio."></picture></a>

On [the live site](https://www.danizer.es/#snow), each page load has a 25% chance of dropping one to three buttons with the snow. The other 75% get just the snow. [The draw](src/lib/shortcuts.ts) picks from About, Building, Writing, GitHub, X and LinkedIn. It also picks a different spot for each button. With reduced motion, the buttons appear in place.

Source: [Lavendar Glossy Glass Icons](https://dribbble.com/shots/27791026-Lavendar-Glossy-Glass-Icons), [Design assets: 3D Glossy Icons](https://dribbble.com/shots/25193595-Design-assets-3D-Glossy-Icons), [Glossy 3D icon set for Umia](https://dribbble.com/shots/27733695--Glossy-3d-icon-set-for-Umia),<br>
[Aqua by Apple](https://www.apple.com/newsroom/2000/01/05Apple-Unveils-Mac-OS-X/), [Jelly 3D Icons by April Zhu](https://april-zhu.com/jellyicons), [3dicons by Vijay Verma](https://3dicons.co/)

### Brushable snow

<a href="https://www.danizer.es/#snow"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/components/brushable-snow.jpg"><img src="docs/components/brushable-snow.gif" width="100%" alt="Snow lands on the bio and clears along the brush path."></picture></a>

A DOM `Range` [measures each letter](src/components/passport/snowdrift.ts) after the text wraps. Start brushing while [the snow falls](src/components/passport/snow-dump.ts) and the [brush replays your strokes](src/components/passport/powder.tsx) when the worker finishes the detailed texture.

[Run the snow tests](#reproduce-the-snow-tests) or [compare demos and source code](docs/references.md#snow). Google’s 2011 effect was seasonal. You can still [wipe the frost in this recreation](https://elgoog.im/let-it-snow/).

Source: **Brushing and wiping**<br>
[Winter by Fluri](https://fluri.xyz/winter/#playground), [Let It Snow by Google](https://www.google.com/search?q=let+it+snow), [Interactive Canvas Snowfall by Eduard Danilov](https://eduarddanilov.github.io/snowfall/index.html), [Window Frost by Mykyta Chernenky](https://mykytachernenky.github.io/window-frost/), [Wipe Falling Snow by so1gging](https://github.com/so1gging/wipe-falling-snow), [Wiping Snow by Sopiro](https://sopiro.github.io/wiping_snow_js/)

Source: **Falling and settling**<br>
[Xsnow by Rick Jansen](https://www.ratrabbit.nl/ratrabbit/xsnow/history/index.html), [SnowStorm by Scott Schiller](https://www.schillmania.com/projects/snowstorm/), [jQuery Snowfall by Jason Brown](https://somethinghitme.com/2011/10/05/jquery-snowfall-1-5-update-now-with-snow-buildup/), [JavaScript HTML5 Canvas Snow in 3D by Seb Lee-Delisle](https://seb.ly/2010/11/javascript-html5-canvas-snow-in-3d/), [Let It Snow by Pete R.](https://github.com/peachananr/let_it_snow)

### Skier’s backflip

<a href="https://www.danizer.es/#snow"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/components/skiers-backflip.jpg"><img src="docs/components/skiers-backflip.gif" width="100%" alt="The skier takes off, flips once and lands back on the snow."></picture></a>

Tab to the skier and press Space. A [button follows him across the canvas](src/components/passport/snowfall.tsx). His [710 ms flight](src/components/passport/skier.ts) follows the arc `4t(1 − t)` as `t` goes from 0 to 1.

Source: [Skier animation by Dani Bauer](src/components/passport/skier.ts)

### Contribution calendar

<a href="https://www.danizer.es/#building"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/components/contribution-calendar.jpg"><img src="docs/components/contribution-calendar.gif" width="100%" alt="A release day on the contribution calendar prints a small receipt."></picture></a>

Select a [release date](src/content/receipts.json) to print a [shipping receipt](src/components/receipt-printer.tsx). The [calendar](src/components/building.tsx) matches releases to [GitHub contributions](src/lib/parse-calendar.ts) by UTC day so the receipt stays with the right square as the weeks shift.

Source: [Contributions calendar by GitHub](https://docs.github.com/en/account-and-profile/concepts/contributions-on-your-profile)

### Developer funnel

<a href="https://www.danizer.es/writing/developer-funnels-in-developer-relations#funnel"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/components/developer-funnel.jpg"><img src="docs/components/developer-funnel.gif" width="100%" alt="The selected stage lifts out of the five-layer glass funnel."></picture></a>

Each [glass layer](src/components/writing/developer-funnel.tsx) is an SVG inside a radio button’s label. [CSS](src/components/writing/developer-funnel.module.css) lifts the glass and reveals the [example for that stage](src/content/funnel.json) while the tap target stays put.

Source: [Developer funnels in Developer Relations by Dani Bauer](https://www.danizer.es/writing/developer-funnels-in-developer-relations)

### Contact dock

<a href="https://www.danizer.es/#elsewhere"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/components/contact-dock.jpg"><img src="docs/components/contact-dock.gif" width="100%" alt="The contact dock responds to a hover and copies the handle."></picture></a>

When the browser blocks clipboard access, the [copy button](src/components/contact.tsx) turns into a text field with my handle already selected. The [display and keys](src/components/work.module.css) are CSS.

Source: [Departure Mono by Helena Zhang and Tobias Fried](https://departuremono.com/)

### Reading receipt

<a href="https://www.danizer.es/#receipt"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/components/reading-receipt.jpg"><img src="docs/components/reading-receipt.gif" width="100%" alt="Violet, Portrait and Pocket print side by side and curl as they feed."></picture></a>

Choose **Violet** for purple ink, **Portrait** for a halftone image or **Pocket** for a worn paper slip. All three link to the same articles and save as PNGs.

The [printer](src/components/receipt/print.ts) lays out the type and barcode. Drag the paper to bend a [32 × 112 grid](src/components/receipt/ribbon.ts). The [renderer](src/components/receipt/renderer.ts) draws it with WebGL or Canvas 2D. [See the wireframe](docs/components/receipt-mesh.jpg).

<details>
<summary>Add a photo privately while building</summary>

Run `npm run dev` on localhost, choose **Portrait** and select **Add photo**. Change or remove it as often as you like. The [editor](src/components/receipt/photo-editor.ts) processes it in browser memory and discards it on reload. The photo controls are absent from production builds.

To use the result on your site, choose **Save portrait layer**. Put that exported file in `public/images/receipts/portrait.png` and set `portraitLayerSrc` in [designs.ts](src/components/receipt/designs.ts) to `'/images/receipts/portrait.png'`. Anyone can download the published layer. Keep the original photo outside the project.

</details>

Source: [JsBarcode by Johan Lindell](https://github.com/lindell/JsBarcode), [Plex by IBM](https://github.com/IBM/plex), [Inconsolata by Raph Levien](https://github.com/googlefonts/Inconsolata)

### Sound effects

<a href="https://www.danizer.es/"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/components/sound-effects.jpg"><img src="docs/components/sound-effects.gif" width="100%" alt="Waveforms for the ID flip, sticker peel, snow and receipt printer."></picture></a>

The [speaker button](src/components/sound-toggle.tsx) remembers your preference. Waves mean audio is running. A plain speaker means the browser is waiting for a tap, click or keypress. Tap it once to start sound. An X means you muted the site and it skips audio downloads.

The [audio code](src/lib/sounds.ts) pans the skier’s glide as he crosses the screen. The waveforms above come from the [actual clips](public/sounds). The GIF is silent.

Source: [Sound interactions by Dani Bauer](src/lib/sounds.ts), [Web Audio guide by MDN contributors](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Using_Web_Audio_API)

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

To run just the snow tests, use `npm run test:e2e -- tests/snow.spec.mjs tests/shortcuts.spec.mjs`. The [button tests](tests/shortcuts.spec.mjs) cover both draws and reduced motion. If you edit the bio or font, remeasure the pointer path. To regenerate the snow textures, run `npm run render:snow`.

## Adapt the demo

- Start with the [bio](src/components/about.tsx), [card text](src/components/passport/id-front.tsx), [portrait](src/components/passport/portrait.tsx), [work history](src/components/work.tsx), [contact dock](src/components/contact.tsx) and [social links](src/lib/shortcuts.ts). Change the corresponding accessible labels too. Keep personal documents and document numbers out of your fork.
- [Writing](src/content/writing.json) and the [archive examples](src/content/lead-devrel.json) feed the homepage, RSS, sitemap and reading receipt. The renderer expects reviewed HTML from these local files. Never pass it untrusted input. The demo includes a [photo essay](src/components/writing/billboard-essay.tsx), a [funnel](src/components/writing/developer-funnel.tsx) and a [checklist](src/components/writing/checklist.tsx).
- The original films and portrait are omitted. If you add your own films, see [the player](src/components/writing/city-teasers.tsx) for chapter timing, credits and accessibility text. Update those alongside the media.
- See [.env.example](.env.example) for optional settings. Set `SITE_URL` for canonical links and RSS. Set `PORTFOLIO_GITHUB_USER` to load a public GitHub calendar. Replace the [fallback snapshot](src/content/contributions.json) and [release dates](src/content/receipts.json) together. The example dates refer to work on the live site.
- Analytics are off by default. The demo requests no indexing in [the root layout](src/app/layout.tsx). Review that setting, the metadata, social profiles, copy and artwork before publishing your own version.

## License

The original code, tests and build scripts use the [MIT License](LICENSE). You can reuse them in your own projects. Keep the copyright and license notice with the code.

You can reuse the [3D buttons and collectible stamps](public/kit/README.md#reuse) in your own sites and apps. The other artwork, writing, branding, sounds and fonts have [separate terms](NOTICE.md).
