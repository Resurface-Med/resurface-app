import { beforeEach, describe, expect, it, vi } from "vitest";

/* Own questions by delta (2026-12-03): the device copy plus what changed. */
const calls = [];
let answers = [];
let snapshot = null;

vi.mock("./supabase", () => ({
  supabase: {
    rpc: (fn, args) => {
      calls.push({ fn, args });
      return Promise.resolve(answers.shift());
    },
  },
}));
vi.mock("./offlineStore", () => ({
  readSnapshot: async () => snapshot,
  readBundle: async () => null, saveBundle: async () => {}, readShard: async () => null,
  saveShard: async () => {}, pruneShards: async () => {},
}));

const { loadGenerated } = await import("./remote");
const { GEN_ID_BASE } = await import("../data");

const kept = (id, q) => ({ q, opts: ["a", "b"], ans: 0, id: GEN_ID_BASE + id, gen: true, deckId: "d1", createdAt: "2026-01-01" });
const raw = (id, q) => ({ id, payload: { q, opts: ["a", "b"], ans: 0 }, deck_id: "d1", created_at: "2026-01-01" });
const recent = new Date(Date.now() - 3600_000).toISOString();

beforeEach(() => {
  calls.length = 0;
  answers = [];
  vi.spyOn(Math, "random").mockReturnValue(0.5);
});

describe("loadGenerated", () => {
  it("merges changed rows over the copy and drops deleted ones", async () => {
    snapshot = { data: { generatedAt: recent, generated: [kept(1, "old one"), kept(2, "two"), kept(3, "deleted")] } };
    answers = [{ data: { at: "T2", ids: [1, 2, 4], rows: [raw(1, "new one"), raw(4, "added")] }, error: null }];
    const r = await loadGenerated("u");
    expect(calls).toEqual([{ fn: "my_generated_delta", args: { since: recent } }]);
    expect(r.at).toBe("T2");
    expect(r.data.map(x => [x.id, x.payload.q])).toEqual([[1, "new one"], [2, "two"], [4, "added"]]);
    expect(r.data[1]).toEqual(raw(2, "two"));
  });

  it("takes everything when an id is neither changed nor kept", async () => {
    snapshot = { data: { generatedAt: recent, generated: [kept(1, "one")] } };
    answers = [
      { data: { at: "T2", ids: [1, 9], rows: [] }, error: null },
      { data: { at: "T3", ids: [1, 9], rows: [raw(1, "one"), raw(9, "now served back")] }, error: null },
    ];
    const r = await loadGenerated("u");
    expect(calls.map(c => c.args.since)).toEqual([recent, null]);
    expect(r.data.map(x => x.id)).toEqual([1, 9]);
    expect(r.at).toBe("T3");
  });

  it("asks for everything with no copy or an old one", async () => {
    snapshot = { data: { generatedAt: "2020-01-01T00:00:00Z", generated: [kept(1, "one")] } };
    answers = [{ data: { at: "T", ids: [1], rows: [raw(1, "one")] }, error: null }];
    await loadGenerated("u");
    snapshot = null;
    answers = [{ data: { at: "T", ids: [], rows: [] }, error: null }];
    const r = await loadGenerated("u");
    expect(calls.map(c => c.args.since)).toEqual([null, null]);
    expect(r.data).toEqual([]);
  });
});
