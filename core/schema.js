/*
 * Opaline - settings schema. Every user-facing option is declared once here; the settings drawer,
 * validation, defaults, presets and search are all generated from it.
 */
(function (root) {
  'use strict';

  const FONTS = {
    system: { label: 'System', stack: 'system-ui, "Segoe UI Variable Display", "Segoe UI", Roboto, "Helvetica Neue", sans-serif' },
    humanist: { label: 'Humanist', stack: '"Segoe UI", Candara, "Gill Sans", Optima, "Trebuchet MS", sans-serif' },
    geometric: { label: 'Geometric', stack: '"Century Gothic", "Avenir Next", Futura, Montserrat, "Segoe UI", sans-serif' },
    elegant: { label: 'Elegant serif', stack: '"Cormorant Garamond", Garamond, "Palatino Linotype", "Book Antiqua", Georgia, serif' },
    serif: { label: 'Modern serif', stack: 'Georgia, Cambria, "Times New Roman", serif' },
    rounded: { label: 'Rounded', stack: 'ui-rounded, "Nunito", "Varela Round", "Segoe UI", sans-serif' },
    mono: { label: 'Mono', stack: '"Cascadia Code", "JetBrains Mono", "SF Mono", Consolas, monospace' }
  };
  /** Display type for the greeting, the clock and headings. */
  const DISPLAY_FONTS = {
    editorial: { label: 'Editorial serif', stack: '"Iowan Old Style", "Palatino Linotype", "Book Antiqua", Palatino, "Cormorant Garamond", Georgia, serif' },
    didone: { label: 'Didone', stack: '"Bodoni 72", "Didot", "Bodoni MT", "Libre Bodoni", Georgia, serif' },
    sans: { label: 'Fine sans', stack: '"Segoe UI Variable Display", "SF Pro Display", "Helvetica Neue", system-ui, sans-serif' },
    match: { label: 'Same as text', stack: 'var(--font)' }
  };

  /** Mesh gradients: each is a list of [x%, y%, colour] blobs over a base colour. */
  const GRADIENTS = {
    obsidian: { label: 'Obsidian', base: '#08080c', blobs: [[14, 18, '#3b2c1a'], [86, 12, '#2a1a36'], [72, 88, '#0f2a2e'], [18, 90, '#1c1712']] },
    ivory: { label: 'Ivory', base: '#f5efe4', blobs: [[12, 14, '#ecdcc2'], [88, 14, '#faf4ea'], [70, 88, '#e6d3b6'], [14, 88, '#fffdf8']] },
    velvet: { label: 'Velvet', base: '#12060f', blobs: [[14, 18, '#5a1836'], [86, 14, '#2c1145'], [66, 88, '#7a2c4e'], [16, 86, '#1d0a17']] },
    sapphire: { label: 'Sapphire', base: '#030914', blobs: [[16, 16, '#0d2f66'], [86, 18, '#163f7a'], [62, 88, '#1b5591'], [14, 86, '#061631']] },
    opal: { label: 'Opal', base: '#cfd9f2', blobs: [[10, 15, '#f7d6e6'], [85, 10, '#c8e7f5'], [70, 85, '#d9cff7'], [20, 90, '#fde9d4']] },
    aurora: { label: 'Aurora', base: '#0b1026', blobs: [[15, 20, '#1f7a8c'], [80, 15, '#5b2a86'], [60, 80, '#0f9b8e'], [20, 85, '#22305f']] },
    dusk: { label: 'Dusk', base: '#2b1a3d', blobs: [[10, 10, '#ff7e5f'], [90, 20, '#7f53ac'], [50, 90, '#3f2b96'], [10, 80, '#feb47b']] },
    ocean: { label: 'Ocean', base: '#06243a', blobs: [[20, 20, '#0f6e9e'], [85, 25, '#0a9396'], [60, 85, '#005f73'], [10, 90, '#94d2bd']] },
    sakura: { label: 'Sakura', base: '#f9e1ea', blobs: [[15, 15, '#ffc2d4'], [85, 20, '#ffe5ec'], [70, 85, '#f4a6c1'], [20, 85, '#fbd3e9']] },
    forest: { label: 'Forest', base: '#0e1f17', blobs: [[15, 20, '#2d6a4f'], [85, 15, '#1b4332'], [60, 85, '#52b788'], [20, 85, '#081c15']] },
    graphite: { label: 'Graphite', base: '#16181d', blobs: [[15, 15, '#3a3f4b'], [85, 20, '#23262e'], [60, 85, '#4a5060'], [20, 90, '#101216']] },
    sunset: { pro: true, label: 'Sunset', base: '#3b0d2e', blobs: [[10, 15, '#ff6b6b'], [85, 10, '#feca57'], [65, 85, '#ff9ff3'], [20, 90, '#5f27cd']] },
    lagoon: { label: 'Lagoon', base: '#d7f3f1', blobs: [[15, 15, '#a8e6cf'], [85, 20, '#dcedc1'], [65, 85, '#7fd1d8'], [15, 85, '#c3f0ff']] },
    nebula: { pro: true, label: 'Nebula', base: '#0a0418', blobs: [[20, 20, '#6a00f4'], [85, 15, '#db00b6'], [65, 85, '#2d00f7'], [15, 85, '#8900f2']] },
    champagne: { label: 'Champagne', base: '#f4eee4', blobs: [[15, 15, '#e9d8c4'], [85, 15, '#f6e7d8'], [65, 85, '#d9c3a5'], [15, 85, '#fff8ee']] },
    midnight: { label: 'Midnight', base: '#05070f', blobs: [[20, 15, '#1d2b64'], [85, 20, '#0f1c3f'], [60, 85, '#2c3e73'], [15, 85, '#090d1c']] }
  };

  const PATTERNS = { none: 'None', dots: 'Dots', grid: 'Grid', lines: 'Diagonal lines', waves: 'Waves', topo: 'Contours' };

  /** Search providers offered next to the browser's default engine. */
  const PROVIDERS = {
    default: { label: 'Browser default', url: null },
    google: { label: 'Google', url: 'https://www.google.com/search?q=%s' },
    bing: { label: 'Bing', url: 'https://www.bing.com/search?q=%s' },
    duckduckgo: { label: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=%s' },
    brave: { label: 'Brave', url: 'https://search.brave.com/search?q=%s' },
    ecosia: { label: 'Ecosia', url: 'https://www.ecosia.org/search?q=%s' },
    startpage: { label: 'Startpage', url: 'https://www.startpage.com/do/search?q=%s' },
    youtube: { label: 'YouTube', url: 'https://www.youtube.com/results?search_query=%s' },
    github: { label: 'GitHub', url: 'https://github.com/search?q=%s&type=repositories' },
    stackoverflow: { label: 'Stack Overflow', url: 'https://stackoverflow.com/search?q=%s' },
    wikipedia: { label: 'Wikipedia', url: 'https://en.wikipedia.org/w/index.php?search=%s' },
    mdn: { label: 'MDN', url: 'https://developer.mozilla.org/en-US/search?q=%s' }
  };

  const SECTIONS = [
    { id: 'appearance', label: 'Appearance', icon: '◐' },
    { id: 'background', label: 'Background', icon: '▦' },
    { id: 'clock', label: 'Clock & greeting', icon: '◷' },
    { id: 'search', label: 'Search', icon: '⌕' },
    { id: 'folders', label: 'Folders', icon: '▣' },
    { id: 'widgets', label: 'Widgets', icon: '✦' },
    { id: 'layout', label: 'Layout & behaviour', icon: '⊞' },
    { id: 'data', label: 'Data & privacy', icon: '⛁' }
  ];

  const opts = (o) => Object.entries(o).map(([value, x]) => ({ value, label: typeof x === 'string' ? x : x.label }));

  const SCHEMA = [
    // ---------------------------------------------------------------- appearance
    { key: 'preset', section: 'appearance', label: 'Theme preset', type: 'preset', def: 'obsidian', help: 'Applies a coordinated background, tint and accent. You can fine-tune everything afterwards.' },
    { key: 'mode', section: 'appearance', label: 'Colour mode', type: 'segmented', def: 'dark', options: [{ value: 'auto', label: 'Auto' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }] },
    { key: 'accent', section: 'appearance', label: 'Accent colour', type: 'color', def: '#d6b67a' },
    { key: 'glassOpacity', section: 'appearance', label: 'Glass transparency', type: 'range', def: 34, min: 0, max: 90, step: 1, unit: '%', help: '0% is fully clear glass, 90% is nearly solid.' },
    { key: 'glassBlur', section: 'appearance', label: 'Frost (blur)', type: 'range', def: 22, min: 0, max: 48, step: 1, unit: 'px' },
    { key: 'glassSaturation', section: 'appearance', label: 'Glass saturation', type: 'range', def: 160, min: 100, max: 220, step: 5, unit: '%' },
    { key: 'glassTint', section: 'appearance', label: 'Glass tint', type: 'color', def: '#15141c' },
    { key: 'borderGlow', section: 'appearance', label: 'Edge highlight', type: 'toggle', def: true, help: 'A thin light edge that makes glass panels read as glass.' },
    { key: 'borderOpacity', section: 'appearance', label: 'Edge strength', type: 'range', def: 30, min: 0, max: 100, step: 1, unit: '%' },
    { key: 'radius', section: 'appearance', label: 'Corner radius', type: 'range', def: 22, min: 0, max: 36, step: 1, unit: 'px' },
    { key: 'shadow', section: 'appearance', label: 'Depth (shadow)', type: 'segmented', def: '2', options: [{ value: '0', label: 'Flat' }, { value: '1', label: 'Soft' }, { value: '2', label: 'Lifted' }, { value: '3', label: 'Floating' }] },
    { key: 'displayFont', section: 'appearance', label: 'Display typeface', type: 'select', def: 'editorial', options: opts(DISPLAY_FONTS), help: 'Used for the greeting and headings. An editorial serif gives Opaline its signature look.' },
    { key: 'font', section: 'appearance', label: 'Typeface', type: 'select', def: 'system', options: opts(FONTS) },
    { key: 'fontScale', section: 'appearance', label: 'Text size', type: 'range', def: 100, min: 80, max: 130, step: 5, unit: '%' },
    { key: 'textShadow', section: 'appearance', label: 'Text shadow on wallpaper', type: 'toggle', def: true },
    { key: 'density', section: 'appearance', label: 'Density', type: 'segmented', def: 'comfortable', options: [{ value: 'compact', label: 'Compact' }, { value: 'comfortable', label: 'Comfortable' }, { value: 'spacious', label: 'Spacious' }] },
    { key: 'animations', section: 'appearance', label: 'Animations', type: 'toggle', def: true, help: 'Turn off to reduce motion.' },
    { key: 'grain', section: 'appearance', label: 'Film grain', type: 'toggle', def: true },
    { key: 'sheen', section: 'appearance', label: 'Glass sheen', type: 'toggle', def: true, help: 'A soft light sweep across glass panels and a gradient hairline edge.' },
    { key: 'hoverGlow', section: 'appearance', label: 'Colour glow on hover', type: 'toggle', def: true, help: 'Folders glow softly in their own colour when you point at them.' },

    // ---------------------------------------------------------------- background
    { key: 'bgType', section: 'background', label: 'Background', type: 'segmented', def: 'aurora', options: [{ value: 'gradient', label: 'Gradient' }, { value: 'aurora', label: 'Aurora' }, { value: 'solid', label: 'Solid' }, { value: 'image', label: 'Image' }] },
    { key: 'gradient', section: 'background', label: 'Gradient', type: 'gradient', def: 'obsidian', when: (s) => s.bgType === 'gradient' || s.bgType === 'aurora' },
    { key: 'customGradient', section: 'background', label: 'Custom gradient', type: 'toggle', def: false, when: (s) => s.bgType === 'gradient' },
    { key: 'gradA', section: 'background', label: 'Gradient colour A', type: 'color', def: '#a1c4fd', when: (s) => s.bgType === 'gradient' && s.customGradient },
    { key: 'gradB', section: 'background', label: 'Gradient colour B', type: 'color', def: '#c2e9fb', when: (s) => s.bgType === 'gradient' && s.customGradient },
    { key: 'gradAngle', section: 'background', label: 'Gradient angle', type: 'range', def: 135, min: 0, max: 360, step: 5, unit: '°', when: (s) => s.bgType === 'gradient' && s.customGradient },
    { key: 'auroraSpeed', section: 'background', label: 'Aurora speed', type: 'range', def: 25, min: 10, max: 100, step: 5, unit: '%', when: (s) => s.bgType === 'aurora' },
    { key: 'solidColor', section: 'background', label: 'Solid colour', type: 'color', def: '#1e2230', when: (s) => s.bgType === 'solid' },
    { key: 'imageSource', section: 'background', label: 'Image source', type: 'segmented', def: 'upload', options: [{ value: 'upload', label: 'Upload' }, { value: 'url', label: 'Link' }], when: (s) => s.bgType === 'image' },
    { key: 'imageUpload', section: 'background', label: 'Your photo', type: 'image', def: null, pro: true, when: (s) => s.bgType === 'image' && s.imageSource === 'upload', help: 'Stored only on this device, resized to fit your screen.' },
    { key: 'imageUrl', section: 'background', label: 'Image link', type: 'text', def: '', pro: true, placeholder: 'https://…/photo.jpg', when: (s) => s.bgType === 'image' && s.imageSource === 'url' },
    { key: 'imageFit', section: 'background', label: 'Image fit', type: 'segmented', def: 'cover', options: [{ value: 'cover', label: 'Fill' }, { value: 'contain', label: 'Fit' }, { value: 'center', label: 'Centre' }], when: (s) => s.bgType === 'image' },
    { key: 'bgBlur', section: 'background', label: 'Background blur', type: 'range', def: 0, min: 0, max: 40, step: 1, unit: 'px' },
    { key: 'bgDim', section: 'background', label: 'Dim', type: 'range', def: 0, min: 0, max: 80, step: 1, unit: '%' },
    { key: 'bgSaturation', section: 'background', label: 'Colour intensity', type: 'range', def: 100, min: 0, max: 200, step: 5, unit: '%' },
    { key: 'vignette', section: 'background', label: 'Vignette', type: 'toggle', def: true },
    { key: 'pattern', section: 'background', label: 'Pattern overlay', type: 'select', def: 'none', options: opts(PATTERNS) },
    { key: 'parallax', section: 'background', label: 'Parallax with mouse', type: 'toggle', def: false },
    { key: 'dailyRotate', section: 'background', label: 'New gradient every day', type: 'toggle', def: false, when: (s) => s.bgType === 'gradient' || s.bgType === 'aurora' },

    // ---------------------------------------------------------------- clock
    { key: 'showClock', section: 'clock', label: 'Show clock', type: 'toggle', def: true },
    { key: 'clockStyle', section: 'clock', label: 'Clock style', type: 'segmented', def: 'digital', options: [{ value: 'digital', label: 'Digital' }, { value: 'analog', label: 'Analog' }, { value: 'words', label: 'Words' }], when: (s) => s.showClock },
    { key: 'hour24', section: 'clock', label: '24-hour time', type: 'toggle', def: false, when: (s) => s.showClock },
    { key: 'showSeconds', section: 'clock', label: 'Show seconds', type: 'toggle', def: false, when: (s) => s.showClock },
    { key: 'showAmPm', section: 'clock', label: 'Show AM / PM', type: 'toggle', def: true, when: (s) => s.showClock && !s.hour24 },
    { key: 'clockSize', section: 'clock', label: 'Clock size', type: 'range', def: 100, min: 50, max: 200, step: 5, unit: '%', when: (s) => s.showClock },
    { key: 'clockFont', section: 'clock', label: 'Clock typeface', type: 'segmented', def: 'sans', options: [{ value: 'sans', label: 'Fine sans' }, { value: 'display', label: 'Serif' }, { value: 'mono', label: 'Mono' }], when: (s) => s.showClock && s.clockStyle === 'digital' },
    { key: 'clockGradient', section: 'clock', label: 'Gilded clock', type: 'toggle', def: false, pro: true, help: 'Paints the clock digits with a soft metallic gradient in your accent colour.', when: (s) => s.showClock && s.clockStyle !== 'analog' },
    { key: 'clockWeight', section: 'clock', label: 'Clock weight', type: 'segmented', def: '200', options: [{ value: '200', label: 'Thin' }, { value: '300', label: 'Light' }, { value: '500', label: 'Medium' }, { value: '700', label: 'Bold' }], when: (s) => s.showClock && s.clockStyle !== 'analog' },
    { key: 'showDate', section: 'clock', label: 'Show date', type: 'toggle', def: true },
    { key: 'dateFormat', section: 'clock', label: 'Date format', type: 'select', def: 'long', options: [{ value: 'long', label: 'Thursday, 17 December' }, { value: 'medium', label: 'Thu, 17 Dec 2026' }, { value: 'short', label: '17/12/2026' }, { value: 'iso', label: '2026-12-17' }], when: (s) => s.showDate },
    { key: 'showGreeting', section: 'clock', label: 'Show greeting', type: 'toggle', def: true },
    { key: 'userName', section: 'clock', label: 'Your name', type: 'text', def: '', placeholder: 'Used in the greeting', when: (s) => s.showGreeting },
    { key: 'greetingStyle', section: 'clock', label: 'Greeting', type: 'segmented', def: 'time', options: [{ value: 'time', label: 'Time of day' }, { value: 'custom', label: 'Custom text' }], when: (s) => s.showGreeting },
    { key: 'greetingText', section: 'clock', label: 'Custom greeting', type: 'text', def: 'Make it a great day', when: (s) => s.showGreeting && s.greetingStyle === 'custom' },

    // ---------------------------------------------------------------- search
    { key: 'showSearch', section: 'search', label: 'Show search bar', type: 'toggle', def: true },
    { key: 'searchProvider', section: 'search', label: 'Search with', type: 'select', def: 'default', options: opts(PROVIDERS), when: (s) => s.showSearch, help: '"Browser default" uses the search engine chosen in your browser settings.' },
    { key: 'providerChips', section: 'search', label: 'Show engine switcher', type: 'toggle', def: true, when: (s) => s.showSearch },
    { key: 'searchNewTab', section: 'search', label: 'Open results in a new tab', type: 'toggle', def: false, when: (s) => s.showSearch },
    { key: 'bangs', section: 'search', label: 'Shortcuts (!yt, !gh, !w …)', type: 'toggle', def: true, when: (s) => s.showSearch, help: 'Type !yt lofi, !gh spark, !so pandas merge, !w Kafka and more. Press ? in the search box for the full list.' },
    { key: 'calculator', section: 'search', label: 'Instant calculator', type: 'toggle', def: true, when: (s) => s.showSearch, help: 'Type a sum like 1240*1.18 or sqrt(2) and see the answer.' },
    { key: 'conversions', section: 'search', label: 'Unit conversions', type: 'toggle', def: true, when: (s) => s.showSearch, help: '10 km in mi, 72 f to c, 3.5 gb in mb, 90 min to h.' },
    { key: 'siteSuggestions', section: 'search', label: 'Suggest your saved sites', type: 'toggle', def: true, when: (s) => s.showSearch },
    { key: 'searchHistory', section: 'search', label: 'Remember recent searches', type: 'toggle', def: false, when: (s) => s.showSearch, help: 'Kept on this device only.' },
    { key: 'searchStyle', section: 'search', label: 'Search bar shape', type: 'segmented', def: 'pill', options: [{ value: 'pill', label: 'Pill' }, { value: 'rounded', label: 'Rounded' }, { value: 'underline', label: 'Minimal' }], when: (s) => s.showSearch },
    { key: 'searchWidth', section: 'search', label: 'Search bar width', type: 'range', def: 640, min: 360, max: 960, step: 20, unit: 'px', when: (s) => s.showSearch },
    { key: 'searchAutofocus', section: 'search', label: 'Focus the search bar on open', type: 'toggle', def: false, when: (s) => s.showSearch },

    // ---------------------------------------------------------------- folders
    { key: 'showFolders', section: 'folders', label: 'Show favourite folders', type: 'toggle', def: true },
    { key: 'folderLayout', section: 'folders', label: 'Folder layout', type: 'segmented', def: 'grid', options: [{ value: 'grid', label: 'Grid' }, { value: 'masonry', label: 'Masonry' }, { value: 'tabs', label: 'Tabs' }], when: (s) => s.showFolders },
    { key: 'folderColumns', section: 'folders', label: 'Folders per row', type: 'segmented', def: 'auto', options: [{ value: 'auto', label: 'Auto' }, { value: '1', label: '1' }, { value: '2', label: '2' }, { value: '3', label: '3' }, { value: '4', label: '4' }], when: (s) => s.showFolders && s.folderLayout !== 'tabs' },
    { key: 'tileStyle', section: 'folders', label: 'Site style', type: 'segmented', def: 'tiles', options: [{ value: 'tiles', label: 'Tiles' }, { value: 'icons', label: 'Icons' }, { value: 'list', label: 'List' }], when: (s) => s.showFolders },
    { key: 'tileSize', section: 'folders', label: 'Site size', type: 'range', def: 100, min: 70, max: 140, step: 5, unit: '%', when: (s) => s.showFolders },
    { key: 'showLabels', section: 'folders', label: 'Show site names', type: 'toggle', def: true, when: (s) => s.showFolders && s.tileStyle !== 'list' },
    { key: 'favicons', section: 'folders', label: 'Site icons', type: 'segmented', def: 'favicon', options: [{ value: 'favicon', label: 'Website icons' }, { value: 'letter', label: 'Monograms' }], when: (s) => s.showFolders },
    { key: 'folderHeader', section: 'folders', label: 'Folder colour style', type: 'segmented', def: 'gradient', options: [{ value: 'gradient', label: 'Gradient' }, { value: 'solid', label: 'Solid' }, { value: 'accent', label: 'Accent bar' }, { value: 'tinted', label: 'Tinted glass' }], when: (s) => s.showFolders },
    { key: 'openIn', section: 'folders', label: 'Open sites in', type: 'segmented', def: 'same', options: [{ value: 'same', label: 'This tab' }, { value: 'new', label: 'New tab' }, { value: 'background', label: 'Background tab' }], when: (s) => s.showFolders },
    { key: 'showCounts', section: 'folders', label: 'Show site counts', type: 'toggle', def: true, when: (s) => s.showFolders },
    { key: 'folderFilter', section: 'folders', label: 'Folder filter box', type: 'toggle', def: true, when: (s) => s.showFolders },
    { key: 'confirmDelete', section: 'folders', label: 'Ask before deleting a folder', type: 'toggle', def: true, when: (s) => s.showFolders },

    // ---------------------------------------------------------------- widgets
    { key: 'widgetDock', section: 'widgets', label: 'Widget position', type: 'segmented', def: 'right', options: [{ value: 'right', label: 'Right' }, { value: 'left', label: 'Left' }, { value: 'bottom', label: 'Bottom' }] },
    { key: 'wTodo', section: 'widgets', label: 'To-do list', type: 'toggle', def: true },
    { key: 'wNotes', section: 'widgets', label: 'Quick notes', type: 'toggle', def: false },
    { key: 'wPomodoro', section: 'widgets', label: 'Focus timer (Pomodoro)', type: 'toggle', def: true },
    { key: 'pomoWork', section: 'widgets', label: 'Focus length', type: 'range', def: 25, min: 5, max: 90, step: 5, unit: ' min', when: (s) => s.wPomodoro },
    { key: 'pomoBreak', section: 'widgets', label: 'Break length', type: 'range', def: 5, min: 1, max: 30, step: 1, unit: ' min', when: (s) => s.wPomodoro },
    { key: 'pomoSound', section: 'widgets', label: 'Chime when a session ends', type: 'toggle', def: true, when: (s) => s.wPomodoro },
    { key: 'wWeather', section: 'widgets', label: 'Weather', type: 'toggle', def: false, pro: true, help: 'Forecasts from Open-Meteo for the city you choose. Only the city name and its coordinates are sent.' },
    { key: 'weatherUnit', section: 'widgets', label: 'Temperature unit', type: 'segmented', def: 'c', options: [{ value: 'c', label: '°C' }, { value: 'f', label: '°F' }], when: (s) => s.wWeather },
    { key: 'wWorldClock', section: 'widgets', label: 'World clocks', type: 'toggle', def: false, pro: true },
    { key: 'wCalendar', section: 'widgets', label: 'Mini calendar', type: 'toggle', def: true },
    { key: 'weekStart', section: 'widgets', label: 'Week starts on', type: 'segmented', def: '1', options: [{ value: '1', label: 'Monday' }, { value: '0', label: 'Sunday' }], when: (s) => s.wCalendar },
    { key: 'wCountdown', section: 'widgets', label: 'Countdowns', type: 'toggle', def: false, pro: true },
    { key: 'wQuote', section: 'widgets', label: 'Quote of the day', type: 'toggle', def: true },
    { key: 'wTopSites', section: 'widgets', label: 'Most visited', type: 'toggle', def: false, help: 'Asks for permission to read your most visited sites.' },
    { key: 'wRecent', section: 'widgets', label: 'Recently closed tabs', type: 'toggle', def: false, help: 'Asks for permission to read recently closed tabs.' },
    { key: 'bookmarkBar', section: 'widgets', label: 'Bookmarks bar strip', type: 'toggle', def: false, help: 'Shows your bookmarks bar at the top. Asks for bookmark permission.' },

    // ---------------------------------------------------------------- layout
    { key: 'layout', section: 'layout', label: 'Layout', type: 'segmented', def: 'classic', options: [{ value: 'classic', label: 'Classic' }, { value: 'dashboard', label: 'Dashboard' }, { value: 'zen', label: 'Zen' }] },
    { key: 'contentWidth', section: 'layout', label: 'Content width', type: 'range', def: 1280, min: 900, max: 1800, step: 20, unit: 'px' },
    { key: 'verticalAlign', section: 'layout', label: 'Vertical position', type: 'segmented', def: 'top', options: [{ value: 'top', label: 'Top' }, { value: 'center', label: 'Centre' }] },
    { key: 'focusMode', section: 'layout', label: 'Focus mode', type: 'toggle', def: false, help: 'Hides everything except the clock and search. Shortcut: F.' },
    { key: 'autoHide', section: 'layout', label: 'Fade the interface when idle', type: 'toggle', def: false },
    { key: 'autoHideDelay', section: 'layout', label: 'Fade after', type: 'range', def: 8, min: 3, max: 60, step: 1, unit: ' s', when: (s) => s.autoHide },
    { key: 'tabTitle', section: 'layout', label: 'Tab title', type: 'text', def: 'New Tab' },
    { key: 'tabEmoji', section: 'layout', label: 'Tab icon (emoji)', type: 'text', def: '', placeholder: 'e.g. ✨', maxLength: 4 },
    { key: 'shortcuts', section: 'layout', label: 'Keyboard shortcuts', type: 'toggle', def: true, help: '/ search · , settings · F focus · N note · T to-do · A add site · ? help' },
    { key: 'showDock', section: 'layout', label: 'Glass dock', type: 'toggle', def: true, help: 'The floating dock at the bottom: search, add, themes, widgets, focus, command palette and settings.' },
    { key: 'dockHide', section: 'layout', label: 'Dock appears on hover', type: 'toggle', def: false, when: (s) => s.showDock },
    { key: 'palette', section: 'layout', label: 'Command palette (Ctrl+K)', type: 'toggle', def: true, help: 'Type to run any of Opaline’s commands and options: “analog”, “velvet”, “weather”, “new folder”…' },
    { key: 'settingsButton', section: 'layout', label: 'Settings button', type: 'segmented', def: 'corner', options: [{ value: 'corner', label: 'Always' }, { value: 'hover', label: 'On hover' }] },
    { key: 'customCss', section: 'layout', label: 'Custom CSS', type: 'code', def: '', pro: true, help: 'Advanced: CSS added to the page, for example .clock { letter-spacing: 4px }.' },

    // ---------------------------------------------------------------- data
    { key: 'syncEnabled', section: 'data', label: 'Sync with your browser account', type: 'toggle', def: false, help: 'Syncs settings, folders, to-dos and notes through your browser sync (Chrome or Edge). Uploaded photos stay on this device.' },
    { key: 'firstRunDone', section: 'data', label: 'Welcome tour finished', type: 'hidden', def: false }
  ];

  /** Theme presets: a coordinated set of overrides. */
  const PRESETS = {
    obsidian: { label: 'Obsidian', mode: 'dark', bgType: 'aurora', gradient: 'obsidian', accent: '#d6b67a', glassTint: '#15141c', glassOpacity: 34, font: 'system', displayFont: 'editorial', signature: true },
    ivory: { label: 'Ivory', mode: 'light', bgType: 'gradient', gradient: 'ivory', accent: '#9a7748', glassTint: '#fffdf8', glassOpacity: 52, font: 'system', displayFont: 'editorial', signature: true, pro: true },
    velvet: { label: 'Velvet', mode: 'dark', bgType: 'aurora', gradient: 'velvet', accent: '#e9a9c6', glassTint: '#1a0a15', glassOpacity: 30, font: 'system', displayFont: 'didone', signature: true, pro: true },
    sapphire: { label: 'Sapphire', mode: 'dark', bgType: 'aurora', gradient: 'sapphire', accent: '#a9c8ff', glassTint: '#06101f', glassOpacity: 32, font: 'system', displayFont: 'sans', signature: true, pro: true },
    opal: { label: 'Opal', mode: 'light', bgType: 'gradient', gradient: 'opal', accent: '#7c6cf0', glassTint: '#ffffff', glassOpacity: 28, font: 'system' },
    aurora: { label: 'Aurora', mode: 'dark', bgType: 'aurora', gradient: 'aurora', accent: '#4fd1c5', glassTint: '#0e1630', glassOpacity: 24, font: 'geometric' },
    dusk: { label: 'Dusk', mode: 'dark', bgType: 'gradient', gradient: 'dusk', accent: '#ffb38a', glassTint: '#1c0f2b', glassOpacity: 22, font: 'system' },
    ocean: { label: 'Ocean', mode: 'dark', bgType: 'gradient', gradient: 'ocean', accent: '#5fd3e8', glassTint: '#04202f', glassOpacity: 26, font: 'humanist' },
    sakura: { label: 'Sakura', mode: 'light', bgType: 'gradient', gradient: 'sakura', accent: '#e05a8c', glassTint: '#ffffff', glassOpacity: 34, font: 'elegant' },
    forest: { label: 'Forest', mode: 'dark', bgType: 'gradient', gradient: 'forest', accent: '#74c69d', glassTint: '#0b1a12', glassOpacity: 26, font: 'humanist' },
    graphite: { label: 'Graphite', mode: 'dark', bgType: 'gradient', gradient: 'graphite', accent: '#c9a96e', glassTint: '#15171c', glassOpacity: 38, font: 'geometric' },
    nebula: { pro: true, label: 'Nebula', mode: 'dark', bgType: 'aurora', gradient: 'nebula', accent: '#e07bff', glassTint: '#12052a', glassOpacity: 20, font: 'geometric' },
    champagne: { label: 'Champagne', mode: 'light', bgType: 'gradient', gradient: 'champagne', accent: '#a07a4a', glassTint: '#fffaf2', glassOpacity: 40, font: 'elegant' },
    midnight: { label: 'Midnight', mode: 'dark', bgType: 'gradient', gradient: 'midnight', accent: '#8ab4ff', glassTint: '#070b18', glassOpacity: 30, font: 'system' },
    lagoon: { label: 'Lagoon', mode: 'light', bgType: 'gradient', gradient: 'lagoon', accent: '#1a9c8f', glassTint: '#ffffff', glassOpacity: 30, font: 'rounded' },
    sunset: { pro: true, label: 'Sunset', mode: 'dark', bgType: 'aurora', gradient: 'sunset', accent: '#feca57', glassTint: '#2a0a24', glassOpacity: 22, font: 'system' }
  };

  const DEFAULTS = Object.fromEntries(SCHEMA.map((f) => [f.key, f.def]));
  const BY_KEY = Object.fromEntries(SCHEMA.map((f) => [f.key, f]));
  const HEX = /^#[0-9a-f]{6}$/i;

  /** Fill gaps with defaults and coerce every value back into its allowed range. */
  function validate(input) {
    const out = Object.assign({}, DEFAULTS);
    const s = input && typeof input === 'object' ? input : {};
    SCHEMA.forEach((f) => {
      if (!(f.key in s)) return;
      const v = s[f.key];
      switch (f.type) {
        case 'toggle': case 'hidden': out[f.key] = typeof f.def === 'boolean' ? !!v : v; break;
        case 'range': { const n = Number(v); if (Number.isFinite(n)) out[f.key] = Math.min(f.max, Math.max(f.min, Math.round(n / f.step) * f.step)); break; }
        case 'color': if (typeof v === 'string' && HEX.test(v)) out[f.key] = v.toLowerCase(); break;
        case 'segmented': case 'select': if (f.options.some((o) => o.value === String(v))) out[f.key] = String(v); break;
        case 'preset': if (PRESETS[v] || v === 'custom') out[f.key] = v; break;
        case 'gradient': if (GRADIENTS[v]) out[f.key] = v; break;
        case 'text': if (typeof v === 'string') out[f.key] = v.slice(0, f.maxLength || 200); break;
        case 'code': if (typeof v === 'string') out[f.key] = v.slice(0, 20000); break;
        case 'image': out[f.key] = v ? String(v) : null; break;
        default: out[f.key] = v;
      }
    });
    if (out.imageUrl && !/^https:\/\//i.test(out.imageUrl)) out.imageUrl = '';
    if (Number.isFinite(s.updatedAt)) out.updatedAt = s.updatedAt;
    return out;
  }

  function applyPreset(settings, id) {
    const p = PRESETS[id]; if (!p) return validate(settings);
    const o = Object.assign({}, settings, p, { preset: id, customGradient: false });
    delete o.label; delete o.pro; delete o.signature;
    return validate(o);
  }

  /** Text used by the settings search: label, help, section and option labels. */
  function searchText(f) {
    const sec = SECTIONS.find((x) => x.id === f.section);
    return [f.label, f.help || '', sec ? sec.label : '', (f.options || []).map((o) => o.label).join(' ')].join(' ').toLowerCase();
  }
  function findSettings(query) {
    const q = String(query || '').toLowerCase().trim();
    if (!q) return [];
    const words = q.split(/\s+/);
    return SCHEMA.filter((f) => f.type !== 'hidden' && words.every((w) => searchText(f).includes(w)));
  }
  function visible(f, s) { return f.type !== 'hidden' && (!f.when || f.when(s)); }

  const api = { SCHEMA, SECTIONS, DEFAULTS, BY_KEY, PRESETS, GRADIENTS, FONTS, DISPLAY_FONTS, PATTERNS, PROVIDERS, validate, applyPreset, findSettings, visible };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OpalSchema = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
