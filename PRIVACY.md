# Opaline – Privacy Policy

_Last updated: 20 December 2026_

Opaline is a new tab page for Microsoft Edge and Google Chrome. It is built to keep your data on your device.

## What Opaline stores

- Your favourite folders and the websites in them
- Your settings and theme
- Widget content: to-dos, notes, countdowns, world clocks, recent searches and the timer state
- A wallpaper photo, if you upload one

All of this is stored **locally in your browser**, using `chrome.storage` and IndexedDB. It is never sent to the developer or to any server the developer runs.

## Optional browser sync

If you turn on **Sync with your browser account**, your folders and settings (not your wallpaper photo) are also saved in `chrome.storage.sync`. Your browser then syncs them to your other signed-in browsers through Google or Microsoft, under that company's privacy policy. Sync is off by default and you can turn it off at any time.

## Network requests

Opaline makes no network requests of its own except these, each started by you:

| Feature | What is sent | To whom |
|---|---|---|
| **Search** | The text you search for | Your browser's default search engine (through the browser's search API) or the engine or `!bang` you choose |
| **Weather** (off by default) | The city name you type, then that city's latitude and longitude | [Open-Meteo](https://open-meteo.com), a free weather service with no API key or account |
| **Image link** background | Nothing is sent; your browser loads the image from the https address you enter | The site hosting that image |
| **Opening your sites** | A normal page visit | The website you click |
| **Premium licence** (only if you activate one) | Your licence key, the product ID and a device label such as "Opaline · Windows". The check runs when you activate the key, then about once a week | [Lemon Squeezy](https://www.lemonsqueezy.com) or [Gumroad](https://gumroad.com), whichever sold you the key |

Website icons come from the browser's own icon cache (the `favicon` permission). No third-party icon service is used.

## What Opaline never does

- No analytics, telemetry, tracking pixels or crash reporting
- No advertising, no affiliate links, and no changes to your search results
- No reading of the pages you visit. The toolbar popup reads only the title and address of the current tab, and only when you click it to save that page.
- No remote code. All code ships inside the extension package.
- No selling or sharing of data. Opaline does not collect any.

## Optional permissions

Access to `api.lemonsqueezy.com` and `api.gumroad.com` is requested only when you activate a Premium key. Bookmarks, most visited sites, recently closed tabs, open tabs and tab groups are requested **only when you use the matching feature**. Their data is used only to show it on your new tab or to import it into your folders, on your device.

## Deleting your data

Open **Customise → Data & privacy → Erase all Opaline data**, or remove the extension. Either one deletes everything Opaline stored on the device. Erase also clears Opaline's browser-sync copy.

## Contact

Questions about this policy: open an issue at [https://github.com/Imudaypamu/opaline-tab](https://github.com/Imudaypamu/opaline-tab/issues).

© 2026 Imudaypamu
