// Render the outdoor scene at display resolution, keeping logical 1280 × 720 controls.
const layer = document.createElement("canvas");
layer.style.zIndex = "1";
layer.hidden = true;
const context = layer.getContext("2d", { alpha: false })!;
const main = document.querySelector("main")!;

function resize() {
  const density = Math.min(
    window.devicePixelRatio || 1,
    2304 / main.clientWidth,
    1440 / main.clientHeight,
  );
  layer.width = Math.round(main.clientWidth * density);
  layer.height = Math.round(main.clientHeight * density);
  context.setTransform(layer.width / 1280, 0, 0, layer.height / 720, 0, 0);
}

export function streetLayer(active: boolean) {
  if (active && !layer.isConnected) {
    main.append(layer);
    resize();
    new ResizeObserver(resize).observe(main);
  }
  if (layer.hidden === active) layer.hidden = !active;
  return context;
}

// World coordinates stay identical to the road mask. Each tile covers 362
// map units plus a 2-unit gutter on each side for subpixel camera movement.
const size = 362,
  gutter = 2;
const tiles = Array.from({ length: 12 }, (_, i) => {
  const image = new Image();
  image.src = "./streets/" + i + ".webp";
  return { image, x: (i % 4) * size, y: Math.floor(i / 4) * size };
});
export function drawStreets(
  left: number,
  top: number,
  zoomX: number,
  zoomY: number,
  overview: HTMLImageElement,
) {
  for (const { image, x, y } of tiles) {
    const dx = x * zoomX - left,
      dy = y * zoomY - top,
      w = size * zoomX,
      h = size * zoomY;
    if (dx >= 1280 || dy >= 720 || dx + w <= 0 || dy + h <= 0) continue;
    if (image.complete && image.naturalWidth) {
      context.drawImage(
        image,
        dx - gutter * zoomX,
        dy - gutter * zoomY,
        (size + 2 * gutter) * zoomX,
        (size + 2 * gutter) * zoomY,
      );
    } else {
      // Slow connection or an interrupted first download.
      context.drawImage(overview, x, y, size, size, dx, dy, w + 1, h + 1);
    }
  }
}
