import { monthOf } from '../spending/analysis';
import type { Entry } from './compute';

/** De dónde viene el pago: se repite, es de tarjeta (sugerido) o solo fue este mes. */
export type SimOrigin = 'repeats' | 'card' | 'once';

export interface SimRow {
  key: string;
  description: string;
  amountMinor: number;
  currency: string;
  dueDate: string;
  origin: SimOrigin;
}

/**
 * Base del simulador: todos los pagos (no cobros) del mes, hechos o pendientes, menos los cancelados.
 * `repeating` dice qué registros guardados pertenecen a una serie.
 */
export function simulationRows(entries: Entry[], month: string, repeating: Set<string>): SimRow[] {
  return entries
    .filter((e) => e.kind === 'payable' && e.status !== 'cancelled' && monthOf(e.dueDate) === month)
    .map((e) => ({
      key: e.key,
      description: e.description,
      amountMinor: e.amountMinor,
      currency: e.currency,
      dueDate: e.dueDate,
      origin: e.suggested ? 'card' : e.projected || repeating.has(e.key) ? 'repeats' : 'once',
    }) satisfies SimRow)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.description.localeCompare(b.description));
}

export interface SimTotal {
  currency: string;
  originalMinor: number;
  simulatedMinor: number;
}

/** Totales por moneda (nunca se mezclan). `simulatedMinor` null = el pago se quitó de la simulación. */
export function simulationTotals(rows: { currency: string; amountMinor: number; simulatedMinor: number | null }[]): SimTotal[] {
  const byCurrency = new Map<string, SimTotal>();
  for (const row of rows) {
    const total = byCurrency.get(row.currency) ?? { currency: row.currency, originalMinor: 0, simulatedMinor: 0 };
    total.originalMinor += row.amountMinor;
    total.simulatedMinor += row.simulatedMinor ?? 0;
    byCurrency.set(row.currency, total);
  }
  return [...byCurrency.values()];
}
