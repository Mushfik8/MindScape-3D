/**
 * Local + (architecturally) cloud save.
 *
 * `LocalStorageAdapter` is the real, active adapter used by every store's
 * `persist` middleware — it implements the exact `{getItem,setItem,
 * removeItem}` shape zustand's `persist` `storage` option expects, wrapped
 * in try/catch since `localStorage` can throw (Safari private browsing,
 * storage quota exceeded) and a save failure should never crash the game.
 *
 * `RemoteSaveAdapter` and `mergeSaveStates` below are the "optional cloud
 * save architecture" the brief asks for: a fully-typed illustration of how
 * you'd add sync against a real backend (Firebase, Supabase, a custom
 * API) later. Neither is imported by any store — wiring it in is a
 * deliberate future step, not something that should silently start making
 * network calls in an offline-first game.
 */

export interface SaveAdapter {
  getItem(name: string): string | null | Promise<string | null>;
  setItem(name: string, value: string): void | Promise<void>;
  removeItem(name: string): void | Promise<void>;
}

export class LocalStorageAdapter implements SaveAdapter {
  getItem(name: string): string | null {
    try {
      return window.localStorage.getItem(name);
    } catch {
      return null;
    }
  }

  setItem(name: string, value: string): void {
    try {
      window.localStorage.setItem(name, value);
    } catch {
      // Storage full or unavailable — the game keeps running, it just
      // won't persist this particular write. Nothing to recover here.
    }
  }

  removeItem(name: string): void {
    try {
      window.localStorage.removeItem(name);
    } catch {
      // ignore
    }
  }
}

export const localSaveAdapter = new LocalStorageAdapter();

/**
 * NOT currently used anywhere in the app. Shows the shape a real
 * backend-backed adapter would take — swap `localSaveAdapter` for an
 * instance of this (behind a "cloud save" settings toggle, once there's
 * an actual account/auth system) to add sync without touching any store's
 * call site, since both adapters satisfy the same `SaveAdapter` interface.
 */
export class RemoteSaveAdapter implements SaveAdapter {
  constructor(
    private baseUrl: string,
    private getAuthToken: () => string | null
  ) {}

  async getItem(name: string): Promise<string | null> {
    const token = this.getAuthToken();
    if (!token) return null;
    const res = await fetch(`${this.baseUrl}/save/${encodeURIComponent(name)}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) return null;
    const data: { value: string | null } = await res.json();
    return data.value ?? null;
  }

  async setItem(name: string, value: string): Promise<void> {
    const token = this.getAuthToken();
    if (!token) return;
    await fetch(`${this.baseUrl}/save/${encodeURIComponent(name)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ value })
    });
  }

  async removeItem(name: string): Promise<void> {
    const token = this.getAuthToken();
    if (!token) return;
    await fetch(`${this.baseUrl}/save/${encodeURIComponent(name)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
  }
}

/**
 * "Most recently updated wins" merge, per top-level key — the strategy a
 * cloud-sync layer would use when local and remote saves have diverged
 * (e.g. played offline on two devices, or a cloud restore after a reinstall).
 * Not called anywhere yet; ready for whenever `RemoteSaveAdapter` is wired in.
 */
export function mergeSaveStates<T extends Record<string, { updatedAt: number }>>(local: T, remote: T): T {
  const merged: T = { ...local };
  for (const key of Object.keys(remote) as (keyof T)[]) {
    const remoteEntry = remote[key];
    const localEntry = merged[key];
    if (!localEntry || remoteEntry.updatedAt > localEntry.updatedAt) {
      merged[key] = remoteEntry;
    }
  }
  return merged;
}
