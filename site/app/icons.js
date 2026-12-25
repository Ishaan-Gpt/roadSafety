// One hand, one flat brush: square ends, no curves a sign painter would not make.
import { s } from './util.js';
const P = {
  play: '<path d="M7 4.2 19.6 12 7 19.8z" fill="currentColor"/>',
  pause: '<path d="M6.4 4.4h4v15.2h-4zM13.8 4.4h4v15.2h-4z" fill="currentColor"/>',
  print: '<path d="M7 9V3.6h8.2L17 5.4V9M7 17H3.8V9h16.4v8H17"/><path d="M7 14.2h10v6.2H7z"/>',
  copy: '<path d="M9 8.6h10.4V20H9z"/><path d="M15 5.4V4H4.6v11.4H6"/>',
  download: '<path d="M12 3.6v11.6M7 10.6l5 5 5-5M4.4 20.4h15.2"/>',
  close: '<path d="m5.4 5.4 13.2 13.2M18.6 5.4 5.4 18.6"/>',
  back: '<path d="M10.4 5 3.8 12l6.6 7M4.2 12h16"/>',
  go: '<path d="M13.6 5l6.6 7-6.6 7M19.8 12h-16"/>',
  tick: '<path d="M4.4 12.8 9.6 18 19.8 6"/>',
  cross: '<path d="m6 6 12 12M18 6 6 18"/>',
  file: '<path d="M6 3.6h8.6L18.4 7.4v13H6z"/><path d="M9 11h6.4M9 14.6h6.4"/>',
  walker: '<circle cx="12.6" cy="4.4" r="2" fill="currentColor" stroke="none"/><path d="M12.2 8.2 11 13.6l3.4 2.6.8 5M11 13.6 9.6 17 6.8 20.6M12 8.6l-3.6 2-.8 3.2M12.6 8.8l2 3 2.8 1"/>',
  cyclist: '<circle cx="6" cy="16.6" r="3.6"/><circle cx="18" cy="16.6" r="3.6"/><circle cx="14.6" cy="4.2" r="1.8" fill="currentColor" stroke="none"/><path d="M12 17v-4l-3-2.6 4-3 2 2.8h3"/>',
  rider: '<circle cx="5.6" cy="17" r="3"/><circle cx="18.6" cy="17" r="3"/><circle cx="11.4" cy="4.4" r="2" fill="currentColor" stroke="none"/><path d="M8.6 17h5.6l2.4-4.6h-6.2L10.8 8l3.6 2.4M16.6 12.4 15.4 9h2.4M10.4 12.4H4.6"/>',
  vehicle: '<path d="M3 6.4h10.6v10H3zM13.6 9.6h4l3.4 3.6v3.2h-7.4z"/><circle cx="7.2" cy="18" r="1.9" fill="var(--icon-bg, none)"/><circle cx="17" cy="18" r="1.9" fill="var(--icon-bg, none)"/>',
};
export function icon(name, size = 22) { const el = s('svg', { viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.9, 'stroke-linecap': 'butt', 'stroke-linejoin': 'miter', 'aria-hidden': 'true', class: `ic ic-${name}` }); el.innerHTML = P[name]; return el; }
export const whoIcon = (r) => { const u = r.users || []; return u.includes('pedestrian') ? 'walker' : u.includes('cyclist') ? 'cyclist' : u.includes('two-wheeler') ? 'rider' : 'vehicle'; };
