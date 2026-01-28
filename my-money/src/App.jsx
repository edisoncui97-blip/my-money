import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  Plus, 
  TrendingUp, 
  Wallet, 
  Calendar, 
  Bitcoin, 
  CreditCard, 
  ArrowUpRight, 
  ArrowDownRight, 
  Trash2, 
  History, 
  X, 
  Banknote, 
  Calculator, 
  Filter, 
  Home,
  PieChart as PieChartIcon,
  Landmark,
  ChevronRight,
  TrendingDown,
  Edit3,
  Settings,
  Download,
  Upload,
  FileJson
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell
} from 'recharts';

// -----------------------------------------------------------------------------
// 模拟初始数据
// -----------------------------------------------------------------------------
const INITIAL_SNAPSHOTS = [
  { id: 1, date: '2023-11-01', bankCash: "20000+5000", alipayTotal: 80000, alipayManaged: 20000, lentOut: 10000, cryptoUsdt: 5000, usdtRate: 7.2, citicCard: 2000, cmbCard: 3000, note: '初始记录' },
  { id: 2, date: '2023-12-05', bankCash: 28000, alipayTotal: "60000+25000", alipayManaged: 20000, lentOut: 10000, cryptoUsdt: 5200, usdtRate: 7.15, citicCard: 1500, cmbCard: 2500, note: '发工资' },
];
const INITIAL_EXPENSES = [
  { id: 1, date: '2023-12-15', amount: 8000, category: '长途旅游', description: '三亚五日游' },
  { id: 2, date: '2024-01-20', amount: 6999, category: '数码产品', description: 'iPhone 15' },
];
const INITIAL_INCOMES = [
  { id: 1, date: '2023-12-01', amount: 15000, category: '工资薪金', description: '11月工资' },
  { id: 2, date: '2024-01-05', amount: 30000, category: '年终奖', description: '2023年终奖' },
];

const DEFAULT_CATEGORIES = ['长途旅游', '数码产品', '大件家电', '医疗健康', '教育培训', '人情往来', '奢侈品', '汽车相关', '房屋装修'];
const DEFAULT_INCOME_CATEGORIES = ['工资薪金', '投资收益', '兼职收入', '人情红包', '生活费', '报销款', '其他收入'];

const COLORS = ['#6366F1', '#10B981', '#F59E0B', '#EC4899', '#8B5CF6', '#3B82F6'];
const EXPENSE_COLORS = ['#F43F5E', '#FB923C', '#FBBF24', '#A3E635', '#22D3EE', '#818CF8']; 

// -----------------------------------------------------------------------------
// 工具函数
// -----------------------------------------------------------------------------
const formatCurrency = (value) => new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY', maximumFractionDigits: 0 }).format(value);

// 安全计算函数：解析 "100+200" 这样的字符串，如果不合法返回 0
const safeEvaluate = (expression) => {
  if (typeof expression === 'number') return expression;
  if (!expression) return 0;
  // 允许数字、小数点、加减乘除、括号、空格
  const strVal = String(expression).trim();
  if (/^[\d\.\+\-\*\/\(\)\s]+$/.test(strVal)) {
    try {
      // eslint-disable-next-line no-new-func
      const result = new Function('return ' + strVal)();
      return isFinite(result) ? result : 0;
    } catch (e) { return 0; }
  }
  return parseFloat(strVal) || 0;
};

// -----------------------------------------------------------------------------
// 组件：智能计算输入框 (增强版)
// -----------------------------------------------------------------------------
const MathInput = ({ name, required, placeholder, defaultValue, className, readOnly }) => {
  const [val, setVal] = useState(defaultValue || '');
  const [preview, setPreview] = useState(null);

  useEffect(() => { 
    if (defaultValue !== undefined) {
      setVal(defaultValue); 
      const calculated = safeEvaluate(defaultValue);
      if (String(defaultValue) !== String(calculated) && defaultValue !== '') {
        setPreview(calculated);
      } else {
        setPreview(null);
      }
    }
  }, [defaultValue]);
  
  const handleChange = (e) => {
    const newVal = e.target.value;
    setVal(newVal);
    const calculated = safeEvaluate(newVal);
    if (String(newVal).trim() !== String(calculated) && newVal.trim() !== '') {
      setPreview(calculated);
    } else {
      setPreview(null);
    }
  };
  
  return (
    <div className="relative group">
      <input 
        type="text" 
        name={name} 
        required={required} 
        placeholder={placeholder} 
        readOnly={readOnly}
        className={`${className} pr-16 transition-all focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 ${readOnly ? 'bg-slate-100 text-slate-500 border-transparent' : ''}`} 
        value={val} 
        onChange={handleChange} 
        autoComplete="off" 
      />
      <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center pointer-events-none">
        {preview !== null ? (
          <span className="text-xs font-bold text-emerald-500 bg-emerald-50 px-1.5 py-0.5 rounded mr-1">
            = {preview}
          </span>
        ) : (
          <Calculator className={`w-4 h-4 text-slate-300 ${!readOnly && 'group-focus-within:text-indigo-400'} transition-colors`} />
        )}
      </div>
    </div>
  );
};

const calculateNetWorth = (item) => {
  const alipayNet = safeEvaluate(item.alipayTotal) - safeEvaluate(item.alipayManaged);
  const cryptoValue = safeEvaluate(item.cryptoUsdt) * safeEvaluate(item.usdtRate);
  return (safeEvaluate(item.bankCash) + alipayNet + safeEvaluate(item.lentOut) + cryptoValue) - (safeEvaluate(item.citicCard) + safeEvaluate(item.cmbCard));
};

const getDaysDifference = (date1, date2) => Math.ceil(Math.abs(new Date(date2) - new Date(date1)) / (1000 * 60 * 60 * 24));

// -----------------------------------------------------------------------------
// 主应用组件
// -----------------------------------------------------------------------------
export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  
  // 本地存储 Hook
  const usePersistedState = (key, defaultValue) => {
    const [state, setState] = useState(() => {
      try { const saved = localStorage.getItem(key); return saved ? JSON.parse(saved) : defaultValue; } catch { return defaultValue; }
    });
    useEffect(() => { localStorage.setItem(key, JSON.stringify(state)); }, [key, state]);
    return [state, setState];
  };

  const [snapshots, setSnapshots] = usePersistedState('my_asset_snapshots', INITIAL_SNAPSHOTS);
  const [expenses, setExpenses] = usePersistedState('my_asset_expenses', INITIAL_EXPENSES);
  const [incomes, setIncomes] = usePersistedState('my_asset_incomes', INITIAL_INCOMES);
  const [categories, setCategories] = usePersistedState('my_asset_categories', DEFAULT_CATEGORIES);
  const [incomeCategories, setIncomeCategories] = usePersistedState('my_asset_income_categories', DEFAULT_INCOME_CATEGORIES);

  const [incomeFilter, setIncomeFilter] = useState({ start: '', end: '' });
  const [expenseFilter, setExpenseFilter] = useState({ start: '', end: '' });
  const [selectedCategory, setSelectedCategory] = useState('');

  // Modal 状态
  const [isSnapshotModalOpen, setIsSnapshotModalOpen] = useState(false);
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [isIncomeModalOpen, setIsIncomeModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false); // 新增：设置弹窗状态
  const [viewingSnapshot, setViewingSnapshot] = useState(null);

  const fileInputRef = useRef(null); // 用于导入文件

  // 初始化Modal时的选中状态
  useEffect(() => { if (isExpenseModalOpen && categories.length > 0) setSelectedCategory(categories[0]); }, [isExpenseModalOpen]);
  useEffect(() => { if (isIncomeModalOpen && incomeCategories.length > 0) setSelectedCategory(incomeCategories[0]); }, [isIncomeModalOpen]);

  // 数据计算
  const sortedSnapshots = useMemo(() => [...snapshots].sort((a, b) => new Date(a.date) - new Date(b.date)), [snapshots]);
  const currentSnapshot = sortedSnapshots[sortedSnapshots.length - 1] || {};
  const previousSnapshot = sortedSnapshots.length > 1 ? sortedSnapshots[sortedSnapshots.length - 2] : null;
  const currentNetWorth = currentSnapshot.id ? calculateNetWorth(currentSnapshot) : 0;
  const previousNetWorth = previousSnapshot ? calculateNetWorth(previousSnapshot) : 0;
  const netWorthChange = currentNetWorth - previousNetWorth;

  const trendData = sortedSnapshots.map(s => {
    const alipayNet = safeEvaluate(s.alipayTotal) - safeEvaluate(s.alipayManaged);
    return {
      date: s.date.slice(5),
      netWorth: calculateNetWorth(s),
      cashTotal: safeEvaluate(s.bankCash) + alipayNet,
    };
  });

  const assetDistributionData = useMemo(() => {
    if (!currentSnapshot.id) return [];
    const alipayNet = safeEvaluate(currentSnapshot.alipayTotal) - safeEvaluate(currentSnapshot.alipayManaged);
    const cryptoValue = safeEvaluate(currentSnapshot.cryptoUsdt) * safeEvaluate(currentSnapshot.usdtRate);
    return [
      { name: '支付宝净额', value: alipayNet },
      { name: '现金/银行', value: safeEvaluate(currentSnapshot.bankCash) },
      { name: '虚拟资产', value: cryptoValue },
      { name: '外借', value: safeEvaluate(currentSnapshot.lentOut) },
    ];
  }, [currentSnapshot]);

  // 筛选与过滤
  const filterData = (data, filter) => data.filter(item => (!filter.start || item.date >= filter.start) && (!filter.end || item.date <= filter.end)).sort((a, b) => new Date(b.date) - new Date(a.date));
  const filteredIncomes = useMemo(() => filterData(incomes, incomeFilter), [incomes, incomeFilter]);
  const filteredExpenses = useMemo(() => filterData(expenses, expenseFilter), [expenses, expenseFilter]);
  
  const getStatsData = (data) => {
    const stats = {};
    data.forEach(item => { stats[item.category] = (stats[item.category] || 0) + Number(item.amount); });
    return Object.entries(stats).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  };
  const filteredIncomeStats = useMemo(() => getStatsData(filteredIncomes), [filteredIncomes]);
  const filteredExpenseStats = useMemo(() => getStatsData(filteredExpenses), [filteredExpenses]);

  // -----------------------------------------------------------------------------
  // 数据导入导出功能
  // -----------------------------------------------------------------------------
  const handleExportData = () => {
    const data = {
      snapshots,
      expenses,
      incomes,
      categories,
      incomeCategories,
      exportDate: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `asset_backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportData = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        if (data.snapshots && data.expenses && data.incomes) {
          if(window.confirm('⚠️ 导入将覆盖当前所有数据！\n\n确定要继续吗？建议先导出备份当前数据。')) {
              setSnapshots(data.snapshots);
              setExpenses(data.expenses);
              setIncomes(data.incomes);
              setCategories(data.categories || DEFAULT_CATEGORIES);
              setIncomeCategories(data.incomeCategories || DEFAULT_INCOME_CATEGORIES);
              alert('✅ 数据导入成功！');
              setIsSettingsModalOpen(false);
          }
        } else {
          alert('❌ 文件格式不正确，请确保是本应用导出的备份文件。');
        }
      } catch (error) {
        alert('❌ 无法解析文件，请重试。');
      }
    };
    reader.readAsText(file);
    // 重置 input 以便下次能选择同一个文件
    if(fileInputRef.current) fileInputRef.current.value = ''; 
  };

  // 删除功能
  const handleDeleteCategory = (type, categoryToDelete) => {
    if (!window.confirm(`确认删除分类 "${categoryToDelete}"？`)) return;
    if (type === 'expense') {
        const newCats = categories.filter(c => c !== categoryToDelete);
        setCategories(newCats);
        setSelectedCategory(newCats[0] || DEFAULT_CATEGORIES[0]);
    } else {
        const newCats = incomeCategories.filter(c => c !== categoryToDelete);
        setIncomeCategories(newCats);
        setSelectedCategory(newCats[0] || DEFAULT_INCOME_CATEGORIES[0]);
    }
  };

  // 记录处理
  const handleAddSnapshot = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    setSnapshots([...snapshots, {
      id: Date.now(),
      date: fd.get('date'),
      bankCash: fd.get('bankCash'),
      alipayTotal: fd.get('alipayTotal'),
      alipayManaged: fd.get('alipayManaged'),
      lentOut: fd.get('lentOut'),
      cryptoUsdt: fd.get('cryptoUsdt'),
      usdtRate: fd.get('usdtRate'),
      citicCard: fd.get('citicCard'),
      cmbCard: fd.get('cmbCard'),
      note: fd.get('note'),
    }]);
    setIsSnapshotModalOpen(false);
  };

  const handleAddRecord = (e, type) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const category = selectedCategory === 'new_custom' ? fd.get('custom_category') : selectedCategory;
    const newRecord = {
      id: Date.now(),
      date: fd.get('date'),
      amount: Number(fd.get('amount')),
      category,
      description: fd.get('description'),
    };
    if (type === 'expense') {
      if (selectedCategory === 'new_custom' && category && !categories.includes(category)) setCategories([...categories, category]);
      setExpenses([...expenses, newRecord]);
      setIsExpenseModalOpen(false);
    } else {
      if (selectedCategory === 'new_custom' && category && !incomeCategories.includes(category)) setIncomeCategories([...incomeCategories, category]);
      setIncomes([...incomes, newRecord]);
      setIsIncomeModalOpen(false);
    }
  };

  const deleteRecord = (setter, list, id) => {
     if(window.confirm("确定删除这条记录吗?")) setter(list.filter(i => i.id !== id));
  };

  // -----------------------------------------------------------------------------
  // 渲染逻辑
  // -----------------------------------------------------------------------------
  const renderContent = () => {
    switch(activeTab) {
      case 'dashboard':
        return (
          <div className="space-y-6 animate-fade-in pb-24">
            {/* 顶部主卡片 */}
            <div className="bg-gradient-to-br from-indigo-600 to-violet-700 rounded-[1.5rem] p-6 text-white shadow-xl shadow-indigo-200 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-8 -mt-8 blur-2xl"></div>
              <div className="absolute bottom-0 left-0 w-24 h-24 bg-indigo-500/30 rounded-full -ml-4 -mb-4 blur-xl"></div>
              
              <div className="relative z-10">
                <div className="flex justify-between items-start mb-2">
                  <span className="text-indigo-100 text-xs font-medium tracking-wider uppercase">总净资产</span>
                  <div className="text-xs bg-white/20 px-2 py-0.5 rounded text-indigo-50 backdrop-blur-sm">
                    {new Date().getMonth() + 1}月
                  </div>
                </div>
                <div className="text-3xl font-bold mb-6 tracking-tight">{formatCurrency(currentNetWorth)}</div>
                
                <div className="grid grid-cols-2 gap-4 border-t border-white/10 pt-4">
                  <div>
                    <div className="text-indigo-200 text-xs mb-1">较上期</div>
                    <div className="flex items-center text-sm font-semibold">
                      {netWorthChange >= 0 ? <ArrowUpRight className="w-3.5 h-3.5 mr-1 text-emerald-300"/> : <ArrowDownRight className="w-3.5 h-3.5 mr-1 text-rose-300"/>}
                      {formatCurrency(Math.abs(netWorthChange))}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-indigo-200 text-xs mb-1">当前负债</div>
                    <div className="text-sm font-semibold text-rose-200">
                      {formatCurrency(safeEvaluate(currentSnapshot.citicCard) + safeEvaluate(currentSnapshot.cmbCard))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 快捷操作区 */}
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => setIsIncomeModalOpen(true)} className="bg-white p-3 rounded-xl border border-slate-100 shadow-sm flex items-center justify-center space-x-2 active:scale-[0.98] transition-transform">
                <div className="bg-emerald-100 p-1.5 rounded-full text-emerald-600"><Plus size={16} strokeWidth={3} /></div>
                <span className="text-sm font-semibold text-slate-700">记收入</span>
              </button>
              <button onClick={() => setIsExpenseModalOpen(true)} className="bg-white p-3 rounded-xl border border-slate-100 shadow-sm flex items-center justify-center space-x-2 active:scale-[0.98] transition-transform">
                <div className="bg-rose-100 p-1.5 rounded-full text-rose-600"><Plus size={16} strokeWidth={3} /></div>
                <span className="text-sm font-semibold text-slate-700">记支出</span>
              </button>
            </div>

            {/* 图表区域 */}
            <div className="space-y-4">
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-50">
                <div className="flex items-center justify-between mb-4"><h3 className="text-sm font-bold text-slate-800 flex items-center"><TrendingUp className="w-4 h-4 mr-2 text-indigo-500"/> 资产趋势</h3></div>
                <div className="h-56 w-full -ml-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={trendData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="date" tick={{fontSize: 10, fill: '#94a3b8'}} tickLine={false} axisLine={false} dy={10} padding={{ left: 10, right: 10 }}/>
                      <YAxis tick={{fontSize: 10, fill: '#94a3b8'}} tickLine={false} axisLine={false} tickFormatter={(value) => value >= 10000 ? `${(value / 10000).toFixed(1)}万` : value} width={40}/>
                      <Tooltip contentStyle={{borderRadius: '12px', border:'none', boxShadow:'0 10px 15px -3px rgba(0, 0, 0, 0.1)', fontSize: '12px'}} cursor={{stroke: '#e2e8f0', strokeWidth: 1}} formatter={(value) => formatCurrency(value)}/>
                      <Line type="monotone" dataKey="netWorth" stroke="#6366F1" strokeWidth={3} dot={{r: 3, fill: '#6366F1', strokeWidth: 2, stroke: '#fff'}} activeDot={{r: 5}} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-50">
                <h3 className="text-sm font-bold text-slate-800 mb-4 flex items-center"><PieChartIcon className="w-4 h-4 mr-2 text-indigo-500"/> 资产分布</h3>
                <div className="flex items-center justify-between">
                  <div className="h-32 w-32 relative">
                    <ResponsiveContainer>
                      <PieChart>
                        <Pie data={assetDistributionData} innerRadius={40} outerRadius={60} paddingAngle={4} dataKey="value" stroke="none">
                          {assetDistributionData.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none"><span className="text-[10px] text-slate-400">分布</span></div>
                  </div>
                  <div className="flex-1 pl-6 space-y-2">
                    {assetDistributionData.map((entry, index) => (
                      <div key={entry.name} className="flex justify-between items-center text-xs">
                         <div className="flex items-center text-slate-500"><div className="w-2 h-2 rounded-full mr-2" style={{backgroundColor: COLORS[index]}}></div>{entry.name}</div>
                         <div className="font-semibold text-slate-700">{formatCurrency(entry.value)}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      case 'history':
        return (
          <div className="pb-24 animate-fade-in space-y-3">
            <div className="flex justify-between items-center mb-3 px-1 sticky top-0 bg-[#F8FAFC] z-10 py-2">
              <h2 className="text-lg font-bold text-slate-800">资产历史</h2>
              <button onClick={() => setIsSnapshotModalOpen(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-lg shadow-sm text-xs font-bold flex items-center active:scale-95 transition-all">
                <Plus size={14} className="mr-1"/> 记录
              </button>
            </div>
            {[...sortedSnapshots].reverse().map(s => (
              <div key={s.id} onClick={() => setViewingSnapshot(s)} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-50 active:bg-slate-50 transition-colors cursor-pointer group">
                <div className="flex justify-between items-center mb-3">
                  <div className="flex items-center space-x-2">
                    <div className="bg-indigo-50 p-2 rounded-lg text-indigo-600"><Calendar size={16} /></div>
                    <span className="text-slate-700 font-bold text-sm">{s.date}</span>
                  </div>
                  <div className="flex items-center">
                    <span className="text-indigo-600 font-bold text-lg">{formatCurrency(calculateNetWorth(s))}</span>
                    <ChevronRight size={16} className="text-slate-300 ml-1 group-hover:text-indigo-300 transition-colors"/>
                  </div>
                </div>
                <div className="flex justify-between text-xs text-slate-400 px-1">
                  <span>总资产: {formatCurrency(safeEvaluate(s.bankCash) + (safeEvaluate(s.alipayTotal) - safeEvaluate(s.alipayManaged)) + safeEvaluate(s.lentOut) + (safeEvaluate(s.cryptoUsdt) * safeEvaluate(s.usdtRate)))}</span>
                  <span className="text-rose-400">负债: -{formatCurrency(safeEvaluate(s.citicCard) + safeEvaluate(s.cmbCard))}</span>
                </div>
              </div>
            ))}
          </div>
        );

      case 'incomes':
      case 'expenses':
        const isIncome = activeTab === 'incomes';
        const list = isIncome ? filteredIncomes : filteredExpenses;
        const filter = isIncome ? incomeFilter : expenseFilter;
        const setFilter = isIncome ? setIncomeFilter : setExpenseFilter;
        const mainColor = isIncome ? 'text-emerald-600' : 'text-rose-600';
        const bgColor = isIncome ? 'bg-emerald-500' : 'bg-rose-500';
        const stats = isIncome ? filteredIncomeStats : filteredExpenseStats;

        return (
          <div className="pb-24 animate-fade-in space-y-4">
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-50 sticky top-0 z-10">
              <div className="flex justify-between items-center mb-4">
                 <div>
                   <div className="text-slate-400 text-xs mb-1 font-medium">当前时间段总计</div>
                   <div className={`text-3xl font-bold ${mainColor} tracking-tight`}>
                     {isIncome ? '+' : '-'}{formatCurrency(list.reduce((acc, cur) => acc + cur.amount, 0))}
                   </div>
                 </div>
                 <button onClick={() => isIncome ? setIsIncomeModalOpen(true) : setIsExpenseModalOpen(true)} className={`p-3 rounded-xl text-white shadow-md active:scale-95 transition-transform ${bgColor}`}><Plus size={20} strokeWidth={3} /></button>
              </div>
              <div className="bg-slate-50 p-2 rounded-xl flex items-center justify-between text-xs">
                <div className="flex items-center space-x-2 flex-1">
                  <Filter size={14} className="text-slate-400 ml-1"/>
                  <input type="date" className="bg-transparent border-none p-0 text-slate-600 w-24 font-medium focus:ring-0" value={filter.start} onChange={e => setFilter({...filter, start: e.target.value})} />
                  <span className="text-slate-300">to</span>
                  <input type="date" className="bg-transparent border-none p-0 text-slate-600 w-24 font-medium focus:ring-0" value={filter.end} onChange={e => setFilter({...filter, end: e.target.value})} />
                </div>
                {(filter.start || filter.end) && <button onClick={() => setFilter({start:'', end:''})} className="text-indigo-500 font-bold px-2">清除</button>}
              </div>
            </div>
            {stats.length > 0 && (
              <div className="flex space-x-3 overflow-x-auto pb-2 no-scrollbar px-1">
                {stats.slice(0, 5).map((stat, i) => (
                  <div key={stat.name} className="flex-shrink-0 bg-white pl-3 pr-4 py-2 rounded-xl border border-slate-50 shadow-sm text-xs flex items-center space-x-2">
                    <div className="w-1.5 h-8 rounded-full" style={{backgroundColor: (isIncome ? COLORS : EXPENSE_COLORS)[i % 6]}}></div>
                    <div>
                      <div className="text-slate-400 mb-0.5 scale-90 origin-left">{stat.name}</div>
                      <div className="font-bold text-slate-700">{formatCurrency(stat.value)}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="px-1">
              {list.map(item => (
                <div key={item.id} className="bg-white p-4 rounded-xl shadow-sm border border-slate-50 mb-3 flex justify-between items-center active:bg-slate-50 transition-all">
                  <div className="flex items-start space-x-3 overflow-hidden">
                    <div className={`p-2 rounded-full flex-shrink-0 ${isIncome ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                      {isIncome ? <Banknote size={18} /> : <CreditCard size={18} />}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center space-x-2">
                        <span className="font-semibold text-slate-800 text-sm truncate">{item.category}</span>
                        <span className="text-xs text-slate-400 font-normal">| {item.date}</span>
                      </div>
                      <div className="text-xs text-slate-500 truncate mt-0.5">{item.description || "无备注"}</div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end pl-2 flex-shrink-0">
                    <span className={`font-bold text-sm ${isIncome ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {isIncome ? '+' : '-'}{formatCurrency(item.amount)}
                    </span>
                    <button onClick={() => deleteRecord(isIncome ? setIncomes : setExpenses, isIncome ? incomes : expenses, item.id)} className="mt-1 text-slate-300 hover:text-rose-500 p-1"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              ))}
              {list.length === 0 && <div className="flex flex-col items-center justify-center py-12 text-slate-300"><div className="bg-slate-100 p-4 rounded-full mb-3"><Banknote size={32} className="opacity-50"/></div><div className="text-sm">暂无记录</div></div>}
            </div>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 select-none pb-safe" style={{ fontFamily: '"Noto Sans SC", sans-serif' }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;700&display=swap'); .no-scrollbar::-webkit-scrollbar { display: none; } .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }`}</style>

      {/* Header */}
      <div className="bg-white/80 backdrop-blur-md sticky top-0 z-20 px-5 py-4 flex justify-between items-center shadow-sm border-b border-slate-100/50">
        <div className="flex items-center text-indigo-700 font-bold text-lg tracking-tight"><Wallet className="w-6 h-6 mr-2 text-indigo-600" strokeWidth={2.5} /> AssetManager</div>
        <button 
          onClick={() => setIsSettingsModalOpen(true)}
          className="p-2 text-slate-400 hover:text-slate-600 bg-slate-50 hover:bg-slate-100 rounded-full transition-colors"
        >
          <Settings size={20} />
        </button>
      </div>

      <main className="px-4 py-5 max-w-md mx-auto">{renderContent()}</main>

      {/* Bottom Nav */}
      <div className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-lg border-t border-slate-200 pb-safe pt-2 px-2 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] z-30 grid grid-cols-4 gap-1">
        {['dashboard', 'history', 'incomes', 'expenses'].map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)} className={`flex flex-col items-center justify-center p-2 rounded-xl transition-all duration-300 ${activeTab === tab ? 'text-indigo-600 bg-indigo-50' : 'text-slate-400 hover:bg-slate-50'}`}>
            {tab === 'dashboard' && <Home size={22} strokeWidth={activeTab === tab ? 2.5 : 2} className="mb-1" />}
            {tab === 'history' && <History size={22} strokeWidth={activeTab === tab ? 2.5 : 2} className="mb-1" />}
            {tab === 'incomes' && <Banknote size={22} strokeWidth={activeTab === tab ? 2.5 : 2} className="mb-1" />}
            {tab === 'expenses' && <CreditCard size={22} strokeWidth={activeTab === tab ? 2.5 : 2} className="mb-1" />}
            <span className="text-[10px] font-medium">{{dashboard:'看板',history:'历史',incomes:'收入',expenses:'支出'}[tab]}</span>
          </button>
        ))}
      </div>

      {/* 设置 Modal (数据导入导出) */}
      {isSettingsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white w-full max-w-sm rounded-2xl p-6 shadow-2xl animate-scale-in">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-slate-800 flex items-center">
                <Settings className="w-5 h-5 mr-2 text-indigo-500" /> 数据管理
              </h3>
              <button onClick={() => setIsSettingsModalOpen(false)} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
            </div>
            
            <div className="space-y-4">
              <button 
                onClick={handleExportData}
                className="w-full flex items-center justify-between p-4 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition-colors border border-indigo-100 group"
              >
                <div className="flex items-center">
                  <div className="bg-white p-2 rounded-lg text-indigo-600 mr-3 shadow-sm group-hover:scale-110 transition-transform">
                    <Download size={20} />
                  </div>
                  <div className="text-left">
                    <div className="font-bold text-indigo-900">导出备份</div>
                    <div className="text-xs text-indigo-500">保存数据到本地文件</div>
                  </div>
                </div>
                <ChevronRight size={18} className="text-indigo-300" />
              </button>

              <div className="relative">
                <input 
                  type="file" 
                  accept=".json" 
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" 
                  ref={fileInputRef}
                  onChange={handleImportData}
                />
                <div className="w-full flex items-center justify-between p-4 bg-emerald-50 hover:bg-emerald-100 rounded-xl transition-colors border border-emerald-100 group">
                  <div className="flex items-center">
                    <div className="bg-white p-2 rounded-lg text-emerald-600 mr-3 shadow-sm group-hover:scale-110 transition-transform">
                      <Upload size={20} />
                    </div>
                    <div className="text-left">
                      <div className="font-bold text-emerald-900">导入备份</div>
                      <div className="text-xs text-emerald-500">从文件恢复数据</div>
                    </div>
                  </div>
                  <ChevronRight size={18} className="text-emerald-300" />
                </div>
              </div>
              
              <div className="mt-6 p-3 bg-slate-50 rounded-lg text-xs text-slate-400 leading-relaxed flex items-start">
                <FileJson className="w-4 h-4 mr-2 flex-shrink-0 mt-0.5" />
                <span>
                  数据将以 JSON 格式导出。换手机时，请先在新手机上安装本应用，然后将导出的文件发送到新手机并使用“导入备份”功能。
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 资产快照详情 Modal (现在是详细表单模式) */}
      {viewingSnapshot && (
        <div className="fixed inset-0 z-50 bg-white z-[60] overflow-y-auto animate-fade-in">
          <div className="sticky top-0 bg-white/90 backdrop-blur border-b border-slate-100 px-5 py-4 flex justify-between items-center shadow-sm">
            <h2 className="text-lg font-bold text-slate-800 flex items-center"><Edit3 size={18} className="mr-2 text-indigo-500"/> 记录详情</h2>
            <button onClick={() => setViewingSnapshot(null)} className="p-2 bg-slate-100 rounded-full text-slate-500"><X size={20}/></button>
          </div>
          
          <div className="p-5 space-y-6 pb-20 max-w-md mx-auto">
             {/* 汇总卡片 */}
             <div className="p-5 bg-gradient-to-r from-indigo-50 to-blue-50 rounded-2xl flex justify-between items-center border border-indigo-100">
               <div>
                 <div className="text-indigo-800 font-bold text-sm mb-1">净资产总额</div>
                 <div className="text-xs text-indigo-400">{viewingSnapshot.date}</div>
               </div>
               <span className="text-3xl font-bold text-indigo-600">{formatCurrency(calculateNetWorth(viewingSnapshot))}</span>
             </div>

             {/* 详细表单 (只读模式，但能看到公式) */}
             <div className="space-y-4">
               <h3 className="text-sm font-bold text-indigo-600 flex items-center"><Landmark size={16} className="mr-2"/>核心资金</h3>
               <div className="grid grid-cols-2 gap-4">
                 <div><label className="text-xs text-slate-500 mb-1 block">支付宝总额</label><MathInput readOnly defaultValue={viewingSnapshot.alipayTotal} className="w-full p-3 bg-white border border-slate-200 rounded-xl text-sm" /></div>
                 <div><label className="text-xs text-slate-500 mb-1 block text-rose-500">代人理财(减)</label><MathInput readOnly defaultValue={viewingSnapshot.alipayManaged} className="w-full p-3 bg-white border border-rose-200 rounded-xl text-sm text-rose-600" /></div>
                 <div className="col-span-2"><label className="text-xs text-slate-500 mb-1 block">银行卡+微信</label><MathInput readOnly defaultValue={viewingSnapshot.bankCash} className="w-full p-3 bg-white border border-slate-200 rounded-xl text-sm" /></div>
                 <div className="col-span-2"><label className="text-xs text-slate-500 mb-1 block">外借资产</label><MathInput readOnly defaultValue={viewingSnapshot.lentOut} className="w-full p-3 bg-white border border-slate-200 rounded-xl text-sm" /></div>
               </div>
             </div>

             <div className="space-y-4">
               <h3 className="text-sm font-bold text-amber-500 flex items-center"><Bitcoin size={16} className="mr-2"/>虚拟资产</h3>
               <div className="flex gap-4">
                 <div className="flex-1"><label className="text-xs text-slate-500 mb-1 block">数量</label><MathInput readOnly defaultValue={viewingSnapshot.cryptoUsdt} className="w-full p-3 bg-white border border-amber-200 rounded-xl text-sm" /></div>
                 <div className="w-1/3"><label className="text-xs text-slate-500 mb-1 block">汇率</label><input readOnly defaultValue={viewingSnapshot.usdtRate} className="w-full p-3 bg-slate-100 border-transparent rounded-xl text-sm text-slate-500"/></div>
               </div>
             </div>

             <div className="space-y-4">
               <h3 className="text-sm font-bold text-rose-500 flex items-center"><CreditCard size={16} className="mr-2"/>信用卡负债</h3>
               <div className="flex gap-4">
                 <div className="flex-1"><label className="text-xs text-slate-500 mb-1 block">中信</label><MathInput readOnly defaultValue={viewingSnapshot.citicCard} className="w-full p-3 bg-white border border-rose-200 rounded-xl text-sm" /></div>
                 <div className="flex-1"><label className="text-xs text-slate-500 mb-1 block">招商</label><MathInput readOnly defaultValue={viewingSnapshot.cmbCard} className="w-full p-3 bg-white border border-rose-200 rounded-xl text-sm" /></div>
               </div>
             </div>
             
             {viewingSnapshot.note && (
               <div><label className="text-xs text-slate-500 mb-1 block">备注</label><div className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-700">{viewingSnapshot.note}</div></div>
             )}

             <button onClick={() => { deleteRecord(setSnapshots, snapshots, viewingSnapshot.id); setViewingSnapshot(null); }} className="w-full py-4 text-rose-500 font-bold border border-rose-100 bg-rose-50 rounded-xl active:scale-[0.98] transition-transform flex items-center justify-center"><Trash2 size={18} className="mr-2"/> 删除此记录</button>
          </div>
        </div>
      )}

      {/* 资产录入 Modal (支持公式) */}
      {isSnapshotModalOpen && (
        <div className="fixed inset-0 z-50 bg-white z-[60] overflow-y-auto animate-fade-in">
          <div className="sticky top-0 bg-white/90 backdrop-blur border-b border-slate-100 px-5 py-4 flex justify-between items-center shadow-sm">
            <h2 className="text-lg font-bold text-slate-800">记录资产快照</h2>
            <button onClick={() => setIsSnapshotModalOpen(false)} className="p-2 bg-slate-100 rounded-full text-slate-500"><X size={20}/></button>
          </div>
          <form onSubmit={handleAddSnapshot} className="p-5 space-y-6 pb-20 max-w-md mx-auto">
             <div>
               <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">记录日期</label>
               <input type="date" name="date" required defaultValue={new Date().toISOString().split('T')[0]} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-700 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500" />
             </div>
             
             <div className="space-y-4">
               <h3 className="text-sm font-bold text-indigo-600 flex items-center"><Landmark size={16} className="mr-2"/>核心资金</h3>
               <div className="grid grid-cols-2 gap-4">
                 <div><label className="text-xs text-slate-500 mb-1 block">支付宝总额</label><MathInput name="alipayTotal" className="w-full p-3 bg-white border border-slate-200 rounded-xl text-sm" placeholder="支持 100+200"/></div>
                 <div><label className="text-xs text-slate-500 mb-1 block text-rose-500">代人理财(减)</label><MathInput name="alipayManaged" className="w-full p-3 bg-white border border-rose-200 rounded-xl text-sm text-rose-600" placeholder="0"/></div>
                 <div className="col-span-2"><label className="text-xs text-slate-500 mb-1 block">银行卡+微信</label><MathInput name="bankCash" className="w-full p-3 bg-white border border-slate-200 rounded-xl text-sm" placeholder="例如: 招行5k+微信2k"/></div>
                 <div className="col-span-2"><label className="text-xs text-slate-500 mb-1 block">外借资产</label><MathInput name="lentOut" className="w-full p-3 bg-white border border-slate-200 rounded-xl text-sm" placeholder="0"/></div>
               </div>
             </div>

             <div className="space-y-4">
               <h3 className="text-sm font-bold text-amber-500 flex items-center"><Bitcoin size={16} className="mr-2"/>虚拟资产 (USDT)</h3>
               <div className="flex gap-4">
                 <div className="flex-1"><label className="text-xs text-slate-500 mb-1 block">数量</label><MathInput name="cryptoUsdt" className="w-full p-3 bg-white border border-amber-200 rounded-xl text-sm" placeholder="0"/></div>
                 <div className="w-1/3"><label className="text-xs text-slate-500 mb-1 block">汇率</label><input type="number" step="0.01" name="usdtRate" defaultValue="7.2" className="w-full p-3 bg-white border border-amber-200 rounded-xl text-sm"/></div>
               </div>
             </div>

             <div className="space-y-4">
               <h3 className="text-sm font-bold text-rose-500 flex items-center"><CreditCard size={16} className="mr-2"/>信用卡负债</h3>
               <div className="flex gap-4">
                 <div className="flex-1"><label className="text-xs text-slate-500 mb-1 block">中信</label><MathInput name="citicCard" className="w-full p-3 bg-white border border-rose-200 rounded-xl text-sm" placeholder="0"/></div>
                 <div className="flex-1"><label className="text-xs text-slate-500 mb-1 block">招商</label><MathInput name="cmbCard" className="w-full p-3 bg-white border border-rose-200 rounded-xl text-sm" placeholder="0"/></div>
               </div>
             </div>
             
             <div><label className="text-xs text-slate-500 mb-1 block">备注</label><input type="text" name="note" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm" placeholder="选填..." /></div>

             <button type="submit" className="w-full bg-indigo-600 text-white py-4 rounded-xl font-bold shadow-lg shadow-indigo-200 active:scale-[0.98] transition-transform">保存记录</button>
          </form>
        </div>
      )}

      {/* 收入/支出 录入 Modal */}
      {(isExpenseModalOpen || isIncomeModalOpen) && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white w-full rounded-t-3xl p-6 animate-slide-up pb-safe shadow-2xl max-w-md mx-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className={`text-xl font-bold flex items-center ${isIncomeModalOpen ? 'text-emerald-600' : 'text-rose-600'}`}>
                {isIncomeModalOpen ? <Banknote className="mr-2"/> : <CreditCard className="mr-2"/>}
                {isIncomeModalOpen ? '记录收入' : '记录支出'}
              </h2>
              <button onClick={() => isIncomeModalOpen ? setIsIncomeModalOpen(false) : setIsExpenseModalOpen(false)} className="p-2 bg-slate-100 rounded-full text-slate-500 hover:bg-slate-200"><X size={20}/></button>
            </div>
            <form onSubmit={(e) => handleAddRecord(e, isIncomeModalOpen ? 'income' : 'expense')} className="space-y-5">
               <div className="flex gap-4">
                  <div className="w-1/3">
                    <label className="block text-xs font-bold text-slate-400 mb-2 uppercase tracking-wide">日期</label>
                    <input type="date" name="date" required defaultValue={new Date().toISOString().split('T')[0]} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-medium text-sm text-center" />
                  </div>
                  <div className="flex-1">
                    <label className="block text-xs font-bold text-slate-400 mb-2 uppercase tracking-wide">金额</label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">¥</span>
                      <input type="number" name="amount" required placeholder="0" className="w-full p-3 pl-8 bg-slate-50 border border-slate-200 rounded-xl font-bold text-lg focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 outline-none" />
                    </div>
                  </div>
               </div>
               
               <div>
                  <label className="block text-xs font-bold text-slate-400 mb-2 uppercase tracking-wide">分类</label>
                  <div className="flex gap-2">
                    <select 
                      name="category" 
                      className="flex-1 p-3 bg-slate-50 border border-slate-200 rounded-xl appearance-none outline-none focus:border-indigo-400"
                      value={selectedCategory} 
                      onChange={e => setSelectedCategory(e.target.value)}
                    >
                      {(isIncomeModalOpen ? incomeCategories : categories).map(c => <option key={c} value={c}>{c}</option>)}
                      <option value="new_custom">+ 新建分类</option>
                    </select>
                    
                    {/* 分类删除按钮：仅当选中非默认分类时显示 */}
                    {selectedCategory && selectedCategory !== 'new_custom' && !(isIncomeModalOpen ? DEFAULT_INCOME_CATEGORIES : DEFAULT_CATEGORIES).includes(selectedCategory) && (
                      <button 
                        type="button" 
                        onClick={() => handleDeleteCategory(isIncomeModalOpen ? 'income' : 'expense', selectedCategory)} 
                        className="p-3 bg-rose-50 border border-rose-100 text-rose-500 rounded-xl active:scale-95"
                      >
                        <Trash2 size={20}/>
                      </button>
                    )}
                  </div>
                  {selectedCategory === 'new_custom' && <input name="custom_category" placeholder="输入新分类名称" className="w-full mt-3 p-3 border-2 border-indigo-100 rounded-xl focus:border-indigo-400 outline-none" />}
               </div>

               <div>
                 <label className="block text-xs font-bold text-slate-400 mb-2 uppercase tracking-wide">说明</label>
                 <input name="description" placeholder="例如：年终奖 / 买手机" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:border-indigo-400 outline-none" />
               </div>

               <button type="submit" className={`w-full py-4 rounded-xl font-bold text-white shadow-lg mt-2 active:scale-[0.98] transition-transform ${isIncomeModalOpen ? 'bg-emerald-500 shadow-emerald-200' : 'bg-rose-500 shadow-rose-200'}`}>
                 确认保存
               </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}