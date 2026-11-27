import assert from "node:assert/strict";
import test from "node:test";
import { retainMissingQuotes, retainProviderCoverage } from "../../lib/arbitrage/resilience";
import { rankBuyQuotes } from "../../lib/arbitrage/calculations";
import { getFreshnessStatus } from "../../lib/arbitrage/freshness";
import type { FxQuote, ProviderQuoteResult } from "../../lib/arbitrage/types";

const now = new Date();
const quote = (id: string): FxQuote => ({ id, providerId: "plus", instrument: "bank_usd", transferAsset: "USD_BANK", userBuysUsdAt: 1500, quoteCurrency: "ARS", fetchedAt: now.toISOString(), observedAt: now.toISOString(), status: "live", sourceType: "public_endpoint", warnings: [], verification: { quote: "reference_only", costs: "unverified", limits: "unverified", transferAsset: "partially_verified" } });
const result = (quotes: FxQuote[]): ProviderQuoteResult => ({ providerId: "test", fetchedAt: now.toISOString(), status: quotes.length ? "partial" : "error", quotes });

test("partial and failed refreshes preserve missing quotes as stale, recovery replaces them", () => {
  const original = result([quote("a"), quote("b")]);
  const partial = retainProviderCoverage(result([quote("a")]), original);
  assert.equal(partial.quotes.length, 2);
  assert.equal(partial.quotes[1].status, "stale");
  assert.equal(partial.quotes[1].fetchedAt, original.quotes[1].fetchedAt);
  assert.deepEqual(rankBuyQuotes(partial.quotes).map((q) => q.id), ["a"]);
  const failed = retainProviderCoverage(result([]), partial);
  assert.equal(failed.quotes.length, 2);
  assert.ok(failed.quotes.every((q) => q.status === "stale"));
  const recovered = retainProviderCoverage(result([quote("a"), quote("b")]), failed);
  assert.ok(recovered.quotes.every((q) => q.status === "live"));
});

test("repeated failures cannot renew expired retained quotes", () => {
  const old = { ...quote("old"), fetchedAt: new Date(now.getTime() - 25 * 3600_000).toISOString() };
  assert.deepEqual(retainMissingQuotes([], [old], now), []);
});

test("date-only sources expire after retrieval failures and at the Argentina day boundary", () => {
  const dated = { ...quote("dated"), observedAt: undefined, sourceDate: "2026-11-25", fetchedAt: "2026-11-25T23:00:00Z" };
  assert.equal(getFreshnessStatus(dated, new Date("2026-11-25T23:01:00Z")), "fresh");
  assert.equal(getFreshnessStatus(dated, new Date("2026-11-25T23:11:00Z")), "stale");
  assert.equal(getFreshnessStatus({ ...dated, fetchedAt: "2026-11-26T03:00:00Z" }, new Date("2026-11-26T03:01:00Z")), "stale");
});
