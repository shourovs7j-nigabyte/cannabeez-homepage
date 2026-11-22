(() => {
  if (!window.Motion?.springValue) return;

  const { animate, springValue } = window.Motion;
  const hero = document.querySelector('#collection');
  const pouches = Array.from(hero.querySelectorAll('.pack[data-strain]'));
  const heading = hero.querySelector('#strain-title');
  const slider = hero.querySelector('#strain-range');
  const glare = hero.querySelector('.stage-bloom');
  const reflection = hero.querySelector('.stage-reflection');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const position = springValue(Number(slider.value), { stiffness: 190, damping: 30, restDelta: .001 });
  const pointerX = springValue(0, { stiffness: 120, damping: 28 });
  const pointerY = springValue(0, { stiffness: 120, damping: 28 });
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const clampPosition = value => clamp(value, 0, pouches.length - 1);
  let target = position.get();
  let scheduled = 0;
  let settleTimer;
  let headingAnimation;
  let lightAnimation;

  function paint() {
    scheduled = 0;
    const focus = clampPosition(position.get());
    const x = reduced.matches ? 0 : pointerX.get();
    const y = reduced.matches ? 0 : pointerY.get();
    hero.style.setProperty('--beam-offset', `${x * 4}%`);
    hero.style.setProperty('--beam-tilt', `${x * -5}deg`);
    hero.style.setProperty('--light-tilt', `${x * 34 + 118}deg`);

    const spacing = Math.min(hero.clientWidth * .258, hero.clientHeight * .51);
    for (const [index, pouch] of pouches.entries()) {
      const count = pouches.length;
      const offset = ((index - focus + count * 1.5) % count) - count / 2;
      const angle = offset * Math.PI / 6;
      const depth = Math.cos(angle);
      const foreground = depth ** 3;
      const distance = Math.abs(offset);
      const horizontal = Math.sin(angle) * spacing * 2 - x * (15 + 28 * (1 - depth));
      const vertical = (1 - depth) * 78 + Math.sin(angle) * 15 - y * 15;

      pouch.style.transform = `translate(-50%, -50%) translate3d(${horizontal}px, ${vertical}px, ${-260 * (1 - depth)}px) rotateX(${y * -10 * depth}deg) rotateY(${offset * -19 + x * 16 * depth}deg) rotateZ(${Math.sin(angle) * 23 - 7}deg) scale(${.63 + .37 * depth})`;
      pouch.style.opacity = String(clamp((3 - distance) * 1.45, 0, 1));
      pouch.style.zIndex = String(Math.round(30 + depth * 30));
      pouch.style.setProperty('--pouch-brightness', String(.34 + .74 * foreground));
      pouch.style.setProperty('--pouch-specular', String(.19 * foreground));
    }

    const current = pouches[Math.round(focus)];
    reflection.style.setProperty('--reflection-hue', current.style.getPropertyValue('--pouch-hue'));
    reflection.style.opacity = String(.19 - Math.abs(focus - Math.round(focus)) * .21);
  }

  function queuePaint() {
    if (!scheduled) scheduled = requestAnimationFrame(paint);
  }

  position.on('change', queuePaint);
  pointerX.on('change', queuePaint);
  pointerY.on('change', queuePaint);
  hero.addEventListener('pouch:progress', ({ detail }) => {
    if (detail === target) return;
    target = detail;
    clearTimeout(settleTimer);
    if (reduced.matches) {
      position.jump(Math.round(detail));
      return;
    }
    position.set(detail);
    // Keep page scrolling native, and center the selected pouch at rest.
    settleTimer = setTimeout(() => position.set(Math.round(target)), 120);
  });

  hero.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || reduced.matches) return;
    const bounds = hero.getBoundingClientRect();
    pointerX.set(clamp((event.clientX - bounds.left) / bounds.width * 2 - 1, -1, 1));
    pointerY.set(clamp((event.clientY - bounds.top) / bounds.height * 2 - 1, -1, 1));
  }, { passive: true });
  hero.addEventListener('pointerleave', () => {
    pointerX.set(0);
    pointerY.set(0);
  });

  document.addEventListener('pouch:change', () => {
    if (reduced.matches || Math.abs(hero.getBoundingClientRect().top) > 1) return;
    headingAnimation?.stop();
    lightAnimation?.stop();
    headingAnimation = animate(heading, { opacity: [.36, 1], transform: ['translateY(9px)', 'translateY(0)'] }, { duration: .34, ease: 'easeOut' });
    lightAnimation = animate(glare, { opacity: [.44, 1, .55], scale: [.96, 1.1, 1] }, { duration: .75, ease: 'easeOut' });
  });

  reduced.addEventListener('change', () => {
    if (reduced.matches) {
      clearTimeout(settleTimer);
      position.jump(Math.round(target));
      pointerX.jump(0);
      pointerY.jump(0);
      headingAnimation?.complete();
      lightAnimation?.complete();
    }
    queuePaint();
  });
  window.addEventListener('resize', queuePaint);

  paint();
  hero.dataset.motion = 'active';
})();
