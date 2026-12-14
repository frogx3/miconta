import { formatMinor, parseMoneyInput } from '../lib/money-format';
import { simulationTotals } from '../lib/agenda/simulator';

// Simulador del próximo mes: todo pasa en la página, nada se manda al servidor.
const root = document.querySelector<HTMLElement>('#simulator');

if (root) {
  const locale = root.dataset.locale!;
  const messages = JSON.parse(root.dataset.messages!) as Record<string, string>;
  const msg = (key: string, vars: Record<string, string> = {}) => (messages[key] ?? key).replace(/\{(\w+)\}/g, (_, name: string) => vars[name] ?? '');
  const rows = [...root.querySelectorAll<HTMLElement>('.sim-row')];

  /** Monto simulado de una fila: null si se quitó; el original si lo escrito no es válido (y lo avisa). */
  function simulated(row: HTMLElement): number | null {
    const original = Number(row.dataset.original);
    const include = row.querySelector<HTMLInputElement>('[data-sim-include]')!;
    const input = row.querySelector<HTMLInputElement>('[data-sim-amount]')!;
    const error = row.querySelector<HTMLElement>('[data-sim-error]')!;
    const parsed = input.value.trim() === '' ? 0 : parseMoneyInput(input.value, locale, row.dataset.currency!);
    const valid = parsed !== null && parsed >= 0;
    error.textContent = valid ? '' : msg('validation.invalid');
    input.disabled = !include.checked;
    row.classList.toggle('is-off', !include.checked);
    row.classList.toggle('is-changed', include.checked && valid && parsed !== original);
    if (!include.checked) return null;
    return valid ? parsed : original;
  }

  function update() {
    const totals = simulationTotals(rows.map((row) => ({ currency: row.dataset.currency!, amountMinor: Number(row.dataset.original), simulatedMinor: simulated(row) })));
    for (const total of totals) {
      const box = root!.querySelector<HTMLElement>(`[data-sim-total="${total.currency}"]`);
      if (!box) continue;
      box.querySelector<HTMLElement>('[data-sim-simulated]')!.textContent = formatMinor(total.simulatedMinor, total.currency, locale);
      const diff = total.originalMinor - total.simulatedMinor;
      const saving = box.querySelector<HTMLElement>('[data-sim-saving]')!;
      saving.hidden = diff === 0;
      saving.textContent = msg(diff > 0 ? 'simulator.saving' : 'simulator.extra', { amount: formatMinor(Math.abs(diff), total.currency, locale) });
    }
  }

  root.addEventListener('input', update);
  root.addEventListener('change', update);
  root.querySelector<HTMLButtonElement>('#sim-reset')?.addEventListener('click', () => {
    for (const row of rows) {
      row.querySelector<HTMLInputElement>('[data-sim-include]')!.checked = true;
      const input = row.querySelector<HTMLInputElement>('[data-sim-amount]')!;
      input.value = input.dataset.default!;
    }
    update();
  });
  update();
}
