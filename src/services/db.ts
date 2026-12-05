
// services/db.ts

const DB_NAME = 'ProfilePulseDB';
const DB_VERSION = 2; // Increment version for new store
const STORES = {
  SETTINGS: 'settings',
  BADGES: 'badges',
  ICONS: 'icons'
};

export interface SavedBadge {
  id: string; // 'recent_static', 'recent_dynamic', or UUID for manual
  name: string;
  config: any;
  updatedAt: number;
  type: 'static' | 'dynamic';
}

const openDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORES.SETTINGS)) {
        db.createObjectStore(STORES.SETTINGS);
      }
      if (!db.objectStoreNames.contains(STORES.BADGES)) {
        db.createObjectStore(STORES.BADGES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.ICONS)) {
        db.createObjectStore(STORES.ICONS);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

export const dbService = {
  async getSetting<T>(key: string): Promise<T | undefined> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORES.SETTINGS, 'readonly');
      const store = transaction.objectStore(STORES.SETTINGS);
      const request = store.get(key);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  },

  async setSetting(key: string, value: any): Promise<void> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORES.SETTINGS, 'readwrite');
      const store = transaction.objectStore(STORES.SETTINGS);
      const request = store.put(value, key);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  },

  // Icon Cache Methods using IndexedDB
  async getIconCache(): Promise<any | undefined> {
    const db = await openDB();
    return new Promise((resolve) => {
      const transaction = db.transaction(STORES.ICONS, 'readonly');
      const store = transaction.objectStore(STORES.ICONS);
      const request = store.get('metadata');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(undefined);
    });
  },

  async setIconCache(data: any): Promise<void> {
    const db = await openDB();
    return new Promise((resolve) => {
      const transaction = db.transaction(STORES.ICONS, 'readwrite');
      const store = transaction.objectStore(STORES.ICONS);
      const request = store.put({ data, timestamp: Date.now() }, 'metadata');
      request.onsuccess = () => resolve();
      request.onerror = () => resolve();
    });
  },

  async saveBadge(badge: SavedBadge): Promise<void> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORES.BADGES, 'readwrite');
      const store = transaction.objectStore(STORES.BADGES);
      const request = store.put(badge);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  },

  async getAllBadges(): Promise<SavedBadge[]> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORES.BADGES, 'readonly');
      const store = transaction.objectStore(STORES.BADGES);
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  },

  async deleteBadge(id: string): Promise<void> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORES.BADGES, 'readwrite');
      const store = transaction.objectStore(STORES.BADGES);
      const request = store.delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  },

  async clearAll(): Promise<void> {
    const db = await openDB();
    const transaction = db.transaction([STORES.SETTINGS, STORES.BADGES, STORES.ICONS], 'readwrite');
    transaction.objectStore(STORES.SETTINGS).clear();
    transaction.objectStore(STORES.BADGES).clear();
    transaction.objectStore(STORES.ICONS).clear();
  },

  async exportData(): Promise<string> {
    const db = await openDB();
    const transaction = db.transaction([STORES.SETTINGS, STORES.BADGES], 'readonly');
    
    const settingsStore = transaction.objectStore(STORES.SETTINGS);
    const badgesStore = transaction.objectStore(STORES.BADGES);

    const commonKeys = ['theme', 'app_zoom', 'app_lang'];
    const settings: Record<string, any> = {};
    for (const key of commonKeys) {
        settings[key] = await new Promise(res => {
            const req = settingsStore.get(key);
            req.onsuccess = () => res(req.result);
            req.onerror = () => res(undefined);
        });
    }

    const badges: SavedBadge[] = await new Promise((res, rej) => {
        const req = badgesStore.getAll();
        req.onsuccess = () => res(req.result);
        req.onerror = () => rej(req.error);
    });

    return JSON.stringify({ settings, badges, exportDate: Date.now() });
  },

  async importData(jsonString: string): Promise<void> {
    let data: any;
    try {
        data = JSON.parse(jsonString);
    } catch {
        throw new Error('Invalid JSON format');
    }
    if (!data || typeof data !== 'object') {
        throw new Error('Invalid backup structure');
    }

    const db = await openDB();
    const transaction = db.transaction([STORES.SETTINGS, STORES.BADGES], 'readwrite');
    
    if (data.settings && typeof data.settings === 'object') {
        const allowedSettings = new Set(['theme', 'app_zoom', 'app_lang']);
        const sStore = transaction.objectStore(STORES.SETTINGS);
        for (const [key, value] of Object.entries(data.settings)) {
            if (allowedSettings.has(key)) {
                sStore.put(value, key);
            }
        }
    }

    if (Array.isArray(data.badges)) {
        const bStore = transaction.objectStore(STORES.BADGES);
        for (const badge of data.badges) {
            if (badge && typeof badge === 'object' && typeof badge.id === 'string') {
                bStore.put(badge);
            }
        }
    }

    return new Promise((res, rej) => {
        transaction.oncomplete = () => res();
        transaction.onerror = () => rej(transaction.error);
    });
  },

  async pruneDrafts(olderThanDays: number = 30): Promise<number> {
    const db = await openDB();
    const transaction = db.transaction(STORES.BADGES, 'readwrite');
    const store = transaction.objectStore(STORES.BADGES);
    const cutoff = Date.now() - (olderThanDays * 24 * 60 * 60 * 1000);
    let count = 0;

    return new Promise((res, rej) => {
        const request = store.openCursor();
        request.onsuccess = (event: any) => {
            const cursor = event.target.result;
            if (cursor) {
                const badge: SavedBadge = cursor.value;
                if (!badge.id.startsWith('recent_') && badge.updatedAt < cutoff) {
                    cursor.delete();
                    count++;
                }
                cursor.continue();
            } else {
                res(count);
            }
        };
        request.onerror = () => rej(request.error);
    });
  }
};
