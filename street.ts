// The street is the only scene that magnifies a small, moving part of a painting.
// Draw it directly at display resolution, keeping the logical 1280 × 720 controls.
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

// Cache the 2× sampling pass once. Sharpen luminance along ink edges with a
// bounded local correction, leaving flat colours and the original map intact.
// Overlap the strips by two rows to keep the kernel continuous across borders.
export function streetTexture(source: HTMLImageElement) {
  const texture = document.createElement("canvas");
  const w = (texture.width = source.naturalWidth * 2),
    h = (texture.height = source.naturalHeight * 2);
  const ctx = texture.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, w, h);
  const strip = 128;
  let row = 2;
  const light = new Uint8Array(w * (strip + 4));
  let overlap: ImageData | undefined;
  const run = () => {
    const rows = Math.min(strip, h - row - 2);
    const block = ctx.getImageData(0, row - 2, w, rows + 4);
    if (overlap) block.data.set(overlap.data);
    overlap = ctx.getImageData(0, row + rows - 2, w, 2);
    const pixels = block.data;

    for (let i = 0; i < pixels.length / 4; i++) {
      const j = i * 4;
      light[i] = (pixels[j] * 3 + pixels[j + 1] * 6 + pixels[j + 2]) / 10;
    }
    for (let y = 2; y < rows + 2; y++)
      for (let x = 2; x < w - 2; x++) {
        const i = y * w + x,
          j = i * 4;
        const l = light[i - 2],
          r = light[i + 2],
          u = light[i - 2 * w],
          d = light[i + 2 * w];
        const center = light[i];
        const edge = center - (l + r + u + d) * 0.25;
        // A steep slope through the middle of a colour transition should
        // stay smooth. Increase contrast on its shoulders without halos.
        const low = Math.min(l, r, u, d, center),
          high = Math.max(l, r, u, d, center);
        const range = high - low;
        const bias = (center - (low + high) * 0.5) / (range + 8);
        const detail = edge * 1.35 + bias * Math.min(40, range) * 1.5;
        const delta = Math.max(
          -48,
          low - center - 4,
          Math.min(48, high - center + 4, detail),
        );
        pixels[j] += delta;
        pixels[j + 1] += delta;
        pixels[j + 2] += delta;
      }
    ctx.putImageData(block, 0, row - 2, 0, 2, w, rows);
    row += rows;
    if (row < h - 2) requestAnimationFrame(run);
  };
  run();
  return texture;
}
