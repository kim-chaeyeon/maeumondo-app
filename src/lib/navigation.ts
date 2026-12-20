import { router } from 'expo-router';

/** Dismiss the overlay without constructing a second copy of its background. */
export function closeOverlay() {
  if (router.canGoBack()) router.back();
  else router.replace('/home');
}
