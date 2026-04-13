/**
 * Image Merger Core Logic v3.6 - OOP Version
 * Features: Đồng bộ Nút xoay 90° & Slider xoay tùy thích, Nhập số Filter, Sửa lỗi Pan/Rotate
 * Part of e_ticket_project - Automation Land
 */

class ImageMergerApp {
  constructor() {
    this.state = {
      img1: { data: null, rotation: 0, zoom: 1, cropper: null, x: 0, y: 0, brightness: 100, contrast: 100 },
      img2: { data: null, rotation: 0, zoom: 1, cropper: null, x: 0, y: 0, brightness: 100, contrast: 100 },
      mode: 'vertical',
      activeDraggingId: null
    };

    this.initElements();
    if (this.mergeBtn) this.initEvents();
  }

  initElements() {
    this.mergeBtn = document.getElementById('mergeBtn');
    this.downloadBtn = document.getElementById('downloadBtn');
    this.canvas = document.getElementById('resultCanvas');
    this.ctx = this.canvas.getContext('2d');
    this.resultWrapper = document.getElementById('resultWrapper');
  }

  initEvents() {
    let startX, startY;

    [1, 2].forEach(id => {
      const zone = document.getElementById(`zone-${id}`);
      const input = document.getElementById(`imageInput${id}`);
      
      // 1. CHỌN & XÓA FILE
      zone.onclick = () => { if (!this.state[`img${id}`].data && !this.state[`img${id}`].cropper) input.click(); };
      input.onchange = (e) => this.handleFile(e.target.files[0], id);
      
      const removeBtn = zone.querySelector('.remove-btn');
      if (removeBtn) {
        removeBtn.onclick = (e) => { e.stopPropagation(); this.removeImage(id); };
      }

      // 2. LOGIC XOAY (Đồng bộ Nút bấm, Slider và Ô nhập số)
      const rotateSlider = document.querySelector(`.rotate-slider[data-id="${id}"]`);
      const rotateInput = document.getElementById(`rotate-input-${id}`);
      const rotateBtn = document.querySelector(`.rotate-btn[data-id="${id}"]`);
      
      const syncRotation = (val) => {
        val = parseInt(val) % 360;
        if (val < 0) val += 360;
        this.state[`img${id}`].rotation = val;
        if (rotateSlider) rotateSlider.value = val;
        if (rotateInput) rotateInput.value = val;
        this.updatePreviewTransform(id);
      };

      if (rotateSlider) rotateSlider.oninput = (e) => syncRotation(e.target.value);
      if (rotateInput) rotateInput.onchange = (e) => syncRotation(e.target.value || 0);
      if (rotateBtn) {
        rotateBtn.onclick = (e) => {
          e.stopPropagation();
          if (!this.state[`img${id}`].data) return;
          // Mỗi lần bấm nút xanh sẽ xoay thêm 90 độ
          syncRotation(this.state[`img${id}`].rotation + 90);
        };
      }

      // 3. ĐIỀU CHỈNH ĐỘ SÁNG / TƯƠNG PHẢN (Đồng bộ Slider & Input số)
      ['brightness', 'contrast'].forEach(type => {
        const slider = document.querySelector(`.${type}-slider[data-id="${id}"]`);
        const numInput = document.getElementById(`${type === 'brightness' ? 'bright' : 'contrast'}-input-${id}`);
        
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
      if (zoomSlider) zoomSlider.oninput = (e) => this.updateZoom(id, parseFloat(e.target.value), 'slider');
      if (zoomInput) {
        zoomInput.onchange = (e) => {
          let val = Math.min(Math.max(parseInt(e.target.value) || 100, 10), 300);
          this.updateZoom(id, val / 100, 'input');
        };
      }

      zone.onwheel = (e) => {
        if (this.state[`img${id}`].data && !this.state[`img${id}`].cropper) {
          e.preventDefault();
          const dir = e.deltaY < 0 ? 0.05 : -0.05;
          let nz = Math.min(Math.max(this.state[`img${id}`].zoom + dir, 0.1), 3);
          this.updateZoom(id, nz, 'wheel');
        }
      };

      // 5. NHẤN GIỮ ĐỂ KÉO (PAN)
      zone.onmousedown = (e) => {
        if (this.state[`img${id}`].data && !this.state[`img${id}`].cropper) {
          e.preventDefault();
          this.state.activeDraggingId = id;
          zone.style.cursor = 'grabbing';
          startX = e.clientX - this.state[`img${id}`].x;
          startY = e.clientY - this.state[`img${id}`].y;
        }
      };

      // 6. CROP & CANCEL
      document.querySelector(`.crop-btn[data-id="${id}"]`).onclick = (e) => { e.stopPropagation(); this.toggleCrop(id); };
      const cancelBtn = document.querySelector(`.cancel-crop-btn[data-id="${id}"]`);
      if (cancelBtn) cancelBtn.onclick = (e) => { e.stopPropagation(); this.cancelCrop(id); };
    });

    // SỰ KIỆN CHUỘT TOÀN CỤC
    window.addEventListener('mousemove', (e) => {
      const id = this.state.activeDraggingId;
      if (!id) return;
      this.state[`img${id}`].x = e.clientX - startX;
      this.state[`img${id}`].y = e.clientY - startY;
      this.updatePreviewTransform(id);
    });

    window.addEventListener('mouseup', () => {
      if (this.state.activeDraggingId) {
        document.getElementById(`zone-${this.state.activeDraggingId}`).style.cursor = 'pointer';
        this.state.activeDraggingId = null;
      }
    });

    // MERGE & DOWNLOAD
    document.getElementById('mode-vertical').onclick = (e) => this.switchMode('vertical', e.currentTarget);
    document.getElementById('mode-horizontal').onclick = (e) => this.switchMode('horizontal', e.currentTarget);
    this.mergeBtn.onclick = () => this.merge();
    this.downloadBtn.onclick = () => this.download();
  }

  updateZoom(id, value, source) {
    this.state[`img${id}`].zoom = value;
    const s = document.getElementById(`zoom-slider-${id}`);
    const i = document.getElementById(`zoom-input-${id}`);
    if (source !== 'slider' && s) s.value = value;
    if (source !== 'input' && i) i.value = Math.round(value * 100);
    this.updatePreviewTransform(id);
  }

  updatePreviewTransform(id) {
    const imgEl = document.getElementById(`preview-img-${id}`);
    if (imgEl) {
      const { rotation, zoom, x, y, brightness, contrast } = this.state[`img${id}`];
      // THỨ TỰ QUAN TRỌNG: Translate phải đi trước Rotate để không bị lệch tâm khi kéo
      imgEl.style.transform = `translate(${x}px, ${y}px) rotate(${rotation}deg) scale(${zoom})`;
      imgEl.style.filter = `brightness(${brightness}%) contrast(${contrast}%)`;
    }
  }

  toggleCrop(id) {
    const imgEl = document.getElementById(`preview-img-${id}`);
    if (!imgEl || !this.state[`img${id}`].data) return;
    const btn = document.querySelector(`.crop-btn[data-id="${id}"]`);
    const cancelBtn = document.querySelector(`.cancel-crop-btn[data-id="${id}"]`);
    const ratio = parseFloat(document.querySelector(`.ratio-select[data-id="${id}"]`).value);

    if (this.state[`img${id}`].cropper) {
      const croppedCanvas = this.state[`img${id}`].cropper.getCroppedCanvas();
      const newImg = new Image();
      newImg.onload = () => {
        this.state[`img${id}`].data = newImg;
        imgEl.src = newImg.src;
        this.state[`img${id}`].cropper.destroy();
        this.state[`img${id}`].cropper = null;
        this.state[`img${id}`].x = 0; this.state[`img${id}`].y = 0;
        this.updatePreviewTransform(id);
        btn.innerHTML = '<i class="ri-crop-2-line font-bold"></i>';
        cancelBtn.classList.add('hidden');
      };
      newImg.src = croppedCanvas.toDataURL();
    } else {
      this.state[`img${id}`].cropper = new Cropper(imgEl, {
        aspectRatio: ratio, viewMode: 0, dragMode: 'move', autoCropArea: 1,
      });
      btn.innerHTML = '<i class="ri-check-line font-bold"></i>';
      cancelBtn.classList.remove('hidden');
    }
  }

  cancelCrop(id) {
    if (this.state[`img${id}`].cropper) {
      this.state[`img${id}`].cropper.destroy();
      this.state[`img${id}`].cropper = null;
      document.querySelector(`.crop-btn[data-id="${id}"]`).innerHTML = '<i class="ri-crop-2-line font-bold"></i>';
      document.querySelector(`.cancel-crop-btn[data-id="${id}"]`).classList.add('hidden');
    }
  }

  removeImage(id) {
    this.state[`img${id}`] = { data: null, rotation: 0, zoom: 1, cropper: null, x: 0, y: 0, brightness: 100, contrast: 100 };
    document.getElementById(`zone-${id}`).querySelector('.preview-container').classList.add('hidden');
    document.getElementById(`imageInput${id}`).value = "";
    
    // Reset Inputs UI
    this.updateZoom(id, 1, 'reset');
    document.getElementById(`bright-input-${id}`).value = 100;
    document.getElementById(`contrast-input-${id}`).value = 100;
    const rs = document.querySelector(`.rotate-slider[data-id="${id}"]`);
    const ri = document.getElementById(`rotate-input-${id}`);
    if(rs) rs.value = 0;
    if(ri) ri.value = 0;
    
    this.updatePreviewTransform(id);
  }

  handleFile(file, id) {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        this.state[`img${id}`].data = img;
        this.state[`img${id}`].x = 0; this.state[`img${id}`].y = 0;
        this.updateZoom(id, 1, 'reset');
        const imgPreview = document.getElementById(`preview-img-${id}`);
        imgPreview.src = img.src;
        imgPreview.parentElement.classList.remove('hidden');
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  getProcessedCanvas(imgObj) {
    const { data: img, rotation, zoom, x, y, brightness, contrast } = imgObj;
    const tempCanvas = document.createElement('canvas');
    const tCtx = tempCanvas.getContext('2d');
    
    const rad = (rotation * Math.PI) / 180;
    const sw = img.width * zoom;
    const sh = img.height * zoom;

    // Tính toán kích thước canvas mới để chứa được ảnh đã xoay (tránh mất góc)
    tempCanvas.width = Math.abs(sw * Math.cos(rad)) + Math.abs(sh * Math.sin(rad));
    tempCanvas.height = Math.abs(sw * Math.sin(rad)) + Math.abs(sh * Math.cos(rad));

    tCtx.filter = `brightness(${brightness}%) contrast(${contrast}%)`;
    tCtx.translate(tempCanvas.width / 2 + x, tempCanvas.height / 2 + y);
    tCtx.rotate(rad);
    tCtx.drawImage(img, -sw / 2, -sh / 2, sw, sh);
    return tempCanvas;
  }

  async merge() {
    const { img1, img2, mode } = this.state;
    if (!img1.data || !img2.data) { alert("Vui lòng nạp đủ 2 ảnh!"); return; }
    
    this.toggleLoading(true);
    await new Promise(r => setTimeout(r, 600));
    
    const c1 = this.getProcessedCanvas(img1);
    const c2 = this.getProcessedCanvas(img2);
    
    if (mode === 'vertical') {
      const targetWidth = Math.max(c1.width, c2.width);
      
      const h1 = c1.height * (targetWidth / c1.width);
      const h2 = c2.height * (targetWidth / c2.width);

      this.canvas.width = targetWidth;
      this.canvas.height = h1 + h2;
      
      this.ctx.fillStyle = "white"; 
      this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

      this.ctx.drawImage(c1, 0, 0, targetWidth, h1);
      this.ctx.drawImage(c2, 0, h1, targetWidth, h2);
    } else {
      const targetHeight = Math.max(c1.height, c2.height);
      const w1 = c1.width * (targetHeight / c1.height);
      const w2 = c2.width * (targetHeight / c2.height);

      this.canvas.width = w1 + w2;
      this.canvas.height = targetHeight;
      
      this.ctx.fillStyle = "white"; 
      this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

      this.ctx.drawImage(c1, 0, 0, w1, targetHeight);
      this.ctx.drawImage(c2, w1, 0, w2, targetHeight);
    }
    
    this.resultWrapper.classList.remove('hidden');
    this.toggleLoading(false);
    this.resultWrapper.scrollIntoView({ behavior: 'smooth' });
  }

  toggleLoading(status) {
    this.mergeBtn.disabled = status;
    const s = this.mergeBtn.querySelector('.spinner');
    const t = this.mergeBtn.querySelector('.btn-text');
    if (s) s.classList.toggle('hidden', !status);
    if (t) t.classList.toggle('opacity-50', status);
  }

  download() {
    const link = document.createElement('a');
    link.download = `merged-${Date.now()}.png`;
    link.href = this.canvas.toDataURL("image/png");
    link.click();
  }

  switchMode(mode, btn) {
    this.state.mode = mode;
    document.querySelectorAll('[id^="mode-"]').forEach(b => {
      b.classList.remove('bg-white', 'shadow-sm', 'text-blue-600');
      b.classList.add('text-gray-500');
    });
    btn.classList.add('bg-white', 'shadow-sm', 'text-blue-600');
    btn.classList.remove('text-gray-500');
  }
}

document.addEventListener('DOMContentLoaded', () => { new ImageMergerApp(); });