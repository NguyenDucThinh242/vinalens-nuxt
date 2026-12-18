<!--app/components/NinhBinh3DMap.vue-->
<script setup lang="ts">
import * as THREE from 'three';
import { NINH_BINH_3D_DATA } from '~/data/ninhBinh3DMapData';
import { NINH_BINH_HERITAGE_SPOTS, getLocalizedNinhBinhSpots, type NinhBinhHeritageSpot } from '~/data/ninhBinhSpots';
import { localizeSector } from '~/utils/localeFormat';

const props = withDefaults(
  defineProps<{
    autoEnter3D?: boolean;
    embeddedInLens?: boolean;
  }>(),
  { autoEnter3D: true, embeddedInLens: false }
);

const emit = defineEmits<{
  (e: 'exit-3d'): void;
}>();

const localePath = useLocalePath();
const router = useRouter();
const { locale } = useI18n();
const localizedSpots = computed(() => getLocalizedNinhBinhSpots(locale.value));

interface PartnerPin {
  id: number;
  slug: string;
  name: string;
  sector: string;
  description: string;
  coverUrl: string;
  logoUrl: string | null;
  address: string;
  lon: number;
  lat: number;
  p: THREE.Vector3;
  el: HTMLDivElement;
}

interface HeritagePinRuntime {
  spot: NinhBinhHeritageSpot;
  p: THREE.Vector3;
  el: HTMLDivElement;
}

const canvasRef = ref<HTMLCanvasElement | null>(null);
const fxRef = ref<HTMLCanvasElement | null>(null);
const overlayRootRef = ref<HTMLDivElement | null>(null);

const isDeep = ref(false);
const isBusy = ref(false);
const filterMode = ref<'all' | 'heritage' | 'partner'>('all');
const selectedKind = ref<'heritage' | 'partner' | null>(null);
const selectedIndex = ref<number>(-1);
const hoveredHeritageIndex = ref<number>(-1);
const activePhotoIndex = ref(0);
const cardMinimized = ref(false);

const partners = ref<any[]>([]);

// Fetch approved Ninh Bình businesses (0 when no SMEs onboarded yet)
try {
  const { data } = await useFetch<any>('/api/businesses', {
    query: { province: 'Ninh Bình' },
    server: false,
  });
  watchEffect(() => {
    const list = data.value?.businesses;
    if (Array.isArray(list)) {
      partners.value = list;
    }
  });
} catch {}

// Active spot for LEFT info card (locked selection)
const activeHeritage = computed<NinhBinhHeritageSpot | null>(() => {
  if (selectedKind.value === 'heritage' && selectedIndex.value >= 0) {
    return localizedSpots.value[selectedIndex.value] || null;
  }
  return null;
});

// Active spot for RIGHT gallery preview (hovered takes instant priority, otherwise locked selection)
const previewHeritage = computed<NinhBinhHeritageSpot | null>(() => {
  if (hoveredHeritageIndex.value >= 0) {
    return localizedSpots.value[hoveredHeritageIndex.value] || null;
  }
  if (selectedKind.value === 'heritage' && selectedIndex.value >= 0) {
    return localizedSpots.value[selectedIndex.value] || null;
  }
  return null;
});

const activePartner = computed<any | null>(() => {
  if (selectedKind.value === 'partner' && selectedIndex.value >= 0) {
    return partners.value[selectedIndex.value] || null;
  }
  return null;
});

watch(previewHeritage, (val) => {
  if (val) activePhotoIndex.value = 0;
});

// Actions exposed to template
let triggerGo: (() => void) | null = null;
let triggerOut: (() => void) | null = null;
let triggerPickHeritage: ((idx: number) => void) | null = null;
let triggerPickPartner: ((idx: number) => void) | null = null;
let triggerResetView: (() => void) | null = null;

const stepHeritage = (dir: number) => {
  if (isBusy.value || !isDeep.value) return;
  const total = NINH_BINH_HERITAGE_SPOTS.length;
  const next =
    selectedKind.value !== 'heritage' || selectedIndex.value < 0
      ? dir > 0
        ? 0
        : total - 1
      : (selectedIndex.value + dir + total) % total;
  triggerPickHeritage?.(next);
};

const handleBack = () => {
  if (selectedIndex.value >= 0) {
    selectedKind.value = null;
    selectedIndex.value = -1;
    hoveredHeritageIndex.value = -1;
    triggerResetView?.();
  } else {
    triggerOut?.();
  }
};

const goToGalleryPhoto = (idx: number) => {
  activePhotoIndex.value = idx;
};

onMounted(() => {
  const cv = canvasRef.value;
  const fx = fxRef.value;
  const overlayRoot = overlayRootRef.value;
  if (!cv || !fx || !overlayRoot) return;

  const S = 0.1;
  const DN = 0.08;
  const DD = 0.5;
  const cx = 222.2 * S;
  const cz = 182.8 * S;
  const ox = 42.5;
  const oz = 45.5;
  const GEO = (lon: number, lat: number): [number, number] => [
    10 + (lon - 102.14) * 54,
    10 + (23.39 - lat) * 56.8,
  ];

  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(38, 1, 0.1, 600);
  scene.add(new THREE.HemisphereLight(0xeaf3ff, 0x3a4a2c, 0.62));

  const sun = new THREE.DirectionalLight(0xffe6b5, 1.08);
  sun.position.set(cx - 3.5, 5.5, cz + 3.5);
  sun.target.position.set(cx, 0, cz);
  scene.add(sun);
  scene.add(sun.target);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.015;
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.5, far: 20 });
  sun.shadow.camera.updateProjectionMatrix();

  const sea = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshBasicMaterial());
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(44, -0.02, 45);
  scene.add(sea);

  const applyTheme = () => {
    const dark = document.documentElement.classList.contains('dark');
    const bgHex = dark ? '#0d110e' : '#e8eee3';
    const seaHex = dark ? '#0e2527' : '#c3d6d3';
    const b = new THREE.Color(bgHex);
    scene.background = b;
    if (!scene.fog) scene.fog = new THREE.Fog(b, 1e3, 2e3);
    scene.fog.color.copy(b);
    sea.material.color.set(seaHex);
  };
  applyTheme();
  const themeObserver = new MutationObserver(applyTheme);
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

  const mk = (rings: number[][], top: number, side: number, outline: number) => {
    const shapes = rings.map((r) => {
      const s = new THREE.Shape();
      for (let i = 0; i < r.length; i += 2) {
        const x = r[i]! * S;
        const y = -r[i + 1]! * S;
        if (i) s.lineTo(x, y);
        else s.moveTo(x, y);
      }
      return s;
    });
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shapes, { depth: 1, bevelEnabled: false }), [
      new THREE.MeshStandardMaterial({ color: top, roughness: 0.9, flatShading: true }),
      new THREE.MeshStandardMaterial({ color: side, roughness: 0.95 }),
    ]);
    m.rotation.x = -Math.PI / 2;
    scene.add(m);

    const lm = new THREE.LineBasicMaterial({ color: outline });
    rings.forEach((r) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i < r.length; i += 2) {
        pts.push(new THREE.Vector3(r[i]! * S, -r[i + 1]! * S, 1.002));
      }
      const line = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), lm);
      m.add(line);
    });
    return m;
  };

  const nb = mk(NINH_BINH_3D_DATA.nb, 0x72954f, 0x3f5a31, 0xf1e34a);
  const nbr = NINH_BINH_3D_DATA.p.map((d) => ({
    d,
    m: mk(d.r, 0x3b4a37, 0x2a3527, 0x6f7d68),
    p: null as THREE.Vector3 | null,
    el: null as HTMLDivElement | null,
  }));
  const cT = [new THREE.Color(0x72954f), new THREE.Color(0x86b25c)];
  const cS = [new THREE.Color(0x4a6a3a), new THREE.Color(0x203519)];
  const oT = [new THREE.Color(0x3b4a37), new THREE.Color(0x1f281d)];
  const oS = [new THREE.Color(0x2a3527), new THREE.Color(0x151c14)];

  // Stylized terrain props for Ninh Binh
  const propsGroup = new THREE.Group();
  scene.add(propsGroup);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const gs = () => (rnd() + rnd() + rnd() - 1.5) * 1.6;
  const inside = (x: number, y: number, r: number[]) => {
    let c = false;
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
      if ((r[i + 1]! > y) !== (r[j + 1]! > y) && x < ((r[j]! - r[i]!) * (y - r[i + 1]!)) / (r[j + 1]! - r[i + 1]!) + r[i]!) {
        c = !c;
      }
    }
    return c;
  };
  const NB = NINH_BINH_3D_DATA.nb[0]!;
  const W2 = (lon: number, lat: number): [number, number] => {
    const [gx, gy] = GEO(lon, lat);
    return [gx * S, gy * S];
  };
  let x0 = 1e9;
  let x1 = -1e9;
  let z0 = 1e9;
  let z1 = -1e9;
  for (let i = 0; i < NB.length; i += 2) {
    x0 = Math.min(x0, NB[i]! * S);
    x1 = Math.max(x1, NB[i]! * S);
    z0 = Math.min(z0, NB[i + 1]! * S);
    z1 = Math.max(z1, NB[i + 1]! * S);
  }

  const RIV: Array<[number, Array<[number, number]>]> = [
    [
      0.075,
      [
        [105.74, 20.41],
        [105.81, 20.385],
        [105.86, 20.34],
        [105.905, 20.31],
        [105.965, 20.275],
        [105.995, 20.225],
        [106.035, 20.165],
        [106.07, 20.09],
        [106.09, 19.99],
      ],
    ],
    [
      0.042,
      [
        [105.875, 20.25],
        [105.9, 20.228],
        [105.928, 20.205],
        [105.96, 20.205],
        [105.995, 20.225],
      ],
    ],
  ];
  const curves = RIV.map(([w, pts]) => ({
    w,
    c: new THREE.CatmullRomCurve3(
      pts.map((q) => {
        const [x, z] = W2(q[0], q[1]);
        return new THREE.Vector3(x, 0, z);
      })
    ),
  }));
  const rivPts: Array<[number, number, number]> = curves.flatMap((o) =>
    o.c.getPoints(120).map((p) => [p.x, p.z, o.w] as [number, number, number])
  );
  const hotW = NINH_BINH_HERITAGE_SPOTS.map((h) => W2(h.lon, h.lat));
  const free = (x: number, z: number, r: number) =>
    inside(x / S, z / S, NB) &&
    !hotW.some((p) => Math.hypot(p[0] - x, p[1] - z) < r + 0.13) &&
    !rivPts.some((p) => Math.hypot(p[0] - x, p[1] - z) < r * 0.75 + p[2]);

  // Ground canvas texture (paddies + rivers)
  let groundMat: THREE.MeshStandardMaterial;
  {
    const PX = 1536;
    const k = PX / Math.max(x1 - x0, z1 - z0);
    const tc = document.createElement('canvas');
    tc.width = Math.ceil((x1 - x0) * k);
    tc.height = Math.ceil((z1 - z0) * k);
    const g = tc.getContext('2d')!;
    g.fillStyle = '#7fa84f';
    g.fillRect(0, 0, tc.width, tc.height);
    const pal = ['#8db655', '#9ec05f', '#a6b75a', '#709c48', '#b8b85a'];
    for (let i = 0; i < 650; i++) {
      g.fillStyle = pal[i % pal.length]!;
      g.save();
      g.translate(rnd() * tc.width, rnd() * tc.height);
      g.rotate(rnd() * 3);
      g.fillRect(-16, -9, 14 + rnd() * 26, 8 + rnd() * 14);
      g.restore();
    }
    for (let i = 0; i < 80; i++) {
      const x = rnd() * tc.width;
      const y = rnd() * tc.height;
      const r = 35 + rnd() * 90;
      const q = g.createRadialGradient(x, y, 0, x, y, r);
      q.addColorStop(0, `rgba(38,82,35,${0.1 + rnd() * 0.22})`);
      q.addColorStop(1, 'rgba(38,82,35,0)');
      g.fillStyle = q;
      g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    g.lineCap = g.lineJoin = 'round';
    curves.forEach((o) => {
      const p = o.c.getPoints(160);
      (
        [
          [2.5, 'rgba(216,226,160,.55)'],
          [1.75, '#3f8f8a'],
          [0.8, '#62b3aa'],
        ] as Array<[number, string]>
      ).forEach(([m, col]) => {
        g.beginPath();
        p.forEach((q) => g.lineTo((q.x - x0) * k, (q.z - z0) * k));
        g.strokeStyle = col;
        g.lineWidth = o.w * k * m;
        g.stroke();
      });
    });
    {
      const [x, z] = W2(105.868, 20.39);
      (
        [
          [1.15, 'rgba(216,226,160,.5)'],
          [1, '#4d9d96'],
        ] as Array<[number, string]>
      ).forEach(([m, col]) => {
        g.fillStyle = col;
        g.beginPath();
        g.ellipse((x - x0) * k, (z - z0) * k, 0.3 * k * m, 0.15 * k * m, -0.5, 0, 7);
        g.fill();
      });
      rivPts.push([x, z, 0.22]);
    }
    const sh = new THREE.Shape();
    for (let i = 0; i < NB.length; i += 2) {
      if (i) sh.lineTo(NB[i]! * S, -NB[i + 1]! * S);
      else sh.moveTo(NB[i]! * S, -NB[i + 1]! * S);
    }
    const ge = new THREE.ShapeGeometry(sh);
    const P = ge.attributes.position!;
    const uv = ge.attributes.uv!;
    for (let i = 0; i < P.count; i++) {
      uv.setXY(i, (P.getX(i) - x0) / (x1 - x0), 1 - (-P.getY(i) - z0) / (z1 - z0));
    }
    const tex = new THREE.CanvasTexture(tc);
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    groundMat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 1,
      transparent: true,
      color: 0xc4cdb8,
    });
    const m = new THREE.Mesh(ge, groundMat);
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.006;
    m.receiveShadow = true;
    propsGroup.add(m);
  }

  // Limestone karst domes
  const domeMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true });
  const dome = (r: number, h: number) => {
    const g = new THREE.SphereGeometry(1, 14, 9, 0, Math.PI * 2, 0, Math.PI / 2);
    const P = g.attributes.position!;
    const C: number[] = [];
    const ph = rnd() * 9;
    const q = new THREE.Color();
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i);
      const y = P.getY(i);
      const z = P.getZ(i);
      const a = Math.atan2(z, x);
      const n = 1 + 0.17 * Math.sin(3 * a + ph) + 0.1 * Math.sin(5 * a + 2 * ph + y * 4) + 0.07 * Math.sin(y * 9 + ph);
      const rr = (r * n * Math.pow(Math.max(0, 1 - Math.pow(y, 2.3)), 0.5)) / Math.max(0.001, Math.hypot(x, z));
      P.setXYZ(i, x * rr, y * h * (1 + 0.07 * Math.sin(2 * a + ph)), z * rr);
      const rock = y < 0.62 && Math.sin(2 * a + ph * 3) + 0.55 * Math.sin(5 * a + y * 6) > 0.55;
      q.set(rock ? 0xb9bcae : y > 0.55 ? 0x4f7d33 : 0x3e6a2c).multiplyScalar(0.86 + 0.28 * Math.abs(Math.sin(i * 12.9)));
      C.push(q.r, q.g, q.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, domeMat);
    m.castShadow = m.receiveShadow = true;
    return m;
  };
  (
    [
      [105.915, 20.24, 85, 0.055, 1],
      [105.85, 20.37, 32, 0.038, 0.85],
      [105.7, 20.31, 34, 0.055, 0.65],
    ] as Array<[number, number, number, number, number]>
  ).forEach(([lo, la, n, sg, hs]) => {
    for (let t = 0, k = 0; k < n && t < n * 8; t++) {
      const [x, z] = W2(lo + gs() * sg, la + gs() * sg);
      const r = 0.07 + rnd() * 0.1;
      if (!free(x, z, r)) continue;
      k++;
      const m = dome(r, (0.17 + rnd() * 0.27) * hs);
      m.position.set(x, 0, z);
      m.rotation.y = rnd() * 6;
      propsGroup.add(m);
    }
  });

  // Forest trees
  {
    const pts: Array<[number, number, boolean]> = [];
    for (let t = 0; t < 2500 && pts.length < 520; t++) {
      const f = rnd() < 0.65;
      const [x, z] = f
        ? W2(105.66 + gs() * 0.075, 20.31 + gs() * 0.065)
        : W2(105.91 + gs() * 0.1, 20.28 + gs() * 0.11);
      if (free(x, z, 0.02)) pts.push([x, z, f]);
    }
    const im = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(1, 0),
      new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }),
      pts.length
    );
    const o = new THREE.Object3D();
    const q = new THREE.Color();
    pts.forEach(([x, z, f], i) => {
      const s = 0.022 + rnd() * (f ? 0.04 : 0.022);
      o.position.set(x, s, z);
      o.scale.set(s, s * 1.35, s);
      o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
      im.setColorAt(i, q.setHSL(0.27 + rnd() * 0.05, 0.45, 0.15 + rnd() * 0.12));
    });
    im.castShadow = true;
    propsGroup.add(im);
  }

  // Landmarks & boats
  {
    const M = (c: number) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, flatShading: true });
    const stone = M(0xc9c3b2);
    const roof = M(0x9a3f2b);
    const dark = M(0x5d5a52);
    const add = (G: THREE.Group, geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, ry = 0) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.rotation.y = ry;
      m.castShadow = true;
      G.add(m);
    };
    const B = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
    const Cn = (r: number, h: number) => new THREE.ConeGeometry(r, h, 4);
    const at = (i: number, dx: number, dz: number) => {
      const G = new THREE.Group();
      G.position.set(hotW[i]![0] + dx, 0, hotW[i]![1] + dz);
      G.scale.setScalar(0.7);
      propsGroup.add(G);
      return G;
    };
    let G = at(2, -0.12, -0.1);
    for (let i = 0; i < 5; i++) {
      const w = 0.13 - i * 0.017;
      add(G, B(w * 0.7, 0.065, w * 0.7), stone, 0, 0.033 + i * 0.085, 0);
      add(G, Cn(w, 0.045), roof, 0, 0.087 + i * 0.085, 0, Math.PI / 4);
    }
    G = at(3, -0.11, -0.11);
    add(G, B(0.24, 0.1, 0.08), stone, 0, 0.05, 0);
    add(G, B(0.13, 0.065, 0.07), stone, 0, 0.132, 0);
    add(G, Cn(0.12, 0.065), roof, 0, 0.198, 0, Math.PI / 4);
    G = at(6, 0.02, -0.24);
    add(G, B(0.28, 0.1, 0.14), stone, 0, 0.05, 0);
    add(G, Cn(0.19, 0.1), dark, 0, 0.15, 0, Math.PI / 4);
    [-0.14, 0.14].forEach((x) => {
      add(G, B(0.055, 0.21, 0.055), stone, x, 0.105, 0.07);
      add(G, Cn(0.052, 0.07), dark, x, 0.245, 0.07, Math.PI / 4);
    });
    const hull = M(0x7a5130);
    const hat = M(0xf0dfa0);
    (
      [
        [0, 0.42],
        [0, 0.5],
        [1, 0.35],
        [1, 0.62],
      ] as Array<[number, number]>
    ).forEach(([ci, u]) => {
      const p = curves[ci]!.c.getPoint(u);
      const d = curves[ci]!.c.getTangent(u);
      const T = new THREE.Group();
      T.position.set(p.x, 0.008, p.z);
      T.rotation.y = Math.atan2(-d.z, d.x);
      add(T, B(0.085, 0.016, 0.026), hull, 0, 0.008, 0);
      add(T, new THREE.ConeGeometry(0.02, 0.022, 8), hat, 0, 0.038, 0);
      propsGroup.add(T);
    });
  }

  // Villages
  {
    const hills = propsGroup.children
      .filter((m: any) => m.material === domeMat)
      .map((m: any) => {
        m.geometry.computeBoundingSphere();
        return [m.position.x, m.position.z, m.geometry.boundingSphere.radius * 0.55] as [number, number, number];
      });
    const ok = (x: number, z: number, r: number) =>
      free(x, z, r) && !hills.some((p) => Math.hypot(p[0] - x, p[1] - z) < p[2] + r);
    const C: Array<[number, number]> = [];
    const H: Array<[number, number, number, number]> = [];
    const T: Array<[number, number]> = [];
    const village = (x: number, z: number, n: number) => {
      const R0 = 0.035 * Math.sqrt(n);
      const a = rnd() * 3;
      C.push([x, z]);
      for (let t = 0, k = 0; k < n && t < n * 10; t++) {
        const px = x + gs() * R0;
        const pz = z + gs() * R0 * 0.7;
        if (!ok(px, pz, 0.025) || H.some((h) => Math.hypot(h[0] - px, h[1] - pz) < 0.04)) continue;
        H.push([px, pz, a + (rnd() < 0.5 ? 0 : Math.PI / 2) + (rnd() - 0.5) * 0.35, 0.8 + rnd() * 0.45]);
        k++;
        if (rnd() < 0.35) {
          const tx = px + (rnd() - 0.5) * 0.09;
          const tz = pz + (rnd() - 0.5) * 0.09;
          if (ok(tx, tz, 0.015)) T.push([tx, tz]);
        }
      }
    };
    rivPts
      .filter((_, i) => i % 14 === 5)
      .forEach((p) => {
        const d = p[2] + 0.11;
        const g = rnd() * 6.28;
        village(p[0] + Math.cos(g) * d, p[1] + Math.sin(g) * d, (10 + rnd() * 14) | 0);
      });
    for (let t = 0; t < 4000 && C.length < 68; t++) {
      const x = x0 + rnd() * (x1 - x0);
      const z = z0 + rnd() * (z1 - z0);
      if (!ok(x, z, 0.06) || C.some((c) => Math.hypot(c[0] - x, c[1] - z) < 0.42)) continue;
      village(x, z, (6 + rnd() * 15) | 0);
    }
    const o = new THREE.Object3D();
    const q = new THREE.Color();
    const inst = <TItem,>(
      geo: THREE.BufferGeometry,
      list: TItem[],
      f: (item: TItem) => void,
      pal: number[]
    ) => {
      const im = new THREE.InstancedMesh(
        geo,
        new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }),
        list.length
      );
      list.forEach((h, i) => {
        o.rotation.set(0, 0, 0);
        f(h);
        o.updateMatrix();
        im.setMatrixAt(i, o.matrix);
        im.setColorAt(i, q.set(pal[(i * 7) % pal.length]!));
      });
      im.castShadow = im.receiveShadow = true;
      propsGroup.add(im);
    };
    const roofGeo = new THREE.CylinderGeometry(1, 1, 1, 3, 1);
    roofGeo.rotateZ(Math.PI / 2);
    roofGeo.rotateX(-Math.PI / 2);
    inst(
      new THREE.BoxGeometry(1, 1, 1),
      H,
      ([x, z, a, v]) => {
        o.position.set(x, 0.014 * v, z);
        o.rotation.y = a;
        o.scale.set(0.052 * v, 0.028 * v, 0.032 * v);
      },
      [0xf3ead3, 0xeadcb8, 0xf7f1e3, 0xe6cf9f]
    );
    inst(
      roofGeo,
      H,
      ([x, z, a, v]) => {
        o.position.set(x, 0.028 * v + 0.009 * v, z);
        o.rotation.y = a;
        o.scale.set(0.06 * v, 0.018 * v, 0.025 * v);
      },
      [0xc4492e, 0xa93a26, 0xd4663a, 0xb65334, 0x8f3524]
    );
    if (T.length) {
      inst(
        new THREE.IcosahedronGeometry(1, 0),
        T,
        ([x, z]) => {
          o.position.set(x, 0.026, z);
          o.scale.set(0.021, 0.03, 0.021);
        },
        [0x2f5d24, 0x3d6f2c, 0x4b7d31]
      );
    }
  }

  // HTML Labels & Pins inside overlayRoot
  const mkEl = (cls: string, html: string) => {
    const e = document.createElement('div');
    e.className = cls;
    e.innerHTML = html;
    overlayRoot.appendChild(e);
    return e;
  };

  nbr.forEach((o) => {
    if (!o.d.nei) return;
    const flat = o.d.r.flat();
    const xs = flat.filter((_, i) => !(i % 2));
    const ys = flat.filter((_, i) => i % 2);
    o.p = new THREE.Vector3(
      ((Math.min(...xs) + Math.max(...xs)) / 2) * S,
      0.1,
      ((Math.min(...ys) + Math.max(...ys)) / 2) * S
    );
    o.el = mkEl('nb-nl', o.d.n);
  });

  {
    const g = new THREE.BufferGeometry();
    const a: number[] = [];
    for (let i = 0; i < NINH_BINH_3D_DATA.pts.length; i += 2) {
      a.push(NINH_BINH_3D_DATA.pts[i]! * S, 0.12, NINH_BINH_3D_DATA.pts[i + 1]! * S);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3));
    scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xcfe3b0, size: 2.5, sizeAttenuation: false })));
  }

  const isl = NINH_BINH_3D_DATA.il.map((d) => ({
    p: new THREE.Vector3(d.x * S, 0.2, d.y * S),
    el: mkEl('nb-il', d.n),
  }));

  // Heritage pins (yellow #fbe454)
  const heritagePins: HeritagePinRuntime[] = localizedSpots.value.map((spot, i) => {
    const [x, y] = GEO(spot.lon, spot.lat);
    const el = mkEl('nb-pin nb-pin-heritage', `<i></i><em>${spot.name}</em>`);
    el.addEventListener('mouseenter', () => {
      hoveredHeritageIndex.value = i;
    });
    el.addEventListener('mouseleave', () => {
      if (hoveredHeritageIndex.value === i) hoveredHeritageIndex.value = -1;
    });
    el.addEventListener('click', () => {
      triggerPickHeritage?.(i);
    });
    return { spot, p: new THREE.Vector3(x * S, 0, y * S), el };
  });

  watch(localizedSpots, (spots) => {
    spots.forEach((s, i) => {
      const em = heritagePins[i]?.el.querySelector('em');
      if (em) em.textContent = s.name;
    });
  });

  // Partner pins (B2B green #54713d icon badges + 3D mini buildings on terrain)
  const partnerPins: PartnerPin[] = [];
  const partner3DGroup = new THREE.Group();
  propsGroup.add(partner3DGroup);

  const getPartnerKind = (sector: string, slug?: string, name?: string): 'boat' | 'village' | 'cafe' | 'house' => {
    const s = `${sector || ''} ${slug || ''} ${name || ''}`.toLowerCase();
    if (s.includes('thuyền') || s.includes('ben-thuyen') || s.includes('tour') || s.includes('trải nghiệm')) {
      return 'boat';
    }
    if (s.includes('làng nghề') || s.includes('thủ công') || s.includes('lang-nghe')) {
      return 'village';
    }
    if (s.includes('đặc sản') || s.includes('coffee') || s.includes('ẩm thực')) {
      return 'cafe';
    }
    return 'house';
  };

  const getPartnerIconSvg = (kind: 'boat' | 'village' | 'cafe' | 'house') => {
    if (kind === 'cafe') {
      return '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" x2="6" y1="2" y2="4"/><line x1="10" x2="10" y1="2" y2="4"/><line x1="14" x2="14" y1="2" y2="4"/></svg>';
    }
    if (kind === 'village') {
      // Icon cụm nhiều ngôi nhà (Làng nghề)
      return '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 8.2 12 4.5l4 3.7"/><path d="M1.5 13 6.5 9l5 4"/><path d="M3 12v8h7v-8"/><path d="M12.5 13 17.5 9l5 4"/><path d="M14 12v8h7v-8"/></svg>';
    }
    if (kind === 'boat') {
      // Icon chiếc thuyền trên sông (Bến thuyền Tam Cốc)
      return '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M6 13.5V10a1.5 1.5 0 0 1 1.5-1.5h9A1.5 1.5 0 0 1 18 10v3.5"/><path d="M9.5 8.5V6h5v2.5"/><path d="M2 13.5h20l-2.8 4.3a2 2 0 0 1-1.7.9H6.5a2 2 0 0 1-1.7-.9L2 13.5Z"/><path d="M2 21.2c2-.8 4-.8 6 0s4 .8 6 0 4-.8 6 0"/></svg>';
    }
    return '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/><path d="M9.5 20v-6h5v6"/></svg>';
  };

  const syncPartnerPins = () => {
    partnerPins.forEach((pp) => pp.el.remove());
    partnerPins.length = 0;
    while (partner3DGroup.children.length) {
      partner3DGroup.remove(partner3DGroup.children[0]!);
    }

    const wallMat = new THREE.MeshStandardMaterial({ color: 0xfbf8ee, roughness: 0.85, flatShading: true });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x54713d, roughness: 0.85, flatShading: true });
    const tileRoofMat = new THREE.MeshStandardMaterial({ color: 0xb85233, roughness: 0.88, flatShading: true });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.85, flatShading: true });
    const accentMat = new THREE.MeshStandardMaterial({ color: 0xfbe454, roughness: 0.7, flatShading: true });

    const makeMiniHouse = (w: number, h: number, d: number, rMat: THREE.Material) => {
      const hg = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
      base.position.y = h * 0.5;
      base.castShadow = true;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.88, h * 0.85, 4), rMat);
      roof.position.y = h + h * 0.42;
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = true;
      hg.add(base, roof);
      return hg;
    };

    partners.value.forEach((biz, idx) => {
      const lon = biz.geo_lng != null ? Number(biz.geo_lng) : 105.92 + (idx % 3) * 0.03;
      const lat = biz.geo_lat != null ? Number(biz.geo_lat) : 20.23 + Math.floor(idx / 3) * 0.025;
      const [x, y] = GEO(lon, lat);
      const wx = x * S;
      const wz = y * S;
      const kind = getPartnerKind(biz.sector || '', biz.slug, biz.name);

      // Dựng mô hình 3D thu nhỏ trên địa hình theo đúng loại hình (Thuyền / Cụm nhà làng nghề / Nhà đơn)
      const bGroup = new THREE.Group();
      bGroup.position.set(wx, 0, wz);

      if (kind === 'boat') {
        const boat = new THREE.Group();
        boat.rotation.y = -0.35;
        const hullMid = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.042, 0.085), woodMat);
        hullMid.position.y = 0.024;
        hullMid.castShadow = true;
        const prow = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.08, 4), woodMat);
        prow.rotation.z = -Math.PI / 2;
        prow.rotation.x = Math.PI / 4;
        prow.position.set(0.125, 0.028, 0);
        prow.castShadow = true;
        const stern = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.08, 4), woodMat);
        stern.rotation.z = Math.PI / 2;
        stern.rotation.x = Math.PI / 4;
        stern.position.set(-0.125, 0.028, 0);
        stern.castShadow = true;
        const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.048, 0.068), roofMat);
        canopy.position.y = 0.068;
        canopy.castShadow = true;
        boat.add(hullMid, prow, stern, canopy);
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 10), accentMat);
        beacon.position.y = 0.17;
        bGroup.add(boat, beacon);
      } else if (kind === 'village') {
        const hCenter = makeMiniHouse(0.13, 0.08, 0.11, roofMat);
        hCenter.position.set(0, 0, -0.02);
        const hLeft = makeMiniHouse(0.095, 0.062, 0.085, tileRoofMat);
        hLeft.position.set(-0.105, 0, 0.055);
        hLeft.rotation.y = 0.28;
        const hRight = makeMiniHouse(0.095, 0.062, 0.085, tileRoofMat);
        hRight.position.set(0.105, 0, 0.05);
        hRight.rotation.y = -0.24;
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), accentMat);
        beacon.position.y = 0.21;
        bGroup.add(hCenter, hLeft, hRight, beacon);
      } else {
        const hMain = makeMiniHouse(0.16, 0.09, 0.14, roofMat);
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), accentMat);
        beacon.position.y = 0.21;
        bGroup.add(hMain, beacon);
      }
      partner3DGroup.add(bGroup);

      // Pin dạng Icon tròn gọn đẹp; tên chỉ bung ra khi hover hoặc đang chọn
      const iconHtml = getPartnerIconSvg(kind);
      const el = mkEl('nb-pin nb-pin-partner', `<span class="nb-pin-ico">${iconHtml}</span><em>${biz.name}</em>`);
      el.addEventListener('click', () => {
        triggerPickPartner?.(idx);
      });
      partnerPins.push({
        id: biz.id,
        slug: biz.slug,
        name: biz.name,
        sector: biz.sector || 'Đối tác B2B',
        description: biz.description || '',
        coverUrl: biz.cover_url || '/images/atlas/ninh-binh-01.jpg',
        logoUrl: biz.logo_url || null,
        address: biz.address || 'Ninh Bình',
        lon,
        lat,
        p: new THREE.Vector3(wx, 0, wz),
        el,
      });
    });
  };
  watch(partners, syncPartnerPins, { immediate: true });

  // Camera & tween state
  const V = { tx: ox, tz: oz, az: 0, pol: 0.03, dist: 140, k: 0 };
  let tw: { f: typeof V; t: Partial<typeof V>; t0: number; ms: number; cb?: () => void } | null = null;
  let deep = false;
  const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const cl = (p: number) => Math.max(0, Math.min(1, p));
  const fly = (to: Partial<typeof V>, ms: number, cb?: () => void) => {
    tw = { f: { ...V }, t: to, t0: performance.now(), ms, cb };
  };
  const dd = () => 8.4 * Math.max(1, 1.2 / cam.aspect);
  const ovDist = () => Math.max(47.5, 43.5 / cam.aspect) / Math.tan(0.3316) * 1.06;

  const fc = fx.getContext('2d')!;
  const cloud = (swap: () => void, done?: () => void) => {
    if (isBusy.value) return;
    isBusy.value = true;
    const w = overlayRoot.clientWidth || window.innerWidth;
    const h = overlayRoot.clientHeight || window.innerHeight;
    const W = (fx.width = Math.ceil(w / 2));
    const H = (fx.height = Math.ceil(h / 2));
    const Ws = 2.4 * W;
    const T = 2200;
    const t0 = performance.now();
    const P = Array.from({ length: 110 }, () => ({
      u: Math.random(),
      y: Math.random() * 1.2 - 0.1,
      r: (0.18 + Math.random() * 0.3) * Math.max(H, W * 0.6),
      a: 0.5 + Math.random() * 0.45,
    }));
    let sw = false;
    const frame = (now: number) => {
      const p = Math.min(1, (now - t0) / T);
      const s = -Ws + p * (Ws + W);
      if (p >= 0.5 && !sw) {
        sw = true;
        swap();
      }
      fc.clearRect(0, 0, W, H);
      P.forEach((c) => {
        const x = s + c.u * Ws;
        const y = c.y * H;
        const g = fc.createRadialGradient(x, y, 0, x, y, c.r);
        g.addColorStop(0, `rgba(214,226,218,${c.a})`);
        g.addColorStop(1, 'rgba(214,226,218,0)');
        fc.fillStyle = g;
        fc.fillRect(x - c.r, y - c.r, c.r * 2, c.r * 2);
      });
      if (p < 1) requestAnimationFrame(frame);
      else {
        fc.clearRect(0, 0, W, H);
        isBusy.value = false;
        done?.();
      }
    };
    requestAnimationFrame(frame);
  };

  triggerGo = () => {
    if (isBusy.value) return;
    // Nhịp 1: Di chuyển camera mượt từ toàn cảnh bản đồ Việt Nam chiếu thẳng về Ninh Bình
    fly(
      {
        tx: cx,
        tz: cz + 0.3,
        az: -0.16,
        pol: 0.42,
        dist: dd() * 1.65,
        k: 0.12,
      },
      1050,
      () => {
        // Nhịp 2: Lướt mây nhẹ đồng thời dựng khối 3D Ninh Bình nghiêng 45°
        cloud(
          () => {
            tw = null;
            deep = true;
            isDeep.value = true;
            scene.fog!.near = 18;
            scene.fog!.far = 46;
            Object.assign(V, { tx: cx, tz: cz + 0.3, az: -0.28, pol: 0.79, dist: dd(), k: 0.15 });
          },
          () => fly({ k: 1 }, 1400)
        );
      }
    );
  };

  triggerOut = () => {
    cloud(() => {
      tw = null;
      deep = false;
      isDeep.value = false;
      selectedKind.value = null;
      selectedIndex.value = -1;
      hoveredHeritageIndex.value = -1;
      scene.fog!.near = 1e3;
      scene.fog!.far = 2e3;
      Object.assign(V, { tx: ox, tz: oz, az: 0, pol: 0.03, dist: ovDist(), k: 0 });
    });
  };

  triggerPickHeritage = (idx: number) => {
    const target = heritagePins[idx];
    if (!target) return;
    selectedKind.value = 'heritage';
    selectedIndex.value = idx;
    cardMinimized.value = false;
    fly(
      {
        tx: target.p.x,
        tz: target.p.z,
        az: V.az,
        pol: 0.85,
        dist: 3.8 * Math.max(1, 1.1 / cam.aspect),
        k: 1,
      },
      1200
    );
  };

  triggerPickPartner = (idx: number) => {
    const target = partnerPins[idx];
    if (!target) return;
    selectedKind.value = 'partner';
    selectedIndex.value = idx;
    cardMinimized.value = false;
    fly(
      {
        tx: target.p.x,
        tz: target.p.z,
        az: V.az,
        pol: 0.85,
        dist: 3.8 * Math.max(1, 1.1 / cam.aspect),
        k: 1,
      },
      1200
    );
  };

  triggerResetView = () => {
    fly({ tx: cx, tz: cz + 0.3, az: -0.28, pol: 0.79, dist: dd(), k: 1 }, 1200);
  };

  // Drag / wheel / keyboard
  let drag: [number, number] | null = null;
  const onPointerDown = (e: PointerEvent) => {
    if (deep && !tw) {
      drag = [e.clientX, e.clientY];
      cv.setPointerCapture(e.pointerId);
    }
  };
  const onPointerMove = (e: PointerEvent) => {
    if (!drag) return;
    V.az = Math.max(-1.25, Math.min(1.25, V.az - (e.clientX - drag[0]) * 0.005));
    V.pol = Math.max(0.3, Math.min(1.15, V.pol + (e.clientY - drag[1]) * 0.004));
    drag = [e.clientX, e.clientY];
  };
  const onPointerUp = () => {
    drag = null;
  };
  const onWheel = (e: WheelEvent) => {
    if (deep && !tw) {
      e.preventDefault();
      V.dist = Math.max(3, Math.min(16, V.dist * Math.exp(e.deltaY * 0.001)));
    }
  };
  const onDblClick = () => {
    if (deep && !tw) fly({ az: -0.28, pol: 0.79, dist: dd(), tx: cx, tz: cz + 0.3 }, 900);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') stepHeritage(1);
    if (e.key === 'ArrowLeft') stepHeritage(-1);
  };

  cv.addEventListener('pointerdown', onPointerDown);
  cv.addEventListener('pointermove', onPointerMove);
  cv.addEventListener('pointerup', onPointerUp);
  cv.addEventListener('pointercancel', onPointerUp);
  cv.addEventListener('wheel', onWheel, { passive: false });
  cv.addEventListener('dblclick', onDblClick);
  window.addEventListener('keydown', onKeyDown);

  const resize = () => {
    const w = overlayRoot.clientWidth || window.innerWidth;
    const h = overlayRoot.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    if (!deep) V.dist = ovDist();
  };
  window.addEventListener('resize', resize);
  resize();

  const v3 = new THREE.Vector3();
  const place = (el: HTMLElement, p: THREE.Vector3, vis?: boolean) => {
    v3.copy(p).project(cam);
    const w = overlayRoot.clientWidth || window.innerWidth;
    const h = overlayRoot.clientHeight || window.innerHeight;
    el.style.transform = `translate(${(v3.x * 0.5 + 0.5) * w}px,${(-v3.y * 0.5 + 0.5) * h}px)`;
    if (vis !== undefined) el.classList.toggle('show', vis && v3.z < 1);
  };

  let rafId = 0;
  const loop = (now: number) => {
    if (tw) {
      const p = cl((now - tw.t0) / tw.ms);
      const e = ease(p);
      (Object.keys(tw.t) as Array<keyof typeof V>).forEach((k) => {
        const a = tw!.f[k];
        const b = tw!.t[k]!;
        V[k] = a + (b - a) * (k === 'k' ? (b > a ? ease(cl((p - 0.3) / 0.7)) : ease(cl(p / 0.7))) : e);
      });
      if (p >= 1) {
        const c = tw.cb;
        tw = null;
        c?.();
      }
    }

    const sp = Math.sin(V.pol);
    const dep = DN + (DD - DN) * V.k;
    cam.position.set(V.tx + V.dist * sp * Math.sin(V.az), dep * 0.5 + V.dist * Math.cos(V.pol), V.tz + V.dist * sp * Math.cos(V.az));
    cam.lookAt(V.tx, dep * 0.4, V.tz);

    nb.scale.z = dep;
    groundMat.opacity = V.k;
    propsGroup.visible = V.k > 0.01;
    propsGroup.position.y = dep;
    propsGroup.scale.y = Math.max(0.001, V.k);
    nb.material[0]!.color.copy(cT[0]!).lerp(cT[1]!, V.k);
    nb.material[1]!.color.copy(cS[0]!).lerp(cS[1]!, V.k);
    nbr.forEach((o) => {
      o.m.scale.z = DN;
      o.m.material[0]!.color.copy(oT[0]!).lerp(oT[1]!, V.k);
      o.m.material[1]!.color.copy(oS[0]!).lerp(oS[1]!, V.k);
      if (o.el && o.p) place(o.el, o.p);
    });

    const showHeritage = deep && V.k > 0.97 && filterMode.value !== 'partner';
    const showPartner = deep && V.k > 0.97 && filterMode.value !== 'heritage';

    heritagePins.forEach((hp, idx) => {
      hp.p.y = dep + 0.2;
      hp.el.classList.toggle('on', selectedKind.value === 'heritage' && selectedIndex.value === idx);
      place(hp.el, hp.p, showHeritage);
    });

    partnerPins.forEach((pp, idx) => {
      pp.p.y = dep + 0.34;
      pp.el.classList.toggle('on', selectedKind.value === 'partner' && selectedIndex.value === idx);
      place(pp.el, pp.p, showPartner);
    });

    isl.forEach((o) => place(o.el, o.p));

    // Avoid overlapping labels on heritage pins
    const used: DOMRect[] = [];
    heritagePins
      .map((_, i) => i)
      .sort((a, b) => Number(selectedKind.value === 'heritage' && b === selectedIndex.value) - Number(selectedKind.value === 'heritage' && a === selectedIndex.value))
      .forEach((i) => {
        const label = heritagePins[i]!.el.lastElementChild as HTMLElement | null;
        if (!label) return;
        const r = label.getBoundingClientRect();
        const hit = used.some((u) => r.left < u.right + 3 && r.right + 3 > u.left && r.top < u.bottom + 2 && r.bottom + 2 > u.top);
        label.style.opacity = hit ? '0' : '1';
        if (!hit) used.push(r);
      });

    const w = overlayRoot.clientWidth || window.innerWidth;
    const h = overlayRoot.clientHeight || window.innerHeight;
    if (w < 700 && V.k > 0.001) cam.setViewOffset(w, h, 0, h * 0.18 * V.k, w, h);
    else if (cam.view) cam.clearViewOffset();

    renderer.render(scene, cam);
    rafId = requestAnimationFrame(loop);
  };
  rafId = requestAnimationFrame(loop);

  // Auto-fly from 2D to 3D if coming from Wrapped banner
  let autoTimer: ReturnType<typeof setTimeout> | null = null;
  if (props.autoEnter3D) {
    autoTimer = setTimeout(() => {
      triggerGo?.();
    }, 650);
  }

  onBeforeUnmount(() => {
    if (autoTimer) clearTimeout(autoTimer);
    cancelAnimationFrame(rafId);
    themeObserver.disconnect();
    cv.removeEventListener('pointerdown', onPointerDown);
    cv.removeEventListener('pointermove', onPointerMove);
    cv.removeEventListener('pointerup', onPointerUp);
    cv.removeEventListener('pointercancel', onPointerUp);
    cv.removeEventListener('wheel', onWheel);
    cv.removeEventListener('dblclick', onDblClick);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('resize', resize);
    renderer.dispose();
  });
});

const goBackHome = () => {
  if (props.embeddedInLens) {
    emit('exit-3d');
    return;
  }
  if (window.history.length > 1) router.back();
  else router.push(localePath('/'));
};
</script>

<template>
  <div
    ref="overlayRootRef"
    :class="[
      'nb-stage relative w-full overflow-hidden select-none',
      embeddedInLens ? 'h-[calc(100vh-148px)] min-h-[560px]' : 'h-[calc(100vh-64px)] min-h-[560px]',
      { 'is-deep': isDeep },
    ]">
    <canvas ref="canvasRef" class="nb-canvas" />
    <canvas ref="fxRef" class="nb-fx" />

    <!-- Top controls bar -->
    <div class="absolute top-3.5 left-3.5 right-3.5 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
      <div class="flex items-center gap-2 pointer-events-auto">
        <button
          type="button"
          @click="goBackHome"
          class="px-3.5 py-2 rounded-full bg-white/85 dark:bg-[#161b16]/85 backdrop-blur-md border border-black/10 dark:border-white/15 text-xs font-bold text-neutral-900 dark:text-white hover:bg-white dark:hover:bg-[#1e241e] transition shadow-sm">
          {{ embeddedInLens ? $t('nb3d.back_to_map') : $t('nb3d.back_to_home') }}
        </button>
        <button
          v-if="isDeep"
          type="button"
          @click="handleBack"
          class="px-3.5 py-2 rounded-full bg-white/85 dark:bg-[#161b16]/85 backdrop-blur-md border border-black/10 dark:border-white/15 text-xs font-bold text-neutral-900 dark:text-white hover:bg-white dark:hover:bg-[#1e241e] transition shadow-sm">
          {{ selectedIndex >= 0 ? $t('nb3d.back_to_nb_overview') : $t('nb3d.back_to_vn_2d') }}
        </button>
      </div>

      <div
        v-if="isDeep"
        class="pointer-events-auto inline-flex items-center gap-1 p-1 rounded-full bg-white/85 dark:bg-[#161b16]/85 backdrop-blur-md border border-black/10 dark:border-white/15 shadow-sm">
        <button
          type="button"
          @click="filterMode = 'all'"
          :class="[
            'px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-bold transition-all',
            filterMode === 'all'
              ? 'bg-[#54713d] text-white shadow-sm'
              : 'text-neutral-700 dark:text-neutral-300 hover:bg-black/5 dark:hover:bg-white/10',
          ]">
          {{ $t('nb3d.filter_all') }}
        </button>
        <button
          type="button"
          @click="filterMode = 'heritage'"
          :class="[
            'px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-bold transition-all inline-flex items-center gap-1.5',
            filterMode === 'heritage'
              ? 'bg-[#fbe454] text-[#2b2a05] shadow-sm'
              : 'text-neutral-700 dark:text-neutral-300 hover:bg-black/5 dark:hover:bg-white/10',
          ]">
          <span class="w-2 h-2 rounded-full bg-[#f1d93a]" />
          {{ $t('nb3d.filter_heritage', { count: localizedSpots.length }) }}
        </button>
        <button
          type="button"
          @click="filterMode = 'partner'"
          :class="[
            'px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-bold transition-all inline-flex items-center gap-1.5',
            filterMode === 'partner'
              ? 'bg-[#54713d] text-white shadow-sm'
              : 'text-neutral-700 dark:text-neutral-300 hover:bg-black/5 dark:hover:bg-white/10',
          ]">
          <span class="w-2 h-2 rounded-full bg-[#54713d] ring-1 ring-white" />
          {{ $t('nb3d.filter_partners', { count: partners.length }) }}
        </button>
      </div>
    </div>

    <div
      :class="[
        'absolute left-4 right-4 sm:left-6 sm:right-6 bottom-6 z-20 flex flex-col items-start gap-3 transition-all duration-500',
        isDeep ? 'opacity-0 translate-y-4 pointer-events-none' : 'opacity-100 translate-y-0',
      ]">
      <div>
        <p class="text-[11px] font-extrabold tracking-widest uppercase text-[#4f6b36] dark:text-[#fbe454]">
          {{ $t('nb3d.hero_eyebrow') }}
        </p>
        <h1 class="text-3xl sm:text-5xl font-black text-neutral-900 dark:text-white tracking-tight mt-1">
          {{ $t('nb3d.hero_title') }}
        </h1>
      </div>
      <p class="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 max-w-md leading-relaxed">
        {{ $t('nb3d.hero_desc') }}
      </p>
      <button
        type="button"
        @click="triggerGo?.()"
        class="px-5 py-2.5 rounded-full bg-[#fbe454] hover:bg-[#f2d635] text-[#2b2a05] text-sm font-extrabold shadow-lg transition active:scale-95">
        {{ $t('nb3d.hero_cta') }}
      </button>
    </div>

    <aside
      v-if="isDeep"
      :class="[
        'absolute left-3.5 right-3.5 md:right-auto md:w-[330px] bottom-5 z-20 rounded-2xl bg-white/92 dark:bg-[#161b16]/92 backdrop-blur-xl border border-black/10 dark:border-white/15 shadow-2xl transition-all duration-300',
        cardMinimized ? 'p-3' : 'p-3.5',
      ]">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <p class="text-[10px] font-extrabold tracking-wider uppercase text-[#54713d] dark:text-[#fbe454]">
            <template v-if="activePartner">{{ $t('nb3d.partner_eyebrow') }}</template>
            <template v-else-if="activeHeritage">{{ activeHeritage.eyebrow }}</template>
            <template v-else>{{ $t('nb3d.overview_eyebrow') }}</template>
          </p>
          <h2 class="text-lg font-black text-neutral-900 dark:text-white leading-snug mt-0.5 truncate">
            <template v-if="activePartner">{{ activePartner.name }}</template>
            <template v-else-if="activeHeritage">{{ activeHeritage.name }}</template>
            <template v-else>{{ $t('nb3d.overview_title') }}</template>
          </h2>
        </div>

        <button
          type="button"
          @click="cardMinimized = !cardMinimized"
          :aria-label="cardMinimized ? $t('general.expand') : $t('general.collapse')"
          class="w-7 h-7 rounded-full border border-black/10 dark:border-white/15 flex items-center justify-center text-sm font-bold text-neutral-700 dark:text-neutral-200 hover:bg-black/5 dark:hover:bg-white/10 flex-shrink-0">
          {{ cardMinimized ? '+' : '–' }}
        </button>
      </div>

      <template v-if="!cardMinimized">
        <div v-if="activePartner" class="mt-2.5 space-y-2.5">
          <div class="flex items-center gap-2 text-xs text-neutral-600 dark:text-neutral-300">
            <span class="px-2 py-0.5 rounded-full bg-[#54713d]/15 text-[#54713d] dark:text-[#fbe454] font-bold">
              {{ activePartner.sector ? localizeSector(activePartner.sector, locale) : $t('nb3d.local_business_fallback') }}
            </span>
            <span class="truncate">📍 {{ activePartner.address || 'Ninh Bình' }}</span>
          </div>
          <p class="text-xs text-neutral-600 dark:text-neutral-300 line-clamp-2 leading-relaxed">
            {{ activePartner.description || $t('nb3d.partner_desc_fallback') }}
          </p>
          <NuxtLink
            :to="localePath(`/business/${activePartner.slug}`)"
            class="inline-flex items-center justify-center w-full py-2 rounded-full bg-[#54713d] hover:bg-[#435c30] text-white text-xs font-extrabold transition">
            {{ $t('nb3d.view_partner_cta') }}
          </NuxtLink>
        </div>

        <div v-else class="mt-2 space-y-2.5">
          <p class="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
            <template v-if="activeHeritage">{{ activeHeritage.description }}</template>
            <template v-else>
              {{ $t('nb3d.hover_hint') }}
            </template>
          </p>

          <div v-if="activeHeritage" class="text-[11px] text-[#54713d] dark:text-[#fbe454] font-semibold">
            🗓 {{ activeHeritage.bestTime }}
          </div>

          <div v-if="activeHeritage" class="md:hidden space-y-2 pt-1">
            <img
              :src="activeHeritage.photos[activePhotoIndex]?.url"
              :alt="activeHeritage.name"
              class="w-full h-36 object-cover rounded-xl" />
            <div class="flex gap-1.5 overflow-x-auto">
              <button
                v-for="(ph, pIdx) in activeHeritage.photos"
                :key="ph.url"
                type="button"
                @click="goToGalleryPhoto(pIdx)"
                :class="[
                  'w-14 h-10 rounded-lg overflow-hidden border-2 flex-shrink-0 transition',
                  activePhotoIndex === pIdx ? 'border-[#fbe454]' : 'border-transparent opacity-70',
                ]">
                <img :src="ph.url" :alt="ph.caption" class="w-full h-full object-cover" />
              </button>
            </div>
          </div>

          <div class="flex items-center justify-between pt-1">
            <button
              type="button"
              @click="stepHeritage(-1)"
              :aria-label="$t('nb3d.prev_spot')"
              class="w-8 h-8 rounded-full border border-black/15 dark:border-white/15 flex items-center justify-center text-base font-bold text-neutral-800 dark:text-neutral-100 hover:bg-[#fbe454] hover:text-[#2b2a05] hover:border-[#fbe454] transition">
              ‹
            </button>
            <div class="flex items-center gap-1.5">
              <button
                v-for="(s, idx) in localizedSpots"
                :key="s.id"
                type="button"
                :aria-label="s.name"
                @click="triggerPickHeritage?.(idx)"
                :class="[
                  'h-2 rounded-full transition-all',
                  selectedKind === 'heritage' && selectedIndex === idx
                    ? 'w-5 bg-[#fbe454]'
                    : 'w-2 bg-neutral-400/50 hover:bg-neutral-400',
                ]" />
            </div>
            <button
              type="button"
              @click="stepHeritage(1)"
              :aria-label="$t('nb3d.next_spot')"
              class="w-8 h-8 rounded-full border border-black/15 dark:border-white/15 flex items-center justify-center text-base font-bold text-neutral-800 dark:text-neutral-100 hover:bg-[#fbe454] hover:text-[#2b2a05] hover:border-[#fbe454] transition">
              ›
            </button>
          </div>
        </div>
      </template>
    </aside>

    <Transition name="nb-slide">
      <aside
        v-if="isDeep && previewHeritage"
        class="hidden md:flex flex-col fixed md:absolute right-4 top-16 bottom-4 w-[320px] lg:w-[360px] z-20 rounded-2xl bg-white/92 dark:bg-[#161b16]/92 backdrop-blur-xl border border-black/10 dark:border-white/15 shadow-2xl overflow-hidden pointer-events-auto">
        <div class="relative flex-1 min-h-[220px] bg-neutral-900 overflow-hidden group">
          <Transition name="nb-photo-fade" mode="out-in">
            <img
              :key="previewHeritage.id + '-' + activePhotoIndex"
              :src="previewHeritage.photos[activePhotoIndex]?.url"
              :alt="previewHeritage.photos[activePhotoIndex]?.caption || previewHeritage.name"
              class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
          </Transition>
          <div class="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-3.5 text-white">
            <span class="inline-block px-2 py-0.5 rounded-full bg-[#fbe454] text-[#2b2a05] text-[10px] font-black mb-1">
              {{ $t('nb3d.photos_badge', { current: activePhotoIndex + 1, total: previewHeritage.photos.length }) }}
            </span>
            <h3 class="text-base font-extrabold leading-snug">{{ previewHeritage.name }}</h3>
            <p class="text-[11px] text-white/85 line-clamp-2 mt-0.5">
              {{ previewHeritage.photos[activePhotoIndex]?.caption }}
            </p>
          </div>
        </div>

        <div class="p-3.5 space-y-3 border-t border-black/5 dark:border-white/10">
          <div class="grid grid-cols-3 gap-2">
            <button
              v-for="(ph, idx) in previewHeritage.photos"
              :key="ph.url"
              type="button"
              @click="goToGalleryPhoto(idx)"
              :class="[
                'relative aspect-[4/3] rounded-xl overflow-hidden border-2 transition',
                activePhotoIndex === idx
                  ? 'border-[#fbe454] ring-2 ring-[#fbe454]/40'
                  : 'border-transparent opacity-70 hover:opacity-100',
              ]">
              <img :src="ph.url" :alt="ph.caption" class="w-full h-full object-cover" />
            </button>
          </div>

          <div class="space-y-1">
            <div class="text-[10px] font-extrabold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              {{ $t('nb3d.area_highlights') }}
            </div>
            <div class="flex flex-wrap gap-1.5">
              <span
                v-for="tag in previewHeritage.highlights"
                :key="tag"
                class="px-2.5 py-1 rounded-full bg-neutral-100 dark:bg-neutral-800 text-[11px] font-semibold text-neutral-700 dark:text-neutral-200">
                {{ tag }}
              </span>
            </div>
          </div>

          <div class="flex items-center justify-between pt-1 border-t border-black/5 dark:border-white/10">
            <span class="text-[10px] text-neutral-500 dark:text-neutral-400">
              {{ previewHeritage.photos[activePhotoIndex]?.credit }}
            </span>
            <NuxtLink
              :to="localePath('/provinces/ninh-binh')"
              class="text-xs font-extrabold text-[#54713d] dark:text-[#fbe454] hover:underline">
              {{ $t('nb3d.nb_guide_cta') }}
            </NuxtLink>
          </div>
        </div>
      </aside>
    </Transition>
  </div>
</template>

<style scoped>
.nb-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  touch-action: none;
  cursor: grab;
}
.nb-canvas:active {
  cursor: grabbing;
}
.nb-fx {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 15;
}
:deep(.nb-pin),
:deep(.nb-nl),
:deep(.nb-il) {
  position: absolute;
  left: 0;
  top: 0;
  pointer-events: none;
  white-space: nowrap;
  will-change: transform;
  z-index: 12;
}
:deep(.nb-il) {
  font-size: 11px;
  font-weight: 700;
  color: #56624f;
  transition: opacity 0.4s;
}
.dark :deep(.nb-il) {
  color: #a7b1a0;
}
.nb-stage.is-deep :deep(.nb-il) {
  opacity: 0;
}
:deep(.nb-nl) {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.05em;
  color: #182016;
  opacity: 0;
  text-transform: uppercase;
  transition: opacity 0.6s;
}
.dark :deep(.nb-nl) {
  color: #f1f4ec;
}
.nb-stage.is-deep :deep(.nb-nl) {
  opacity: 0.5;
}
:deep(.nb-pin) {
  opacity: 0;
  transition: opacity 0.4s;
  font-weight: 700;
  font-size: 12px;
  cursor: pointer;
}
:deep(.nb-pin.show) {
  opacity: 1;
  pointer-events: auto;
}
:deep(.nb-pin i) {
  position: absolute;
  left: -6px;
  top: -6px;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  transition: transform 0.2s, box-shadow 0.2s;
}
:deep(.nb-pin i::after) {
  content: '';
  position: absolute;
  inset: -4px;
  border-radius: 50%;
  animation: nbPulse 2.2s cubic-bezier(0.22, 1, 0.36, 1) infinite;
}
:deep(.nb-pin-heritage i) {
  background: #f1d93a;
  box-shadow: 0 0 0 4px rgba(241, 217, 58, 0.3);
}
:deep(.nb-pin-heritage i::after) {
  border: 2px solid rgba(241, 217, 58, 0.75);
}
:deep(.nb-pin-heritage:hover i),
:deep(.nb-pin-heritage.on i) {
  transform: scale(1.25);
  box-shadow: 0 0 0 7px rgba(241, 217, 58, 0.48);
}
:deep(.nb-pin-partner .nb-pin-ico) {
  position: absolute;
  left: -14px;
  top: -14px;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: #54713d;
  color: #fbe454;
  border: 2px solid #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35), 0 0 0 4px rgba(84, 113, 61, 0.32);
  transition: transform 0.2s, box-shadow 0.2s;
}
:deep(.nb-pin-partner:hover .nb-pin-ico),
:deep(.nb-pin-partner.on .nb-pin-ico) {
  transform: scale(1.18);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.45), 0 0 0 6px rgba(251, 228, 84, 0.45);
}
:deep(.nb-pin-partner em) {
  left: 20px;
  top: -12px;
  opacity: 0;
  pointer-events: none;
  transform: translateY(3px);
}
:deep(.nb-pin-partner:hover em),
:deep(.nb-pin-partner.on em) {
  opacity: 1;
  transform: translateY(0);
}
@keyframes nbPulse {
  0% {
    transform: scale(0.9);
    opacity: 0.9;
  }
  100% {
    transform: scale(2.3);
    opacity: 0;
  }
}
.nb-photo-fade-enter-active,
.nb-photo-fade-leave-active {
  transition: opacity 220ms cubic-bezier(0.22, 1, 0.36, 1), transform 260ms cubic-bezier(0.22, 1, 0.36, 1);
}
.nb-photo-fade-enter-from {
  opacity: 0;
  transform: scale(1.03);
}
.nb-photo-fade-leave-to {
  opacity: 0;
}
:deep(.nb-pin em) {
  font-style: normal;
  position: absolute;
  left: 12px;
  top: -11px;
  padding: 3px 9px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.9);
  color: #182016;
  border: 1px solid rgba(0, 0, 0, 0.12);
  backdrop-filter: blur(6px);
  transition: opacity 0.25s, transform 0.2s;
}
.dark :deep(.nb-pin em) {
  background: rgba(22, 27, 22, 0.88);
  color: #f1f4ec;
  border-color: rgba(255, 255, 255, 0.15);
}

.nb-slide-enter-active,
.nb-slide-leave-active {
  transition: opacity 0.24s cubic-bezier(0.22, 1, 0.36, 1), transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
}
.nb-slide-enter-from,
.nb-slide-leave-to {
  opacity: 0;
  transform: translateX(18px);
}
</style>
