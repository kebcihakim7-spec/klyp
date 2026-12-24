import { ScreenId } from './types';

export const SCREEN_HREF: Record<ScreenId, '/' | '/swipe' | '/trash' | '/summary' | '/settings'> = {
  home: '/',
  swipe: '/swipe',
  trash: '/trash',
  summary: '/summary',
  settings: '/settings',
};

export function screenFromPath(pathname: string): ScreenId {
  if (pathname.endsWith('/swipe')) return 'swipe';
  if (pathname.endsWith('/trash')) return 'trash';
  if (pathname.endsWith('/summary')) return 'summary';
  if (pathname.endsWith('/settings')) return 'settings';
  return 'home';
}
