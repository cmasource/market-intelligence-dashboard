import assert from "node:assert/strict";
import test from "node:test";
import { retainMissingQuotes, retainProviderCoverage } from "../../lib/arbitrage/resilience";
import { rankBuyQuotes } from "../../lib/arbitrage/calculations";
import { deriveQuoteStatus, getDisplayQuoteStatus, getFreshnessStatus } from "../../lib/arbitrage/freshness";
import { getCoverageHealth } from "../../lib/arbitrage/coverage-health";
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

test("five-minute feeds tolerate polling delay consistently in adapter and display", () => {
  const observedAt = "2026-12-02T13:00:00Z";
  for (const [minutes, status, freshness] of [[6, "live", "fresh"], [10, "live", "fresh"], [11, "delayed", "warning"], [15, "delayed", "warning"], [16, "stale", "stale"]] as const) {
    const at = new Date(Date.parse(observedAt) + minutes * 60000);
    const q = { ...quote("bank"), providerId: "banco-bica", observedAt, sourcePollingIntervalSeconds: 300 };
    assert.equal(deriveQuoteStatus(q.providerId, observedAt, at, 300), status);
    assert.equal(getFreshnessStatus(q, at), freshness);
    assert.equal(getDisplayQuoteStatus(q, at), status);
    assert.equal(getFreshnessStatus({ ...q, status: "stale" }, at), "stale");
  }
});

test("expired aggregate references do not imply missing coverage or a connection failure", () => {
  const expired = { ...quote("expired"), status: "stale" as const, warnings: ["provider_partial_data" as const] };
  const partial = result([expired]);
  const health = getCoverageHealth({ quotes: [expired], providerResults: [partial] }, now);
  assert.equal(health.expiredCount, 1);
  assert.equal(health.retainedCount, 0);
  assert.deepEqual(health.failedSources, []);
  const fallback = retainProviderCoverage(result([]), partial);
  const failedHealth = getCoverageHealth({ quotes: fallback.quotes, providerResults: [{ ...fallback, errorCode: "timeout" }] }, now);
  assert.equal(failedHealth.retainedCount, 1);
  assert.deepEqual(failedHealth.failedSources, ["test"]);
});
