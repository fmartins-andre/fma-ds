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

/** WCAG contrast ratio of two colors, as `resolveColor` returns them (opaque colors). */
export function contrastRatio(a: string, b: string) {
  const luminance = (color: string) => {
    const [r = 0, g = 0, b = 0] = resolveColor(color).split(",").map(Number);
    const lin = (c: number) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  };
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return ((hi ?? 0) + 0.05) / ((lo ?? 0) + 0.05);
}

/** A color variable as `element` sees it, resolved by painting it on a probe inside it. */
export function colorVar(element: Element, name: string) {
  const probe = document.createElement("span");
  probe.style.backgroundColor = `var(${name})`;
  element.append(probe);
  const color = getComputedStyle(probe).backgroundColor;
  probe.remove();
  return color;
}
