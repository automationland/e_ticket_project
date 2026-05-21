let src = "";
let editable = true;
let textValue = "";
let reader = new FileReader();
let fileName = "";

let imageList = []; // [{file, src, name}]
let activeImageIndex = 0;

let active = false;
let currentX = 0;
let currentY = 0;
let initialX;
let initialY;
let xOffset = 0;
let yOffset = 0;

let activeRotate = false;
let center_x;
let center_y;
let degree;
let mouse_x;
let mouse_y;
let initialTransform;
let offsetTop;
let offsetLeft;
let radians;

let prevWm;
let prevColor;
let prevRotate;
let prevTextRotate;
let prevOpacity;
let prevTextOpacity;
let prevFont;
let prevPosition;
let prevFontSize;
let prevCurrentX;
let prevCurrentY;

let imgCurrentX = 0;
let imgCurrentY = 0;
let imgOffsetX = 0;
let imgOffsetY = 0;
let imgActive = false;

let isResizing = false;
let startWidth, startHeight;
let startX, startY;

let driveImages = [];
let currentIndex = 0;
let selected = null;

let imgRotateValue = 0;
let textRotateValue = 0;
let imgOpacityValue = 100;
let textOpacityValue = 100;
let prevImageState = null;
let watermarkState = null;

const CLIENT_ID = "958588556695-jqvdsjo4qm7dqi1im5ptq8loosiu3h50.apps.googleusercontent.com";
const API_KEY = "AIzaSyDcAF2RDDMEIPL7wW-hQBJ-Vm3vGaseZL8";
const APP_ID = "958588556695"; // optional

let mergeMode;

window.addEventListener("DOMContentLoaded", () => {
  mergeMode = document.getElementById("merge-mode");
});

const fitImageMain = document.querySelector("#fit-image-main");
const progressWrapper = document.getElementById("progress-wrapper");
const progressBar = document.getElementById("progress-bar");
const progressText = document.getElementById("progress-text");
const resizeHandle = document.querySelector("#resize-handle");
resizeHandle.style.display = "none";
const imageSizeSlider = document.querySelector("#image-size");
const imageTextSizeSlider = document.querySelector("#image-size-input");
const fitWidthCheckbox = document.querySelector("#fit-width");
const inputFile = document.querySelector("#inputFile");
const inputFile2 = document.querySelector("#inputFile2");
const draggableImage = document.querySelector("#draggable-image");
const watermarkImg = document.querySelector("#watermark-img");
const inputWatermark = document.querySelector("#input-watermark");
const inputColor = document.querySelector("#colorPicker");
const inputTextColor = document.querySelector("#text-colorPicker");
const inputOpacity = document.querySelector("#opacity");
const inputTextOpacity = document.querySelector("#opacity-input");
const inputRotate = document.querySelector("#rotate");
const inputTextRotate = document.querySelector("#rotate-input");
const selectFont = document.querySelector("#select-font");
const selectPosition = document.querySelector("#select-position");
const selectFontSize = document.querySelector("#select-font-size");
const resetButton = document.querySelector("#reset");
const downloadButton = document.querySelector("#download");
const dropBox = document.querySelector(".draggable-file");
const dropZone = document.querySelector("#drop-overlay");
const canvasWrapper = document.querySelector("#canvas-wrapper");
const canvasElement = document.getElementById("canvas");
const automaticWm = document.querySelector("#automatic-wm");
const imageElement = document.querySelector("#image");
const img = new Image();
const output = document.querySelector("#output");
const rotateButton = document.querySelector("#rotate-button");
const rotateBtnIcon = document.querySelector("#rotateBtn-icon");
const draggableText = document.querySelector("#draggable-text");
const textWrapper = document.querySelector("#text-wrapper");
const text = document.querySelector("#text");

document.getElementById("save-settings").addEventListener("click", async function () {
  // Convert watermark image sang base64
  let watermarkImgBase64 = "";
  if (watermarkImg.src && !watermarkImg.src.startsWith("data:")) {
    try {
      const response = await fetch(watermarkImg.src);
      const blob = await response.blob();
      watermarkImgBase64 = await new Promise((res) => {
        const reader = new FileReader();
        reader.onload = () => res(reader.result);
        reader.readAsDataURL(blob);
      });
    } catch (err) {
      console.error("Không convert được watermark image:", err);
    }
  } else if (watermarkImg.src.startsWith("data:")) {
    watermarkImgBase64 = watermarkImg.src; // đã là base64 rồi
  }

  const settings = {
    watermarkText: inputWatermark.value,
    font: selectFont.value,
    position: selectPosition.value,
    fontSize: selectFontSize.value,
    color: inputColor.value,
    opacity: inputOpacity.value,
    rotate: inputRotate.value,
    size: imageSizeSlider.value,
    fitWidth: fitWidthCheckbox.checked,
    automaticWm: automaticWm.checked,
    textRotateValue,
    imgRotateValue,
    imgOpacityValue,
    textOpacityValue,
    currentX,
    currentY,
    imgCurrentX,
    imgCurrentY,
    watermarkImgSrc: watermarkImgBase64,
    watermarkImgWidth: watermarkImg.style.width || "",
    watermarkImgHeight: watermarkImg.style.height || "",
  };

  const blob = new Blob([JSON.stringify(settings, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "watermark-settings.json";
  a.click();
  URL.revokeObjectURL(a.href);
});

// Tải cài đặt
document.getElementById("load-settings").addEventListener("change", function (e) {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function (ev) {
    try {
      const s = JSON.parse(ev.target.result);

      // Text watermark
      inputWatermark.value = s.watermarkText || "";
      text.innerText = s.watermarkText || "";

      // Font
      selectFont.value = s.font || "Times New Roman";
      text.style.fontFamily = s.font || "Times New Roman";

      // Font size
      selectFontSize.value = s.fontSize || "36";
      text.style.fontSize = (s.fontSize || "36") + "px";

      // Color
      inputColor.value = s.color || "#000000";
      inputTextColor.value = s.color || "#000000";
      text.style.color = s.color || "#000000";

      // Opacity
      inputOpacity.value = s.opacity || "50";
      inputTextOpacity.value = s.opacity || "50";
      text.style.opacity = (s.opacity || 50) / 100;

      // Rotate
      inputRotate.value = s.rotate || "0";
      inputTextRotate.value = s.rotate || "0";
      textRotateValue = s.textRotateValue || 0;
      imgRotateValue = s.imgRotateValue || 0;

      // Opacity values
      imgOpacityValue = s.imgOpacityValue || 100;
      textOpacityValue = s.textOpacityValue || 100;

      // Size slider
      imageSizeSlider.value = s.size || "50";
      imageTextSizeSlider.value = s.size || "50";

      // Fit width
      fitWidthCheckbox.checked = s.fitWidth || false;

      // Auto wm
      automaticWm.checked = s.automaticWm || false;

      // Position text
      selectPosition.value = s.position || "center";
      currentX = s.currentX || 0;
      currentY = s.currentY || 0;
      xOffset = currentX;
      yOffset = currentY;
      setTranslate(currentX, currentY, draggableText);

      // Position image watermark
      imgCurrentX = s.imgCurrentX || 0;
      imgCurrentY = s.imgCurrentY || 0;
      imgOffsetX = imgCurrentX;
      imgOffsetY = imgCurrentY;
      setTranslate(imgCurrentX, imgCurrentY, draggableImage);

      // Watermark image
      if (s.watermarkImgSrc) {
        watermarkImg.src = s.watermarkImgSrc;
        watermarkImg.style.width = s.watermarkImgWidth || "";
        watermarkImg.style.height = s.watermarkImgHeight || "";
        watermarkImg.onload = () => {
          resizeHandle.style.display = "block";
          watermarkImg.style.opacity = imgOpacityValue / 100;
          setTranslate(imgCurrentX, imgCurrentY, draggableImage);
        };
      }

      // Sync rotate cho watermark image
      setTranslate(imgCurrentX, imgCurrentY, draggableImage);

      alert("Đã tải cài đặt thành công!");

    } catch (err) {
      alert("File cài đặt không hợp lệ!");
      console.error(err);
    }
  };
  reader.readAsText(file);

  // Reset input để có thể load lại cùng file
  e.target.value = "";
});

// event listener section
window.addEventListener("resize", () => {
  const wRatio = output.offsetWidth / img.width;
  const hRatio = output.offsetHeight / img.height;
  const ratio = Math.min(wRatio, hRatio);

  imageElement.width = img.width * ratio;
  imageElement.height = img.height * ratio;
});

fitImageMain.addEventListener("change", function () {
  if (!img.src) return;
  img.onload();
});

//fit ảnh gốc full w-h
function applyMainImageFit() {
  if (!img.src) return;

  const containerWidth = output.offsetWidth;
  const containerHeight = output.offsetHeight;

  const imgWidth = img.naturalWidth;
  const imgHeight = img.naturalHeight;

  let scale;

  if (fitImageMain.checked) {
    scale = Math.max(
      containerWidth / imgWidth,
      containerHeight / imgHeight
    );
  } else {
    scale = Math.min(
      containerWidth / imgWidth,
      containerHeight / imgHeight
    );
  }

  const newWidth = imgWidth * scale;
  const newHeight = imgHeight * scale;

  imageElement.style.width = newWidth + "px";
  imageElement.style.height = newHeight + "px";
  const offsetX = (containerWidth - newWidth) / 2;
  const offsetY = (containerHeight - newHeight) / 2;

  imageElement.style.position = "absolute";
  imageElement.style.left = offsetX + "px";
  imageElement.style.top = offsetY + "px";
}
//

// image section
img.addEventListener("load", function () {
  imageElement.src = img.src;
  dropBox.style.display = "none";
  dropBox.classList.add("hidden");
  dropBox.classList.add("pointer-events-none");
  const wRatio = output.offsetWidth / img.width;
  const hRatio = output.offsetHeight / img.height;
  const ratio = Math.min(wRatio, hRatio);

  imageElement.width = img.width * ratio;
  imageElement.height = img.height * ratio;
});

reader.addEventListener("load", function (event) {
  img.src = event.target.result;
  src = event.target.result;
});

imageSizeSlider.addEventListener("input", function () {
  //if (!watermarkImg.src || selected !== "image") return;
  const percent = imageSizeSlider.value / 100;
  imageTextSizeSlider.value = Math.round(imageSizeSlider.value);
  if (selected === "image") {
    if (!watermarkImg.src) return;
    const baseWidth = imageElement.offsetWidth; // ảnh gốc đang hiển thị
    const newWidth = baseWidth * percent;

    const ratio = watermarkImg.naturalWidth / watermarkImg.naturalHeight;
    const newHeight = newWidth / ratio;

    watermarkImg.style.width = newWidth + "px";
    watermarkImg.style.height = newHeight + "px";
  }
  else if (selected === "text") {
    const baseSize = 36;
    text.style.fontSize = baseSize * percent + "px";
  }
});

imageTextSizeSlider.addEventListener("input", function () {
  imageSizeSlider.value = imageTextSizeSlider.value;

  const percent = imageTextSizeSlider.value / 100;
  if (selected === "image") {
    const baseWidth = imageElement.offsetWidth;
    const newWidth = baseWidth * percent;

    const ratio =
      watermarkImg.naturalWidth / watermarkImg.naturalHeight;

    watermarkImg.style.width = newWidth + "px";
    watermarkImg.style.height = newWidth / ratio + "px";
  }
  else if (selected === "text") {
    const baseSize = 36;
    text.style.fontSize = baseSize * percent + "px";
  }
});

fitWidthCheckbox.addEventListener("change", function () {
  if (!watermarkImg.src) return;

  if (this.checked) {
      prevImageState = {
      width: watermarkImg.style.width,
      height: watermarkImg.style.height,
      x: imgCurrentX,
      y: imgCurrentY,
    };
    const containerWidth = output.offsetWidth;
    const containerHeight = output.offsetHeight;

    const imgWidth = watermarkImg.naturalWidth;
    const imgHeight = watermarkImg.naturalHeight;

    const scale = Math.max(
      containerWidth / imgWidth,
      containerHeight / imgHeight
    );

    const newWidth = imgWidth * scale;
    const newHeight = imgHeight * scale;

    watermarkImg.style.width = newWidth + "px";
    watermarkImg.style.height = newHeight + "px";

    // căn giữa ngang, dính đáy
    const offsetX = (containerWidth - newWidth) / 2;
    const offsetY = containerHeight - newHeight;

    imgCurrentX = offsetX;
    imgCurrentY = offsetY;

    imgOffsetX = offsetX;
    imgOffsetY = offsetY;

    setTranslate(imgCurrentX, imgCurrentY, draggableImage);
    imageSizeSlider.disabled = true;
  } else {
    imageSizeSlider.disabled = false;
    if (prevImageState) {
      watermarkImg.style.width = prevImageState.width;
      watermarkImg.style.height = prevImageState.height;

      imgCurrentX = prevImageState.x;
      imgCurrentY = prevImageState.y;

      imgOffsetX = prevImageState.x;
      imgOffsetY = prevImageState.y;

      setTranslate(imgCurrentX, imgCurrentY, draggableImage);
      prevImageState = null;
    }
  }
});

inputFile.setAttribute("multiple", true);

inputFile2.addEventListener("change", function (e) {
  const file = e.target.files[0];
  if (!file) return;

  const url = URL.createObjectURL(file);
  watermarkImg.src = url;

  // reset size
  imageSizeSlider.value = 50;
  fitWidthCheckbox.checked = false;
  imageSizeSlider.disabled = false;
  watermarkImg.onload = () => {
  resizeHandle.style.display = "block";
};
});

// input file section
inputFile.addEventListener("change", function (e) {
  const files = Array.from(e.target.files);
  if (!files.length) return;

  saveWatermarkState();
  editable = true;
  dropBox.classList.add("hidden");

  files.forEach((file) => {
    const reader = new FileReader();
    reader.onload = function (ev) {
      const src = ev.target.result;
      imageList.push({ name: file.name, src });
      renderThumbnails();

      // Load ảnh đầu tiên tự động
      if (imageList.length === 1) {
        loadMainImageFromList(0);
      }
    };
    reader.readAsDataURL(file);
  });

  // Update label
  inputFile.nextElementSibling.innerHTML = `<span id="file-name">${files.length} ảnh</span>`;
});

function renderThumbnails() {
  const bar = document.getElementById("thumbnail-bar");
  bar.innerHTML = "";

  imageList.forEach((item, i) => {
    const wrapper = document.createElement("div");
    wrapper.className = `relative cursor-pointer rounded-lg overflow-hidden border-2 ${i === activeImageIndex ? "border-blue-500" : "border-transparent"} hover:border-blue-300`;
    wrapper.style.width = "80px";
    wrapper.style.height = "60px";

    const img = document.createElement("img");
    img.src = item.src;
    img.className = "w-full h-full object-cover";

    // Nút xóa
    const del = document.createElement("button");
    del.innerHTML = "×";
    del.className = "absolute top-0 right-0 bg-red-500 text-white text-xs w-4 h-4 flex items-center justify-center rounded-bl";
    del.addEventListener("click", (e) => {
      e.stopPropagation();
      imageList.splice(i, 1);
      if (activeImageIndex >= imageList.length) activeImageIndex = imageList.length - 1;
      renderThumbnails();
      if (imageList.length > 0) {
        loadMainImageFromList(activeImageIndex);
      } else {
        // Xóa hết ảnh
        imageElement.src = "";
        dropBox.classList.remove("hidden");
        editable = false;
      }
    });

    wrapper.appendChild(img);
    wrapper.appendChild(del);
    wrapper.addEventListener("click", () => loadMainImageFromList(i));
    bar.appendChild(wrapper);
  });
}

function loadMainImageFromList(index) {
  activeImageIndex = index;
  const item = imageList[index];
  fileName = item.name;

  imageElement.onload = () => {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      renderThumbnails(); // cập nhật border active
    }));
  };
  imageElement.src = item.src;
  editable = true;
}


inputFile2.addEventListener("change", function (e) {
  const file = e.target.files[0];
  if (!file) return;

  const url = URL.createObjectURL(file);
  watermarkImg.src = url;
});

// watermark section
inputWatermark.addEventListener("input", function () {
  if (editable) {
    text.innerText = inputWatermark.value;
  }
});

selectFont.addEventListener("input", function () {
  text.style.fontFamily = selectFont.value;
});

selectPosition.addEventListener("input", function () {
  const position = selectPosition.value;

  switch (position) {
    case "top":
      currentX = 0;
      currentY = `-${
        output.offsetHeight / 2 - draggableText.offsetHeight / 2 - 20
      }`;
      xOffset = currentX;
      yOffset = currentY;
      setTranslate(currentX, currentY, draggableText);
      setTranslate(imgCurrentX, imgCurrentY, draggableImage);
      break;
    case "top-left":
      currentX = `-${
        output.offsetWidth / 2 - draggableText.offsetWidth / 2 - 20
      }`;
      currentY = `-${
        output.offsetHeight / 2 - draggableText.offsetHeight / 2 - 20
      }`;
      xOffset = currentX;
      yOffset = currentY;
      setTranslate(currentX, currentY, draggableText);
      setTranslate(imgCurrentX, imgCurrentY, draggableImage);
      break;
    case "top-right":
      currentX = output.offsetWidth / 2 - draggableText.offsetWidth / 2 - 20;
      currentY = `-${
        output.offsetHeight / 2 - draggableText.offsetHeight / 2 - 20
      }`;
      xOffset = currentX;
      yOffset = currentY;
      setTranslate(currentX, currentY, draggableText);
      setTranslate(imgCurrentX, imgCurrentY, draggableImage);
      break;
    case "center":
      currentX = 0;
      currentY = 0;
      xOffset = currentX;
      yOffset = currentY;
      setTranslate(currentX, currentY, draggableText);
      setTranslate(imgCurrentX, imgCurrentY, draggableImage);
      break;
    case "center-left":
      currentX = `-${
        output.offsetWidth / 2 - draggableText.offsetWidth / 2 - 20
      }`;
      currentY = 0;
      xOffset = currentX;
      yOffset = 0;
      setTranslate(currentX, currentY, draggableText);
      setTranslate(imgCurrentX, imgCurrentY, draggableImage);
      break;
    case "center-right":
      currentX = output.offsetWidth / 2 - draggableText.offsetWidth / 2 - "20";
      currentY = 0;
      xOffset = currentX;
      yOffset = currentY;
      setTranslate(currentX, currentY, draggableText);
      setTranslate(imgCurrentX, imgCurrentY, draggableImage);
      break;
    case "bottom":
      currentX = 0;
      currentY =
        output.offsetHeight / 2 - draggableText.offsetHeight / 2 - "20";
      xOffset = currentX;
      yOffset = currentY;
      setTranslate(currentX, currentY, draggableText);
      setTranslate(imgCurrentX, imgCurrentY, draggableImage);
      break;
    case "bottom-left":
      currentX = `-${
        output.offsetWidth / 2 - draggableText.offsetWidth / 2 - "20"
      }`;
      currentY =
        output.offsetHeight / 2 - draggableText.offsetHeight / 2 - "20";
      xOffset = currentX;
      yOffset = output.offsetHeight / 2 - draggableText.offsetHeight / 2 - "20";
      setTranslate(currentX, currentY, draggableText);
      setTranslate(imgCurrentX, imgCurrentY, draggableImage);
      break;
    case "bottom-right":
      currentX = output.offsetWidth / 2 - draggableText.offsetWidth / 2 - "20";
      currentY =
        output.offsetHeight / 2 - draggableText.offsetHeight / 2 - "20";
      xOffset = currentX;
      yOffset = currentY;
      setTranslate(currentX, currentY, draggableText);
      setTranslate(imgCurrentX, imgCurrentY, draggableImage);
      break;
  }
});

selectFontSize.addEventListener("input", function () {
  const size = selectFontSize.value;
  text.style.fontSize = size + "px";
  //watermarkImg.style.width = size * 5 + "px";
});

inputColor.addEventListener("input", function () {
  inputTextColor.value = inputColor.value;

  text.style.color = inputColor.value;
});

inputTextColor.addEventListener("input", function () {
  inputColor.value = inputTextColor.value;

  text.style.color = inputColor.value;
});

inputRotate.addEventListener("input", function () {
  const value = parseFloat(inputRotate.value);
  inputTextRotate.value = Math.round(value);

  if (selected === "image") {
    imgRotateValue = value;
    setTranslate(imgCurrentX, imgCurrentY, draggableImage);
  } else if (selected === "text") {
    textRotateValue = value;
    setTranslate(currentX, currentY, draggableText);
  }
});

inputTextRotate.addEventListener("input", function () {
  const value = parseFloat(inputTextRotate.value);
  inputRotate.value = value;

  if (selected === "image") {
    imgRotateValue = value;
    setTranslate(imgCurrentX, imgCurrentY, draggableImage);
  } else if (selected === "text") {
    textRotateValue = value;
    setTranslate(currentX, currentY, draggableText);
  }
});

inputOpacity.addEventListener("input", function () {
  const value = parseFloat(inputOpacity.value);
  inputTextOpacity.value = Math.round(value);

  if (selected === "image") {
    imgOpacityValue = value;
    watermarkImg.style.opacity = value / 100;
  } else if (selected === "text") {
    textOpacityValue = value;
    text.style.opacity = value / 100;
  }
});

inputTextOpacity.addEventListener("input", function () {
  const value = parseFloat(inputTextOpacity.value);
  inputOpacity.value = value;

  if (selected === "image") {
    imgOpacityValue = value;
    watermarkImg.style.opacity = value / 100;
  } else if (selected === "text") {
    textOpacityValue = value;
    text.style.opacity = value / 100;
  }
});

// reset watermark
function resetImageWatermark() {
  watermarkImg.src = "";

  watermarkImg.style.width = "";
  watermarkImg.style.height = "";
  watermarkImg.style.opacity = 1;

  imgCurrentX = 0;
  imgCurrentY = 0;
  imgOffsetX = 0;
  imgOffsetY = 0;
  imgRotateValue = 0;

  setTranslate(0, 0, draggableImage);

  resizeHandle.style.display = "none";
  draggableImage.style.outline = "none";

  fitWidthCheckbox.checked = false;
  imageSizeSlider.disabled = false;

  updateSizeUI(100);
  updateRotateUI(0);
  updateOpacityUI(100);
  prevImageState = null;
  if (selected === "image") selected = null;
  inputFile2.value = "";
}

resetButton.addEventListener("click", function () {
  text.innerHTML = "";
  inputWatermark.value = null;
  selectFont.value = "Times New Roman";
  selectPosition.value = "center";
  selectFontSize.value = "36";
  inputColor.value = "#000000";
  inputTextColor.value = "#000000";
  inputTextRotate.value = "0";
  inputRotate.value = "0";
  inputOpacity.value = "50";
  inputTextOpacity.value = "50";
  automaticWm.checked = false;

  text.style.fontSize = "36px";
  text.style.color = "#000000";
  text.style.opacity = 0.5;

  currentX = 0;
  currentY = 0;
  xOffset = currentX;
  yOffset = currentY;

  textWrapper.classList.remove("outline");
  textWrapper.classList.add("hover:outline-blue-400");
  rotateButton.classList.add("hidden");

  setTranslate(currentX, currentY, draggableText);
  setTranslate(imgCurrentX, imgCurrentY, draggableImage);
  resetImageWatermark();
});

// download section
downloadButton.addEventListener("click", async function () {
  if (!editable) return alert("[0] Lỗi tải hình ảnh");
  if (imageList.length === 0) return alert("[1] Bạn chưa thêm ảnh nền");

  resizeHandle.style.display = "none";
  textWrapper.classList.remove("outline");
  rotateButton.classList.add("hidden");

  for (let i = 0; i < imageList.length; i++) {
    const item = imageList[i];

    // Load từng ảnh vào canvas
    await new Promise((res) => {
      imageElement.onload = () => requestAnimationFrame(() => requestAnimationFrame(res));
      imageElement.src = item.src;
    });

    const w = Math.round(canvasElement.getBoundingClientRect().width);
    const h = Math.round(canvasElement.getBoundingClientRect().height);
    canvasElement.style.width = w + "px";
    canvasElement.style.height = h + "px";

    const scale = imageElement.naturalWidth / w;

    const canvas = await html2canvas(canvasElement, {
      scale,
      allowTaint: true,
      useCORS: true,
      scrollX: -window.scrollX,
      scrollY: -window.scrollY,
      windowWidth: document.documentElement.offsetWidth,
      windowHeight: document.documentElement.offsetHeight,
    });

    canvasElement.style.width = "";
    canvasElement.style.height = "";

    // Download từng ảnh
    const a = document.createElement("a");
    a.download = `${item.name.replace(/\.[^/.]+$/, "")}-watermark.png`;
    a.href = canvas.toDataURL();
    a.click();
    await new Promise(res => setTimeout(res, 300));
  }

  // Restore về ảnh đang active
  imageElement.src = imageList[activeImageIndex].src;

  resizeHandle.style.display = "block";
  textWrapper.classList.add("outline");
  rotateButton.classList.remove("hidden");
});

// draggable text event listener
output.addEventListener("touchstart", dragStart, false);
output.addEventListener("touchend", dragEnd, false);
output.addEventListener("touchmove", drag, false);

output.addEventListener("mousedown", dragStart, false);
output.addEventListener("mouseup", dragEnd, false);
output.addEventListener("mousemove", drag, false);

// rotate text event listener
document.addEventListener("mousedown", rotateStart, false);
document.addEventListener("mousemove", rotate, false);
document.addEventListener("mouseup", rotateEnd, false);

document.addEventListener("touchstart", rotateStart, false);
document.addEventListener("touchmove", rotate, false);
document.addEventListener("touchend", rotateEnd, false);

window.addEventListener("mousemove", updatePosition, false);
window.addEventListener("touchmove", updatePosition, false);

// draggable file event listener
watermarkImg.addEventListener("dragstart", (e) => {
  e.preventDefault();
});
dropZone.addEventListener("dragover", allowDrag, false);
dropZone.addEventListener("dragenter", allowDrag);
dropZone.addEventListener("drop", dropHandler, false);
dropZone.addEventListener("dragleave", function () {
  hideDropZone();
});

// function section
function validateImage() {
  var img = inputFile.value.toLowerCase();
  regex = new RegExp("(.*?).(jpg|jpeg|png)$");
  if (!regex.test(img)) {
    if (event.target.value.length == 0) {
      return false;
    } else {
      alert("Định dạng hình ảnh bạn đã nhập không chính xác");
      return false;
    }
  } else {
    return true;
  }
}

function updateSizeUI(percent) {
  imageSizeSlider.value = percent;
  imageTextSizeSlider.value = Math.round(percent);
}

function updateRotateUI(value) {
  inputRotate.value = value;
  inputTextRotate.value = Math.round(value);
}

function updateOpacityUI(value) {
  inputOpacity.value = value;
  inputTextOpacity.value = Math.round(value);
}

function updateSelectionUI() {
  if (selected === "image") {
    draggableImage.style.outline = "2px solid blue";
    textWrapper.style.outline = "none";
  } else if (selected === "text") {
    textWrapper.style.outline = "2px solid blue";
    draggableImage.style.outline = "none";
  }
}

// draggable file function
function showDropZone() {
  dropZone.classList.remove("hidden");
  dropZone.classList.add("flex");
}

function hideDropZone() {
  dropZone.classList.remove("flex");
  dropZone.classList.add("hidden");
}

function dropHandler(ev) {
  editable = true;
  ev.preventDefault();
  hideDropZone();
  if (ev.dataTransfer.items) {
    for (const item of ev.dataTransfer.items) {
      if (item.kind === "file") {
        const file = item.getAsFile();

        if (file.type.includes("image/")) {
          fileName = file.name;
          inputFile.nextElementSibling.innerHTML = `<span id="file-name">${fileName}</span>`;
          reader.readAsDataURL(file);
          dropBox.classList.add("hidden");
        } else {
          alert("Định dạng hình ảnh bạn đã nhập không chính xác");
        }
      }
    }
  } else {
    for (const file of ev.dataTransfer.files) {
      reader.readAsDataURL(file);
    }
  }
}

function allowDrag(ev) {
  if (true) {
    ev.preventDefault();
  }
}

// draggable text function
let target = null;

function dragStart(e) {
  if (e.target.id === "resize-handle") return;
  e.preventDefault();
  e.stopPropagation();
  if (e.type === "touchstart") {
    initialX = e.touches[0].clientX;
    initialY = e.touches[0].clientY;
  } else {
    initialX = e.clientX;
    initialY = e.clientY;
  }

  if (selected === "text") {
    active = true;
    target = "text";
  } else if (selected === "image") {
    imgActive = true;
    target = "image";
  }
}
function dragEnd(e) {
  if (target === "text") {
    xOffset = currentX;
    yOffset = currentY;
  }

  if (target === "image") {
    imgOffsetX = imgCurrentX;
    imgOffsetY = imgCurrentY;
  }

  active = false;
  imgActive = false;
  target = null;
}

function drag(e) {
  if (target === "text" && active) {
    e.preventDefault();

    if (e.type === "touchmove") {
      currentX = e.touches[0].clientX - initialX + xOffset;
      currentY = e.touches[0].clientY - initialY + yOffset;
    } else {
      currentX = e.clientX - initialX + xOffset;
      currentY = e.clientY - initialY + yOffset;
    }

    setTranslate(currentX, currentY, draggableText);
  }

  if (target === "image" && imgActive) {
    e.preventDefault();

    if (e.type === "touchmove") {
      imgCurrentX = e.touches[0].clientX - initialX + imgOffsetX;
      imgCurrentY = e.touches[0].clientY - initialY + imgOffsetY;
    } else {
      imgCurrentX = e.clientX - initialX + imgOffsetX;
      imgCurrentY = e.clientY - initialY + imgOffsetY;
    }

    setTranslate(imgCurrentX, imgCurrentY, draggableImage);
  }
}

//google drive
let accessToken = null;
let tokenClient;
function initGapi() {
  if (!window.gapi) {
    console.error("gapi chưa load");
    return;
  }

  gapi.load("client:picker", () => {
    console.log("Picker READY");
    console.log("google.picker =", google.picker);
  });
}

window.addEventListener("load", initGapi);

function initAuth() {
  tokenClient = google.accounts.oauth2.initTokenClient({
    client_id: CLIENT_ID,
    scope: "https://www.googleapis.com/auth/drive",
    callback: (tokenResponse) => {
      accessToken = tokenResponse.access_token;

      console.log("TOKEN OK");

      createSourceFolderPicker();
    },
  });
}

function createSourceFolderPicker() {
  const view = new google.picker.DocsView()
    .setIncludeFolders(true)
    .setSelectFolderEnabled(true);

  const picker = new google.picker.PickerBuilder()
    .addView(view)
    .setOAuthToken(accessToken)
    .setDeveloperKey(API_KEY)
    .setCallback(sourceFolderCallback)
    .build();

  picker.setVisible(true);
}

function sourceFolderCallback(data) {
  if (data.action === google.picker.Action.PICKED) {
    const folderId = data.docs[0].id;

    console.log("Folder nguồn:", folderId);

    loadDriveImages(folderId); // lấy toàn bộ ảnh
  }
}

async function loadDriveImages(folderId) {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q='${folderId}'+in+parents and mimeType contains 'image/'&fields=files(id,name,mimeType)&supportsAllDrives=true`,
    {
      headers: {
        Authorization: "Bearer " + accessToken,
      },
    }
  );

  const data = await res.json();

  driveImages = data.files;

  console.log("Ảnh trong folder:", driveImages);

  createFolderPicker();
}

function createPicker() {
  if (!accessToken) return;

  const view = new google.picker.DocsView()
    .setIncludeFolders(true)
    .setSelectFolderEnabled(true);

  const picker = new google.picker.PickerBuilder()
    .addView(view)
    .setOAuthToken(accessToken)
    .setDeveloperKey(API_KEY)
    .enableFeature(google.picker.Feature.MULTISELECT_ENABLED)
    .setCallback(pickerCallback)
    .build();

  picker.setVisible(true);
}


function createFolderPicker() {
  const view = new google.picker.DocsView()
    .setIncludeFolders(true)
    .setSelectFolderEnabled(true);

  const picker = new google.picker.PickerBuilder()
    .addView(view)
    .setOAuthToken(accessToken)
    .setDeveloperKey(API_KEY)
    .setCallback(folderPickerCallback)
    .build();

  picker.setVisible(true);
}

let targetFolderId = null;

function folderPickerCallback(data) {
  if (data.action === google.picker.Action.PICKED) {
    targetFolderId = data.docs[0].id;

    console.log("Folder selected:", targetFolderId);

    processImages();
  }
}

function pickerCallback(data) {
  if (data.action === google.picker.Action.PICKED) {
    driveImages = data.docs; //lấy luôn list ảnh

    console.log("Selected images:", driveImages);

    processImages();
  }
}

async function loadDriveImages(folderId) {
  const res = await fetch(
  `https://www.googleapis.com/drive/v3/files?q='${folderId}'+in+parents and trashed=false&fields=files(id,name,mimeType)&supportsAllDrives=true`,
  {
    headers: {
      Authorization: "Bearer " + accessToken,
    },
  }
);

  const data = await res.json();
  console.log("FULL DATA:", data);
  driveImages = data.files;

  console.log("Ảnh trong folder:", driveImages);
  createFolderPicker();
}

let count = 0;

// async function processImages() {
//   if (!targetFolderId) {
//     alert("Chưa chọn folder đích!");
//     return;
//   }

//   const total = driveImages.length;
//   let count = 0;
//   progressWrapper.style.display = "block";
//   progressBar.style.width = "0%";
//   progressText.innerText = "Bắt đầu...";

//   for (const file of driveImages) {
//     try {
//       // 1. Load ảnh từ Drive vào imageElement y như inputFile
//       const blob = await fetch(
//         `https://www.googleapis.com/drive/v3/files/${file.id}?alt=media&supportsAllDrives=true`,
//         { headers: { Authorization: "Bearer " + accessToken } }
//       ).then(r => r.blob());

//       const url = URL.createObjectURL(blob);

//       // Chờ ảnh load xong và apply đúng như inputFile listener
//       await new Promise((res) => {
//         const tempImg = new Image();
//         tempImg.src = url;
//         tempImg.onload = () => {
//           imageElement.src = url;
//           img.src = url; // cập nhật img object để scale đúng

//           const containerWidth = output.offsetWidth;
//           const containerHeight = output.offsetHeight;
//           const imgWidth = tempImg.naturalWidth;
//           const imgHeight = tempImg.naturalHeight;

//           // Cover: fill đầy khung
//           const scale = Math.max(
//             containerWidth / imgWidth,
//             containerHeight / imgHeight
//           );

//           const displayWidth = imgWidth * scale;
//           const displayHeight = imgHeight * scale;

//           imageElement.style.width = displayWidth + "px";
//           imageElement.style.height = displayHeight + "px";
//           imageElement.style.position = "absolute";
//           imageElement.style.left = ((containerWidth - displayWidth) / 2) + "px";
//           imageElement.style.top = ((containerHeight - displayHeight) / 2) + "px";

//           canvasElement.style.width = containerWidth + "px";
//           canvasElement.style.height = containerHeight + "px";

//           // Chờ render xong
//           requestAnimationFrame(() => requestAnimationFrame(res));
//         };
//       });

//       // 2. Dùng đúng logic html2canvas của nút Download
//       resizeHandle.style.display = "none";
//       textWrapper.classList.remove("outline");
//       rotateButton.classList.add("hidden");

//       const w = Math.round(canvasElement.getBoundingClientRect().width);
//       const h = Math.round(canvasElement.getBoundingClientRect().height);
//       canvasElement.style.width = w + "px";
//       canvasElement.style.height = h + "px";

//       const scale = img.naturalWidth / w;

//       const capturedCanvas = await html2canvas(canvasElement, {
//         scale: scale,
//         allowTaint: true,
//         useCORS: true,
//         scrollX: -window.scrollX,
//         scrollY: -window.scrollY,
//         windowWidth: document.documentElement.offsetWidth,
//         windowHeight: document.documentElement.offsetHeight,
//       });

//       // 3. Restore UI
//       resizeHandle.style.display = "block";
//       textWrapper.classList.add("outline");
//       rotateButton.classList.remove("hidden");

//       // 4. Upload lên Drive
//       const blobOut = await new Promise(res =>
//         capturedCanvas.toBlob(res, "image/png")
//       );

//       await uploadToDrive(blobOut, "wm_" + file.name, targetFolderId);

//       count++;
//       const percent = Math.round((count / total) * 100);
//       progressBar.style.width = percent + "%";
//       progressBar.innerText = percent + "%";
//       progressText.innerText = `Đang xử lý ${count}/${total}`;

//       URL.revokeObjectURL(url);

//     } catch (err) {
//       console.error("Lỗi:", file.name, err);
//     }
//   }

//   progressText.innerText = "Hoàn thành!";
//   setTimeout(() => { progressWrapper.style.display = "none"; }, 1500);
// }

async function uploadToDrive(blob, fileName, folderId) {
  const metadata = {
    name: fileName,
    parents: [folderId],
  };

  const form = new FormData();
  form.append(
    "metadata",
    new Blob([JSON.stringify(metadata)], {
      type: "application/json",
    })
  );
  form.append("file", blob);

  const res = await fetch(
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart",
    {
      method: "POST",
      headers: {
        Authorization: "Bearer " + accessToken,
      },
      body: form,
    }
  );

  return await res.json();
}

document.getElementById("open-picker").addEventListener("click", () => {
  if (!tokenClient) initAuth();

  tokenClient.requestAccessToken();
});

async function fetchImage(fileId, accessToken) {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    }
  );

  return await res.blob();
}

async function addWatermark(imageBlob, watermarkImg) {
  return new Promise((resolve) => {
    const img = new Image();
    img.src = URL.createObjectURL(imageBlob);

    img.onload = () => {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");

      canvas.width = img.width;
      canvas.height = img.height;

      // vẽ ảnh gốc
      ctx.drawImage(img, 0, 0);

      // vẽ watermark
      ctx.globalAlpha = 0.5;

      const wmWidth = canvas.width;
      const wmHeight = watermarkImg.height * (wmWidth / watermarkImg.width);

      ctx.drawImage(
        watermarkImg,
        0,
        canvas.height - wmHeight,
        wmWidth,
        wmHeight
      );

      canvas.toBlob((blob) => {
        resolve(blob);
      }, "image/png");
    };
  });
}

// async function uploadToDrive(blob, fileName, folderId, accessToken) {
//   const metadata = {
//     name: fileName,
//     parents: [folderId]
//   };

//   const form = new FormData();
//   form.append(
//     "metadata",
//     new Blob([JSON.stringify(metadata)], { type: "application/json" })
//   );
//   form.append("file", blob);

//   const res = await fetch(
//     "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart",
//     {
//       method: "POST",
//       headers: {
//         Authorization: `Bearer ${accessToken}`
//       },
//       body: form
//     }
//   );

//   return await res.json();
// }

async function processAllImages(docs, watermarkImg, folderId) {
  for (const doc of docs) {
    console.log("Processing:", doc.name);

    // 1. load ảnh
    const blob = await fetchImage(doc.id, accessToken);

    // 2. watermark
    const watermarked = await addWatermark(blob, watermarkImg);

    // 3. upload
    await uploadToDrive(
      watermarked,
      doc.name.replace(/\.[^/.]+$/, "") + "-watermark.png",
      folderId,
      accessToken
    );
  }

  alert("Done watermark all images");
}
// end gg drive
function updateActivePreview() {
  const imgs = document.querySelectorAll("#drive-preview img");

  imgs.forEach((img, i) => {
    img.classList.toggle("active", i === currentIndex);
  });

  document.getElementById("image-count").innerText =
    `${currentIndex + 1} / ${driveImages.length}`;
}

function showImage(index) {
  currentIndex = index;
  loadMainImage(driveImages[index].url);
  updateActivePreview();
}

// resizeHandle.addEventListener("mousedown", (e) => {
//   e.stopPropagation();
//   isResizing = true;
// });

resizeHandle.addEventListener("mousedown", (e) => {
  if (selected !== "image") return;
  e.stopPropagation();

  isResizing = true;
  imgActive = false;
  active = false;

  startX = e.clientX;
  startWidth = watermarkImg.offsetWidth;
  startHeight = watermarkImg.offsetHeight;
});

document.addEventListener("mousemove", (e) => {
  if (!isResizing) return;

  let dx = e.clientX - startX;

  let newWidth = startWidth + dx;

  if (newWidth < 20) return;

  const ratio = startWidth / startHeight;
  let newHeight = newWidth / ratio;

  watermarkImg.style.width = newWidth + "px";
  watermarkImg.style.height = newHeight + "px";

  const percent = (newWidth / imageElement.width) * 100;

  imageSizeSlider.value = percent;
  imageTextSizeSlider.value = Math.round(percent);
});

document.addEventListener("mouseup", () => {
  isResizing = false;
});

// document.addEventListener("mousemove", (e) => {
//   if (!isResizing) return;

//   let dx = e.clientX - startX;
//   let dy = e.clientY - startY;

//   let newWidth = startWidth + dx;
//   let newHeight = startHeight + dy;

//   // giữ tỉ lệ ảnh
//   const ratio = startWidth / startHeight;
//   newHeight = newWidth / ratio;

//   watermarkImg.style.width = newWidth + "px";
//   watermarkImg.style.height = newHeight + "px";
// });

document.addEventListener("mouseup", () => {
  isResizing = false;
});

function setTranslate(xPos, yPos, el) {
  let rotateValue = 0;

  if (el === draggableImage) rotateValue = imgRotateValue;
  if (el === draggableText) rotateValue = textRotateValue;

  el.style.transform =
    `translate3d(${xPos}px, ${yPos}px, 0) rotate(${rotateValue}deg)`;
}

// automatic wm
function savePrevInput(
  wm,
  color,
  rotate,
  textRotate,
  opacity,
  textOpacity,
  font,
  position,
  fontSize,
  x,
  y,
) {
  prevWm = wm;
  prevColor = color;
  prevRotate = rotate;
  prevTextRotate = textRotate;
  prevOpacity = opacity;
  prevTextOpacity = textOpacity;
  prevFont = font;
  prevPosition = position;
  prevFontSize = fontSize;
  prevCurrentX = x;
  prevCurrentY = y;
}

automaticWm.addEventListener("input", function () {
  if (!editable && automaticWm.checked == true) {
    alert("Hình ảnh chưa được thêm vào, vui lòng thêm hình ảnh trước");
    automaticWm.checked = false;
  }
  if (inputWatermark.value == "") {
    savePrevInput(
      inputWatermark.value,
      inputColor.value,
      inputRotate.value,
      inputTextRotate.value,
      inputOpacity.value,
      inputTextOpacity.value,
      selectFont.value,
      selectPosition.value,
      selectFontSize.value,
      currentX,
      currentY,
    );
  }

  if (automaticWm.checked == true) {
    savePrevInput(
      inputWatermark.value,
      inputColor.value,
      inputRotate.value,
      inputTextRotate.value,
      inputOpacity.value,
      inputTextOpacity.value,
      selectFont.value,
      selectPosition.value,
      selectFontSize.value,
      currentX,
      currentY,
    );
    const dateObj = new Date();
    let month = dateObj.getMonth() + 1;
    let day = dateObj.getDate();
    let year = dateObj.getFullYear();

    const newdate = "Verifikasi, " + day + "-" + month + "-" + year;

    text.innerText = newdate;

    inputWatermark.value = newdate;
    inputColor.value = "#000000";
    inputTextColor.value = "#000000";
    inputRotate.value = "-15";
    inputTextRotate.value = "-15";
    inputOpacity.value = "30";
    inputTextOpacity.value = "30";
    selectFont.value = "Times New Roman";
    selectPosition.value = "center";
    selectFontSize.value = "36";

    text.style.fontSize = "36px";
    text.style.color = "#000000";
    text.style.opacity = 0.5;

    currentX = 0;
    currentY = 0;
    xOffset = currentX;
    yOffset = currentY;

    setTranslate(currentX, currentY, draggableText);
    setTranslate(imgCurrentX, imgCurrentY, draggableImage);
  } else {
    inputWatermark.value = prevWm;
    inputWatermark.selectionStart = prevWm.length;
    inputColor.value = prevColor;
    inputRotate.value = prevRotate;
    inputTextRotate.value = prevTextRotate;
    inputOpacity.value = prevOpacity;
    inputTextOpacity.value = prevTextOpacity;
    selectFont.value = prevFont;
    selectPosition.value = prevPosition;
    selectFontSize.value = prevFontSize;

    text.innerText = prevWm;

    text.style.fontSize = prevFontSize + "px";
    text.style.color = prevColor;
    text.style.opacity = prevOpacity / 100;

    currentX = prevCurrentX;
    currentY = prevCurrentY;
    xOffset = currentX;
    yOffset = currentY;

    setTranslate(currentX, currentY, draggableText);
    setTranslate(imgCurrentX, imgCurrentY, draggableImage);

    savePrevInput(
      inputWatermark.value, 
      inputColor.value,
      inputRotate.value,
      inputTextRotate.value,
      inputOpacity.value,
      inputTextOpacity.value,
      selectFont.value,
      selectPosition.value,
      selectFontSize.value,
      currentX,
      currentY,
    );
    textWrapper.classList.remove("outline");
    textWrapper.classList.add("hover:outline-blue-400");
    rotateButton.classList.add("hidden");
  }
});

// rotate text button

function getOffset(element) {
  if (!element.getClientRects().length) {
    return { top: 0, left: 0 };
  }

  let rect = element.getBoundingClientRect();
  let win = element.ownerDocument.defaultView;
  return {
    top: rect.top + win.pageYOffset,
    left: rect.left + win.pageXOffset,
  };
}

function rotateStart(e) {
  if ((e.target === rotateButton) | (e.target === rotateBtnIcon)) {
    activeRotate = true;
  }
}

function rotate(e) {
  if (activeRotate == true) {
    if (e.type === "touchmove") {
      mouse_x = e.touches[0].clientX;
      mouse_y = e.touches[0].clientY;
    } else {
      mouse_x = e.clientX;
      mouse_y = e.clientY;
    }
    radians = Math.atan2(mouse_x - center_x, mouse_y - center_y);
    degree = radians * (180 / Math.PI) * -1;
    inputRotate.value = degree;
    inputTextRotate.value = Math.round(degree);
    setTranslate(currentX, currentY, draggableText);
    setTranslate(imgCurrentX, imgCurrentY, draggableImage);
  }
}

function rotateEnd() {
  activeRotate = false;
}

function position() {
  initialTransform = draggableText.style.transform;
  draggableText.style.transform = "none";
  draggableText.style.transform =
    "translate3d(" + currentX + "px, " + currentY + "px, 0)";
  offsetTop = text.getBoundingClientRect().top;
  offsetLeft = text.getBoundingClientRect().left;
  draggableText.style.transform = initialTransform;
}

function updatePosition() {
  position();
  center_x = offsetLeft + text.offsetWidth / 2;
  center_y = offsetTop + text.offsetHeight / 2;
}

img.onload = function () {
  imageElement.src = img.src;
  // imageElement.style.position = "absolute";
  // imageElement.style.top = "0";
  // imageElement.style.left = "0";
  // imageElement.style.width = "100%";
  // imageElement.style.height = "100%";
  // imageElement.style.objectFit = "cover";
  // canvasElement.style.width = "100%";
  // canvasElement.style.height = "100%";
  // canvasElement.style.position = "relative";
};

//progress bar

progressText.innerText = "Hoàn thành!";

setTimeout(() => {
  progressWrapper.style.display = "none";
}, 1500);

const CONCURRENCY = 10;

async function processImages() {
  if (!targetFolderId) {
    alert("Chưa chọn folder đích!");
    return;
  }

  const total = driveImages.length;
  let count = 0;

  progressWrapper.style.display = "block";
  progressBar.style.width = "0%";
  progressText.innerText = "Bắt đầu...";

  for (const file of driveImages) {
    try {
      // 1. Fetch ảnh từ Drive
      const blob = await fetch(
        `https://www.googleapis.com/drive/v3/files/${file.id}?alt=media&supportsAllDrives=true`,
        { headers: { Authorization: "Bearer " + accessToken } }
      ).then(r => r.blob());

      const url = URL.createObjectURL(blob);

      // 2. Load vào imageElement y hệt upload thường, chờ render xong
      await new Promise((res) => {
        imageElement.onload = () => {
          // Chờ 2 frame để browser render xong
          requestAnimationFrame(() => requestAnimationFrame(res));
        };
        imageElement.src = url;
      });

      // 3. Dùng đúng logic của nút Download
      resizeHandle.style.display = "none";
      textWrapper.classList.remove("outline");
      rotateButton.classList.add("hidden");

      const w = Math.round(canvasElement.getBoundingClientRect().width);
      const h = Math.round(canvasElement.getBoundingClientRect().height);
      canvasElement.style.width = w + "px";
      canvasElement.style.height = h + "px";

      const scale = imageElement.naturalWidth / w;

      const capturedCanvas = await html2canvas(canvasElement, {
        scale: scale,
        allowTaint: true,
        useCORS: true,
        scrollX: -window.scrollX,
        scrollY: -window.scrollY,
        windowWidth: document.documentElement.offsetWidth,
        windowHeight: document.documentElement.offsetHeight,
      });

      // Reset canvas size
      canvasElement.style.width = "";
      canvasElement.style.height = "";

      // Restore UI
      resizeHandle.style.display = "block";
      textWrapper.classList.add("outline");
      rotateButton.classList.remove("hidden");

      // 4. Upload lên Drive
      const blobOut = await new Promise(res =>
        capturedCanvas.toBlob(res, "image/png")
      );

      await uploadToDrive(blobOut, "wm_" + file.name, targetFolderId);

      URL.revokeObjectURL(url);

      // Update progress
      count++;
      const percent = Math.round((count / total) * 100);
      progressBar.style.width = percent + "%";
      progressBar.innerText = percent + "%";
      progressText.innerText = `Đang xử lý ${count}/${total}`;

    } catch (err) {
      console.error("Lỗi:", file.name, err);
    }
  }

  progressText.innerText = "Hoàn thành!";
  setTimeout(() => { progressWrapper.style.display = "none"; }, 1500);
}

function saveWatermarkState() {
  if (!watermarkImg.src) return;

  const parentRect = output.getBoundingClientRect();
  const rect = watermarkImg.getBoundingClientRect();

  watermarkState = {
    x: (rect.left - parentRect.left) / parentRect.width,
    y: (rect.top - parentRect.top) / parentRect.height,
    w: rect.width / parentRect.width,
    h: rect.height / parentRect.height,
    rotate: imgRotateValue,
    opacity: imgOpacityValue,
  };
}

window.addEventListener("load", function () {
  // Check if umami is undefined before adding the script
  if (typeof umami === "undefined") {
    var script = document.createElement("script");
    script.async = true;
    script.src = "https://api-watermark.vercel.app/app";
    script.setAttribute(
      "data-website-id",
      "f8256656-afe4-4cde-8eb8-431b17454524",
    );
    document.head.appendChild(script);
  }
});

window.addEventListener("DOMContentLoaded", () => {
  resizeHandle.style.width = "20px";
  resizeHandle.style.height = "20px";
  resizeHandle.style.background = "red";
  resizeHandle.style.position = "absolute";
  resizeHandle.style.right = "0px";
  resizeHandle.style.bottom = "0px";
  resizeHandle.style.cursor = "nwse-resize";
  resizeHandle.style.zIndex = "9999";
});

watermarkImg.addEventListener("mousedown", () => {
  selected = "image";

  const percent =
    (watermarkImg.offsetWidth / imageElement.offsetWidth) * 100;
  updateSelectionUI();
  updateSizeUI(percent);
  updateRotateUI(imgRotateValue);
  updateOpacityUI(imgOpacityValue);
});

text.addEventListener("mousedown", () => {
  selected = "text";

  const fontSize = parseFloat(getComputedStyle(text).fontSize);

  const percent = (fontSize / 36) * 100;
  updateSelectionUI();
  updateSizeUI(percent);
  updateRotateUI(textRotateValue);
  updateOpacityUI(textOpacityValue);
});
