
import { SVA, Combo, SystemParams, CombinationResult, EvaluationDetail } from './types';

/**
 * Gera combinações de IDs de SVAs limitadas pelo maxLimit para garantir performance.
 * Resolve o problema de referência de objetos usando apenas identificadores.
 */
export function getPowerSetIds(svas: SVA[], maxLimit: number): string[][] {
  const activeIds = svas.filter(s => s.active).map(s => s.id);
  if (activeIds.length === 0) return [];
  
  const result: string[][] = [[]];
  for (const id of activeIds) {
    const length = result.length;
    for (let i = 0; i < length; i++) {
      const nextSubset = [...result[i], id];
      if (nextSubset.length <= maxLimit) {
        result.push(nextSubset);
      }
    }
  }
  
  return result.filter(subset => subset.length > 0);
}

/**
 * Avalia um subconjunto de IDs contra um valor total de combo.
 * Utiliza um Map para lookup O(1), garantindo que sempre use os preços mais recentes.
 */
export function evaluateSubsetByIds(
  subsetIds: string[], 
  comboTotal: number, 
  svaMap: Map<string, SVA>,
  params: SystemParams
): EvaluationDetail {
  const subset = subsetIds.map(id => svaMap.get(id)!).filter(Boolean);
  const rawSum = subset.reduce((acc, s) => acc + s.currentPrice, 0);
  const sumSVA = Math.round(rawSum * 100) / 100;
  
  const percentageSVA = comboTotal > 0 ? (sumSVA / comboTotal) * 100 : 0;
  const deviation = Math.abs(percentageSVA - params.targetPercentage);
  const excessQty = Math.max(0, subset.length - params.maxSVAsLimit);
  
  // Penalidade baseada no desvio e quantidade
  let penalty = (deviation * params.weightDeviation) + (excessQty * params.weightQuantity);
  
  // SCM não pode ser negativo ou zero
  if (sumSVA >= comboTotal || comboTotal <= 0) {
    penalty += 20000000; 
  }

  // Penalidade de Faixa Fiscal (Quadrática para criar gradiente de busca)
  if (percentageSVA < params.minPercentage) {
    const diff = params.minPercentage - percentageSVA;
    penalty += params.fixedPenaltyOutRange + (diff * diff * 1000);
  } else if (percentageSVA > params.maxPercentage) {
    const diff = percentageSVA - params.maxPercentage;
    penalty += params.fixedPenaltyOutRange + (diff * diff * 1000);
  }

  return {
    subset,
    sumSVA,
    percentageSVA,
    penalty
  };
}

/**
 * Calcula a melhor composição para cada combo no catálogo.
 */
export function calculateBestCompositions(
  combos: Combo[],
  svas: SVA[],
  params: SystemParams,
  precomputedSubsets?: string[][]
): CombinationResult[] {
  const subsets = precomputedSubsets || getPowerSetIds(svas, params.maxSVAsLimit);
  const svaMap = new Map(svas.map(s => [s.id, s]));
  
  return combos.map(combo => {
    if (combo.totalPrice <= 0) {
      return {
        comboId: combo.id, comboName: combo.name, totalPrice: combo.totalPrice,
        selectedSVAs: [], sumSVA: 0, scmValue: 0, percentageSVA: 0,
        status: 'INVIÁVEL', penalty: 9999999, reason: 'Preço inválido'
      };
    }

    let best: EvaluationDetail | null = null;

    for (const subsetIds of subsets) {
      const evaluation = evaluateSubsetByIds(subsetIds, combo.totalPrice, svaMap, params);
      if (!best || evaluation.penalty < best.penalty) {
        best = evaluation;
      }
    }

    if (!best) {
        return {
            comboId: combo.id, comboName: combo.name, totalPrice: combo.totalPrice,
            selectedSVAs: [], sumSVA: 0, scmValue: combo.totalPrice, percentageSVA: 0,
            status: 'INVIÁVEL', penalty: 9999999, reason: 'Nenhuma combinação possível'
        };
    }

    const isOk = best.percentageSVA >= params.minPercentage && 
                 best.percentageSVA <= params.maxPercentage &&
                 best.sumSVA < combo.totalPrice;

    return {
      comboId: combo.id,
      comboName: combo.name,
      totalPrice: combo.totalPrice,
      selectedSVAs: best.subset,
      sumSVA: best.sumSVA,
      scmValue: Math.round((combo.totalPrice - best.sumSVA) * 100) / 100,
      percentageSVA: best.percentageSVA,
      status: isOk ? 'OK' : 'INVIÁVEL',
      penalty: best.penalty,
      reason: !isOk ? (best.sumSVA >= combo.totalPrice ? 'SVA excede total' : 'Fora da faixa fiscal') : undefined
    };
  });
}

/**
 * MOTOR DE CALIBRAÇÃO PRO (Multi-start Hill Climbing)
 * Resolve o problema de estagnação explorando múltiplos pontos iniciais e passos progressivos.
 */
export function calibrateSVAs(
  currentSvas: SVA[],
  combos: Combo[],
  params: SystemParams
): SVA[] {
  const subsets = getPowerSetIds(currentSvas, params.maxSVAsLimit);
  
  const getGlobalScore = (svasArr: SVA[]) => {
    const res = calculateBestCompositions(combos, svasArr, params, subsets);
    const inviableCount = res.filter(r => r.status === 'INVIÁVEL').length;
    const totalPenalty = res.reduce((acc, r) => acc + r.penalty, 0);
    // Prioridade máxima absoluta: reduzir combos inviáveis
    return (inviableCount * 100000000) + totalPenalty;
  };

  const refine = (startSvas: SVA[]) => {
    let bestLocalSvas = JSON.parse(JSON.stringify(startSvas)) as SVA[];
    let bestLocalScore = getGlobalScore(bestLocalSvas);
    
    const steps = [5.00, 1.00, 0.25, 0.05, 0.01];

    for (const step of steps) {
      let improved = true;
      while (improved) {
        improved = false;
        for (let i = 0; i < bestLocalSvas.length; i++) {
          if (!bestLocalSvas[i].active) continue;

          const originalPrice = bestLocalSvas[i].currentPrice;

          // Tenta subir
          const upPrice = Math.round(Math.min(bestLocalSvas[i].maxPrice, originalPrice + step) * 100) / 100;
          if (upPrice !== originalPrice) {
            bestLocalSvas[i].currentPrice = upPrice;
            const score = getGlobalScore(bestLocalSvas);
            if (score < bestLocalScore) {
              bestLocalScore = score;
              improved = true;
              continue;
            }
            bestLocalSvas[i].currentPrice = originalPrice;
          }

          // Tenta descer
          const downPrice = Math.round(Math.max(bestLocalSvas[i].minPrice, originalPrice - step) * 100) / 100;
          if (downPrice !== originalPrice) {
            bestLocalSvas[i].currentPrice = downPrice;
            const score = getGlobalScore(bestLocalSvas);
            if (score < bestLocalScore) {
              bestLocalScore = score;
              improved = true;
              continue;
            }
            bestLocalSvas[i].currentPrice = originalPrice;
          }
        }
      }
    }
    return { svas: bestLocalSvas, score: bestLocalScore };
  };

  // MULTI-START: Explora 5 sementes diferentes para evitar mínimos locais
  const seeds = [
    JSON.parse(JSON.stringify(currentSvas)),
    currentSvas.map(s => ({ ...s, currentPrice: s.minPrice })),
    currentSvas.map(s => ({ ...s, currentPrice: s.maxPrice })),
    currentSvas.map(s => ({ ...s, currentPrice: Math.round(((s.minPrice + s.maxPrice) / 2) * 100) / 100 })),
    currentSvas.map(s => ({ ...s, currentPrice: Math.round((s.minPrice + Math.random() * (s.maxPrice - s.minPrice)) * 100) / 100 })),
  ];

  let bestGlobalSvas = JSON.parse(JSON.stringify(currentSvas)) as SVA[];
  let bestGlobalScore = getGlobalScore(bestGlobalSvas);

  for (const seed of seeds) {
    const result = refine(seed);
    if (result.score < bestGlobalScore) {
      bestGlobalScore = result.score;
      bestGlobalSvas = result.svas;
    }
  }

  return bestGlobalSvas;
}
