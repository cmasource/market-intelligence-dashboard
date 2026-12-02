import type { FxQuote, ProviderQuoteResult, ArbitrageQuotesResponse } from "./types";
import { buildUsdCryptoCircuits } from "./conversion-circuits";

// Retention is bounded by the original retrieval time, never by a failed refresh.
export function retainMissingQuotes(current: FxQuote[], previous: FxQuote[], now = new Date()): FxQuote[] {
  const ids = new Set(current.map((quote) => quote.id));
  const retained = previous.filter((quote) => !ids.has(quote.id)
    && Number.isFinite(Date.parse(quote.fetchedAt))
    && now.getTime() - Date.parse(quote.fetchedAt) >= 0
    && now.getTime() - Date.parse(quote.fetchedAt) <= 24 * 60 * 60 * 1000);
  return [...current, ...retained.map((quote): FxQuote => ({
    ...quote,
    status: "stale",
    retainedFromPrevious: true,
    warnings: [...new Set([...quote.warnings, "provider_partial_data" as const, "stale_quote" as const])],
  }))];
}

export function retainProviderCoverage(current: ProviderQuoteResult, previous?: ProviderQuoteResult): ProviderQuoteResult {
  const quotes = retainMissingQuotes(current.quotes, previous?.quotes ?? []);
  return quotes.length > current.quotes.length
    ? { ...current, quotes, status: "partial", cacheStatus: "stale_fallback" }
    : current;
}

export function retainRadarCoverage(current: ArbitrageQuotesResponse, previous: ArbitrageQuotesResponse | null): ArbitrageQuotesResponse {
  const active = new Set(current.providers.filter((provider) => provider.status === "active").map((provider) => provider.id));
  const quotes = retainMissingQuotes(current.quotes, previous?.quotes ?? []).filter((quote) => active.has(quote.providerId));
  return { ...current, quotes, usdCryptoCircuits: buildUsdCryptoCircuits(quotes) };
}
