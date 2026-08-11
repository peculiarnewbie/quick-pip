# Quick PiP

Quick PiP is a small Chromium extension that automatically opens the playing video in Picture-in-Picture when you switch to another tab. It uses Chromium's automatic PiP Media Session action, preserves a site's own handler, and chooses the best visible playing `<video>` when a site has no implementation.

## Install locally

```sh
npm install
npm run build
```

Then open `chrome://extensions`, enable **Developer mode**, choose **Load unpacked**, and select the generated `dist` directory.

Chrome may ask for automatic Picture-in-Picture permission the first time it activates on a site. The feature requires Chromium 134 or newer. Browser-internal pages and stores do not allow extensions to inject scripts.

Automatic activation follows Chromium's media safeguards: the video must be playing, have audio focus, and have been audible recently. Sites can also explicitly disable standard video PiP. The manual button remains available when Chromium does not issue an automatic request.

## Develop

```sh
npm run dev
npm run check
npm test
```

After a rebuild, reload Quick PiP from `chrome://extensions` and refresh the page you are testing.
