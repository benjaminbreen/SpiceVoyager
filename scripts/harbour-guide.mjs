import { province } from '../src/neighbours.js'
import { writeFile } from 'node:fs/promises'
import { entries, foreign } from '../src/gazetteer.js'
const guide = [...entries].sort((a, b) => a.lon - b.lon)
const slots = guide
  .map(
    ({ slug, id, name, note, sub, landmark, rule }, j) => `
<article>
 <header><small>${String(j + 1).padStart(2, '0')} &nbsp; / &nbsp; ${sub}</small><h2>${name}</h2></header>
 <a href="${slug}-overview.jpg" class="plate"><img width="1280" height="760" loading="lazy" alt="In-game view of ${name}" src="${slug}-overview.jpg"></a>
 <nav>${(id < 3 ? ['overview', 'entry'] : ['overview', 'approach', 'quay', 'street', 'portrait', 'shop', 'land', 'inland']).map((key, k) => `<button data-pic="${key === 'portrait' || key === 'street' ? '../residents/' : k > 4 ? '../workshops/' : ''}${slug}-${key}.jpg"  aria-pressed="${k === 0}">${key === 'land' ? 'Country' : key === 'inland' ? 'Workshop' : key[0].toUpperCase() + key.slice(1)}</button>`).join('')}</nav>
 <p>${note}</p>
 <small>${rule} &nbsp; · &nbsp; ${landmark}</small>
 <a class="play" href="http://127.0.0.1:5178/?port=${slug}&amp;lookout">Visit ${name} ↗</a>
 ${id < 3 ? '' : `<a class="play" href="http://127.0.0.1:5178/?port=${slug}&amp;stall=1">Meet ${foreign(id).contacts[1][0]} ↗</a><a class="play" href="http://127.0.0.1:5178/?port=${slug}&amp;visit=5">${province(id).name} · ${province(id).people[3].place} ↗</a>`}
</article>`,
  )
  .join('')
await writeFile(
  'playtests/harbours/index.html',
  `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Monsoon / Ports of call</title>
<style>
@font-face{font-family:News;src:url("../../public/art/newsreader.woff2")}
@font-face{font-family:Letter;src:url("../../public/art/archivo-latin-standard-normal.woff2")}
*{box-sizing:border-box}
body{margin:0;background:#f5efdf;color:#112f2e;font:18px/1.38 News,Georgia,serif}
body>header,main,footer{width:min(92%,1410px);margin:auto}
body>header{padding:3.5em 0 2em;display:flex;justify-content:space-between;align-items:end;gap:2em;flex-wrap:wrap}
h1,h2{font-weight:520;line-height:1;letter-spacing:-.045em;margin:.29em 0 0}
h1{font-size:clamp(44px,7vw,115px)}h2{font-size:clamp(30px,3.2vw,59px)}
small,.play,button{font:600 12px/1.4 Letter,sans-serif}
small{color:#814336;letter-spacing:.06em;text-transform:uppercase}
body>header p{max-width:36ch;margin:0}
main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2.8em 2.1em}
article{border-top:2px solid;display:flex;flex-direction:column;gap:.78em;padding-top:.84em}
article p{margin:0}
article small{display:block}
img{width:100%;height:auto;display:block}
a{color:inherit;text-underline-offset:.21em}
.play{margin-top:auto;font-size:1em;align-self:flex-start}
nav{display:flex;gap:.75em;flex-wrap:wrap}
button{background:none;color:inherit;border:none;padding:.6em .8em;cursor:pointer;font-size:14px}
button[aria-pressed=true]{background:#163a36;color:#fffaea}
a:hover,button:hover{color:#b74a35}
footer{margin:3em auto;border-top:1px solid;padding-top:1em}
@media(max-width:780px){main{grid-template-columns:1fr}nav{gap:.2em}button{padding:.5em;font-size:13px}body>header{padding-top:1.6em;gap:1em}}
</style>
<header><div><small>Monsoon &nbsp; / &nbsp; Indian Ocean &nbsp; / &nbsp; 1679</small><h1>Ports of call</h1></div>
<p>These are in-game views. Click an image for full size. Visit a port without saving, or <a href="http://127.0.0.1:5178/?atlas">begin a voyage</a> on the local server.</p></header>
<main>${slots}</main>
<footer>Districts are compressed. Shopkeepers, prices and individual addresses are fictional. <a href="../../PORTS.md">Historical references</a></footer>
<script>
document.addEventListener('click',event=>{
 const button=event.target.closest('button')
 if(!button)return
 const area=button.closest('article')
 for(const b of area.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b===button))
 area.querySelector('.plate').href=area.querySelector('img').src=button.dataset.pic
})
</script>
</html>`,
)
