"use client";
// Shrinks a photo in the browser before upload: phone photos are often 4-10 MB, which is slow on rural networks.
// Returns a JPEG data URL, longest side at most `max` pixels.
// square: true crops the middle square (used for profile pictures).
export async function fileToDataUrl(file, { max = 1600, quality = 0.84, square = false } = {}) {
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
  const side = Math.min(img.naturalWidth, img.naturalHeight);
  const sw = square ? side : img.naturalWidth, sh = square ? side : img.naturalHeight;
  const sx = (img.naturalWidth - sw) / 2, sy = (img.naturalHeight - sh) / 2;
  const scale = Math.min(1, max / Math.max(sw, sh));
  const w = Math.max(1, Math.round(sw * scale));
  const h = Math.max(1, Math.round(sh * scale));
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fff"; // transparent PNGs get a white background in JPEG
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
  return c.toDataURL("image/jpeg", quality);
}

export const today = () => new Date().toISOString().slice(0, 10);

// Several files at once, in the order they were picked.
export async function filesToDataUrls(files, opts) {
  const out = [];
  for (const f of files) out.push(await fileToDataUrl(f, opts));
  return out;
}
