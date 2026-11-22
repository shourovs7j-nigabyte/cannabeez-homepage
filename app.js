const products = [
  {
    id: 'maggi',
    brand: 'Maggi',
    name: 'Original Liquid Seasoning',
    description: 'A few drops for soups, stir-fries and marinades.',
    size: '200 mL',
    category: 'Pantry',
    wash: '234, 134, 30',
  },
  {
    id: 'bertolli',
    brand: 'Bertolli',
    name: 'Extra Virgin Olive Oil',
    description: 'For dressings, dipping and finishing dishes at the table.',
    size: '1 L',
    category: 'Pantry',
    wash: '140, 169, 52',
  },
  {
    id: 'kikkoman',
    brand: 'Kikkoman',
    name: 'Naturally Brewed Soy Sauce',
    description: 'Classic soy sauce for dipping, marinades and everyday cooking.',
    size: '150 mL',
    category: 'Pantry',
    wash: '196, 104, 57',
  },
  {
    id: 'hersheys',
    brand: 'Hershey’s',
    name: 'Chocolate Syrup',
    description: 'Stir into milk or drizzle over pancakes and ice cream.',
    size: '24 oz',
    category: 'Sweets & Baking',
    wash: '203, 119, 73',
  },
  {
    id: 'foster',
    brand: 'Foster Clark’s',
    name: 'Vanilla Custard Powder',
    description: 'For warm custard, trifles and chilled desserts.',
    size: '300 g',
    category: 'Sweets & Baking',
    format: 'can',
    wash: '218, 156, 42',
  },
  {
    id: 'gatorade',
    brand: 'Gatorade',
    name: 'Cool Blue Thirst Quencher',
    description: 'An electrolyte sports drink with a berry flavor.',
    size: '28 fl oz',
    category: 'Drinks',
    wash: '54, 138, 223',
  },
  {
    id: 'mushrooms',
    brand: 'Green Giant',
    name: 'Sliced Mushrooms',
    description: 'Ready to add to pasta, pizza or sauces.',
    size: '170 g drained',
    category: 'Pantry',
    format: 'jar',
  },
  {
    id: 'chocolate',
    brand: 'Hershey’s',
    name: 'Milk Chocolate Bar',
    description: 'A classic milk chocolate bar for snacking or sharing.',
    size: '1.55 oz',
    category: 'Sweets & Baking',
    format: 'wide',
  },
  {
    id: 'oxo',
    brand: 'OXO Good Grips',
    name: 'Stainless Steel Locking Tongs',
    description: 'Lockable 12-inch tongs for turning, tossing and serving.',
    size: '12 in',
    category: 'Kitchen',
  },
];

const asset = name => window.beDeshiAssets?.[name] ?? '' + name;
const productImage = id => asset(id + '.webp');
const featured = products.filter(product => product.wash);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const cap = (value, low, high) => Math.max(low, Math.min(high, value));
const status = document.querySelector('#status');

const showcase = document.querySelector('#brands');
const stage = document.querySelector('#stage');
const copy = document.querySelector('#trade-copy');
const title = document.querySelector('#hero-brand');
const subtitle = document.querySelector('#hero-product');
const detail = document.querySelector('#hero-detail');
const brandList = document.querySelector('#brand-list');
const previous = document.querySelector('#previous-brand');
const next = document.querySelector('#next-brand');
const packshots = document.querySelector('#packshots');
const sound = document.querySelector('#sound');
const soundLabel = document.querySelector('#sound-label');
let audio;
let soundEnabled = false;

let activeIndex = -1;
let start = 0;
let travel = 1;
let frame = 0;
let lastProgress = -1;
let titleAnimation;
const glide = window.Motion?.springValue(0, { stiffness: 150, damping: 28, mass: .9, restDelta: .002 });

showcase.style.setProperty('--slide-count', String(featured.length));
const brandButtons = featured.map((product, index) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'brand-button';
  button.textContent = product.brand;
  button.setAttribute('aria-label', product.brand);
  button.addEventListener('click', () => goToBrand(index));
  brandList.append(button);
  return button;
});

const slides = featured.map((product, index) => {
  const shot = index === 0 ? packshots.firstElementChild : document.createElement('div');
  const image = index === 0 ? shot.querySelector('img') : new Image();
  shot.className = 'packshot';
  shot.dataset.format = product.format ?? 'bottle';
  image.src = productImage(product.id);
  image.alt = '';
  image.draggable = false;
  if (index !== 0) {
    image.decoding = 'async';
    shot.append(image);
    packshots.append(shot);
  }
  return shot;
});

function draw(position) {
  for (const [index, shot] of slides.entries()) {
    const offset = index - position;
    const distance = Math.abs(offset);
    const opacity = cap(1 - (distance - .095) / .78, 0, 1);
    const shift = cap(offset, -1, 1);
    shot.style.setProperty('--visibility', opacity);
    shot.style.setProperty('--shift', (shift * 92) + 'px');
    shot.style.setProperty('--lift', (distance * -14) + 'px');
    shot.style.setProperty('--turn', (shift * 10) + 'deg');
    shot.style.setProperty('--yaw', (shift * 25) + 'deg');
    shot.style.setProperty('--size', Math.max(.64, 1 - distance * .2));
    shot.style.zIndex = String(100 - Math.round(distance * 10));
  }
  const wash = 1 - Math.min(.25, Math.abs(position - Math.round(position)) * .55);
  stage.style.setProperty('--floor-glow', String(wash));
}

function playReveal() {
  if (!soundEnabled || !audio || document.hidden) return;
  audio.currentTime = 0;
  audio.play().catch(() => {});
}

function renderBrand(index) {
  const isInitial = activeIndex === -1;
  activeIndex = index;
  const product = featured[index];
  title.textContent = product.brand;
  title.classList.toggle('long', product.brand.length >= 10);
  subtitle.textContent = product.name;
  detail.textContent = product.description;
  stage.dataset.brand = product.id;
  stage.style.setProperty('--wash', product.wash);
  previous.disabled = index === 0;
  next.disabled = index === featured.length - 1;

  brandButtons.forEach((button, i) => {
    if (i === index) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  });
  if (!isInitial && !reducedMotion.matches) {
    titleAnimation?.cancel();
    titleAnimation = copy.animate(
      [{ opacity: .57, transform: 'translateY(9px)' }, { opacity: 1, transform: 'translateY(0)' }],
      { duration: 260, easing: 'cubic-bezier(.22,.64,.36,1)' },
    );
  }
  if (!isInitial && window.scrollY <= start + travel + 2) playReveal();
}

function updateScroll() {
  frame = 0;
  const progress = cap((window.scrollY - start) / travel, 0, 1) * (featured.length - 1);
  const index = Math.round(progress);
  if (index !== activeIndex) renderBrand(index);
  if (progress === lastProgress) return;
  lastProgress = progress;
  if (glide && !reducedMotion.matches) glide.set(progress);
  else draw(progress);
}

function scheduleScroll() {
  if (!frame) frame = requestAnimationFrame(updateScroll);
}

function measure() {
  const bounds = showcase.getBoundingClientRect();
  start = bounds.top + window.scrollY - parseFloat(getComputedStyle(stage).top);
  travel = Math.max(1, bounds.height - stage.offsetHeight);
  scheduleScroll();
}

function goToBrand(index) {
  const destination = cap(index, 0, featured.length - 1);
  const top = start + destination * travel / (featured.length - 1);
  window.scrollTo({ top, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  status.textContent = featured[destination].brand;
}

if (glide) glide.on('change', draw);
draw(0);
renderBrand(0);
measure();
window.addEventListener('scroll', scheduleScroll, { passive: true });
window.addEventListener('resize', measure, { passive: true });
window.addEventListener('pageshow', measure);
reducedMotion.addEventListener('change', () => {
  glide?.jump(lastProgress);
  titleAnimation?.cancel();
  draw(lastProgress);
});
document.fonts?.ready.then(measure);

previous.addEventListener('click', () => goToBrand(activeIndex - 1));
next.addEventListener('click', () => goToBrand(activeIndex + 1));
sound.addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  sound.setAttribute('aria-pressed', String(soundEnabled));
  sound.setAttribute('aria-label', soundEnabled ? 'Turn off reveal sounds' : 'Turn on reveal sounds');
  soundLabel.textContent = soundEnabled ? 'Sound on' : 'Sound off';
  if (soundEnabled) {
    if (!audio) {
      audio = new Audio(asset('bottle-reveal.mp3'));
      audio.volume = .42;
    }
    playReveal();
  } else {
    audio?.pause();
  }
});

const dialog = document.querySelector('#product-dialog');
const dialogImage = document.querySelector('#dialog-image');
const dialogBrand = document.querySelector('#dialog-brand');
const dialogName = document.querySelector('#dialog-name');
const dialogDescription = document.querySelector('#dialog-description');
const dialogSize = document.querySelector('#dialog-size');

function showProduct(product) {
  dialogImage.src = productImage(product.id);
  dialogImage.alt = product.brand + ' ' + product.name;
  dialogBrand.textContent = product.brand;
  dialogName.textContent = product.name;
  dialogDescription.textContent = product.description;
  dialogSize.textContent = product.size ?? '';
  dialogSize.hidden = !product.size;
  dialog.showModal();
}

dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});
document.querySelector('#hero-link').addEventListener('click', () => showProduct(featured[activeIndex]));

const categoryFilters = document.querySelector('#category-filters');
const grid = document.querySelector('#product-grid');
const categories = ['All', 'Pantry', 'Sweets & Baking', 'Drinks', 'Kitchen'];
const cards = products.map(product => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'product-card';
  button.innerHTML = '<span class="card-image"><img alt="" loading="lazy" decoding="async"></span><span class="card-line"><span><span class="card-brand"></span><span class="card-name"></span></span><span class="card-arrow" aria-hidden="true">↗</span></span>';
  button.querySelector('img').src = productImage(product.id);
  button.querySelector('.card-brand').textContent = product.brand;
  button.querySelector('.card-name').textContent = product.name;
  button.addEventListener('click', () => showProduct(product));
  return button;
});
const filters = categories.map(category => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'category';
  button.textContent = category;
  button.addEventListener('click', () => filterCatalog(category, true));
  categoryFilters.append(button);
  return button;
});

function filterCatalog(category, announce) {
  const visible = cards.filter((_, index) => category === 'All' || products[index].category === category);
  grid.replaceChildren(...visible);
  filters.forEach(button => button.setAttribute('aria-pressed', String(button.textContent === category)));
  if (announce) status.textContent = visible.length + (visible.length === 1 ? ' product' : ' products');
}

filterCatalog('All', false);
