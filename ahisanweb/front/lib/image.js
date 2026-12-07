"use client";
// Shrinks a photo in the browser before upload: phone photos are often 4-10 MB, which is slow on rural networks.
// Returns a JPEG data URL, longest side at most `max` pixels.
export async function fileToDataUrl(file, { max = 1600, quality = 0.84 } = {}) {
  if (!file) throw new Error("Зураг сонгоно уу.");
  if (!/^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type) && !/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name || "")) {
    throw new Error("Зөвхөн зураг (JPG, PNG, WEBP) оруулна уу.");
  }
  const src = await new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(new Error("Зургийг уншиж чадсангүй."));
    r.readAsDataURL(file);
  });
  const img = await new Promise((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = () => reject(new Error("Энэ зургийн форматыг хөтөч уншиж чадахгүй байна. JPG эсвэл PNG ашиглана уу."));
    i.src = src;
  });
  const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fff"; // transparent PNGs get a white background in JPEG
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  return c.toDataURL("image/jpeg", quality);
}

export const today = () => new Date().toISOString().slice(0, 10);
