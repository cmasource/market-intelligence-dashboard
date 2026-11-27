import type { ArbitrageQuoteProvider, ProviderQuoteResult } from "../types";
import { parseNumber, readTextResponse } from "./shared";

const SUPERVIELLE_QUOTES_URL = "https://personas.supervielle.com.ar/Pages/QuotesPanel/Quotes.aspx";

function stripHtml(value: string) {
  return value.replace(/<[^>]+>/g, " ").replace(/&nbsp;/gi, " ").replace(/\s+/g, " ").trim();
}


function parseSourceDate(value: string) {
  const match = value.trim().match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
  if (!match) return undefined;
  const [, day, month, year] = match;
  const sourceDate = `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  const parsed = new Date(`${sourceDate}T12:00:00Z`);
  if (!Number.isFinite(parsed.getTime())) return undefined;
  if (parsed.getUTCFullYear() !== Number(year) || parsed.getUTCMonth() + 1 !== Number(month) || parsed.getUTCDate() !== Number(day)) return undefined;
  return sourceDate;
}


export function parseSupervielleQuotesHtml(html: string, fetchedAt: string): ProviderQuoteResult {
  const sourceDate = parseSourceDate(stripHtml(html.match(/id=["']lblDate["'][^>]*>([\s\S]*?)<\/span>/i)?.[1] ?? ""));
  const usdRow = html.match(/<tr[^>]*>[\s\S]*?U\$S\s*EEUU[\s\S]*?<td[^>]*class=["']coti["'][^>]*>([\s\S]*?)<\/td>\s*<td[^>]*class=["']coti["'][^>]*>([\s\S]*?)<\/td>[\s\S]*?<\/tr>/i);
  const userSellsUsdAt = parseNumber(stripHtml(usdRow?.[1] ?? ""));
  const userBuysUsdAt = parseNumber(stripHtml(usdRow?.[2] ?? ""));
  if (!sourceDate || !userBuysUsdAt || !userSellsUsdAt || userBuysUsdAt < userSellsUsdAt) {
    return { providerId: "banco-supervielle", quotes: [], status: "error", fetchedAt, errorCode: "invalid_payload" };
  }

  // The page heading advances while all rates remain unchanged across days.
  // It is not a price observation timestamp. Quarantine this feed until a
  // reliable observation time or an independently verified quote is available.
  const status = "stale" as const;
  return {
    providerId: "banco-supervielle",
    status: "partial",
    fetchedAt,
    quotes: [{
      id: "banco-supervielle-usd",
      providerId: "banco-supervielle",
      instrument: "official_usd",
      transferAsset: "USD_BANK",
      userBuysUsdAt,
      userSellsUsdAt,
      originalBuyLabel: "Venta",
      originalSellLabel: "Compra",
      quoteCurrency: "ARS",
      sourceDate,
      fetchedAt,
      sourceUrl: SUPERVIELLE_QUOTES_URL,
      sourceType: "public_page",
      status,
      estimatedDelaySeconds: 300,
      sourcePollingIntervalSeconds: 300,
      availabilityNote: "Vigencia sin confirmar: la página pública cambia de fecha, pero mantiene los mismos precios. Referencia excluida de rankings y rutas; verificá la cotización en la app del banco.",
      fees: { description: "Costos operativos, límites y precio final deben verificarse antes de confirmar.", confidence: "unknown" },
      warnings: ["same_holder_required", "costs_unverified", "verify_final_price", "stale_quote", "observed_at_unavailable"],
      verification: { quote: "reference_only", costs: "unverified", limits: "unverified", transferAsset: "partially_verified" },
    }],
  };
}

export class SupervielleQuoteAdapter implements ArbitrageQuoteProvider {
  readonly id = "banco-supervielle";
  readonly ttlSeconds = 300;

  async fetchQuotes() {
    const fetchedAt = new Date().toISOString();
    const response = await fetch(SUPERVIELLE_QUOTES_URL, {
      cache: "no-store",
      headers: { Accept: "text/html", "User-Agent": "CMA-Market-Intelligence/1.0 (+informational-quote-monitor)" },
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) throw new Error(`Supervielle upstream returned ${response.status}`);
    return parseSupervielleQuotesHtml(await readTextResponse(response, 128_000), fetchedAt);
  }
}
