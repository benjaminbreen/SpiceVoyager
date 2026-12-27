// The same house marks are drawn in ink and attached to the bales in 3D.
const strokes = {
  share: [
    [
      [4, 5],
      [20, 19],
    ],
    [
      [20, 5],
      [4, 19],
    ],
    [
      [12, 1],
      [12, 23],
    ],
  ],
  buy: [
    [
      [4, 4],
      [12, 10],
      [20, 4],
    ],
    [
      [12, 10],
      [12, 22],
    ],
    [
      [6, 20],
      [12, 15],
      [18, 20],
    ],
  ],
  carry: [
    [
      [12, 2],
      [21, 8],
      [12, 14],
      [3, 8],
      [12, 2],
    ],
    [
      [12, 14],
      [12, 23],
    ],
  ],
}
export const ownerKind = (lot) => (lot.share ? 'share' : lot.hire || lot.owner ? 'carry' : 'buy')
export const ownerStrokes = (kind) => strokes[kind] || strokes.carry
export const mark = (kind) => {
  const d = ownerStrokes(kind)
    .map((line) => 'M' + line.join('L'))
    .join('')
  return (
    '<svg class="ownerMark" aria-hidden="true" width="18" height="19" viewBox="0 0 24 24"><path d="' +
    d +
    '" stroke="currentColor" fill="none" stroke-width="2.1"/></svg>'
  )
}
