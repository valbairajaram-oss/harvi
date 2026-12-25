import { useMemo, useState } from 'react';
import {
  Download,
  Flame,
  GraduationCap,
  HeartHandshake,
  PiggyBank,
  TrendingUp,
  User,
} from 'lucide-react';
import { downloadCalculatorPdf } from '../api/calculators';
import { WhatsAppIcon } from './WhatsAppIcon';

type CalcTab = 'sip' | 'child' | 'retirement' | 'addiction' | 'hlv';

function formatINR(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '₹0';
  return `₹${Math.round(value).toLocaleString('en-IN')}`;
}

function calcFutureValueSIP(monthly: number, annualRatePct: number, years: number): number {
  if (monthly <= 0 || years <= 0) return 0;
  const n = years * 12;
  const r = annualRatePct / 100 / 12;
  if (r === 0) return monthly * n;
  return monthly * ((Math.pow(1 + r, n) - 1) / r) * (1 + r);
}

function calcRequiredMonthlySIP(targetAmount: number, annualRatePct: number, years: number): number {
  if (targetAmount <= 0 || years <= 0) return 0;
  const n = years * 12;
  const r = annualRatePct / 100 / 12;
  if (r === 0) return targetAmount / n;
  const factor = ((Math.pow(1 + r, n) - 1) / r) * (1 + r);
  return factor > 0 ? targetAmount / factor : 0;
}

const DEFAULT_CHILD_STAGES = [
  { id: 'std11', label: 'ધોરણ 11 (Std 11)', targetAge: 16, todayCost: 60000 },
  { id: 'std12', label: 'ધોરણ 12 (Std 12)', targetAge: 17, todayCost: 75000 },
  { id: 'college', label: 'કોલેજ (FY / SY / TY - 3 વર્ષ)', targetAge: 18, todayCost: 300000 },
  { id: 'masters', label: 'માસ્ટર ડિગ્રી (Post Graduation)', targetAge: 21, todayCost: 500000 },
  { id: 'marriage', label: 'લગ્ન ખર્ચ (Marriage)', targetAge: 24, todayCost: 1200000 },
];

export function CalculatorsSection({
  onOpenWhatsApp,
}: {
  onOpenWhatsApp: (message: string) => void;
}) {
  const [calcTab, setCalcTab] = useState<CalcTab>('sip');
  const [clientName, setClientName] = useState('');
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  // 1. SIP Calculator
  const [sipMonthly, setSipMonthly] = useState(5000);
  const [sipYears, setSipYears] = useState(15);
  const [sipRate, setSipRate] = useState(12);

  // 2. Child Education & Marriage Calculator (with editable today's costs!)
  const [childAge, setChildAge] = useState(5);
  const [childReturnRate, setChildReturnRate] = useState(12);
  const [childInflation, setChildInflation] = useState(7);
  const [childTodayCosts, setChildTodayCosts] = useState<Record<string, number>>(() =>
    Object.fromEntries(DEFAULT_CHILD_STAGES.map((s) => [s.id, s.todayCost]))
  );

  // 3. Retirement Calculator
  const [currentAge, setCurrentAge] = useState(32);
  const [retireAge, setRetireAge] = useState(60);
  const [monthlyExpense, setMonthlyExpense] = useState(30000);
  const [retireInflation, setRetireInflation] = useState(6);
  const [retireReturn, setRetireReturn] = useState(12);

  // 4. Addiction Expense -> Generation-to-Generation Pension Calculator
  const [addictAge, setAddictAge] = useState(25);
  const [dailyAddictionCost, setDailyAddictionCost] = useState(50);
  const [addictYears, setAddictYears] = useState(30);
  const [addictReturnRate, setAddictReturnRate] = useState(10);
  const [swpAnnualRate, setSwpAnnualRate] = useState(8);

  // 5. Human Life Value (HLV) Calculator
  const [hlvAge, setHlvAge] = useState(32);
  const [hlvRetireAge, setHlvRetireAge] = useState(60);
  const [hlvAnnualIncome, setHlvAnnualIncome] = useState(600000);
  const [hlvPersonalExpense, setHlvPersonalExpense] = useState(150000);
  const [hlvExistingCover, setHlvExistingCover] = useState(500000);
  const [hlvLoans, setHlvLoans] = useState(0);
  const [hlvDiscountRate, setHlvDiscountRate] = useState(8);

  const clientLine = clientName.trim() ? `ગ્રાહકનું નામ: ${clientName.trim()}\n` : '';

  // 1. SIP Stats
  const sipStats = useMemo(() => {
    const invested = sipMonthly * sipYears * 12;
    const total = calcFutureValueSIP(sipMonthly, sipRate, sipYears);
    const gain = Math.max(0, total - invested);
    return { invested, total, gain };
  }, [sipMonthly, sipRate, sipYears]);

  // 2. Child Education & Marriage Stats
  const childMilestones = useMemo(() => {
    return DEFAULT_CHILD_STAGES.map((s) => {
      const todayCost = Math.max(0, Number(childTodayCosts[s.id]) || 0);
      const yearsLeft = Math.max(1, s.targetAge - childAge);
      const futureCost = todayCost * Math.pow(1 + childInflation / 100, yearsLeft);
      const monthlySipNeeded = calcRequiredMonthlySIP(futureCost, childReturnRate, yearsLeft);
      return { ...s, todayCost, yearsLeft, futureCost, monthlySipNeeded };
    });
  }, [childAge, childInflation, childReturnRate, childTodayCosts]);

  const childTotals = useMemo(() => {
    const totalFutureCost = childMilestones.reduce((acc, m) => acc + m.futureCost, 0);
    const totalMonthlySip = childMilestones.reduce((acc, m) => acc + m.monthlySipNeeded, 0);
    return { totalFutureCost, totalMonthlySip };
  }, [childMilestones]);

  // 3. Retirement Stats
  const retirementStats = useMemo(() => {
    const yearsToRetire = Math.max(1, retireAge - currentAge);
    const futureMonthlyExpense =
      monthlyExpense * Math.pow(1 + retireInflation / 100, yearsToRetire);
    const postYears = 25;
    const realMonthlyRate = 0.02 / 12;
    const months = postYears * 12;
    const corpusNeeded =
      futureMonthlyExpense * ((1 - Math.pow(1 + realMonthlyRate, -months)) / realMonthlyRate);
    const monthlySipNeeded = calcRequiredMonthlySIP(corpusNeeded, retireReturn, yearsToRetire);
    return { yearsToRetire, futureMonthlyExpense, corpusNeeded, monthlySipNeeded };
  }, [currentAge, retireAge, monthlyExpense, retireInflation, retireReturn]);

  // 4. Addiction Expense -> Generation-to-Generation Pension Stats
  const addictionStats = useMemo(() => {
    const monthlySaved = dailyAddictionCost * 30;
    const yearlySaved = dailyAddictionCost * 365;
    const totalInvested = monthlySaved * addictYears * 12;
    const corpus = calcFutureValueSIP(monthlySaved, addictReturnRate, addictYears);
    const monthlyPension = (corpus * (swpAnnualRate / 100)) / 12;
    const endAge = addictAge + addictYears;
    const milestones = [5, 10, 15, 20, 25, 30, 40, 50].map((yr) => {
      const val = calcFutureValueSIP(monthlySaved, addictReturnRate, yr);
      const pen = (val * (swpAnnualRate / 100)) / 12;
      return { years: yr, corpus: val, monthlyPension: pen };
    });
    return {
      monthlySaved,
      yearlySaved,
      totalInvested,
      corpus,
      monthlyPension,
      endAge,
      milestones,
    };
  }, [addictAge, dailyAddictionCost, addictYears, addictReturnRate, swpAnnualRate]);

  // 5. Human Life Value (HLV) Stats
  const hlvStats = useMemo(() => {
    const workingYears = Math.max(1, hlvRetireAge - hlvAge);
    const netAnnualContribution = Math.max(0, hlvAnnualIncome - hlvPersonalExpense);
    const r = hlvDiscountRate / 100;
    const pvOfFutureIncome =
      r > 0
        ? netAnnualContribution * ((1 - Math.pow(1 + r, -workingYears)) / r)
        : netAnnualContribution * workingYears;
    const totalHlv = pvOfFutureIncome + Math.max(0, hlvLoans);
    const additionalCoverNeeded = Math.max(0, totalHlv - Math.max(0, hlvExistingCover));
    return { workingYears, netAnnualContribution, pvOfFutureIncome, totalHlv, additionalCoverNeeded };
  }, [
    hlvAge,
    hlvRetireAge,
    hlvAnnualIncome,
    hlvPersonalExpense,
    hlvExistingCover,
    hlvLoans,
    hlvDiscountRate,
  ]);

  const handleDownloadPdf = async (
    payload: Parameters<typeof downloadCalculatorPdf>[0],
    fileName: string
  ) => {
    setDownloadingPdf(true);
    try {
      await downloadCalculatorPdf({ ...payload, clientName: clientName.trim() }, fileName);
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <section id="calculators" className="bg-white border-y border-[#E5DEC9] py-14 px-4">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[#B8923A]">
            Interactive Calculators
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0B2341]">
            ફાઇનાન્સિયલ પ્લાનિંગ કેલ્ક્યુલેટર્સ
          </h2>
          <p className="text-sm text-slate-600">
            તમારા ભવિષ્યના લક્ષ્યો માટે ગણતરી કરો અને સીધી PDF રિપોર્ટ ડાઉનલોડ કરો.
          </p>
        </div>

        {/* Client Name Bar for All Calculators */}
        <div className="bg-[#FAF7F0] rounded-2xl border border-[#E5DEC9] p-3.5 sm:p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#0B2341] shrink-0">
            <User className="w-4 h-4 text-[#B8923A]" />
            <span>ગ્રાહકનું નામ (PDF / WhatsApp રિપોર્ટ માટે):</span>
          </div>
          <input
            type="text"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            placeholder="દા.ત. રમેશભાઈ"
            className="flex-1 px-3.5 py-2 rounded-xl border border-[#E5DEC9] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#B8923A]"
          />
        </div>

        {/* 5 Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          <button
            type="button"
            onClick={() => setCalcTab('sip')}
            className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-2xl text-xs sm:text-sm font-bold border transition cursor-pointer ${calcTab === 'sip'
                ? 'bg-[#0B2341] text-white border-[#0B2341] shadow'
                : 'bg-[#FAF7F0] text-[#0B2341] border-[#E5DEC9]'
              }`}
          >
            <TrendingUp className="w-4 h-4 text-[#E5C76B] shrink-0" />
            <span>SIP</span>
          </button>
          <button
            type="button"
            onClick={() => setCalcTab('child')}
            className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-2xl text-xs sm:text-sm font-bold border transition cursor-pointer ${calcTab === 'child'
                ? 'bg-[#0B2341] text-white border-[#0B2341] shadow'
                : 'bg-[#FAF7F0] text-[#0B2341] border-[#E5DEC9]'
              }`}
          >
            <GraduationCap className="w-4 h-4 text-[#E5C76B] shrink-0" />
            <span>ચાઇલ્ડ & મેરેજ</span>
          </button>
          <button
            type="button"
            onClick={() => setCalcTab('retirement')}
            className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-2xl text-xs sm:text-sm font-bold border transition cursor-pointer ${calcTab === 'retirement'
                ? 'bg-[#0B2341] text-white border-[#0B2341] shadow'
                : 'bg-[#FAF7F0] text-[#0B2341] border-[#E5DEC9]'
              }`}
          >
            <PiggyBank className="w-4 h-4 text-[#E5C76B] shrink-0" />
            <span>રિટાયરમેન્ટ</span>
          </button>
          <button
            type="button"
            onClick={() => setCalcTab('addiction')}
            className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-2xl text-xs sm:text-sm font-bold border transition cursor-pointer ${calcTab === 'addiction'
                ? 'bg-[#0B2341] text-white border-[#0B2341] shadow'
                : 'bg-[#FAF7F0] text-[#0B2341] border-[#E5DEC9]'
              }`}
          >
            <Flame className="w-4 h-4 text-[#E5C76B] shrink-0" />
            <span>વ્યસન → પેન્શન</span>
          </button>
          <button
            type="button"
            onClick={() => setCalcTab('hlv')}
            className={`col-span-2 sm:col-span-1 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-2xl text-xs sm:text-sm font-bold border transition cursor-pointer ${calcTab === 'hlv'
                ? 'bg-[#0B2341] text-white border-[#0B2341] shadow'
                : 'bg-[#FAF7F0] text-[#0B2341] border-[#E5DEC9]'
              }`}
          >
            <HeartHandshake className="w-4 h-4 text-[#E5C76B] shrink-0" />
            <span>Human Life Value</span>
          </button>
        </div>

        {/* Tab 1: SIP Calculator */}
        {calcTab === 'sip' && (
          <div className="bg-[#FAF7F0] rounded-3xl border border-[#E5DEC9] p-6 grid md:grid-cols-2 gap-6 items-center">
            <div className="space-y-4">
              <div>
                <label className="flex justify-between text-sm font-semibold mb-1.5">
                  <span>માસિક SIP રકમ (₹)</span>
                  <span className="text-[#B8923A]">{formatINR(sipMonthly)}</span>
                </label>
                <input
                  type="range"
                  min={500}
                  max={100000}
                  step={500}
                  value={sipMonthly}
                  onChange={(e) => setSipMonthly(Number(e.target.value))}
                  className="w-full accent-[#0B2341]"
                />
              </div>
              <div>
                <label className="flex justify-between text-sm font-semibold mb-1.5">
                  <span>સમયગાળો (વર્ષ)</span>
                  <span className="text-[#B8923A]">{sipYears} વર્ષ</span>
                </label>
                <input
                  type="range"
                  min={1}
                  max={40}
                  value={sipYears}
                  onChange={(e) => setSipYears(Number(e.target.value))}
                  className="w-full accent-[#0B2341]"
                />
              </div>
              <div>
                <label className="flex justify-between text-sm font-semibold mb-1.5">
                  <span>અંદાજિત વાર્ષિક વ્યાજદર (%)</span>
                  <span className="text-[#B8923A]">{sipRate}%</span>
                </label>
                <input
                  type="range"
                  min={6}
                  max={20}
                  step={0.5}
                  value={sipRate}
                  onChange={(e) => setSipRate(Number(e.target.value))}
                  className="w-full accent-[#0B2341]"
                />
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#E5DEC9] p-5 space-y-3 shadow-sm">
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">કુલ રોકાણ (Invested):</span>
                <span className="font-bold">{formatINR(sipStats.invested)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">અંદાજિત વળતર (Gain):</span>
                <span className="font-bold text-emerald-600">{formatINR(sipStats.gain)}</span>
              </div>
              <div className="pt-3 border-t border-[#E5DEC9] flex justify-between items-center">
                <span className="font-bold text-[#0B2341]">કુલ અંદાજિત રકમ:</span>
                <span className="text-2xl font-extrabold text-[#B8923A]">
                  {formatINR(sipStats.total)}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    onOpenWhatsApp(
                      `નમસ્તે HARVI ટીમ,\n${clientLine}મેં SIP કેલ્ક્યુલેટરમાં ગણતરી કરી:\n• માસિક SIP: ${formatINR(sipMonthly)}\n• સમયગાળો: ${sipYears} વર્ષ (${sipRate}%)\n• કુલ રોકાણ: ${formatINR(sipStats.invested)}\n• અંદાજિત રકમ: ${formatINR(sipStats.total)}\n\nમારે SIP શરૂ કરવી છે.`
                    )
                  }
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-bold cursor-pointer"
                >
                  <WhatsAppIcon className="w-4 h-4" />
                  WhatsApp પર મેળવો
                </button>
                <button
                  type="button"
                  disabled={downloadingPdf}
                  onClick={() =>
                    handleDownloadPdf(
                      {
                        calculatorTitle: 'SIP કેલ્ક્યુલેટર રિપોર્ટ (SIP Investment Plan)',
                        inputs: [
                          { label: 'માસિક SIP રકમ', value: formatINR(sipMonthly) },
                          { label: 'સમયગાળો', value: `${sipYears} વર્ષ` },
                          { label: 'અંદાજિત વાર્ષિક વ્યાજદર', value: `${sipRate}%` },
                        ],
                        highlights: [
                          { label: 'કુલ રોકાણ (Total Invested)', value: formatINR(sipStats.invested) },
                          { label: 'અંદાજિત વળતર (Estimated Gain)', value: formatINR(sipStats.gain) },
                          { label: 'કુલ અંદાજિત રકમ (Total Value)', value: formatINR(sipStats.total) },
                        ],
                      },
                      'sip-calculation-report.pdf'
                    )
                  }
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#0B2341] hover:bg-[#14355E] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  <Download className="w-4 h-4 text-[#E5C76B]" />
                  PDF ડાઉનલોડ કરો
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Child Education & Marriage Calculator (Editable Today's Cost!) */}
        {calcTab === 'child' && (
          <div className="bg-[#FAF7F0] rounded-3xl border border-[#E5DEC9] p-6 space-y-5">
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">બાળકની હાલની ઉંમર (વર્ષ)</label>
                <input
                  type="number"
                  min={0}
                  max={15}
                  value={childAge}
                  onChange={(e) =>
                    setChildAge(Math.max(0, Math.min(15, Number(e.target.value) || 0)))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#E5DEC9] bg-white text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">અંદાજિત ફુગાવો (%)</label>
                <input
                  type="number"
                  min={4}
                  max={12}
                  value={childInflation}
                  onChange={(e) => setChildInflation(Number(e.target.value) || 7)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E5DEC9] bg-white text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">અંદાજિત વળતર (%)</label>
                <input
                  type="number"
                  min={8}
                  max={18}
                  value={childReturnRate}
                  onChange={(e) => setChildReturnRate(Number(e.target.value) || 12)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E5DEC9] bg-white text-sm font-semibold"
                />
              </div>
            </div>

            <div className="overflow-x-auto bg-white rounded-2xl border border-[#E5DEC9]">
              <table className="w-full text-xs sm:text-sm text-left">
                <thead className="bg-[#0B2341] text-white">
                  <tr>
                    <th className="p-3">તબક્કો</th>
                    <th className="p-3">બાકી વર્ષ</th>
                    <th className="p-3">આજનો ખર્ચ (Editable ₹)</th>
                    <th className="p-3">ભવિષ્યનો અંદાજિત ખર્ચ</th>
                    <th className="p-3">જરૂરી માસિક SIP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5DEC9]">
                  {childMilestones.map((m) => (
                    <tr key={m.id}>
                      <td className="p-3 font-semibold">{m.label}</td>
                      <td className="p-3">{m.yearsLeft} વર્ષ</td>
                      <td className="p-2.5">
                        <input
                          type="number"
                          min={0}
                          step={5000}
                          value={childTodayCosts[m.id] ?? m.todayCost}
                          onChange={(e) =>
                            setChildTodayCosts((prev) => ({
                              ...prev,
                              [m.id]: Math.max(0, Number(e.target.value) || 0),
                            }))
                          }
                          className="w-28 sm:w-32 px-2.5 py-1.5 rounded-lg border border-[#D4AF37]/60 bg-[#FAF7F0] text-xs sm:text-sm font-bold text-[#0B2341]"
                        />
                      </td>
                      <td className="p-3 font-bold text-[#0B2341]">{formatINR(m.futureCost)}</td>
                      <td className="p-3 font-bold text-emerald-700">
                        {formatINR(m.monthlySipNeeded)}/માસ
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-white rounded-2xl border border-[#E5DEC9] p-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs text-slate-600">
                  કુલ ભવિષ્યનો અંદાજિત ખર્ચ:{' '}
                  <strong className="text-[#0B2341]">
                    {formatINR(childTotals.totalFutureCost)}
                  </strong>
                </div>
                <div className="text-sm font-bold text-[#B8923A] mt-0.5">
                  અત્યારે જરૂરી કુલ માસિક SIP: {formatINR(childTotals.totalMonthlySip)}/માસ
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onOpenWhatsApp(
                      `નમસ્તે HARVI ટીમ,\n${clientLine}બાળકની ઉંમર ${childAge} વર્ષ માટે એજ્યુકેશન અને મેરેજ પ્લાનિંગમાં કુલ અંદાજિત ખર્ચ ${formatINR(childTotals.totalFutureCost)} અને જરૂરી SIP ${formatINR(childTotals.totalMonthlySip)}/માસ આવે છે. મારે પ્લાનિંગ કરવું છે.`
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-bold cursor-pointer"
                >
                  <WhatsAppIcon className="w-4 h-4" />
                  WhatsApp પર પૂછો
                </button>
                <button
                  type="button"
                  disabled={downloadingPdf}
                  onClick={() =>
                    handleDownloadPdf(
                      {
                        calculatorTitle: 'ચાઇલ્ડ એજ્યુકેશન અને મેરેજ પ્લાનિંગ રિપોર્ટ',
                        inputs: [
                          { label: 'બાળકની હાલની ઉંમર', value: `${childAge} વર્ષ` },
                          { label: 'અંદાજિત ફુગાવો', value: `${childInflation}%` },
                          { label: 'અંદાજિત વળતર', value: `${childReturnRate}%` },
                        ],
                        highlights: [
                          {
                            label: 'કુલ ભવિષ્યનો અંદાજિત ખર્ચ',
                            value: formatINR(childTotals.totalFutureCost),
                          },
                          {
                            label: 'અત્યારે જરૂરી કુલ માસિક SIP',
                            value: `${formatINR(childTotals.totalMonthlySip)} / માસ`,
                          },
                        ],
                        table: {
                          headers: ['તબક્કો', 'બાકી વર્ષ', 'આજનો ખર્ચ', 'ભવિષ્યનો ખર્ચ', 'માસિક SIP'],
                          rows: childMilestones.map((m) => [
                            m.label,
                            `${m.yearsLeft} વર્ષ`,
                            formatINR(m.todayCost),
                            formatINR(m.futureCost),
                            `${formatINR(m.monthlySipNeeded)}/માસ`,
                          ]),
                        },
                      },
                      'child-education-marriage-plan.pdf'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0B2341] hover:bg-[#14355E] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  <Download className="w-4 h-4 text-[#E5C76B]" />
                  PDF ડાઉનલોડ કરો
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Retirement Planning Calculator */}
        {calcTab === 'retirement' && (
          <div className="bg-[#FAF7F0] rounded-3xl border border-[#E5DEC9] p-6 grid md:grid-cols-2 gap-6 items-center">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">હાલની ઉંમર</label>
                  <input
                    type="number"
                    min={18}
                    max={58}
                    value={currentAge}
                    onChange={(e) => setCurrentAge(Number(e.target.value) || 30)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5DEC9] bg-white text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">રિટાયરમેન્ટ ઉંમર</label>
                  <input
                    type="number"
                    min={45}
                    max={70}
                    value={retireAge}
                    onChange={(e) => setRetireAge(Number(e.target.value) || 60)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5DEC9] bg-white text-sm font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="flex justify-between text-sm font-semibold mb-1">
                  <span>હાલનો માસિક ઘર ખર્ચ (₹)</span>
                  <span className="text-[#B8923A]">{formatINR(monthlyExpense)}</span>
                </label>
                <input
                  type="range"
                  min={10000}
                  max={200000}
                  step={2500}
                  value={monthlyExpense}
                  onChange={(e) => setMonthlyExpense(Number(e.target.value))}
                  className="w-full accent-[#0B2341]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">ફુગાવો (%)</label>
                  <input
                    type="number"
                    min={4}
                    max={10}
                    value={retireInflation}
                    onChange={(e) => setRetireInflation(Number(e.target.value) || 6)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5DEC9] bg-white text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">અંદાજિત વળતર (%)</label>
                  <input
                    type="number"
                    min={8}
                    max={16}
                    value={retireReturn}
                    onChange={(e) => setRetireReturn(Number(e.target.value) || 12)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5DEC9] bg-white text-sm font-semibold"
                  />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#E5DEC9] p-5 space-y-3 shadow-sm">
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">રિટાયરમેન્ટ માટે બાકી વર્ષ:</span>
                <span className="font-bold">{retirementStats.yearsToRetire} વર્ષ</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">રિટાયરમેન્ટ સમયે માસિક ખર્ચ:</span>
                <span className="font-bold">
                  {formatINR(retirementStats.futureMonthlyExpense)}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">જરૂરી રિટાયરમેન્ટ ફંડ (Corpus):</span>
                <span className="font-bold text-[#0B2341]">
                  {formatINR(retirementStats.corpusNeeded)}
                </span>
              </div>
              <div className="pt-3 border-t border-[#E5DEC9] flex justify-between items-center">
                <span className="font-bold text-[#0B2341]">આજે જરૂરી માસિક SIP:</span>
                <span className="text-2xl font-extrabold text-[#B8923A]">
                  {formatINR(retirementStats.monthlySipNeeded)}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    onOpenWhatsApp(
                      `નમસ્તે HARVI ટીમ,\n${clientLine}રિટાયરમેન્ટ પ્લાનિંગ (ઉંમર ${currentAge} થી ${retireAge}, હાલનો ખર્ચ ${formatINR(monthlyExpense)}):\n• જરૂરી ભંડોળ: ${formatINR(retirementStats.corpusNeeded)}\n• જરૂરી માસિક SIP: ${formatINR(retirementStats.monthlySipNeeded)}\n\nમારે રિટાયરમેન્ટ પ્લાન શરૂ કરવો છે.`
                    )
                  }
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-bold cursor-pointer"
                >
                  <WhatsAppIcon className="w-4 h-4" />
                  WhatsApp પર મેળવો
                </button>
                <button
                  type="button"
                  disabled={downloadingPdf}
                  onClick={() =>
                    handleDownloadPdf(
                      {
                        calculatorTitle: 'રિટાયરમેન્ટ પ્લાનિંગ રિપોર્ટ (Retirement Plan)',
                        inputs: [
                          { label: 'હાલની ઉંમર / રિટાયરમેન્ટ ઉંમર', value: `${currentAge} થી ${retireAge} વર્ષ` },
                          { label: 'હાલનો માસિક ખર્ચ', value: formatINR(monthlyExpense) },
                          { label: 'ફુગાવો / અંદાજિત વળતર', value: `${retireInflation}% / ${retireReturn}%` },
                        ],
                        highlights: [
                          {
                            label: 'રિટાયરમેન્ટ સમયે માસિક ખર્ચ',
                            value: formatINR(retirementStats.futureMonthlyExpense),
                          },
                          {
                            label: 'જરૂરી રિટાયરમેન્ટ ફંડ (Corpus)',
                            value: formatINR(retirementStats.corpusNeeded),
                          },
                          {
                            label: 'આજે જરૂરી માસિક SIP',
                            value: `${formatINR(retirementStats.monthlySipNeeded)} / માસ`,
                          },
                        ],
                      },
                      'retirement-plan-report.pdf'
                    )
                  }
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#0B2341] hover:bg-[#14355E] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  <Download className="w-4 h-4 text-[#E5C76B]" />
                  PDF ડાઉનલોડ કરો
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: Addiction Expense -> Generation-to-Generation Pension */}
        {calcTab === 'addiction' && (
          <div className="bg-[#FAF7F0] rounded-3xl border border-[#E5DEC9] p-6 space-y-5">
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 text-xs sm:text-sm text-amber-900 font-medium">
              💡 વ્યસન (માવા / પાન / તમાકુ) ના દૈનિક ખર્ચ બચાવીને રોકાણ કરવાથી ઉંમર <strong>{addictionStats.endAge}</strong> વર્ષે મોટું ફંડ બને છે અને મૂડી અકબંધ રાખી <strong>પેઢી-દર-પેઢી માસિક પેન્શન</strong> મળી શકે છે!
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">હાલની ઉંમર (18+)</label>
                <input
                  type="number"
                  min={18}
                  max={70}
                  value={addictAge}
                  onChange={(e) => setAddictAge(Math.max(18, Number(e.target.value) || 18))}
                  className="w-full px-3 py-2 rounded-xl border border-[#E5DEC9] bg-white text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">રોજનો વ્યસન ખર્ચ (₹)</label>
                <input
                  type="number"
                  min={10}
                  max={1000}
                  step={5}
                  value={dailyAddictionCost}
                  onChange={(e) => setDailyAddictionCost(Math.max(10, Number(e.target.value) || 50))}
                  className="w-full px-3 py-2 rounded-xl border border-[#E5DEC9] bg-white text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">રોકાણ સમયગાળો (વર્ષ)</label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={addictYears}
                  onChange={(e) => setAddictYears(Math.max(1, Math.min(50, Number(e.target.value) || 10)))}
                  className="w-full px-3 py-2 rounded-xl border border-[#E5DEC9] bg-white text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">અંદાજિત વળતર (%)</label>
                <input
                  type="number"
                  min={6}
                  max={18}
                  step={0.5}
                  value={addictReturnRate}
                  onChange={(e) => setAddictReturnRate(Number(e.target.value) || 10)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E5DEC9] bg-white text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">પેન્શન દર (SWP %)</label>
                <input
                  type="number"
                  min={4}
                  max={12}
                  step={0.5}
                  value={swpAnnualRate}
                  onChange={(e) => setSwpAnnualRate(Number(e.target.value) || 8)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E5DEC9] bg-white text-sm font-semibold"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div className="bg-white rounded-2xl border border-[#E5DEC9] p-4">
                <div className="text-xs text-slate-500">માસિક બચત ({formatINR(dailyAddictionCost)}/દિવસ)</div>
                <div className="text-xl font-extrabold text-[#0B2341] mt-1">
                  {formatINR(addictionStats.monthlySaved)} / માસ
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-[#E5DEC9] p-4">
                <div className="text-xs text-slate-500">{addictYears} વર્ષે કુલ ભંડોળ (ઉંમર {addictionStats.endAge})</div>
                <div className="text-xl font-extrabold text-[#B8923A] mt-1">
                  {formatINR(addictionStats.corpus)}
                </div>
              </div>
              <div className="bg-emerald-50 rounded-2xl border border-emerald-200 p-4">
                <div className="text-xs text-emerald-800 font-semibold">પેઢી-દર-પેઢી માસિક પેન્શન ({swpAnnualRate}% SWP)</div>
                <div className="text-xl font-extrabold text-emerald-700 mt-1">
                  {formatINR(addictionStats.monthlyPension)} / માસ
                </div>
              </div>
            </div>

            <div className="overflow-x-auto bg-white rounded-2xl border border-[#E5DEC9]">
              <table className="w-full text-xs sm:text-sm text-left">
                <thead className="bg-[#0B2341] text-white">
                  <tr>
                    <th className="p-2.5">સમયગાળો</th>
                    <th className="p-2.5">કુલ ભંડોળ ({addictReturnRate}% લેખે)</th>
                    <th className="p-2.5">પેઢી-દર-પેઢી માસિક પેન્શન ({swpAnnualRate}%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5DEC9]">
                  {addictionStats.milestones.map((m) => (
                    <tr key={m.years}>
                      <td className="p-2.5 font-semibold">{m.years} વર્ષ</td>
                      <td className="p-2.5 font-bold text-[#0B2341]">{formatINR(m.corpus)}</td>
                      <td className="p-2.5 font-bold text-emerald-700">
                        {formatINR(m.monthlyPension)} / માસ
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() =>
                  onOpenWhatsApp(
                    `નમસ્તે HARVI ટીમ,\n${clientLine}વ્યસન ખર્ચ (${formatINR(dailyAddictionCost)}/દિવસ = ${formatINR(addictionStats.monthlySaved)}/માસ) બચાવી ${addictYears} વર્ષે ${formatINR(addictionStats.corpus)} ભંડોળ અને ${formatINR(addictionStats.monthlyPension)}/માસ પેઢી-દર-પેઢી પેન્શન બની શકે છે. મારે આ પ્લાન શરૂ કરવો છે.`
                  )
                }
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-bold cursor-pointer"
              >
                <WhatsAppIcon className="w-4 h-4" />
                WhatsApp પર પ્લાન મેળવો
              </button>
              <button
                type="button"
                disabled={downloadingPdf}
                onClick={() =>
                  handleDownloadPdf(
                    {
                      calculatorTitle: 'વ્યસન ખર્ચ બચત → પેઢી-દર-પેઢી પેન્શન પ્લાન',
                      inputs: [
                        { label: 'હાલની ઉંમર', value: `${addictAge} વર્ષ` },
                        { label: 'રોજનો વ્યસન ખર્ચ / માસિક બચત', value: `${formatINR(dailyAddictionCost)} / ${formatINR(addictionStats.monthlySaved)}` },
                        { label: 'રોકાણ સમયગાળો', value: `${addictYears} વર્ષ (ઉંમર ${addictionStats.endAge})` },
                        { label: 'અંદાજિત વળતર / પેન્શન દર', value: `${addictReturnRate}% / ${swpAnnualRate}%` },
                      ],
                      highlights: [
                        { label: 'કુલ બચાવેલ રકમ', value: formatINR(addictionStats.totalInvested) },
                        { label: `${addictYears} વર્ષે કુલ ભંડોળ`, value: formatINR(addictionStats.corpus) },
                        { label: 'પેઢી-દર-પેઢી માસિક પેન્શન', value: `${formatINR(addictionStats.monthlyPension)} / માસ` },
                      ],
                      table: {
                        headers: ['વર્ષ', 'કુલ ભંડોળ', 'માસિક પેન્શન (પેઢી-દર-પેઢી)'],
                        rows: addictionStats.milestones.map((m) => [
                          `${m.years} વર્ષ`,
                          formatINR(m.corpus),
                          `${formatINR(m.monthlyPension)} / માસ`,
                        ]),
                      },
                    },
                    'addiction-to-pension-plan.pdf'
                  )
                }
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0B2341] hover:bg-[#14355E] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                <Download className="w-4 h-4 text-[#E5C76B]" />
                PDF ડાઉનલોડ કરો
              </button>
            </div>
          </div>
        )}

        {/* Tab 5: Human Life Value (HLV) Calculator */}
        {calcTab === 'hlv' && (
          <div className="bg-[#FAF7F0] rounded-3xl border border-[#E5DEC9] p-6 grid md:grid-cols-2 gap-6 items-center">
            <div className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">હાલની ઉંમર</label>
                  <input
                    type="number"
                    min={18}
                    max={60}
                    value={hlvAge}
                    onChange={(e) => setHlvAge(Number(e.target.value) || 30)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5DEC9] bg-white text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">રિટાયરમેન્ટ ઉંમર</label>
                  <input
                    type="number"
                    min={45}
                    max={70}
                    value={hlvRetireAge}
                    onChange={(e) => setHlvRetireAge(Number(e.target.value) || 60)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5DEC9] bg-white text-sm font-semibold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">વાર્ષિક આવક (₹)</label>
                  <input
                    type="number"
                    min={0}
                    step={25000}
                    value={hlvAnnualIncome}
                    onChange={(e) => setHlvAnnualIncome(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5DEC9] bg-white text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">વાર્ષિક અંગત ખર્ચ (₹)</label>
                  <input
                    type="number"
                    min={0}
                    step={10000}
                    value={hlvPersonalExpense}
                    onChange={(e) => setHlvPersonalExpense(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5DEC9] bg-white text-sm font-semibold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">હાલનો વીમો (₹)</label>
                  <input
                    type="number"
                    min={0}
                    step={50000}
                    value={hlvExistingCover}
                    onChange={(e) => setHlvExistingCover(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5DEC9] bg-white text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">લોન / દેવું (₹)</label>
                  <input
                    type="number"
                    min={0}
                    step={50000}
                    value={hlvLoans}
                    onChange={(e) => setHlvLoans(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5DEC9] bg-white text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">વળતર દર (%)</label>
                  <input
                    type="number"
                    min={4}
                    max={14}
                    step={0.5}
                    value={hlvDiscountRate}
                    onChange={(e) => setHlvDiscountRate(Number(e.target.value) || 8)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5DEC9] bg-white text-sm font-semibold"
                  />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#E5DEC9] p-5 space-y-3 shadow-sm">
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">બાકી કામકાજના વર્ષ:</span>
                <span className="font-bold">{hlvStats.workingYears} વર્ષ</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">પરિવાર માટે વાર્ષિક ચોખ્ખું યોગદાન:</span>
                <span className="font-bold">{formatINR(hlvStats.netAnnualContribution)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">કુલ હ્યુમન લાઇફ વેલ્યુ (Total HLV):</span>
                <span className="font-bold text-[#0B2341]">{formatINR(hlvStats.totalHlv)}</span>
              </div>
              <div className="pt-3 border-t border-[#E5DEC9] flex justify-between items-center">
                <span className="font-bold text-[#0B2341]">જરૂરી વધારાનો વીમો:</span>
                <span className="text-2xl font-extrabold text-[#B8923A]">
                  {formatINR(hlvStats.additionalCoverNeeded)}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    onOpenWhatsApp(
                      `નમસ્તે HARVI ટીમ,\n${clientLine}હ્યુમન લાઇફ વેલ્યુ (HLV) ગણતરી:\n• વાર્ષિક આવક: ${formatINR(hlvAnnualIncome)}\n• કુલ HLV કવર: ${formatINR(hlvStats.totalHlv)}\n• જરૂરી વધારાનો વીમો: ${formatINR(hlvStats.additionalCoverNeeded)}\n\nમારે યોગ્ય જીવન વીમો લેવો છે.`
                    )
                  }
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-bold cursor-pointer"
                >
                  <WhatsAppIcon className="w-4 h-4" />
                  WhatsApp પર મેળવો
                </button>
                <button
                  type="button"
                  disabled={downloadingPdf}
                  onClick={() =>
                    handleDownloadPdf(
                      {
                        calculatorTitle: 'હ્યુમન લાઇફ વેલ્યુ (Human Life Value - HLV) રિપોર્ટ',
                        inputs: [
                          { label: 'ઉંમર / રિટાયરમેન્ટ ઉંમર', value: `${hlvAge} થી ${hlvRetireAge} વર્ષ` },
                          { label: 'વાર્ષિક આવક / અંગત ખર્ચ', value: `${formatINR(hlvAnnualIncome)} / ${formatINR(hlvPersonalExpense)}` },
                          { label: 'હાલનો વીમો / લોન', value: `${formatINR(hlvExistingCover)} / ${formatINR(hlvLoans)}` },
                        ],
                        highlights: [
                          {
                            label: 'પરિવાર માટે વાર્ષિક ચોખ્ખું યોગદાન',
                            value: formatINR(hlvStats.netAnnualContribution),
                          },
                          { label: 'કુલ હ્યુમન લાઇફ વેલ્યુ (Total HLV)', value: formatINR(hlvStats.totalHlv) },
                          {
                            label: 'જરૂરી વધારાનું વીમા કવચ',
                            value: formatINR(hlvStats.additionalCoverNeeded),
                          },
                        ],
                      },
                      'human-life-value-report.pdf'
                    )
                  }
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#0B2341] hover:bg-[#14355E] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  <Download className="w-4 h-4 text-[#E5C76B]" />
                  PDF ડાઉનલોડ કરો
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
