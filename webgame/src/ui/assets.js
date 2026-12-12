const icons = import.meta.glob('../assets/icons/*.webp', { eager: true, import: 'default' });
const frames = import.meta.glob('../assets/frames/*.webp', { eager: true, import: 'default' });
const pick = (m, n) => m[Object.keys(m).find((k) => k.endsWith('/' + n + '.webp'))];
export const icon = (n) => pick(icons, n);
export const frame = (kind) => pick(frames, 'frame_' + kind);
export const back = (kind) => pick(frames, 'back_' + kind);
export const THEME_ICON = { Dok: 'dok', Ops: 'ops', Keu: 'keu', Pol: 'pol' };
