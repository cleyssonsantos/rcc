export type Zoom = 0 | 1 | 2;
export const ZOOM_CLASS: Record<Zoom, string> = {
  0: 'text-sm md:text-base',
  1: 'text-base md:text-lg',
  2: 'text-lg md:text-xl',
};
export const ZOOM_LABEL: Record<Zoom, string> = { 0: '100%', 1: '125%', 2: '150%' };
