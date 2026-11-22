import * as THREE from './three.module.min.js';
import { createPlaceholders } from './placeholder-model.js';

const TAU = Math.PI * 2;
const { clamp, lerp, smoothstep } = THREE.MathUtils;

// The original stage camera moves from the opening carousel to the full lineup.
const shots = [
  { camera: [0, .55, 7.5], aim: [0, -.05, 0], bottle: [.82, .18, 0], angles: [.045, .11, -.12] },
  { camera: [0, .34, 5.1], aim: [0, -.05, 0], bottle: [.84, .14, .18], angles: [.055, .28, -.19] },
  { camera: [0, -.57, 3.6], aim: [0, -.64, 0], bottle: [.68, .16, .14], angles: [0, .43, -.13] },
  { camera: [0, 1.38, 3.58], aim: [0, 1.14, 0], bottle: [.72, .08, .11], angles: [.02, -.25, .10] },
  { camera: [0, .37, 4.65], aim: [0, .03, 0], bottle: [.87, .13, .2], angles: [.05, 3.22, -.09] },
  { camera: [0, .20, 3.92], aim: [0, .28, 0], bottle: [.72, .14, .18], angles: [-.10, 5.91, -.16] },
  { camera: [0, .86, 5.7], aim: [0, .05, 0], bottle: [1.51, -.02, .2], angles: [.17, 6.52, .32] },
  { camera: [0, .55, 9.15], aim: [0, -.08, 0], bottle: [0, .1, .1], angles: [.02, TAU, 0] },
];

function makeTexture(canvas, anisotropy) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  return texture;
}

function makeCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export function makeEnvironment(renderer) {
  const studio = new THREE.Scene();
  studio.background = new THREE.Color('#3b2b27');
  const panels = [
    { position: [-3.3, 2.7, 4.4], size: [2.2, 5.4], color: [5.9, 4.4, 3.2] },
    { position: [3.6, 2.2, 2], size: [1.6, 5.7], color: [2.5, 1.8, 2.9] },
    { position: [.2, 4, -.6], size: [5.5, 3.2], color: [3.6, 2.6, 1.8] },
    { position: [0, .9, -4], size: [6, 3], color: [1.1, .64, .35] },
  ];
  for (const { position, size, color } of panels) {
    const lightPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(...size),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(...color), side: THREE.DoubleSide }),
    );
    lightPanel.position.set(...position);
    lightPanel.lookAt(0, 0, 0);
    studio.add(lightPanel);
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  const lightProbe = pmrem.fromScene(studio, .15, .1, 20);
  studio.traverse(object => {
    if (object.isMesh) {
      object.geometry.dispose();
      object.material.dispose();
    }
  });
  pmrem.dispose();
  return lightProbe;
}

function addPlatform(world) {
  const platform = new THREE.Group();
  const dark = new THREE.MeshStandardMaterial({ color: '#29211f', metalness: .55, roughness: .42 });
  const top = new THREE.MeshPhysicalMaterial({ color: '#3e3232', metalness: .69, roughness: .32, clearcoat: .4 });
  const trim = new THREE.MeshStandardMaterial({
    color: '#ad7545', emissive: '#955a28', emissiveIntensity: .43, metalness: .68, roughness: .31,
  });
  for (const [upper, lower, height, y, material] of [
    [1.8, 1.91, .11, -.18, dark],
    [1.83, 1.8, .035, -.103, trim],
    [1.7, 1.83, .16, -.007, dark],
    [1.66, 1.7, .065, .105, top],
  ]) {
    const segment = new THREE.Mesh(new THREE.CylinderGeometry(upper, lower, height, 6), material);
    segment.position.y = y;
    platform.add(segment);
  }
  for (const radius of [.98, 1.21, 1.51]) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(radius, radius + .009, 6), trim);
    ring.rotation.x = -Math.PI / 2;
    ring.rotation.z = -Math.PI / 6;
    ring.position.y = .139;
    platform.add(ring);
  }
  platform.rotation.y = .20;
  world.add(platform);

  const shade = makeCanvas(128, 128);
  const context = shade.getContext('2d');
  const gradient = context.createRadialGradient(64, 64, 9, 64, 64, 63);
  gradient.addColorStop(0, '#000c');
  gradient.addColorStop(.58, '#0008');
  gradient.addColorStop(1, '#0000');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(5.7, 4.8),
    new THREE.MeshBasicMaterial({ map: makeTexture(shade, 1), transparent: true, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -1.85;
  world.add(shadow);
  return { platform, shadow, trim };
}

function sampleShot(progress) {
  const left = Math.floor(progress);
  const first = shots[left];
  const second = shots[Math.min(left + 1, shots.length - 1)];
  const t = progress - left;
  return {
    camera: first.camera.map((value, i) => lerp(value, second.camera[i], t)),
    aim: first.aim.map((value, i) => lerp(value, second.aim[i], t)),
    bottle: first.bottle.map((value, i) => lerp(value, second.bottle[i], t)),
    angles: first.angles.map((value, i) => lerp(value, second.angles[i], t)),
  };
}

export function addStudioLights(world) {
  world.add(new THREE.HemisphereLight(0xfde8d8, 0x56415f, 1.65));
  const key = new THREE.DirectionalLight(0xffeacc, 2.9);
  key.position.set(-2.7, 3.9, 5);
  const fill = new THREE.DirectionalLight(0xe3dcff, .97);
  fill.position.set(3.1, .15, 2.5);
  const rim = new THREE.PointLight(0xf3a566, 34, 14);
  rim.position.set(1.6, 3.5, -1.2);
  world.add(key, fill, rim);
  return { key, fill, rim };
}

export function mountStage({ canvas, shell, brands, readStage }) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.setClearColor(0x000000, 0);
  const world = new THREE.Scene();
  let studio = makeEnvironment(renderer);
  world.environment = studio.texture;
  world.environmentIntensity = .84;
  const camera = new THREE.PerspectiveCamera(39, 1, .08, 50);
  const shapes = createPlaceholders(brands, world);
  const { platform, shadow, trim } = addPlatform(world);

  const { key, fill, rim } = addStudioLights(world);

  const accent = new THREE.Color(brands[0].color);
  const desiredAccent = new THREE.Color(brands[0].color);
  const neutralFill = new THREE.Color('#e5dbff');
  let frame = 0;
  let width = 1;
  let height = 1;
  let isVisible = true;
  let enabled = true;
  let contextLost = false;

  function draw(time) {
    const state = readStage();
    const progress = clamp(state.progress, 0, shots.length - 1);
    const shot = sampleShot(progress);
    const mobile = width <= 700;
    const rangeMix = smoothstep(progress, 6.12, 7);
    const wingsVisible = 1 - smoothstep(progress, .12, .97);
    const [cameraX, cameraY, cameraZ] = shot.camera;
    const [aimX, aimY, aimZ] = shot.aim;
    const [focusX, focusY, focusZ] = shot.bottle;
    const [tilt, yaw, roll] = shot.angles;
    const viewDepth = cameraZ + (mobile ? (1 - rangeMix) * .48 - rangeMix * 1.45 : 0);
    camera.position.set(cameraX + state.lookX * .19, cameraY - state.lookY * .09, viewDepth);
    camera.lookAt(aimX, aimY - (mobile ? lerp(.66, .08, rangeMix) : 0), aimZ);
    const platformScale = lerp(1, .05, smoothstep(progress, .12, 1.38));
    platform.visible = platformScale > .065;
    platform.scale.setScalar(platformScale);
    platform.position.set(mobile ? 0 : .83, -1.59 - (1 - platformScale) * .38, 0);
    shadow.visible = platform.visible;
    shadow.position.x = platform.position.x;
    shadow.material.opacity = platformScale * .84;

    const float = Math.sin(time * .0013) * lerp(.053, .017, smoothstep(progress, .5, 2));
    const rowSpread = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * viewDepth * camera.aspect;
    const spacing = mobile ? rowSpread * .59 : Math.min(1.8, rowSpread * .29);
    for (const [index, model] of shapes.entries()) {
      const offset = THREE.MathUtils.euclideanModulo(index - state.rotation + shapes.length / 2, shapes.length) - shapes.length / 2;
      const orbit = offset * Math.PI / 6;
      const depth = Math.cos(orbit);
      const spotlight = Math.cos(clamp(Math.abs(offset), 0, 1) * Math.PI / 2);
      const primarySize = lerp(spotlight, .63 + .37 * depth, wingsVisible);
      const left = mobile ? 0 : focusX;
      const rangeX = mobile ? (index % 3 - 1) * spacing : (index - (shapes.length - 1) / 2) * spacing;
      const rangeY = mobile ? (index < 3 ? .76 : -.66) : .21;
      const rangeScale = mobile ? .44 : clamp(spacing / 1.9, .53, .81);
      const scale = lerp(primarySize, rangeScale, rangeMix);
      model.visible = scale > .025;
      if (!model.visible) continue;
      const spacingFactor = lerp(mobile ? 1.65 : 2.55, mobile ? 2.1 : 4.2, wingsVisible);
      const orbitX = Math.sin(orbit) * spacingFactor;
      const orbitZ = (depth - 1) * lerp(4.1, 2.35, wingsVisible);
      const flyingY = focusY + float + Math.sin(orbit) * .24 * wingsVisible;
      model.position.set(
        lerp(left + orbitX, rangeX, rangeMix),
        lerp(flyingY, rangeY + float * .38, rangeMix),
        lerp(focusZ + orbitZ, Math.cos(rangeX * .48) * .28, rangeMix),
      );
      model.rotation.set(
        lerp(tilt + state.lookY * .086, -.05, rangeMix),
        lerp(yaw - offset * .45 * wingsVisible + state.lookX * .18, TAU - rangeX * .075, rangeMix),
        lerp(roll + Math.sin(orbit) * .36 * wingsVisible, (index % 2 ? .06 : -.06), rangeMix),
        'YXZ',
      );
      model.scale.setScalar(scale);
    }

    desiredAccent.set(brands[state.selected].color);
    accent.lerp(desiredAccent, .115);
    trim.emissive.copy(accent).multiplyScalar(.67);
    key.position.set(-2.9 + state.lookX * 1.45 + Math.sin(time * .00053) * .5, 3.8, 5 + state.lookY);
    fill.color.copy(accent).lerp(neutralFill, .6);
    rim.intensity = lerp(34, 55, smoothstep(progress, 3, 5));
    renderer.render(world, camera);
    if (shell.dataset.renderer !== 'webgl') shell.dataset.renderer = 'webgl';
  }

  function tick(time) {
    frame = 0;
    if (!enabled || !isVisible || contextLost || document.hidden) return;
    try {
      draw(time);
    } catch (error) {
      enabled = false;
      shell.dataset.renderer = 'fallback';
      console.warn('The 3D stage stopped rendering.', error);
      return;
    }
    frame = requestAnimationFrame(tick);
  }

  function wake() {
    if (!frame && enabled && isVisible && !contextLost && !document.hidden) frame = requestAnimationFrame(tick);
  }

  function resize() {
    width = Math.max(1, shell.clientWidth);
    height = Math.max(1, shell.clientHeight);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, width < 701 ? 1.45 : 1.6));
    renderer.setSize(width, height, false);
    wake();
  }

  new ResizeObserver(resize).observe(shell);
  new IntersectionObserver(([entry]) => {
    isVisible = entry.isIntersecting;
    wake();
  }, { threshold: .025 }).observe(shell);
  document.addEventListener('visibilitychange', wake);
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    contextLost = true;
    shell.dataset.renderer = 'fallback';
  });
  canvas.addEventListener('webglcontextrestored', () => {
    studio.dispose();
    studio = makeEnvironment(renderer);
    world.environment = studio.texture;
    contextLost = false;
    wake();
  });

  resize();
  return {
    setEnabled(value) {
      enabled = value;
      if (!enabled) {
        cancelAnimationFrame(frame);
        frame = 0;
        shell.dataset.renderer = 'fallback';
      }
      wake();
    },
  };
}

