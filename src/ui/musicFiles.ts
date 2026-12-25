/** Les musiques du joueur. Elles restent dans son navigateur, à part des morceaux : elles pèsent lourd. */
const STORE = "musiques";
/** Quand le navigateur refuse de les garder, elles restent au moins le temps de la visite. */
const visit = new Map<string, ArrayBuffer>();

async function ask<T>(mode: IDBTransactionMode, act: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await new Promise<IDBDatabase>((ok, no) => {
    const request = indexedDB.open("saxhero", 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => ok(request.result);
    request.onerror = () => no(request.error);
  });
  try {
    return await new Promise<T>((ok, no) => {
      const deal = db.transaction(STORE, mode);
      const request = act(deal.objectStore(STORE));
      deal.oncomplete = () => ok(request.result);
      deal.onerror = deal.onabort = () => no(deal.error);
    });
  } finally {
    db.close();
  }
}

/** Garde un fichier, rangé par son empreinte. Faux s'il ne vaut que pour cette visite. */
export async function keepMusic(id: string, bytes: ArrayBuffer): Promise<boolean> {
  try {
    await ask("readwrite", (store) => store.put(bytes, id));
    visit.delete(id);
    return true;
  } catch (e) {
    console.warn(e);
    visit.set(id, bytes);
    return false;
  }
}

/** Une copie neuve à chaque fois : la décoder la vide. */
export async function findMusic(id: string): Promise<ArrayBuffer | undefined> {
  try {
    return visit.get(id)?.slice(0) ?? await ask("readonly", (store) => store.get(id) as IDBRequest<ArrayBuffer | undefined>);
  } catch {
    return undefined;
  }
}

/** Jette les fichiers dont plus aucun morceau ne se sert. */
export async function tidyMusic(used: ReadonlySet<string>): Promise<void> {
  for (const id of visit.keys()) if (!used.has(id)) visit.delete(id);
  try {
    for (const id of await ask("readonly", (store) => store.getAllKeys())) if (!used.has(String(id))) await ask("readwrite", (store) => store.delete(id));
  } catch {
    // Rien n'a pu être rangé : il n'y a rien à jeter.
  }
}
