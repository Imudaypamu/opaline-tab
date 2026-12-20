/* Opaline: Basic / Premium plan. © 2026 Imudaypamu · https://github.com/Imudaypamu/opaline-tab */
(function (root) {
  'use strict';
  const TIERS = {
    id: 'opaline-tab',
    name: 'Opaline',
    author: 'Imudaypamu',
    source: 'https://github.com/Imudaypamu/opaline-tab',
    folderLimit: 8,
    basic: [
      'Obsidian signature theme plus 10 classic themes',
      'Colourful folders with the sites shown below (up to 8 folders)',
      'Digital, analog and words clocks with editorial typography',
      'Search with !bangs, calculator and unit conversions',
      'To-do, focus timer, calendar, notes, quotes, most visited, recently closed',
      'Glass dock, theme gallery and ⌘K command palette',
      'Every glass, background, layout and behaviour option'
    ],
    premium: [
      { id: 'signature', label: 'Signature themes', detail: 'Ivory, Velvet and Sapphire, plus Nebula and Sunset auroras' },
      { id: 'wallpaper', label: 'Your own wallpaper', detail: 'Upload a photo or use an image link, with blur, dim and fit' },
      { id: 'widgets', label: 'World widgets', detail: 'Weather with a 5-day forecast, world clocks and countdowns' },
      { id: 'folders', label: 'Unlimited folders', detail: 'Basic includes 8 folders; Premium has no limit' },
      { id: 'gilded', label: 'Gilded clock', detail: 'Metallic gradient digits in your accent colour' },
      { id: 'css', label: 'Custom CSS', detail: 'Make any detail exactly yours' }
    ]
  };
  const PRO_GRADIENTS = ['ivory', 'velvet', 'sapphire', 'nebula', 'sunset'];
  /** Which Premium feature a settings change needs, or '' when it is Basic. */
  function proFeatureFor(patch, presets) {
    const p = patch || {};
    if (p.preset && presets && presets[p.preset] && presets[p.preset].pro) return 'signature';
    if (p.gradient && PRO_GRADIENTS.includes(p.gradient) && !p.preset) return 'signature';
    if (p.bgType === 'image' || p.imageUpload || p.imageUrl) return 'wallpaper';
    if (p.wWeather === true || p.wWorldClock === true || p.wCountdown === true) return 'widgets';
    if (p.clockGradient === true) return 'gilded';
    if (typeof p.customCss === 'string' && p.customCss.trim()) return 'css';
    return '';
  }
  /** Settings with Premium-only values switched back to Basic ones (used when Premium is not active). */
  function basicOnly(s, defaults, presets) {
    const o = Object.assign({}, s);
    if (presets[o.preset] && presets[o.preset].pro) { Object.assign(o, presets.obsidian); delete o.label; delete o.pro; delete o.signature; o.preset = 'obsidian'; }
    if (o.bgType === 'image') o.bgType = defaults.bgType;
    if (PRO_GRADIENTS.includes(o.gradient)) o.gradient = defaults.gradient;
    ['wWeather', 'wWorldClock', 'wCountdown', 'clockGradient'].forEach((k) => { o[k] = false; });
    o.customCss = '';
    return o;
  }
  const api = { TIERS, PRO_GRADIENTS, proFeatureFor, basicOnly };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OpalTiers = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
