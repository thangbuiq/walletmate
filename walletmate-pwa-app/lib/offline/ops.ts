import type { TransactionInput } from "@/lib/validations/transactions";
import type { Transaction } from "@/types";

/** Ids of transactions created offline and not yet saved on the server. */
export const LOCAL_ID_PREFIX = "local-";

export function newLocalId(): string {
  return `${LOCAL_ID_PREFIX}${crypto.randomUUID()}`;
}

export function isLocalId(id: string): boolean {
  return id.startsWith(LOCAL_ID_PREFIX);
}

export type QueuedOp =
  | {
      id: string;
      kind: "create";
      clientId: string;
      payload: TransactionInput;
      createdAt: number;
    }
  | {
      id: string;
      kind: "update";
      targetId: string;
      payload: TransactionInput;
      createdAt: number;
    }
  | { id: string; kind: "delete"; targetId: string; createdAt: number };

/**
 * Add an op to the queue, merging it with earlier ops on the same row so the
 * server only receives the final state (e.g. create + delete = nothing).
 */
export function coalesceOps(queue: QueuedOp[], op: QueuedOp): QueuedOp[] {
  if (op.kind === "create") return [...queue, op];

  const pendingCreate = queue.find(
    (item) => item.kind === "create" && item.clientId === op.targetId,
  );

  if (pendingCreate) {
    if (op.kind === "delete") {
      return queue.filter((item) => item !== pendingCreate);
    }
    return queue.map((item) =>
      item === pendingCreate ? { ...pendingCreate, payload: op.payload } : item,
    );
  }

  const withoutOlderUpdates = queue.filter(
    (item) => !(item.kind === "update" && item.targetId === op.targetId),
  );
  return [...withoutOlderUpdates, op];
}

export function toLocalTransaction(
  id: string,
  payload: TransactionInput,
  base?: Transaction,
): Transaction {
  const now = new Date().toISOString();
  return {
    id,
    userId: base?.userId ?? "",
    type: payload.type,
    amount: payload.amount,
    // A saved record keeps its currency; a new one uses what was picked.
    currency: base?.currency ?? payload.currency ?? "VND",
    fxRate: base?.fxRate ?? null,
    category: payload.category,
    description: payload.description,
    transactionDate: payload.transactionDate,
    syncStatus: "pending",
    createdAt: base?.createdAt ?? now,
    updatedAt: now,
  };
}

/** Show queued changes on top of the server list, newest date first. */
export function applyQueuedOps(
  server: Transaction[],
  queue: QueuedOp[],
): Transaction[] {
  let list = [...server];
  for (const op of queue) {
    if (op.kind === "create") {
      list = [toLocalTransaction(op.clientId, op.payload), ...list];
    } else if (op.kind === "update") {
      list = list.map((item) =>
        item.id === op.targetId
          ? toLocalTransaction(item.id, op.payload, item)
          : item,
      );
    } else {
      list = list.filter((item) => item.id !== op.targetId);
    }
  }
  return list.sort((a, b) =>
    b.transactionDate.localeCompare(a.transactionDate),
  );
}

export type SyncOutcome = "done" | "retry" | "drop";

/** Map an HTTP status to what the sync loop should do with the op. */
export function classifyResponse(status: number): SyncOutcome {
  if (status >= 200 && status < 300) return "done";
  // 404 on update/delete: the row is already gone, nothing left to do.
  if (status === 404) return "drop";
  if (status === 401 || status === 408 || status === 429 || status >= 500) {
    return "retry";
  }
  // Other 4xx (e.g. invalid payload) will never succeed.
  return "drop";
}
