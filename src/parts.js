// The parts every screen is built from. A screen says who the player is dealing
// with and what that person offers, one line and one button each, with everything
// else folded away.
import { cargoCut } from './prints.js'
import { eclipse } from './windArt.js'
import { purse } from './silver.js'

export const button = (id, label, primary = false, off = false) =>
  `<button data-a="${id}" class="${primary ? 'main' : ''}"${off ? ' disabled' : ''}>${label}</button>`
export const nightKey = () =>
  `<button class="tideKey" type="button" data-a="flip-tone" aria-label="Switch light and dark modes" title="Switch light and dark modes">${eclipse}</button>`
const cross =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>'
// The head of a page: whose it is, a line under the name, your silver, and Close.
export const sheetHead = (title, sub, silver) =>
  `<header><div><h2>${title}</h2><p>${sub}</p></div>${purse(silver)}${nightKey()}<button type="button" class="round" data-a="close" aria-label="Close">${cross}</button></header>`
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
