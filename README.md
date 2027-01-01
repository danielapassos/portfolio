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

Select a GIF to open the live example or the matching files. Run this repo locally for the full kit.

[Preview the 96 new stamps and 60 new 3D icons](docs/collection.pdf). Each design in the PDF links to its WebP on GitHub.

<samp>[ID cards](#id-cards)               [Postcard studio](#postcard-studio)  [Skier’s backflip](#skiers-backflip)       [Contact dock](#contact-dock)   <br>
[Passport stamps](#passport-stamps)        [3D buttons](#3d-buttons)       [Contribution calendar](#contribution-calendar)  [Reading receipt](#reading-receipt)<br>
[Collectible stamps](#collectible-stamps)     [Brushable snow](#brushable-snow)   [Developer funnel](#developer-funnel)       [Sound effects](#sound-effects)  <br>
[Peelable stickers](#peelable-stickers)       [Opening effects](#opening-effects)</samp>

The [reference notes](docs/references.md) explain what inspired the site and what I discovered later. Open **Credits** under each component for examples and code.

### ID cards

<a href="https://www.danizer.es/#id"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/components/id-cards.jpg"><img src="docs/components/id-cards.gif" width="100%" alt="Four ID designs flip to a page of stamps."></picture></a>

Open **Card settings** above the ID. Turn **Shuffle on refresh** off to keep the current design or choose a specific card. With shuffle on, each round shows all four designs once in random order. A new round starts with a different card from the one you just saw. The browser remembers your choice.

To change the default for new visitors, set `defaultCard` in [card-edition.ts](src/components/passport/card-edition.ts) to `shuffle`, `ltu`, `rg`, `cin` or `classic` (the engraved blue ID). The front is selected before paint. All four share the [flip animation](src/components/passport/passport.tsx).

Kai Nair’s portfolio inspired the flip from an ID to passport stamps. I later found a [North Pole ID](docs/references.md#id-cards) that uses the back for stamps from past events.

<details>
<summary>Credits</summary>

[Portfolio by Kai Nair](https://ikeacrisp.com/)\
[North Pole ID by troolee](https://github.com/uglyunicorn-eh/santa-barbara/pull/240)\
[Tankerooski ID by rwuebker](https://github.com/BoldKoala/Tankerooski/commit/18791ef85f4e9d29168750d63032c1c0ce613eb6)\
[Holographic conference ID by Sage-senpai](https://github.com/Sage-senpai/My-Portfolio/commit/5484a961fdcc350b04f58e8dd7f6f537aeb1ac06)\
[Desk portfolio by JavierHernandezVantuyl](https://github.com/JavierHernandezVantuyl/portfolio/commit/8d4c855f58f1698aeedfb8d3f97fc7cb2ca4baa8)\
[Card Flip by David DeSandro](https://3dtransforms.desandro.com/card-flip)\
[CSS Flip Animation by David Walsh](https://davidwalsh.name/css-flip)\
[CSS card effects by Simon Goellner](https://github.com/simeydotme/pokemon-cards-css)

</details>

### Homepage skins

The first visit picks the ID or the [1984 computer](src/components/editions/terminal.tsx) at random. Refreshing draws the other one. Following a direct link such as `/#visas` always opens the matching section of the ID. To pin the homepage, set `PORTFOLIO_EDITION=original` or `PORTFOLIO_EDITION=terminal` in `.env.local` and restart the dev server. The default is `rotate`.

On the computer, press 1–4 to open work history, the contribution calendar, recent writing or contact. Press the same key again or Escape to close a section. The calendar shares the ID’s data. Use the arrow keys to inspect a square. On a narrow screen, turning the phone sideways puts the menu to the left of the text.

### Opening effects

<a href="src/components/effects/"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/components/opening-effects.jpg"><img src="docs/components/opening-effects.webp" width="100%" alt="Six homepage openings show fireworks behind the card, lightning, rain and emoji in front, a tunnel opening onto the ID and six postmarks."></picture></a>

To open your homepage through the tunnel, add this line to `.env.local` and restart the dev server.

```dotenv
PORTFOLIO_OPENING_EFFECT=tunnel
```

Choose one effect per build by setting the same variable on your host. An opening effect pins the ID for that build. Leave it unset or choose `none` to use the homepage setting above. Visitors who prefer reduced motion or follow a link to a specific section skip the opening.

| Setting | What happens | Duration |
| --- | --- | --- |
| [`fireworks`](src/components/effects/fireworks.ts) | 29 bursts, including a double heart and a shower of gold | 2.5 s |
| [`lightning`](src/components/effects/lightning.ts) | Two forks light up the clouds and cut across the ID as the thunder rolls in | 1.8 s |
| [`rain`](src/components/effects/rain.ts) | Rain splashes off the card as drops collect on the glass and run down the screen | 2.8 s |
| [`emoji`](src/components/effects/emoji.ts) | 1,152 emoji tumble toward you in 18 bursts with a fresh mix on each visit | 2.5 s |
| [`tunnel`](src/components/effects/tunnel.ts) | After 200 ms of black or white, you fly through 16 twisting waves that open onto the ID | 3.4 s |
| [`postmarks`](src/components/effects/postmarks.ts) | Six city stamps land with a thump of the stamp pad | 2.2 s |

The [tunnel](src/components/effects/arrival.tsx) starts as soon as the browser receives the ID in the HTML. Each wave varies from 93% to 100% opacity as the camera accelerates. The tunnel follows the visitor’s saved theme or their system setting on a first visit. Tap, scroll or press Tab or Escape to skip straight to the page.

To change the lighting, edit the [tunnel shading](scripts/render-tunnel.mjs) or the [clouds and water drops](scripts/render-weather.mjs), then run `npm run render:tunnel` or `npm run render:weather` to rebuild the textures.

Fireworks are available year-round in this repo. Each scene respects the [speaker in the footer](#sound-effects). If the browser needs a gesture before it can play audio, the sound joins the animation at the current frame and stays silent once the scene ends.

<details>
<summary>Use an effect on another page</summary>

To make rain splash off a card, give the stage `position: relative` and `isolation: isolate`, then call [play](src/components/effects/play.ts) from a client component once the stage and its positioned child are mounted.

```ts
import { play } from '@/components/effects/play'
import { playOpening } from '@/lib/sounds'

const stop = play('rain', stage, card, playOpening)
```

You can omit the fourth argument for a silent scene. Call `stop?.()` before replacing a scene or unmounting the stage. The [browser tests](tests/effects.spec.mjs) show how to check timing and reduced motion.

</details>

<details>
<summary>Credits</summary>

[Opening effects by Dani Bauer](src/components/effects/) with [Sound](public/sounds/) in Codex. Postmarks uses the [Cities illustrations](public/stamps/) and the stamp sound from the passport. [Media terms](NOTICE.md) apply to the sound files.

</details>

### Passport stamps

<a href="https://www.danizer.es/#visas"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/components/passport-stamps.jpg"><img src="docs/components/passport-stamps.gif" width="100%" alt="A travel stamp expands as its neighbors move aside."></picture></a>

Flip the ID and explore the 23 travel stamps with the [arrow keys or a pointer](src/components/passport/visa-page.tsx). The [layout algorithm](src/components/passport/stamp-layout.ts) makes space for the selected stamp without covering the others. In this repo you can switch between **Travel**, **Clubs**, **Vintage**, **Post**, **Labels**, **Retro** and **Coffee**.

The [Cosmos references](docs/references.md#stamps) include milk caps, coasters, railway prints, fruit stickers and price tags.

<details>
<summary>Credits</summary>

[Digital Stamp Collection by Marijana Pavlinić](https://marijanapav.com/stamps)\
[Portfolio by Kai Nair](https://ikeacrisp.com/)\
[North Pole ID by troolee](https://github.com/uglyunicorn-eh/santa-barbara/pull/240)

</details>

### Collectible stamps

<a href="public/stamps/"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/components/collectible-stamps.jpg"><img src="docs/components/collectible-stamps.gif" width="100%" alt="Coffee, travel and technology stamps turn over to reveal club badges and vintage labels."></picture></a>

Pick from [144 transparent stamps](public/stamps/). Try [Dani’s Espresso](public/stamps/danis-espresso.webp), a [404 price tag](public/stamps/not-found.webp), an [Ipanema postcard](public/stamps/ipanema.webp) or the [Maine Coon](public/stamps/cat-person.webp). Search by city, name or set in the [offline gallery](public/kit/README.md#stamps).

The [album](src/lib/stamp-collection.ts) and [postcard editor](src/components/postcards/postcard-studio.tsx) share one [catalog](src/content/clubs.json). The [reference notes](docs/references.md#stamps) cover the print styles and café guides.

<details>
<summary>Credits</summary>

[Milk cap pin by Arthur Coppens](https://www.cosmos.so/e/2086976841)\
[Beer coaster upload by killiankor](https://www.cosmos.so/e/688985244)\
[Dairy cap pin by littlepocketlife](https://www.cosmos.so/e/1397716693)\
[Stamps by Chanya (@scamlikely)](https://www.cosmos.so/scamlikely/stamps)\
[Price tags saved by neutralservice](https://www.cosmos.so/e/587466844)\
[Store Price Stickers by Rhiannon Young](https://www.cosmos.so/e/877551189)\
[Fruit stickers saved by masterpopular](https://www.cosmos.so/e/173863318)\
[New York coffee shops by Melissa McCart](https://ny.eater.com/maps/best-cafe-coffee-shop-new-york-city-brooklyn-queens)\
[San Francisco coffee shops by Paolo Bicchieri](https://sf.eater.com/maps/best-coffee-shops-san-francisco)\
[San Francisco coffee shops by The Infatuation](https://www.theinfatuation.com/san-francisco/guides/best-coffee-shops-san-francisco)\
[Los Angeles coffee shops by Sylvio Martins and Garrett Snyder](https://www.theinfatuation.com/los-angeles/guides/best-coffee-in-la)\
[Seattle coffee shops by Mark DeJoy](https://seattle.eater.com/maps/seattles-best-coffee-shops)

</details>

### Peelable stickers

<a href="https://www.danizer.es/#stickers"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/components/peelable-stickers.jpg"><img src="docs/components/peelable-stickers.gif" width="100%" alt="A sticker peels away and lands on the ID."></picture></a>

Select **Stickers** next to the flip icon to spread the stickers around the ID. Tap one to place it, or [hold for 300 ms](src/components/passport/sticker-kit.tsx) to lift it and drag it into place. The [saved coordinates](src/components/passport/sticker-layout.ts) are percentages, so the stickers stay put when the card resizes.

<details>
<summary>Credits</summary>

[Sticker Peel by React Bits](https://reactbits.dev/animations/sticker-peel)\
[Sticker.js by Jongmin Kim](https://github.com/cmiscm/stickerjs)

</details>

### Postcard studio

<a href="https://www.danizer.es/projects/postcard-studio"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/components/postcard-studio.jpg"><img src="docs/components/postcard-studio.gif" width="100%" alt="A handwritten postcard takes shape as travel stamps land on the paper."></picture></a>

Mix stamps from all seven collections on one postcard. The [editor](src/components/postcards/postcard-studio.tsx) and [PNG exporter](src/components/postcards/artwork.ts) share the same artwork and [coordinates](src/components/postcards/card.ts), so the 1683 × 935 download matches the preview.

<details>
<summary>Credits</summary>

[Postcard Studio by Dani Bauer](https://www.danizer.es/projects/postcard-studio)\
[Canvas export guide by MDN contributors](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toBlob)

</details>

### 3D buttons

<a href="public/buttons/icons/"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/components/3d-buttons.jpg"><img src="docs/components/3d-buttons.gif" width="100%" alt="A blue espresso cup, a rocket and other 3D icons turn to reveal more shapes."></picture></a>

Browse [120 transparent 3D icons](public/buttons/icons/) in the [asset kit](public/kit/README.md). Each one works on its own, from a [rocket](public/buttons/icons/rocket.webp) to a [little espresso cup](public/buttons/icons/espresso.webp). Add the [optional CSS](public/buttons/button.css) for hover, press and reduced motion.

To draw a new icon, add a shape and hue in [button-shapes.mjs](scripts/button-shapes.mjs) and run `npm run render:buttons`. The [renderer](scripts/render-buttons.mjs) bakes the highlights into a 384 × 384 WebP. See [more icon and button references](docs/references.md#3d-buttons).

<a href="https://www.danizer.es/#snow"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/components/falling-buttons.jpg"><img src="docs/components/falling-buttons.gif" width="100%" alt="Three 3D buttons fall with the snow, bounce once and settle around the bio."></picture></a>

On [the live site](https://www.danizer.es/#snow), each page load has a 25% chance of dropping one to three buttons with the snow. Most visits get just the snow. [The draw](src/lib/shortcuts.ts) picks from About, Building, Writing, GitHub, X and LinkedIn. It also picks a different spot for each button. With reduced motion, the buttons appear in place.

<details>
<summary>Credits</summary>

[Lavendar Glossy Glass Icons](https://dribbble.com/shots/27791026-Lavendar-Glossy-Glass-Icons)\
[Design assets: 3D Glossy Icons](https://dribbble.com/shots/25193595-Design-assets-3D-Glossy-Icons)\
[Glossy 3D icon set for Umia](https://dribbble.com/shots/27733695--Glossy-3d-icon-set-for-Umia)\
[Aqua by Apple](https://www.apple.com/newsroom/2000/01/05Apple-Unveils-Mac-OS-X/)\
[Jelly 3D Icons by April Zhu](https://april-zhu.com/jellyicons)\
[3dicons by Vijay Verma](https://3dicons.co/)\
[Ceramiconjelly by iyeonjae](https://github.com/iyeonjae/ceramiconjelly/commit/a7161c346e572a00e2c1e1948b559d8bf17e2d82)\
[Maxapp by princecharming001](https://github.com/princecharming001/maxapp/commit/7e68201f5669c026e5235415cca3356c091532e2)\
[TradsFin by chenn19I](https://github.com/chenn19I/TradsFin/tree/3979828b76adedd15454937f675fd6b7a6cadc27/public/icons/3d/)\
[3D icon prompt by 歸藏](https://m.okjike.com/originalPosts/688c99644e91550d16ef71e0)\
[3D icon walkthrough by hiyongliz](https://github.com/hiyongliz/nuxt-blog/blob/d4ac097fd5f46290506b6c8dcdb8556867089902/content/blog/3D-jerry-icon.md)\
[Maxapp icon files by princecharming001](https://github.com/princecharming001/maxapp/tree/7e68201f5669c026e5235415cca3356c091532e2/mobile/assets/courseIcons)\
[3dicons project files by Vijay Verma](https://github.com/realvjy/3dicons)\
[Aqua screenshot by GUIdebook](https://guidebookgallery.org/pics/gui/startupshutdown/logout/macosxdp3.png)\
[Mac OS X DP3 review by John Siracusa](https://arstechnica.com/gadgets/2000/02/mac-os-x-dp3/)\
[Crystal Clear by Everaldo Coelho and YellowIcon](https://commons.wikimedia.org/wiki/File:Crystal_Clear_action_apply.png)\
[Nuvola by David Vignoni](https://commons.wikimedia.org/wiki/File:Nuvola_apps_help_index.png)\
[Liquid Glass by Apple](https://www.apple.com/newsroom/2025/06/apple-introduces-a-delightful-and-elegant-new-software-design/)\
[Fluent Emoji by Microsoft](https://github.com/microsoft/fluentui-emoji)\
[Bubbles by Microsoft](https://github.com/microsoft/fluentui-emoji/blob/main/assets/Bubbles/3D/bubbles_3d.png)\
[Blue Heart by Microsoft](https://github.com/microsoft/fluentui-emoji/blob/main/assets/Blue%20heart/3D/blue_heart_3d.png)\
[Simple Icons by the Simple Icons contributors](https://simpleicons.org/)\
[React Icons by the React Icons contributors](https://github.com/react-icons/react-icons)\
[Red Heart by Bluso 3D](https://iconscout.com/3d-icon/red-heart-3d-icon_11074164)\
[Glossy Heart Balloon by Miber Duwur](https://iconscout.com/3d-icon/glossy-heart-balloon-3d-icon_15505724)\
[Blue glass flower by Flowicon](https://iconscout.com/3d-icon/blue-glass-glossy-flower-petal-radial-abstract-shape-3d-icon_14469610)\
[Green Clover by Natty Blissful](https://iconscout.com/3d-icon/green-clover-3d-icon_8444061)\
[Clover by Gav](https://iconscout.com/3d-icon/clover-3d-icon_6085078)\
[Puffy Star by Pixel Craft](https://iconscout.com/3d-icon/puffy-star-3d-icon_16003000)\
[Moon by Zermus Lab](https://iconscout.com/3d-icon/moon-3d-icon_8470148)\
[Blue glass diamond by Miber Duwur](https://iconscout.com/3d-icon/glossy-blue-glassmorphism-diamond-shape-3d-icon_15455028)\
[Flame by Haca Studio](https://iconscout.com/3d-icon/flame-3d-icon_15310807)\
[Email by IconCraft](https://iconscout.com/3d-icon/email-3d-icon_15808112)\
[Chat Bubble by IconCraft](https://iconscout.com/3d-icon/chat-bubble-3d-icon_15808173)\
[Music by Fernando Mejia](https://iconscout.com/3d-icon/music-3d-icon_11305231)\
[Cursor by Khushal Kalsariya](https://iconscout.com/3d-icon/cursor-3d-icon_12657247)\
[sugar, sugar by Bart Bonte](https://www.bontegames.com/2011/02/new-bonte-game-sugar-sugar.html)\
[BeanBag by the Android Open Source Project](https://android.googlesource.com/platform/frameworks/base/+/android-4.1.1_r1/packages/SystemUI/src/com/android/systemui/BeanBag.java)

</details>

### Brushable snow

<a href="https://www.danizer.es/#snow"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/components/brushable-snow.jpg"><img src="docs/components/brushable-snow.gif" width="100%" alt="Snow lands on the bio and clears along the brush path."></picture></a>

A DOM `Range` [measures each letter](src/components/passport/snowdrift.ts) after the text wraps. If you brush while [the snow falls](src/components/passport/snow-dump.ts), the [brush replays your strokes](src/components/passport/powder.tsx) when the worker finishes the detailed texture. That keeps the cleared patches open.

[Run the snow tests](#reproduce-the-snow-tests) or [compare demos and source code](docs/references.md#snow). Google’s 2011 effect was seasonal. You can still [wipe the frost in this recreation](https://elgoog.im/let-it-snow/).

<details>
<summary>Credits</summary>

[Winter by Fluri](https://fluri.xyz/winter/#playground)\
[Let It Snow by Google](https://www.google.com/search?q=let+it+snow)\
[Interactive Canvas Snowfall by Eduard Danilov](https://eduarddanilov.github.io/snowfall/index.html)\
[Window Frost by Mykyta Chernenky](https://mykytachernenky.github.io/window-frost/)\
[Wipe Falling Snow by so1gging](https://github.com/so1gging/wipe-falling-snow)\
[Wiping Snow by Sopiro](https://sopiro.github.io/wiping_snow_js/)\
[PixelMagic by Tamerefe](https://github.com/Tamerefe/PixelMagic/commit/5556bfe08968735420e141ea57d77d994ba936ea)\
[Storm Theme by shepherdjerred](https://github.com/shepherdjerred/monorepo/commit/f05e9b15138638846a479ce8608429f669f949b4)\
[Pac Ai by pacmanv](https://github.com/pacmanv/pac-ai/commit/b196ac358b5d03de58d0ca962d2244ad1f2c8e98)\
[Xsnow by Rick Jansen](https://www.ratrabbit.nl/ratrabbit/xsnow/history/index.html)\
[SnowStorm by Scott Schiller](https://www.schillmania.com/projects/snowstorm/)\
[jQuery Snowfall by Jason Brown](https://somethinghitme.com/2011/10/05/jquery-snowfall-1-5-update-now-with-snow-buildup/)\
[JavaScript HTML5 Canvas Snow in 3D by Seb Lee-Delisle](https://seb.ly/2010/11/javascript-html5-canvas-snow-in-3d/)\
[Let It Snow by Pete R.](https://github.com/peachananr/let_it_snow)\
[Falling snow by falcum-source](https://github.com/falcum-source/voice-app-source/commit/41c7ea6958b0e55acd35e13fba95ef7524f43971)\
[Wipe the Snow by JiaLee0707](https://github.com/JiaLee0707/wipe-the-snow/blob/614cff43e9624a6acbde599500d8ce6a1868170d/src/components/Snow.jsx)\
[Clean Snow by mmeat512](https://github.com/mmeat512/clean-snow)\
[wScratchPad by Websanova](https://github.com/websanova/wScratchPad)\
[Frosted window by Kari6688](https://github.com/Kari6688/portfolio/pull/280)\
[New Year postcard by smart-developer1791](https://react-webgl-frosted-window.netlify.app/)\
[Frosted Window by yinxinghuan](https://github.com/yinxinghuan/frosted-window)\
[Frost Reveal by kaminidoramawo](https://github.com/kaminidoramawo/oss-frost-reveal)\
[jSnow4U by towa48](https://github.com/towa48/jSnow4U)\
[Let It Snow by drawain](https://github.com/drawain/let-it-snow)\
[Snowfall by ZwaarContrast](https://github.com/ZwaarContrast/snowfall)\
[Snow by rocketage](https://github.com/rocketage/snow)\
[React Snowfall by Cahil Foley](https://github.com/cahilfoley/react-snowfall)\
[SnowStorm 1.2 by Scott Schiller](https://www.schillmania.com/content/projects/snowstorm/)\
[2011 coverage by Rick Burgess](https://www.techspot.com/news/46725-let-it-snow-becomes-latest-google-easter-egg.html)\
[Let It Snow recreation by elgooG](https://elgoog.im/let-it-snow/)

</details>

### Skier’s backflip

<a href="https://www.danizer.es/#snow"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/components/skiers-backflip.jpg"><img src="docs/components/skiers-backflip.gif" width="100%" alt="The skier takes off, flips once and lands back on the snow."></picture></a>

Tab to the skier and press Space. A [button follows him across the canvas](src/components/passport/snowfall.tsx). His [710 ms flight](src/components/passport/skier.ts) follows the arc `4t(1 − t)` as `t` goes from 0 to 1.

<details>
<summary>Credits</summary>

[Skier animation by Dani Bauer](src/components/passport/skier.ts)

</details>

### Contribution calendar

<a href="https://www.danizer.es/#building"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/components/contribution-calendar.jpg"><img src="docs/components/contribution-calendar.gif" width="100%" alt="A release day on the contribution calendar prints a small receipt."></picture></a>

Juliette’s Building component inspired this [calendar](src/components/building.tsx). I added a [receipt printer](src/components/receipt-printer.tsx). Select a [release date](src/content/receipts.json) to see what shipped that day. Matching releases to [GitHub contributions](src/lib/parse-calendar.ts) by UTC date keeps each receipt on the right square as the weeks shift.

<details>
<summary>Credits</summary>

[Building by Juliette (@shedsgns)](https://shedsgns.me/#Building-title)\
[Contributions calendar by GitHub](https://docs.github.com/en/account-and-profile/concepts/contributions-on-your-profile)

</details>

### Developer funnel

<a href="https://www.danizer.es/writing/developer-funnels-in-developer-relations#funnel"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/components/developer-funnel.jpg"><img src="docs/components/developer-funnel.gif" width="100%" alt="The selected stage lifts out of the five-layer glass funnel."></picture></a>

Each [glass layer](src/components/writing/developer-funnel.tsx) is an SVG inside a radio button’s label. [CSS](src/components/writing/developer-funnel.module.css) lifts the glass and reveals the [example for that stage](src/content/funnel.json) while the tap target stays put.

<details>
<summary>Credits</summary>

[Developer funnels in Developer Relations by Dani Bauer](https://www.danizer.es/writing/developer-funnels-in-developer-relations)

</details>

### Contact dock

<a href="https://www.danizer.es/#elsewhere"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/components/contact-dock.jpg"><img src="docs/components/contact-dock.gif" width="100%" alt="The contact dock responds to a hover and copies the handle."></picture></a>

When the browser blocks clipboard access, the [copy button](src/components/contact.tsx) turns into a text field with my handle already selected. The [display and keys](src/components/work.module.css) are CSS.

<details>
<summary>Credits</summary>

[Departure Mono by Helena Zhang and Tobias Fried](https://departuremono.com/)

</details>

### Reading receipt

<a href="https://www.danizer.es/#receipt"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/components/reading-receipt.jpg"><img src="docs/components/reading-receipt.gif" width="100%" alt="Violet, Portrait and Pocket print side by side and curl as they feed."></picture></a>

Choose **Violet** for purple ink, **Portrait** for a halftone image or **Pocket** for a worn paper slip. All three link to the same articles and save as PNGs.

The [printer](src/components/receipt/print.ts) lays out the type and barcode. Drag the paper to bend a [32 × 112 grid](src/components/receipt/ribbon.ts). The [renderer](src/components/receipt/renderer.ts) draws it with WebGL or Canvas 2D. [See the wireframe](docs/components/receipt-mesh.jpg).

<details>
<summary>Add a photo privately while building</summary>

Run `npm run dev` on localhost, choose **Portrait** and select **Add photo**. Change or remove it as often as you like. The [editor](src/components/receipt/photo-editor.ts) processes it in browser memory and discards it on reload. The photo controls are absent from production builds.

To use the result on your site, choose **Save portrait layer**. Put that exported file in `public/images/receipts/portrait.png` and set `portraitLayerSrc` in [designs.ts](src/components/receipt/designs.ts) to `'/images/receipts/portrait.png'`. Anyone can download the published layer. Keep the original photo outside the project.

</details>

<details>
<summary>Credits</summary>

[JsBarcode by Johan Lindell](https://github.com/lindell/JsBarcode)\
[Plex by IBM](https://github.com/IBM/plex)\
[Inconsolata by Raph Levien](https://github.com/googlefonts/Inconsolata)

</details>

### Sound effects

<a href="https://www.danizer.es/"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/components/sound-effects.jpg"><img src="docs/components/sound-effects.gif" width="100%" alt="Waveforms for the ID flip, sticker peel, snow and receipt printer."></picture></a>

Sound is on by default. The [speaker in the footer](src/components/sound-toggle.tsx) remembers your preference. Waves mean audio is running. A plain speaker means the browser is waiting for a tap, click or keypress. Tap it once to start sound. An X means you muted the site and it skips audio downloads.

The [audio code](src/lib/sounds.ts) pans the skier’s glide as he crosses the screen. The waveforms above come from the [actual clips](public/sounds). The GIF is silent.

<details>
<summary>Credits</summary>

[Sound interactions by Dani Bauer](src/lib/sounds.ts)\
[Web Audio guide by MDN contributors](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Using_Web_Audio_API)

</details>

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

- Start with the [bio](src/components/about.tsx), [card text](src/components/passport/id-front.tsx), [portrait](src/components/passport/portrait.tsx), [work history](src/components/work.tsx), [contact dock](src/components/contact.tsx) and [social links and repository URL](src/lib/shortcuts.ts). Change the corresponding accessible labels too. Keep personal documents and document numbers out of your fork.
- [Writing](src/content/writing.json) and the [archive examples](src/content/lead-devrel.json) feed the homepage, RSS, sitemap and reading receipt. The renderer expects reviewed HTML from these local files. Never pass it untrusted input. The demo includes a [photo essay](src/components/writing/billboard-essay.tsx), a [funnel](src/components/writing/developer-funnel.tsx) and a [checklist](src/components/writing/checklist.tsx).
- The original films and portrait are omitted. If you add your own films, see [the player](src/components/writing/city-teasers.tsx) for chapter timing, credits and accessibility text. Update those alongside the media.
- See [.env.example](.env.example) for optional settings. Set `SITE_URL` for canonical links and RSS. Set `PORTFOLIO_GITHUB_USER` to load a public GitHub calendar. Replace the [fallback snapshot](src/content/contributions.json) and [release dates](src/content/receipts.json) together. The example dates refer to work on the live site.
- Analytics are off by default. The demo requests no indexing in [the root layout](src/app/layout.tsx). Review that setting, the metadata, social profiles, copy and artwork before publishing your own version.

## License

The original code, tests and build scripts use the [MIT License](LICENSE). You can reuse them in your own projects. Keep the copyright and license notice with the code.

You can reuse the [3D buttons and collectible stamps](public/kit/README.md#reuse) in your own sites and apps. The other artwork, writing, branding, sounds and fonts have [separate terms](NOTICE.md).
