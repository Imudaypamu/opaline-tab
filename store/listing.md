# Store listing — Opaline – Glass New Tab & Folders

Paste these into the Chrome Web Store Developer Dashboard and Microsoft Partner Center (Edge Add-ons).

## Basics

| Field | Value |
|---|---|
| Name | Opaline – Glass New Tab & Folders |
| Summary (≤132 chars) | A calm, glass-style new tab: colourful favourite folders, a clock, search, widgets and 160+ ways to make it yours. |
| Category | Chrome: **Productivity** (Workflow & planning). Edge: **Productivity** |
| Language | English |
| Package | `dist/opaline-tab-1.0.0.zip` |
| Store icon | `icons/icon128.png` (from the package); hi-res: `store/icon-1024.png` |
| Screenshots (1280×800) | `store/screenshot-1.png` … `screenshot-5.png` |
| Small promo tile (440×280) | `store/promo-small-440x280.png` |
| Marquee promo tile (1400×560) | `store/promo-marquee-1400x560.png` |
| Privacy policy URL | https://github.com/Imudaypamu/opaline-tab/blob/main/PRIVACY.md |
| Homepage / support URL | https://github.com/Imudaypamu/opaline-tab |
| Developer | Imudaypamu |

## Detailed description

Opaline turns every new tab into a calm, frosted-glass start page, with your favourite websites organised in colourful folders.

★ A SIGNATURE LOOK
The Obsidian theme pairs a deep aurora with champagne gold, film grain, an italic serif greeting and fine clock numerals. Glass panels have hairline edges, and each folder glows in its own colour.

★ DOCK, THEME GALLERY AND COMMAND PALETTE
A floating glass dock keeps search, add a site, new folder, themes, widgets, focus mode and settings one click away. Press Ctrl+K (⌘K) for a command palette with 220+ commands, covering every action, folder, theme and option.

★ FAVOURITE FOLDERS, IN COLOUR
Give each folder a colour from 16 curated shades (or any colour) and an emoji icon. Its websites appear right below it. Drag sites to reorder them or move them between folders. Pin folders to the top, collapse them, or open a whole folder as a coloured tab group in one click.

★ ADD SITES WITHOUT THINKING
• Toolbar button: save the page you're on to any folder (Alt+Shift+O)
• Right-click any page or link → Add to Opaline
• Save all open tabs as a new folder
• Import from your bookmarks or most visited sites

★ REAL GLASS, YOUR WAY
16 hand-tuned themes: the Signature collection (Obsidian, Ivory, Velvet, Sapphire) and Opal, Aurora, Dusk, Ocean, Sakura, Forest, Graphite, Nebula, Champagne, Midnight, Lagoon and Sunset. You can tune transparency, frost, tint, edge light, corner radius and depth. For the background, choose a mesh gradient, an animated aurora, a solid colour or your own photo, with blur, dim, vignette, grain and pattern overlays.

★ CLOCK & SEARCH
Digital, analog or words clock, with a greeting, the date and a quote of the day. Search uses your browser's default search engine, with a quick engine switcher, 25 !bang shortcuts (!yt, !gh, !w …), an instant calculator, unit conversions and your saved sites suggested as you type.

★ WIDGETS
To-do list, quick notes, focus timer (Pomodoro), weather (no account needed), world clocks, calendar, countdowns, most visited, recently closed tabs and a bookmarks strip.

★ LAYOUTS
Classic, dashboard or zen. Focus mode, fade when idle, a custom tab title and icon, and custom CSS for power users.

★ PRIVATE BY DESIGN
No account. No tracking. No ads. Everything is stored on your device. Sync through your browser account is optional. Optional permissions are requested only when you use the feature that needs them.

★ BASIC AND PREMIUM
Opaline is free: Obsidian plus 10 classic themes, up to 8 folders, every clock, search and layout option, the dock and the palette. An optional Premium licence adds the Ivory, Velvet, Sapphire, Nebula and Sunset themes, your own wallpaper, weather, world clocks and countdowns, unlimited folders, a gilded clock and custom CSS.

163 options in all, with a searchable settings drawer. Every change applies instantly.

© 2026 Imudaypamu · Source: https://github.com/Imudaypamu/opaline-tab

Keyboard: / search · Ctrl+K palette · , settings · F focus mode · A add a site · ? all shortcuts

## Single purpose

Opaline replaces the browser's new tab page with a customisable start page that organises the user's favourite websites in colourful folders, together with a clock, search and optional widgets.

## Permission justifications

| Permission | Justification |
|---|---|
| `storage` | Stores the user's folders, settings and widget content (to-dos, notes) locally, and in browser sync if the user turns sync on. |
| `search` | The new tab search box sends queries to the user's default search engine through `chrome.search.query`, as the new-tab policy requires. |
| `favicon` | Shows each saved website's icon from the browser's own favicon cache, so no third-party icon service is contacted. |
| `contextMenus` | Adds an "Add to Opaline" right-click item so the user can save a page or link into one of their folders. |
| `activeTab` | When the user clicks the toolbar button, the popup reads the current tab's title and URL so the page can be saved to a folder. No page content is read. |
| `bookmarks` (optional) | Requested only when the user imports bookmarks into folders or turns on the bookmarks strip. |
| `topSites` (optional) | Requested only when the user turns on the Most visited widget or imports most visited sites. |
| `sessions` (optional) | Requested only when the user turns on the Recently closed widget, so they can restore a tab or window. |
| `tabs` (optional) | Requested only when the user chooses "Save all tabs as a folder", to read the open tabs' titles and URLs. |
| `tabGroups` (optional) | Requested only when the user opens a folder as a coloured tab group. |
| Host permissions | None required. Optional: `https://api.lemonsqueezy.com/*` and `https://api.gumroad.com/*`, requested only when the user clicks Activate on a Premium licence key, to verify that key with the store that sold it. |
| Remote code | No. All code is in the package. |

## Data usage (Chrome "Privacy practices" tab)

- Collected data: **none**. Do not tick any data category.
- Certify: not sold to third parties; not used or transferred for purposes unrelated to the single purpose; not used for creditworthiness or lending.

The weather widget is off by default. When the user turns it on, the city name they type and its coordinates are sent to Open-Meteo to get the forecast. The developer never receives this data, and it is not "collected" under the Web Store definition, but the privacy policy says so.

## Notes for reviewers

- The search box defaults to the browser's search engine through `chrome.search.query`. Other engines and !bangs are used only when the user chooses them.
- Network access: the Open-Meteo weather API, only if the user turns on the weather widget (off by default); and the Lemon Squeezy or Gumroad licence API, only if the user activates a Premium key.
- Paid features: Opaline works fully without payment. Premium features are clearly marked with ✦ and open a plans dialog; purchases happen on the seller's own checkout page, not inside the extension.
- To review Premium features, the reviewer can use any build with `premium/premium.config.js` product IDs left blank: the plans dialog then shows "coming soon" and nothing is sold.
