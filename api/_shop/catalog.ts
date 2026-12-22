import type { MirzaClient, MirzaPanel, MirzaProduct } from './mirza.js';

// Products are defined per customer type in the bot; 'f' is a normal customer.
const RETAIL = 'f';
const ALL_LOCATIONS = '/all';
/** Zarinpal refuses smaller payments. */
const MIN_PRICE_TOMAN = 1000;
const CACHE_MS = 60_000;

export interface Location {
  code: string;
  name: string;
  /** The bot's own renewal switch for this location. */
  renewable: boolean;
}

export interface Product {
  code: string;
  name: string;
  category: string | null;
  note: string | null;
  priceToman: number;
  /** 0 means unlimited. */
  volumeGb: number;
  /** 0 means unlimited. */
  days: number;
  locations: string[];
}

export interface Catalog {
  locations: Location[];
  products: Product[];
}

function hiddenPanels(product: MirzaProduct): string[] {
  try {
    const names = JSON.parse(product.hide_panel || '[]');
    return Array.isArray(names) ? names : Object.values(names);
  } catch {
    return [];
  }
}

export function buildCatalog(products: MirzaProduct[], panels: MirzaPanel[]): Catalog {
  const open = panels.filter((panel) =>
    panel.status === 'active' && panel.type !== 'Manualsale' && [RETAIL, 'all'].includes(panel.agent)
  );
  const sellable = products
    .filter((product) =>
      product.agent === RETAIL &&
      product.status_product !== 'disable' &&
      // "First purchase only" offers need the bot's own purchase flow.
      String(product.one_buy_status) !== '1' &&
      Number(product.price_product) >= MIN_PRICE_TOMAN &&
      // Newer bots can count in other units, but renewals are sent in days.
      (product.time_unit ?? 'day') === 'day'
    )
    .map((product): Product => {
      const hidden = hiddenPanels(product);
      return {
        code: product.code_product,
        name: product.name_product,
        category: product.category || null,
        note: product.note || null,
        priceToman: Math.round(Number(product.price_product)),
        volumeGb: Number(product.Volume_constraint) || 0,
        days: Number(product.Service_time) || 0,
        locations: open
          .filter((panel) =>
            [panel.name_panel, ALL_LOCATIONS].includes(product.Location) && !hidden.includes(panel.name_panel)
          )
          .map((panel) => panel.code_panel),
      };
    })
    .filter((product) => product.locations.length > 0);
  return {
    locations: open
      .filter((panel) => sellable.some((product) => product.locations.includes(panel.code_panel)))
      .map((panel) => ({
        code: panel.code_panel,
        name: panel.name_panel,
        renewable: panel.status_extend !== 'off_extend',
      })),
    products: sellable,
  };
}

export class CatalogSource {
  private cached: { at: number; catalog: Catalog } | null = null;

  constructor(private readonly mirza: MirzaClient) {}

  async get(): Promise<Catalog> {
    if (!this.cached || Date.now() - this.cached.at > CACHE_MS) {
      const [products, panels] = await Promise.all([this.mirza.products(), this.mirza.panels()]);
      this.cached = { at: Date.now(), catalog: buildCatalog(products, panels) };
    }
    return this.cached.catalog;
  }
}
