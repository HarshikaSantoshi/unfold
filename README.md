# Unfold

*Some wishes deserve more than a message.*

Unfold is a browser-based greeting card studio. Open a wax-sealed envelope, unfold the paper and explore a miniature world. Personalize a card, send an interactive link or save a photo, animated loop or film. The artwork, audio and exports run locally in the browser.

## Collection

| Design | Miniature |
| --- | --- |
| Midnight — New York | A layered skyline, Liberty, bridge and fireworks |
| Midnight — San Francisco | Golden Gate, hillside homes and waterfront fog |
| Midnight — Paris | A sparkling Eiffel Tower, Seine and Arc de Triomphe |
| Midnight — Mumbai | Gateway of India, Taj Mahal Palace, Marine Drive, Sea Link and boats |
| In Full Bloom — Botanical Collection | Roses, lilies, blossoms and butterflies |
| In Full Bloom — Crimson Romance | A bouquet of crimson and burgundy roses |
| Snow Globe — Winter Wonderland | A festive forest, lit village and shakeable snow |
| Up and Away | Vintage balloons rising over a sunrise landscape |

## Getting started

Use Node.js 22.12+ or 24 with npm. From the project root, run

```sh
npm ci
npm run dev
```

Open the address printed by Vite. To build and serve the production version locally, run

```sh
npm run build
npm run preview
```

The build checks TypeScript and inlines the scripts and styles in `dist/index.html`. You can also open this HTML file directly on a desktop. Use HTTPS for the best clipboard and native sharing support.

## Create and explore

Use the carousel arrows to choose a design. Select **Create your own** to change the palette, occasion, recipient, sender, message and optional printed greeting. Clearing the greeting restores the occasion wording. Names have a 40-unit limit, greetings 64 and messages 320 in UTF-16. **Save draft** keeps one card in the browser's local storage. A later save replaces it. Private browsing, local files and storage settings may limit persistence.

**Preview** shows the recipient experience. Break the seal or skip the 12.5-second opening. Drag to orbit, scroll or pinch to zoom, and right-drag or use two fingers to pan. Reset restores the closer composition. Tap the sky for fireworks, flowers or butterflies for movement, or shake the globe with a swipe or the **Shake** button. Sound is optional. Reduced motion uses still views and immediate camera changes. Explicit video and GIF exports remain animated.

## Send a card

**Copy card link** encodes the complete card in the current page's URL fragment. No recipient account or saved draft is needed. Anyone holding that URL can read its contents. The fragment is plain encoded data and may be retained in history or forwarded. Keep private details out of shared cards. Do not shorten, trim or edit the fragment.

A file address or localhost link only works where the same app address is available. For another device, use a publicly reachable HTTPS address and create the link there. To reuse an existing local card, append the entire original `#card=…` fragment to the public app URL. Test the full link in a fresh browser before sending. The social preview uses public artwork, without the recipient's message.

## Export media

In the studio choose **Share & download**, select the layout and format, then create the file. After generation, tap **Share file** to open the native share sheet when the browser supports the generated file. Choose a destination such as Messages, WhatsApp or AirDrop. Canceling keeps the same file ready. **Download** remains available if file sharing is blocked or unsupported. The receiving application controls recompression, GIF presentation and saving to Photos. Files contain the rendered card and note without application controls. The export uses its own framing, independent of any inspection angle.

**High** is the default. The selector shows the exact dimensions for your layout. Choose Standard for smaller files. Large files need more free memory and temporary disk space, especially for a square PNG.

| Format and quality | Landscape | Portrait | Square |
| --- | --- | --- | --- |
| PNG Standard | 1920 × 1080 | 1080 × 1920 | 1080 × 1080 |
| PNG High | 2560 × 1440 | 1440 × 2560 | 2560 × 2560 |
| PNG Ultra | 3840 × 2160 | 2160 × 3840 | 3840 × 3840 |
| Video Standard | 1280 × 720 | 720 × 1280 | 720 × 720 |
| Video High | 1920 × 1080 | 1080 × 1920 | 1080 × 1080 |
| GIF Standard | 640 × 360 | 360 × 640 | 640 × 640 |
| GIF High | 960 × 540 | 540 × 960 | 960 × 960 |
| GIF Ultra | 1280 × 720 | 720 × 1280 | 1280 × 1280 |

- PNG preserves the rendered pixels losslessly. The renderer supersamples fine detail where practical. The scene and note share the canvas, so the miniature occupies only part of the selected resolution.
- For motion, prefer MP4. Videos run about 22 seconds, targeting 30 fps and 5 or 14 Mbps for Standard or High. The browser probes H.264 MP4 first, then VP8 WebM. With compatible WebCodecs, MP4 uses 660 individually timed frames and optional offline AAC bell music. On iPhone and iPad, **Compatibility mode** defaults to a probed MediaRecorder path. On desktop, choose this option manually if your encoder cannot produce consistently timed frames. Compatibility mode retains the selected resolution and bitrate target, records in real time and checks dimensions, duration and decoding near both ends before offering the file. Keep the tab visible. Hardware load can reduce real-time frame delivery. Actual bitrate depends on the encoder. WebM support varies across devices and messaging apps.
- GIF is a silent six-second continuous loop with 100 frames. A shared adaptive palette and gentle ordered dithering reduce flicker. GIF has only 255 visible colors here. Expect some grain, banding and loss of fine detail.
- Ultra PNG and GIF are offered on non-coarse-pointer devices reporting at least 8 GB of memory and four logical processors. Browsers that withhold this information may show only Standard and High. 4K video is unavailable. Export can be canceled. On failure, choose a smaller setting or another browser. No media is uploaded.
- In a Windows Chrome test the High Mumbai MP4 with sound measured 35.18 MB, 30 fps and 12.68 Mbps video. The real-time path in the same browser measured 28.88 fps in a phone-sized viewport. Physical Safari encoding and native file delivery still need verification. Sending files as documents may help avoid messaging-app recompression.

A modern browser with WebGL 2 is recommended. Without it a simplified Canvas illustration is shown, with a shorter opening and no 3D file export. Emoji, unusual scripts and fonts depend on the operating system. High-resolution encoding needs memory and can be slow on low-power devices. Test playback and sharing on the intended receiving device.

## Architecture

- Vite and TypeScript build the application. React handles the studio fields. `src/main.js` coordinates routes, drafts, dialogs and interaction.
- `src/card.js` validates version 1 links. Design IDs are append-only. Earlier links without a custom printed greeting remain valid.
- `src/world.ts` coordinates Canvas stationery, the Three.js perspective scene, shadows, instancing, adaptive resolution and lifecycle. `src/explore.ts` handles manual camera gestures. The artwork is procedural.
- `src/print.ts` composes the actual scene with typography on a dedicated canvas. `src/film.ts` probes recording support and handles real-time capture, `src/mp4.ts` packages WebCodecs H.264 and optional AAC, `src/loop.ts` encodes GIFs and `src/export.ts` manages file creation, cancellation and sharing.

## Verification

Build first. Browser checks use Playwright Core with a locally installed Chrome. The link round trip also uses Edge. Test images and exports stay in the ignored `.qa/` directory.

```sh
npm run check
npm test
node tests/sharing.mjs
node tests/compatibility.mjs
node tests/exploration.mjs
node tests/exports.mjs
node tests/exports.mjs 70video-music-review 70gif-review 71png-long-review 72png-std-review 70video-cancel
node tests/profile.mjs dist
```

The browser suite intercepts clipboard writes. The sharing check serves the built page from memory at a test origin. Automated viewport and pointer tests do not certify physical device support.

### Mobile export checks

The earlier timestamp check classified any rounding difference as a skipped frame. This did not establish whether Safari dropped frames. The desktop path now checks a 1 ms tolerance per expected sample, preserves order and still requires all 660 frames. Audio and video samples are interleaved for sequential playback. The last bell rings through the ending. The earlier reported playback cutoff could not be reproduced in decoded audio.

The recording path uses [WebKit's MediaRecorder API](https://webkit.org/blog/11353/mediarecorder-api/) with canvas and optional synthesized audio. The [Web Share API](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share) receives one file directly from a user tap. No additional render or upload is required. The studio offers GIF, PNG, interactive links or desktop video if device encoding is unavailable.

For a local routing test set `IOS_ROUTE=1` and `SHARE_TEST=1` in the environment before running `node tests/exports.mjs 70video-mobile-music-ios 71video-mobile-std-ios 72gif-mobile-std-ios 70png-mobile-std-ios`. This changes the reported user agent and stubs the share sheet in Chromium. The recorded media and file-byte checks are real. Use an actual phone for final acceptance.

1. After approval, use a [Vercel Preview](https://vercel.com/docs/deployments/environments) from a non-production branch of the existing linked project. Verify the environment says **Preview**. Do not promote the preview.
2. Open its unique HTTPS URL in iPhone Safari. Personalize Mumbai, choose **Share & download → Landscape → Video → High**, leave **Compatibility mode** selected and enable bell music. Tap Record and keep Safari visible.
3. On Ready, tap Share file, cancel, then tap again and select a destination. Play the original download and received copy. Check the sealed envelope, unfolding, motion, personalized ending and music through the last five seconds. Try a portrait video without audio and a GIF. Confirm Download still works if sharing is unavailable.

The mobile changes are in `src/export.ts`, `src/film.ts`, `src/mp4.ts`, `src/sound.js`, `src/style.css`, `src/world.ts`, `src/salute.ts` and `tests/exports.mjs`.

## Static hosting

The included Vercel configuration builds with `npm run build` and serves `dist` at the site root. No backend, account database, API keys, private environment variables or paid rendering provider are required. The build can use Vercel's automatic production hostname for an absolute social image URL. Other static hosts can serve the same directory and supply their own absolute preview image URL if needed. The single bundled entry can trigger Vite's size advisory.

After publishing, verify HTTPS access without authentication, the social preview, fresh-device link opening, audio, gestures, file downloads and video playback in both Safari and a messaging app. Review the host's normal usage limits before public distribution.
