/* Fotos do odômetro: compressão, cache no IndexedDB e envio ao Storage do Supabase. */
import { useEffect, useState } from "react";

export /* ─── Fotos: comprimidas e guardadas no IndexedDB ─── */
const photoDB = {
  db: null,
  open() {
    return new Promise((res, rej) => {
      if (this.db) return res(this.db);
      const r = indexedDB.open("motogestor_fotos", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("fotos");
      r.onsuccess = () => { this.db = r.result; res(this.db); };
      r.onerror = () => rej(r.error);
    });
  },
  async tx(mode, fn) {
    const db = await this.open();
    return new Promise((res, rej) => {
      const t = db.transaction("fotos", mode);
      const req = fn(t.objectStore("fotos"));
      t.oncomplete = () => res(req?.result);
      t.onerror = () => rej(t.error);
    });
  },
  put(k, v) { return this.tx("readwrite", s => s.put(v, k)); },
  get(k) { return this.tx("readonly", s => s.get(k)); },
  del(k) { return this.tx("readwrite", s => s.delete(k)); },
};

export function compressImage(file, max = 1100, quality = 0.68) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export const cloudPhotos = { client: null, uid: null };

export const blobToDataUrl = (b) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(b); });

export async function savePhoto(fotoId, dataUrl) {
  try { await photoDB.put(fotoId, dataUrl); } catch {}
  const { client, uid: u } = cloudPhotos;
  if (client && u) {
    try {
      const blob = await (await fetch(dataUrl)).blob();
      await client.storage.from("odometros").upload(`${u}/${fotoId}.jpg`, blob, { contentType: "image/jpeg", upsert: true });
    } catch {}
  }
}

export function deletePhoto(fotoId) {
  photoDB.del(fotoId).catch(() => {});
  const { client, uid: u } = cloudPhotos;
  if (client && u) client.storage.from("odometros").remove([`${u}/${fotoId}.jpg`]).catch?.(() => {});
}

export function usePhoto(m) {
  const [src, setSrc] = useState(m?.fotoInline || null);
  useEffect(() => {
    let alive = true;
    if (m?.fotoInline) { setSrc(m.fotoInline); return; }
    if (!m?.fotoId) { setSrc(null); return; }
    (async () => {
      let v = null;
      try { v = await photoDB.get(m.fotoId); } catch {}
      if (!v && cloudPhotos.client && cloudPhotos.uid) {
        try {
          const { data } = await cloudPhotos.client.storage.from("odometros").download(`${cloudPhotos.uid}/${m.fotoId}.jpg`);
          if (data) { v = await blobToDataUrl(data); photoDB.put(m.fotoId, v).catch(() => {}); }
        } catch {}
      }
      if (alive) setSrc(v);
    })();
    return () => { alive = false; };
  }, [m?.fotoId, m?.fotoInline]);
  return src;
}
