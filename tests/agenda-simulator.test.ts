import { describe, expect, it } from 'vitest';
import type { Entry } from '../src/lib/agenda/compute';
import { simulationRows, simulationTotals } from '../src/lib/agenda/simulator';

const e = (key: string, kind: Entry['kind'], amountMinor: number, dueDate: string, extra: Partial<Entry> = {}): Entry => ({
  key, kind, description: key, amountMinor, currency: 'MXN', dueDate, status: 'pending', suggested: false, ...extra,
});

describe('simulationRows', () => {
  it('toma los pagos del mes (hechos o pendientes), sin cobros, cancelados ni otros meses, y marca su origen', () => {
    const rows = simulationRows(
      [
        e('renta', 'payable', 8_500_00, '2026-12-05', { status: 'done' }),
        e('yuri', 'payable', 500_00, '2026-12-01'),
        e('proj:yuri:2026-12-08', 'payable', 500_00, '2026-12-08', { projected: true }),
        e('tarjeta', 'payable', 3_000_00, '2026-12-20', { suggested: true }),
        e('quincena', 'receivable', 15_000_00, '2026-12-15'),
        e('gym', 'payable', 700_00, '2026-12-10', { status: 'cancelled' }),
        e('atrasado', 'payable', 100_00, '2026-11-28'),
      ],
      '2026-12',
      new Set(['yuri']),
    );
    expect(rows.map((r) => [r.key, r.origin])).toEqual([
      ['yuri', 'repeats'],
      ['renta', 'once'],
      ['proj:yuri:2026-12-08', 'repeats'],
      ['tarjeta', 'card'],
    ]);
  });
});

describe('simulationTotals', () => {
  it('suma original y simulado por moneda; un pago quitado no cuenta en lo simulado', () => {
    expect(
      simulationTotals([
        { currency: 'MXN', amountMinor: 1_000_00, simulatedMinor: 600_00 },
        { currency: 'MXN', amountMinor: 500_00, simulatedMinor: null },
        { currency: 'USD', amountMinor: 20_00, simulatedMinor: 20_00 },
      ]),
    ).toEqual([
      { currency: 'MXN', originalMinor: 1_500_00, simulatedMinor: 600_00 },
      { currency: 'USD', originalMinor: 20_00, simulatedMinor: 20_00 },
    ]);
  });
});
