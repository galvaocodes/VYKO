import { useCallback, useEffect, useRef, useState } from "react";
import { api, ApiError } from "../../services/api";
import { nutritionRecords, trainingRecords, type StoredRecord, type WellnessCodec } from "./wellnessRecords";

type Snapshot = { generation: number; cursor: number; records: StoredRecord[] };
type Page = Snapshot & { more: boolean };
type Change = { key: string; expected: number; value: StoredRecord["value"] };
const emptySnapshot: Snapshot = { generation: 0, cursor: 0, records: [] };

function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("vyko-wellness", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("records");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function storage<T>(mode: IDBTransactionMode, operation: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await database();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = db.transaction("records", mode);
      const request = operation(transaction.objectStore("records"));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
      transaction.onerror = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

const readLocal = <T,>(key: string): Promise<T | undefined> => storage("readonly", (store) => store.get(key)).catch(() => undefined);
const cacheKey = (key: string) => `sync:${key}`;

async function request<T>(operation: (signal: AbortSignal) => Promise<T>) {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 70_000);
  try {
    return await operation(controller.signal);
  } finally {
    window.clearTimeout(timeout);
  }
}

function applyRecords(previous: StoredRecord[], incoming: StoredRecord[]) {
  const records = new Map(previous.map((record) => [record.key, record]));
  for (const record of incoming) {
    if (record.revision >= (records.get(record.key)?.revision ?? 0)) records.set(record.key, record);
  }
  return [...records.values()];
}

async function readRemote(endpoint: string, previous: Snapshot): Promise<Snapshot> {
  let snapshot = previous;
  for (;;) {
    const { generation, cursor } = snapshot;
    const page = await request((signal) => api.get<Page>(`${endpoint}?generation=${generation}&after=${cursor}`, signal));
    if (!Array.isArray(page.records)) throw new Error("Resposta de sincronização inválida.");
    snapshot = {
      generation: page.generation,
      cursor: page.cursor,
      records: applyRecords(page.generation === snapshot.generation ? snapshot.records : [], page.records),
    };
    if (!page.more) return snapshot;
  }
}

async function writeRemote(endpoint: string, snapshot: Snapshot, changes: Change[]) {
  if (!changes.length) return snapshot;
  const response = await request((signal) => api.patch<{ records: Omit<StoredRecord, "value">[] }>(endpoint, {
    generation: snapshot.generation,
    changes,
  }, signal));
  const values = new Map(changes.map(({ key, value }) => [key, value]));
  return {
    ...snapshot,
    // A leitura seguinte também precisa buscar alterações de outros aparelhos.
    records: applyRecords(snapshot.records, response.records.map((record) => ({
      ...record,
      value: values.get(record.key) ?? null,
    }))),
  };
}

const wellnessEndpoint = (userId: string, area: string) => `/wellness/${encodeURIComponent(userId)}/${area}`;

async function syncWellness<T>(userId: string, codec: WellnessCodec<T>, previous?: Snapshot) {
  const key = `${codec.area}:${userId}`;
  const endpoint = wellnessEndpoint(userId, codec.area);
  let snapshot = await readRemote(endpoint, previous ?? await readLocal<Snapshot>(cacheKey(key)) ?? emptySnapshot);
  const legacy = await readLocal<T>(key);
  if (legacy && snapshot.generation === 0) {
    const records = [...codec.encode(legacy)];
    for (let index = 0; index < records.length;) {
      const batch: Change[] = [];
      const present = new Set(snapshot.records.map((record) => record.key));
      let size = 0;
      while (index < records.length && batch.length < 40) {
        const [recordKey, value] = records[index];
        const bytes = new TextEncoder().encode(JSON.stringify(value)).length;
        if (batch.length && size + bytes > 2_000_000) break;
        index += 1;
        if (present.has(recordKey)) continue;
        size += bytes;
        batch.push({ key: recordKey, value, expected: 0 });
      }
      try {
        snapshot = await writeRemote(endpoint, snapshot, batch);
      } catch (error) {
        if (!(error instanceof ApiError) || error.status !== 409) throw error;
        snapshot = await readRemote(endpoint, snapshot);
        if (snapshot.generation > 0) break;
        const existing = new Set(snapshot.records.map((record) => record.key));
        snapshot = await writeRemote(endpoint, snapshot, batch.filter((record) => !existing.has(record.key)));
      }
    }
  }
  try {
    await storage("readwrite", (store) => store.put(snapshot, cacheKey(key)));
    if (legacy) await storage("readwrite", (store) => store.delete(key));
  } catch {
    // The account remains available when browser storage is blocked or full.
  }
  return snapshot;
}

export function useWellness<T>(userId: string, codec: WellnessCodec<T>, refreshOnFocus = true) {
  const key = `${codec.area}:${userId}`;
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const snapshot = useRef<Snapshot | undefined>(undefined);
  const running = useRef(false);
  const mounted = useRef(false);

  const refresh = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setError("");
    try {
      const synced = await syncWellness(userId, codec, snapshot.current);
      snapshot.current = synced;
      if (mounted.current) setData(codec.decode(synced.records));
    } catch {
      const cached = snapshot.current ?? await readLocal<Snapshot>(cacheKey(key));
      const legacy = cached ? undefined : await readLocal<T>(key);
      if (mounted.current) {
        setData(cached ? codec.decode(cached.records) : legacy ?? null);
        setError("Não foi possível sincronizar com a conta. Tente novamente.");
      }
    } finally {
      running.current = false;
      if (mounted.current) setBusy(false);
    }
  }, [codec, key, userId]);

  useEffect(() => {
    mounted.current = true;
    const start = window.setTimeout(() => void refresh(), 0);
    const reconnect = () => { if (document.visibilityState !== "hidden") void refresh(); };
    if (refreshOnFocus) {
      window.addEventListener("focus", reconnect);
      window.addEventListener("online", reconnect);
      document.addEventListener("visibilitychange", reconnect);
    }
    return () => {
      mounted.current = false;
      window.clearTimeout(start);
      window.removeEventListener("focus", reconnect);
      window.removeEventListener("online", reconnect);
      document.removeEventListener("visibilitychange", reconnect);
    };
  }, [refresh, refreshOnFocus]);

  async function save(next: T) {
    if (running.current) return false;
    if (!snapshot.current || !data) {
      setError("Conecte-se para salvar estes dados na sua conta.");
      return false;
    }
    running.current = true;
    setBusy(true);
    setError("");
    const previous = snapshot.current;
    const endpoint = wellnessEndpoint(userId, codec.area);
    const before = codec.encode(data);
    const after = codec.encode(next);
    const revisions = new Map(previous.records.map((record) => [record.key, record.revision]));
    const changes: Change[] = [];
    for (const key of new Set([...before.keys(), ...after.keys()])) {
      const current = before.get(key);
      const value = after.get(key) ?? null;
      if (current === value || JSON.stringify(current) === JSON.stringify(value)) continue;
      changes.push({ key, expected: revisions.get(key) ?? 0, value });
    }
    async function accept(saved: Snapshot) {
      snapshot.current = saved;
      if (mounted.current) setData(codec.decode(saved.records));
      await storage("readwrite", (store) => store.put(saved, cacheKey(key))).catch(() => undefined);
    }
    try {
      await accept(await writeRemote(endpoint, previous, changes));
      return true;
    } catch (cause) {
      const conflict = cause instanceof ApiError && cause.status === 409;
      if (conflict || !(cause instanceof ApiError) || cause.status >= 500) {
        const fresh = await readRemote(endpoint, previous).catch(() => null);
        if (fresh) {
          await accept(fresh);
          const records = new Map(fresh.records.map((record) => [record.key, record]));
          if (fresh.generation === previous.generation && changes.every((change) => {
            const current = records.get(change.key);
            return current && current.revision > change.expected && JSON.stringify(current.value) === JSON.stringify(change.value);
          })) return true;
        }
        if (mounted.current) {
          setError(conflict
            ? "Estes dados mudaram em outro dispositivo. Confira a versão atual e tente novamente."
            : "Não foi possível confirmar o salvamento. Verifique sua conexão e tente novamente.");
        }
      } else if (mounted.current) {
        setError(cause instanceof ApiError && cause.status === 413 ? cause.message : "Não foi possível salvar na sua conta. Tente novamente.");
      }
      return false;
    } finally {
      running.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  return { data, save, error, busy, refresh };
}

export async function exportWellness(userId: string) {
  const [nutrition, training] = await Promise.all([
    syncWellness(userId, nutritionRecords), syncWellness(userId, trainingRecords),
  ]);
  return { nutrition: nutritionRecords.decode(nutrition.records), training: trainingRecords.decode(training.records) };
}

export async function clearWellness(userId: string) {
  await Promise.all(["nutrition", "training"].flatMap((area) => {
    const key = `${area}:${userId}`;
    return [key, cacheKey(key)].map((value) => storage("readwrite", (store) => store.delete(value)));
  }));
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
