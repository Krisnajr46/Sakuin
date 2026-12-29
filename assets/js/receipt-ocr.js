/* Modul OCR struk berbasis Tesseract.js, manajemen kamera belakang, preview sementara, dan pembersihan memori */
(function (global) {
  "use strict";

  const TESSERACT_CDN = "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";

  let tesseractLoadPromise = null;
  let activeStream = null;
  let activePreviewUrl = null;
  let selectedFile = null;

  function loadTesseract() {
    if (global.Tesseract && typeof global.Tesseract.recognize === "function") {
      return Promise.resolve(global.Tesseract);
    }
    if (tesseractLoadPromise) {
      return tesseractLoadPromise;
    }

    tesseractLoadPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = TESSERACT_CDN;
      script.async = true;
      script.onload = () => {
        if (global.Tesseract && typeof global.Tesseract.recognize === "function") {
          resolve(global.Tesseract);
        } else {
          tesseractLoadPromise = null;
          reject(new Error("Mesin OCR gagal diinisialisasi."));
        }
      };
      script.onerror = () => {
        tesseractLoadPromise = null;
        reject(new Error("Gagal memuat Tesseract.js. Pastikan perangkat terhubung ke internet."));
      };
      document.head.appendChild(script);
    });

    return tesseractLoadPromise;
  }

  function supportsLiveCamera() {
    return Boolean(
      global.navigator &&
      global.navigator.mediaDevices &&
      typeof global.navigator.mediaDevices.getUserMedia === "function"
    );
  }

  async function startRearCamera(videoEl) {
    stopCamera(videoEl);
    if (!supportsLiveCamera()) {
      throw new Error("Akses kamera langsung tidak tersedia di browser ini. Gunakan tombol upload foto.");
    }
    const stream = await global.navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: "environment" },
        width: { ideal: 1280 },
        height: { ideal: 1600 }
      },
      audio: false
    });
    activeStream = stream;
    videoEl.srcObject = stream;
    await videoEl.play();
    return stream;
  }

  function stopCamera(videoEl) {
    if (activeStream) {
      for (const track of activeStream.getTracks()) {
        track.stop();
      }
      activeStream = null;
    }
    if (videoEl) {
      videoEl.srcObject = null;
    }
  }

  function captureFrameToBlob(videoEl) {
    return new Promise((resolve, reject) => {
      const width = videoEl.videoWidth || 0;
      const height = videoEl.videoHeight || 0;
      if (width === 0 || height === 0) {
        reject(new Error("Kamera belum siap. Tunggu sebentar lalu coba ambil foto lagi."));
        return;
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(videoEl, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          canvas.width = 0;
          canvas.height = 0;
          if (!blob) {
            reject(new Error("Gagal mengambil gambar dari kamera."));
            return;
          }
          resolve(blob);
        },
        "image/jpeg",
        0.9
      );
    });
  }

  function setPreviewImage(fileOrBlob, imgEl) {
    clearPreviewImage(imgEl);
    if (!fileOrBlob) return null;
    selectedFile = fileOrBlob;
    activePreviewUrl = URL.createObjectURL(fileOrBlob);
    if (imgEl) {
      imgEl.src = activePreviewUrl;
    }
    return activePreviewUrl;
  }

  // Buang preview & referensi gambar agar tidak membebani memori atau tersimpan di localStorage
  function clearPreviewImage(imgEl) {
    if (activePreviewUrl) {
      URL.revokeObjectURL(activePreviewUrl);
      activePreviewUrl = null;
    }
    selectedFile = null;
    if (imgEl) {
      imgEl.removeAttribute("src");
    }
  }

  function getSelectedImage() {
    return selectedFile;
  }

  // Ubah gambar ke skala abu-abu dengan kontras lebih tegas agar OCR struk termal lebih akurat
  async function preprocessImageForOcr(blob) {
    return new Promise((resolve) => {
      const tempUrl = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(tempUrl);
        const maxWidth = 1400;
        const scale = img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));

        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);

        const imgData = ctx.getImageData(0, 0, w, h);
        const d = imgData.data;
        const contrast = 1.35;
        for (let i = 0; i < d.length; i += 4) {
          const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          const boosted = Math.min(255, Math.max(0, (gray - 128) * contrast + 128));
          d[i] = boosted;
          d[i + 1] = boosted;
          d[i + 2] = boosted;
        }
        ctx.putImageData(imgData, 0, 0);
        canvas.toBlob(
          (processed) => {
            canvas.width = 0;
            canvas.height = 0;
            resolve(processed || blob);
          },
          "image/png"
        );
      };
      img.onerror = () => {
        URL.revokeObjectURL(tempUrl);
        resolve(blob);
      };
      img.src = tempUrl;
    });
  }

  async function runOcr(blob, onProgress) {
    if (!blob) {
      throw new Error("Belum ada gambar struk untuk dipindai.");
    }
    if (typeof onProgress === "function") {
      onProgress({ status: "Menyiapkan mesin OCR bahasa Indonesia...", progress: 5 });
    }

    const Tesseract = await loadTesseract();
    const preparedBlob = await preprocessImageForOcr(blob);

    const result = await Tesseract.recognize(preparedBlob, "ind", {
      logger: (info) => {
        if (typeof onProgress !== "function") return;
        const pct = typeof info.progress === "number" ? Math.round(info.progress * 100) : 0;
        if (info.status === "recognizing text") {
          onProgress({ status: "Membaca teks pada struk...", progress: Math.max(15, pct) });
        } else if (info.status === "loading language traineddata") {
          onProgress({ status: "Memuat data bahasa Indonesia...", progress: Math.max(8, Math.round(pct * 0.4)) });
        }
      }
    });

    const text = result && result.data && result.data.text ? result.data.text.trim() : "";
    if (!text) {
      throw new Error("Teks pada gambar tidak terbaca. Pastikan foto terang, fokus, dan tidak buram.");
    }
    return text;
  }

  function cleanupAll(videoEl, imgEl) {
    stopCamera(videoEl);
    clearPreviewImage(imgEl);
  }

  global.SakuinReceiptOCR = {
    supportsLiveCamera,
    startRearCamera,
    stopCamera,
    captureFrameToBlob,
    setPreviewImage,
    clearPreviewImage,
    getSelectedImage,
    runOcr,
    cleanupAll
  };
})(typeof window !== "undefined" ? window : globalThis);
