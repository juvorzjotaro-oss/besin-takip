/**
 * Samsung M34 5G / iPhone 15 yüksek çözünürlüklü fotoğraflarını ve PC'den
 * yapıştırılan (Ctrl+V) görselleri API limitine takılmayacak şekilde sıkıştırır.
 */

export function compressImageFile(file, maxDimension = 1280, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Fotoğraf okunamadı.'));
    reader.onload = () => {
      const rawDataUrl = String(reader.result || '');
      if (!rawDataUrl) {
        reject(new Error('Fotoğraf verisi boş.'));
        return;
      }

      const img = new Image();
      img.onerror = () => {
        // Canvas sıkıştırma desteklenmeyen formatta başarısız olursa ham veriyi kullan
        const commaIdx = rawDataUrl.indexOf(',');
        if (commaIdx !== -1) {
          resolve({
            preview: rawDataUrl,
            base64: rawDataUrl.slice(commaIdx + 1),
            mimeType: file.type || 'image/jpeg',
          });
        } else {
          reject(new Error('Geçersiz görsel formatı.'));
        }
      };
      img.onload = () => {
        try {
          let { width, height } = img;
          if (width > maxDimension || height > maxDimension) {
            if (width > height) {
              height = Math.round((height * maxDimension) / width);
              width = maxDimension;
            } else {
              width = Math.round((width * maxDimension) / height);
              height = maxDimension;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);

          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          const commaIdx = dataUrl.indexOf(',');
          resolve({
            preview: dataUrl,
            base64: dataUrl.slice(commaIdx + 1),
            mimeType: 'image/jpeg',
          });
        } catch {
          const commaIdx = rawDataUrl.indexOf(',');
          resolve({
            preview: rawDataUrl,
            base64: rawDataUrl.slice(commaIdx + 1),
            mimeType: file.type || 'image/jpeg',
          });
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}
