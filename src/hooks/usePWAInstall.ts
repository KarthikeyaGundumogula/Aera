/**
 * @fileoverview usePWAInstall — Hook to detect and manage Progressive Web App (PWA) installation
 *              status across different platforms (Android/Desktop vs. iOS).
 *
 * @module hooks/usePWAInstall
 *
 * @why Centralizes the browser's `beforeinstallprompt` event handling and manages
 *      the lifecycle state (`isInstallable`, `isInstalled`). This prevents UI confusion
 *      by providing a single source of truth on whether the app is installable/installed.
 *
 * @how Detects standalone mode to check for existing installation. Listens to
 *      `beforeinstallprompt` to capture the deferred prompt event. Specifically checks
 *      for iOS devices to differentiate between native/web installation prompts.
 *
 * @connections Used by application entry points (e.g., RootLayout) to conditionally
 *      display the "Install App" prompt button. Relies on browser events (`beforeinstallprompt`,
 *      `appinstalled`).
 */
/**
 * @fileoverview usePWAInstall — Hook to detect and manage Progressive Web App (PWA) installation
 *              status across different platforms (Android/Desktop vs. iOS).
 *
 * @module hooks/usePWAInstall
 *
 * @why Centralizes the browser's `beforeinstallprompt` event handling and manages
 *      the lifecycle state (`isInstallable`, `isInstalled`). This prevents UI confusion
 *      by providing a single source of truth on whether the app is installable/installed.
 *
 * @how Detects standalone mode to check for existing installation. Listens to
 *      `beforeinstallprompt` to capture the deferred prompt event. Specifically checks
 *      for iOS devices to differentiate between native/web installation prompts.
 *
 * @connections Used by application entry points (e.g., RootLayout) to conditionally
 *      display the "Install App" prompt button. Relies on browser events (`beforeinstallprompt`,
 *      `appinstalled`).
 */
import { useState, useEffect } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  /**
   * Manages the PWA installation state and detects installable prompts.
   *
   * @returns An object containing the following properties:
   *   - `isInstallable`: `true` if the browser has emitted a `beforeinstallprompt` event
   *     and the device is not already iOS (iOS is handled separately).
   *   - `isInstalled`: `true` if the app is running in standalone mode (already installed).
   *   - `isIOS`: `true` if the user agent indicates an iPhone/iPad/iPod.
   *   - `installApp`: Async function to trigger the native install prompt.
   *   - `hasNativePrompt`: `true` if a deferred `beforeinstallprompt` event is cached.
   *
   * @why Provides a normalized cross-platform signal for PWA installation, handling
   *      both Android/Desktop and iOS contexts so the UI can render a consistent
   *      "Install" button regardless of device.
   *
   * @how Sets up event listeners for `beforeinstallprompt` and `appinstalled` to track
   *      the installation lifecycle. Uses `window.matchMedia('(display-mode: standalone)')`
   *      to detect if already installed. iOS does not support the standard deferred prompt,
   *      so `isInstallable` is forced to `true` on iOS devices.
   */
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstallable, setIsInstallable] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    // Check if app is running in standalone mode (already installed)
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as any).standalone === true;

    setIsInstalled(isStandalone);

    // Detect iOS
    const userAgent = window.navigator.userAgent.toLowerCase();
    const iosDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIOS(iosDevice);

    if (iosDevice && !isStandalone) {
      setIsInstallable(true);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setIsInstallable(true);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setIsInstallable(false);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  /**
   * Triggers the native PWA installation prompt if available.
   *
   * @returns `true` if the user accepted the installation prompt, `false` otherwise.
   *
   * @why Calls the cached `beforeinstallprompt` event to show the browser's native
   *      install UI. Returns whether the user accepted to allow the caller to
   *      update the UI accordingly.
   *
   * @how Awaits the prompt result. Clears deferred prompt on success or error.
   */
  const installApp = async () => {
    if (!deferredPrompt) return false;

    try {
      await deferredPrompt.prompt();
      const choiceResult = await deferredPrompt.userChoice;

      if (choiceResult.outcome === 'accepted') {
        setIsInstalled(true);
        setIsInstallable(false);
        setDeferredPrompt(null);
        return true;
      }
    } catch (err) {
      console.error('Error during PWA installation:', err);
    }

    return false;
  };

  /**
   * Returns the current PWA installation state and controls.
   *
   * @returns Object with `isInstallable`, `isInstalled`, `isIOS`, `installApp`, and `hasNativePrompt`.
   *
   * @why Provides the final normalized state to consumers, hiding internal details
   *      like the deferred prompt event.
   *
   * @how Aggregates state values and the `installApp` handler into a single return object.
   */
  return {
    isInstallable,
    isInstalled,
    isIOS,
    installApp,
    hasNativePrompt: !!deferredPrompt,
  };
}
