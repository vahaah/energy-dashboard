/** Shared MapLibre constructor options for smoother mobile painting. */
export function gridMapPerformanceOptions(): {
  canvasContextAttributes: {
    antialias: false;
    preserveDrawingBuffer: false;
    powerPreference: "high-performance";
  };
  maxTileCacheSize: number;
  pixelRatio: number;
  refreshExpiredTiles: false;
  renderWorldCopies: false;
  cancelPendingTileRequestsWhileZooming: true;
  validateStyle: false;
  fadeDuration: 300;
} {
  const width = typeof window === "undefined" ? 1280 : window.innerWidth;
  const ratio = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1;
  const mobile = width < 768;
  return {
    canvasContextAttributes: {
      antialias: false,
      preserveDrawingBuffer: false,
      powerPreference: "high-performance",
    },
    maxTileCacheSize: mobile ? 40 : 80,
    pixelRatio: Math.max(1, Math.min(ratio, mobile ? 1.5 : 2)),
    refreshExpiredTiles: false,
    renderWorldCopies: false,
    cancelPendingTileRequestsWhileZooming: true,
    validateStyle: false,
    fadeDuration: 300,
  };
}
