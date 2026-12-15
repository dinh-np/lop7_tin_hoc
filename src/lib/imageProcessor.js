// Smart Image Processor & Payload Size Guard
// - Nén ảnh phía trình duyệt qua HTML5 Canvas (WebP maxWidth 1200px, quality 0.78; fallback JPEG)
// - Lưu 2 tầng tự động:
//   + Tầng 1: Firebase Storage với timeout ngắn 3.5s
//   + Tầng 2: Nếu offline, chưa cấu hình, hoặc Storage timeout/lỗi -> ghi nhớ trạng thái trong phiên
//     và chuyển tức thì sang WebP DataURL đã nén siêu nhẹ (~45–90 KB) để không bao giờ treo UI.

import { isFirebaseConfigured, uploadImageBlobToStorage } from './firebase';

export const MAX_SAFE_FIRESTORE_BYTES = 850 * 1024; // 850 KB (an toàn dưới trần 1 MB của Firestore)
const STORAGE_TIMEOUT_MS = 3500;

// Ghi nhớ trong phiên làm việc nếu Firebase Storage chưa kích hoạt hoặc bị chặn quyền
let storageUnavailableInSession = false;

/**
 * Đo chính xác số byte UTF-8 của một chuỗi hoặc object khi lưu lên Firestore.
 */
export function measureUtf8Bytes(input) {
  const str = typeof input === 'string' ? input : JSON.stringify(input ?? '');
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(str).length;
  }
  return unescape(encodeURIComponent(str)).length;
}

/**
 * Định dạng hiển thị dung lượng thân thiện (ví dụ: "64.2 KB").
 */
export function formatBytes(bytes) {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

/**
 * Đọc File/Blob ảnh thành HTMLImageElement.
 */
function loadImageFromFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không thể đọc file ảnh.'));
    reader.onload = () => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Định dạng ảnh không hợp lệ.'));
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Nén File ảnh sang `{ blob, dataUrl, width, height, sizeBytes, mimeType }`.
 */
export async function compressImageFile(file, options = {}) {
  const maxWidth = options.maxWidth || 1200;
  const maxHeight = options.maxHeight || 1200;
  const quality = options.quality || 0.78;

  const img = await loadImageFromFile(file);
  let width = img.naturalWidth || img.width || 800;
  let height = img.naturalHeight || img.height || 600;

  if (width > maxWidth || height > maxHeight) {
    const ratio = Math.min(maxWidth / width, maxHeight / height);
    width = Math.max(1, Math.round(width * ratio));
    height = Math.max(1, Math.round(height * ratio));
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  // Đổ nền trắng nhẹ nếu xuất JPEG, với WebP vẫn giữ được kênh alpha
  ctx.drawImage(img, 0, 0, width, height);

  let mimeType = 'image/webp';
  let dataUrl = canvas.toDataURL(mimeType, quality);
  // Một số trình duyệt cũ không hỗ trợ encode image/webp sẽ trả về image/png -> chuyển sang image/jpeg
  if (!dataUrl.startsWith('data:image/webp')) {
    mimeType = 'image/jpeg';
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    dataUrl = canvas.toDataURL(mimeType, quality);
  }

  // Nếu ảnh rất lớn khiến dataUrl vẫn > 160 KB, nén thêm 1 nhịp ở kích thước 960px, quality 0.66
  if (measureUtf8Bytes(dataUrl) > 160 * 1024) {
    const ratio2 = Math.min(960 / width, 960 / height, 1);
    const w2 = Math.max(1, Math.round(width * ratio2));
    const h2 = Math.max(1, Math.round(height * ratio2));
    canvas.width = w2;
    canvas.height = h2;
    const ctx2 = canvas.getContext('2d');
    if (mimeType === 'image/jpeg') {
      ctx2.fillStyle = '#ffffff';
      ctx2.fillRect(0, 0, w2, h2);
    }
    ctx2.drawImage(img, 0, 0, w2, h2);
    dataUrl = canvas.toDataURL(mimeType, 0.66);
    width = w2;
    height = h2;
  }

  const blob = await fetch(dataUrl).then((r) => r.blob());
  return {
    blob,
    dataUrl,
    width,
    height,
    mimeType,
    sizeBytes: measureUtf8Bytes(dataUrl),
  };
}

/**
 * Xử lý ảnh 2 tầng (Storage timeout 3.5s -> Fallback WebP DataURL).
 * Trả về `{ src, tier: 'storage' | 'inline', sizeBytes, width, height }`.
 */
export async function processAndStoreImage(file, folder = 'lessons') {
  const compressed = await compressImageFile(file);

  const canTryStorage =
    isFirebaseConfigured &&
    !storageUnavailableInSession &&
    (typeof navigator === 'undefined' || navigator.onLine !== false);

  if (canTryStorage) {
    try {
      const ext = compressed.mimeType === 'image/webp' ? 'webp' : 'jpg';
      const safeName = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const storagePath = `${folder}/${safeName}`;

      const uploadPromise = uploadImageBlobToStorage(storagePath, compressed.blob, compressed.mimeType);
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('storage_timeout')), STORAGE_TIMEOUT_MS)
      );

      const downloadUrl = await Promise.race([uploadPromise, timeoutPromise]);
      if (downloadUrl) {
        return {
          src: downloadUrl,
          tier: 'storage',
          sizeBytes: measureUtf8Bytes(downloadUrl),
          width: compressed.width,
          height: compressed.height,
        };
      }
      storageUnavailableInSession = true;
    } catch (err) {
      console.warn('[ImageProcessor] Storage unavailable/timed out, using inline WebP fallback:', err?.message);
      storageUnavailableInSession = true;
    }
  }

  return {
    src: compressed.dataUrl,
    tier: 'inline',
    sizeBytes: compressed.sizeBytes,
    width: compressed.width,
    height: compressed.height,
  };
}

/**
 * Nén các file ảnh DataURL lớn bên trong Excalidraw `files` map để giữ tổng document < 850 KB.
 */
export async function compactExcalidrawFiles(filesMap) {
  if (!filesMap || typeof filesMap !== 'object') return {};
  const entries = Object.entries(filesMap);
  if (entries.length === 0) return {};

  const result = {};
  for (const [fileId, fileObj] of entries) {
    if (!fileObj || typeof fileObj.dataURL !== 'string') continue;
    // Nếu ảnh nhỏ hơn 90 KB thì giữ nguyên
    if (measureUtf8Bytes(fileObj.dataURL) <= 90 * 1024) {
      result[fileId] = fileObj;
      continue;
    }
    try {
      const blob = await fetch(fileObj.dataURL).then((r) => r.blob());
      const compressed = await compressImageFile(blob, { maxWidth: 960, maxHeight: 960, quality: 0.68 });
      result[fileId] = {
        ...fileObj,
        dataURL: compressed.dataUrl,
        mimeType: compressed.mimeType,
      };
    } catch {
      result[fileId] = fileObj;
    }
  }
  return result;
}
