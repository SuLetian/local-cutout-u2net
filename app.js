const state = {
  modelCache: new Map(),
  lang: "zh",
  mask: null,
  baseMask: null,
  files: [],
  currentIndex: 0,
  editor: {
    open: false,
    mode: "pan",
    brushSize: 32,
    zoom: 1,
    offsetX: 0,
    offsetY: 0,
    isPointerDown: false,
    lastPoint: null,
    history: [],
    future: [],
  },
};

const fileInput = document.getElementById("fileInput");
const btnPick = document.getElementById("btnPick");
const runBtn = document.getElementById("runBtn");
const btnReset = document.getElementById("btnReset");
const btnBatchDownload = document.getElementById("btnBatchDownload");
const statusText = document.getElementById("statusText");
const badge = document.getElementById("badge");
const stepsEl = document.getElementById("steps");
const filelist = document.getElementById("filelist");
const emptyState = document.getElementById("emptyState");
const chkAll = document.getElementById("chkAll");
const currentName = document.getElementById("currentName");
const currentState = document.getElementById("currentState");
const btnEdit = document.getElementById("btnEdit");
const btnDownload = document.getElementById("btnDownload");
const selCount = document.getElementById("selCount");
const hint = document.getElementById("hint");
const langToggle = document.getElementById("langToggle");
const outputCanvas = document.getElementById("outputCanvas");
const originalCanvas = document.getElementById("originalCanvas");
const objPlaceholder = document.getElementById("obj");

const editorModal = document.getElementById("editorModal");
const closeEditor = document.getElementById("closeEditor");
const editorCanvas = document.getElementById("editorCanvas");
const editorOverlay = document.getElementById("editorOverlay");
const brushSizeInput = document.getElementById("brushSize");
const resetMaskBtn = document.getElementById("resetMask");
const undoBtn = document.getElementById("undoBtn");
const redoBtn = document.getElementById("redoBtn");
const zoomInBtn = document.getElementById("zoomInBtn");
const zoomOutBtn = document.getElementById("zoomOutBtn");
const fitBtn = document.getElementById("fitBtn");
const zoomLabel = document.getElementById("zoomLabel");
const panBtn = document.getElementById("panBtn");
const eraseBtn = document.getElementById("eraseBtn");
const restoreBtn = document.getElementById("restoreBtn");
const applyEditBtn = document.getElementById("applyEdit");

const MODEL_URL = new URLSearchParams(window.location.search).get("model") || "models/u2net.onnx";
const MODEL_SPECS = {
  high: { path: MODEL_URL, size: 320 },
};

const I18N = {
  zh: {
    title: "AI抠图",
    subtitle: "基于 U²-Net 的自动前景分离",
    pill: "🔒 图片不上传服务器",
    step1: "选择图片",
    step2: "自动抠图",
    step3: "下载结果",
    choose: "选择图片",
    run: "开始抠图",
    reset: "重新选择图片",
    rerun: "重新抠图",
    download: "下载 PNG",
    batchDownload: "批量下载 PNG",
    batchTitle: "批量图片列表",
    selectAll: "全选",
    badgeIdle: "待处理",
    badgeRunning: "处理中",
    badgeDone: "完成",
    statusIdle: "请选择图片后开始处理",
    statusRunning: "正在处理图片，请稍候…",
    statusDone: "处理完成（{count} 张图片）",
    previewEmpty: "未选择图片",
    previewIdle: "状态：待处理",
    statusLabel: "状态",
    listPreviewHint: "点击查看预览",
    listRetryHint: "点击右侧可重试",
    stateIdle: "待处理",
    stateRun: "处理中",
    stateOk: "已完成",
    stateBad: "失败",
    optTitle: "图像优化",
    optShadow: "添加阴影",
    optPreview: "",
    shadowStandard: "标准",
    shadowLight: "轻",
    shadowStrong: "重",
    footerLeft: "由 ONNX Runtime Web 驱动",
    footerRight: "模型：U²-Net",
    hint: "点击左侧列表可切换预览",
    selectedCount: "已选 {count} 张图片",
    editorTitle: "编辑",
    modePan: "拖动",
    modeErase: "擦除",
    modeRestore: "恢复",
    brushLabel: "画笔",
    undo: "撤销",
    redo: "恢复",
    zoomOut: "缩小",
    zoomIn: "放大",
    fit: "适配",
    resetMask: "重置",
    apply: "应用",
    langButton: "EN",
  },
  en: {
    title: "Local Cutout",
    subtitle: "Automatic foreground separation with U²-Net · All processing stays in your browser",
    pill: "🔒 Images never uploaded",
    step1: "Pick images",
    step2: "Auto cutout",
    step3: "Download",
    choose: "Choose images",
    run: "Start cutout",
    reset: "Reselect",
    rerun: "Rerun",
    download: "Download PNG",
    batchDownload: "Batch download PNG",
    batchTitle: "Batch list",
    selectAll: "Select all",
    badgeIdle: "Waiting",
    badgeRunning: "Processing",
    badgeDone: "Done",
    statusIdle: "Select images to start",
    statusRunning: "Processing images, please wait…",
    statusDone: "Completed ({count} images)",
    previewEmpty: "No image selected",
    previewIdle: "Status: waiting",
    statusLabel: "Status",
    listPreviewHint: "Click to preview",
    listRetryHint: "Retry on the right",
    stateIdle: "Waiting",
    stateRun: "Processing",
    stateOk: "Done",
    stateBad: "Failed",
    optTitle: "Image optimization",
    optShadow: "Add shadow",
    optPreview: "(preview)",
    shadowStandard: "Standard",
    shadowLight: "Light",
    shadowStrong: "Strong",
    footerLeft: "Powered by ONNX Runtime Web",
    footerRight: "Model: U²-Net",
    hint: "Click list items to preview",
    selectedCount: "Selected {count} images",
    editorTitle: "Edit",
    modePan: "Pan",
    modeErase: "Erase",
    modeRestore: "Restore",
    brushLabel: "Brush",
    undo: "Undo",
    redo: "Redo",
    zoomOut: "Zoom out",
    zoomIn: "Zoom in",
    fit: "Fit",
    resetMask: "Reset",
    apply: "Apply",
    langButton: "中文",
  },
};

function t(key) {
  return I18N[state.lang][key] || key;
}

function format(text, vars) {
  return text.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
}

function setStep(n) {
  stepsEl.querySelectorAll(".step").forEach((s) => {
    s.classList.toggle("active", Number(s.dataset.step) === n);
  });
}

function setStatus(mode, count = 0) {
  if (mode === "idle") {
    badge.className = "badge run";
    badge.textContent = t("badgeIdle");
    statusText.textContent = t("statusIdle");
    setStep(1);
  }
  if (mode === "running") {
    badge.className = "badge run";
    badge.textContent = t("badgeRunning");
    statusText.textContent = t("statusRunning");
    setStep(2);
  }
  if (mode === "done") {
    badge.className = "badge ok";
    badge.textContent = t("badgeDone");
    statusText.textContent = format(t("statusDone"), { count });
    setStep(3);
  }
}

function nextFrame() {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

function applyLanguage(lang) {
  state.lang = lang;
  document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    el.textContent = t(key);
  });
  document.querySelectorAll("[data-i18n-title]").forEach((el) => {
    const key = el.getAttribute("data-i18n-title");
    el.title = t(key);
    el.setAttribute("aria-label", t(key));
  });
  updateSelectedCount();
  updateChkAll();
  if (langToggle) {
    langToggle.textContent = t("langButton");
  }
}

function stateLabel(stateValue) {
  if (stateValue === "run") return t("stateRun");
  if (stateValue === "ok") return t("stateOk");
  if (stateValue === "bad") return t("stateBad");
  return t("stateIdle");
}

function stateClass(stateValue) {
  if (stateValue === "run") return "run";
  if (stateValue === "ok") return "ok";
  if (stateValue === "bad") return "bad";
  return "";
}

function updateSelectedCount() {
  const count = state.files.filter((f) => f.selected).length;
  selCount.textContent = format(t("selectedCount"), { count });
  btnBatchDownload.disabled = count === 0;
  runBtn.disabled = count === 0;
}

function updateChkAll() {
  const all = state.files.length > 0 && state.files.every((f) => f.selected);
  const some = state.files.some((f) => f.selected);
  chkAll.indeterminate = !all && some;
  chkAll.checked = all;
  chkAll.nextElementSibling.textContent = t("selectAll");
}

function renderList() {
  filelist.innerHTML = "";
  if (state.files.length === 0) {
    filelist.appendChild(emptyState);
    emptyState.style.display = "block";
    return;
  }
  emptyState.style.display = "none";

  state.files.forEach((file, idx) => {
    const row = document.createElement("div");
    row.className = "item" + (idx === state.currentIndex ? " active" : "");
    const hintText = file.state === "bad" ? t("listRetryHint") : t("listPreviewHint");
    row.innerHTML = `
      <input type="checkbox" ${file.selected ? "checked" : ""} data-idx="${idx}" />
      <div class="name">
        ${file.name}
        <small>${hintText}</small>
      </div>
      <div class="state ${stateClass(file.state)}">${stateLabel(file.state)}</div>
    `;
    row.addEventListener("click", (event) => {
      if (event.target.tagName.toLowerCase() === "input") return;
      state.currentIndex = idx;
      syncPreview();
      renderList();
    });
    filelist.appendChild(row);
  });

  filelist.querySelectorAll("input[type=checkbox]").forEach((cb) => {
    cb.addEventListener("change", (event) => {
      const idx = Number(event.target.dataset.idx);
      state.files[idx].selected = event.target.checked;
      updateSelectedCount();
      updateChkAll();
    });
  });

  updateSelectedCount();
  updateChkAll();
}

function resizeCanvasToImage(canvas, width, height) {
  canvas.width = width;
  canvas.height = height;
}

function renderMask() {
  const width = originalCanvas.width;
  const height = originalCanvas.height;
  const outputCtx = outputCanvas.getContext("2d");
  outputCtx.clearRect(0, 0, outputCanvas.width, outputCanvas.height);
  if (!state.mask || !width || !height) return;

  const outputData = outputCtx.getImageData(0, 0, width, height);
  const originalCtx = originalCanvas.getContext("2d");
  const originalData = originalCtx.getImageData(0, 0, width, height);

  for (let i = 0; i < originalData.data.length; i += 4) {
    outputData.data[i] = originalData.data[i];
    outputData.data[i + 1] = originalData.data[i + 1];
    outputData.data[i + 2] = originalData.data[i + 2];
    outputData.data[i + 3] = Math.round(state.mask[i / 4] * 255);
  }

  outputCtx.putImageData(outputData, 0, 0);

  if (state.editor.open) {
    renderEditorCanvas();
  }
}

async function decodeImage(file) {
  if ("createImageBitmap" in window) {
    return createImageBitmap(file);
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function prepareInput(imageBitmap, size) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(imageBitmap, 0, 0, size, size);
  const imageData = ctx.getImageData(0, 0, size, size);
  const { data } = imageData;
  const floatData = new Float32Array(size * size * 3);

  for (let i = 0; i < size * size; i += 1) {
    const r = data[i * 4] / 255;
    const g = data[i * 4 + 1] / 255;
    const b = data[i * 4 + 2] / 255;
    floatData[i] = r;
    floatData[i + size * size] = g;
    floatData[i + size * size * 2] = b;
  }

  return new ort.Tensor("float32", floatData, [1, 3, size, size]);
}

function normalizeOutput(data) {
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < data.length; i += 1) {
    const value = data[i];
    if (value < min) min = value;
    if (value > max) max = value;
  }
  const range = max - min || 1;
  const normalized = new Float32Array(data.length);
  for (let i = 0; i < data.length; i += 1) {
    normalized[i] = (data[i] - min) / range;
  }
  return normalized;
}

function buildMaskCanvas(maskData, size) {
  const maskCanvas = document.createElement("canvas");
  maskCanvas.width = size;
  maskCanvas.height = size;
  const ctx = maskCanvas.getContext("2d");
  const imageData = ctx.createImageData(size, size);

  for (let i = 0; i < maskData.length; i += 1) {
    const alpha = Math.round(maskData[i] * 255);
    const idx = i * 4;
    imageData.data[idx] = 0;
    imageData.data[idx + 1] = 0;
    imageData.data[idx + 2] = 0;
    imageData.data[idx + 3] = alpha;
  }

  ctx.putImageData(imageData, 0, 0);
  return maskCanvas;
}

function maskFromCanvas(maskCanvas, width, height) {
  const scaledMaskCanvas = document.createElement("canvas");
  scaledMaskCanvas.width = width;
  scaledMaskCanvas.height = height;
  const maskCtx = scaledMaskCanvas.getContext("2d");
  maskCtx.drawImage(maskCanvas, 0, 0, width, height);
  const maskData = maskCtx.getImageData(0, 0, width, height).data;
  const mask = new Float32Array(width * height);
  for (let i = 0; i < mask.length; i += 1) {
    mask[i] = maskData[i * 4 + 3] / 255;
  }
  return mask;
}

async function loadSession(spec) {
  if (state.modelCache.has(spec.path)) {
    return state.modelCache.get(spec.path);
  }

  ort.env.wasm.numThreads = Math.min(4, navigator.hardwareConcurrency || 2);
  ort.env.wasm.simd = true;

  const session = await ort.InferenceSession.create(spec.path, {
    executionProviders: ["wasm"],
  });
  state.modelCache.set(spec.path, session);
  return session;
}

async function runCutoutForBitmap(bitmap) {
  const session = await loadSession(MODEL_SPECS.high);
  const inputTensor = prepareInput(bitmap, MODEL_SPECS.high.size);
  const feeds = { [session.inputNames[0]]: inputTensor };
  const results = await session.run(feeds);
  const outputName = session.outputNames[0];
  const output = results[outputName];
  const normalized = normalizeOutput(output.data);
  const maskCanvas = buildMaskCanvas(normalized, MODEL_SPECS.high.size);
  return maskFromCanvas(maskCanvas, bitmap.width, bitmap.height);
}

async function runBatchSelected() {
  const selectedItems = state.files.filter((item) => item.selected);
  if (selectedItems.length === 0) return;
  setStatus("running");
  try {
    const firstItem = selectedItems[0];
    firstItem.state = "run";
    renderList();
    if (state.files[state.currentIndex] === firstItem) {
      setCurrentItem(state.currentIndex);
    }
    await nextFrame();

    const session = await loadSession(MODEL_SPECS.high);
    for (let i = 0; i < selectedItems.length; i += 1) {
      const item = selectedItems[i];
      if (item !== firstItem) {
        item.state = "run";
        renderList();
        if (state.files[state.currentIndex] === item) {
          setCurrentItem(state.currentIndex);
        }
        await nextFrame();
      }
      try {
        const inputTensor = prepareInput(item.bitmap, MODEL_SPECS.high.size);
        const feeds = { [session.inputNames[0]]: inputTensor };
        const results = await session.run(feeds);
        const outputName = session.outputNames[0];
        const output = results[outputName];
        const normalized = normalizeOutput(output.data);
        const maskCanvas = buildMaskCanvas(normalized, MODEL_SPECS.high.size);
        item.mask = maskFromCanvas(maskCanvas, item.bitmap.width, item.bitmap.height);
        item.state = "ok";
        if (state.files[state.currentIndex] === item) {
          setCurrentItem(state.currentIndex);
        }
      } catch (error) {
        console.error(error);
        item.state = "bad";
      }
      renderList();
    }
    setStatus("done", selectedItems.length);
  } catch (error) {
    console.error(error);
    setStatus("idle");
  }
}

function setCurrentItem(index) {
  const item = state.files[index];
  if (!item) return;
  state.currentIndex = index;
  currentName.textContent = item.name;
  currentState.textContent = `${t("statusLabel")}：${stateLabel(item.state)}`;

  resizeCanvasToImage(originalCanvas, item.bitmap.width, item.bitmap.height);
  resizeCanvasToImage(outputCanvas, item.bitmap.width, item.bitmap.height);
  const ctx = originalCanvas.getContext("2d");
  ctx.clearRect(0, 0, originalCanvas.width, originalCanvas.height);
  ctx.drawImage(item.bitmap, 0, 0);

  if (item.mask) {
    state.baseMask = new Float32Array(item.mask);
    state.mask = new Float32Array(item.mask);
    objPlaceholder.style.display = "none";
  } else {
    state.mask = null;
    objPlaceholder.style.display = "";
  }
  renderMask();
  btnEdit.disabled = !item.mask;
  btnDownload.disabled = !item.mask;
}

function syncPreview() {
  if (state.files.length === 0) {
    currentName.textContent = t("previewEmpty");
    currentState.textContent = t("previewIdle");
    btnEdit.disabled = true;
    btnDownload.disabled = true;
    objPlaceholder.style.display = "";
    outputCanvas.getContext("2d").clearRect(0, 0, outputCanvas.width, outputCanvas.height);
    return;
  }
  setCurrentItem(state.currentIndex);
}

fileInput.addEventListener("change", async (event) => {
  const files = Array.from(event.target.files || []);
  if (files.length === 0) {
    renderList();
    syncPreview();
    setStatus("idle");
    return;
  }

  const items = await Promise.all(files.map(async (file) => {
    const bitmap = await decodeImage(file);
    return {
      name: file.name,
      file,
      bitmap,
      mask: null,
      selected: true,
      state: "idle",
      key: `${file.name}-${file.size}-${file.lastModified}`,
    };
  }));

  const existingKeys = new Set(state.files.map((item) => item.key));
  items.forEach((item) => {
    if (!existingKeys.has(item.key)) {
      state.files.push(item);
      existingKeys.add(item.key);
    }
  });
  if (state.files.length === items.length) {
    state.currentIndex = 0;
  }
  renderList();
  syncPreview();
  setStatus("idle");
  fileInput.value = "";
});

btnPick.addEventListener("click", () => {
  fileInput.click();
});

chkAll.addEventListener("change", () => {
  state.files.forEach((f) => { f.selected = chkAll.checked; });
  renderList();
});

runBtn.addEventListener("click", runBatchSelected);

btnEdit.addEventListener("click", () => {
  if (!state.mask) return;
  openEditor();
});

btnDownload.addEventListener("click", () => {
  const item = state.files[state.currentIndex];
  if (!item || !item.mask) return;
  downloadItem(item);
});

btnBatchDownload.addEventListener("click", () => batchDownloadSelected());

btnReset.addEventListener("click", () => {
  fileInput.value = "";
  state.files = [];
  renderList();
  syncPreview();
  setStatus("idle");
});

function downloadItem(item) {
  const url = renderExportDataUrl(item);
  const link = document.createElement("a");
  link.href = url;
  link.download = item.name.replace(/\.[^/.]+$/, "") + ".png";
  link.click();
}

async function batchDownloadSelected() {
  const selected = state.files.filter((f) => f.selected && f.mask);
  if (selected.length === 0) return;
  if (typeof JSZip === "undefined") {
    selected.forEach(downloadItem);
    return;
  }

  const zip = new JSZip();
  selected.forEach((item) => {
    const dataUrl = renderExportDataUrl(item);
    const base64 = dataUrl.split(",")[1];
    const name = item.name.replace(/\.[^/.]+$/, "") + ".png";
    zip.file(name, base64, { base64: true });
  });

  const blob = await zip.generateAsync({ type: "blob" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "cutout-results.zip";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const opt = document.getElementById("opt");
const optHead = document.getElementById("optHead");
const chev = document.getElementById("chev");
optHead.addEventListener("click", () => {
  opt.classList.toggle("open");
  chev.textContent = opt.classList.contains("open") ? "▲" : "▼";
});

const optShadow = document.getElementById("optShadow");
const shadowStrength = document.getElementById("shadowStrength");
function applyShadow() {
  const enabled = optShadow.checked;
  const strength = Number(shadowStrength.value || 1);
  outputCanvas.style.filter = enabled ? `drop-shadow(0 16px 30px rgba(0,0,0,${Math.min(0.3, 0.2 * strength)}))` : "none";
}
optShadow.addEventListener("change", applyShadow);
shadowStrength.addEventListener("change", applyShadow);
applyShadow();

function getShadowSettings() {
  if (!optShadow.checked) {
    return null;
  }
  const strength = Number(shadowStrength.value || 1);
  return {
    blur: Math.max(6, 20 * strength),
    offsetX: 0,
    offsetY: Math.round(8 * strength),
    color: `rgba(0, 0, 0, ${Math.min(0.35, 0.2 * strength)})`,
  };
}

function renderExportDataUrl(item) {
  const tempCanvas = document.createElement("canvas");
  tempCanvas.width = item.bitmap.width;
  tempCanvas.height = item.bitmap.height;
  const ctx = tempCanvas.getContext("2d");
  ctx.clearRect(0, 0, tempCanvas.width, tempCanvas.height);
  ctx.drawImage(item.bitmap, 0, 0);
  const data = ctx.getImageData(0, 0, tempCanvas.width, tempCanvas.height);
  for (let i = 0; i < data.data.length; i += 4) {
    data.data[i + 3] = Math.round(item.mask[i / 4] * 255);
  }
  ctx.putImageData(data, 0, 0);

  const shadow = getShadowSettings();
  if (shadow) {
    const shadowCanvas = document.createElement("canvas");
    shadowCanvas.width = tempCanvas.width;
    shadowCanvas.height = tempCanvas.height;
    const shadowCtx = shadowCanvas.getContext("2d");
    shadowCtx.clearRect(0, 0, shadowCanvas.width, shadowCanvas.height);
    shadowCtx.shadowColor = shadow.color;
    shadowCtx.shadowBlur = shadow.blur;
    shadowCtx.shadowOffsetX = shadow.offsetX;
    shadowCtx.shadowOffsetY = shadow.offsetY;
    shadowCtx.drawImage(tempCanvas, 0, 0);
    shadowCtx.shadowColor = "transparent";
    shadowCtx.shadowBlur = 0;
    shadowCtx.shadowOffsetX = 0;
    shadowCtx.shadowOffsetY = 0;
    shadowCtx.drawImage(tempCanvas, 0, 0);
    return shadowCanvas.toDataURL("image/png");
  }

  return tempCanvas.toDataURL("image/png");
}

function editorCanvasPoint(event) {
  const rect = editorOverlay.getBoundingClientRect();
  const scaleX = editorOverlay.width / rect.width;
  const scaleY = editorOverlay.height / rect.height;
  const x = (event.clientX - rect.left) * scaleX;
  const y = (event.clientY - rect.top) * scaleY;
  return { x, y };
}

function editorToImage(point) {
  const { zoom, offsetX, offsetY } = state.editor;
  const x = (point.x - offsetX) / zoom;
  const y = (point.y - offsetY) / zoom;
  return {
    x: Math.max(0, Math.min(outputCanvas.width - 1, x)),
    y: Math.max(0, Math.min(outputCanvas.height - 1, y)),
  };
}

function pushHistory() {
  if (!state.mask) return;
  state.editor.history.push(new Float32Array(state.mask));
  if (state.editor.history.length > 20) {
    state.editor.history.shift();
  }
  state.editor.future = [];
  updateUndoRedo();
}

function updateUndoRedo() {
  undoBtn.disabled = state.editor.history.length === 0;
  redoBtn.disabled = state.editor.future.length === 0;
}

function applyBrushAt(point, value) {
  if (!state.mask) return;
  const width = outputCanvas.width;
  const height = outputCanvas.height;
  const radius = state.editor.brushSize / 2;
  const r2 = radius * radius;
  const minX = Math.max(0, Math.floor(point.x - radius));
  const maxX = Math.min(width - 1, Math.ceil(point.x + radius));
  const minY = Math.max(0, Math.floor(point.y - radius));
  const maxY = Math.min(height - 1, Math.ceil(point.y + radius));

  for (let py = minY; py <= maxY; py += 1) {
    const dy = py - point.y;
    for (let px = minX; px <= maxX; px += 1) {
      const dx = px - point.x;
      if (dx * dx + dy * dy <= r2) {
        state.mask[py * width + px] = value;
      }
    }
  }
}

function renderEditorCanvas() {
  const ctx = editorCanvas.getContext("2d");
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, editorCanvas.width, editorCanvas.height);
  ctx.translate(state.editor.offsetX, state.editor.offsetY);
  ctx.scale(state.editor.zoom, state.editor.zoom);
  ctx.drawImage(outputCanvas, 0, 0);
  updateZoomLabel();
}

function updateZoomLabel() {
  zoomLabel.textContent = `${Math.round(state.editor.zoom * 100)}%`;
}

function renderCursor(point) {
  const ctx = editorOverlay.getContext("2d");
  ctx.clearRect(0, 0, editorOverlay.width, editorOverlay.height);
  if (state.editor.mode === "pan") return;
  const radius = (state.editor.brushSize / 2) * state.editor.zoom;
  ctx.strokeStyle = "#c9552c";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
  ctx.stroke();
}

function fitToView() {
  const stage = editorOverlay.getBoundingClientRect();
  const scale = Math.min(stage.width / outputCanvas.width, stage.height / outputCanvas.height);
  state.editor.zoom = Math.max(0.1, Math.min(5, scale));
  state.editor.offsetX = (editorOverlay.width - outputCanvas.width * state.editor.zoom) / 2;
  state.editor.offsetY = (editorOverlay.height - outputCanvas.height * state.editor.zoom) / 2;
  renderEditorCanvas();
}

function syncEditorStageSize() {
  const stage = editorOverlay.getBoundingClientRect();
  if (!stage.width || !stage.height) return;
  editorCanvas.width = Math.round(stage.width);
  editorCanvas.height = Math.round(stage.height);
  editorOverlay.width = Math.round(stage.width);
  editorOverlay.height = Math.round(stage.height);
}

function openEditor() {
  if (!state.mask) return;
  state.editor.open = true;
  editorModal.classList.remove("hidden");
  editorModal.setAttribute("aria-hidden", "false");
  syncEditorStageSize();
  fitToView();
  updateUndoRedo();
}

function closeEditorModal() {
  state.editor.open = false;
  editorModal.classList.add("hidden");
  editorModal.setAttribute("aria-hidden", "true");
  const ctx = editorOverlay.getContext("2d");
  ctx.clearRect(0, 0, editorOverlay.width, editorOverlay.height);
}

function setEditorMode(mode) {
  state.editor.mode = mode;
  panBtn.classList.toggle("active", mode === "pan");
  eraseBtn.classList.toggle("active", mode === "erase");
  restoreBtn.classList.toggle("active", mode === "restore");
}

editorOverlay.addEventListener("pointerdown", (event) => {
  if (!state.mask) return;
  editorOverlay.setPointerCapture(event.pointerId);
  state.editor.isPointerDown = true;
  const point = editorCanvasPoint(event);
  state.editor.lastPoint = point;
  if (state.editor.mode === "pan") return;
  pushHistory();
  const imagePoint = editorToImage(point);
  const value = state.editor.mode === "restore" ? 1 : 0;
  applyBrushAt(imagePoint, value);
  renderMask();
});

editorOverlay.addEventListener("pointermove", (event) => {
  const point = editorCanvasPoint(event);
  renderCursor(point);
  if (!state.editor.isPointerDown) return;
  if (state.editor.mode === "pan") {
    const dx = point.x - state.editor.lastPoint.x;
    const dy = point.y - state.editor.lastPoint.y;
    state.editor.offsetX += dx;
    state.editor.offsetY += dy;
    state.editor.lastPoint = point;
    renderEditorCanvas();
    return;
  }
  const imagePoint = editorToImage(point);
  const value = state.editor.mode === "restore" ? 1 : 0;
  applyBrushAt(imagePoint, value);
  renderMask();
});

editorOverlay.addEventListener("pointerup", (event) => {
  if (!state.editor.isPointerDown) return;
  state.editor.isPointerDown = false;
  editorOverlay.releasePointerCapture(event.pointerId);
});

editorOverlay.addEventListener("pointerleave", () => {
  state.editor.isPointerDown = false;
  const ctx = editorOverlay.getContext("2d");
  ctx.clearRect(0, 0, editorOverlay.width, editorOverlay.height);
});

brushSizeInput.addEventListener("input", (event) => {
  state.editor.brushSize = Number(event.target.value);
});

resetMaskBtn.addEventListener("click", () => {
  if (!state.baseMask) return;
  pushHistory();
  state.mask = new Float32Array(state.baseMask);
  renderMask();
});

undoBtn.addEventListener("click", () => {
  if (state.editor.history.length === 0) return;
  state.editor.future.push(new Float32Array(state.mask));
  state.mask = state.editor.history.pop();
  renderMask();
  updateUndoRedo();
});

redoBtn.addEventListener("click", () => {
  if (state.editor.future.length === 0) return;
  state.editor.history.push(new Float32Array(state.mask));
  state.mask = state.editor.future.pop();
  renderMask();
  updateUndoRedo();
});

zoomInBtn.addEventListener("click", () => {
  state.editor.zoom = Math.min(5, state.editor.zoom * 1.1);
  renderEditorCanvas();
});

zoomOutBtn.addEventListener("click", () => {
  state.editor.zoom = Math.max(0.1, state.editor.zoom / 1.1);
  renderEditorCanvas();
});

fitBtn.addEventListener("click", fitToView);

panBtn.addEventListener("click", () => setEditorMode("pan"));
eraseBtn.addEventListener("click", () => setEditorMode("erase"));
restoreBtn.addEventListener("click", () => setEditorMode("restore"));

applyEditBtn.addEventListener("click", () => {
  const item = state.files[state.currentIndex];
  if (item) {
    item.mask = new Float32Array(state.mask);
    item.state = "ok";
  }
  renderList();
  closeEditorModal();
});

closeEditor.addEventListener("click", closeEditorModal);

if (langToggle) {
  langToggle.addEventListener("click", () => {
    const nextLang = state.lang === "zh" ? "en" : "zh";
    applyLanguage(nextLang);
  });
}

applyLanguage("zh");
setEditorMode(state.editor.mode);
setStatus("idle");
renderList();
