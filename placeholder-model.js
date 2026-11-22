import * as THREE from './three.module.min.js';

// Unbranded package profiles share the stage's vertical origin.
const forms = {
  sauce: {
    body: [[0, -1.39], [.41, -1.39], [.53, -1.354], [.565, -1.26], [.58, -.81],
      [.568, -.53], [.516, -.36], [.41, -.15], [.29, .13], [.218, .42], [.187, .81], [.183, 1.067], [0, 1.067]],
    cap: [.214, 1.04, 1.395],
    depth: .91,
  },
  oil: {
    body: [[0, -1.39], [.35, -1.39], [.43, -1.365], [.457, -1.28], [.46, .49],
      [.444, .62], [.397, .69], [.274, .815], [.203, .94], [.20, 1.09], [0, 1.09]],
    cap: [.224, 1.07, 1.407],
    corners: .18,
    depth: .81,
  },
  soy: {
    body: [[0, -1.39], [.45, -1.39], [.54, -1.367], [.60, -1.302], [.615, -1.16],
      [.60, -.89], [.56, -.65], [.48, -.35], [.37, -.05], [.267, .26], [.226, .53], [.235, .84], [0, .84]],
    cap: [.338, .81, 1.164],
  },
  syrup: {
    body: [[0, -1.39], [.45, -1.39], [.54, -1.35], [.57, -1.29], [.60, -1.12],
      [.65, -.71], [.68, -.37], [.65, -.133], [.59, .065], [.46, .267], [.321, .487],
      [.257, .708], [.239, 1.017], [0, 1.017]],
    cap: [.272, .995, 1.366],
    depth: .72,
  },
  tin: {
    body: [[0, -1.22], [.57, -1.22], [.639, -1.201], [.658, -1.146], [.65, -1.093],
      [.627, -1.066], [.627, .78], [.65, .805], [.661, .855], [.66, .925],
      [.641, .956], [.588, .956], [.563, .894], [.543, .861], [0, .861]],
  },
  sport: {
    body: [[0, -1.39], [.39, -1.39], [.515, -1.365], [.556, -1.294],
      [.56, -1.199], [.531, -1.157], [.56, -1.11], [.567, -1.033], [.536, -.995],
      [.557, -.945], [.566, -.87], [.535, -.825], [.553, -.77], [.565, -.70], [.539, -.65],
      [.564, -.51], [.572, -.36], [.57, .34], [.543, .492], [.559, .607], [.557, .691],
      [.487, .802], [.343, .915], [.237, 1.047], [.234, 1.16], [0, 1.16]],
    cap: [.285, 1.145, 1.407],
  },
  jar: {
    body: [[0, -1.10], [.43, -1.10], [.571, -1.075], [.613, -1.02], [.619, -.92],
      [.615, -.74], [.587, -.65], [.59, .39], [.615, .52], [.593, .61],
      [.49, .69], [.473, .88], [0, .88]],
    cap: [.559, .793, 1.089],
  },
};

function revolve(profile, corners = 0) {
  const geometry = new THREE.LatheGeometry(profile.map(([radius, y]) => new THREE.Vector2(radius, y)), 96);
  if (corners) {
    const points = geometry.attributes.position;
    for (let i = 0; i < points.count; i++) {
      const x = points.getX(i);
      const y = points.getY(i);
      const z = points.getZ(i);
      const angle = Math.atan2(x, z);
      const taper = 1 - THREE.MathUtils.smoothstep(y, .58, .93);
      const square = 1 + (1 - Math.cos(angle * 4)) * corners * taper * .5;
      points.setXYZ(i, x * square, y, z * square);
    }
    geometry.computeVertexNormals();
  }
  return geometry;
}

function closure([radius, bottom, top]) {
  const height = top - bottom;
  return revolve([[0, bottom], [radius * .88, bottom], [radius, bottom + height * .12],
    [radius, top - height * .13], [radius * .91, top - height * .039], [radius * .75, top], [0, top]]);
}

const bodyMaterial = new THREE.MeshPhysicalMaterial({
  color: '#231f21', roughness: .43, metalness: .37, clearcoat: .23, clearcoatRoughness: .43,
});
const capMaterial = new THREE.MeshStandardMaterial({ color: '#201c1d', roughness: .5, metalness: .44 });

function wrappedBar() {
  const outline = new THREE.Shape();
  outline.moveTo(-1.12, -.43);
  outline.lineTo(-.88, -.43);
  outline.lineTo(-.78, -.39);
  outline.lineTo(.78, -.39);
  outline.lineTo(.88, -.43);
  outline.lineTo(1.12, -.43);
  outline.lineTo(1.12, .43);
  outline.lineTo(.88, .43);
  outline.lineTo(.78, .39);
  outline.lineTo(-.78, .39);
  outline.lineTo(-.88, .43);
  outline.lineTo(-1.12, .43);
  outline.closePath();
  const wrapper = new THREE.ExtrudeGeometry(outline, {
    depth: .12, bevelEnabled: true, bevelThickness: .038, bevelSize: .036, bevelSegments: 4, steps: 1,
  });
  wrapper.center();
  const group = new THREE.Group();
  group.add(new THREE.Mesh(wrapper, bodyMaterial));
  const seam = new THREE.BoxGeometry(.019, .81, .011);
  for (const end of [-1, 1]) {
    for (const offset of [.925, .97, 1.015, 1.06]) {
      const ridge = new THREE.Mesh(seam, capMaterial);
      ridge.position.set(end * offset, 0, .101);
      group.add(ridge);
    }
  }
  return group;
}

function whisk() {
  const group = new THREE.Group();
  const handle = revolve([[0, -1.35], [.109, -1.33], [.15, -1.25], [.149, -.48],
    [.123, -.21], [.105, -.105], [.079, 0], [0, .055]]);
  group.add(new THREE.Mesh(handle, bodyMaterial));
  const outline = new THREE.CatmullRomCurve3([
    [0, -.025], [.16, .29], [.34, .75], [.33, 1.045], [.22, 1.25], [0, 1.31],
    [-.22, 1.25], [-.33, 1.045], [-.34, .75], [-.16, .29], [0, -.025],
  ].map(([x, y]) => new THREE.Vector3(x, y, 0)));
  const wire = new THREE.TubeGeometry(outline, 56, .018, 8, false);
  for (let i = 0; i < 5; i++) {
    const loop = new THREE.Mesh(wire, capMaterial);
    loop.rotation.y = i * Math.PI / 5;
    group.add(loop);
  }
  return group;
}

export function createPlaceholder(shape) {
  if (shape === 'bar') return wrappedBar();
  if (shape === 'tool') return whisk();
  const form = forms[shape];
  const group = new THREE.Group();
  const body = new THREE.Mesh(revolve(form.body, form.corners), bodyMaterial);
  body.scale.z = form.depth ?? 1;
  group.add(body);
  if (form.cap) group.add(new THREE.Mesh(closure(form.cap), capMaterial));
  return group;
}

export function createPlaceholders(brands, world) {
  return brands.map(brand => {
    const group = createPlaceholder(brand.shape);
    world.add(group);
    return group;
  });
}
