import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const SRC = join(process.cwd(), 'qa', 'ref', 'life-scripts')
const css2 = readFileSync(join(SRC, 'ReposeLifestyle-CyDo--Vq.css_001.css'), 'utf8')
const css1 = readFileSync(join(SRC, 'index-Dvt1c2aj.css_000.css'), 'utf8')

// split into blocks preserving depth
function blocks(css) {
  const out = []
  let depth = 0
  let cur = ''
  for (let i = 0; i < css.length; i++) {
    cur += css[i]
    if (css[i] === '{') depth++
    if (css[i] === '}') {
      depth--
      if (depth === 0) { out.push(cur); cur = '' }
    }
  }
  return out
}

const keep = (b) => /\.rp-|\.repose-experience|:root|html|body|\.t-micro|\.t-ui|\.t-display/.test(b)
let pick = blocks(css2).filter(keep).join('\n')
pick += '\n' + blocks(css1).filter((b) => /:root/.test(b)).join('\n')

// strip external font references (keep fallbacks)
pick = pick.replace(/@import[^;]+;/g, '')

const liveAmenities = [
  { id: 'zen-garden', name: 'Zen Garden', group: 'Stillness', note: 'Stone paths and planting, away from everything.', photo: 'zen-garden-01' },
  { id: 'yoga-studio', name: 'Yoga Studio', group: 'Stillness', note: 'A room for breath and balance.', photo: 'yoga-01' },
  { id: 'gym', name: 'Modern Well Equipped Gym', group: 'Movement', note: 'Strength and functional training, indoors.', photo: 'gym-01' },
  { id: 'walking-track', name: 'Walking Track', group: 'Movement', note: 'A loop for the beginning or the end of a day.' },
  { id: 'adults-pool', name: 'Adults Swimming Pool', group: 'Water', note: 'An all-weather pool on the podium level.', photo: 'pool-01' },
  { id: 'steam-room', name: 'Steam Room With Personal Lockers', group: 'Stillness', note: 'Warmth, quiet, and somewhere to leave the day.', photo: 'steam-room-01' },
  { id: 'open-terrace', name: 'Open Terrace for Socials', group: 'Together', note: 'A table for friends, and an afternoon that lingers.', photo: 'open-terrace-01' },
  { id: 'jacuzzi', name: 'Jacuzzi', group: 'Water', note: 'A warm corner of the podium.' },
  { id: 'adults-outdoor-gym', name: 'Adults Outdoor Gym', group: 'Movement', note: 'Open-air exercise, in the shade of the planting.' },
  { id: 'kids-play', name: 'Kids Play Area', group: 'Together', note: 'Room for their adventures.' },
  { id: 'pickleball-court', name: 'Pickleball Court', group: 'Movement', note: 'The marked court on the podium.' },
  { id: 'cricket-simulator', name: 'Cricket Simulator', group: 'Movement', note: 'A net and a game, without leaving home.' },
]

const plates = liveAmenities.map((t, n) => `<span class="rp-index-plate" data-plate="${n}" data-amenity="${t.id}"${n === 0 ? ' data-shown' : ''}><div class="ph" style="background:${n % 2 ? '#dcd9cc' : '#e4e1d6'}"></div></span>`).join('\n')
const rows = liveAmenities.map((t, n) => `<li class="rp-index-row" data-row="${n}"><span class="rp-index-num">${String(n + 1).padStart(2, '0')}</span><span class="rp-index-name">${t.name}</span><span class="rp-index-group rp-micro">${t.group}</span><span class="rp-index-note">${t.note}</span></li>`).join('\n')

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>life harness</title>
<style>
* { box-sizing: border-box; }
html { font-size: 16px; }
body { margin: 0; font-family: system-ui, sans-serif; }
${pick}
.ph { position: absolute; inset: 0; }
.rp-index-plate { display: block; }
.spacer { height: 300vh; background: #303329; }
</style>
</head>
<body>
<section id="life" data-chapter="01" class="rp-index" aria-labelledby="life-title">
  <div class="rp-index-head">
    <p class="rp-eyebrow"><span>01</span><i></i>THE AMENITY COLLECTION</p>
    <h1 id="life-title" tabindex="-1" class="rp-index-title">
      <span class="rp-clip"><span>Twelve ways</span></span>
      <span class="rp-clip"><span><em>to spend a day.</em></span></span>
    </h1>
    <p class="rp-index-lead">Everything at Reposé sits on one level, a lift ride from your door.</p>
  </div>
  <div class="rp-index-body">
    <figure class="rp-index-stage" aria-hidden="true">
      ${plates}
    </figure>
    <ol class="rp-index-list">
      ${rows}
    </ol>
  </div>
  <div class="rp-index-foot">
    <span class="rp-micro">Twelve amenities · Podium level</span>
    <button class="rp-text-link"><span>DISCOVER YOUR RHYTHM</span><span aria-hidden="true">↗</span></button>
  </div>
</section>
<div class="spacer"></div>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.12.7/dist/gsap.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.12.7/dist/ScrollTrigger.min.js"></script>
<script>
gsap.registerPlugin(ScrollTrigger);
if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const e = gsap.fromTo('.rp-index-title .rp-clip > span', { yPercent: 112, y: 0 }, { yPercent: 0, y: 0, duration: 1.25, stagger: 0.12, ease: 'power3.out', paused: true });
  requestAnimationFrame(() => e.play());
  gsap.from('.rp-index-lead, .rp-index-foot', { y: 26, opacity: 0, duration: 1, stagger: 0.12, ease: 'power3.out', scrollTrigger: { trigger: '.rp-index-head', start: 'top 80%', once: true } });
}
document.querySelector('.rp-index-list')?.classList.add('is-live');
document.querySelectorAll('.rp-index-row').forEach((row) => {
  const plate = document.querySelector('[data-plate="' + row.dataset.row + '"]');
  ScrollTrigger.create({
    trigger: row,
    start: 'top 62%',
    end: 'bottom 62%',
    onToggle: (n) => {
      row.toggleAttribute('data-active', n.isActive);
      if (n.isActive) document.querySelectorAll('.rp-index-plate').forEach((p) => p.toggleAttribute('data-shown', p === plate));
    },
  });
});
ScrollTrigger.refresh();
</script>
</body>
</html>
`
const out = join(process.cwd(), 'qa', 'ref', 'life-harness.html')
writeFileSync(out, html, 'utf8')
console.log('wrote', out, html.length)
