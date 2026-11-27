# Dzuizz — Photographs

An image-only photography site with three responsive carousel layouts. No headings, captions, menus, or visible copy. Native touch scrolling, mouse dragging, keyboard controls, subtle pressed states, and an optional full-screen photo viewer keep the interface small.

## Edit the carousels

Edit **`content/carousels.json`**. Put new images in **`public/photos/`**. You do not need to import new images into JavaScript or TypeScript.

```json
{
  "$schema": "./carousels.schema.json",
  "background": "#f7f7f5",
  "haptics": true,
  "carousels": [
    {
      "id": "my-collection",
      "style": "wide",
      "photos": ["farm.jpg", "house.jpg", "tiger.jpg"]
    },
    {
      "id": "another-collection",
      "style": "focus",
      "startAt": 1,
      "photos": [
        "flower.jpg",
        { "file": "cow.jpg", "alt": "A brown cow resting in the shade" }
      ]
    }
  ]
}
```

- **Choose pictures:** change the filenames in `photos`. JPG, JPEG, PNG, WebP, and AVIF are supported.
- **Reorder pictures:** move the filenames up or down in the array.
- **Reorder rows:** move the carousel objects in the outer `carousels` array.
- **Add a row:** copy a carousel object and give it a unique `id`.
- **Hide a row:** use an empty `photos` array or remove the object.
- **Choose a starting photo:** `startAt` is zero-based; omit it to start at the first photo.
- **Describe new pictures:** optionally use `{ "file": "example.jpg", "alt": "Description" }`. These descriptions are only for screen readers. Existing photographs have descriptive defaults.
- **Haptics:** set `haptics` to `false` to disable vibration. It is brief and opt-in through interaction, uses supported browser APIs, and never runs automatically. Unsupported devices retain visual feedback. Reduced-motion preferences also disable vibration and animations.

The JSON schema supplies suggestions and validation in editors that support JSON Schema. Incorrect filenames and unsupported styles produce descriptive build errors.

### Layouts

| `style`     | Appearance                                            |
| ----------- | ----------------------------------------------------- |
| `wide`      | Large photographs with a peek at the next image.      |
| `filmstrip` | A compact sequence with more pictures in view.        |
| `focus`     | A centered photograph with softer neighboring images. |

Rows smoothly adapt to the selected photo's aspect ratio and fade softly at the edges. Selected photos settle in the center, including the first and last images. The selected image and the full-screen viewer preserve the whole photograph. Adjacent previews can be clipped by the row until selected. Carousels operate independently and do not autoplay.

## Run locally

```sh
npm ci
npm run dev
```

JSON changes refresh the page during development. For production, rebuild and redeploy after changing the configuration or photos:

```sh
npm run build
npm start
```

Use a Next.js-compatible host or Node.js server for responsive image optimization. Keep `public/photos/` in the deployment.

## Interaction

- Swipe, use a trackpad, or drag horizontally to browse a row.
- Use the arrow buttons or dots to jump between images.
- With a row focused, use Left/Right or Home/End to navigate.
- Click or tap a photograph to smoothly expand it from its carousel position into the viewer. Use the viewer arrows, swipe, or the keyboard to browse that collection. Escape closes the viewer and restores focus.
- Controls are icons only. Accessible labels and announcements remain available to screen readers.

Existing `/about`, `/contact`, and `/frame/[id]` links remain available. Their original photo catalog is in `lib/photographs.ts`; new JSON-configured photos work in the carousels without adding them to that legacy catalog. Old `/series/*` links redirect to the homepage.

## Verification

```sh
npx playwright install chromium
npm run test:e2e
```

Or use installed Chrome:

```sh
PLAYWRIGHT_CHANNEL=chrome npm run test:e2e
```
