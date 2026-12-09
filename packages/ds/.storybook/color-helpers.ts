/** Test helpers for the spotlight stories (not published). */

/** Computed colors keep the color space of a `color-mix`, so compare them as rendered pixels. */
export function resolveColor(color: string) {
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) throw new Error();
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  return ctx.getImageData(0, 0, 1, 1).data.join(",");
}

/** The fill gradients paint nothing: every color stop has alpha 0 (or there is no image). */
export function isTransparentImage(image: string) {
  const colors = image.match(/(oklab|oklch|rgba?|color)\([^)]*\)/g) ?? [];
  return colors.every((color) => /\/ 0\)$/.test(color));
}
