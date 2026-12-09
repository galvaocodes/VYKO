import { useEffect, useState } from "react";

function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("vyko-wellness", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("records");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function access<T>(key: string, next?: T): Promise<T | undefined> {
  const db = await database();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction("records", next === undefined ? "readonly" : "readwrite");
      const store = transaction.objectStore("records");
      const request = next === undefined ? store.get(key) : store.put(next, key);
      transaction.oncomplete = () => resolve(next === undefined ? request.result as T | undefined : next);
      transaction.onabort = () => reject(transaction.error);
      transaction.onerror = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

export function useWellness<T>(key: string, initial: T) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    access<T>(key).then((saved) => {
      if (!cancelled) setData(saved ?? initial);
    }).catch(() => {
      if (!cancelled) setError("Não foi possível abrir seus registros neste navegador.");
    });
    return () => { cancelled = true; };
  }, [initial, key]);

  async function save(next: T) {
    if (busy) return false;
    setBusy(true);
    setError("");
    try {
      await access(key, next);
      setData(next);
      return true;
    } catch {
      setError("Não foi possível salvar. Confira se há espaço neste navegador e tente novamente.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { data, save, error, busy };
}

export async function exportWellness(userId: string) {
  const [nutrition, training] = await Promise.all([
    access(`nutrition:${userId}`), access(`training:${userId}`),
  ]);
  return { nutrition: nutrition ?? null, training: training ?? null };
}

export async function clearWellness(userId: string) {
  const db = await database();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction("records", "readwrite");
      const store = transaction.objectStore("records");
      store.delete(`nutrition:${userId}`);
      store.delete(`training:${userId}`);
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

export function dayKey(date = new Date()) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

export async function readPhoto(file: File) {
  if (!file.type.startsWith("image/")) throw new Error("Selecione uma imagem.");
  const image = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 840 / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Imagem indisponível.");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", .76);
  } finally {
    image.close();
  }
}
