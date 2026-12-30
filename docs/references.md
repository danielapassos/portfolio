# Design and code references

[Back to the portfolio](../README.md)  [Snow](#snow)  [3D buttons](#3d-buttons)  [Stamps](#stamps)

Kai Nair’s ID flip and the printed ephemera saved on Cosmos informed the card and stamps. The snow demos and 3D icon studies below are comparisons I collected later. Each linked project has its own terms. The [asset kit](../public/kit/README.md) explains what you can reuse from this repository.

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

### How falling snow evolved

- **1993** [Xsnow by Rick Jansen](https://www.ratrabbit.nl/ratrabbit/xsnow/history/index.html) let snow collect on X11 desktop windows. The window edges supplied the ledges.
- **2003** [SnowStorm by Scott Schiller](https://www.schillmania.com/projects/snowstorm/) brought falling snow to web pages. Move across the [demo](https://www.schillmania.com/projects/snowstorm/basic-example.html) to steer the wind, then look for the mouse tracking in [the JavaScript](https://github.com/scottschiller/Snowstorm).
- **2010** [JavaScript HTML5 Canvas Snow in 3D by Seb Lee-Delisle](https://seb.ly/2010/11/javascript-html5-canvas-snow-in-3d/) explores depth. His [presentation code](https://github.com/sebleedelisle/live-coding-presentations/tree/master/2011/JSSnow) walks through the particle system.
- **2011** [Snow buildup by Jason Brown](https://somethinghitme.com/2011/10/05/jquery-snowfall-1-5-update-now-with-snow-buildup/) shows how to make particular elements catch flakes. Later that year, Google’s seasonal search used a layer of frost you could wipe away.
- **2013** [Let It Snow by Pete R.](https://github.com/peachananr/let_it_snow) shows a configurable canvas approach and credits Brown’s plugin.

<details>
<summary>More implementation examples</summary>

- [React Snowfall by Cahil Foley](https://github.com/cahilfoley/react-snowfall) has a [live configurator](https://cahilfoley.github.io/react-snowfall/). Compare particle count, wind and size at phone and desktop widths.
- [Frost Reveal by kaminidoramawo](https://github.com/kaminidoramawo/oss-frost-reveal) offers a comparison between canvas compositing and WebGL. Look for `destination-out` to see how the brush removes coverage.
- [Wipe Falling Snow by so1gging](https://github.com/so1gging/wipe-falling-snow) includes animated examples from a 2023 coding challenge. The [Frost component](https://github.com/so1gging/wipe-falling-snow/blob/360faaaa1d887d3c77d07dbab9a388550962183e/src/presentaion/domains/Frost/Frost.tsx) updates cells near the pointer. [Clean Snow by mmeat512](https://github.com/mmeat512/clean-snow) documents the challenge and a canvas approach to the falling particles.

</details>

## 3D buttons

[Open the gallery](../public/kit/README.md) or inspect the [shape definitions](../scripts/button-shapes.mjs). To see what the lighting contributes, keep a shape fixed and change its hue. The [renderer](../scripts/render-buttons.mjs) creates the highlights before export. The [button stylesheet](../public/buttons/button.css) handles movement when you hover or press.

### Surfaces and icon systems

- [Aqua by Apple](https://www.apple.com/newsroom/2000/01/05Apple-Unveils-Mac-OS-X/) introduced a glossy interface in 2000. Look at the default button in [this Mac OS X DP3 screenshot](https://guidebookgallery.org/pics/gui/startupshutdown/logout/macosxdp3.png) and the [February 2000 review by John Siracusa](https://arstechnica.com/gadgets/2000/02/mac-os-x-dp3/).
- [Jelly 3D Icons by April Zhu](https://april-zhu.com/jellyicons) shows how changing the color and the background affects translucent shapes.
- [3dicons by Vijay Verma](https://3dicons.co/) pairs a consistent lighting setup with a large family of objects. The [project files](https://github.com/realvjy/3dicons) are worth exploring if you work in Blender.
- [Fluent Emoji by Microsoft](https://github.com/microsoft/fluentui-emoji) lets you compare several treatments of a single silhouette, including flat and three-dimensional versions.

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

## Stamps

[Portfolio by Kai Nair](https://ikeacrisp.com/) inspired the interaction of turning over an ID to find passport stamps. [Digital Stamp Collection by Marijana Pavlinić](https://marijanapav.com/stamps) is another way to explore a personal travel collection.

The print references below are saved on Cosmos. The credits identify the people who shared them. Original print artists are not identified on those pins.

| Cosmos reference | Detail | In this kit |
| --- | --- | --- |
| [Milk cap pin by Arthur Coppens](https://www.cosmos.so/e/2086976841) | Curved type around a central illustration | Bottle caps |
| [Beer coaster upload by killiankor](https://www.cosmos.so/e/688985244) | Strong borders, contrasting inks and illustrated scenes | Coasters |
| [Dairy cap pin by littlepocketlife](https://www.cosmos.so/e/1397716693) | Small lettering, flat color and the slight texture of printed stock | Developer dairy |

Browse [all 48 collectible stamps](../public/stamps/), find their [labels and groups](../src/content/clubs.json) or see how the [layout](../src/components/passport/stamp-layout.ts) responds when a stamp expands.
