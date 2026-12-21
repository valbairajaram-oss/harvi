import React, { useEffect, useState } from 'react';
import { CheckCircle2, Edit3, Plus, Trash2, X } from 'lucide-react';
import {
  createWebProduct,
  DEFAULT_PRODUCT_IMAGES,
  deleteWebProduct,
  listWebProducts,
  updateWebProduct,
  WEB_PRODUCT_CATEGORIES,
  type WebProduct,
} from '../api/webProducts';

export function WebProductsAdminPage() {
  const [products, setProducts] = useState<WebProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [category, setCategory] = useState<string>(WEB_PRODUCT_CATEGORIES[0]);
  const [title, setTitle] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [fullDetails, setFullDetails] = useState('');
  const [benefitsText, setBenefitsText] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [badge, setBadge] = useState('');
  const [sortOrder, setSortOrder] = useState(0);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await listWebProducts({ all: true });
      setProducts(res.products || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setCategory(WEB_PRODUCT_CATEGORIES[0]);
    setTitle('');
    setShortDescription('');
    setFullDetails('');
    setBenefitsText('');
    setImageUrl(DEFAULT_PRODUCT_IMAGES[WEB_PRODUCT_CATEGORIES[0]] || '');
    setBadge('');
    setSortOrder(products.length + 1);
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (p: WebProduct) => {
    setEditingId(p.id);
    setCategory(p.category);
    setTitle(p.title);
    setShortDescription(p.short_description);
    setFullDetails(p.full_details);
    setBenefitsText((p.benefits || []).join('\n'));
    setImageUrl(p.image_url || DEFAULT_PRODUCT_IMAGES[p.category] || '');
    setBadge(p.badge || '');
    setSortOrder(p.sort_order || 0);
    setIsActive(p.is_active);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !shortDescription.trim()) return;
    setSaving(true);
    try {
      const benefits = benefitsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      const payload = {
        category,
        title: title.trim(),
        short_description: shortDescription.trim(),
        full_details: fullDetails.trim() || shortDescription.trim(),
        benefits,
        image_url: imageUrl.trim() || DEFAULT_PRODUCT_IMAGES[category] || null,
        badge: badge.trim() || null,
        is_active: isActive,
        sort_order: Number(sortOrder) || 0,
      };
      if (editingId) {
        await updateWebProduct(editingId, payload);
      } else {
        await createWebProduct(payload);
      }
      setModalOpen(false);
      await load();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: WebProduct) => {
    if (!window.confirm(`"${p.title}" delete karvu chhe?`)) return;
    await deleteWebProduct(p.id);
    await load();
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-[#E5DEC9] p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#0B2341]">વેબસાઇટ પ્રોડક્ટ્સ & સેવાઓ (Web Products)</h2>
          <p className="text-xs text-slate-500">
            અહીંથી Add / Edit / Delete કરેલી પ્રોડક્ટ્સ મુખ્ય વેબસાઇટ (/) પર દેખાશે.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B2341] hover:bg-[#14355E] text-white text-xs font-semibold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          નવી પ્રોડક્ટ ઉમેરો
        </button>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-[#E5DEC9] p-8 text-center text-sm text-slate-500">
          લોડ થઈ રહ્યું છે...
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {products.map((p) => (
            <div
              key={p.id}
              className={`bg-white rounded-2xl border p-4 flex flex-col justify-between gap-3 ${
                p.is_active ? 'border-[#E5DEC9]' : 'border-red-200 opacity-75'
              }`}
            >
              <div className="space-y-2">
                <img
                  src={p.image_url || DEFAULT_PRODUCT_IMAGES[p.category] || '/products/lic.jpg'}
                  alt={p.title}
                  className="w-full h-32 object-cover rounded-xl border border-[#E5DEC9]"
                />
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#FAF7F0] text-[#0B2341] border border-[#E5DEC9]">
                    {p.category}
                  </span>
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                      p.is_active
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-red-50 text-red-700'
                    }`}
                  >
                    {p.is_active ? 'Active' : 'Hidden'}
                  </span>
                </div>
                <div className="font-bold text-sm text-[#0B2341]">{p.title}</div>
                <p className="text-xs text-slate-600 line-clamp-2">{p.short_description}</p>
                {p.benefits.length > 0 && (
                  <div className="text-[11px] text-emerald-700 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {p.benefits.length} ફાયદાઓ
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(p)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-[#0B2341] hover:bg-slate-50 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(p)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-50 text-red-700 text-xs font-medium hover:bg-red-100 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-[#0B2341]">
                {editingId ? 'પ્રોડક્ટ Edit કરો' : 'નવી પ્રોડક્ટ ઉમેરો'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">કેટેગરી *</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {WEB_PRODUCT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">ટાઇટલ (Title) *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">ટૂંકી વિગત (Card પર) *</label>
                <textarea
                  rows={2}
                  required
                  value={shortDescription}
                  onChange={(e) => setShortDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  સંપૂર્ણ વિગત (Detail Page પર)
                </label>
                <textarea
                  rows={4}
                  value={fullDetails}
                  onChange={(e) => setFullDetails(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  મુખ્ય ફાયદાઓ (દરેક લાઇનમાં 1 ફાયદો લખો)
                </label>
                <textarea
                  rows={4}
                  value={benefitsText}
                  onChange={(e) => setBenefitsText(e.target.value)}
                  placeholder={'ફાયદો 1\nફાયદો 2\nફાયદો 3'}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">પ્રોડક્ટ ઇમેજ URL</label>
                <input
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="/products/lic.jpg"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">બેજ (Badge)</label>
                  <input
                    type="text"
                    value={badge}
                    onChange={(e) => setBadge(e.target.value)}
                    placeholder="દા.ત. સૌથી લોકપ્રિય"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">ક્રમ (Sort Order)</label>
                  <input
                    type="number"
                    value={sortOrder}
                    onChange={(e) => setSortOrder(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                વેબસાઇટ પર બતાવો (Active)
              </label>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold cursor-pointer"
                >
                  રદ કરો
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-[#0B2341] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'સેવ થાય છે...' : 'સેવ કરો'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
