// Keep just the current neighbourhood in memory. The extra margin lets us
// walk or turn without rebuilding the sheet at every change of camera.
// `fine` is how many dots each pace gets on the full chart, so that edges stay sharp.
export function mapSheet(paint, fine = 1) {
  let saved
  return (ctx, key, s, radius, full) => {
    if (
      !saved ||
      key !== saved.key ||
      (radius
        ? Math.abs(s.x - saved.cx) + radius > saved.width / 2 ||
          Math.abs(s.z - saved.cz) + radius > saved.height / 2
        : !saved.full)
    ) {
      let [x, z, width, height] = full
      if (radius) {
        // Snap to the full chart's grid so the coast doesn't shift on a redraw.
        const pad = Math.ceil((radius + 48) / 2) * 2
        x += Math.floor((s.x - x) / 2) * 2 - pad
        z += Math.floor((s.z - z) / 2) * 2 - pad
        width = height = pad * 2
      }
      const sheet = document.createElement('canvas')
      const dots = radius ? 1 : fine
      sheet.width = width * dots
      sheet.height = height * dots
      const c = sheet.getContext('2d')
      c.scale(dots, dots)
      paint(c, key, x, z, width, height, dots)
      saved = { key, sheet, x, z, width, height, cx: x + width / 2, cz: z + height / 2, full: !radius }
    }
    ctx.drawImage(saved.sheet, saved.x, saved.z, saved.width, saved.height)
  }
}
