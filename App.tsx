
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { 
  LayoutDashboard, 
  Settings, 
  Package, 
  Tv, 
  Calculator, 
  ChevronRight, 
  Download, 
  RefreshCcw,
  Zap,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Menu,
  X,
  FileText,
  Trash2,
  Plus,
  ArrowRight,
  Loader2,
  Check,
  Activity,
  ArrowUpCircle,
  Database,
  Search,
  Filter,
  ArrowUpDown
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell as RechartsCell
} from 'recharts';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';

import { SVA, Combo, SystemParams, CombinationResult } from './types';
import { INITIAL_SVAS, INITIAL_COMBOS, INITIAL_PARAMS } from './constants';
import { calculateBestCompositions, calibrateSVAs } from './engine';
import { exportComboReport } from './exportComboReport';
import { TaxScenariosView } from './src/tax/TaxScenariosView';

// --- Global Components ---

const Card: React.FC<{ title: string; children: React.ReactNode; icon?: React.ReactNode; className?: string }> = ({ title, children, icon, className }) => (
  <div className={`bg-white rounded-xl shadow-sm border border-slate-200 p-6 ${className}`}>
    <div className="flex items-center justify-between mb-4">
      <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">{title}</h3>
      {icon && <div className="text-slate-400">{icon}</div>}
    </div>
    {children}
  </div>
);

const Badge: React.FC<{ type: 'success' | 'danger' | 'warning' | 'info'; children: React.ReactNode; pulse?: boolean }> = ({ type, children, pulse }) => {
  const styles = {
    success: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    danger: 'bg-rose-50 text-rose-700 border-rose-100',
    warning: 'bg-amber-50 text-amber-700 border-amber-100',
    info: 'bg-blue-50 text-blue-700 border-blue-100',
  };
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${styles[type]} ${pulse ? 'animate-pulse' : ''}`}>
      {children}
    </span>
  );
};

const Toast: React.FC<{ message: string; type: 'success' | 'error'; visible: boolean }> = ({ message, type, visible }) => {
  if (!visible) return null;
  return (
    <div className={`fixed bottom-6 right-6 z-[200] px-6 py-3 rounded-xl shadow-2xl border flex items-center gap-3 animate-in slide-in-from-right-10 duration-300 ${
      type === 'success' ? 'bg-emerald-600 border-emerald-500 text-white' : 'bg-rose-600 border-rose-500 text-white'
    }`}>
      {type === 'success' ? <CheckCircle2 size={20} /> : <AlertTriangle size={20} />}
      <span className="font-bold text-sm">{message}</span>
    </div>
  );
};

const formatCurrency = (value: number) =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2, maximumFractionDigits: 2 });

const ComboView: React.FC<{
  combos: Combo[];
  setCombos: React.Dispatch<React.SetStateAction<Combo[]>>;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}> = ({ combos, setCombos, showToast }) => {
  const somaTotal = combos.reduce((acc, c) => acc + c.totalPrice * (c.clientes ?? 0), 0);
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Catálogo de Planos</h2>
          <p className="text-sm text-slate-500">Preços finais de venda dos combos de internet.</p>
        </div>
        <button onClick={() => { setCombos([...combos, { id: Math.random().toString(36).substr(2, 9), name: 'Novo Plano Fibra', totalPrice: 99.90, clientes: 0 }]); showToast('Combo adicionado.'); }} className="bg-indigo-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 shadow-sm hover:bg-indigo-700 transition-all">
          <Plus size={18}/> Novo Combo
        </button>
      </div>
      <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4 flex items-center justify-between">
        <span className="text-sm font-bold text-indigo-800">Soma total de todos os planos</span>
        <span className="text-xl font-black text-indigo-700">{formatCurrency(somaTotal)}</span>
      </div>
      <Card title="Lista de Combos Registrados">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="text-[10px] uppercase text-slate-400 bg-slate-50/50">
              <tr>
                <th className="px-4 py-3">Nome do Plano</th>
                <th className="px-4 py-3 text-center">Preço de Venda (R$)</th>
                <th className="px-4 py-3 text-center">Clientes</th>
                <th className="px-4 py-3 text-center">Valor total (R$)</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {combos.map((c, idx) => {
                const clientes = c.clientes ?? 0;
                const valorTotalPlano = c.totalPrice * clientes;
                return (
                  <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-medium">
                      <input className="bg-transparent border-none focus:ring-0 w-full" value={c.name} onChange={(e) => { const next = [...combos]; next[idx].name = e.target.value; setCombos(next); }} />
                    </td>
                    <td className="px-4 py-3 text-center font-bold text-slate-700">
                      <input type="number" step="0.01" className="w-32 bg-slate-50 border border-slate-200 rounded px-2 py-1 text-center" value={c.totalPrice} onChange={(e) => { const next = [...combos]; next[idx].totalPrice = Number(e.target.value); setCombos(next); }} />
                    </td>
                    <td className="px-4 py-3 text-center">
                      <input type="number" min={0} step={1} className="w-24 bg-slate-50 border border-slate-200 rounded px-2 py-1 text-center" value={clientes} onChange={(e) => { const next = [...combos]; next[idx] = { ...next[idx], clientes: Math.max(0, parseInt(e.target.value, 10) || 0) }; setCombos(next); }} />
                    </td>
                    <td className="px-4 py-3 text-center font-bold text-slate-800">
                      {formatCurrency(valorTotalPlano)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => { setCombos(combos.filter(item => item.id !== c.id)); showToast('Removido.'); }} className="text-slate-400 hover:text-rose-600 p-1"><Trash2 size={16}/></button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'svas' | 'combos' | 'engine' | 'calibrate' | 'settings' | 'combo_products' | 'tax_scenarios'>('dashboard');
  const [svas, setSvas] = useState<SVA[]>(INITIAL_SVAS);
  const [combos, setCombos] = useState<Combo[]>(INITIAL_COMBOS);
  const [params, setParams] = useState<SystemParams>(INITIAL_PARAMS);
  const [results, setResults] = useState<CombinationResult[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  
  const [isCalculating, setIsCalculating] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error'; visible: boolean }>({ message: '', type: 'success', visible: false });

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type, visible: true });
    setTimeout(() => setToast(prev => ({ ...prev, visible: false })), 3000);
  };

  const runCalculation = useCallback((currentSvas: SVA[], currentCombos: Combo[], currentParams: SystemParams, quiet = false) => {
    if (!quiet) setIsCalculating(true);
    const startTime = performance.now();
    const res = calculateBestCompositions(currentCombos, currentSvas, currentParams);
    setResults(res);
    const duration = performance.now() - startTime;
    if (!quiet) {
      setTimeout(() => {
        setIsCalculating(false);
        showToast('Cálculos atualizados com precisão.');
      }, Math.max(0, 400 - duration));
    }
  }, []);

  useEffect(() => {
    const stored = localStorage.getItem('sva_planner_v3');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (parsed.svas) setSvas(parsed.svas);
        if (parsed.combos) setCombos(parsed.combos);
        if (parsed.params) setParams(parsed.params);
      } catch (e) {}
    }
  }, []);

  const lastStateHash = useRef('');
  useEffect(() => {
    const stateHash = JSON.stringify({ svas, combos, params });
    if (lastStateHash.current !== stateHash) {
      localStorage.setItem('sva_planner_v3', stateHash);
      runCalculation(svas, combos, params, true);
      lastStateHash.current = stateHash;
    }
  }, [svas, combos, params, runCalculation]);

  const stats = useMemo(() => {
    const ok = results.filter(r => r.status === 'OK').length;
    const inviable = results.length - ok;
    const avgSVA = results.reduce((acc, r) => acc + r.percentageSVA, 0) / (results.length || 1);
    const avgDeviation = results.reduce((acc, r) => acc + Math.abs(r.percentageSVA - params.targetPercentage), 0) / (results.length || 1);
    const distribution = Array.from({ length: 10 }, (_, i) => ({
      range: `${i * 10}-${(i + 1) * 10}%`,
      count: results.filter(r => r.percentageSVA >= i * 10 && r.percentageSVA < (i + 1) * 10).length
    }));
    return { ok, inviable, avgSVA, avgDeviation, distribution };
  }, [results, params]);

  const handleRunCalibration = () => {
    setIsCalculating(true);
    setTimeout(() => {
      try {
        const resultSvas = calibrateSVAs(svas, combos, params);
        setSvas([...resultSvas]);
        runCalculation(resultSvas, combos, params, true);
        setIsCalculating(false);
        showToast('Calibração centesimal aplicada!');
      } catch (err) {
        setIsCalculating(false);
        showToast('Erro crítico na calibração.', 'error');
      }
    }, 150);
  };

  // --- Views ---

  const DashboardView = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card title="Total de Combos" icon={<Database size={20}/>}>
          <div className="text-3xl font-bold">{results.length}</div>
        </Card>
        <Card title="Status Fiscal" icon={<Zap size={20}/>}>
          <div className="flex items-end gap-2">
            <div className="text-3xl font-bold text-emerald-600">{stats.ok}</div>
            <div className="text-sm text-slate-500 mb-1">OK</div>
            <div className="text-3xl font-bold text-rose-600 ml-4">{stats.inviable}</div>
            <div className="text-sm text-slate-500 mb-1">ERR</div>
          </div>
        </Card>
        <Card title="% SVA Médio" icon={<TrendingUp size={20}/>}>
          <div className="text-3xl font-bold text-blue-600">{stats.avgSVA.toFixed(1)}%</div>
        </Card>
        <Card title="Desvio Médio" icon={<AlertTriangle size={20}/>}>
          <div className="text-3xl font-bold text-amber-600">{stats.avgDeviation.toFixed(2)}</div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Distribuição de % SVA" className="h-[350px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stats.distribution}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="range" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 10}} />
              <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 10}} />
              <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}} />
              <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
        <Card title="Composição de Status" className="h-[350px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={[{ name: 'OK', value: stats.ok }, { name: 'ERR', value: stats.inviable }]} innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                <RechartsCell fill="#10b981" />
                <RechartsCell fill="#f43f5e" />
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </div>
  );

  const SVAView = () => (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Produtos SVA</h2>
          <p className="text-sm text-slate-500">Ajuste os preços e limites para calibração.</p>
        </div>
        <button onClick={() => { setSvas([...svas, { id: Math.random().toString(36).substr(2, 9), name: 'Novo Produto', currentPrice: 10.00, minPrice: 5.00, maxPrice: 30.00, active: true }]); showToast('Produto criado.'); }} className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors shadow-sm">
          <Plus size={18}/> Novo SVA
        </button>
      </div>
      <Card title="Gestão de SVAs Ativos">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="text-[10px] uppercase text-slate-400 bg-slate-50/50">
              <tr>
                <th className="px-4 py-3">Produto</th>
                <th className="px-4 py-3 text-center">Min (R$)</th>
                <th className="px-4 py-3 text-center">Atual (R$)</th>
                <th className="px-4 py-3 text-center">Max (R$)</th>
                <th className="px-4 py-3 text-center">Ativo</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {svas.map((s, idx) => (
                <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-medium text-slate-700">
                    <input className="bg-transparent border-none focus:ring-0 w-full" value={s.name} onChange={(e) => { const next = [...svas]; next[idx].name = e.target.value; setSvas(next); }} />
                  </td>
                  <td className="px-4 py-3 text-center">
                    <input type="number" step="0.01" className="w-20 bg-slate-50 border border-slate-200 rounded px-2 py-1 text-center" value={s.minPrice} onChange={(e) => { const next = [...svas]; next[idx].minPrice = Number(e.target.value); setSvas(next); }} />
                  </td>
                  <td className="px-4 py-3 text-center">
                    <input type="number" step="0.01" className="w-24 bg-indigo-50 border border-indigo-100 rounded px-2 py-1 text-center font-bold text-indigo-700" value={s.currentPrice} onChange={(e) => { const next = [...svas]; next[idx].currentPrice = Number(e.target.value); setSvas(next); }} />
                  </td>
                  <td className="px-4 py-3 text-center">
                    <input type="number" step="0.01" className="w-20 bg-slate-50 border border-slate-200 rounded px-2 py-1 text-center" value={s.maxPrice} onChange={(e) => { const next = [...svas]; next[idx].maxPrice = Number(e.target.value); setSvas(next); }} />
                  </td>
                  <td className="px-4 py-3 text-center">
                    <input type="checkbox" checked={s.active} onChange={(e) => { const next = [...svas]; next[idx].active = e.target.checked; setSvas(next); }} className="w-4 h-4 text-indigo-600 rounded" />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => { setSvas(svas.filter(item => item.id !== s.id)); showToast('Removido.'); }} className="text-slate-400 hover:text-rose-600 p-1"><Trash2 size={16}/></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );

  const ComboProductsView = () => {
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState<'All' | 'OK' | 'INVIÁVEL'>('All');
    const [sortBy, setSortBy] = useState<'name' | 'percentage' | 'price'>('name');
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

    const filteredResults = useMemo(() => {
      let filtered = results.filter(r => 
        r.comboName.toLowerCase().includes(searchTerm.toLowerCase())
      );

      if (statusFilter !== 'All') {
        filtered = filtered.filter(r => r.status === statusFilter);
      }

      return filtered.sort((a, b) => {
        let valA, valB;
        if (sortBy === 'name') { valA = a.comboName; valB = b.comboName; }
        else if (sortBy === 'percentage') { valA = a.percentageSVA; valB = b.percentageSVA; }
        else { valA = a.totalPrice; valB = b.totalPrice; }

        if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
        if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
        return 0;
      });
    }, [results, searchTerm, statusFilter, sortBy, sortOrder]);

    const toggleSort = (field: 'name' | 'percentage' | 'price') => {
      if (sortBy === field) {
        setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
      } else {
        setSortBy(field);
        setSortOrder('asc');
      }
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <div className="flex-1 w-full md:w-auto relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Buscar combo por nome..." 
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all text-sm font-medium"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button
            type="button"
            onClick={() => { exportComboReport(combos, results); showToast('Relatório exportado.'); }}
            className="flex items-center gap-2 bg-emerald-600 text-white px-4 py-2.5 rounded-xl hover:bg-emerald-700 transition-colors shadow-sm font-semibold text-sm"
          >
            <Download size={18} />
            Exportar relatório de produtos por combo
          </button>
          <div className="flex items-center gap-3 w-full md:w-auto overflow-x-auto pb-2 md:pb-0">
            <div className="flex items-center gap-1.5 bg-slate-50 p-1 rounded-xl border border-slate-100">
              {(['All', 'OK', 'INVIÁVEL'] as const).map(f => (
                <button 
                  key={f}
                  onClick={() => setStatusFilter(f)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${statusFilter === f ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  {f === 'All' ? 'Todos' : f}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-100">
               <button onClick={() => toggleSort('name')} className={`p-1.5 rounded-lg transition-all ${sortBy === 'name' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400'}`} title="Ordenar por Nome"><ArrowUpDown size={14}/></button>
               <button onClick={() => toggleSort('percentage')} className={`p-1.5 rounded-lg transition-all ${sortBy === 'percentage' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400'}`} title="Ordenar por % SVA"><TrendingUp size={14}/></button>
               <button onClick={() => toggleSort('price')} className={`p-1.5 rounded-lg transition-all ${sortBy === 'price' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400'}`} title="Ordenar por Preço"><Calculator size={14}/></button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredResults.map(r => (
            <div key={r.comboId} className="bg-white rounded-[24px] border border-slate-200 shadow-sm overflow-hidden flex flex-col group hover:shadow-md transition-all duration-300">
              <div className="p-6 border-b border-slate-50 flex justify-between items-start gap-4">
                <div className="flex-1 min-w-0">
                  <h3 className="font-black text-slate-800 text-lg truncate mb-1 uppercase tracking-tight">{r.comboName}</h3>
                  <div className="flex items-center gap-3">
                    <Badge type={r.status === 'OK' ? 'success' : 'danger'}>{r.status}</Badge>
                    <span className="text-xs font-bold text-slate-400">R$ {r.totalPrice.toFixed(2)} total</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className={`text-2xl font-black ${r.status === 'OK' ? 'text-indigo-600' : 'text-rose-600'}`}>
                    {r.percentageSVA.toFixed(1)}%
                  </div>
                  <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Peso SVA</div>
                </div>
              </div>

              <div className="p-6 flex-1 space-y-5">
                {r.status === 'INVIÁVEL' && r.reason && (
                  <div className="bg-rose-50 border border-rose-100 p-3 rounded-xl flex items-center gap-3 text-rose-700">
                    <AlertTriangle size={16} className="shrink-0" />
                    <span className="text-xs font-bold">{r.reason}</span>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4 pb-4 border-b border-slate-100">
                  <div className="bg-slate-50/50 p-3 rounded-xl border border-slate-100/50">
                    <p className="text-[10px] font-black text-slate-400 uppercase mb-1">Total SVA</p>
                    <p className="font-mono text-sm font-black text-slate-700">R$ {r.sumSVA.toFixed(2)}</p>
                  </div>
                  <div className="bg-slate-50/50 p-3 rounded-xl border border-slate-100/50">
                    <p className="text-[10px] font-black text-slate-400 uppercase mb-1">Total SCM</p>
                    <p className="font-mono text-sm font-black text-indigo-700">R$ {r.scmValue.toFixed(2)}</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Composição de Produtos</p>
                  <div className="space-y-2">
                    {r.selectedSVAs.length > 0 ? r.selectedSVAs.map(s => (
                      <div key={s.id} className="bg-white border border-slate-100 p-3 rounded-xl flex justify-between items-center group-hover:border-indigo-100 transition-colors shadow-sm">
                        <div className="flex-1">
                          <p className="text-sm font-bold text-slate-700">{s.name}</p>
                          {s.description && (
                            <p className="text-[10px] text-slate-400 truncate max-w-[200px] leading-none mt-0.5">{s.description}</p>
                          )}
                        </div>
                        <div className="font-mono text-xs font-black text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg">
                          R$ {s.currentPrice.toFixed(2)}
                        </div>
                      </div>
                    )) : (
                      <div className="text-center py-4 text-slate-300 italic text-xs">Nenhum produto selecionado</div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const EngineView = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Motor de Otimização</h2>
          <p className="text-sm text-slate-500">Composições ideais calculadas automaticamente.</p>
        </div>
        <button onClick={() => runCalculation(svas, combos, params)} disabled={isCalculating} className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors shadow-sm">
          <RefreshCcw size={18} className={isCalculating ? 'animate-spin' : ''}/> Recalcular
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {results.map(r => (
          <div key={r.comboId} className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h3 className="font-bold text-slate-800 truncate">{r.comboName}</h3>
              <Badge type={r.status === 'OK' ? 'success' : 'danger'}>{r.status}</Badge>
            </div>
            <div className="p-4 space-y-3 flex-1">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Preço Total</span>
                <span className="font-bold">R$ {r.totalPrice.toFixed(2)}</span>
              </div>
              <div className="space-y-1">
                <div className="text-[10px] font-bold text-slate-400 uppercase">Composição</div>
                {r.selectedSVAs.map(s => (
                  <div key={s.id} className="flex justify-between text-xs py-1 border-b border-slate-50 last:border-0">
                    <span className="text-slate-600">{s.name}</span>
                    <span className="font-medium text-slate-800">R$ {s.currentPrice.toFixed(2)}</span>
                  </div>
                ))}
                <div className="flex justify-between text-xs py-1.5 font-bold text-indigo-700 bg-indigo-50 px-2 rounded-lg mt-1">
                  <span>SCM INTERNET</span>
                  <span>R$ {r.scmValue.toFixed(2)}</span>
                </div>
              </div>
              <div className="pt-2">
                <div className="flex justify-between text-xs text-slate-500 mb-1">
                  <span>Peso SVA: {r.percentageSVA.toFixed(2)}%</span>
                  <span>Alvo: {params.targetPercentage}%</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                  <div className={`h-full transition-all duration-500 ${r.status === 'OK' ? 'bg-emerald-500' : 'bg-rose-500'}`} style={{ width: `${Math.min(100, r.percentageSVA)}%` }} />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const CalibrateView = () => {
    const sortedActiveSVAs = useMemo(() => svas.filter(s => s.active).sort((a, b) => a.name.localeCompare(b.name)), [svas]);
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <Card title="Calibrador Inteligente" icon={<Zap className="text-amber-500" size={20}/>}>
          <div className="space-y-4">
            <p className="text-sm text-slate-600 leading-relaxed">
              O motor de calibração executa uma busca global por todos os combos, ajustando centavo por centavo para que a composição SVA fique entre <strong>{params.minPercentage}% e {params.maxPercentage}%</strong>.
            </p>
            <div className="bg-indigo-50 border border-indigo-100 p-4 rounded-2xl flex gap-3 text-indigo-900 text-sm">
              <Activity size={20} className="shrink-0 text-indigo-600"/>
              <div>
                <p className="font-bold mb-1">Algoritmo Stochastic Multi-Start</p>
                <p className="opacity-80">Garante a melhor viabilidade fiscal reduzindo erros de arredondamento.</p>
              </div>
            </div>
            <button 
              onClick={handleRunCalibration} 
              disabled={isCalculating} 
              className={`w-full py-5 rounded-2xl font-black shadow-xl transition-all flex items-center justify-center gap-3 transform active:scale-[0.98] ${isCalculating ? 'bg-indigo-400 text-indigo-100 cursor-wait' : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-indigo-200 hover:-translate-y-0.5'}`}
            >
              {isCalculating ? (
                <>
                  <Loader2 size={28} className="animate-spin" />
                  <span>Calibrando Centavos...</span>
                </>
              ) : (
                <>
                  <Zap fill="currentColor" size={28}/>
                  <span>Executar Calibração Centesimal</span>
                </>
              )}
            </button>
          </div>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card title="Preços Calibrados" icon={<ArrowUpCircle size={20} className="text-emerald-500"/>}>
            <div className="space-y-2 max-h-[450px] overflow-y-auto pr-2 custom-scrollbar">
              {sortedActiveSVAs.map(s => (
                <div key={s.id} className="group flex justify-between items-center p-3 border border-slate-100 hover:border-indigo-100 hover:bg-indigo-50/40 rounded-xl transition-all">
                  <div className="flex flex-col">
                    <span className="text-sm font-bold text-slate-800">{s.name}</span>
                    <span className="text-[10px] text-slate-400 font-bold">MIN: R$ {s.minPrice.toFixed(2)} | MAX: R$ {s.maxPrice.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <ArrowRight size={14} className="text-slate-300 opacity-0 group-hover:opacity-100 transition-all transform translate-x-[-4px] group-hover:translate-x-0" />
                    <div className="font-mono bg-white border-2 border-indigo-600 px-4 py-1.5 rounded-xl text-indigo-700 font-black text-xs shadow-sm ring-4 ring-indigo-50">
                      R$ {s.currentPrice.toFixed(2)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
          
          <Card title="Métricas de Resultado">
            <div className="space-y-6">
              <div className="flex justify-between items-center py-4 border-b border-slate-50">
                <span className="text-sm font-bold text-slate-500">Viabilidade Geral</span>
                <span className={`text-3xl font-black ${stats.ok === results.length ? 'text-emerald-600' : 'text-amber-500'}`}>{stats.ok} / {results.length} OK</span>
              </div>
              <div className="flex justify-between items-center py-4 border-b border-slate-50">
                <span className="text-sm font-bold text-slate-500">Erro de Precisão</span>
                <div className="text-right">
                  <div className="text-2xl font-black text-indigo-600">{stats.avgDeviation.toFixed(3)}%</div>
                  <div className="text-[10px] text-slate-400 font-black uppercase">Desvio do Alvo</div>
                </div>
              </div>
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <h4 className="text-[10px] font-bold text-slate-400 uppercase mb-2">Análise do Motor</h4>
                <p className="text-[11px] text-slate-600 leading-relaxed font-medium">
                  {stats.ok === results.length ? 'Solução ótima encontrada. Todos os combos estão conformes.' : 'O motor encontrou o melhor ponto possível, mas alguns combos exigem limites maiores de preço nos SVAs.'}
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    );
  };

  const SettingsView = () => (
    <div className="max-w-2xl mx-auto space-y-6">
      <Card title="Configurações Fiscais" icon={<Settings size={20}/>}>
        <div className="space-y-8">
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <label className="text-sm font-bold text-slate-700">Alvo Central (%)</label>
              <span className="text-xl font-black text-indigo-600">{params.targetPercentage}%</span>
            </div>
            <input type="range" min="0" max="100" className="w-full accent-indigo-600 h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer" value={params.targetPercentage} onChange={e => setParams({...params, targetPercentage: Number(e.target.value)})}/>
          </div>
          
          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase">Margem Mínima (%)</label>
              <input type="number" className="w-full border-2 border-slate-100 rounded-xl p-3 focus:border-indigo-500 focus:ring-0 outline-none font-bold" value={params.minPercentage} onChange={e => setParams({...params, minPercentage: Number(e.target.value)})}/>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase">Margem Máxima (%)</label>
              <input type="number" className="w-full border-2 border-slate-100 rounded-xl p-3 focus:border-indigo-500 focus:ring-0 outline-none font-bold" value={params.maxPercentage} onChange={e => setParams({...params, maxPercentage: Number(e.target.value)})}/>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase">Limite de SVAs p/ Combo</label>
            <input type="number" className="w-full border-2 border-slate-100 rounded-xl p-3 font-bold" value={params.maxSVAsLimit} onChange={e => setParams({...params, maxSVAsLimit: Number(e.target.value)})}/>
          </div>
        </div>
      </Card>
      
      <Card title="Motor de Penalidades" className="bg-slate-50/40">
        <div className="space-y-4">
          <div className="flex justify-between items-center p-3 bg-white rounded-xl border border-slate-100">
            <span className="text-sm font-bold text-slate-500">Peso Desvio</span>
            <input type="number" className="w-24 text-right border-none font-black text-indigo-600" value={params.weightDeviation} onChange={e => setParams({...params, weightDeviation: Number(e.target.value)})}/>
          </div>
          <div className="flex justify-between items-center p-3 bg-white rounded-xl border border-slate-100">
            <span className="text-sm font-bold text-slate-500">Fixo Fora da Faixa</span>
            <input type="number" className="w-24 text-right border-none font-black text-indigo-600" value={params.fixedPenaltyOutRange} onChange={e => setParams({...params, fixedPenaltyOutRange: Number(e.target.value)})}/>
          </div>
        </div>
      </Card>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f8fafc] overflow-hidden relative font-['Inter']">
      <Toast message={toast.message} type={toast.type} visible={toast.visible} />
      
      {isCalculating && (
        <div className="fixed inset-0 bg-slate-900/10 backdrop-blur-md z-[200] flex items-center justify-center animate-in fade-in duration-200">
          <div className="bg-white p-12 rounded-[40px] shadow-2xl flex flex-col items-center gap-6 border border-slate-100 scale-100 animate-in zoom-in-95">
            <div className="relative">
              <RefreshCcw size={64} className="text-indigo-600 animate-spin" />
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                <Zap size={24} className="text-amber-500 animate-pulse" />
              </div>
            </div>
            <div className="text-center">
              <p className="text-slate-900 font-black text-lg uppercase tracking-widest mb-1">Processando</p>
              <p className="text-slate-400 text-xs font-bold uppercase tracking-[0.3em]">Cálculo Global Ativo</p>
            </div>
          </div>
        </div>
      )}

      <aside className={`bg-[#0f172a] text-slate-400 w-72 fixed inset-y-0 left-0 transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} transition-transform duration-300 z-30 lg:relative lg:translate-x-0 border-r border-slate-800 shadow-2xl`}>
        <div className="p-8 h-full flex flex-col">
          <div className="flex items-center gap-4 text-white mb-12 group cursor-pointer" onClick={() => setActiveTab('dashboard')}>
            <div className="bg-indigo-600 p-3 rounded-2xl shadow-xl shadow-indigo-600/30 group-hover:rotate-6 transition-all duration-300"><Calculator size={24}/></div>
            <span className="text-2xl font-black tracking-tight">SVA<span className="text-indigo-500">PRO</span></span>
          </div>
          
          <nav className="space-y-2 flex-1">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
              { id: 'svas', label: 'Produtos SVA', icon: Tv },
              { id: 'combos', label: 'Catálogo Combos', icon: Package },
              { id: 'combo_products', label: 'Combos e Produtos', icon: FileText },
              { id: 'engine', label: 'Otimizador', icon: Calculator },
              { id: 'calibrate', label: 'Calibrador PRO', icon: Zap },
              { id: 'settings', label: 'Configurações', icon: Settings },
              { id: 'tax_scenarios', label: 'Cenários Tributários', icon: FileText }
            ].map(item => (
              <button key={item.id} onClick={() => setActiveTab(item.id as any)} className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl text-sm font-bold transition-all duration-300 ${activeTab === item.id ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-600/20 translate-x-2' : 'hover:bg-slate-800 hover:text-slate-100'}`}>
                <item.icon size={20}/> {item.label}
              </button>
            ))}
          </nav>
          
          <div className="mt-auto pt-8 border-t border-slate-800/50">
            <div className="flex items-center gap-4 bg-slate-800/30 p-4 rounded-2xl border border-slate-700/50">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center text-sm font-black text-white shadow-lg">AM</div>
              <div className="text-xs overflow-hidden">
                <p className="text-slate-100 font-bold truncate uppercase tracking-tighter">Admin Master</p>
                <p className="text-slate-500 font-medium truncate">Control Office</p>
              </div>
            </div>
          </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        <header className="bg-white/80 backdrop-blur-xl border-b border-slate-200 h-20 flex items-center justify-between px-10 z-20 sticky top-0">
          <div className="flex items-center gap-6">
            <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="lg:hidden p-3 hover:bg-slate-100 rounded-2xl transition-colors"><Menu size={24}/></button>
            <div className="flex flex-col">
              <h1 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">{activeTab.replace('_', ' ')}</h1>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                <span className="text-sm font-black text-slate-800">Motor de Precisão Ativo</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-6">
             <div className="hidden sm:flex flex-col text-right">
              <span className="text-[10px] text-slate-400 font-black uppercase tracking-tighter">Status Global</span>
              <span className={`text-sm font-black ${stats.ok === results.length ? 'text-emerald-600' : 'text-amber-500'}`}>{stats.ok}/{results.length} OK</span>
            </div>
            <button onClick={() => runCalculation(svas, combos, params)} disabled={isCalculating} className="p-3.5 rounded-2xl bg-indigo-50 text-indigo-600 hover:bg-indigo-100 border border-indigo-100 transition-all active:scale-95 shadow-sm"><RefreshCcw size={22} className={isCalculating ? 'animate-spin' : ''} /></button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-10 scroll-smooth custom-scrollbar">
          <div className="max-w-7xl mx-auto animate-in fade-in slide-in-from-bottom-8 duration-700">
            {activeTab === 'dashboard' && <DashboardView />}
            {activeTab === 'svas' && <SVAView />}
            {activeTab === 'combos' && <ComboView combos={combos} setCombos={setCombos} showToast={showToast} />}
            {activeTab === 'combo_products' && <ComboProductsView />}
            {activeTab === 'engine' && <EngineView />}
            {activeTab === 'calibrate' && <CalibrateView />}
            {activeTab === 'settings' && <SettingsView />}
            {activeTab === 'tax_scenarios' && (
              <TaxScenariosView
                combos={combos}
                results={results}
              />
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
