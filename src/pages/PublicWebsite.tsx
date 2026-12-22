import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  Car,
  CheckCircle2,
  Code2,
  GraduationCap,
  HeartPulse,
  MapPin,
  Menu,
  Phone,
  PiggyBank,
  Shield,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import { fetchPublicContactSettings } from '../api/settings';
import { WhatsAppIcon } from '../components/WhatsAppIcon';
import {
  DEFAULT_PRODUCT_IMAGES,
  listWebProducts,
  WEB_PRODUCT_CATEGORIES,
  type WebProduct,
} from '../api/webProducts';
import {
  appendWhatsAppFooter,
  DEFAULT_PUBLIC_CONTACT,
  NAVJIVAN_URL,
  setCachedPublicContact,
  type PublicContactInfo,
} from '../utils/whatsapp';

type CalcTab = 'sip' | 'child' | 'retirement';

const CATEGORY_META: Record<
  string,
  { label: string; icon: typeof Shield; accent: string }
> = {
  LIC: {
    label: 'LIC (જીવન વીમો)',
    icon: Shield,
    accent: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  'Mutual Fund / SIP': {
    label: 'મ્યુચ્યુઅલ ફંડ / SIP',
    icon: TrendingUp,
    accent: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  'Vehicle Insurance': {
    label: 'વાહનના વીમા',
    icon: Car,
    accent: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  Mediclaim: {
    label: 'મેડિક્લેમ (Health)',
    icon: HeartPulse,
    accent: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  'Web & App Development': {
    label: 'Web & App Development',
    icon: Code2,
    accent: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
};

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

export function PublicWebsite() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [products, setProducts] = useState<WebProduct[]>([]);
  const [contactInfo, setContactInfo] = useState<PublicContactInfo>(DEFAULT_PUBLIC_CONTACT);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [activeProduct, setActiveProduct] = useState<WebProduct | null>(null);

  // Calculator states
  const [calcTab, setCalcTab] = useState<CalcTab>('sip');

  // 1. SIP Calculator
  const [sipMonthly, setSipMonthly] = useState(5000);
  const [sipYears, setSipYears] = useState(15);
  const [sipRate, setSipRate] = useState(12);

  // 2. Child Education & Marriage Calculator
  const [childAge, setChildAge] = useState(5);
  const [childReturnRate, setChildReturnRate] = useState(12);
  const [childInflation, setChildInflation] = useState(7);

  // 3. Retirement Calculator
  const [currentAge, setCurrentAge] = useState(32);
  const [retireAge, setRetireAge] = useState(60);
  const [monthlyExpense, setMonthlyExpense] = useState(30000);
  const [retireInflation, setRetireInflation] = useState(6);
  const [retireReturn, setRetireReturn] = useState(12);

  // Contact Form
  const [leadName, setLeadName] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [leadService, setLeadService] = useState('LIC (જીવન વીમો)');
  const [leadMessage, setLeadMessage] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    listWebProducts()
      .then((res) => setProducts(res.products || []))
      .catch(() => {
        setProducts([]);
      });
    fetchPublicContactSettings()
      .then((res) => {
        if (res?.contact) {
          setContactInfo(res.contact);
          setCachedPublicContact(res.contact);
        }
      })
      .catch(() => { });
  }, []);

  const showWebApp = contactInfo.show_web_app_category !== false;

  const visibleCategories = useMemo(
    () =>
      WEB_PRODUCT_CATEGORIES.filter(
        (cat) => showWebApp || cat !== 'Web & App Development'
      ),
    [showWebApp]
  );

  const visibleProducts = useMemo(
    () =>
      products.filter(
        (p) => showWebApp || p.category !== 'Web & App Development'
      ),
    [products, showWebApp]
  );

  const filteredProducts = useMemo(() => {
    if (selectedCategory === 'All') return visibleProducts;
    return visibleProducts.filter((p) => p.category === selectedCategory);
  }, [visibleProducts, selectedCategory]);

  // SIP Calculation
  const sipStats = useMemo(() => {
    const invested = sipMonthly * sipYears * 12;
    const total = calcFutureValueSIP(sipMonthly, sipRate, sipYears);
    const gain = Math.max(0, total - invested);
    return { invested, total, gain };
  }, [sipMonthly, sipRate, sipYears]);

  // Child Education & Marriage Calculation
  const childMilestones = useMemo(() => {
    const stages = [
      { label: 'ધોરણ 11 (Std 11)', targetAge: 16, todayCost: 60000 },
      { label: 'ધોરણ 12 (Std 12)', targetAge: 17, todayCost: 75000 },
      { label: 'કોલેજ (FY / SY / TY - 3 વર્ષ)', targetAge: 18, todayCost: 300000 },
      { label: 'માસ્ટર ડિગ્રી (Post Graduation)', targetAge: 21, todayCost: 500000 },
      { label: 'લગ્ન ખર્ચ (Marriage)', targetAge: 24, todayCost: 1200000 },
    ];
    return stages.map((s) => {
      const yearsLeft = Math.max(1, s.targetAge - childAge);
      const futureCost = s.todayCost * Math.pow(1 + childInflation / 100, yearsLeft);
      const monthlySipNeeded = calcRequiredMonthlySIP(futureCost, childReturnRate, yearsLeft);
      return { ...s, yearsLeft, futureCost, monthlySipNeeded };
    });
  }, [childAge, childInflation, childReturnRate]);

  const childTotals = useMemo(() => {
    const totalFutureCost = childMilestones.reduce((acc, m) => acc + m.futureCost, 0);
    const totalMonthlySip = childMilestones.reduce((acc, m) => acc + m.monthlySipNeeded, 0);
    return { totalFutureCost, totalMonthlySip };
  }, [childMilestones]);

  // Retirement Calculation
  const retirementStats = useMemo(() => {
    const yearsToRetire = Math.max(1, retireAge - currentAge);
    const futureMonthlyExpense =
      monthlyExpense * Math.pow(1 + retireInflation / 100, yearsToRetire);
    // 25 years post-retirement corpus assuming ~2% real return post-retirement
    const postYears = 25;
    const realMonthlyRate = 0.02 / 12;
    const months = postYears * 12;
    const corpusNeeded =
      futureMonthlyExpense * ((1 - Math.pow(1 + realMonthlyRate, -months)) / realMonthlyRate);
    const monthlySipNeeded = calcRequiredMonthlySIP(corpusNeeded, retireReturn, yearsToRetire);
    return { yearsToRetire, futureMonthlyExpense, corpusNeeded, monthlySipNeeded };
  }, [currentAge, retireAge, monthlyExpense, retireInflation, retireReturn]);

  const openWhatsAppDirect = (text: string) => {
    const full = appendWhatsAppFooter(text, contactInfo);
    const digits = contactInfo.public_whatsapp_phone.replace(/\D/g, '');
    const waNumber = digits.length === 10 ? `91${digits}` : digits || '919925630556';
    window.open(
      `https://wa.me/${waNumber}?text=${encodeURIComponent(full)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const cleanPhone = leadPhone.replace(/\D/g, '');
    if (!leadName.trim() || cleanPhone.length < 10) {
      setFormError('કૃપા કરીને તમારું નામ અને 10 અંકનો ફોન નંબર દાખલ કરો.');
      return;
    }
    const msg = `નમસ્તે RV ટીમ,\n\n📌 નવી ઇન્ક્વાયરી:\n• નામ: ${leadName.trim()}\n• ફોન નંબર: ${leadPhone.trim()}\n• જરૂરિયાત: ${leadService}${leadMessage.trim() ? `\n• મેસેજ: ${leadMessage.trim()}` : ''
      }`;
    openWhatsAppDirect(msg);
  };

  const scrollToSection = (id: string) => {
    setActiveProduct(null);
    setMobileMenuOpen(false);
    setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F0] text-[#0B2341]">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-[#0B2341]/95 backdrop-blur border-b border-[#D4AF37]/30 text-white shadow-md">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setActiveProduct(null);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2.5 text-left cursor-pointer"
          >
            <img
              src="/logo.jpg"
              alt="HARVI Logo"
              className="w-10 h-10 rounded-xl object-cover border-2 border-[#D4AF37]"
            />
            <div>
              <div className="font-bold text-lg tracking-wide leading-tight flex items-center gap-1.5">
                <span>HARVI</span>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#D4AF37]/20 text-[#E5C76B] border border-[#D4AF37]/40">
                  Investment & Insurance
                </span>
              </div>
              <div className="text-[11px] text-slate-300">
                હારવી ઈન્વેસ્ટમેન્ટ એન્ડ ઈન્સ્યોરન્સ • જામનગર
              </div>
            </div>
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            <button
              type="button"
              onClick={() => scrollToSection('services')}
              className="hover:text-[#E5C76B] transition cursor-pointer"
            >
              Services
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('calculators')}
              className="hover:text-[#E5C76B] transition cursor-pointer"
            >
              Calculators
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('contact')}
              className="hover:text-[#E5C76B] transition cursor-pointer"
            >
              Contact
            </button>
            <button
              type="button"
              onClick={() =>
                openWhatsAppDirect('નમસ્તે RV ટીમ, મને તમારી સેવાઓ વિશે માહિતી જોઈએ છે.')
              }
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-semibold shadow cursor-pointer transition"
            >
              <WhatsAppIcon className="w-4 h-4" />
              Contact on WhatsApp
            </button>
          </nav>

          {/* Mobile menu toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden p-2 rounded-lg bg-white/10 text-white cursor-pointer"
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile dropdown */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-white/10 bg-[#0B2341] px-4 py-3 space-y-2">
            <button
              type="button"
              onClick={() => scrollToSection('services')}
              className="block w-full text-left py-2 text-sm hover:text-[#E5C76B]"
            >
              Services
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('calculators')}
              className="block w-full text-left py-2 text-sm hover:text-[#E5C76B]"
            >
              Calculators
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('contact')}
              className="block w-full text-left py-2 text-sm hover:text-[#E5C76B]"
            >
              Contact
            </button>
            <button
              type="button"
              onClick={() =>
                openWhatsAppDirect('નમસ્તે RV ટીમ, મને તમારી સેવાઓ વિશે માહિતી જોઈએ છે.')
              }
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#25D366] text-white text-sm font-semibold"
            >
              <WhatsAppIcon className="w-4 h-4" />
              Contact on WhatsApp
            </button>
          </div>
        )}
      </header>

      {/* Product Detail View OR Full Landing Page */}
      {activeProduct ? (
        <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8">
          <button
            type="button"
            onClick={() => setActiveProduct(null)}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#0B2341] hover:text-[#B8923A] mb-6 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            બધી સેવાઓ પર પાછા જાઓ
          </button>

          <div className="bg-white rounded-3xl border border-[#E5DEC9] shadow-lg overflow-hidden">
            <img
              src={
                activeProduct.image_url ||
                DEFAULT_PRODUCT_IMAGES[activeProduct.category] ||
                '/products/lic.jpg'
              }
              alt={activeProduct.title}
              className="w-full h-56 sm:h-72 object-cover"
            />
            <div className="bg-gradient-to-r from-[#0B2341] to-[#163A66] text-white p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#D4AF37]/20 text-[#E5C76B] border border-[#D4AF37]/40">
                  {CATEGORY_META[activeProduct.category]?.label || activeProduct.category}
                </span>
                {activeProduct.badge && (
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-white/15 text-white">
                    {activeProduct.badge}
                  </span>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold leading-snug">
                {activeProduct.title}
              </h1>
              <p className="mt-3 text-slate-200 text-sm sm:text-base">
                {activeProduct.short_description}
              </p>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              <div>
                <h2 className="text-lg font-bold text-[#0B2341] mb-2">સંપૂર્ણ વિગત</h2>
                <p className="text-slate-700 leading-relaxed whitespace-pre-line text-sm sm:text-base">
                  {activeProduct.full_details}
                </p>
              </div>

              {activeProduct.benefits.length > 0 && (
                <div>
                  <h2 className="text-lg font-bold text-[#0B2341] mb-3">મુખ્ય ફાયદાઓ</h2>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {activeProduct.benefits.map((b, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-[#FAF7F0] border border-[#E5DEC9]"
                      >
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                        <span className="text-sm text-[#0B2341] font-medium">{b}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-4 border-t border-[#E5DEC9] flex flex-wrap items-center justify-between gap-4">
                <div className="text-xs text-slate-500">
                  વધુ માહિતી અથવા ફ્રી કન્સલ્ટેશન માટે સીધો WhatsApp કરો.
                </div>
                <button
                  type="button"
                  onClick={() =>
                    openWhatsAppDirect(
                      `નમસ્તે RV ટીમ,\nમને "${activeProduct.title}" (${activeProduct.category}) વિશે વધુ માહિતી જોઈએ છે.`
                    )
                  }
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white font-semibold text-sm shadow-md cursor-pointer transition"
                >
                  <WhatsAppIcon className="w-4 h-4" />
                  WhatsApp પર માહિતી મેળવો
                </button>
              </div>
            </div>
          </div>
        </main>
      ) : (
        <main className="flex-1">
          {/* 1. Hero Section */}
          <section className="relative overflow-hidden bg-gradient-to-br from-[#0B2341] via-[#12325B] to-[#0B2341] text-white">
            <div className="max-w-6xl mx-auto px-4 py-14 sm:py-20 grid md:grid-cols-12 gap-8 items-center">
              <div className="md:col-span-7 space-y-5">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-[#E5C76B] text-xs font-semibold">
                  <Sparkles className="w-3.5 h-3.5" />
                  {showWebApp
                    ? 'વિશ્વાસપાત્ર નાણાકીય અને ડિજિટલ માર્ગદર્શન'
                    : 'વિશ્વાસપાત્ર વીમા અને નાણાકીય માર્ગદર્શન'}
                </div>
                <h1 className="text-3xl sm:text-5xl font-extrabold leading-tight">
                  તમારા પરિવારની <span className="text-[#E5C76B]">સુરક્ષા</span> અને{' '}
                  <span className="text-[#E5C76B]">સમૃદ્ધિ</span> માટે સ્માર્ટ પ્લાનિંગ
                </h1>
                <p className="text-slate-200 text-sm sm:text-base leading-relaxed max-w-2xl">
                  LIC જીવન વીમો, મ્યુચ્યુઅલ ફંડ / SIP, વાહન વીમો, મેડિક્લેમ
                  {showWebApp
                    ? ' અને બિઝનેસ માટે આધુનિક Web & App Development — બધી જ સેવાઓ એક જ વિશ્વાસપાત્ર સ્થળે.'
                    : ' — બધી જ વીમા અને રોકાણ સેવાઓ એક જ વિશ્વાસપાત્ર સ્થળે.'}
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      openWhatsAppDirect(
                        showWebApp
                          ? 'નમસ્તે HARVI ટીમ, મને વીમા / રોકાણ અથવા Web-App સેવા વિશે માહિતી જોઈએ છે.'
                          : 'નમસ્તે HARVI ટીમ, મને વીમા અને રોકાણ સેવાઓ વિશે માહિતી જોઈએ છે.'
                      )
                    }
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white font-semibold text-sm shadow-lg cursor-pointer transition"
                  >
                    <WhatsAppIcon className="w-5 h-5" />
                    Contact on WhatsApp
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('calculators')}
                    className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold text-sm cursor-pointer transition"
                  >
                    <Calculator className="w-4 h-4 text-[#E5C76B]" />
                    ફાઇનાન્સિયલ કેલ્ક્યુલેટર
                  </button>
                </div>
              </div>

              <div className="md:col-span-5">
                <div className="bg-white/10 backdrop-blur-md border border-[#D4AF37]/30 rounded-3xl p-6 space-y-4 shadow-2xl">
                  <div className="flex items-center gap-3">
                    <img
                      src="/logo.jpg"
                      alt="HARVI"
                      className="w-14 h-14 rounded-2xl object-cover border-2 border-[#D4AF37]"
                    />
                    <div>
                      <div className="text-lg font-bold text-white">HARVI</div>
                      <div className="text-xs text-[#E5C76B]">
                        {showWebApp
                          ? 'Insurance • Mutual Funds • Digital'
                          : 'Investment & Insurance'}
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-2xl bg-white/10">
                      <div className="font-bold text-[#E5C76B] text-base">LIC</div>
                      <div className="text-slate-200 mt-0.5">પરિવાર સુરક્ષા</div>
                    </div>
                    <div className="p-3 rounded-2xl bg-white/10">
                      <div className="font-bold text-[#E5C76B] text-base">SIP</div>
                      <div className="text-slate-200 mt-0.5">લાંબા ગાળાની બચત</div>
                    </div>
                    <div className="p-3 rounded-2xl bg-white/10">
                      <div className="font-bold text-[#E5C76B] text-base">Mediclaim</div>
                      <div className="text-slate-200 mt-0.5">કેશલેસ હેલ્થ</div>
                    </div>
                    <div className="p-3 rounded-2xl bg-white/10">
                      <div className="font-bold text-[#E5C76B] text-base">
                        {showWebApp ? 'Web & App' : 'Vehicle'}
                      </div>
                      <div className="text-slate-200 mt-0.5">
                        {showWebApp ? 'બિઝનેસ સોફ્ટવેર' : 'વાહન વીમો'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 2. Core Services & Dynamic Products Catalog */}
          <section id="services" className="max-w-6xl mx-auto px-4 py-14 space-y-8">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#B8923A]">
                Our Core Services & Products
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0B2341]">
                અમારી મુખ્ય સેવાઓ અને પ્રોડક્ટ્સ
              </h2>
              <p className="text-sm text-slate-600">
                તમારી જરૂરિયાત મુજબ કેટેગરી પસંદ કરો અને દરેક પ્લાનની સંપૂર્ણ માહિતી જુઓ.
              </p>
            </div>

            {/* Category Filter Tabs */}
            <div className="flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedCategory('All')}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border transition cursor-pointer ${selectedCategory === 'All'
                  ? 'bg-[#0B2341] text-white border-[#0B2341]'
                  : 'bg-white text-[#0B2341] border-[#E5DEC9] hover:border-[#B8923A]'
                  }`}
              >
                બધી સેવાઓ ({visibleProducts.length})
              </button>
              {visibleCategories.map((cat) => {
                const meta = CATEGORY_META[cat];
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border transition cursor-pointer ${active
                      ? 'bg-[#0B2341] text-white border-[#0B2341]'
                      : 'bg-white text-[#0B2341] border-[#E5DEC9] hover:border-[#B8923A]'
                      }`}
                  >
                    {meta?.label || cat}
                  </button>
                );
              })}
            </div>

            {/* Product Cards Grid */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredProducts.map((product) => {
                const meta = CATEGORY_META[product.category] || {
                  label: product.category,
                  icon: Shield,
                  accent: 'bg-slate-100 text-slate-700 border-slate-200',
                };
                const Icon = meta.icon;
                return (
                  <div
                    key={product.id}
                    className="bg-white rounded-2xl border border-[#E5DEC9] overflow-hidden shadow-sm hover:shadow-md transition flex flex-col justify-between"
                  >
                    <div>
                      <img
                        src={
                          product.image_url ||
                          DEFAULT_PRODUCT_IMAGES[product.category] ||
                          '/products/lic.jpg'
                        }
                        alt={product.title}
                        className="w-full h-44 object-cover border-b border-[#E5DEC9]/70"
                      />
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${meta.accent}`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                            {meta.label}
                          </span>
                          {product.badge && (
                            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#FAF7F0] text-[#B8923A] border border-[#D4AF37]/40">
                              {product.badge}
                            </span>
                          )}
                        </div>

                        <h3 className="text-lg font-bold text-[#0B2341] leading-snug">
                          {product.title}
                        </h3>
                        <p className="text-sm text-slate-600 leading-relaxed">
                          {product.short_description}
                        </p>

                        {product.benefits.length > 0 && (
                          <ul className="space-y-1.5 pt-1">
                            {product.benefits.slice(0, 3).map((b, i) => (
                              <li
                                key={i}
                                className="flex items-start gap-2 text-xs text-slate-700"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                <span>{b}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div className="pt-4 mt-4 border-t border-[#E5DEC9]/70 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveProduct(product);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B2341] hover:text-[#B8923A] cursor-pointer"
                        >
                          સંપૂર્ણ વિગત જુઓ
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            openWhatsAppDirect(
                              `નમસ્તે RV ટીમ,\nમને "${product.title}" (${product.category}) વિશે માહિતી જોઈએ છે.`
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-semibold cursor-pointer"
                        >
                          <WhatsAppIcon className="w-3.5 h-3.5" />
                          WhatsApp
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 2B. All 18 Services Directory (Card Back List) */}
          <section className="max-w-6xl mx-auto px-4 pb-14">
            <div className="bg-white rounded-3xl border border-[#E5DEC9] shadow-sm p-6 sm:p-8 space-y-6">
              <div className="text-center space-y-1.5">
                <span className="text-xs font-bold uppercase tracking-wider text-[#B8923A]">
                  Complete Financial & Insurance Services
                </span>
                <h3 className="text-xl sm:text-2xl font-extrabold text-[#0B2341]">
                  અમારી તમામ 18+ રોકાણ અને વીમા સેવાઓ
                </h3>
                <p className="text-xs sm:text-sm text-slate-600">
                  કોઈપણ સેવા પર ક્લિક કરીને સીધી WhatsApp પર માહિતી મેળવો.
                </p>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                {[
                  [
                    'મ્યુચ્યુઅલફંડ',
                    'SIP',
                    'SWP',
                    'PMS',
                    'નેશનલ પેન્શન સીસ્ટમ',
                    'ફીકસડ ઈન્કમ ઈન્વેસ્ટમેન્ટ',
                    'લોન અગેઇન્સ્ટ મ્યુચ્યુઅલફંડ',
                    'ટેક્ષ પ્લાનીંગ',
                    'ગોલ પ્લાનીંગ',
                  ],
                  [
                    'લાઇફ ઇન્સ્યોરન્સ',
                    'હેલ્થ ઇન્સ્યોરન્સ',
                    'જનરલ ઇન્સ્યોરન્સ',
                    'પર્સનલ એકસીડેન્ટ ઇન્સ્યોરન્સ',
                    'વીહીકલ ઇન્સ્યોરન્સ',
                    'વર્કસ ગ્રુપ ઇન્સ્યોરન્સ',
                    'ચાઇલ્ડ એજ્યુકેશન પ્લાનીંગ',
                    'ચાઇલ્ડ મેરેજ પ્લાનીંગ',
                    'રીટાયરમેન્ટ પ્લાન',
                  ],
                ].map((col, colIdx) => (
                  <div
                    key={colIdx}
                    className="bg-[#FAF7F0] rounded-2xl border border-[#E5DEC9] p-4 sm:p-5 space-y-2.5"
                  >
                    {col.map((serviceName) => (
                      <button
                        key={serviceName}
                        type="button"
                        onClick={() =>
                          openWhatsAppDirect(
                            `નમસ્તે HARVI ટીમ,\nમને "${serviceName}" વિશે સંપૂર્ણ માહિતી જોઈએ છે.`
                          )
                        }
                        className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-white hover:bg-[#0B2341] hover:text-white border border-[#E5DEC9] text-left text-sm font-bold text-[#0B2341] transition cursor-pointer group"
                      >
                        <span className="flex items-center gap-2.5">
                          <span className="w-2.5 h-2.5 rounded-sm bg-[#B8923A] shrink-0" />
                          <span>{serviceName}</span>
                        </span>
                        <WhatsAppIcon className="w-4 h-4 text-[#25D366] group-hover:text-[#E5C76B]" />
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* 3. Interactive Financial Calculators (3 Tabs) */}
          <section id="calculators" className="bg-white border-y border-[#E5DEC9] py-14 px-4">
            <div className="max-w-5xl mx-auto space-y-8">
              <div className="text-center max-w-2xl mx-auto space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#B8923A]">
                  Interactive Calculators
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0B2341]">
                  ફાઇનાન્સિયલ પ્લાનિંગ કેલ્ક્યુલેટર્સ
                </h2>
                <p className="text-sm text-slate-600">
                  તમારા ભવિષ્યના લક્ષ્યો માટે આજે જ સરળતાથી ગણતરી કરો.
                </p>
              </div>

              {/* 3 Tabs */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => setCalcTab('sip')}
                  className={`flex items-center justify-center gap-2 px-4 py-3 rounded-2xl text-sm font-bold border transition cursor-pointer ${calcTab === 'sip'
                    ? 'bg-[#0B2341] text-white border-[#0B2341] shadow'
                    : 'bg-[#FAF7F0] text-[#0B2341] border-[#E5DEC9]'
                    }`}
                >
                  <TrendingUp className="w-4 h-4 text-[#E5C76B]" />
                  SIP કેલ્ક્યુલેટર
                </button>
                <button
                  type="button"
                  onClick={() => setCalcTab('child')}
                  className={`flex items-center justify-center gap-2 px-4 py-3 rounded-2xl text-sm font-bold border transition cursor-pointer ${calcTab === 'child'
                    ? 'bg-[#0B2341] text-white border-[#0B2341] shadow'
                    : 'bg-[#FAF7F0] text-[#0B2341] border-[#E5DEC9]'
                    }`}
                >
                  <GraduationCap className="w-4 h-4 text-[#E5C76B]" />
                  ચાઇલ્ડ એજ્યુકેશન & મેરેજ
                </button>
                <button
                  type="button"
                  onClick={() => setCalcTab('retirement')}
                  className={`flex items-center justify-center gap-2 px-4 py-3 rounded-2xl text-sm font-bold border transition cursor-pointer ${calcTab === 'retirement'
                    ? 'bg-[#0B2341] text-white border-[#0B2341] shadow'
                    : 'bg-[#FAF7F0] text-[#0B2341] border-[#E5DEC9]'
                    }`}
                >
                  <PiggyBank className="w-4 h-4 text-[#E5C76B]" />
                  રિટાયરમેન્ટ પ્લાનિંગ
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
                      <span className="font-bold text-emerald-600">
                        {formatINR(sipStats.gain)}
                      </span>
                    </div>
                    <div className="pt-3 border-t border-[#E5DEC9] flex justify-between items-center">
                      <span className="font-bold text-[#0B2341]">કુલ અંદાજિત રકમ:</span>
                      <span className="text-2xl font-extrabold text-[#B8923A]">
                        {formatINR(sipStats.total)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        openWhatsAppDirect(
                          `નમસ્તે RV ટીમ,\nમેં SIP કેલ્ક્યુલેટરમાં ગણતરી કરી:\n• માસિક SIP: ${formatINR(sipMonthly)}\n• સમયગાળો: ${sipYears} વર્ષ (${sipRate}%)\n• અંદાજિત રકમ: ${formatINR(sipStats.total)}\n\nમારે SIP શરૂ કરવી છે.`
                        )
                      }
                      className="w-full mt-2 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-bold cursor-pointer"
                    >
                      આ પ્લાન WhatsApp પર મેળવો
                    </button>
                  </div>
                </div>
              )}

              {/* Tab 2: Child Education & Marriage Calculator */}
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
                          <th className="p-3">આજનો ખર્ચ</th>
                          <th className="p-3">ભવિષ્યનો અંદાજિત ખર્ચ</th>
                          <th className="p-3">જરૂરી માસિક SIP</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5DEC9]">
                        {childMilestones.map((m) => (
                          <tr key={m.label}>
                            <td className="p-3 font-semibold">{m.label}</td>
                            <td className="p-3">{m.yearsLeft} વર્ષ</td>
                            <td className="p-3">{formatINR(m.todayCost)}</td>
                            <td className="p-3 font-bold text-[#0B2341]">
                              {formatINR(m.futureCost)}
                            </td>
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
                    <button
                      type="button"
                      onClick={() =>
                        openWhatsAppDirect(
                          `નમસ્તે RV ટીમ,\nબાળકની ઉંમર ${childAge} વર્ષ માટે એજ્યુકેશન અને મેરેજ પ્લાનિંગમાં કુલ અંદાજિત ખર્ચ ${formatINR(childTotals.totalFutureCost)} અને જરૂરી SIP ${formatINR(childTotals.totalMonthlySip)}/માસ આવે છે. મારે પ્લાનિંગ કરવું છે.`
                        )
                      }
                      className="px-5 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-bold cursor-pointer"
                    >
                      WhatsApp પર પ્લાનિંગ પૂછો
                    </button>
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
                    <button
                      type="button"
                      onClick={() =>
                        openWhatsAppDirect(
                          `નમસ્તે RV ટીમ,\nરિટાયરમેન્ટ પ્લાનિંગ (ઉંમર ${currentAge} થી ${retireAge}, હાલનો ખર્ચ ${formatINR(monthlyExpense)}):\n• જરૂરી ભંડોળ: ${formatINR(retirementStats.corpusNeeded)}\n• જરૂરી માસિક SIP: ${formatINR(retirementStats.monthlySipNeeded)}\n\nમારે રિટાયરમેન્ટ પ્લાન શરૂ કરવો છે.`
                        )
                      }
                      className="w-full mt-2 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-bold cursor-pointer"
                    >
                      WhatsApp પર રિટાયરમેન્ટ પ્લાન મેળવો
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* 4. Contact Form & WhatsApp Lead Generation */}
          <section id="contact" className="max-w-4xl mx-auto px-4 py-14">
            <div className="bg-white rounded-3xl border border-[#E5DEC9] shadow-lg p-6 sm:p-10 grid md:grid-cols-12 gap-8">
              <div className="md:col-span-5 space-y-4">
                <span className="text-xs font-bold uppercase tracking-wider text-[#B8923A]">
                  Direct WhatsApp Inquiry
                </span>
                <h2 className="text-2xl font-extrabold text-[#0B2341]">
                  સીધો WhatsApp પર સંપર્ક કરો
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  કોઈ અજાણી લિંક કે ઈમેલની રાહ જોયા વગર નીચેનું ફોર્મ ભરો — Submit કરતા જ
                  તમારો મેસેજ સીધો અમારા WhatsApp પર ખુલી જશે.
                </p>
                <div className="space-y-2.5 pt-2 text-sm text-[#0B2341]">
                  <div className="font-bold text-[#0B2341]">
                    {contactInfo.public_contact_name}
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Phone className="w-4 h-4 text-[#B8923A] shrink-0" />
                    <div className="flex flex-wrap gap-x-3 gap-y-1 font-semibold">
                      <a
                        href={`tel:${contactInfo.public_whatsapp_phone}`}
                        className="hover:text-[#B8923A]"
                      >
                        {contactInfo.public_whatsapp_phone}
                      </a>
                      {contactInfo.public_whatsapp_phone_2 && (
                        <>
                          <span className="text-slate-400">/</span>
                          <a
                            href={`tel:${contactInfo.public_whatsapp_phone_2}`}
                            className="hover:text-[#B8923A]"
                          >
                            {contactInfo.public_whatsapp_phone_2}
                          </a>
                        </>
                      )}
                    </div>
                  </div>
                  <a
                    href={contactInfo.office_map_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-start gap-2.5 hover:text-[#B8923A] transition"
                  >
                    <MapPin className="w-4 h-4 text-[#B8923A] shrink-0 mt-1" />
                    <span className="underline decoration-[#D4AF37]/60 underline-offset-2">
                      {contactInfo.office_address}
                    </span>
                  </a>
                </div>
              </div>

              <form onSubmit={handleContactSubmit} className="md:col-span-7 space-y-4">
                {formError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                    {formError}
                  </div>
                )}
                <div>
                  <label className="block text-xs font-bold text-[#0B2341] mb-1">
                    તમારું નામ *
                  </label>
                  <input
                    type="text"
                    required
                    value={leadName}
                    onChange={(e) => setLeadName(e.target.value)}
                    placeholder="દા.ત. રાજેશભાઈ "
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#B8923A] text-sm"
                  />
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#0B2341] mb-1">
                      ફોન / WhatsApp નંબર *
                    </label>
                    <input
                      type="tel"
                      required
                      value={leadPhone}
                      onChange={(e) => setLeadPhone(e.target.value)}
                      placeholder="10 અંકનો મોબાઇલ નંબર"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#B8923A] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#0B2341] mb-1">
                      જરૂરિયાત (Service) *
                    </label>
                    <select
                      value={leadService}
                      onChange={(e) => setLeadService(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#B8923A] text-sm bg-white"
                    >
                      <option value="LIC (જીવન વીમો)">LIC (જીવન વીમો)</option>
                      <option value="મ્યુચ્યુઅલ ફંડ / SIP">મ્યુચ્યુઅલ ફંડ / SIP</option>
                      <option value="મેડિક્લેમ (Health Insurance)">
                        મેડિક્લેમ (Health Insurance)
                      </option>
                      <option value="વાહન વીમો (Vehicle Insurance)">
                        વાહન વીમો (Vehicle Insurance)
                      </option>
                      {showWebApp && (
                        <option value="Web & App Development">Web & App Development</option>
                      )}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0B2341] mb-1">
                    મેસેજ / વિગત
                  </label>
                  <textarea
                    rows={3}
                    value={leadMessage}
                    onChange={(e) => setLeadMessage(e.target.value)}
                    placeholder="તમારી જરૂરિયાત વિશે ટૂંકમાં લખો..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#B8923A] text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white font-bold text-sm shadow-md cursor-pointer transition"
                >
                  <WhatsAppIcon className="w-5 h-5" />
                  WhatsApp પર મેસેજ મોકલો (Submit)
                </button>
              </form>
            </div>
          </section>
        </main>
      )}

      {/* 5. Footer */}
      <footer className="bg-[#0B2341] text-white border-t border-[#D4AF37]/30">
        <div className="max-w-6xl mx-auto px-4 py-8 grid md:grid-cols-12 gap-6 text-xs sm:text-sm">
          <div className="md:col-span-4 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <img
                src="/logo.jpg"
                alt="HARVI"
                className="w-10 h-10 rounded-xl object-cover border border-[#D4AF37]"
              />
              <div>
                <div className="font-bold text-base leading-tight">
                  હારવી ઈન્વેસ્ટમેન્ટ એન્ડ ઈન્સ્યોરન્સ
                </div>
                <div className="text-[11px] text-[#E5C76B]">
                  HARVI Investment & Insurance
                </div>
              </div>
            </div>
            <p className="text-slate-300 text-xs leading-relaxed">
              LIC, મ્યુચ્યુઅલ ફંડ (SIP / SWP / PMS), વાહન વીમો, મેડિક્લેમ, ચાઇલ્ડ એજ્યુકેશન,
              રિટાયરમેન્ટ પ્લાનિંગ{showWebApp ? ' અને Web & App Development' : ''}.
            </p>
            <button
              type="button"
              onClick={() =>
                openWhatsAppDirect('નમસ્તે HARVI ટીમ, મને તમારી સેવાઓ વિશે માહિતી જોઈએ છે.')
              }
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-semibold cursor-pointer"
            >
              <WhatsAppIcon className="w-4 h-4" />
              WhatsApp પર ચેટ કરો
            </button>
          </div>

          <div className="md:col-span-4 space-y-2 text-slate-200">
            <div className="font-bold text-[#E5C76B]">ઓફિસ સરનામું & સંપર્ક</div>
            <div className="font-semibold text-white text-xs">
              {contactInfo.public_contact_name}
            </div>
            <div className="flex items-center gap-2 text-xs">
              <Phone className="w-4 h-4 text-[#E5C76B] shrink-0" />
              <div className="flex flex-wrap gap-x-2">
                <a
                  href={`tel:${contactInfo.public_whatsapp_phone}`}
                  className="hover:text-[#E5C76B]"
                >
                  {contactInfo.public_whatsapp_phone}
                </a>
                {contactInfo.public_whatsapp_phone_2 && (
                  <>
                    <span>•</span>
                    <a
                      href={`tel:${contactInfo.public_whatsapp_phone_2}`}
                      className="hover:text-[#E5C76B]"
                    >
                      {contactInfo.public_whatsapp_phone_2}
                    </a>
                  </>
                )}
              </div>
            </div>
            <a
              href={contactInfo.office_map_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-2 text-xs hover:text-[#E5C76B] transition"
            >
              <MapPin className="w-4 h-4 text-[#E5C76B] shrink-0 mt-0.5" />
              <span className="underline decoration-[#D4AF37]/50 underline-offset-2">
                {contactInfo.office_address}
              </span>
            </a>
            <div className="text-xs text-[#E5C76B]">
              Contact by: {contactInfo.public_website_label}
            </div>
          </div>

          <div className="md:col-span-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#E5C76B]">ઓફિસ લોકેશન (Map)</span>
              <a
                href={contactInfo.office_map_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#E5C76B] hover:underline"
              >
                <MapPin className="w-3.5 h-3.5" />
                Go to Location →
              </a>
            </div>
            <div className="relative rounded-2xl overflow-hidden border border-[#D4AF37]/40 bg-white/5 h-36">
              <iframe
                title="HARVI Office Location Map"
                src="https://maps.google.com/maps?q=Madhusudan%20Complex%20Jakatnaka%20Radar%20Road%20Gokulnagar%20Jamnagar%20Gujarat&t=&z=15&ie=UTF8&iwloc=&output=embed"
                className="w-full h-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
              <a
                href={contactInfo.office_map_url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open HARVI Office Location in Google Maps"
                className="absolute inset-0 bg-transparent"
              />
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 py-3 px-4 text-center text-xs text-slate-300 flex flex-wrap items-center justify-center gap-2">
          <span>© {new Date().getFullYear()} HARVI Investment & Insurance. All rights reserved.</span>
          <span>•</span>
          <span>
            Powered by{' '}
            <a
              href={NAVJIVAN_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#E5C76B] hover:underline font-semibold"
            >
              Navjivan Infotech
            </a>
          </span>
        </div>
      </footer>
    </div>
  );
}
