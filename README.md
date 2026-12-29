# portfolio

[Dani Bauer’s portfolio](https://www.danizer.es/) in Next.js, React and TypeScript. Flip the ID, peel a sticker, brush snow off my bio and pull on the reading receipt. The skier is a button.

[![Snow landing on my bio, with the skier underneath](docs/snow.jpg)](https://www.danizer.es/#snow)

## Run it

Use Node.js 22.18+ on the 22 line, or Node.js 24 LTS, and npm. You can run the demo without an account or API keys.

```sh
git clone https://github.com/danielapassos/portfolio.git
cd portfolio
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). The demo uses a smiling computer for the portrait, short examples for the writing archive and a local contribution calendar. Sound starts after an interaction. The speaker button remembers your choice.

## Find an interaction

| Try it | Start here |
| --- | --- |
| [Brush off the snow](https://www.danizer.es/#snow) | [Measure the letters](src/components/passport/snowdrift.ts), [drop the powder](src/components/passport/snow-dump.ts), [replay each brush stroke](src/components/passport/powder.tsx) |
| Make the skier do a backflip | [Draw the arc](src/components/passport/skier.ts) and [move the keyboard-accessible button](src/components/passport/snowfall.tsx) |
| [Flip the ID](https://www.danizer.es/#visas) | [Pick a front before paint](src/components/passport/card-edition.ts), [rotate both sides](src/components/passport/passport.tsx), [make space around a stamp](src/components/passport/stamp-layout.ts) |
| [Peel a sticker](https://www.danizer.es/#stickers) | [Pointer and keyboard controls](src/components/passport/sticker-kit.tsx) and [saved positions](src/components/passport/sticker-layout.ts) |
| [Make a postcard](https://www.danizer.es/projects/postcard-studio) | [Cut stamps from sheets and export a PNG](src/components/postcards/artwork.ts) |
| [Find a release on the calendar](https://www.danizer.es/#building) | [Match a day to a receipt](src/components/building.tsx) and [parse public contribution totals](src/lib/parse-calendar.ts) |
| [Pull the reading receipt](https://www.danizer.es/#receipt) | [Print the ticket](src/components/receipt/print.ts), [bend the paper](src/components/receipt/ribbon.ts), [draw it in WebGL or Canvas 2D](src/components/receipt/renderer.ts) |
| Turn on sound | [Load, pan and fade the effects](src/lib/sounds.ts) |

The ID picks one of three fronts on each full page load. To see a specific one, open the console and run `document.documentElement.dataset.card = 'rg'`. Try `cin` and `ltu` too.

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
