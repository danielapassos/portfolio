# Portfolio asset kit

[3D buttons](../buttons/icons/)  |  [Stamps](../stamps/)  |  [Button CSS](../buttons/button.css)

Open `kit/index.html` after extracting the kit. In a copy of the repository, open `public/kit/index.html` or run the site and visit [the gallery](http://localhost:3000/kit/index.html). The gallery works offline.

## Pick an asset

1. Choose a collection and filter by set. Select an image to preview it. The half-filled circle on desktop switches the background.
2. Choose **Save WebP** on the site. Offline, **Open WebP** opens the file you already have. The downloaded kit keeps the images in `buttons/icons` and `stamps`.
3. Choose **Copy HTML** and place the file beside your page. If the clipboard is unavailable, copy the selected text. Adjust the relative path if your images live elsewhere.

## 3D buttons

The 60 icons are transparent 384 × 384 WebPs. Use a real link for navigation or a button for an action. Give the control a name that explains its action. The optional stylesheet adds hover and press states and respects reduced motion.

```html
<link rel="stylesheet" href="buttons/button.css">
<a class="button-3d" href="/contact" aria-label="Get in touch">
  <img src="buttons/icons/mail.webp" width="64" height="64" alt="">
</a>
```

In the source repository, edit `scripts/button-shapes.mjs`. Each entry pairs a hue in degrees with SVG geometry in a 100 × 100 box. Add a unique lowercase key, then run `npm run render:buttons` to rebuild the files and the gallery.

## Stamps

The 48 collectibles are transparent 480 × 480 WebPs. Browse Developers, Wine country, Off the clock, Cities, Bottle caps, Coasters, Developer dairy and After hours.

```html
<img src="stamps/cat-person.webp" width="128" height="128"
     alt="Cat Person stamp with a Maine Coon under the moon">
```

In the repository, the ID, postcard and gallery share `src/content/clubs.json`. Replace an entry and its WebP together, then run `npm run render:catalog`. The stamp illustrations were made with OpenAI image generation. Winery names identify the places depicted. These are unofficial designs.

## Reuse

You can use, adapt and share the 60 button images in `buttons/icons/` and 48 collectible stamp images in `stamps/` as part of your own sites and apps. This permission covers those two sets only. The portfolio’s other images, writing, branding and audio have separate terms. Names and trademarks belong to their owners.

The original gallery code, CSS and drawing scripts use the MIT License. Keep the license notice with copies of the code.
