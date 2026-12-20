import { goods, slots, unlocked } from './kit.js'
export function fitting(s, fit) {
  const key = fit.selected
  const [slot, name, detail, cost, gate] = goods[key]
  const wearing = s.kit[slot] === key
  const available = unlocked(s, key)
  fit.outfit = { ...s.kit, [slot]: key }
  const list = Object.entries(goods)
    .filter(([id, v]) => v[0] === slot)
    .map(([id, [, title, , price]]) => {
      const status =
        s.kit[slot] === id ? 'Worn' : unlocked(s, id) ? 'Owned' : price ? price + ' silver' : 'Earn'
      return `<button data-a="try-${id}" class="clothChoice ${key === id ? 'on' : ''}" aria-pressed="${key === id}"><i class="chip ${id}"></i><span>${title}</span><small>${status}</small></button>`
    })
    .join('')
  const tabs = Object.entries(slots)
    .map(([k, v]) => `<button data-a="try-${s.kit[k]}" class="${slot === k ? 'on' : ''}">${v}</button>`)
    .join('')
  return `<div class="kitTabs">${tabs}</div><div class="rail">${list}</div><p class="cutInfo">${detail} ${!available && gate ? gate + ' to unlock.' : ''}</p>
 <div class="kitActions"><button aria-label="Rotate left" data-a="left">‹</button><button aria-label="Rotate right" data-a="right">›</button><button data-a="zoom">${fit.detail ? 'Full' : 'Detail'}</button><button class="main" data-a="wear" ${wearing || (!available && (gate || s.coins < cost)) ? 'disabled' : ''}>${wearing ? 'Wearing' : available ? 'Wear' : gate ? 'Locked' : s.coins < cost ? 'Need ' + (cost - s.coins) + ' more' : 'Buy · ' + cost}</button></div>`
}
