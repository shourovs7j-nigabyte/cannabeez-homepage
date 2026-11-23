import * as THREE from './three.module.min.js';
import { createPlaceholders } from './placeholder-model.js';

const { clamp, lerp, smoothstep } = THREE.MathUtils;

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
    const mobile = width <= 700;
    // The camera reveals the stage once. The products trade places along the orbit.
    const reveal = smoothstep(state.rotation, 0, .85);
    const rangeMix = smoothstep(state.lineup, .04, 1);
    const distance = lerp(lerp(7.5, 7.16, reveal), 9.15, rangeMix);
    const viewDepth = distance + (mobile ? lerp(lerp(.48, .62, reveal), -1.45, rangeMix) : 0);
    const aimY = lerp(lerp(-.05, -.015, reveal), -.08, rangeMix);
    const mobileTilt = mobile ? lerp(lerp(.66, .57, reveal), .08, rangeMix) : 0;
    const cameraY = lerp(lerp(.55, .43, reveal), .55, rangeMix);
    camera.position.set(state.lookX * .19, cameraY - state.lookY * .09, viewDepth);
    camera.lookAt(0, aimY - mobileTilt, 0);

    const platformScale = lerp(lerp(1, .88, reveal), 0, rangeMix);
    platform.visible = platformScale > .04;
    platform.scale.setScalar(platformScale);
    const focusX = mobile ? 0 : lerp(.82, .88, reveal);
    platform.position.set(focusX, -1.59 - reveal * .10 - rangeMix * .44, 0);
    shadow.visible = platform.visible;
    shadow.position.x = platform.position.x;
    shadow.material.opacity = platformScale * .84;

    const float = Math.sin(time * .0013) * lerp(.053, .037, reveal);
    const spacingFactor = mobile ? lerp(2.1, 2.22, reveal) : lerp(4.2, 4.58, reveal);
    const focusY = lerp(.18, .15, reveal);
    const focusZ = reveal * .05;
    const frontYaw = lerp(.11, .35, reveal);
    const frontRoll = lerp(-.12, -.095, reveal);
    const rowSpread = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * viewDepth * camera.aspect;
    const spacing = mobile ? rowSpread * .59 : Math.min(1.8, rowSpread * .29);
    const halfCount = shapes.length / 2;
    for (const [index, model] of shapes.entries()) {
      const offset = THREE.MathUtils.euclideanModulo(index - state.rotation + halfCount, shapes.length) - halfCount;
      const orbit = offset * Math.PI / 6;
      const depth = Math.cos(orbit);
      const side = smoothstep(Math.abs(offset), 0, 1.55);
      // The farthest item leaves the frame before it wraps to the other side.
      const farEdge = 1 - smoothstep(Math.abs(offset), halfCount - .48, halfCount);
      const primarySize = (.63 + .37 * depth) * (1 - .18 * reveal * side) * farEdge;
      const rangeX = mobile ? (index % 3 - 1) * spacing : (index - (shapes.length - 1) / 2) * spacing;
      const rangeY = mobile ? (index < 3 ? .76 : -.66) : .21;
      const rangeScale = mobile ? .44 : clamp(spacing / 1.9, .53, .81);
      const scale = lerp(primarySize, rangeScale, rangeMix);
      model.visible = scale > .025;
      if (!model.visible) continue;
      const orbitX = Math.sin(orbit) * spacingFactor;
      const orbitZ = (depth - 1) * lerp(2.35, 3.5, reveal);
      const flyingY = focusY + float + Math.sin(orbit) * .24;
      model.position.set(
        lerp(focusX + orbitX, rangeX, rangeMix),
        lerp(flyingY, rangeY + float * .38, rangeMix),
        lerp(focusZ + orbitZ, Math.cos(rangeX * .48) * .28, rangeMix),
      );
      model.rotation.set(
        lerp(.045 + state.lookY * .086, -.05, rangeMix),
        lerp(frontYaw - offset * .45 + state.lookX * .18, -rangeX * .075, rangeMix),
        lerp(frontRoll + Math.sin(orbit) * .36, index % 2 ? .06 : -.06, rangeMix),
        'YXZ',
      );
      model.scale.setScalar(scale);
    }

    desiredAccent.set(brands[state.selected].color);
    accent.lerp(desiredAccent, .115);
    trim.emissive.copy(accent).multiplyScalar(.67);
    key.position.set(-2.9 + state.lookX * 1.45 + Math.sin(time * .00053) * .5, 3.8, 5 + state.lookY);
    fill.color.copy(accent).lerp(neutralFill, .6);
    rim.intensity = lerp(lerp(34, 43, reveal), 38, rangeMix);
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

