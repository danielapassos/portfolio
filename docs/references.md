# Design and code references

[Portfolio](../README.md) &nbsp; [Snow](#snow) &nbsp; [3D buttons](#3d-buttons)<br>
[ID cards](#id-cards) &nbsp; [Stamps](#stamps) &nbsp; [Stickers](#stickers) &nbsp; [Building](#building)

Kai Nair’s portfolio inspired the ID flip. The caps and coasters I saved on Cosmos inspired the collectible stamps. I found the snow demos and 3D icon studies later while researching how other people built similar effects. Each linked project has its own terms. The [asset kit](../public/kit/README.md) explains what you can reuse from this repository.

## Snow

Try brushing across the top of a letter while the snow is still falling on [the bio](https://www.danizer.es/#snow). The cleared patch should stay clear when the final texture appears.

1. [Measure the lettering](../src/components/passport/snowdrift.ts) after wrapping. Line breaks change where flakes can land.
2. [Animate the drop](../src/components/passport/snow-dump.ts) as the first line scrolls into view. The moving particles and the settled powder have different lifetimes.
3. [Record brush strokes](../src/components/passport/powder.tsx) while [the worker](../src/components/passport/snow-worker.ts) renders the detailed surface. Replay those strokes when the texture arrives. The [browser tests](../tests/snow.spec.mjs) exercise that handoff.

### Try the interactions

| Demo | What to try | Further reading |
| --- | --- | --- |
| [Winter by Fluri](https://fluri.xyz/winter/#playground) | Brush across the snow on the letters in the playground. Watch how the contours change around the pointer. | [Fluri project](https://github.com/fluritheme/fluri) |
| [Let It Snow by Google](https://www.google.com/search?q=let+it+snow) | The original search effect was seasonal. Use [the elgooG recreation](https://elgoog.im/let-it-snow/) to wipe a path through the frost over the results. | [December 2011 coverage by Rick Burgess](https://www.techspot.com/news/46725-let-it-snow-becomes-latest-google-easter-egg.html) |
| [Interactive Canvas Snowfall by Eduard Danilov](https://eduarddanilov.github.io/snowfall/index.html) | Move the cursor through the snowbanks on page elements. Look for the change in depth along the top edges. | [Snow accumulation and cursor shovel](https://github.com/EduardDanilov/snowfall/blob/main/snowfall.js) |
| [jQuery Snowfall by Jason Brown](https://loktar00.github.io/JQuery-Snowfall/) | Compare ordinary falling particles with snow that collects on selected elements. | [How the collection selector works](https://somethinghitme.com/2011/10/05/jquery-snowfall-1-5-update-now-with-snow-buildup/) and [source](https://github.com/loktar00/JQuery-Snowfall) |
| [Window Frost by Mykyta Chernenky](https://mykytachernenky.github.io/window-frost/) | Draw a path through the frost and wait for it to grow back. | [Source](https://github.com/MykytaChernenky/window-frost) |
| [Wiping Snow by Sopiro](https://sopiro.github.io/wiping_snow_js/) | Watch how a moving windshield wiper pushes snow aside. | [Source](https://github.com/Sopiro/wiping_snow_js) |

### Brushing snow and wiping glass

| Project | What changes under the pointer |
| --- | --- |
| [PixelMagic by Tamerefe](https://github.com/Tamerefe/PixelMagic/commit/5556bfe08968735420e141ea57d77d994ba936ea) | Snow catches on the top edges of images and videos. The brush dislodges flakes from those edges. |
| [Storm Theme by shepherdjerred](https://github.com/shepherdjerred/monorepo/commit/f05e9b15138638846a479ce8608429f669f949b4) | Content blocks act as ledges. Sweep a ledge and its accumulated snow breaks into little falling puffs. |
| [Falling snow by falcum-source](https://github.com/falcum-source/voice-app-source/commit/41c7ea6958b0e55acd35e13fba95ef7524f43971) | A narrow snowbank grows along the bottom of the window. Clear a patch with a mouse or a dragged finger. |
| [Pac Ai by pacmanv](https://github.com/pacmanv/pac-ai/commit/b196ac358b5d03de58d0ca962d2244ad1f2c8e98) | A name appears in condensation. A finger or mouse clears the glass locally, and scrolling moves a squeegee across the surface. |
| [Frosted window by Kari6688](https://github.com/Kari6688/portfolio/pull/280) | Wipe the window to see a snowy valley. The brush takes the size of the touch contact into account. |
| [New Year postcard by smart-developer1791](https://react-webgl-frosted-window.netlify.app/) | Drag to reveal a greeting. Ice regrows along the edges of the cleared trail. Compare the [WebGL code](https://github.com/smart-developer1791/react-webgl-frosted-window). |
| [Frosted Window by yinxinghuan](https://github.com/yinxinghuan/frosted-window) | Drag through steam and compare the same interaction across three scenes. |

### How falling snow evolved

- **1993** [Xsnow by Rick Jansen](https://www.ratrabbit.nl/ratrabbit/xsnow/history/index.html) let snow collect on X11 desktop windows. The window edges supplied the ledges.
- **2003** [SnowStorm by Scott Schiller](https://www.schillmania.com/projects/snowstorm/) has a [2003 release page](https://www.schillmania.com/content/projects/snowstorm/) and a [public repository](https://github.com/scottschiller/Snowstorm). Move the pointer across the [demo](https://www.schillmania.com/projects/snowstorm/basic-example.html) to steer the wind, then find the [mouse tracking code](https://github.com/scottschiller/Snowstorm/blob/master/snowstorm.js).
- **2010** [JavaScript HTML5 Canvas Snow in 3D by Seb Lee-Delisle](https://seb.ly/2010/11/javascript-html5-canvas-snow-in-3d/) explores depth. His [presentation code](https://github.com/sebleedelisle/live-coding-presentations/tree/master/2011/JSSnow) walks through the particle system.
- **2011** [Snow buildup by Jason Brown](https://somethinghitme.com/2011/10/05/jquery-snowfall-1-5-update-now-with-snow-buildup/) shows how to make particular elements catch flakes. Later that year, Google’s seasonal search used a layer of frost you could wipe away.
- **2013** [Let It Snow by Pete R.](https://github.com/peachananr/let_it_snow) shows a configurable canvas approach and credits Brown’s plugin.

### Other approaches to falling snow and frost

- [jSnow4U by towa48](https://github.com/towa48/jSnow4U) packages snowfall as a jQuery UI widget. [Let It Snow by drawain](https://github.com/drawain/let-it-snow) uses CSS animations with a JavaScript fallback. Compare those with the canvas in [Snowfall by ZwaarContrast](https://github.com/ZwaarContrast/snowfall) and the jQuery plugin [Snow by rocketage](https://github.com/rocketage/snow).
- [React Snowfall by Cahil Foley](https://github.com/cahilfoley/react-snowfall) has a [live configurator](https://cahilfoley.github.io/react-snowfall/). Compare particle count, wind and size at phone and desktop widths.
- [Frost Reveal by kaminidoramawo](https://github.com/kaminidoramawo/oss-frost-reveal) offers a comparison between canvas compositing and WebGL. Look for `destination-out` to see how the brush removes coverage.
- [Wipe Falling Snow by so1gging](https://github.com/so1gging/wipe-falling-snow) includes animated examples from a 2023 coding challenge. The [Frost component](https://github.com/so1gging/wipe-falling-snow/blob/360faaaa1d887d3c77d07dbab9a388550962183e/src/presentaion/domains/Frost/Frost.tsx) updates cells near the pointer. [Clean Snow by mmeat512](https://github.com/mmeat512/clean-snow) documents the challenge and a canvas approach to the falling particles.
- [Wipe the Snow by JiaLee0707](https://github.com/JiaLee0707/wipe-the-snow/blob/614cff43e9624a6acbde599500d8ce6a1868170d/src/components/Snow.jsx) compares the mouse position with the horizontal position of each flake. Compare that approach to erasing a continuous layer in [wScratchPad by Websanova](https://github.com/websanova/wScratchPad) and its [scratch card examples](https://github.com/websanova/wScratchPad/blob/master/index.html).

### Browser APIs behind the brush

| Step | What to inspect |
| --- | --- |
| Find letters and lines | Walk the text with [createTreeWalker](https://developer.mozilla.org/en-US/docs/Web/API/Document/createTreeWalker). A [bounding rectangle](https://developer.mozilla.org/en-US/docs/Web/API/Range/getBoundingClientRect) gives the position of a letter. [getClientRects](https://developer.mozilla.org/en-US/docs/Web/API/Range/getClientRects) returns separate rectangles for a range that wraps. |
| Make and erase the mask | Read pixel coverage with [getImageData](https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/getImageData). In [the brush](../src/components/passport/powder.tsx), `destination-out` in [globalCompositeOperation](https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/globalCompositeOperation) erases the stroke from the powder layer. |
| Pass pixels back | [The worker](../src/components/passport/snow-worker.ts) transfers the buffer to the page. MDN explains how [transferable objects](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Transferable_objects) change ownership. |
| Handle touch and animation | Compare [touch-action](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/touch-action) with [pointercancel](https://developer.mozilla.org/en-US/docs/Web/API/Element/pointercancel_event). The [drop](../src/components/passport/snow-dump.ts) uses [dataset](https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/dataset) to tell CSS which buttons are still falling. |

## 3D buttons

On about one in four page loads, [the draw](../src/lib/shortcuts.ts) picks one to three distinct destinations and a separate landing spot for each. [The snow animation](../src/components/passport/snow-dump.ts) moves them on the same clock as the powder. The [browser tests](../tests/shortcuts.spec.mjs) show how to trigger either outcome on demand.

[Open the gallery](../public/kit/README.md) or inspect the [shape definitions](../scripts/button-shapes.mjs). To see what the lighting contributes, keep a shape fixed and change its hue. The [renderer](../scripts/render-buttons.mjs) creates the highlights before export. The [button stylesheet](../public/buttons/button.css) handles movement when you hover or press.

### Surfaces and icon systems

- [Aqua by Apple](https://www.apple.com/newsroom/2000/01/05Apple-Unveils-Mac-OS-X/) introduced a glossy interface in 2000. Look at the default button in [this Mac OS X DP3 screenshot](https://guidebookgallery.org/pics/gui/startupshutdown/logout/macosxdp3.png) and the [February 2000 review by John Siracusa](https://arstechnica.com/gadgets/2000/02/mac-os-x-dp3/).
- [Jelly 3D Icons by April Zhu](https://april-zhu.com/jellyicons) shows how changing the color and the background affects translucent shapes.
- [3dicons by Vijay Verma](https://3dicons.co/) pairs a consistent lighting setup with a large family of objects. The [project files](https://github.com/realvjy/3dicons) are worth exploring if you work in Blender.
- [Fluent Emoji by Microsoft](https://github.com/microsoft/fluentui-emoji) lets you compare several treatments of a single silhouette, including flat and three-dimensional versions. Compare [Bubbles](https://github.com/microsoft/fluentui-emoji/blob/main/assets/Bubbles/3D/bubbles_3d.png) with [Blue Heart](https://github.com/microsoft/fluentui-emoji/blob/main/assets/Blue%20heart/3D/blue_heart_3d.png) to see how the highlights follow a hollow or solid form.
- [Crystal Clear by Everaldo Coelho and YellowIcon](https://commons.wikimedia.org/wiki/File:Crystal_Clear_action_apply.png) and [Nuvola by David Vignoni](https://commons.wikimedia.org/wiki/File:Nuvola_apps_help_index.png) show how a curved highlight reads at toolbar size. [Liquid Glass by Apple](https://www.apple.com/newsroom/2025/06/apple-introduces-a-delightful-and-elegant-new-software-design/) shows a later approach to reflections that respond to surrounding content.

### Icons in working interfaces

| Project | What to inspect |
| --- | --- |
| [Ceramiconjelly by iyeonjae](https://github.com/iyeonjae/ceramiconjelly/commit/a7161c346e572a00e2c1e1948b559d8bf17e2d82) | Five tab icons drawn as SVGs. Look for the small white shapes that give the bear, ring, star, droplet and heart their highlights. |
| [Maxapp by princecharming001](https://github.com/princecharming001/maxapp/commit/7e68201f5669c026e5235415cca3356c091532e2) | The commit describes generating six section icons with Higgsfield, removing their backgrounds and using them in a reader and timeline. Open [the actual icon files](https://github.com/princecharming001/maxapp/tree/7e68201f5669c026e5235415cca3356c091532e2/mobile/assets/courseIcons). |
| [TradsFin by chenn19I](https://github.com/chenn19I/TradsFin/tree/3979828b76adedd15454937f675fd6b7a6cadc27/public/icons/3d/) | Compare how the same green material reads across a set of different symbols. |
| [3D icon walkthrough by hiyongliz](https://github.com/hiyongliz/nuxt-blog/blob/d4ac097fd5f46290506b6c8dcdb8556867089902/content/blog/3D-jerry-icon.md) | Compare the [input](https://github.com/hiyongliz/nuxt-blog/blob/c99bf10849840a56998fb898739cd3a11d0b282e/public/images/3d-icon-input.png) and [output](https://github.com/hiyongliz/nuxt-blog/blob/c99bf10849840a56998fb898739cd3a11d0b282e/public/images/3d-icon-output.png) from this 2025 example. The walkthrough links to the [3D icon prompt by 歸藏](https://m.okjike.com/originalPosts/688c99644e91550d16ef71e0), which describes lighting, color and rounding. |

The GitHub, LinkedIn and X marks on the live buttons come from [Simple Icons](https://simpleicons.org/) via [React Icons](https://github.com/react-icons/react-icons). Those three marks have [separate terms](../NOTICE.md#packages-and-marks) from the 120 shapes in the kit.

### Glossy icon sets on Dribbble

- [Lavendar Glossy Glass Icons](https://dribbble.com/shots/27791026-Lavendar-Glossy-Glass-Icons)
- [Design assets: 3D Glossy Icons](https://dribbble.com/shots/25193595-Design-assets-3D-Glossy-Icons)
- [Glossy 3D icon set for Umia](https://dribbble.com/shots/27733695--Glossy-3d-icon-set-for-Umia)

For a small button, try the same shape on a dark background and on white. Watch the colored reflections along the edge and check that the gaps in the icon stay open at 46 pixels, the smallest size [in the snow](../src/components/about.module.css).

### Compare individual shapes

| Shape in the kit | Visual references | Detail to look for |
| --- | --- | --- |
| [Heart](../public/buttons/icons/heart.webp) | [Red Heart by Bluso 3D](https://iconscout.com/3d-icon/red-heart-3d-icon_11074164), [Glossy Heart Balloon by Miber Duwur](https://iconscout.com/3d-icon/glossy-heart-balloon-3d-icon_15505724) | How two highlights turn the lobes into one continuous surface. |
| [Flower](../public/buttons/icons/flower.webp) | [Blue glass flower by Flowicon](https://iconscout.com/3d-icon/blue-glass-glossy-flower-petal-radial-abstract-shape-3d-icon_14469610) | How blue deepens where petals meet. |
| [Mail](../public/buttons/icons/mail.webp) and [Chat](../public/buttons/icons/chat.webp) | [Email by IconCraft](https://iconscout.com/3d-icon/email-3d-icon_15808112), [Chat Bubble by IconCraft](https://iconscout.com/3d-icon/chat-bubble-3d-icon_15808173) | The seams that make a rounded shape readable at small sizes. |
| [Star](../public/buttons/icons/star.webp) and [Moon](../public/buttons/icons/moon.webp) | [Puffy Star by Pixel Craft](https://iconscout.com/3d-icon/puffy-star-3d-icon_16003000), [Moon by Zermus Lab](https://iconscout.com/3d-icon/moon-3d-icon_8470148) | The balance between soft corners and recognizable points. |
| [Clover](../public/buttons/icons/clover.webp) | [Green Clover by Natty Blissful](https://iconscout.com/3d-icon/green-clover-3d-icon_8444061), [Clover by Gav](https://iconscout.com/3d-icon/clover-3d-icon_6085078) | How the leaves separate without a heavy outline. |
| [Diamond](../public/buttons/icons/diamond.webp) and [Flame](../public/buttons/icons/flame.webp) | [Blue glass diamond by Miber Duwur](https://iconscout.com/3d-icon/glossy-blue-glassmorphism-diamond-shape-3d-icon_15455028), [Flame by Haca Studio](https://iconscout.com/3d-icon/flame-3d-icon_15310807) | How strong edges and subtle interior color suggest thickness. |
| [Music](../public/buttons/icons/music.webp) and [Cursor](../public/buttons/icons/cursor.webp) | [Music by Fernando Mejia](https://iconscout.com/3d-icon/music-3d-icon_11305231), [Cursor by Khushal Kalsariya](https://iconscout.com/3d-icon/cursor-3d-icon_12657247) | Where to put a reflection on a narrow stem or a sharp tip. |

### Related pointer interactions

In [sugar, sugar by Bart Bonte](https://www.bontegames.com/2011/02/new-bonte-game-sugar-sugar.html), drawing a line changes the paths of falling grains. In [BeanBag by the Android Open Source Project](https://android.googlesource.com/platform/frameworks/base/+/android-4.1.1_r1/packages/SystemUI/src/com/android/systemui/BeanBag.java), a drag moves one floating object. These examples are useful for comparing how drawing on a surface differs from grabbing an individual object.

## ID cards

[Portfolio by Kai Nair](https://ikeacrisp.com/) inspired the ID that flips to a collection of passport stamps. The [card component](../src/components/passport/passport.tsx) keeps both faces on one rotating surface. [Card selection](../src/components/passport/card-edition.ts) runs separately, so flipping the card never spends a turn in the shuffle.

| Reference | Detail to compare |
| --- | --- |
| [North Pole ID by troolee](https://github.com/uglyunicorn-eh/santa-barbara/pull/240) | A photo ID flips to overlapping stamps for the date joined and past parties. The [implementation](https://github.com/uglyunicorn-eh/santa-barbara/commit/a5ca42eadf0a9536e3524ca4fc9238c74aa4baa8) shows both faces. |
| [Desk portfolio by JavierHernandezVantuyl](https://github.com/JavierHernandezVantuyl/portfolio/commit/8d4c855f58f1698aeedfb8d3f97fc7cb2ca4baa8) | An ID badge and passport stamps sit together on a desk. The folder opens in 3D. |
| [Holographic conference ID by Sage-senpai](https://github.com/Sage-senpai/My-Portfolio/commit/5484a961fdcc350b04f58e8dd7f6f537aeb1ac06) | The conference view has a holographic badge that tilts and flips. |
| [Tankerooski ID by rwuebker](https://github.com/BoldKoala/Tankerooski/commit/18791ef85f4e9d29168750d63032c1c0ce613eb6) | A 2015 example of a two-sided interactive ID. |

To build the turn, compare [CSS Flip Animation by David Walsh](https://davidwalsh.name/css-flip) and [Card Flip by David DeSandro](https://3dtransforms.desandro.com/card-flip). MDN explains how [transform-style](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/transform-style) keeps the faces in 3D and [backface-visibility](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/backface-visibility) hides the mirrored text. For the moving highlights, see [CSS card effects by Simon Goellner](https://github.com/simeydotme/pokemon-cards-css).

## Stamps

Compare the back of the [ID cards](#id-cards) with the standalone album in [Digital Stamp Collection by Marijana Pavlinić](https://marijanapav.com/stamps). A travel stamp can mark a place, while the stamps on the [North Pole ID](https://github.com/uglyunicorn-eh/santa-barbara/pull/240) mark events.

These Cosmos collections and pins informed the lettering, cut edges and print textures. Where the original artist is unknown, the link credits the person who saved the reference.

| Cosmos reference | Detail | In this kit |
| --- | --- | --- |
| [Milk cap pin by Arthur Coppens](https://www.cosmos.so/e/2086976841) | Curved type around a central illustration | Bottle caps |
| [Beer coaster upload by killiankor](https://www.cosmos.so/e/688985244) | Strong borders, contrasting inks and illustrated scenes | Coasters |
| [Dairy cap pin by littlepocketlife](https://www.cosmos.so/e/1397716693) | Small lettering, flat color and the slight texture of printed stock | Developer dairy |
| [Stamps by Chanya (@scamlikely)](https://www.cosmos.so/scamlikely/stamps) | Station prints and illustrated postage with finely perforated edges | Railway ink and Beach days |
| [Price tags saved by neutralservice](https://www.cosmos.so/e/587466844) | Price wheels, number stamps and bright stock | Price tags |
| [Store Price Stickers by Rhiannon Young](https://www.cosmos.so/e/877551189) | Clipped corners, notches and two-color type | Price tags |
| [Fruit stickers saved by masterpopular](https://www.cosmos.so/e/173863318) | Tiny fruit mascots and die-cut silhouettes | Fruit stickers |

Browse [all 144 collectible stamps](../public/stamps/), find their [labels and groups](../src/content/clubs.json) or see how the [layout](../src/components/passport/stamp-layout.ts) responds when a stamp expands.

### Café guides

These guides helped me choose the shops for the four city sets. I added Blue Bottle and gave my own espresso cup a stamp. The illustrations are unofficial and the selection is unranked.

- [New York coffee shops by Melissa McCart](https://ny.eater.com/maps/best-cafe-coffee-shop-new-york-city-brooklyn-queens)
- [San Francisco coffee shops by Paolo Bicchieri](https://sf.eater.com/maps/best-coffee-shops-san-francisco)
- [San Francisco coffee shops by The Infatuation](https://www.theinfatuation.com/san-francisco/guides/best-coffee-shops-san-francisco)
- [Los Angeles coffee shops by Sylvio Martins and Garrett Snyder](https://www.theinfatuation.com/los-angeles/guides/best-coffee-in-la)
- [Seattle coffee shops by Mark DeJoy](https://seattle.eater.com/maps/seattles-best-coffee-shops)

## Stickers

Select [Stickers](https://www.danizer.es/#stickers) and hold a design to lift it. The [stylesheet](../src/components/passport/stickers.module.css) folds a clipped corner along a diagonal and masks the back with the sticker’s own silhouette. The [drag handler](../src/components/passport/sticker-kit.tsx) uses [pointer capture](https://developer.mozilla.org/en-US/docs/Web/API/Element/setPointerCapture) to follow your finger outside the original button.

- [Sticker.js by Jongmin Kim](https://github.com/cmiscm/stickerjs) shows a CSS peel with no dependencies. Compare the [example files](https://github.com/cmiscm/stickerjs/tree/master/example) and [JavaScript implementation](https://github.com/cmiscm/stickerjs/blob/master/sticker.js).
- [Sticker Peel by React Bits](https://reactbits.dev/animations/sticker-peel) demonstrates a draggable peel. The [React component](https://github.com/DavidHDev/react-bits/blob/main/src/content/Animations/StickerPeel/StickerPeel.jsx) shows how the fold responds to movement. See MDN’s [clip-path guide](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/clip-path) for the clipping geometry.

## Building

[Building by Juliette (@shedsgns)](https://shedsgns.me/#Building-title) inspired the GitHub calendar on [my portfolio](https://www.danizer.es/#building). I wanted to show what shipped on a particular day. In the demo, select December 17, 2026 to print the receipt for brushable snow.

To add your own receipt, put its date, commit, title, artwork key and destination in [receipts.json](../src/content/receipts.json). The [Building component](../src/components/building.tsx) counts UTC days from the first date in the grid to find the matching square. The [receipt printer](../src/components/receipt-printer.tsx) links back to the feature.
