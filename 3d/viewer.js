import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const MOODS = {
  studio: {
    bg: 0x0a111f,
    floor: 0x0d172a,
    hemiSky: 0xdceeff,
    hemiGround: 0x16213e,
    keyColor: 0xffffff,
    keyIntensity: 2.3,
    rimColor: 0x67e8f9,
    rimIntensity: 1.5,
    panelA: 0xe6f4ff,
    panelB: 0x7ce8ff,
    panelC: 0x5d5cff
  },
  aurora: {
    bg: 0x060c18,
    floor: 0x081326,
    hemiSky: 0x8eeeff,
    hemiGround: 0x151442,
    keyColor: 0x7ce8ff,
    keyIntensity: 2.2,
    rimColor: 0x818cf8,
    rimIntensity: 2.0,
    panelA: 0x7ce8ff,
    panelB: 0x129ea3,
    panelC: 0x4f46e5
  },
  sunset: {
    bg: 0x170e14,
    floor: 0x1f141b,
    hemiSky: 0xffd1b0,
    hemiGround: 0x26122c,
    keyColor: 0xffb37a,
    keyIntensity: 2.5,
    rimColor: 0xc084fc,
    rimIntensity: 1.7,
    panelA: 0xffc799,
    panelB: 0xf472b6,
    panelC: 0x7c3aed
  }
};

function disposeObject(root, skipMaterials) {
  root.traverse(function (child) {
    if (child.geometry) {
      child.geometry.dispose();
    }
    if (!skipMaterials && child.material) {
      if (Array.isArray(child.material)) {
        child.material.forEach(function (mat) { mat.dispose(); });
      } else {
        child.material.dispose();
      }
    }
  });
}

function buildEnvTexture(pmrem, mood) {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(mood.bg);

  const panelGeo = new THREE.PlaneGeometry(6, 4);
  const panels = [
    { pos: [0, 4, 4], rot: [Math.PI / 4, 0, 0], color: mood.panelA },
    { pos: [-5, 2, -2], rot: [0, Math.PI / 2.4, 0], color: mood.panelB },
    { pos: [5, 1, -3], rot: [0, -Math.PI / 2.2, 0], color: mood.panelC }
  ];

  panels.forEach(function (cfg) {
    const mat = new THREE.MeshBasicMaterial({ color: cfg.color, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(panelGeo, mat);
    mesh.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
    mesh.rotation.set(cfg.rot[0], cfg.rot[1], cfg.rot[2]);
    envScene.add(mesh);
  });

  const rt = pmrem.fromScene(envScene, 0.04);
  disposeObject(envScene, false);
  return rt;
}

export function mountViewer(opts) {
  const stageEl = opts.stageEl;
  const canvasEl = opts.canvasEl;
  const onReady = opts.onReady;
  const onStatus = opts.onStatus;
  const onError = opts.onError;

  const fpsEl = document.getElementById('perf-fps');
  const trisEl = document.getElementById('perf-tris');
  const drawsEl = document.getElementById('perf-draws');
  const payloadEl = document.getElementById('meta-payload');
  const dprEl = document.getElementById('meta-dpr');

  const metalnessInput = document.getElementById('metalness-input');
  const metalnessVal = document.getElementById('metalness-val');
  const roughnessInput = document.getElementById('roughness-input');
  const roughnessVal = document.getElementById('roughness-val');
  const wireframeInput = document.getElementById('wireframe-input');
  const colorInput = document.getElementById('color-input');
  const speedInput = document.getElementById('speed-input');
  const speedVal = document.getElementById('speed-val');
  const pulseBtn = document.getElementById('pulse-btn');
  const resetBtn = document.getElementById('reset-btn');
  const presetButtons = document.querySelectorAll('[data-preset]');
  const moodButtons = document.querySelectorAll('[data-mood]');
  const swatchButtons = document.querySelectorAll('[data-color]');

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvasEl,
      antialias: true,
      alpha: false,
      powerPreference: 'default'
    });
  } catch (err) {
    onError('WebGL is unavailable on this browser/device. Showing static preview.');
    return null;
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 60);
  const DEFAULT_CAM = new THREE.Vector3(0, 0.9, 4.9);
  camera.position.copy(DEFAULT_CAM);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 2.2;
  controls.maxDistance = 9.0;
  controls.maxPolarAngle = Math.PI * 0.58;
  controls.autoRotate = !opts.reducedMotion;
  controls.autoRotateSpeed = opts.reducedMotion ? 0 : 1.0;

  if (opts.reducedMotion) {
    speedInput.value = '0';
    speedVal.textContent = '0.0x';
  }

  const hemiLight = new THREE.HemisphereLight(0xdceeff, 0x16213e, 0.75);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.3);
  keyLight.position.set(3.5, 5.2, 4.0);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 16;
  keyLight.shadow.camera.left = -3.2;
  keyLight.shadow.camera.right = 3.2;
  keyLight.shadow.camera.top = 3.2;
  keyLight.shadow.camera.bottom = -3.2;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const rimLight = new THREE.PointLight(0x67e8f9, 1.5, 18);
  rimLight.position.set(-3.4, 2.1, -2.6);
  scene.add(rimLight);

  const stageGroup = new THREE.Group();
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x0d172a,
    roughness: 0.92,
    metalness: 0.06
  });
  const floorMesh = new THREE.Mesh(new THREE.CircleGeometry(3.4, 64), floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = -1.52;
  floorMesh.receiveShadow = true;
  stageGroup.add(floorMesh);

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x7ce8ff,
    transparent: true,
    opacity: 0.3
  });
  const pedestalRing = new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.01, 10, 72), ringMat);
  pedestalRing.rotation.x = Math.PI / 2;
  pedestalRing.position.y = -1.51;
  stageGroup.add(pedestalRing);
  scene.add(stageGroup);

  const pmrem = new THREE.PMREMGenerator(renderer);
  let envRT = null;

  const modelGroup = new THREE.Group();
  scene.add(modelGroup);

  const primaryMat = new THREE.MeshStandardMaterial({
    color: 0x7ce8ff,
    metalness: 0.72,
    roughness: 0.24,
    wireframe: false
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0xa5b4fc,
    emissive: 0x1e3a8a,
    emissiveIntensity: 0.35,
    metalness: 0.85,
    roughness: 0.22,
    wireframe: false
  });

  let isCustomGlb = false;
  let animParts = {};
  let pulseActive = false;
  let pulseTime = 0;

  function applyMood(moodKey) {
    const mood = MOODS[moodKey] || MOODS.studio;
    scene.background = new THREE.Color(mood.bg);
    scene.fog = new THREE.Fog(mood.bg, 9, 20);
    floorMat.color.setHex(mood.floor);
    hemiLight.color.setHex(mood.hemiSky);
    hemiLight.groundColor.setHex(mood.hemiGround);
    keyLight.color.setHex(mood.keyColor);
    keyLight.intensity = mood.keyIntensity;
    rimLight.color.setHex(mood.rimColor);
    rimLight.intensity = mood.rimIntensity;
    ringMat.color.setHex(mood.panelB);

    if (envRT) envRT.dispose();
    envRT = buildEnvTexture(pmrem, mood);
    scene.environment = envRT.texture;

    moodButtons.forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(btn.dataset.mood === moodKey));
    });
  }

  function clearModel() {
    disposeObject(modelGroup, !isCustomGlb);
    while (modelGroup.children.length > 0) {
      modelGroup.remove(modelGroup.children[0]);
    }
    modelGroup.scale.setScalar(1);
    modelGroup.rotation.set(0, 0, 0);
    animParts = {};
  }

  function loadPreset(presetKey) {
    clearModel();
    isCustomGlb = false;

    if (presetKey === 'knot') {
      const knot = new THREE.Mesh(
        new THREE.TorusKnotGeometry(0.76, 0.24, 140, 24),
        primaryMat
      );
      knot.castShadow = true;
      knot.receiveShadow = true;
      modelGroup.add(knot);
      animParts = { core: knot };
    } else if (presetKey === 'crystal') {
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.88, 1), primaryMat);
      crystal.castShadow = true;
      crystal.receiveShadow = true;
      const cage = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.18, 0),
        new THREE.MeshBasicMaterial({
          color: primaryMat.color.clone(),
          wireframe: true,
          transparent: true,
          opacity: 0.45
        })
      );
      modelGroup.add(crystal, cage);
      animParts = { core: crystal, cage: cage };
    } else {
      const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.66, 1), primaryMat);
      core.castShadow = true;
      core.receiveShadow = true;

      const ringA = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.042, 20, 72), accentMat);
      ringA.rotation.x = Math.PI * 0.34;
      ringA.castShadow = true;

      const ringB = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.03, 18, 72), accentMat);
      ringB.rotation.set(-Math.PI * 0.25, Math.PI * 0.18, 0);
      ringB.castShadow = true;

      const nodes = new THREE.Group();
      const nodeGeo = new THREE.OctahedronGeometry(0.08, 0);
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        const node = new THREE.Mesh(nodeGeo, primaryMat);
        node.position.set(Math.cos(angle) * 1.3, Math.sin(angle) * 0.28, Math.sin(angle) * 1.3);
        nodes.add(node);
      }

      modelGroup.add(core, ringA, ringB, nodes);
      animParts = { core: core, ringA: ringA, ringB: ringB, nodes: nodes };
    }

    payloadEl.textContent = '0 KB (procedural)';
    presetButtons.forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(btn.dataset.preset === presetKey));
    });
  }

  function applyMaterialTweaks(changeKey) {
    const colorHex = colorInput.value;
    const metalness = parseFloat(metalnessInput.value);
    const roughness = parseFloat(roughnessInput.value);
    const wireframe = wireframeInput.checked;

    metalnessVal.textContent = metalness.toFixed(2);
    roughnessVal.textContent = roughness.toFixed(2);

    primaryMat.color.set(colorHex);
    primaryMat.metalness = metalness;
    primaryMat.roughness = roughness;
    primaryMat.wireframe = wireframe;

    accentMat.metalness = Math.min(1, metalness + 0.1);
    accentMat.roughness = Math.max(0.06, roughness);
    accentMat.wireframe = wireframe;

    if (animParts.cage && animParts.cage.material) {
      animParts.cage.material.color.set(colorHex);
    }

    if (isCustomGlb) {
      modelGroup.traverse(function (child) {
        if (!child.isMesh || !child.material) return;
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach(function (mat) {
          if (changeKey === 'color' && mat.color) mat.color.set(colorHex);
          if (changeKey === 'metalness' && 'metalness' in mat) mat.metalness = metalness;
          if (changeKey === 'roughness' && 'roughness' in mat) mat.roughness = roughness;
          if (changeKey === 'wireframe' && 'wireframe' in mat) mat.wireframe = wireframe;
          mat.needsUpdate = true;
        });
      });
    }

    swatchButtons.forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(btn.dataset.color.toLowerCase() === colorHex.toLowerCase()));
    });
  }

  const gltfLoader = new GLTFLoader();
  async function loadGlbFile(file) {
    onStatus('Loading ' + file.name + '...');
    try {
      const buffer = await file.arrayBuffer();
      gltfLoader.parse(
        buffer,
        '',
        function (gltf) {
          clearModel();
          isCustomGlb = true;
          const root = gltf.scene;
          const box = new THREE.Box3().setFromObject(root);
          if (!box.isEmpty()) {
            const size = box.getSize(new THREE.Vector3());
            const center = box.getCenter(new THREE.Vector3());
            const maxDim = Math.max(size.x, size.y, size.z, 0.001);
            const scale = 2.3 / maxDim;
            root.scale.setScalar(scale);
            root.position.set(-center.x * scale, -center.y * scale - 0.1, -center.z * scale);
          }
          root.traverse(function (child) {
            if (child.isMesh) {
              child.castShadow = true;
              child.receiveShadow = true;
            }
          });
          modelGroup.add(root);
          presetButtons.forEach(function (btn) { btn.setAttribute('aria-pressed', 'false'); });
          const kb = Math.max(1, Math.round(file.size / 1024));
          payloadEl.textContent = kb + ' KB (.glb)';
          onStatus('Loaded ' + file.name + ' (' + kb + ' KB), auto-centered and scaled.');
        },
        function (err) {
          console.warn('GLTF parse error:', err);
          onStatus('Could not parse that .glb/.gltf file. Try a standard glTF 2.0 binary.');
        }
      );
    } catch (err) {
      console.warn('File read error:', err);
      onStatus('Failed to read dropped file.');
    }
  }

  function resize() {
    const rect = stageEl.getBoundingClientRect();
    const width = Math.max(1, Math.floor(rect.width));
    const height = Math.max(1, Math.floor(rect.height));
    const dprCap = window.innerWidth <= 768 ? 1.5 : 2.0;
    const dpr = Math.min(window.devicePixelRatio || 1, dprCap);

    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    dprEl.textContent = dpr.toFixed(1) + 'x (cap ' + dprCap + 'x)';
  }

  presetButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      loadPreset(btn.dataset.preset);
      onStatus('Switched geometry to ' + btn.textContent + '.');
    });
  });

  moodButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      applyMood(btn.dataset.mood);
      onStatus('Lighting mood set to ' + btn.textContent + '.');
    });
  });

  swatchButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      colorInput.value = btn.dataset.color;
      applyMaterialTweaks('color');
    });
  });

  colorInput.addEventListener('input', function () { applyMaterialTweaks('color'); });
  metalnessInput.addEventListener('input', function () { applyMaterialTweaks('metalness'); });
  roughnessInput.addEventListener('input', function () { applyMaterialTweaks('roughness'); });
  wireframeInput.addEventListener('change', function () { applyMaterialTweaks('wireframe'); });

  speedInput.addEventListener('input', function () {
    const speed = parseFloat(speedInput.value);
    speedVal.textContent = speed.toFixed(1) + 'x';
    controls.autoRotate = speed > 0;
    controls.autoRotateSpeed = speed;
  });

  pulseBtn.addEventListener('click', function () {
    pulseActive = true;
    pulseTime = 0;
    onStatus('Triggered pulse wave animation.');
  });

  resetBtn.addEventListener('click', function () {
    camera.position.copy(DEFAULT_CAM);
    controls.target.set(0, 0, 0);
    controls.update();
    onStatus('Camera view reset.');
  });

  applyMood('studio');
  loadPreset('astrolabe');
  resize();

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(stageEl);

  let rafId = null;
  let lastTime = performance.now();
  let frameCount = 0;
  let perfTimer = 0;

  function renderFrame(now) {
    if (document.hidden) {
      rafId = null;
      return;
    }

    const delta = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    if (animParts.ringA) {
      animParts.ringA.rotation.z += delta * 0.42;
      animParts.ringB.rotation.y -= delta * 0.31;
      animParts.nodes.rotation.y += delta * 0.2;
    }
    if (animParts.core) {
      animParts.core.rotation.y += delta * 0.25;
    }
    if (animParts.cage) {
      animParts.cage.rotation.x -= delta * 0.16;
      animParts.cage.rotation.y += delta * 0.12;
    }

    if (pulseActive) {
      pulseTime += delta / 0.95;
      if (pulseTime >= 1) {
        pulseActive = false;
        pulseTime = 0;
        modelGroup.scale.setScalar(1);
        accentMat.emissiveIntensity = 0.35;
      } else {
        const wave = Math.sin(pulseTime * Math.PI);
        modelGroup.scale.setScalar(1 + wave * 0.14);
        modelGroup.rotation.y += delta * wave * 1.9;
        accentMat.emissiveIntensity = 0.35 + wave * 1.4;
      }
    }

    controls.update();
    renderer.render(scene, camera);

    frameCount += 1;
    perfTimer += delta;
    if (perfTimer >= 0.45) {
      const fps = Math.round(frameCount / perfTimer);
      fpsEl.textContent = 'FPS: ' + fps;
      trisEl.textContent = 'Tris: ' + renderer.info.render.triangles;
      drawsEl.textContent = 'Draws: ' + renderer.info.render.calls;
      frameCount = 0;
      perfTimer = 0;
    }

    rafId = window.requestAnimationFrame(renderFrame);
  }

  function startLoop() {
    if (!document.hidden && rafId === null) {
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(renderFrame);
    }
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden && rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    } else {
      startLoop();
    }
  });

  canvasEl.addEventListener('webglcontextlost', function (event) {
    event.preventDefault();
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    onError('WebGL context lost. Showing static fallback.');
  });

  renderer.render(scene, camera);
  onReady();
  startLoop();

  return { loadGlbFile: loadGlbFile };
}
