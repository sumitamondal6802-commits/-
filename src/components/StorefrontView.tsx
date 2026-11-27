import { useMemo, useState } from 'react';
import { Minus, Plus, Search, ShoppingBag, ArrowRight } from 'lucide-react';
import type { CartItem, Product, ProductCategory } from '../types';
import { CATEGORY_LABELS } from '../types';
import { HERO_IMAGE_URL } from '../data/initialVegetables';
import { VegetableVisual } from './VegetableVisual';
import { StoreDeliveryAreaMap } from './maps/DeliveryTrackingMap';

interface StorefrontViewProps {
  products: Product[];
  loadingProducts: boolean;
  cart: CartItem[];
  onAddToCart: (product: Product) => void;
  onUpdateQty: (productId: string, delta: number) => void;
  onOpenTracking: () => void;
}

const CATEGORIES: Array<'all' | ProductCategory> = [
  'all',
  'masala',
  'potato',
  'onion',
  'tomato',
  'leafy',
  'seasonal',
];

export function StorefrontView({
  products,
  loadingProducts,
  cart,
  onAddToCart,
  onUpdateQty,
  onOpenTracking,
}: StorefrontViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<'all' | ProductCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const cartQtyMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of cart) {
      map.set(item.productId, item.quantity);
    }
    return map;
  }, [cart]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      if (inStockOnly && (!p.isAvailable || p.stock <= 0)) return false;
      if (!q) return true;
      return (
        p.nameBn.toLowerCase().includes(q) ||
        p.nameEn.toLowerCase().includes(q) ||
        p.origin.toLowerCase().includes(q) ||
        CATEGORY_LABELS[p.category].toLowerCase().includes(q)
      );
    });
  }, [products, selectedCategory, searchQuery, inStockOnly]);

  const scrollToCatalog = () => {
    const el = document.getElementById('vegetable-catalog');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="space-y-16 pb-20">
      {/* Section 1: Editorial Split Storefront Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center py-2 lg:py-6">
            <p className="text-xs font-medium tracking-wide text-[#5B635C] mb-4">
              ভোরবেলার খেতের সবজি · খাঁটি গুঁড়ো ও গোটা মসলা
            </p>
            <h1
              className="font-display font-bold text-[#181A18] leading-[1.2] tracking-tight mb-5 max-w-xl"
              style={{ fontSize: 'clamp(2.1rem, 3.8vw, 3.35rem)', textWrap: 'balance' }}
            >
              তাজা খেতের সবজি ও খাঁটি মসলা, সোজা আপনার রান্নাঘরে
            </h1>
            <p className="text-base text-[#4B524C] leading-relaxed max-w-lg mb-8">
              আলু, পেঁয়াজ, পাকা টমেটো, শাকসবজি থেকে শুরু করে খাঁটি হলুদ, লঙ্কা, জিরা, পাঁচফোড়ন ও
              শাহী গরম মসলা—সবই একসাথে।
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={scrollToCatalog}
                className="inline-flex items-center gap-2 px-6 py-3 min-h-[44px] text-sm font-semibold text-white bg-[#1B5E3A] hover:bg-[#14472B] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>আজকের বাজার দেখুন</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onOpenTracking}
                className="inline-flex items-center px-5 py-3 min-h-[44px] text-sm font-semibold text-[#181A18] border border-[#D4DBD3] bg-white hover:bg-[#F2F4F1] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                অর্ডার ট্র্যাক করুন
              </button>
            </div>
            <div className="mt-8 pt-6 border-t border-[#E3E7E2] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#5B635C]">
              <span>₹199+ অর্ডারে ফ্রি ডেলিভারি</span>
              <span aria-hidden="true">·</span>
              <span>UPI, PhonePe, Google Pay ও COD</span>
              <span aria-hidden="true">·</span>
              <span>লাইভ অর্ডার ট্র্যাকিং</span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="w-full h-72 sm:h-96 lg:h-full min-h-[320px] rounded-2xl overflow-hidden bg-[#F2F4F1] border border-[#E3E7E2]">
              {!heroImgFailed ? (
                <img
                  src={HERO_IMAGE_URL}
                  alt="তাজা সবজির ঝুড়ি — আলু, পেঁয়াজ, টমেটো, পালং শাক, বেগুন ও কাঁচা লঙ্কা"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <VegetableVisual nameBn="তাজা সবজির বাজার" illustrationKey="seasonal" />
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Categories & Product Catalog */}
      <section id="vegetable-catalog" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E3E7E2]">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#181A18]">
              আজকের তাজা সবজি ও খাঁটি মসলা
            </h2>
            <p className="text-sm text-[#5B635C] mt-1">
              মোট <span className="font-mono-num font-semibold text-[#181A18]">{filteredProducts.length}</span> ধরনের সবজি ও মসলা পাওয়া যাচ্ছে
            </p>
          </div>

          {/* Search & Availability Filter */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#6B736C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="সবজি বা মসলা খুঁজুন (আলু, হলুদ, জিরা...)"
                aria-label="সবজি বা মসলা খুঁজুন"
                className="w-full sm:w-64 pl-10 pr-4 py-2.5 min-h-[42px] text-sm bg-white border border-[#D4DBD3] rounded-lg text-[#181A18] placeholder:text-[#7B837C] focus:outline-none focus:border-[#1B5E3A] focus:ring-2 focus:ring-[#1B5E3A]/15"
              />
            </div>
            <button
              type="button"
              onClick={() => setInStockOnly((v) => !v)}
              className={`px-4 py-2.5 min-h-[42px] text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                inStockOnly
                  ? 'bg-[#1B5E3A] text-white border-[#1B5E3A]'
                  : 'bg-white text-[#3F4640] border-[#D4DBD3] hover:bg-[#F2F4F1]'
              }`}
            >
              শুধু স্টকে আছে
            </button>
          </div>
        </div>

        {/* Interactive Category Segmented Bar */}
        <div
          role="tablist"
          aria-label="সবজির ক্যাটাগরি"
          className="flex items-center gap-1.5 overflow-x-auto py-5 no-scrollbar"
        >
          <div className="inline-flex items-center gap-1 p-1 bg-[#F2F4F1] rounded-xl border border-[#E3E7E2]">
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 py-2 min-h-[38px] text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-[#181A18] font-semibold shadow-xs'
                      : 'text-[#4B524C] hover:text-[#181A18]'
                  }`}
                >
                  {CATEGORY_LABELS[cat]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Product Grid */}
        {loadingProducts ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8 pt-2">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="bg-white border border-[#E3E7E2] rounded-xl overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/3] bg-[#EBEEEA]" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-1/2 bg-[#EBEEEA] rounded" />
                  <div className="h-5 w-2/3 bg-[#EBEEEA] rounded" />
                  <div className="h-10 w-full bg-[#EBEEEA] rounded-lg mt-4" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="py-16 text-center bg-white border border-[#E3E7E2] rounded-xl mt-2">
            <p className="text-base font-semibold text-[#181A18]">কোনো পণ্য পাওয়া যায়নি</p>
            <p className="text-sm text-[#5B635C] mt-1">
              অনুগ্রহ করে অন্য ক্যাটাগরি নির্বাচন করুন বা অনুসন্ধান শব্দ পরিবর্তন করুন।
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setSearchQuery('');
                setInStockOnly(false);
              }}
              className="mt-4 px-5 py-2.5 text-sm font-semibold text-[#1B5E3A] border border-[#1B5E3A] rounded-lg hover:bg-[#1B5E3A]/5 transition-colors whitespace-nowrap cursor-pointer"
            >
              সব পণ্য দেখুন
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8 pt-2">
            {filteredProducts.map((product) => {
              const qtyInCart = cartQtyMap.get(product.id) ?? 0;
              const isOutOfStock = !product.isAvailable || product.stock <= 0;
              const isLowStock = !isOutOfStock && product.stock <= 10;

              return (
                <article
                  key={product.id}
                  className="group bg-white border border-[#E3E7E2] rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-sm"
                >
                  {/* 4:3 Studio Product Visual */}
                  <div className="aspect-[4/3] w-full bg-[#F2F4F1] overflow-hidden">
                    <VegetableVisual
                      imageUrl={product.imageUrl}
                      illustrationKey={product.illustrationKey}
                      nameBn={product.nameBn}
                      className="transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>

                  {/* Card Body — Identical Field Order, Zero Pill Badges */}
                  <div className="p-5 flex flex-col flex-1">
                    {/* Quiet 1-line unboxed metadata */}
                    <div className="flex items-center gap-1.5 text-xs text-[#5B635C] mb-1.5 flex-wrap">
                      <span>{CATEGORY_LABELS[product.category]}</span>
                      <span aria-hidden="true">·</span>
                      <span>{product.unit}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          isOutOfStock
                            ? 'text-[#B91C1C] font-semibold'
                            : isLowStock
                              ? 'text-[#B45309] font-medium'
                              : 'text-[#1B5E3A] font-medium'
                        }
                      >
                        {isOutOfStock
                          ? 'স্টক শেষ'
                          : isLowStock
                            ? `মাত্র ${product.stock} বাকি`
                            : 'স্টকে আছে'}
                      </span>
                    </div>

                    {/* Product Name & Origin */}
                    <h3 className="text-lg font-semibold text-[#181A18] leading-snug">
                      {product.nameBn}
                    </h3>
                    <p className="text-xs text-[#5B635C] mt-1 line-clamp-2 leading-relaxed">
                      {product.description} ({product.origin})
                    </p>

                    {/* Price & Cart Action pinned to baseline */}
                    <div className="mt-auto pt-4 flex items-center justify-between gap-4 border-t border-[#F0F2EF]">
                      <div className="flex items-baseline gap-2">
                        <span className="font-mono-num text-xl font-bold text-[#181A18]">
                          ₹{product.price}
                        </span>
                        {product.mrp > product.price && (
                          <span className="font-mono-num text-xs text-[#7B837C] line-through">
                            ₹{product.mrp}
                          </span>
                        )}
                      </div>

                      {isOutOfStock ? (
                        <button
                          type="button"
                          disabled
                          className="px-4 py-2 min-h-[40px] text-xs font-semibold text-[#7B837C] bg-[#F2F4F1] rounded-lg cursor-not-allowed whitespace-nowrap shrink-0"
                        >
                          স্টক নেই
                        </button>
                      ) : qtyInCart > 0 ? (
                        <div className="inline-flex items-center border border-[#1B5E3A] rounded-lg bg-[#1B5E3A]/5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(product.id, -1)}
                            aria-label={`${product.nameBn} পরিমাণ কমান`}
                            className="w-10 h-10 flex items-center justify-center text-[#1B5E3A] hover:bg-[#1B5E3A]/10 rounded-l-lg transition-colors cursor-pointer"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <span className="w-8 text-center font-mono-num text-sm font-bold text-[#181A18]">
                            {qtyInCart}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(product.id, 1)}
                            disabled={qtyInCart >= product.stock}
                            aria-label={`${product.nameBn} পরিমাণ বাড়ান`}
                            className="w-10 h-10 flex items-center justify-center text-[#1B5E3A] hover:bg-[#1B5E3A]/10 disabled:opacity-40 rounded-r-lg transition-colors cursor-pointer"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onAddToCart(product)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#1B5E3A] hover:bg-[#14472B] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>কার্টে যোগ করুন</span>
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 3: Delivery Area Interactive Map & Store Promise Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <StoreDeliveryAreaMap />

        <div className="border-t border-b border-[#E3E7E2] py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <h3 className="text-base font-semibold text-[#181A18] mb-2">
              01. খেতের তাজা সবজি ও খাঁটি মসলা
            </h3>
            <p className="text-sm text-[#4B524C] leading-relaxed">
              প্রতিদিন ভোরে স্থানীয় কৃষকদের কাছ থেকে তাজা সবজি এবং বাছাই করা ভেজালমুক্ত গুঁড়ো ও
              গোটা মসলা স্বাস্থ্যসম্মতভাবে প্যাক করা হয়।
            </p>
          </div>
          <div>
            <h3 className="text-base font-semibold text-[#181A18] mb-2">
              02. সহজ অনলাইন ও ক্যাশ পেমেন্ট
            </h3>
            <p className="text-sm text-[#4B524C] leading-relaxed">
              UPI, PhonePe ও Google Pay-এর মাধ্যমে তাৎক্ষণিক পেমেন্ট করুন অথবা অর্ডার হাতে পেয়ে
              বাড়িতে নগদ টাকা দিন।
            </p>
          </div>
          <div>
            <h3 className="text-base font-semibold text-[#181A18] mb-2">
              03. প্রতিটি ধাপে অর্ডার ট্র্যাকিং
            </h3>
            <p className="text-sm text-[#4B524C] leading-relaxed">
              অর্ডার গ্রহণ থেকে প্যাকিং এবং ডেলিভারি কর্মী রওনা হওয়া পর্যন্ত প্রতিটি আপডেট সরাসরি
              আপনার ফোনে দেখুন।
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
