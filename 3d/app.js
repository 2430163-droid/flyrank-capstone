const stageEl = document.getElementById('stage');
const canvasEl = document.getElementById('stage-canvas');
const fallbackEl = document.getElementById('fallback-overlay');
const fallbackTextEl = document.getElementById('fallback-text');
const loadBtn = document.getElementById('load-3d-btn');
const statusLineEl = document.getElementById('status-line');

const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const saveData = Boolean(navigator.connection && navigator.connection.saveData);

let viewerApi = null;
let isLoading = false;
let pendingFile = null;

function setStatus(message) {
  statusLineEl.textContent = message;
}

function showFallback(message, showButton) {
  fallbackEl.classList.remove('is-hidden');
  fallbackTextEl.textContent = message;
  loadBtn.hidden = !showButton;
}

async function bootViewer(forceInteractive) {
  if (viewerApi || isLoading) return;
  isLoading = true;
  loadBtn.hidden = true;
  fallbackTextEl.textContent = 'Lazy-loading Three.js engine...';
  setStatus('Fetching Three.js module and compiling scene.');

  try {
    const mod = await import('./viewer.js');
    viewerApi = mod.mountViewer({
      stageEl,
      canvasEl,
      reducedMotion: reducedMotionQuery.matches && !forceInteractive,
      onReady: function () {
        fallbackEl.classList.add('is-hidden');
        setStatus('Interactive 3D ready. Drag to orbit or drop any .glb file.');
      },
      onStatus: setStatus,
      onError: function (msg) {
        showFallback(msg, false);
        setStatus(msg);
      }
    });

    if (pendingFile && viewerApi) {
      const fileToLoad = pendingFile;
      pendingFile = null;
      viewerApi.loadGlbFile(fileToLoad);
    }
  } catch (err) {
    console.warn('Failed to load 3D viewer:', err);
    showFallback('3D engine unavailable (offline or WebGL disabled). Showing static preview.', true);
    setStatus('Fallback active: static SVG preview shown.');
  } finally {
    isLoading = false;
  }
}

loadBtn.addEventListener('click', function () {
  bootViewer(true);
});

const glbInput = document.getElementById('glb-input');
glbInput.addEventListener('change', function () {
  const file = glbInput.files && glbInput.files[0];
  if (!file) return;
  if (viewerApi) {
    viewerApi.loadGlbFile(file);
  } else {
    pendingFile = file;
    bootViewer(true);
  }
  glbInput.value = '';
});

stageEl.addEventListener('dragover', function (event) {
  event.preventDefault();
  stageEl.classList.add('is-dragging');
});

stageEl.addEventListener('dragleave', function (event) {
  if (!stageEl.contains(event.relatedTarget)) {
    stageEl.classList.remove('is-dragging');
  }
});

stageEl.addEventListener('drop', function (event) {
  event.preventDefault();
  stageEl.classList.remove('is-dragging');
  const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
  if (!file) return;
  if (!/\.(glb|gltf)$/i.test(file.name)) {
    setStatus('Please drop a .glb or .gltf 3D model file.');
    return;
  }
  if (viewerApi) {
    viewerApi.loadGlbFile(file);
  } else {
    pendingFile = file;
    bootViewer(true);
  }
});

if (reducedMotionQuery.matches || saveData) {
  const reason = reducedMotionQuery.matches
    ? 'Reduced motion is enabled ? showing static fallback to keep things calm.'
    : 'Data Saver is enabled ? skipping automatic 3D download.';
  showFallback(reason, true);
  setStatus('Static fallback active. Click "Load Interactive 3D" anytime to launch.');
} else if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    function (entries) {
      if (entries.some(function (entry) { return entry.isIntersecting; })) {
        observer.disconnect();
        bootViewer(false);
      }
    },
    { rootMargin: '120px' }
  );
  observer.observe(stageEl);
} else {
  bootViewer(false);
}
