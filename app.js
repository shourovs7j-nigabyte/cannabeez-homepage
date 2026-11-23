const brands = [
  { name: 'Maggi', category: 'Seasoning sauces', filter: 'Pantry', shape: 'sauce', color: '#efac64', rgb: '239, 172, 100' },
  { name: 'Bertolli', category: 'Olive oil', filter: 'Pantry', shape: 'oil', color: '#c9c284', rgb: '201, 194, 132' },
  { name: 'Kikkoman', category: 'Soy sauce', filter: 'Pantry', shape: 'soy', color: '#e38f77', rgb: '227, 143, 119' },
  { name: 'Hershey’s', category: 'Chocolate syrup', filter: 'Sweets & Baking', shape: 'syrup', color: '#d69b84', rgb: '214, 155, 132' },
  { name: 'Foster Clark’s', category: 'Custard powder', filter: 'Sweets & Baking', shape: 'tin', color: '#9cbad8', rgb: '156, 186, 216' },
  { name: 'Gatorade', category: 'Sports drinks', filter: 'Drinks', shape: 'sport', color: '#90c8ed', rgb: '144, 200, 237' },
];

const catalog = [
  ...brands.map(({ category, shape, filter }) => ({ name: category, shape, filter })),
  { name: 'Mushrooms', shape: 'jar', filter: 'Pantry' },
  { name: 'Chocolate', shape: 'bar', filter: 'Sweets & Baking' },
  { name: 'Kitchen tools', shape: 'tool', filter: 'Kitchen' },
];

const asset = name => window.beDeshiAssets?.[name] ?? '' + name;
const packageAsset = shape => asset('model-' + shape + '.webp');
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const wrap = index => (index + brands.length) % brands.length;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const motion = window.Motion;
const status = document.querySelector('#status');

const experience = document.querySelector('#brands');
const stage = document.querySelector('#stage');
const intro = document.querySelector('#brand-intro');
const lineup = document.querySelector('#lineup-view');
const copy = document.querySelector('#brand-copy');
const title = document.querySelector('#hero-brand');
const category = document.querySelector('#hero-category');
const range = document.querySelector('#brand-range');
const previous = document.querySelector('#previous-brand');
const next = document.querySelector('#next-brand');
const explore = document.querySelector('#scroll-explore');
const scrollBar = document.querySelector('.scroll-indicator span');
const fallbackRow = [...stage.querySelectorAll('.fallback-bottles .package-model')];
const fallbackLineup = stage.querySelector('.fallback-lineup');
const lastBrand = brands.length - 1;

const lineupSpring = motion?.springValue(0, { stiffness: 165, damping: 30, mass: .9, restDelta: .001 });
const ring = motion?.springValue(0, { stiffness: 154, damping: 24, mass: .85, restDelta: .001 });
const lookX = motion?.springValue(0, { stiffness: 119, damping: 25 });
const lookY = motion?.springValue(0, { stiffness: 119, damping: 25 });
let stageStart = 0;
let brandTravel = 1;
let lineupTravel = 1;
let position = 0;
let lineupProgress = 0;
let active = -1;
let controlIndex = -1;
let frame = 0;
let copyAnimation;
let renderer;
let loadingRenderer = false;
let rendererFailed = false;

function readStage() {
  return {
    lineup: lineupSpring?.get() ?? lineupProgress,
    rotation: ring?.get() ?? position,
    selected: Math.max(0, active),
    lookX: lookX?.get() ?? 0,
    lookY: lookY?.get() ?? 0,
  };
}

function packageImage(shape, lazy = false) {
  const model = new Image();
  model.className = 'package-model';
  model.dataset.shape = shape;
  model.alt = '';
  model.decoding = 'async';
  if (lazy) model.loading = 'lazy';
  model.src = packageAsset(shape);
  return model;
}

function brandControl(brand, index, className, parent) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.textContent = brand.name;
  button.addEventListener('click', () => goToBrand(index));
  parent.append(button);
  return button;
}

const brandList = document.querySelector('#brand-list');
const lineupGrid = document.querySelector('#lineup-grid');
const brandButtons = brands.map((brand, index) => brandControl(brand, index, 'brand-option', brandList));
const lineupButtons = brands.map((brand, index) => {
  const model = document.createElement('div');
  model.className = 'fallback-bottle';
  model.append(packageImage(brand.shape));
  fallbackLineup.append(model);
  const button = brandControl(brand, index, 'lineup-picker', lineupGrid);
  button.style.setProperty('--swatch', brand.color);
  return button;
});

const sound = document.querySelector('#sound');
const soundLabel = document.querySelector('#sound-label');
const audio = new Audio(asset('bottle-reveal.mp3'));
audio.preload = 'none';
audio.volume = .42;
let soundEnabled = false;

function playReveal() {
  if (!soundEnabled || document.hidden) return;
  audio.currentTime = 0;
  audio.play().catch(() => {});
}

sound.addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  sound.setAttribute('aria-pressed', String(soundEnabled));
  sound.setAttribute('aria-label', soundEnabled ? 'Turn off reveal sounds' : 'Turn on reveal sounds');
  sound.dataset.audioState = soundEnabled ? 'enabled' : 'muted';
  soundLabel.textContent = soundEnabled ? 'SOUND ON' : 'SOUND OFF';
  if (soundEnabled) playReveal();
  else audio.pause();
});

function showBrand(index) {
  const initial = active === -1;
  active = index;
  const brand = brands[index];
  stage.dataset.brand = brand.shape;
  title.textContent = brand.name;
  title.classList.toggle('long-flavor', brand.name.length > 10);
  category.textContent = brand.category;
  document.documentElement.style.setProperty('--accent', brand.color);
  document.documentElement.style.setProperty('--rgb', brand.rgb);
  brandButtons.forEach((button, i) => {
    if (i === index) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  });
  lineupButtons.forEach((button, i) => button.classList.toggle('is-current', i === index));
  fallbackRow.forEach((model, i) => {
    const shape = brands[wrap(index + i - 1)].shape;
    if (model.dataset.shape === shape) return;
    model.dataset.shape = shape;
    model.src = packageAsset(shape);
  });
  explore.firstElementChild.textContent = index === lastBrand ? 'See the brand lineup' : 'Scroll to explore';
  if (!initial && !reducedMotion.matches) {
    copyAnimation?.cancel();
    copyAnimation = copy.animate(
      [{ opacity: .55, translate: '0 8px' }, { opacity: 1, translate: '0 0' }],
      { duration: 270, easing: 'ease-out' },
    );
  }
  if (!initial && window.scrollY < stageStart + brandTravel + lineupTravel + 2) playReveal();
}

function changeMotion(value, spring) {
  if (reducedMotion.matches) spring?.jump(value);
  else if (spring?.get() !== value) spring?.set(value);
}

function syncBrand(rotation) {
  const index = clamp(Math.round(rotation), 0, lastBrand);
  if (index !== active) showBrand(index);
}

function syncControls(index) {
  if (controlIndex === index) return;
  controlIndex = index;
  range.value = String(index);
  range.setAttribute('aria-valuetext', brands[index].name);
  previous.disabled = index === 0;
  next.disabled = index === lastBrand;
}

function syncLineup(amount) {
  const isLineup = amount > .85;
  if (intro.hidden === isLineup) return;
  stage.dataset.scene = isLineup ? 'lineup' : 'overview';
  intro.hidden = isLineup;
  lineup.hidden = !isLineup;
}

function updateScroll() {
  frame = 0;
  const y = window.scrollY;
  const distance = y - stageStart;
  const nextPosition = clamp(distance / brandTravel, 0, 1) * lastBrand;
  const closing = clamp((distance - brandTravel) / lineupTravel, 0, 1);
  if (nextPosition !== position) {
    position = nextPosition;
    changeMotion(position, ring);
    if (!ring || reducedMotion.matches) syncBrand(position);
    syncControls(Math.round(position));
  }
  if (closing !== lineupProgress) {
    lineupProgress = closing;
    changeMotion(lineupProgress, lineupSpring);
    if (!lineupSpring || reducedMotion.matches) syncLineup(lineupProgress);
  }
  const reveal = clamp(position / .85, 0, 1);
  const open = reveal * reveal * (3 - 2 * reveal);
  stage.style.setProperty('--portal-scale', String(1 + open * .19 + closing * .39));
  stage.style.setProperty('--portal-opacity', String(1 - open * .4 + closing * .28));
  stage.style.setProperty('--tint', String(.13 + open * .12));
  const pageTravel = document.documentElement.scrollHeight - window.innerHeight;
  scrollBar.style.transform = 'scaleX(' + clamp(y / Math.max(1, pageTravel), 0, 1) + ')';
}

function scheduleScroll() {
  if (!frame) frame = requestAnimationFrame(updateScroll);
}

function measure() {
  stageStart = experience.getBoundingClientRect().top + window.scrollY;
  brandTravel = Math.max(1, experience.querySelector('.brand-travel').offsetHeight);
  lineupTravel = Math.max(1, experience.querySelector('.lineup-travel').offsetHeight);
  scheduleScroll();
}

function goToBrand(index, immediate = false) {
  const destination = clamp(index, 0, lastBrand);
  window.scrollTo({
    top: stageStart + destination * brandTravel / lastBrand,
    behavior: immediate || reducedMotion.matches ? 'instant' : 'smooth',
  });
}

previous.addEventListener('click', () => goToBrand(controlIndex - 1));
next.addEventListener('click', () => goToBrand(controlIndex + 1));
range.addEventListener('input', () => goToBrand(Number(range.value), true));
explore.addEventListener('click', () => {
  if (active === lastBrand) {
    window.scrollTo({ top: stageStart + brandTravel + lineupTravel, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  } else goToBrand(active + 1);
});

let dragStart;
intro.addEventListener('pointerdown', event => {
  if (event.target.closest('a, button, input') || event.button !== 0) return;
  dragStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
  intro.setPointerCapture(event.pointerId);
});
intro.addEventListener('pointerup', event => {
  if (dragStart?.id !== event.pointerId) return;
  const x = event.clientX - dragStart.x;
  const y = event.clientY - dragStart.y;
  dragStart = undefined;
  if (Math.abs(x) > 48 && Math.abs(x) > Math.abs(y)) goToBrand(active - Math.sign(x));
});
intro.addEventListener('pointercancel', () => { dragStart = undefined; });
intro.addEventListener('pointermove', event => {
  if (event.pointerType === 'touch' || reducedMotion.matches || !renderer) return;
  const bounds = stage.getBoundingClientRect();
  lookX?.set(clamp((event.clientX - bounds.left) / bounds.width * 2 - 1, -1, 1));
  lookY?.set(clamp((event.clientY - bounds.top) / bounds.height * 2 - 1, -1, 1));
}, { passive: true });
intro.addEventListener('pointerleave', () => {
  lookX?.set(0);
  lookY?.set(0);
});

async function enableStage() {
  if (reducedMotion.matches || loadingRenderer || rendererFailed) return;
  if (renderer) {
    renderer.setEnabled(true);
    return;
  }
  loadingRenderer = true;
  try {
    const { mountStage } = await import('./hero-motion.js');
    renderer = mountStage({ canvas: document.querySelector('#bottle-stage'), shell: stage, brands, readStage });
    renderer.setEnabled(!reducedMotion.matches);
  } catch (error) {
    rendererFailed = true;
    stage.dataset.renderer = 'fallback';
    console.warn('The stage is using the silhouette layout.', error);
  } finally {
    loadingRenderer = false;
  }
}

reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) {
    renderer?.setEnabled(false);
    lineupSpring?.jump(lineupProgress);
    ring?.jump(position);
    copyAnimation?.cancel();
  } else enableStage();
});
window.addEventListener('scroll', scheduleScroll, { passive: true });
window.addEventListener('resize', measure, { passive: true });
window.addEventListener('pageshow', measure);
document.fonts?.ready.then(measure);
ring?.on('change', syncBrand);
lineupSpring?.on('change', syncLineup);
syncBrand(0);
syncControls(0);
measure();
enableStage();

const menu = document.querySelector('#menu');
const toggle = document.querySelector('#menu-toggle');
function setMenu(open) {
  menu.hidden = !open;
  toggle.setAttribute('aria-expanded', String(open));
  document.body.style.overflow = open ? 'hidden' : '';
  if (open) menu.querySelector('a').focus();
}
toggle.addEventListener('click', () => setMenu(menu.hidden));
menu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', event => {
  if (menu.hidden) return;
  if (event.key === 'Escape') {
    setMenu(false);
    toggle.focus();
  }
  if (event.key !== 'Tab') return;
  const last = menu.querySelector('a:last-child');
  if (event.shiftKey && document.activeElement === toggle) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    toggle.focus();
  }
});

const categoryFilters = document.querySelector('#category-filters');
const grid = document.querySelector('#product-grid');
const cards = catalog.map(item => {
  const card = document.createElement('article');
  card.className = 'product-card';
  const image = document.createElement('div');
  image.className = 'card-image';
  image.setAttribute('aria-hidden', 'true');
  image.append(packageImage(item.shape, true));
  const name = document.createElement('h3');
  name.className = 'card-name';
  name.textContent = item.name;
  card.append(image, name);
  return card;
});

const filters = ['All', 'Pantry', 'Sweets & Baking', 'Drinks', 'Kitchen'].map(filter => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'category';
  button.textContent = filter;
  button.addEventListener('click', () => showFilter(filter, true));
  categoryFilters.append(button);
  return button;
});

function showFilter(filter, announce) {
  const visible = cards.filter((_, index) => filter === 'All' || catalog[index].filter === filter);
  grid.replaceChildren(...visible);
  filters.forEach(button => button.setAttribute('aria-pressed', String(button.textContent === filter)));
  if (announce) status.textContent = visible.length === 1 ? '1 category' : visible.length + ' categories';
}

showFilter('All', false);
