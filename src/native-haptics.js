/** Native-only adapter for Capacitor 8's generated plugin proxy.
 * JSExport on iOS/Android installs Plugins.Haptics before the web app runs.
 * Keep this boundary isolated: the web game has no native npm dependency and
 * unsupported browsers/devices remain silent. Recheck on Capacitor upgrades.
 */
export function createNativeHaptics({
  getCapacitor = () => globalThis.Capacitor,
  isVisible = () => typeof document !== 'undefined' && !document.hidden,
} = {}) {
  function invoke(method, options) {
    try {
      const cap = getCapacitor();
      if (!isVisible() || cap?.isNativePlatform?.() !== true ||
          !['ios', 'android'].includes(cap.getPlatform?.()) ||
          cap.isPluginAvailable?.('Haptics') !== true) return;
      const plugin = cap.Plugins?.Haptics;
      if (typeof plugin?.[method] !== 'function') return;
      // Never wait for native feedback in the simulation or retry it later.
      Promise.resolve(plugin[method](options)).catch(() => {});
    } catch { /* A missing/failed bridge must not interrupt driving. */ }
  }
  return Object.freeze({
    impact(style) {
      if (style === 'LIGHT' || style === 'MEDIUM') invoke('impact', { style });
    },
    success() { invoke('notification', { type: 'SUCCESS' }); },
  });
}
