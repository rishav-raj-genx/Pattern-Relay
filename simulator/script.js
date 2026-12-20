const imageInput = document.getElementById("imageInput");
const sampleBtn = document.getElementById("sampleBtn");
const downloadBtn = document.getElementById("downloadBtn");
const originalCanvas = document.getElementById("originalCanvas");
const simCanvas = document.getElementById("simCanvas");
const statusText = document.getElementById("status");
const simTitle = document.getElementById("simTitle");
const modeButtons = document.querySelectorAll(".mode-btn");

let uploadedImage = null;
let currentMode = "original";

imageInput.addEventListener("change", handleImageUpload);
sampleBtn.addEventListener("click", loadSampleChart);
downloadBtn.addEventListener("click", downloadSimulated);

modeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    currentMode = button.dataset.mode;
    updateButtons();
    updateTitle();
    drawPreview();
  });
});

function handleImageUpload(event) {
  const file = event.target.files[0];
  if (!file) return;

  if (!file.type.startsWith("image/")) {
    statusText.textContent = "Please select a valid image file (PNG, JPG, WebP, GIF, etc.).";
    return;
  }

  const reader = new FileReader();
  reader.onload = function (e) {
    const img = new Image();
    img.onload = function () {
      uploadedImage = img;
      downloadBtn.disabled = false;
      drawPreview();
      statusText.textContent = `Loaded: ${file.name}`;
    };
    img.onerror = function () {
      statusText.textContent = "Could not decode the selected image.";
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function loadSampleChart() {
  const offscreen = document.createElement("canvas");
  offscreen.width = 500;
  offscreen.height = 320;
  const ctx = offscreen.getContext("2d");

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 500, 320);

  // Color spectrum bars covering red-green and blue-yellow axes
  const palette = ["#ef4444", "#f97316", "#eab308", "#22c55e", "#14b8a6", "#3b82f6", "#8b5cf6", "#ec4899"];
  const barWidth = 500 / palette.length;
  palette.forEach((hex, idx) => {
    ctx.fillStyle = hex;
    ctx.fillRect(idx * barWidth, 0, barWidth + 1, 140);
  });

  // High-contrast test shapes (red vs green circle overlap, yellow vs blue badge)
  ctx.fillStyle = "#16a34a";
  ctx.beginPath();
  ctx.arc(130, 230, 62, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#dc2626";
  ctx.beginPath();
  ctx.arc(130, 230, 32, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#1d4ed8";
  ctx.fillRect(250, 175, 200, 110);

  ctx.fillStyle = "#facc15";
  ctx.font = "bold 30px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("TEST CHART", 350, 230);

  const img = new Image();
  img.onload = function () {
    uploadedImage = img;
    downloadBtn.disabled = false;
    drawPreview();
    statusText.textContent = "Loaded built-in color vision sample chart.";
  };
  img.src = offscreen.toDataURL("image/png");
}

function drawPreview() {
  if (!uploadedImage) return;

  const { width, height } = getDisplaySize(uploadedImage);

  originalCanvas.width = width;
  originalCanvas.height = height;
  simCanvas.width = width;
  simCanvas.height = height;

  const originalCtx = originalCanvas.getContext("2d");
  originalCtx.clearRect(0, 0, width, height);
  originalCtx.drawImage(uploadedImage, 0, 0, width, height);

  const simCtx = simCanvas.getContext("2d");

  if (currentMode === "original") {
    simCtx.clearRect(0, 0, width, height);
    simCtx.drawImage(uploadedImage, 0, 0, width, height);
  } else {
    const imageData = originalCtx.getImageData(0, 0, width, height);
    const data = imageData.data;

    for (let i = 0; i < data.length; i += 4) {
      const result = simulateColorBlindness(data[i], data[i + 1], data[i + 2], currentMode);
      data[i] = result.r;
      data[i + 1] = result.g;
      data[i + 2] = result.b;
    }

    simCtx.putImageData(imageData, 0, 0);
  }

  updateTitle();
}

function downloadSimulated() {
  if (!uploadedImage) return;
  const link = document.createElement("a");
  link.download = `simulated-${currentMode}.png`;
  link.href = simCanvas.toDataURL("image/png");
  link.click();
}

function simulateColorBlindness(r, g, b, mode) {
  if (mode === "protanopia") {
    return {
      r: clamp(r * 0.567 + g * 0.433),
      g: clamp(r * 0.558 + g * 0.442),
      b: clamp(g * 0.242 + b * 0.758)
    };
  }

  if (mode === "deuteranopia") {
    return {
      r: clamp(r * 0.625 + g * 0.375),
      g: clamp(r * 0.7 + g * 0.3),
      b: clamp(g * 0.3 + b * 0.7)
    };
  }

  if (mode === "tritanopia") {
    return {
      r: clamp(r * 0.95 + g * 0.05),
      g: clamp(g * 0.433 + b * 0.567),
      b: clamp(g * 0.475 + b * 0.525)
    };
  }

  if (mode === "achromatopsia") {
    const gray = clamp(r * 0.299 + g * 0.587 + b * 0.114);
    return { r: gray, g: gray, b: gray };
  }

  return { r, g, b };
}

function getDisplaySize(image) {
  const maxWidth = 500;
  const maxHeight = 400;
  const scale = Math.min(1, maxWidth / image.width, maxHeight / image.height);

  return {
    width: Math.max(1, Math.round(image.width * scale)),
    height: Math.max(1, Math.round(image.height * scale))
  };
}

function updateButtons() {
  modeButtons.forEach((button) => {
    const isActive = button.dataset.mode === currentMode;
    button.classList.toggle("active", isActive);
  });
}

function updateTitle() {
  const titles = {
    original: "Simulated: Original",
    protanopia: "Simulated: Protanopia",
    deuteranopia: "Simulated: Deuteranopia",
    tritanopia: "Simulated: Tritanopia",
    achromatopsia: "Simulated: Achromatopsia"
  };

  simTitle.textContent = titles[currentMode];
}

function clamp(value) {
  return Math.max(0, Math.min(255, Math.round(value)));
}

updateButtons();
updateTitle();
