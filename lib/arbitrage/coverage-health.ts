import { getFreshnessStatus } from "./freshness";
import type { ArbitrageQuotesResponse } from "./types";

export function getCoverageHealth(payload: Pick<ArbitrageQuotesResponse, "quotes" | "providerResults">, now = new Date()) {
  return {
    failedSources: payload.providerResults.filter((result) => result.status === "error" || result.errorCode).map((result) => result.providerId),
    retainedCount: payload.quotes.filter((quote) => quote.retainedFromPrevious).length,
    delayedCount: payload.quotes.filter((quote) => getFreshnessStatus(quote, now) === "warning").length,
    // A quarantined source with no observation time is described on its own card.
    expiredCount: payload.quotes.filter((quote) => !quote.retainedFromPrevious && quote.observedAt && getFreshnessStatus(quote, now) === "stale").length,
  };
}
