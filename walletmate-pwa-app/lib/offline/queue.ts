import { openDB } from "idb";
import type { TransactionInput } from "@/lib/validations/transactions";
import {
  classifyResponse,
  coalesceOps,
  newLocalId,
  type QueuedOp,
} from "./ops";

const DB_NAME = "pocket-buddy-offline";
const STORE = "transaction-queue";

type LegacyItem = {
  id: string;
  payload: TransactionInput;
  createdAt: number;
};

async function getDb() {
  return openDB(DB_NAME, 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: "id" });
      }
    },
  });
}

// --- Change notifications (pending count in the offline banner) ---

const listeners = new Set<() => void>();
let pendingCount = 0;

function notify(count: number) {
  pendingCount = count;
  listeners.forEach((listener) => listener());
}

export function subscribeQueue(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getPendingCount() {
  return pendingCount;
}

/** Read the stored queue size (e.g. after a reload) and tell subscribers. */
export async function refreshPendingCount() {
  const queue = await listQueued();
  notify(queue.length);
}

// --- Queue access ---

export async function listQueued(): Promise<QueuedOp[]> {
  if (typeof indexedDB === "undefined") return [];
  const db = await getDb();
  const items = (await db.getAll(STORE)) as Array<QueuedOp | LegacyItem>;
  const ops = items
    .map(
      (item): QueuedOp =>
        "kind" in item
          ? item
          : {
              id: item.id,
              kind: "create",
              clientId: newLocalId(),
              payload: item.payload,
              createdAt: item.createdAt,
            },
    )
    .sort((a, b) => a.createdAt - b.createdAt);
  pendingCount = ops.length;
  return ops;
}

async function replaceQueue(next: QueuedOp[]) {
  const db = await getDb();
  const tx = db.transaction(STORE, "readwrite");
  await tx.store.clear();
  await Promise.all(next.map((op) => tx.store.put(op)));
  await tx.done;
  notify(next.length);
}

type NewOp =
  | { kind: "create"; clientId: string; payload: TransactionInput }
  | { kind: "update"; targetId: string; payload: TransactionInput }
  | { kind: "delete"; targetId: string };

export async function enqueue(op: NewOp) {
  // Never rewrite the queue while a sync is deleting from it.
  if (running) await running;
  const queue = await listQueued();
  const full = {
    ...op,
    id: crypto.randomUUID(),
    createdAt: Date.now(),
  } as QueuedOp;
  await replaceQueue(coalesceOps(queue, full));
}

// --- Sync ---

function requestFor(op: QueuedOp): [string, RequestInit] {
  const json = { "Content-Type": "application/json" };
  if (op.kind === "create") {
    return [
      "/api/transactions",
      {
        method: "POST",
        headers: json,
        body: JSON.stringify({ ...op.payload, syncStatus: "synced" }),
      },
    ];
  }
  if (op.kind === "update") {
    return [
      `/api/transactions/${op.targetId}`,
      {
        method: "PUT",
        headers: json,
        body: JSON.stringify({ ...op.payload, syncStatus: "synced" }),
      },
    ];
  }
  return [`/api/transactions/${op.targetId}`, { method: "DELETE" }];
}

let running: Promise<number> | null = null;

/**
 * Send queued changes in order. Stops at the first network/server failure so
 * order is kept. Returns how many ops were applied or dropped.
 */
export function syncQueuedTransactions(): Promise<number> {
  if (running) return running;
  running = (async () => {
    const queue = await listQueued();
    const db = await getDb();
    let handled = 0;

    for (const op of queue) {
      let outcome;
      try {
        const res = await fetch(...requestFor(op));
        outcome = classifyResponse(res.status);
      } catch {
        outcome = "retry" as const;
      }
      if (outcome === "retry") break;
      await db.delete(STORE, op.id);
      handled++;
    }

    notify(queue.length - handled);
    return handled;
  })().finally(() => {
    running = null;
  });
  return running;
}
