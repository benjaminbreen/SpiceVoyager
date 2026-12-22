// The parts every screen is built from. See DESIGN.md, rules 6 and 7: a screen
// says who the player is dealing with and what that person offers, one line
// and one button each, with everything else folded away.
import { cargoCut } from './prints.js'

export const button = (id, label, primary = false) =>
  `<button data-a="${id}" class="${primary ? 'main' : ''}">${label}</button>`
export const note = (text) => '<p class="caption">' + text + '</p>'
// Rules, terms and background the player did not ask for.
export const fold = (title, body) =>
  '<details class="more"><summary>' + title + '</summary>' + body + '</details>'
// A titled group of rows. An empty group is left out.
export const group = (title, rows, hint = '') =>
  rows ? '<div class="tag">' + title + '</div>' + (hint ? note(hint) : '') + rows : ''
// One thing on offer: what it is, one line about it, and at most one button.
// `art` is a cargo drawing number, ready markup, or nothing.
export const row = (name, line, act = '', art = null) =>
  '<div class="cargoLine">' +
  (art == null ? '' : typeof art === 'number' ? cargoCut(art) : art) +
  '<div><b>' +
  name +
  '</b><small>' +
  line +
  '</small></div>' +
  act +
  '</div>'
export const silver = (n) => n + ' silver'
export const signed = (n) => (n >= 0 ? '+' + n : '−' + Math.abs(n))
