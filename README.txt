Weather Alert Now — Service Worker v2

1. Upload this file as exactly: sw.js
2. Put it in the same repository root as index.html, manifest.json, icon.svg, and icon-192.png.
3. Your HTML must register it using:
   navigator.serviceWorker.register('./sw.js')
4. Rename your main HTML document to exactly index.html.
5. GitHub Pages: Settings > Pages > Deploy from a branch > main > /(root).

This worker caches the local app shell only. It does not cache external weather,
air-quality, geocoding, METAR, or model API responses.
