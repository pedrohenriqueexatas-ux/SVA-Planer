/**
 * Motor de cálculo de cenários tributários (portado de index_calc.html).
 * Usa decimal.js para precisão.
 */

import Decimal from 'decimal.js';
import type { TaxInputs, TaxProduct, TaxMemory, TaxScenarioResult, TaxPartilha, TaxFaixa } from './types';
import {
  TABELAS_SIMPLES,
  ALIQ_IRPJ,
  ALIQ_CSLL,
  ALIQ_ADIC_IRPJ,
  ALIQ_PIS,
  ALIQ_COFINS,
  LIMITE_BASE_MENSAL_ADICIONAL,
  BASE_SERVICOS,
  BASE_LIVROS,
  BASE_CSLL_LIVROS,
  DEFAULT_ICMS_FORA,
  LIMITE_RBT12_ICMS_FORA,
  LIMITE_RBT12_SIMPLES_MAX,
  ALIQ_PIS_NC,
  ALIQ_COFINS_NC,
  NOMES_CENARIOS,
} from './constants';

Decimal.set({ precision: 28, rounding: Decimal.ROUND_HALF_UP });

function round2(x: Decimal.Value): number {
  return new Decimal(x).toDP(2, Decimal.ROUND_HALF_UP).toNumber();
}

function getReceitasFromProdutos(produtos: TaxProduct[]): {
  total: Decimal;
  livros: Decimal;
  jornais: Decimal;
  streaming: Decimal;
  scm: Decimal;
} {
  const sum = {
    total: new Decimal(0),
    livros: new Decimal(0),
    jornais: new Decimal(0),
    streaming: new Decimal(0),
    scm: new Decimal(0),
  };
  produtos.forEach((p) => {
    const rec = (p.receita ?? p.preco * p.clientes) || 0;
    const r = new Decimal(rec);
    sum.total = sum.total.plus(r);
    switch (p.tipo) {
      case 'LIVROS':
        sum.livros = sum.livros.plus(r);
        break;
      case 'JORNAIS':
        sum.jornais = sum.jornais.plus(r);
        break;
      case 'STREAMING':
        sum.streaming = sum.streaming.plus(r);
        break;
      case 'SCM':
        sum.scm = sum.scm.plus(r);
        break;
    }
  });
  return sum;
}

function localizarFaixa(rbt12: Decimal, faixas: TaxFaixa[]): TaxFaixa {
  for (let i = 0; i < faixas.length; i++) {
    if (rbt12.lte(faixas[i].rbt12Max)) return faixas[i];
  }
  return faixas[faixas.length - 1];
}

function aliquotaEfetiva(rbt12: Decimal, faixa: TaxFaixa): Decimal {
  if (rbt12.isZero() || rbt12.isNaN()) return new Decimal(0);
  const num = rbt12.times(faixa.aliquotaNominal).minus(new Decimal(faixa.parcelaDeduzir));
  return num.div(rbt12);
}

function simplesParcela(
  R: Decimal,
  AE: Decimal,
  part: TaxPartilha
): Record<string, Decimal> {
  const entries = Object.entries(part).map(([k, v]) => [
    k,
    R.times(AE).times(new Decimal(v ?? 0)),
  ]);
  return Object.fromEntries(entries) as Record<string, Decimal>;
}

function soma(o: Record<string, Decimal>): Decimal {
  return Object.values(o).reduce((a, b) => a.plus(b), new Decimal(0));
}

function toNumObj(o: Record<string, Decimal>): Record<string, number> {
  return Object.fromEntries(
    Object.entries(o).map(([k, v]) => [k, round2(v)])
  );
}

export function calculateTaxScenarios(inputs: TaxInputs): TaxScenarioResult {
  const {
    usarProdutos,
    produtos,
    receitaMensal,
    rbt12: rbt12Input,
    valorFolha,
    aliqInss,
    aliqIcmsFora,
    aliqIBS: aliqIBSNum,
    aliqCBS: aliqCBSNum,
    comprasMensais,
    lrDeducoes,
    lrCPV,
    lrDespesasOp,
    lrOutrasRec,
    lrOutrasDesp,
  } = inputs;

  let Receita_total: Decimal;
  let R_LIVROS: Decimal;
  let R_JORNAIS: Decimal;
  let R_STREAMING: Decimal;
  let R_SCM: Decimal;

  if (usarProdutos && produtos.length > 0) {
    const s = getReceitasFromProdutos(produtos);
    Receita_total = s.total;
    R_LIVROS = s.livros;
    R_JORNAIS = s.jornais;
    R_STREAMING = s.streaming;
    R_SCM = s.scm;
  } else {
    Receita_total = new Decimal(receitaMensal || 0);
    R_LIVROS = new Decimal(0);
    R_JORNAIS = new Decimal(0);
    R_STREAMING = new Decimal(0);
    R_SCM = Receita_total;
  }

  const rbt12Preenchido = rbt12Input != null && !Number.isNaN(Number(rbt12Input));
  const RBT = rbt12Preenchido ? new Decimal(rbt12Input) : Receita_total.times(12);
  const INSS = new Decimal(valorFolha).times(new Decimal(aliqInss).div(100));

  const icmsForaVal = new Decimal(aliqIcmsFora);
  const aliqIcmsForaD = icmsForaVal.lte(0) ? new Decimal(DEFAULT_ICMS_FORA) : icmsForaVal.div(100);

  const faixa_i = localizarFaixa(RBT, TABELAS_SIMPLES.anexo1.faixas);
  const faixa_iii = localizarFaixa(RBT, TABELAS_SIMPLES.anexo3.faixas);
  const AE_I = aliquotaEfetiva(RBT, faixa_i);
  const AE_III = aliquotaEfetiva(RBT, faixa_iii);
  const partI = faixa_i.partilha!;
  const partIII = faixa_iii.partilha!;
  const percICMS_I = partI.ICMS ?? 0;
  const percISS_III = partIII.ISS ?? 0;

  const LIM_ADD = new Decimal(LIMITE_BASE_MENSAL_ADICIONAL);
  const ALIQ_IRPJ_D = new Decimal(ALIQ_IRPJ);
  const ALIQ_CSLL_D = new Decimal(ALIQ_CSLL);
  const ALIQ_ADIC_D = new Decimal(ALIQ_ADIC_IRPJ);
  const ALIQ_PIS_D = new Decimal(ALIQ_PIS);
  const ALIQ_COFINS_D = new Decimal(ALIQ_COFINS);
  const ALIQ_PIS_NC_D = new Decimal(ALIQ_PIS_NC);
  const ALIQ_COFINS_NC_D = new Decimal(ALIQ_COFINS_NC);
  const BASE_SERV = new Decimal(BASE_SERVICOS);

  const toNumObj = (o: Record<string, Decimal.Value>): Record<string, number> =>
    Object.fromEntries(Object.entries(o).map(([k, v]) => [k, round2(new Decimal(v))]));

  const memoriaDetalhes: Record<string, { valor: number; detalhamento: Record<string, number>; entradas: Record<string, unknown> }> = {};
  const resultado: Record<string, number> = {};
  const scenarioToMemoria: Record<string, string> = {};

  const entradas: Record<string, unknown> = {
    usarProdutos,
    receita_base: Receita_total.toFixed(2),
    rbt12: RBT.toFixed(2),
    livros: R_LIVROS.toFixed(2),
    jornais: R_JORNAIS.toFixed(2),
    streaming: R_STREAMING.toFixed(2),
    scm: R_SCM.toFixed(2),
    aliqIcmsFora,
    valorFolha,
    aliqInss,
  };

  const memoria: TaxMemory = {
    entradas: {
      usarProdutos,
      receita_base: Receita_total.toFixed(2),
      rbt12: RBT.toFixed(2),
      decomposicao: {
        livros: R_LIVROS.toFixed(2),
        jornais: R_JORNAIS.toFixed(2),
        streaming: R_STREAMING.toFixed(2),
        scm: R_SCM.toFixed(2),
      },
    },
    memoriaDetalhes,
  };

  const setCenario = (name: string, valor: number, detalhamento: Record<string, number>) => {
    memoriaDetalhes[name] = { valor, detalhamento, entradas };
    resultado[name] = valor;
    scenarioToMemoria[name] = name;
  };

  // --- I: Simples, Anexo III (ISS->ICMS) ---
  const DAS_III = Receita_total.times(AE_III);
  const ISS_parcela = Receita_total.times(AE_III).times(percISS_III);
  const ICMS_true = Receita_total.times(AE_I).times(percICMS_I);
  const C1_total = DAS_III.minus(ISS_parcela).plus(ICMS_true);
  const compDAS_III: Record<string, Decimal> = {
    IRPJ: DAS_III.times(partIII.IRPJ ?? 0),
    CSLL: DAS_III.times(partIII.CSLL ?? 0),
    PIS: DAS_III.times(partIII.PIS ?? 0),
    Cofins: DAS_III.times(partIII.Cofins ?? 0),
    CPP: DAS_III.times(partIII.CPP ?? 0),
  };
  setCenario(NOMES_CENARIOS[0], round2(C1_total), toNumObj({ ...compDAS_III, ISS: new Decimal(0), ICMS: ICMS_true }));

  // --- II: Simples Nacional Ação Judicial ---
  const C2_total = DAS_III.minus(ISS_parcela);
  setCenario(NOMES_CENARIOS[1], round2(C2_total), toNumObj({ ...compDAS_III, ISS: new Decimal(0), ICMS: new Decimal(0) }));

  // --- III: Simples Nacional Segregação ---
  const AE_I_sem_ICMS = AE_I.times(1 - percICMS_I);
  const AE_III_sem_ISS = AE_III.times(1 - percISS_III);
  const Valor_LIVROS = R_LIVROS.times(AE_I_sem_ICMS);
  const Valor_JORNAIS = R_JORNAIS.times(AE_I_sem_ICMS);
  const Valor_STREAMING = R_STREAMING.times(AE_III_sem_ISS);
  const DAS_SCM = R_SCM.times(AE_III);
  const ISS_SCM = R_SCM.times(AE_III).times(percISS_III);
  const ICMS_SCM = R_SCM.times(AE_I).times(percICMS_I);
  const Valor_SCM_III = DAS_SCM.minus(ISS_SCM).plus(ICMS_SCM);
  const C3_total = Valor_LIVROS.plus(Valor_JORNAIS).plus(Valor_STREAMING).plus(Valor_SCM_III);
  setCenario(NOMES_CENARIOS[2], round2(C3_total), toNumObj({ Valor_LIVROS, Valor_JORNAIS, Valor_STREAMING, Valor_SCM: Valor_SCM_III }));

  // --- IV: Simples Nacional (Ação + Segregação) ---
  const Valor_SCM_IV = DAS_SCM.minus(ISS_SCM);
  const C4_total = Valor_LIVROS.plus(Valor_JORNAIS).plus(Valor_STREAMING).plus(Valor_SCM_IV);
  setCenario(NOMES_CENARIOS[3], round2(C4_total), toNumObj({ Valor_LIVROS, Valor_JORNAIS, Valor_STREAMING, Valor_SCM: Valor_SCM_IV }));

  // --- V: Lucro Presumido ---
  const C5_ICMS = Receita_total.times(aliqIcmsForaD);
  const C5_PIS = Receita_total.times(ALIQ_PIS_D);
  const C5_COFINS = Receita_total.times(ALIQ_COFINS_D);
  const basePresumido = Receita_total.times(BASE_SERV);
  const C5_IRPJ = basePresumido.times(ALIQ_IRPJ_D);
  const C5_CSLL = basePresumido.times(ALIQ_CSLL_D);
  const C5_Adicional = basePresumido.gt(LIM_ADD) ? basePresumido.minus(LIM_ADD).times(ALIQ_ADIC_D) : new Decimal(0);
  const C5_total = C5_ICMS.plus(C5_PIS).plus(C5_COFINS).plus(C5_IRPJ).plus(C5_CSLL).plus(C5_Adicional).plus(INSS);
  setCenario(NOMES_CENARIOS[4], round2(C5_total), toNumObj({ ICMS: C5_ICMS, PIS: C5_PIS, COFINS: C5_COFINS, IRPJ: C5_IRPJ.plus(C5_Adicional), CSLL: C5_CSLL, INSS }));

  // --- VI: Lucro Presumido Ação Judicial ---
  const C6_total = C5_PIS.plus(C5_COFINS).plus(C5_IRPJ).plus(C5_CSLL).plus(C5_Adicional).plus(INSS);
  setCenario(NOMES_CENARIOS[5], round2(C6_total), toNumObj({ ICMS: new Decimal(0), PIS: C5_PIS, COFINS: C5_COFINS, IRPJ: C5_IRPJ.plus(C5_Adicional), CSLL: C5_CSLL, INSS }));

  // --- VII: Lucro Presumido Segregação ---
  const irpj_livros = R_LIVROS.times(0.08).times(ALIQ_IRPJ_D);
  const csll_livros = R_LIVROS.times(0.12).times(ALIQ_CSLL_D);
  const irpj_jornais = R_JORNAIS.times(0.08).times(ALIQ_IRPJ_D);
  const csll_jornais = R_JORNAIS.times(0.12).times(ALIQ_CSLL_D);
  const pis_jornais = R_JORNAIS.times(ALIQ_PIS_D);
  const cofins_jornais = R_JORNAIS.times(ALIQ_COFINS_D);
  const irpj_streaming = R_STREAMING.times(0.32).times(ALIQ_IRPJ_D);
  const csll_streaming = R_STREAMING.times(0.32).times(ALIQ_CSLL_D);
  const pis_streaming = R_STREAMING.times(ALIQ_PIS_D);
  const cofins_streaming = R_STREAMING.times(ALIQ_COFINS_D);
  const icms_scm_vii = R_SCM.times(aliqIcmsForaD);
  const pis_scm = R_SCM.times(ALIQ_PIS_D);
  const cofins_scm = R_SCM.times(ALIQ_COFINS_D);
  const irpj_scm = R_SCM.times(0.32).times(ALIQ_IRPJ_D);
  const csll_scm = R_SCM.times(0.32).times(ALIQ_CSLL_D);
  const base_comercio = R_LIVROS.plus(R_JORNAIS).times(0.08);
  const base_servico = R_STREAMING.plus(R_SCM).times(0.32);
  const Adicional_VII = base_comercio.plus(base_servico).gt(LIM_ADD) ? base_comercio.plus(base_servico).minus(LIM_ADD).times(ALIQ_ADIC_D) : new Decimal(0);
  const C7_total = irpj_livros.plus(csll_livros).plus(irpj_jornais).plus(csll_jornais).plus(pis_jornais).plus(cofins_jornais)
    .plus(irpj_streaming).plus(csll_streaming).plus(pis_streaming).plus(cofins_streaming)
    .plus(icms_scm_vii).plus(pis_scm).plus(cofins_scm).plus(irpj_scm).plus(csll_scm).plus(Adicional_VII).plus(INSS);
  setCenario(NOMES_CENARIOS[6], round2(C7_total), toNumObj({
    IRPJ: irpj_livros.plus(irpj_jornais).plus(irpj_streaming).plus(irpj_scm).plus(Adicional_VII),
    CSLL: csll_livros.plus(csll_jornais).plus(csll_streaming).plus(csll_scm),
    PIS: pis_jornais.plus(pis_streaming).plus(pis_scm),
    COFINS: cofins_jornais.plus(cofins_streaming).plus(cofins_scm),
    ICMS: icms_scm_vii,
    INSS,
  }));

  // --- VIII: Lucro Presumido (Ação + Segregação) ---
  const C8_total = irpj_livros.plus(csll_livros).plus(irpj_jornais).plus(csll_jornais).plus(pis_jornais).plus(cofins_jornais)
    .plus(irpj_streaming).plus(csll_streaming).plus(pis_streaming).plus(cofins_streaming)
    .plus(pis_scm).plus(cofins_scm).plus(irpj_scm).plus(csll_scm).plus(Adicional_VII).plus(INSS);
  setCenario(NOMES_CENARIOS[7], round2(C8_total), toNumObj({
    IRPJ: irpj_livros.plus(irpj_jornais).plus(irpj_streaming).plus(irpj_scm).plus(Adicional_VII),
    CSLL: csll_livros.plus(csll_jornais).plus(csll_streaming).plus(csll_scm),
    PIS: pis_jornais.plus(pis_streaming).plus(pis_scm),
    COFINS: cofins_jornais.plus(cofins_streaming).plus(cofins_scm),
    ICMS: new Decimal(0),
    INSS,
  }));

  // Cenários IX e X: IBS/CBS — Receita_base_reforma = Receita_total, BaseCredito = comprasMensais (default 4000)
  const aliqIBS = new Decimal(Number(aliqIBSNum) || 17.5).div(100);
  const aliqCBS = new Decimal(Number(aliqCBSNum) || 8.5).div(100);
  const comprasNum = Number(comprasMensais);
  let BaseCreditoVal = comprasNum > 0 && !Number.isNaN(comprasNum) ? comprasNum : 4000;
  const receitaNum = Receita_total.toNumber();
  if (receitaNum > 0 && BaseCreditoVal >= receitaNum) BaseCreditoVal = 4000;
  const Receita_base_reforma = Receita_total;
  const comprasReforma = new Decimal(BaseCreditoVal);
  const DebitoIBS = Receita_base_reforma.times(aliqIBS);
  const CreditoIBS = comprasReforma.times(aliqIBS);
  const IBS_devido = Decimal.max(DebitoIBS.minus(CreditoIBS), 0);
  const DebitoCBS = Receita_base_reforma.times(aliqCBS);
  const CreditoCBS = comprasReforma.times(aliqCBS);
  const CBS_devido = Decimal.max(DebitoCBS.minus(CreditoCBS), 0);

  // --- IX: Reforma Tributária ---
  const C9_total = IBS_devido.plus(CBS_devido).plus(C5_IRPJ).plus(C5_CSLL).plus(C5_Adicional).plus(INSS);
  setCenario(NOMES_CENARIOS[8], round2(C9_total), toNumObj({ IBS: IBS_devido, CBS: CBS_devido, IRPJ: C5_IRPJ.plus(C5_Adicional), CSLL: C5_CSLL, INSS }));

  // --- X: Reforma Tributária sem SVA ---
  const irpj_total_vii = irpj_livros.plus(irpj_jornais).plus(irpj_streaming).plus(irpj_scm).plus(Adicional_VII);
  const csll_total_vii = csll_livros.plus(csll_jornais).plus(csll_streaming).plus(csll_scm);
  const C10_total = IBS_devido.plus(CBS_devido).plus(irpj_total_vii).plus(csll_total_vii).plus(INSS);
  setCenario(NOMES_CENARIOS[9], round2(C10_total), toNumObj({ IBS: IBS_devido, CBS: CBS_devido, IRPJ: irpj_total_vii, CSLL: csll_total_vii, INSS }));

  const lrDeducoesD = new Decimal(lrDeducoes);
  const lrCPVD = new Decimal(lrCPV);
  const lrDespesasOpD = new Decimal(lrDespesasOp);
  const lrOutRecD = new Decimal(lrOutrasRec);
  const lrOutDespD = new Decimal(lrOutrasDesp);

  // --- XI: Lucro Real ---
  const ICMS_total_XI = Receita_total.times(aliqIcmsForaD);
  const PIS_total_XI = Receita_total.times(ALIQ_PIS_D);
  const COFINS_total_XI = Receita_total.times(ALIQ_COFINS_D);
  const Lucro_Liquido_XI = Receita_total
    .minus(ICMS_total_XI).minus(PIS_total_XI).minus(COFINS_total_XI)
    .minus(lrDeducoesD).minus(lrCPVD).minus(lrDespesasOpD).minus(lrOutDespD).minus(INSS)
    .plus(lrOutRecD);
  const LL_pos_XI = Decimal.max(Lucro_Liquido_XI, 0);
  const IRPJ_XI = LL_pos_XI.times(ALIQ_IRPJ_D);
  const CSLL_XI = LL_pos_XI.times(ALIQ_CSLL_D);
  const Adicional_XI = LL_pos_XI.gt(LIM_ADD) ? LL_pos_XI.minus(LIM_ADD).times(ALIQ_ADIC_D) : new Decimal(0);
  const C11_total = ICMS_total_XI.plus(PIS_total_XI).plus(COFINS_total_XI).plus(INSS).plus(IRPJ_XI).plus(CSLL_XI).plus(Adicional_XI);
  setCenario(NOMES_CENARIOS[10], round2(C11_total), toNumObj({ ICMS: ICMS_total_XI, PIS: PIS_total_XI, COFINS: COFINS_total_XI, INSS, IRPJ: IRPJ_XI.plus(Adicional_XI), CSLL: CSLL_XI }));

  // --- XII: Lucro Real Ação Judicial (ICMS imune: base do lucro sem subtrair ICMS) ---
  const ICMS_total_XII = new Decimal(0);
  const Lucro_Liquido_XII = Receita_total
    .minus(PIS_total_XI).minus(COFINS_total_XI)
    .minus(lrDeducoesD).minus(lrCPVD).minus(lrDespesasOpD).minus(lrOutDespD).minus(INSS)
    .plus(lrOutRecD);
  const LL_pos_XII = Decimal.max(Lucro_Liquido_XII, 0);
  const IRPJ_XII = LL_pos_XII.times(ALIQ_IRPJ_D);
  const CSLL_XII = LL_pos_XII.times(ALIQ_CSLL_D);
  const Adicional_XII = LL_pos_XII.gt(LIM_ADD) ? LL_pos_XII.minus(LIM_ADD).times(ALIQ_ADIC_D) : new Decimal(0);
  const C12_total = PIS_total_XI.plus(COFINS_total_XI).plus(INSS).plus(IRPJ_XII).plus(CSLL_XII).plus(Adicional_XII);
  setCenario(NOMES_CENARIOS[11], round2(C12_total), toNumObj({ ICMS: ICMS_total_XII, PIS: PIS_total_XI, COFINS: COFINS_total_XI, INSS, IRPJ: IRPJ_XII.plus(Adicional_XII), CSLL: CSLL_XII }));

  // --- XIII: Lucro Real Segregação ---
  const despRateadaStreaming = lrDespesasOpD.times(R_STREAMING).div(Receita_total.isZero() ? 1 : Receita_total);
  const despRateadaSCM = lrDespesasOpD.times(R_SCM).div(Receita_total.isZero() ? 1 : Receita_total);
  const Base_PISCOF_streaming = Decimal.max(R_STREAMING.minus(despRateadaStreaming), 0);
  const PIS_streaming = Base_PISCOF_streaming.times(ALIQ_PIS_NC_D);
  const COFINS_streaming = Base_PISCOF_streaming.times(ALIQ_COFINS_NC_D);
  const ICMS_scm_xiii = R_SCM.times(aliqIcmsForaD);
  const Base_PISCOF_scm = Decimal.max(R_SCM.minus(ICMS_scm_xiii).minus(despRateadaSCM), 0);
  const PIS_scm_lr = Base_PISCOF_scm.times(ALIQ_PIS_NC_D);
  const COFINS_scm_lr = Base_PISCOF_scm.times(ALIQ_COFINS_NC_D);
  const PIS_jornais_lr = R_JORNAIS.times(ALIQ_PIS_D);
  const COFINS_jornais_lr = R_JORNAIS.times(ALIQ_COFINS_D);
  const ICMS_total_XIII = ICMS_scm_xiii;
  const PIS_total_XIII = PIS_streaming.plus(PIS_scm_lr).plus(PIS_jornais_lr);
  const COFINS_total_XIII = COFINS_streaming.plus(COFINS_scm_lr).plus(COFINS_jornais_lr);
  const Lucro_Liquido_XIII = Receita_total
    .minus(ICMS_total_XIII).minus(PIS_total_XIII).minus(COFINS_total_XIII)
    .minus(lrDeducoesD).minus(lrCPVD).minus(lrDespesasOpD).minus(lrOutDespD).minus(INSS)
    .plus(lrOutRecD);
  const LL_pos_XIII = Decimal.max(Lucro_Liquido_XIII, 0);
  const IRPJ_XIII = LL_pos_XIII.times(ALIQ_IRPJ_D);
  const CSLL_XIII = LL_pos_XIII.times(ALIQ_CSLL_D);
  const Adicional_XIII = LL_pos_XIII.gt(LIM_ADD) ? LL_pos_XIII.minus(LIM_ADD).times(ALIQ_ADIC_D) : new Decimal(0);
  const C13_total = ICMS_total_XIII.plus(PIS_total_XIII).plus(COFINS_total_XIII).plus(INSS).plus(IRPJ_XIII).plus(CSLL_XIII).plus(Adicional_XIII);
  setCenario(NOMES_CENARIOS[12], round2(C13_total), toNumObj({ ICMS: ICMS_total_XIII, PIS: PIS_total_XIII, COFINS: COFINS_total_XIII, INSS, IRPJ: IRPJ_XIII.plus(Adicional_XIII), CSLL: CSLL_XIII }));

  // --- XIV: Lucro Real (Ação + Segregação) ---
  const Base_PISCOF_scm_xiv = Decimal.max(R_SCM.minus(despRateadaSCM), 0);
  const PIS_scm_xiv = Base_PISCOF_scm_xiv.times(ALIQ_PIS_NC_D);
  const COFINS_scm_xiv = Base_PISCOF_scm_xiv.times(ALIQ_COFINS_NC_D);
  const PIS_total_XIV = PIS_streaming.plus(PIS_scm_xiv).plus(PIS_jornais_lr);
  const COFINS_total_XIV = COFINS_streaming.plus(COFINS_scm_xiv).plus(COFINS_jornais_lr);
  const Lucro_Liquido_XIV = Receita_total
    .minus(PIS_total_XIV).minus(COFINS_total_XIV)
    .minus(lrDeducoesD).minus(lrCPVD).minus(lrDespesasOpD).minus(lrOutDespD).minus(INSS)
    .plus(lrOutRecD);
  const LL_pos_XIV = Decimal.max(Lucro_Liquido_XIV, 0);
  const IRPJ_XIV = LL_pos_XIV.times(ALIQ_IRPJ_D);
  const CSLL_XIV = LL_pos_XIV.times(ALIQ_CSLL_D);
  const Adicional_XIV = LL_pos_XIV.gt(LIM_ADD) ? LL_pos_XIV.minus(LIM_ADD).times(ALIQ_ADIC_D) : new Decimal(0);
  const C14_total = PIS_total_XIV.plus(COFINS_total_XIV).plus(INSS).plus(IRPJ_XIV).plus(CSLL_XIV).plus(Adicional_XIV);
  setCenario(NOMES_CENARIOS[13], round2(C14_total), toNumObj({ ICMS: new Decimal(0), PIS: PIS_total_XIV, COFINS: COFINS_total_XIV, INSS, IRPJ: IRPJ_XIV.plus(Adicional_XIV), CSLL: CSLL_XIV }));

  const ultrapassa36 = RBT.gt(LIMITE_RBT12_ICMS_FORA);
  const ultrapassa48 = RBT.gt(LIMITE_RBT12_SIMPLES_MAX);

  return {
    resultado,
    memoria,
    flags: { ultrapassa36, ultrapassa48 },
    scenarioToMemoria,
  };
}
