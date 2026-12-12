import { apiFetch } from "@/lib/api";

export interface CachedLedgerEntry {
  entryId: string;
  status?: "watched" | "want_to_watch";
}

const ledgerByOriginalId = new Map<string, CachedLedgerEntry>();
let hasHydrated = false;
let inFlightHydration: Promise<void> | null = null;

export function clearLedgerGuardCache(): void {
  ledgerByOriginalId.clear();
  hasHydrated = false;
  inFlightHydration = null;
}

export function recordLedgerEntry(
  originalId: string,
  entryId: string,
  status?: "watched" | "want_to_watch",
): void {
  if (!originalId || !entryId) return;
  const prev = ledgerByOriginalId.get(String(originalId));
  ledgerByOriginalId.set(String(originalId), {
    entryId: String(entryId),
    status: status ?? prev?.status,
  });
}

export function removeLedgerEntryByOriginal(originalId: string): void {
  if (!originalId) return;
  ledgerByOriginalId.delete(String(originalId));
}

export function getCachedLedgerEntry(
  originalId: string,
): CachedLedgerEntry | undefined {
  return ledgerByOriginalId.get(String(originalId));
}

/**
 * Ensures the client-side Ledger index is hydrated from `GET /library` once,
 * then returns any existing entry for `originalId` without hitting `POST /library/new`.
 */
export async function findExistingLedgerEntry(
  originalId: string,
): Promise<CachedLedgerEntry | null> {
  if (!originalId) return null;
  const key = String(originalId);

  const cached = ledgerByOriginalId.get(key);
  if (cached) return cached;

  if (!hasHydrated) {
    if (!inFlightHydration) {
      inFlightHydration = apiFetch("/library")
        .then(async (res) => {
          if (res.ok) {
            const json = await res.json().catch(() => ({}));
            const items: any[] = Array.isArray(json?.data) ? json.data : [];
            for (const it of items) {
              const origId = it?.id || it?.originalId || it?.original_id;
              const entryId = it?.libraryEntryId || it?.library_entry_id;
              if (origId && entryId) {
                const rawStatus = String(it?.status || "").toLowerCase();
                const status =
                  rawStatus === "watched"
                    ? "watched"
                    : rawStatus.includes("want") || rawStatus.includes("plan")
                      ? "want_to_watch"
                      : undefined;
                recordLedgerEntry(String(origId), String(entryId), status);
              }
            }
            hasHydrated = true;
          }
        })
        .catch(() => {
          // Allow retry on next attempt if network failed
        })
        .finally(() => {
          inFlightHydration = null;
        });
    }
    await inFlightHydration;
  }

  return ledgerByOriginalId.get(key) ?? null;
}

if (typeof window !== "undefined") {
  window.addEventListener("ledgerUpdated", () => {
    hasHydrated = false;
  });
  window.addEventListener("libraryUpdated", () => {
    hasHydrated = false;
  });
}
