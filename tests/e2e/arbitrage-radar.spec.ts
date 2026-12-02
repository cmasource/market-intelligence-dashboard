import { expect, test, type Page } from "@playwright/test";

const now = new Date().toISOString();

const providers = [
  { id: "plus", name: "Plus", providerType: "exchange_agency", operates24x7: false, supportsArsDeposit: true, supportsArsWithdrawal: true, supportsUsdDeposit: true, supportsUsdWithdrawal: true, requiresSameHolderAccount: true, sourceType: "public_endpoint", status: "active", verification: { deposit: "partially_verified", withdrawal: "partially_verified", sameHolder: "partially_verified", transferAsset: "partially_verified", availability24x7: "unverified" } },
  { id: "bna", name: "Banco Nación", providerType: "bank", operates24x7: false, supportsArsDeposit: true, supportsArsWithdrawal: true, supportsUsdDeposit: true, supportsUsdWithdrawal: true, requiresSameHolderAccount: true, sourceType: "public_page", status: "active", verification: { deposit: "partially_verified", withdrawal: "partially_verified", sameHolder: "partially_verified", transferAsset: "partially_verified", availability24x7: "verified" } },
  { id: "satoshitango", name: "Satoshi Tango", providerType: "exchange", operates24x7: true, sourceType: "aggregator", status: "active", verification: { deposit: "unverified", withdrawal: "unverified", sameHolder: "unverified", transferAsset: "unverified", availability24x7: "reference_only" } },
  { id: "fiwind", name: "Fiwind", providerType: "wallet", operates24x7: true, sourceType: "aggregator", status: "active", verification: { deposit: "partially_verified", withdrawal: "partially_verified", sameHolder: "verified", transferAsset: "partially_verified", availability24x7: "partially_verified" } },
  { id: "cocos", name: "Cocos", providerType: "broker", operates24x7: true, supportsUsdDeposit: true, supportsUsdWithdrawal: true, sourceType: "aggregator", status: "active", verification: { deposit: "partially_verified", withdrawal: "verified", sameHolder: "verified", transferAsset: "partially_verified", availability24x7: "verified" }, usdProducts: { official: { status: "not_documented", quoteAccess: "authenticated_only", documentationUrl: "https://cocos.capital/inversiones/dolar" }, mep: { status: "documented", quoteAccess: "aggregated_public", operatingWindow: "24x7", documentationUrl: "https://cocos.capital/inversiones/dolar" } } },
  { id: "mercadopago", name: "Mercado Pago", providerType: "wallet", operates24x7: false, sourceType: "unavailable", status: "temporarily_unavailable", verification: { deposit: "partially_verified", withdrawal: "partially_verified", sameHolder: "partially_verified", transferAsset: "partially_verified", availability24x7: "unverified" }, usdProducts: { official: { status: "documented", quoteAccess: "authenticated_only", documentationUrl: "https://www.mercadolibre.com.ar/ayuda/terminos-y-condiciones_299" }, mep: { status: "documented", quoteAccess: "authenticated_only", operatingWindow: "not_published", documentationUrl: "https://www.mercadolibre.com.ar/ayuda/terminos-y-condiciones_299" } } },
  { id: "brubank", name: "Brubank", providerType: "bank", operates24x7: true, supportsUsdDeposit: true, supportsUsdWithdrawal: true, requiresSameHolderAccount: true, sourceType: "unavailable", status: "active", verification: { deposit: "partially_verified", withdrawal: "partially_verified", sameHolder: "partially_verified", transferAsset: "partially_verified", availability24x7: "verified" } },
  { id: "brubank-ultra", name: "Brubank Ultra", providerType: "bank", operates24x7: true, supportsUsdDeposit: true, supportsUsdWithdrawal: true, requiresSameHolderAccount: true, sourceType: "aggregator", status: "active", verification: { deposit: "partially_verified", withdrawal: "partially_verified", sameHolder: "partially_verified", transferAsset: "partially_verified", availability24x7: "verified" } },
  { id: "galicia", name: "Banco Galicia", providerType: "bank", sourceType: "unavailable", status: "unsupported", verification: { deposit: "unverified", withdrawal: "unverified", sameHolder: "unverified", transferAsset: "unverified", availability24x7: "unverified" } },
] as const;

function quote(overrides: Record<string, unknown>) {
  return {
    id: "quote",
    providerId: "plus",
    instrument: "bank_usd",
    transferAsset: "USD_BANK",
    userBuysUsdAt: 1500,
    userSellsUsdAt: 1490,
    originalBuyLabel: "Venta",
    originalSellLabel: "Compra",
    quoteCurrency: "ARS",
    observedAt: now,
    fetchedAt: now,
    sourceUrl: "https://example.com/public-quote",
    sourceType: "public_endpoint",
    status: "live",
    fees: { fixedArs: 0, percentage: 0, fixedUsd: 0, confidence: "confirmed" },
    warnings: [],
    verification: { quote: "verified", costs: "verified", limits: "verified", transferAsset: "verified" },
    ...overrides,
  };
}

function response({ negative = false } = {}) {
  const quotes = [
    quote({ id: "plus-usd", providerId: "plus", instrument: "bank_usd", userBuysUsdAt: negative ? 1519 : 1500, userSellsUsdAt: 1490 }),
    quote({ id: "bna-usd", providerId: "bna", userBuysUsdAt: negative ? 1530 : 1510, userSellsUsdAt: negative ? 1501.92 : 1505, sourceType: "public_page", fees: { confidence: "unknown" }, warnings: ["costs_unverified"] }),
    quote({ id: "fiwind-usd-via-usdt", providerId: "fiwind", instrument: "crypto_usd_route", userBuysUsdAt: 1532, userSellsUsdAt: negative ? 1501 : 1520, observedAt: undefined, status: "delayed", sourcePollingIntervalSeconds: 300, sourceType: "aggregator", fees: { confidence: "unknown" }, warnings: ["observed_at_unavailable", "costs_unverified", "verify_final_price", "provider_partial_data"], verification: { quote: "reference_only", costs: "unverified", limits: "unverified", transferAsset: "partially_verified" } }),
    quote({ id: "brubank-ultra-usd", providerId: "brubank-ultra", instrument: "official_usd", userBuysUsdAt: 1511, userSellsUsdAt: 1495, observedAt: undefined, status: "delayed", sourceType: "aggregator", availabilityNote: "Solo para clientes Ultra", fees: { confidence: "unknown" }, warnings: ["observed_at_unavailable", "costs_unverified", "provider_partial_data"], verification: { quote: "reference_only", costs: "unverified", limits: "unverified", transferAsset: "partially_verified" } }),
    quote({ id: "satoshi-usdt", providerId: "satoshitango", instrument: "usdt", transferAsset: "USDT", userBuysUsdAt: 1590, userSellsUsdAt: 1562, observedAt: "2020-01-01T00:00:00.000Z", status: "stale", sourceType: "aggregator", fees: { confidence: "unknown" }, warnings: ["stale_quote", "observed_at_unavailable"], verification: { quote: "reference_only", costs: "unverified", limits: "unverified", transferAsset: "partially_verified" } }),
    quote({ id: "fiwind-usdt", providerId: "fiwind", instrument: "usdt", transferAsset: "USDT", userBuysUsdAt: 1580, userSellsUsdAt: 1567, quotedAmountUsd: 1000, status: "delayed", sourceType: "aggregator", fees: { confidence: "unknown" }, warnings: ["costs_unverified", "verify_final_price", "volume_specific_quote"], verification: { quote: "reference_only", costs: "unverified", limits: "unverified", transferAsset: "partially_verified" } }),
    quote({ id: "cocos-mep", providerId: "cocos", instrument: "mep", transferAsset: "USD_BANK", userBuysUsdAt: 1528, userSellsUsdAt: 1508, observedAt: undefined, status: "delayed", sourceType: "aggregator", warnings: ["observed_at_unavailable", "costs_unverified", "verify_final_price"], verification: { quote: "reference_only", costs: "unverified", limits: "unverified", transferAsset: "partially_verified" } }),
    quote({ id: "fiwind-mep", providerId: "fiwind", instrument: "mep", transferAsset: "USD_BANK", userBuysUsdAt: 1525, userSellsUsdAt: 1510, observedAt: undefined, status: "delayed", sourceType: "aggregator", warnings: ["observed_at_unavailable", "costs_unverified", "verify_final_price"], verification: { quote: "reference_only", costs: "unverified", limits: "unverified", transferAsset: "partially_verified" } }),
  ];
  return {
    generatedAt: now,
    providers,
    quotes,
    usdCryptoCircuits: [{
      id: "plus-usd--fiwind-usdt-circuit",
      sourceProviderId: "plus",
      destinationProviderId: "fiwind",
      sourceQuoteId: "plus-usd",
      destinationQuoteId: "fiwind-usd-via-usdt",
      stablecoin: "USDT",
      mode: "automatic",
      status: "effective_quote",
      amountUsd: 1000,
      usdBuyRateArs: negative ? 1519 : 1500,
      stablecoinSellRateArs: negative ? 1501 : 1520,
      effectiveSellRateArs: negative ? 1501 : 1520,
      grossSpreadUpperBoundArsPerUsd: negative ? -18 : 20,
      grossResultUpperBoundArs: negative ? -18000 : 20000,
      freshnessStatus: "unverifiable",
      fetchedAt: now,
      requiresSameHolderAccount: true,
      conversionRateVerified: true,
      providerDocumentationUrl: "https://help.fiwind.io/example",
      destinationQuoteUrl: "https://example.com/fiwind",
      warnings: ["same_holder_required", "costs_unverified", "verify_final_price"],
    }],
    providerResults: [
      { providerId: "plus", quotes: [quotes[0]], status: "success", fetchedAt: now, cacheStatus: "fresh" },
      { providerId: "bna", quotes: [quotes[1]], status: "success", fetchedAt: now, cacheStatus: "fresh" },
      { providerId: "comparadolar-usd", quotes: [quotes[2], quotes[3]], status: "partial", fetchedAt: now, cacheStatus: "fresh" },
      { providerId: "criptoya-stablecoins", quotes: quotes.slice(4), status: "success", fetchedAt: now, cacheStatus: "fresh" },
    ],
    cache: { plusTtlSeconds: 60, bnaTtlSeconds: 300, supervielleTtlSeconds: 300, criptoYaTtlSeconds: 60, comparaDolarTtlSeconds: 60 },
    disclaimer: "informational_only",
  };
}

async function mockQuotes(page: Page, fixture = response()) {
  await page.route("**/api/arbitrage/quotes*", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(fixture) }));
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => window.localStorage.clear());
});

test("retains missing bank quotes during a partial refresh and restores them on recovery", async ({ page }) => {
  let degraded = false;
  await page.route("**/api/arbitrage/quotes*", (route) => {
    const fixture = response();
    if (degraded) {
      fixture.quotes = fixture.quotes.filter((quote) => quote.providerId !== "brubank-ultra");
    }
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(fixture) });
  });
  await page.goto("/radar-arbitraje");
  const card = page.getByTestId("arbitrage-provider-brubank-ultra-usd_bank");
  await expect(card).toBeVisible();
  degraded = true;
  await page.getByRole("button", { name: /Actualizar cotizaciones|Refresh quotes/ }).click();
  await expect(card).toContainText(/Desactualizada|Stale/);
  await expect(page.getByTestId("arbitrage-matrix")).not.toContainText("Brubank Ultra");
  await expect(page.getByText(/Cobertura temporalmente incompleta|Coverage is temporarily incomplete/)).toBeVisible();
  degraded = false;
  await page.getByRole("button", { name: /Actualizar cotizaciones|Refresh quotes/ }).click();
  await expect(card).not.toContainText(/Desactualizada|Stale/);
});

test("expired prices show an age notice without claiming incomplete coverage", async ({ page }) => {
  const fixture = response();
  const bank = fixture.quotes.find((quote) => quote.providerId === "brubank-ultra")!;
  Object.assign(bank, { observedAt: new Date(Date.now() - 16 * 60000).toISOString(), status: "live", sourcePollingIntervalSeconds: 300 });
  await mockQuotes(page, fixture);
  await page.goto("/radar-arbitraje");
  await expect(page.getByTestId("arbitrage-provider-brubank-ultra-usd_bank")).toContainText(/Desactualizada|Stale/);
  await expect(page.getByText(/Actualización de precios:|Price updates:/)).toBeVisible();
  await expect(page.getByText(/Cobertura temporalmente incompleta|Coverage is temporarily incomplete/)).toHaveCount(0);
  await expect(page.getByTestId("arbitrage-matrix")).not.toContainText("Brubank Ultra");
});

test("separates assets, shows both user-side prices and constrains routes", async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on("console", (message) => { if (message.type() === "error") consoleErrors.push(message.text()); });
  await mockQuotes(page);
  await page.goto("/radar-arbitraje");

  await expect(page.getByRole("heading", { name: /Radar de Arbitraje|Arbitrage Radar/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Radar de Arbitraje|Arbitrage Radar/ })).toHaveAttribute("href", "/radar-arbitraje");
  await expect(page.getByTestId("arbitrage-quote-cards")).toContainText("Plus");
  await expect(page.getByTestId("arbitrage-quote-cards")).toContainText("Banco Nación");
  await expect(page.getByTestId("arbitrage-quote-cards")).toContainText(/Comprás USD a|You buy USD at/);
  await expect(page.getByTestId("arbitrage-quote-cards")).toContainText(/Vendés USD a|You sell USD at/);
  await expect(page.getByTestId("arbitrage-quote-cards")).toContainText("Fiwind");
  await expect(page.getByTestId("arbitrage-quote-cards")).toContainText(/Solo para clientes Ultra/);
  await expect(page.getByTestId("arbitrage-quote-cards")).toContainText(/USD → USDT → ARS/);
  await expect(page.getByTestId("arbitrage-quote-cards")).toContainText(/CMA check|Consulta CMA/);
  await expect(page.getByTestId("arbitrage-quote-cards")).not.toContainText(/Source time unavailable|Fuente sin hora propia/);
  await expect(page.getByTestId("best-arbitrage-opportunity")).toContainText(/Possible gross difference|Posible diferencia bruta/);
  const brubankRoute = page.getByTestId("arbitrage-matrix").locator("article").filter({ hasText: "Brubank Ultra → Fiwind" });
  await expect(brubankRoute).toContainText(/Possible gross difference|Posible diferencia bruta/);
  await expect(brubankRoute).not.toContainText(/Route not operable|Ruta no operable/);
  await expect(page.getByTestId("arbitrage-matrix")).not.toContainText(/Unverifiable freshness|Frescura no verificable/);
  await page.getByTestId("best-arbitrage-opportunity").getByRole("button", { name: /Create difference alert|Crear alerta por diferencia/ }).click();
  await expect(page.getByRole("dialog")).toContainText(/Alertarme por diferencia de cotización|Alert me about a quote difference/);
  await expect(page.getByRole("dialog")).not.toContainText(/Monto monitoreado|Monitored amount/);
  await expect(page.getByRole("dialog").getByLabel(/Diferencia mínima|Minimum difference/)).toHaveValue("5");
  await page.getByRole("button", { name: /Cancel|Cancelar/ }).click();
  await expect(page.getByTestId("arbitrage-matrix")).toContainText(/USD bancario|bank USD/i);
  await expect(page.getByTestId("arbitrage-calculator")).toContainText(/Calculadora|calculator/i);
  await expect(page.getByTestId("arbitrage-source-status")).toContainText("Fiwind");
  await expect(page.getByTestId("arbitrage-source-status")).toContainText(/Brubank Ultra/);
  await expect(page.getByTestId("usd-crypto-circuit-monitor")).toHaveCount(0);
  await page.getByRole("button", { name: /Dólar MEP/ }).click();
  await expect(page.getByTestId("arbitrage-quote-cards")).toContainText("Cocos");
  await expect(page.getByTestId("arbitrage-quote-cards")).toContainText("Fiwind");
  await expect(page.getByTestId("arbitrage-quote-cards")).not.toContainText("Banco Nación");
  await expect(page.getByTestId("mep-provider-coverage")).toContainText("Mercado Pago");
  await expect(page.getByTestId("mep-provider-coverage")).toContainText(/También disponible|Also available/);
  await expect(page.getByTestId("best-arbitrage-opportunity").getByRole("button", { name: /Create difference alert|Crear alerta por diferencia/ })).toHaveCount(0);
  await page.getByRole("button", { name: /USD.*(?:cripto|crypto).*ARS/i }).click();
  await expect(page.getByTestId("usd-crypto-circuit-monitor")).toContainText(/USD bancario.*stablecoin.*pesos|Bank USD.*stablecoin.*pesos/i);
  await expect(page.getByTestId("usd-crypto-circuit-monitor")).toContainText(/Fiwind/);
  await expect(page.getByTestId("usd-crypto-circuit-monitor")).toContainText(/ganancia neta|net profit/i);

  await page.getByRole("button", { name: /USDT/ }).click();
  await expect(page.getByTestId("arbitrage-quote-cards")).toContainText("Fiwind");
  await expect(page.getByTestId("arbitrage-quote-cards")).not.toContainText("Plus");
  await expect(page.getByTestId("arbitrage-quote-cards")).toContainText(/Volume|Volumen/);
  await expect(page.getByTestId("arbitrage-quote-cards")).toContainText(/Informational reference|Referencia informativa/);
  await expect(page.getByTestId("arbitrage-matrix")).toContainText("USDT");

  await page.getByRole("button", { name: /USD bancario|Bank USD/ }).click();
  await page.getByRole("button", { name: /Verified source time|Hora fuente verificada/ }).click();
  await expect(page.getByTestId("arbitrage-quote-cards")).not.toContainText("Fiwind");
  await expect(page.getByTestId("arbitrage-quote-cards")).not.toContainText("Banco Hipotecario");
  await page.getByRole("button", { name: /All|Todas/ }).click();
  const calculator = page.getByTestId("arbitrage-calculator");
  await calculator.getByLabel(/Origin provider|Proveedor de origen/).selectOption("plus-usd");
  await calculator.getByLabel(/Destination provider|Proveedor de destino/).selectOption("bna-usd");
  await calculator.getByLabel(/Amount in USD|Monto en USD/).fill("2000");
  await expect(calculator).toContainText(/10[,.]000/);
  await calculator.getByRole("button", { name: /Monitor this route|Monitorear esta ruta/ }).click();
  await expect(page.getByRole("dialog")).toContainText(/Alertarme por diferencia de cotización|Alert me about a quote difference/);
  await expect(page.getByRole("dialog")).toContainText(/diferencia por USD|per-USD difference/i);
  await expect(page.getByRole("dialog")).not.toContainText(/Monto monitoreado|Monitored amount/);
  await page.getByRole("button", { name: /Cancel|Cancelar/ }).click();

  await page.getByRole("button", { name: /USDT/ }).click();
  await page.getByRole("button", { name: /Verified source time|Hora fuente verificada/ }).click();
  await expect(page.getByTestId("arbitrage-quote-cards")).not.toContainText("Satoshi Tango");
  await expect(page.getByTestId("arbitrage-quote-cards")).toContainText("Fiwind");
  expect(consoleErrors).toEqual([]);
});

test("keeps the negative Plus and BNA comparison unprofitable", async ({ page }) => {
  await mockQuotes(page, response({ negative: true }));
  await page.goto("/radar-arbitraje");
  await expect(page.getByTestId("best-arbitrage-opportunity")).toContainText(/No verified opportunities|Sin oportunidades verificadas/);
  const calculator = page.getByTestId("arbitrage-calculator");
  await calculator.getByLabel(/Origin provider|Proveedor de origen/).selectOption("plus-usd");
  await calculator.getByLabel(/Destination provider|Proveedor de destino/).selectOption("bna-usd");
  await calculator.getByLabel(/Amount in USD|Monto en USD/).fill("1");
  await expect(calculator).toContainText(/-.*17[,.]08/);
});

test("is responsive without page overflow and supports dark and light modes", async ({ page }) => {
  await mockQuotes(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/radar-arbitraje");
  await expect(page.getByRole("heading", { name: /Radar de Arbitraje|Arbitrage Radar/ })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)).toBeTruthy();

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.getByRole("button", { name: /Light|Claro/, exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByRole("button", { name: /Dark|Oscuro/, exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});
