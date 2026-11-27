import { useMemo, useState } from 'react';
import { Camera, Plus, Save, ShieldCheck, Trash2, UserPlus } from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  DeliveryPartner,
  Order,
  OrderStatus,
  Product,
  ProductCategory,
} from '../types';
import {
  CATEGORY_LABELS,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  VALIDATION,
} from '../types';
import { PRODUCT_PHOTO_OPTIONS } from '../data/initialVegetables';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../firebase';
import { VegetableVisual } from './VegetableVisual';
import { ProductPhotoModal, ProductPhotoPicker } from './ProductPhotoPicker';

interface AdminPanelViewProps {
  user: User | null;
  isAdmin: boolean;
  products: Product[];
  orders: Order[];
  deliveryPartners: DeliveryPartner[];
  onSignIn: () => Promise<void>;
  onSeedCatalog: () => Promise<void>;
  onUpdateProduct: (
    productId: string,
    updates: Partial<
      Pick<
        Product,
        'price' | 'mrp' | 'stock' | 'isAvailable' | 'unit' | 'nameBn' | 'imageUrl' | 'illustrationKey'
      >
    >
  ) => Promise<void>;
  onCreateProduct: (
    product: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
  onAdminUpdateOrder: (
    order: Order,
    updates: {
      status?: OrderStatus;
      paymentStatus?: Order['paymentStatus'];
      deliveryPartnerId?: string;
      deliveryPartnerName?: string;
      deliveryNote?: string;
    }
  ) => Promise<void>;
  onAddDeliveryPartner: (partner: {
    name: string;
    phone: string;
    area: string;
    uid: string;
  }) => Promise<void>;
  onDeleteDeliveryPartner: (partnerId: string) => Promise<void>;
}

interface ProductDraft {
  price: string;
  mrp: string;
  stock: string;
  isAvailable: boolean;
}

const ALL_STATUSES: OrderStatus[] = [
  'placed',
  'confirmed',
  'packed',
  'out_for_delivery',
  'delivered',
  'cancelled',
];

export function AdminPanelView({
  user,
  isAdmin,
  products,
  orders,
  deliveryPartners,
  onSignIn,
  onSeedCatalog,
  onUpdateProduct,
  onCreateProduct,
  onDeleteProduct,
  onAdminUpdateOrder,
  onAddDeliveryPartner,
  onDeleteDeliveryPartner,
}: AdminPanelViewProps) {
  const [subTab, setSubTab] = useState<'inventory' | 'orders' | 'staff'>('inventory');
  const [drafts, setDrafts] = useState<Record<string, ProductDraft>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string>('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingPhotoProduct, setEditingPhotoProduct] = useState<Product | null>(null);
  const [savingPhoto, setSavingPhoto] = useState(false);

  // Add new vegetable/spice state
  const [newNameBn, setNewNameBn] = useState('');
  const [newNameEn, setNewNameEn] = useState('');
  const [newCategory, setNewCategory] = useState<ProductCategory>('seasonal');
  const [newUnit, setNewUnit] = useState('৫০০ গ্রাম');
  const [newPrice, setNewPrice] = useState('35');
  const [newMrp, setNewMrp] = useState('42');
  const [newStock, setNewStock] = useState('30');
  const [newOrigin, setNewOrigin] = useState('স্থানীয় খেত');
  const [newDesc, setNewDesc] = useState('ভোরের তাজা খেতের সবজি।');
  const [newImageUrl, setNewImageUrl] = useState<string>(PRODUCT_PHOTO_OPTIONS[4].value);
  const [newIllustrationKey, setNewIllustrationKey] = useState<string>(
    PRODUCT_PHOTO_OPTIONS[4].illustrationKey
  );

  // Add delivery partner state
  const [partnerName, setPartnerName] = useState('');
  const [partnerPhone, setPartnerPhone] = useState('');
  const [partnerArea, setPartnerArea] = useState('');
  const [partnerUid, setPartnerUid] = useState('');

  const kpis = useMemo(() => {
    const lowStock = products.filter((p) => p.stock <= 10 || !p.isAvailable).length;
    const activeOrders = orders.filter(
      (o) => o.status !== 'delivered' && o.status !== 'cancelled'
    ).length;
    const totalRevenue = orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + o.totalAmount, 0);
    return {
      totalProducts: products.length,
      lowStock,
      activeOrders,
      totalRevenue,
    };
  }, [products, orders]);

  const showToast = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(''), 3200);
  };

  if (!user || !isAdmin) {
    return (
      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-14">
        <div className="bg-white border border-[#E3E7E2] rounded-xl p-8 sm:p-10 text-center space-y-4">
          <ShieldCheck className="w-10 h-10 text-[#1B5E3A] mx-auto" />
          <h1 className="font-display text-2xl font-bold text-[#181A18]">
            অ্যাডমিন প্যানেল — প্রবেশাধিকার
          </h1>
          <p className="text-sm text-[#4B524C] max-w-md mx-auto leading-relaxed">
            সবজি ও মসলার দাম, স্টক ও অর্ডার পরিচালনা করতে দোকানের অ্যাডমিন অ্যাকাউন্ট (
            <span className="font-mono-num text-[#181A18]">{BOOTSTRAPPED_ADMIN_EMAIL}</span>) দিয়ে
            Google লগইন করুন।
          </p>
          {user ? (
            <p className="text-xs text-[#B91C1C]">
              বর্তমানে লগইন করা অ্যাকাউন্ট: <span className="font-mono-num">{user.email}</span> (অ্যাডমিন অনুমতি নেই)
            </p>
          ) : null}
          <button
            type="button"
            onClick={() => void onSignIn()}
            className="px-6 py-3 text-sm font-semibold text-white bg-[#1B5E3A] hover:bg-[#14472B] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            অ্যাডমিন Google অ্যাকাউন্টে লগইন করুন
          </button>
        </div>
      </section>
    );
  }

  const getDraft = (product: Product): ProductDraft =>
    drafts[product.id] ?? {
      price: String(product.price),
      mrp: String(product.mrp),
      stock: String(product.stock),
      isAvailable: product.isAvailable,
    };

  const setDraftField = (
    product: Product,
    patch: Partial<ProductDraft>
  ) => {
    setDrafts((prev) => ({
      ...prev,
      [product.id]: { ...getDraft(product), ...patch },
    }));
  };

  const handleSaveProduct = async (product: Product) => {
    const draft = getDraft(product);
    const price = Math.max(1, Math.min(10000, Number(draft.price) || product.price));
    const mrp = Math.max(price, Math.min(10000, Number(draft.mrp) || price));
    const stock = Math.max(0, Math.min(10000, Math.floor(Number(draft.stock) || 0)));

    try {
      setSavingId(product.id);
      await onUpdateProduct(product.id, {
        price,
        mrp,
        stock,
        isAvailable: draft.isAvailable,
      });
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[product.id];
        return next;
      });
      showToast(`"${product.nameBn}"-এর দাম (₹${price}) ও স্টক (${stock}) আপডেট হয়েছে।`);
    } finally {
      setSavingId(null);
    }
  };

  const handleSaveProductPhoto = async (
    product: Product,
    next: { imageUrl: string; illustrationKey: string }
  ) => {
    try {
      setSavingPhoto(true);
      await onUpdateProduct(product.id, {
        imageUrl: next.imageUrl,
        illustrationKey: next.illustrationKey,
      });
      setEditingPhotoProduct(null);
      showToast(`"${product.nameBn}"-এর ছবি সফলভাবে আপডেট হয়েছে।`);
    } finally {
      setSavingPhoto(false);
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const price = Math.max(1, Math.min(10000, Number(newPrice) || 20));
    const mrp = Math.max(price, Math.min(10000, Number(newMrp) || price));
    const stock = Math.max(0, Math.min(10000, Math.floor(Number(newStock) || 0)));

    if (!newNameBn.trim() || !newUnit.trim()) return;

    await onCreateProduct({
      nameBn: newNameBn.trim().slice(0, 80),
      nameEn: (newNameEn.trim() || newNameBn.trim()).slice(0, 80),
      category: newCategory,
      unit: newUnit.trim().slice(0, 30),
      price,
      mrp,
      stock,
      imageUrl: newImageUrl,
      illustrationKey: newIllustrationKey || (newCategory === 'masala' ? 'masala' : 'seasonal'),
      origin: (newOrigin.trim() || 'স্থানীয় খেত').slice(0, 60),
      description: (newDesc.trim() || 'তাজা খেতের সবজি।').slice(0, 200),
      isAvailable: stock > 0,
    });

    setNewNameBn('');
    setNewNameEn('');
    setNewImageUrl(PRODUCT_PHOTO_OPTIONS[4].value);
    setNewIllustrationKey(PRODUCT_PHOTO_OPTIONS[4].illustrationKey);
    setShowAddForm(false);
    showToast('নতুন পণ্য সফলভাবে দোকানে যোগ করা হয়েছে।');
  };

  const handleAddPartner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      partnerName.trim().length < 2 ||
      !VALIDATION.PHONE_REGEX.test(partnerPhone.trim()) ||
      partnerArea.trim().length < 2
    ) {
      showToast('কর্মীর সঠিক নাম, ১০ সংখ্যার ফোন ও এলাকা লিখুন।');
      return;
    }
    await onAddDeliveryPartner({
      name: partnerName.trim().slice(0, 80),
      phone: partnerPhone.trim(),
      area: partnerArea.trim().slice(0, 80),
      uid: partnerUid.trim().slice(0, 128),
    });
    setPartnerName('');
    setPartnerPhone('');
    setPartnerArea('');
    setPartnerUid('');
    showToast('নতুন ডেলিভারি কর্মী তালিকাভুক্ত হয়েছে।');
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E3E7E2]">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#181A18]">
            অ্যাডমিন প্যানেল
          </h1>
          <p className="text-sm text-[#5B635C] mt-1">
            সবজি ও মসলার দাম ও স্টক সরাসরি পরিবর্তন করুন এবং গ্রাহকের অর্ডার ডিসপ্যাচ করুন।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {products.length === 0 && (
            <button
              type="button"
              onClick={() => void onSeedCatalog()}
              className="px-4 py-2.5 text-xs font-semibold text-[#1B5E3A] border border-[#1B5E3A] rounded-lg hover:bg-[#1B5E3A]/5 whitespace-nowrap cursor-pointer"
            >
              প্রাথমিক সবজি ও মসলা লোড করুন
            </button>
          )}
          <div className="inline-flex items-center gap-1 p-1 bg-[#F2F4F1] rounded-xl border border-[#E3E7E2]">
            <button
              type="button"
              onClick={() => setSubTab('inventory')}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                subTab === 'inventory'
                  ? 'bg-white text-[#181A18] shadow-xs'
                  : 'text-[#4B524C] hover:text-[#181A18]'
              }`}
            >
              দাম ও স্টক ({products.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('orders')}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                subTab === 'orders'
                  ? 'bg-white text-[#181A18] shadow-xs'
                  : 'text-[#4B524C] hover:text-[#181A18]'
              }`}
            >
              অর্ডার ({orders.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('staff')}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                subTab === 'staff'
                  ? 'bg-white text-[#181A18] shadow-xs'
                  : 'text-[#4B524C] hover:text-[#181A18]'
              }`}
            >
              ডেলিভারি কর্মী ({deliveryPartners.length})
            </button>
          </div>
        </div>
      </div>

      {/* KPI Strip — Full-Width 4-Column Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E3E7E2] rounded-xl p-5">
          <p className="text-xs text-[#5B635C]">মোট পণ্যের তালিকা</p>
          <p className="font-mono-num text-2xl font-bold text-[#181A18] mt-1">
            {kpis.totalProducts}
          </p>
        </div>
        <div className="bg-white border border-[#E3E7E2] rounded-xl p-5">
          <p className="text-xs text-[#5B635C]">কম স্টক / বন্ধ আইটেম</p>
          <p className="font-mono-num text-2xl font-bold text-[#B45309] mt-1">
            {kpis.lowStock}
          </p>
        </div>
        <div className="bg-white border border-[#E3E7E2] rounded-xl p-5">
          <p className="text-xs text-[#5B635C]">চলমান অর্ডার</p>
          <p className="font-mono-num text-2xl font-bold text-[#1B5E3A] mt-1">
            {kpis.activeOrders}
          </p>
        </div>
        <div className="bg-white border border-[#E3E7E2] rounded-xl p-5">
          <p className="text-xs text-[#5B635C]">মোট অর্ডার মূল্য</p>
          <p className="font-mono-num text-2xl font-bold text-[#181A18] mt-1">
            ₹{kpis.totalRevenue}
          </p>
        </div>
      </div>

      {feedback && (
        <div className="p-3.5 text-sm font-medium text-[#1B5E3A] bg-[#EEF6F0] border border-[#C6DFCD] rounded-lg">
          {feedback}
        </div>
      )}

      {/* SUB-TAB 1: PRICE & STOCK MANAGEMENT */}
      {subTab === 'inventory' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[#181A18]">সবজি ও মসলার দাম ও স্টক তালিকা</h2>
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#1B5E3A] hover:bg-[#14472B] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{showAddForm ? 'ফর্ম বন্ধ করুন' : 'নতুন পণ্য যোগ করুন'}</span>
            </button>
          </div>

          {showAddForm && (
            <form
              onSubmit={(e) => void handleCreateProduct(e)}
              className="bg-white border border-[#D4DBD3] rounded-xl p-6 space-y-4"
            >
              <h3 className="text-base font-semibold text-[#181A18]">নতুন সবজি বা মসলা সংযোজন</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#4B524C] mb-1">
                    পণ্যের বাংলা নাম *
                  </label>
                  <input
                    required
                    value={newNameBn}
                    onChange={(e) => setNewNameBn(e.target.value)}
                    placeholder="যেমন: তাজা পটল / হলুদ গুঁড়ো"
                    className="w-full px-3 py-2 text-sm border border-[#D4DBD3] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4B524C] mb-1">
                    ইংরেজি নাম
                  </label>
                  <input
                    value={newNameEn}
                    onChange={(e) => setNewNameEn(e.target.value)}
                    placeholder="Pointed Gourd / Turmeric"
                    className="w-full px-3 py-2 text-sm border border-[#D4DBD3] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4B524C] mb-1">
                    ক্যাটাগরি *
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as ProductCategory)}
                    className="w-full px-3 py-2 text-sm border border-[#D4DBD3] rounded-lg bg-white"
                  >
                    <option value="masala">{CATEGORY_LABELS.masala}</option>
                    <option value="potato">{CATEGORY_LABELS.potato}</option>
                    <option value="onion">{CATEGORY_LABELS.onion}</option>
                    <option value="tomato">{CATEGORY_LABELS.tomato}</option>
                    <option value="leafy">{CATEGORY_LABELS.leafy}</option>
                    <option value="seasonal">{CATEGORY_LABELS.seasonal}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4B524C] mb-1">
                    ওজন / একক *
                  </label>
                  <input
                    required
                    value={newUnit}
                    onChange={(e) => setNewUnit(e.target.value)}
                    placeholder="৫০০ গ্রাম / ১ কেজি"
                    className="w-full px-3 py-2 text-sm border border-[#D4DBD3] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4B524C] mb-1">
                    বিক্রয় দাম (₹) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    required
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono-num border border-[#D4DBD3] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4B524C] mb-1">
                    বাজার দর / MRP (₹) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    required
                    value={newMrp}
                    onChange={(e) => setNewMrp(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono-num border border-[#D4DBD3] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4B524C] mb-1">
                    স্টক সংখ্যা *
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={10000}
                    required
                    value={newStock}
                    onChange={(e) => setNewStock(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono-num border border-[#D4DBD3] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4B524C] mb-1">উৎস / খেত</label>
                  <input
                    value={newOrigin}
                    onChange={(e) => setNewOrigin(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#D4DBD3] rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4B524C] mb-1">সংক্ষিপ্ত বিবরণ</label>
                <input
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#D4DBD3] rounded-lg"
                />
              </div>

              {/* Dedicated Product Photo Upload / URL / Studio Picker */}
              <div className="pt-3 border-t border-[#EEF1ED] space-y-2">
                <h4 className="text-sm font-semibold text-[#181A18] flex items-center gap-1.5">
                  <Camera className="w-4 h-4 text-[#1B5E3A]" />
                  <span>সবজি বা মসলার ছবি যোগ করুন</span>
                </h4>
                <ProductPhotoPicker
                  imageUrl={newImageUrl}
                  illustrationKey={newIllustrationKey}
                  productName={newNameBn || 'নতুন পণ্য'}
                  onChange={(next) => {
                    setNewImageUrl(next.imageUrl);
                    setNewIllustrationKey(next.illustrationKey);
                  }}
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-4 py-2 text-xs font-semibold text-[#4B524C] border border-[#D4DBD3] rounded-lg hover:bg-[#F2F4F1] cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold text-white bg-[#1B5E3A] hover:bg-[#14472B] rounded-lg cursor-pointer"
                >
                  পণ্য যোগ করুন
                </button>
              </div>
            </form>
          )}

          <div className="bg-white border border-[#E3E7E2] rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="border-b border-[#E3E7E2] bg-[#F7F8F6] text-xs font-semibold text-[#5B635C]">
                  <th className="py-3.5 px-4">সবজি / মসলা</th>
                  <th className="py-3.5 px-4">বিক্রয় দাম (₹)</th>
                  <th className="py-3.5 px-4">MRP (₹)</th>
                  <th className="py-3.5 px-4">স্টক পরিমাণ</th>
                  <th className="py-3.5 px-4">অবস্থা</th>
                  <th className="py-3.5 px-4 text-right">কার্যক্রম</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF1ED] text-sm">
                {products.map((product) => {
                  const draft = getDraft(product);
                  const isDirty = Boolean(drafts[product.id]);
                  return (
                    <tr key={product.id} className="hover:bg-[#FAFAF8]">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setEditingPhotoProduct(product)}
                            title={`${product.nameBn}-এর ছবি পরিবর্তন করুন`}
                            aria-label={`${product.nameBn}-এর ছবি পরিবর্তন করুন`}
                            className="group relative w-14 h-11 rounded-lg overflow-hidden bg-[#F2F4F1] border border-[#D4DBD3] hover:border-[#1B5E3A] shrink-0 cursor-pointer"
                          >
                            <VegetableVisual
                              imageUrl={product.imageUrl}
                              illustrationKey={product.illustrationKey}
                              nameBn={product.nameBn}
                            />
                            <span className="absolute inset-0 bg-[#181A18]/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                              <Camera className="w-4 h-4" />
                            </span>
                          </button>
                          <div className="min-w-0">
                            <p className="font-semibold text-[#181A18]">{product.nameBn}</p>
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#5B635C]">
                              <span>
                                {CATEGORY_LABELS[product.category]} · {product.unit}
                              </span>
                              <button
                                type="button"
                                onClick={() => setEditingPhotoProduct(product)}
                                className="inline-flex items-center gap-1 text-[#1B5E3A] hover:underline font-semibold cursor-pointer whitespace-nowrap"
                              >
                                <Camera className="w-3 h-3" />
                                <span>{product.imageUrl ? 'ছবি বদলান' : 'ছবি দিন'}</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <input
                          type="number"
                          min={1}
                          max={10000}
                          aria-label={`${product.nameBn} বিক্রয় দাম`}
                          value={draft.price}
                          onChange={(e) => setDraftField(product, { price: e.target.value })}
                          className="w-24 px-2.5 py-1.5 font-mono-num text-sm border border-[#D4DBD3] rounded-lg focus:outline-none focus:border-[#1B5E3A]"
                        />
                      </td>

                      <td className="py-3.5 px-4">
                        <input
                          type="number"
                          min={1}
                          max={10000}
                          aria-label={`${product.nameBn} MRP`}
                          value={draft.mrp}
                          onChange={(e) => setDraftField(product, { mrp: e.target.value })}
                          className="w-24 px-2.5 py-1.5 font-mono-num text-sm border border-[#D4DBD3] rounded-lg focus:outline-none focus:border-[#1B5E3A]"
                        />
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min={0}
                            max={10000}
                            aria-label={`${product.nameBn} স্টক`}
                            value={draft.stock}
                            onChange={(e) => setDraftField(product, { stock: e.target.value })}
                            className="w-20 px-2.5 py-1.5 font-mono-num text-sm border border-[#D4DBD3] rounded-lg focus:outline-none focus:border-[#1B5E3A]"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setDraftField(product, {
                                stock: String((Number(draft.stock) || 0) + 10),
                              })
                            }
                            className="px-2 py-1.5 text-xs font-mono-num font-semibold text-[#1B5E3A] bg-[#F2F4F1] hover:bg-[#E3E7E2] rounded-md cursor-pointer"
                          >
                            +10
                          </button>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() =>
                            setDraftField(product, { isAvailable: !draft.isAvailable })
                          }
                          className={`px-3 py-1.5 text-xs font-semibold rounded-lg border whitespace-nowrap cursor-pointer ${
                            draft.isAvailable
                              ? 'text-[#1B5E3A] border-[#B8D5C1] bg-[#EEF6F0]'
                              : 'text-[#B91C1C] border-[#FECACA] bg-[#FEF2F2]'
                          }`}
                        >
                          {draft.isAvailable ? 'বিক্রয় চালু' : 'বন্ধ আছে'}
                        </button>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            disabled={savingId === product.id}
                            onClick={() => void handleSaveProduct(product)}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                              isDirty
                                ? 'bg-[#1B5E3A] text-white hover:bg-[#14472B]'
                                : 'bg-[#F2F4F1] text-[#3F4640] hover:bg-[#E3E7E2]'
                            }`}
                          >
                            <Save className="w-3.5 h-3.5" />
                            <span>{savingId === product.id ? 'সেভ হচ্ছে...' : 'সংরক্ষণ'}</span>
                          </button>
                          <button
                            type="button"
                            aria-label={`${product.nameBn} মুছে ফেলুন`}
                            onClick={() => void onDeleteProduct(product.id)}
                            className="p-2 text-[#7B837C] hover:text-[#B91C1C] rounded-lg hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: ORDER DISPATCH & STATUS CONTROL */}
      {subTab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="bg-white border border-[#E3E7E2] rounded-xl p-10 text-center text-sm text-[#5B635C]">
              এখনও কোনো অর্ডার আসেনি।
            </div>
          ) : (
            orders.map((order) => (
              <div
                key={order.id}
                className="bg-white border border-[#E3E7E2] rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#5B635C]">
                    <span className="font-mono-num text-sm font-bold text-[#181A18]">
                      {order.trackingCode}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{order.customerName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">{order.customerPhone}</span>
                    <span aria-hidden="true">·</span>
                    <span>{PAYMENT_METHOD_LABELS[order.paymentMethod]}</span>
                  </div>
                  <p className="text-xs text-[#4B524C]">
                    {order.deliveryAddress} — {order.pincode}
                  </p>
                  <p className="text-xs text-[#5B635C]">
                    আইটেম: {order.items.map((it) => `${it.nameBn} × ${it.quantity}`).join(', ')} ·{' '}
                    <strong className="font-mono-num text-[#181A18]">₹{order.totalAmount}</strong>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <select
                    aria-label="অর্ডার স্ট্যাটাস"
                    value={order.status}
                    onChange={(e) => {
                      const nextStatus = e.target.value as OrderStatus;
                      void onAdminUpdateOrder(order, {
                        status: nextStatus,
                        paymentStatus:
                          nextStatus === 'delivered' ? 'paid' : order.paymentStatus,
                      }).then(() =>
                        showToast(
                          `${order.trackingCode}-এর স্ট্যাটাস "${ORDER_STATUS_LABELS[nextStatus]}" করা হয়েছে।`
                        )
                      );
                    }}
                    className="px-3 py-2 text-xs font-semibold bg-white border border-[#D4DBD3] rounded-lg focus:outline-none focus:border-[#1B5E3A]"
                  >
                    {ALL_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {ORDER_STATUS_LABELS[st]}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="ডেলিভারি কর্মী নির্বাচন"
                    value={order.deliveryPartnerName}
                    onChange={(e) => {
                      const selectedName = e.target.value;
                      const found = deliveryPartners.find((dp) => dp.name === selectedName);
                      void onAdminUpdateOrder(order, {
                        deliveryPartnerName: selectedName,
                        deliveryPartnerId: found?.uid ?? '',
                        deliveryNote: selectedName
                          ? `${selectedName} আপনার অর্ডারটি নিয়ে আসছেন`
                          : order.deliveryNote,
                      }).then(() =>
                        showToast(`${order.trackingCode}-এ ডেলিভারি কর্মী নির্ধারিত হয়েছে।`)
                      );
                    }}
                    className="px-3 py-2 text-xs bg-white border border-[#D4DBD3] rounded-lg focus:outline-none focus:border-[#1B5E3A]"
                  >
                    <option value="">ডেলিভারি কর্মী বেছে নিন</option>
                    <option value="রবিউল ইসলাম (নিজস্ব)">রবিউল ইসলাম (নিজস্ব)</option>
                    <option value="সুবীর দাস (নিজস্ব)">সুবীর দাস (নিজস্ব)</option>
                    {deliveryPartners.map((dp) => (
                      <option key={dp.id} value={dp.name}>
                        {dp.name} ({dp.area})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* SUB-TAB 3: DELIVERY STAFF ROSTER */}
      {subTab === 'staff' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form
            onSubmit={(e) => void handleAddPartner(e)}
            className="lg:col-span-5 bg-white border border-[#E3E7E2] rounded-xl p-6 space-y-4 h-fit"
          >
            <h2 className="text-base font-semibold text-[#181A18] flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-[#1B5E3A]" />
              <span>নতুন ডেলিভারি কর্মী যোগ করুন</span>
            </h2>
            <div>
              <label className="block text-xs font-medium text-[#4B524C] mb-1">কর্মীর নাম *</label>
              <input
                required
                value={partnerName}
                onChange={(e) => setPartnerName(e.target.value)}
                placeholder="যেমন: অমিত মণ্ডল"
                className="w-full px-3.5 py-2 text-sm border border-[#D4DBD3] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4B524C] mb-1">মোবাইল নম্বর *</label>
              <input
                required
                value={partnerPhone}
                onChange={(e) => setPartnerPhone(e.target.value)}
                placeholder="9830011223"
                className="w-full px-3.5 py-2 text-sm font-mono-num border border-[#D4DBD3] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4B524C] mb-1">ডেলিভারি এলাকা *</label>
              <input
                required
                value={partnerArea}
                onChange={(e) => setPartnerArea(e.target.value)}
                placeholder="যেমন: বারাসাত / সল্টলেক"
                className="w-full px-3.5 py-2 text-sm border border-[#D4DBD3] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4B524C] mb-1">
                কর্মীর Firebase UID (ঐচ্ছিক — নিজস্ব লগইনের জন্য)
              </label>
              <input
                value={partnerUid}
                onChange={(e) => setPartnerUid(e.target.value)}
                placeholder="ঐচ্ছিক"
                className="w-full px-3.5 py-2 text-sm font-mono-num border border-[#D4DBD3] rounded-lg"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#1B5E3A] hover:bg-[#14472B] rounded-lg transition-colors cursor-pointer"
            >
              তালিকায় যুক্ত করুন
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {deliveryPartners.length === 0 ? (
              <div className="bg-white border border-[#E3E7E2] rounded-xl p-8 text-center text-sm text-[#5B635C]">
                এখনও কোনো ডেলিভারি কর্মী যুক্ত করা হয়নি। বাম পাশের ফর্ম থেকে কর্মী যোগ করুন।
              </div>
            ) : (
              deliveryPartners.map((dp) => (
                <div
                  key={dp.id}
                  className="bg-white border border-[#E3E7E2] rounded-xl p-5 flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="font-semibold text-[#181A18]">{dp.name}</p>
                    <p className="text-xs text-[#5B635C] mt-0.5">
                      <span className="font-mono-num">{dp.phone}</span> · এলাকা: {dp.area}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onDeleteDeliveryPartner(dp.id)}
                    className="p-2 text-[#7B837C] hover:text-[#B91C1C] rounded-lg hover:bg-[#FEF2F2] cursor-pointer"
                    aria-label={`${dp.name} বাদ দিন`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
      {/* Product Photo Upload & Change Modal */}
      {editingPhotoProduct && (
        <ProductPhotoModal
          productName={editingPhotoProduct.nameBn}
          initialImageUrl={editingPhotoProduct.imageUrl}
          initialIllustrationKey={editingPhotoProduct.illustrationKey}
          saving={savingPhoto}
          onClose={() => setEditingPhotoProduct(null)}
          onSave={(next) => handleSaveProductPhoto(editingPhotoProduct, next)}
        />
      )}
    </section>
  );
}
