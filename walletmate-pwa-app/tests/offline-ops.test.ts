import { describe, expect, test } from "bun:test";
import {
  applyQueuedOps,
  classifyResponse,
  coalesceOps,
  isLocalId,
  newLocalId,
  type QueuedOp,
} from "@/lib/offline/ops";
import type { TransactionInput } from "@/lib/validations/transactions";
import type { Transaction } from "@/types";

const payload = (amount: number, date = "2026-12-10"): TransactionInput => ({
  type: "expense",
  amount,
  category: "Ăn uống",
  transactionDate: date,
});

const serverRow = (id: string, date: string): Transaction => ({
  id,
  userId: "u1",
  type: "expense",
  amount: 10,
  category: "Ăn uống",
  transactionDate: date,
  currency: "VND",
  syncStatus: "synced",
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
});

let seq = 0;
const op = <T extends Omit<QueuedOp, "id" | "createdAt">>(value: T) =>
  ({ ...value, id: `op-${++seq}`, createdAt: seq }) as unknown as QueuedOp;

describe("local ids", () => {
  test("are recognised", () => {
    expect(isLocalId(newLocalId())).toBe(true);
    expect(isLocalId("3f0b6c1e-1111-2222-3333-444455556666")).toBe(false);
  });
});

describe("coalesceOps", () => {
  test("delete of an offline-created row removes the create", () => {
    const create = op({
      kind: "create",
      clientId: "local-a",
      payload: payload(5),
    });
    const queue = coalesceOps(
      [create],
      op({ kind: "delete", targetId: "local-a" }),
    );
    expect(queue).toEqual([]);
  });

  test("edit of an offline-created row updates the queued create", () => {
    const create = op({
      kind: "create",
      clientId: "local-a",
      payload: payload(5),
    });
    const queue = coalesceOps(
      [create],
      op({ kind: "update", targetId: "local-a", payload: payload(9) }),
    );
    expect(queue).toHaveLength(1);
    expect(queue[0].kind).toBe("create");
    expect(queue[0].kind === "create" && queue[0].payload.amount).toBe(9);
  });

  test("only the latest update per server row is kept", () => {
    const first = op({
      kind: "update",
      targetId: "srv-1",
      payload: payload(1),
    });
    const second = op({
      kind: "update",
      targetId: "srv-1",
      payload: payload(2),
    });
    const queue = coalesceOps([first], second);
    expect(queue).toEqual([second]);
  });
});

describe("applyQueuedOps", () => {
  test("shows pending creates, updates and deletes over server data", () => {
    const server = [serverRow("a", "2026-12-09"), serverRow("b", "2026-12-08")];
    const result = applyQueuedOps(server, [
      op({
        kind: "create",
        clientId: "local-x",
        payload: payload(7, "2026-12-11"),
      }),
      op({ kind: "update", targetId: "a", payload: payload(42, "2026-12-09") }),
      op({ kind: "delete", targetId: "b" }),
    ]);
    expect(result.map((item) => item.id)).toEqual(["local-x", "a"]);
    expect(result[0].syncStatus).toBe("pending");
    expect(result[1].amount).toBe(42);
    expect(result[1].syncStatus).toBe("pending");
  });
});

describe("classifyResponse", () => {
  test("maps statuses to sync outcomes", () => {
    expect(classifyResponse(201)).toBe("done");
    expect(classifyResponse(404)).toBe("drop");
    expect(classifyResponse(400)).toBe("drop");
    expect(classifyResponse(401)).toBe("retry");
    expect(classifyResponse(503)).toBe("retry");
  });
});
