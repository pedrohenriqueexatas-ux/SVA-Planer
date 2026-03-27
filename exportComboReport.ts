import * as XLSX from 'xlsx';
import type { Combo, CombinationResult } from './types';

/** Formato Excel Contábil para Real brasileiro (R$ alinhado, 2 decimais). */
const FMT_BRL_CONTABIL = '_("R$"* #.##0,00_);_("R$"* \\(#.##0,00\\));_("R$"* "-"_);_(@_)';

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function applyCurrencyFormat(ws: XLSX.WorkSheet, colLetter: string, startRow: number, endRow: number): void {
  for (let r = startRow; r <= endRow; r++) {
    const ref = `${colLetter}${r}`;
    const cell = ws[ref];
    if (cell && typeof cell.v === 'number') {
      cell.z = FMT_BRL_CONTABIL;
    }
  }
}

/**
 * Gera e faz download do relatório XLSX: produtos necessários por combo e consolidado por produto.
 * Valores em R$ formatados e linha TOTAL na aba Consolidado.
 */
export function exportComboReport(combos: Combo[], results: CombinationResult[]): void {
  const rowsPorCombo: (string | number)[][] = [
    ['Plano', 'Clientes', 'Preço unit. (R$)', 'Valor total plano (R$)', 'Produto SVA', 'Preço unit. item (R$)', 'Qtd. a adquirir', 'Valor (R$)'],
  ];
  const consolidadoMap = new Map<string, { name: string; precoUnitario: number; totalUnidades: number; valorTotal: number }>();

  combos.forEach((combo) => {
    const clientes = combo.clientes ?? 0;
    const valorTotalPlano = round2(combo.totalPrice * clientes);
    const result = results.find((r) => r.comboId === combo.id);
    const selectedSVAs = result?.selectedSVAs ?? [];

    if (selectedSVAs.length === 0) {
      rowsPorCombo.push([
        combo.name,
        clientes,
        round2(combo.totalPrice),
        valorTotalPlano,
        '(nenhum produto)',
        0,
        0,
        0,
      ]);
    } else {
      selectedSVAs.forEach((sva) => {
        const qtd = clientes;
        const valor = round2(sva.currentPrice * qtd);
        rowsPorCombo.push([
          combo.name,
          clientes,
          round2(combo.totalPrice),
          valorTotalPlano,
          sva.name,
          round2(sva.currentPrice),
          qtd,
          valor,
        ]);
        const existing = consolidadoMap.get(sva.id);
        if (existing) {
          existing.totalUnidades += qtd;
          existing.valorTotal += valor;
        } else {
          consolidadoMap.set(sva.id, { name: sva.name, precoUnitario: sva.currentPrice, totalUnidades: qtd, valorTotal: valor });
        }
      });
    }
  });

  let somaValorConsolidado = 0;
  const rowsConsolidado: (string | number)[][] = [
    ['Produto SVA', 'Preço unit. (R$)', 'Total unidades', 'Valor total (R$)'],
  ];
  consolidadoMap.forEach((val) => {
    const valorArred = round2(val.valorTotal);
    somaValorConsolidado += valorArred;
    rowsConsolidado.push([val.name, round2(val.precoUnitario), val.totalUnidades, valorArred]);
  });
  rowsConsolidado.push(['TOTAL', '', '', round2(somaValorConsolidado)]);

  const wb = XLSX.utils.book_new();
  const wsPorCombo = XLSX.utils.aoa_to_sheet(rowsPorCombo);
  const wsConsolidado = XLSX.utils.aoa_to_sheet(rowsConsolidado);

  // Formato R$ na aba Por combo: C (preço unit. plano), D (valor total plano), F (preço unit. item), H (valor)
  applyCurrencyFormat(wsPorCombo, 'C', 2, rowsPorCombo.length);
  applyCurrencyFormat(wsPorCombo, 'D', 2, rowsPorCombo.length);
  applyCurrencyFormat(wsPorCombo, 'F', 2, rowsPorCombo.length);
  applyCurrencyFormat(wsPorCombo, 'H', 2, rowsPorCombo.length);

  // Formato R$ na aba Consolidado: B (preço unit.), D (valor total) incluindo linha TOTAL
  applyCurrencyFormat(wsConsolidado, 'B', 2, rowsConsolidado.length);
  applyCurrencyFormat(wsConsolidado, 'D', 2, rowsConsolidado.length);

  XLSX.utils.book_append_sheet(wb, wsPorCombo, 'Por combo');
  XLSX.utils.book_append_sheet(wb, wsConsolidado, 'Consolidado');

  const fileName = `relatorio-produtos-por-combo-${new Date().toISOString().slice(0, 10)}.xlsx`;
  XLSX.writeFile(wb, fileName);
}
