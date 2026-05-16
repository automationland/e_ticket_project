/**
 * Image Merger Core Logic v3.6 - OOP Version
 * Features: Đồng bộ Nút xoay 90° & Slider xoay tùy thích, Nhập số Filter, Sửa lỗi Pan/Rotate
 * Part of e_ticket_project - Automation Land
 */

class ImageMergerApp {
  constructor() {
    this.state = {
      img1: {
        data: null,
        rotation: 0,
        zoom: 1,
        cropper: null,
        x: 0,
        y: 0,
        brightness: 100,
        contrast: 100,
      },
      img2: {
        data: null,
        rotation: 0,
        zoom: 1,
        cropper: null,
        x: 0,
        y: 0,
        brightness: 100,
        contrast: 100,
      },
      mode: "vertical",
      activeDraggingId: null,
    };

    this.initElements();
    if (this.mergeBtn) this.initEvents();
  }

  initElements() {
    this.mergeBtn = document.getElementById("mergeBtn");
    this.downloadBtn = document.getElementById("downloadBtn");
    this.canvas = document.getElementById("resultCanvas");
    this.ctx = this.canvas.getContext("2d");
    this.resultWrapper = document.getElementById("resultWrapper");
  }

  initEvents() {
    let startX, startY;

    [1, 2].forEach((id) => {
      const zone = document.getElementById(`zone-${id}`);
      const input = document.getElementById(`imageInput${id}`);

      // 1. CHỌN & XÓA FILE
      zone.onclick = () => {
        if (!this.state[`img${id}`].data && !this.state[`img${id}`].cropper)
          input.click();
      };
      input.onchange = (e) => this.handleFile(e.target.files[0], id);

      const removeBtn = zone.querySelector(".remove-btn");
      if (removeBtn) {
        removeBtn.onclick = (e) => {
          e.stopPropagation();
          this.removeImage(id);
        };
      }

      const resetBtn = document.querySelector(`.reset-btn[data-id="${id}"]`);
      if (resetBtn) {
        resetBtn.onclick = (e) => {
          e.stopPropagation();
          this.undoCrop(id);
        };
      }

      // 2. LOGIC XOAY (Đồng bộ Nút bấm, Slider và Ô nhập số)
      const rotateSlider = document.querySelector(
        `.rotate-slider[data-id="${id}"]`,
      );
      const rotateInput = document.getElementById(`rotate-input-${id}`);
      const rotateBtn = document.querySelector(`.rotate-btn[data-id="${id}"]`);

      const syncRotation = (val) => {
        val = parseInt(val) % 360;
        if (val < 0) val += 360;
        this.state[`img${id}`].rotation = val;
        if (rotateSlider) rotateSlider.value = val;
        if (rotateInput) rotateInput.value = val;
        if (this.state[`img${id}`].cropper) {
          // Báo cho thư viện Cropper xoay khung ảnh
          this.state[`img${id}`].cropper.rotateTo(val);
        } else 
        this.updatePreviewTransform(id);
      };

      if (rotateSlider)
        rotateSlider.oninput = (e) => syncRotation(e.target.value);
      if (rotateInput)
        rotateInput.onchange = (e) => syncRotation(e.target.value || 0);
      if (rotateBtn) {
        rotateBtn.onclick = (e) => {
          e.stopPropagation();
          if (!this.state[`img${id}`].data) return;
          // Mỗi lần bấm nút xanh sẽ xoay thêm 90 độ
          syncRotation(this.state[`img${id}`].rotation + 90);
        };
      }

      // 3. ĐIỀU CHỈNH ĐỘ SÁNG / TƯƠNG PHẢN (Đồng bộ Slider & Input số)
      ["brightness", "contrast"].forEach((type) => {
        const slider = document.querySelector(
          `.${type}-slider[data-id="${id}"]`,
        );
        const numInput = document.getElementById(
          `${type === "brightness" ? "bright" : "contrast"}-input-${id}`,
        );

        if (slider && numInput) {
          const syncVal = (val) => {
            val = Math.min(Math.max(parseInt(val) || 0, 0), 200);
            this.state[`img${id}`][type] = val;
            slider.value = val;
            numInput.value = val;
            this.updatePreviewTransform(id);
          };
          slider.oninput = (e) => syncVal(e.target.value);
          numInput.onchange = (e) => syncVal(e.target.value);
        }
      });

      // 4. ZOOM (Slider & Input & Wheel)
      const zoomSlider = document.getElementById(`zoom-slider-${id}`);
      const zoomInput = document.getElementById(`zoom-input-${id}`);
      if (zoomSlider)
        zoomSlider.oninput = (e) =>
          this.updateZoom(id, parseFloat(e.target.value), "slider");
      if (zoomInput) {
        zoomInput.onchange = (e) => {
          let val = Math.min(
            Math.max(parseInt(e.target.value) || 100, 10),
            300,
          );
          this.updateZoom(id, val / 100, "input");
        };
      }

      zone.onwheel = (e) => {
        if (this.state[`img${id}`].data && !this.state[`img${id}`].cropper) {
          e.preventDefault();
          const dir = e.deltaY < 0 ? 0.05 : -0.05;
          let nz = Math.min(
            Math.max(this.state[`img${id}`].zoom + dir, 0.1),
            3,
          );
          this.updateZoom(id, nz, "wheel");
        }
      };

      // 5. NHẤN GIỮ ĐỂ KÉO (PAN)
      zone.onmousedown = (e) => {
        if (this.state[`img${id}`].data && !this.state[`img${id}`].cropper) {
          e.preventDefault();
          this.state.activeDraggingId = id;
          zone.style.cursor = "grabbing";
          startX = e.clientX - this.state[`img${id}`].x;
          startY = e.clientY - this.state[`img${id}`].y;
        }
      };

      // 6. CROP & CANCEL
      document.querySelector(`.crop-btn[data-id="${id}"]`).onclick = (e) => {
        e.stopPropagation();
        this.toggleCrop(id);
      };
      const cancelBtn = document.querySelector(
        `.cancel-crop-btn[data-id="${id}"]`,
      );
      if (cancelBtn)
        cancelBtn.onclick = (e) => {
          e.stopPropagation();
          this.cancelCrop(id);
        };

      const ratioSelect = document.querySelector(
        `.ratio-select[data-id="${id}"]`,
      );
      if (ratioSelect) {
        ratioSelect.onchange = (e) => {
          const currentCropper = this.state[`img${id}`].cropper;
          // Nếu Cropper đang mở, cập nhật tỷ lệ ngay lập tức
          if (currentCropper) {
            currentCropper.setAspectRatio(parseFloat(e.target.value));
          }
        };
      }
    });

    // SỰ KIỆN CHUỘT TOÀN CỤC
    window.addEventListener("mousemove", (e) => {
      const id = this.state.activeDraggingId;
      if (!id) return;
      this.state[`img${id}`].x = e.clientX - startX;
      this.state[`img${id}`].y = e.clientY - startY;
      this.updatePreviewTransform(id);
    });

    window.addEventListener("mouseup", () => {
      if (this.state.activeDraggingId) {
        document.getElementById(
          `zone-${this.state.activeDraggingId}`,
        ).style.cursor = "pointer";
        this.state.activeDraggingId = null;
      }
    });

    // MERGE & DOWNLOAD
    document.getElementById("mode-vertical").onclick = (e) =>
      this.switchMode("vertical", e.currentTarget);
    document.getElementById("mode-horizontal").onclick = (e) =>
      this.switchMode("horizontal", e.currentTarget);
    this.mergeBtn.onclick = () => this.merge();
    this.downloadBtn.onclick = () => this.download();
  }

  updateZoom(id, value, source) {
    this.state[`img${id}`].zoom = value;
    const s = document.getElementById(`zoom-slider-${id}`);
    const i = document.getElementById(`zoom-input-${id}`);
    if (source !== "slider" && s) s.value = value;
    if (source !== "input" && i) i.value = Math.round(value * 100);
    this.updatePreviewTransform(id);
  }

  updatePreviewTransform(id) {
    const imgEl = document.getElementById(`preview-img-${id}`);
    const zone = document.getElementById(`zone-${id}`);

    if (imgEl && zone) {
      const imgData = this.state[`img${id}`];
      let { rotation, zoom, x, y, brightness, contrast } = imgData;

      // --- BẮT ĐẦU PHẦN GIỚI HẠN DI CHUYỂN (PAN BOUNDS) ---

      // 1. Lấy kích thước thực tế của ảnh gốc
      const originalW = imgEl.naturalWidth || imgData.data.width;
      const originalH = imgEl.naturalHeight || imgData.data.height;

      // 2. Tính toán kích thước của ảnh sau khi được zoom
      // Ta lấy scaleW/H giống như trong logic cover
      const scaleW = zone.offsetWidth / originalW;
      const scaleH = zone.offsetHeight / originalH;
      const baseScale = Math.max(scaleW, scaleH);

      // Kích thước hiển thị thực tế của con mèo
      const currentW = originalW * baseScale * zoom;
      const currentH = originalH * baseScale * zoom;

      // 3. Tính toán giới hạn tối đa
      // Giới hạn (bounds) = (Kích thước ảnh sau khi zoom - Kích thước khung) / 2
      // Ta chia 2 vì ảnh được vẽ từ tâm (translate 50%)
      const boundX = Math.max(0, (currentW - zone.offsetWidth) / 2);
      const boundY = Math.max(0, (currentH - zone.offsetHeight) / 2);

      // 4. "Khóa" tọa độ x, y trong khoảng từ -bound đến +bound
      x = Math.min(Math.max(x, -boundX), boundX);
      y = Math.min(Math.max(y, -boundY), boundY);

      // Cập nhật lại tọa độ x, y đã được giới hạn vào state để canvas lấy đúng
      this.state[`img${id}`].x = x;
      this.state[`img${id}`].y = y;

      // --- KẾT THÚC PHẦN GIỚI HẠN DI CHUYỂN ---

      // Thứ tự Transform quan trọng: Translate => Rotate => Scale
      imgEl.style.transform = `translate(${x}px, ${y}px) rotate(${rotation}deg) scale(${zoom})`;
      imgEl.style.filter = `brightness(${brightness}%) contrast(${contrast}%)`;
    }
  }

  toggleCrop(id) {
    const imgEl = document.getElementById(`preview-img-${id}`);
    if (!imgEl || !this.state[`img${id}`].data) return;

    const btn = document.querySelector(`.crop-btn[data-id="${id}"]`);
    const cancelBtn = document.querySelector(
      `.cancel-crop-btn[data-id="${id}"]`,
    );

    // Lấy thẻ select tỷ lệ ra
    const ratioEl = document.querySelector(`.ratio-select[data-id="${id}"]`);
    const ratio = ratioEl ? parseFloat(ratioEl.value) : NaN;

    if (this.state[`img${id}`].cropper) {
      // TRƯỜNG HỢP: ĐANG MỞ -> NHẤN ĐỂ XÁC NHẬN CẮT
      const croppedCanvas = this.state[`img${id}`].cropper.getCroppedCanvas();
      if (croppedCanvas) {
        const newImg = new Image();
        newImg.onload = () => {
          this.state[`img${id}`].data = newImg;
          imgEl.src = newImg.src;

          // Giải phóng cropper
          this.state[`img${id}`].cropper.destroy();
          this.state[`img${id}`].cropper = null;

          // Reset lại các thông số biến đổi về 0 sau khi cắt để ảnh hiển thị đúng tâm
          this.state[`img${id}`].x = 0;
          this.state[`img${id}`].y = 0;
          this.state[`img${id}`].rotation = 0;
          this.state[`img${id}`].zoom = 1;

          this.updatePreviewTransform(id);
          btn.innerHTML = '<i class="ri-crop-2-line font-bold"></i>';
          btn.classList.remove("bg-green-500", "text-white");
          cancelBtn.classList.add("hidden");
          
          if (ratioEl) ratioEl.classList.add("hidden");
        };
        newImg.src = croppedCanvas.toDataURL("image/png");
      }
    } else {
      // TRƯỜNG HỢP: CHƯA MỞ -> KHỞI TẠO CROPPER
      // QUAN TRỌNG: Phải reset transform tạm thời để Cropper tính toán đúng vị trí
      imgEl.style.transform = "none";

      this.state[`img${id}`].cropper = new Cropper(imgEl, {
        aspectRatio: ratio,
        viewMode: 1, 
        dragMode: "move",
        autoCropArea: 1,
        checkOrientation: false, 
        ready: () => {
          // Khi cropper sẵn sàng, ẩn thông báo info-text nếu cần
        },
      });

      btn.innerHTML = '<i class="ri-check-line font-bold text-lg"></i>';
      btn.classList.add("bg-green-500", "text-white"); 
      cancelBtn.classList.remove("hidden");
    
      if (ratioEl) ratioEl.classList.remove("hidden");
    }
  }

  cancelCrop(id) {
    if (this.state[`img${id}`].cropper) {
      this.state[`img${id}`].cropper.destroy();
      this.state[`img${id}`].cropper = null;
      document.querySelector(`.crop-btn[data-id="${id}"]`).innerHTML =
        '<i class="ri-crop-2-line font-bold"></i>';
      document
        .querySelector(`.cancel-crop-btn[data-id="${id}"]`)
        .classList.add("hidden");
      const ratioSelect = document.querySelector(`.ratio-select[data-id="${id}"]`);
      if (ratioSelect) ratioSelect.classList.add("hidden");
    }
  }

  undoCrop(id) {
    const imgState = this.state[`img${id}`];
    
    // Nếu không có ảnh hoặc chưa lưu ảnh gốc thì bỏ qua
    if (!imgState.data || !imgState.originalData) return;

    // 1. Trả lại dữ liệu ảnh gốc
    imgState.data = imgState.originalData;

    // 2. Cập nhật lại UI thẻ img
    const imgEl = document.getElementById(`preview-img-${id}`);
    imgEl.src = imgState.originalData.src;

    // 3. Reset các thông số vị trí, zoom, xoay về mặc định
    imgState.x = 0;
    imgState.y = 0;
    imgState.rotation = 0;
    
    // Reset thanh slider Zoom, Xoay trên UI
    this.updateZoom(id, 1, "reset");
    const rotateSlider = document.querySelector(`.rotate-slider[data-id="${id}"]`);
    const rotateInput = document.getElementById(`rotate-input-${id}`);
    if (rotateSlider) rotateSlider.value = 0;
    if (rotateInput) rotateInput.value = 0;

    this.updatePreviewTransform(id);
    
    // Nếu đang bật chế độ cắt thì tắt nó đi
    if (imgState.cropper) {
      this.cancelCrop(id);
    }
    
    // Báo cho người dùng biết đã thành công
    this.showToast("Đã khôi phục ảnh về trạng thái gốc!", "success");
  }

  removeImage(id) {
    if (this.state[`img${id}`].cropper) {
      this.state[`img${id}`].cropper.destroy();
    }

    this.state[`img${id}`] = {
      data: null,
      originalData: null,
      rotation: 0,
      zoom: 1,
      cropper: null,
      x: 0,
      y: 0,
      brightness: 100,
      contrast: 100,
    };
    document
      .getElementById(`zone-${id}`)
      .querySelector(".preview-container")
      .classList.add("hidden");
    document.getElementById(`imageInput${id}`).value = "";

    // Reset Inputs UI
    this.updateZoom(id, 1, "reset");
    document.getElementById(`bright-input-${id}`).value = 100;
    document.getElementById(`contrast-input-${id}`).value = 100;
    const rs = document.querySelector(`.rotate-slider[data-id="${id}"]`);
    const ri = document.getElementById(`rotate-input-${id}`);
    if (rs) rs.value = 0;
    if (ri) ri.value = 0;

    this.updatePreviewTransform(id);
  }

  handleFile(file, id) {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        this.state[`img${id}`].data = img;
        this.state[`img${id}`].originalData = img;
        this.state[`img${id}`].x = 0;
        this.state[`img${id}`].y = 0;
        this.updateZoom(id, 1, "reset");
        const imgPreview = document.getElementById(`preview-img-${id}`);
        imgPreview.src = img.src;
        imgPreview.parentElement.classList.remove("hidden");
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  getProcessedCanvas(id) {
    const imgObj = this.state[`img${id}`];
    const { data: img, rotation, zoom, x, y, brightness, contrast } = imgObj;

    const tempCanvas = document.createElement("canvas");
    const tCtx = tempCanvas.getContext("2d");

    // Dùng kích thước thật của ảnh để không bị mờ
    const origW = img.naturalWidth;
    const origH = img.naturalHeight;

    // Tính toán kích thước canvas dựa trên góc xoay
    const angleRad = (rotation * Math.PI) / 180;
    const absCos = Math.abs(Math.cos(angleRad));
    const absSin = Math.abs(Math.sin(angleRad));

    const canvasW = origW * absCos + origH * absSin;
    const canvasH = origW * absSin + origH * absCos;

    tempCanvas.width = canvasW;
    tempCanvas.height = canvasH;

    tCtx.fillStyle = "#ffffff"; 
    tCtx.fillRect(0, 0, canvasW, canvasH);

    tCtx.translate(canvasW / 2, canvasH / 2);
    tCtx.rotate(angleRad);
    tCtx.scale(zoom, zoom);

    // x, y từ UI cần được scale tương ứng với kích thước thật
    tCtx.translate(x, y);
    tCtx.filter = `brightness(${brightness}%) contrast(${contrast}%)`;

    tCtx.drawImage(img, -origW / 2, -origH / 2, origW, origH);
    tCtx.filter = "none";

    return tempCanvas;
  }

  async merge() {
    const { img1, img2, mode } = this.state;

    if (img1.cropper || img2.cropper) {
        this.showToast("Vui lòng hoàn tất việc cắt ảnh (bấm dấu tick xanh) trước khi ghép!", "error");
        return;
    }

    if (!img1.data && !img2.data) {
      this.showToast("Bạn chưa tải ảnh nào lên cả!"); 
      return;
    }

    if (!img1.data || !img2.data) {
      const missingSlot = !img1.data ? "Ảnh 1" : "Ảnh 2";
      this.showToast(`Bạn cần tải thêm [${missingSlot}] để ghép.`); 
      return;
    }

    // --- NẾU ĐỦ 2 ẢNH TIẾN HÀNH GHÉP TIẾP ---

    this.toggleLoading(true);
    await new Promise((r) => setTimeout(r, 400));

    try {
      const c1 = this.getProcessedCanvas(1);
      const c2 = this.getProcessedCanvas(2);

      if (mode === "vertical") {
        const targetWidth = 2000;
        const h1 = c1.height * (targetWidth / c1.width);
        const h2 = c2.height * (targetWidth / c2.width);

        this.canvas.width = targetWidth;
        this.canvas.height = h1 + h2;

        this.ctx.fillStyle = "#ffffff";
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        this.ctx.drawImage(c1, 0, 0, targetWidth, h1);
        this.ctx.drawImage(c2, 0, h1, targetWidth, h2);
      } else {
        const targetHeight = 1500;
        const w1 = c1.width * (targetHeight / c1.height);
        const w2 = c2.width * (targetHeight / c2.height);

        this.canvas.width = w1 + w2;
        this.canvas.height = targetHeight;

        this.ctx.fillStyle = "#ffffff";
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        this.ctx.drawImage(c1, 0, 0, w1, targetHeight);
        this.ctx.drawImage(c2, w1, 0, w2, targetHeight);
      }

      this.resultWrapper.classList.remove("hidden");
      // Cuộn xuống phần kết quả để người dùng thấy ngay
      this.resultWrapper.scrollIntoView({ behavior: "smooth" });
    } catch (err) {
      console.error(err);
      this.showToast(
        "Có lỗi xảy ra trong quá trình xử lý ảnh. Vui lòng thử lại.",
      );
    } finally {
      this.toggleLoading(false);
    }
  }

  toggleLoading(status) {
    this.mergeBtn.disabled = status;
    const s = this.mergeBtn.querySelector(".spinner");
    const t = this.mergeBtn.querySelector(".btn-text");
    if (s) s.classList.toggle("hidden", !status);
    if (t) t.classList.toggle("opacity-50", status);
  }

  download() {
    const link = document.createElement("a");
    link.download = `merged-${Date.now()}.png`;
    link.href = this.canvas.toDataURL("image/png");
    link.click();
  }

  switchMode(mode, btn) {
    this.state.mode = mode;
    document.querySelectorAll('[id^="mode-"]').forEach((b) => {
      b.classList.remove("bg-white", "shadow-sm", "text-blue-600");
      b.classList.add("text-gray-500");
    });
    btn.classList.add("bg-white", "shadow-sm", "text-blue-600");
    btn.classList.remove("text-gray-500");
  }

  showToast(message, type = "error") {
    const container = document.getElementById("toast-container");
    if (!container) return; 

    const toast = document.createElement("div");
    const bgColor = type === "error" ? "bg-red-500" : "bg-green-500";
    const icon =
      type === "error" ? "ri-error-warning-line" : "ri-checkbox-circle-line";

    toast.className = `${bgColor} text-white px-6 py-3 rounded-xl shadow-2xl flex items-center gap-3 transform translate-x-full transition-all duration-300 ease-out font-bold text-sm pointer-events-auto`;
    toast.innerHTML = `<i class="${icon} text-lg"></i><span>${message}</span>`;

    container.appendChild(toast);
    setTimeout(() => toast.classList.remove("translate-x-full"), 10);

    setTimeout(() => {
      toast.classList.add("opacity-0", "scale-90", "translate-x-full");
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  new ImageMergerApp();
});
