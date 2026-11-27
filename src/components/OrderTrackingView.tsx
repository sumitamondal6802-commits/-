import { useMemo, useState } from 'react';
import { Check, MapPin, Navigation, Package, Phone, Search, Truck, XCircle } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { Order, OrderStatus } from '../types';
import { ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS } from '../types';
import { OrderRouteMap } from './maps/DeliveryTrackingMap';
import { GoogleMapsNavigationPanel } from './maps/GoogleMapsNavigationPanel';

interface OrderTrackingViewProps {
  user: User | null;
  orders: Order[];
  loadingOrders: boolean;
  highlightedOrderId: string | null;
  onSignIn: () => Promise<void>;
  onCancelOrder: (order: Order) => Promise<void>;
  onGoHome: () => void;
}

const PROGRESS_STEPS: OrderStatus[] = [
  'placed',
  'confirmed',
  'packed',
  'out_for_delivery',
  'delivered',
];

function formatOrderTime(order: Order): string {
  if (!order.createdAt) return 'এইমাত্র';
  try {
    const date = order.createdAt.toDate();
    return date.toLocaleString('bn-BD', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'সাম্প্রতিক';
  }
}

export function OrderTrackingView({
  user,
  orders,
  loadingOrders,
  highlightedOrderId,
  onSignIn,
  onCancelOrder,
  onGoHome,
}: OrderTrackingViewProps) {
  const [trackingQuery, setTrackingQuery] = useState('');
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [openNavOrderId, setOpenNavOrderId] = useState<string | null>(null);

  const visibleOrders = useMemo(() => {
    const q = trackingQuery.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(
      (o) =>
        o.trackingCode.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.deliveryAddress.toLowerCase().includes(q)
    );
  }, [orders, trackingQuery]);

  const handleCancel = async (order: Order) => {
    try {
      setCancellingId(order.id);
      await onCancelOrder(order);
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E3E7E2]">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#181A18]">
            অর্ডার ট্র্যাকিং
          </h1>
          <p className="text-sm text-[#5B635C] mt-1">
            আপনার সবজি ও মসলার অর্ডার এখন কোন ধাপে আছে তা সরাসরি এখানে দেখুন।
          </p>
        </div>

        {user && orders.length > 0 && (
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#6B736C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={trackingQuery}
              onChange={(e) => setTrackingQuery(e.target.value)}
              placeholder="অর্ডার কোড (যেমন: KB-...)"
              className="w-full pl-10 pr-4 py-2.5 text-sm font-mono-num bg-white border border-[#D4DBD3] rounded-lg focus:outline-none focus:border-[#1B5E3A]"
            />
          </div>
        )}
      </div>

      {!user ? (
        <div className="bg-white border border-[#E3E7E2] rounded-xl p-10 text-center space-y-4">
          <Package className="w-10 h-10 text-[#1B5E3A] mx-auto" />
          <h2 className="font-display text-xl font-bold text-[#181A18]">
            আপনার অর্ডার দেখতে লগইন করুন
          </h2>
          <p className="text-sm text-[#4B524C] max-w-md mx-auto">
            Google অ্যাকাউন্ট দিয়ে সাইন-ইন করলে আপনার সব বর্তমান ও পূর্ববর্তী অর্ডারের লাইভ অবস্থান দেখতে পারবেন।
          </p>
          <button
            type="button"
            onClick={() => void onSignIn()}
            className="px-6 py-3 text-sm font-semibold text-white bg-[#1B5E3A] hover:bg-[#14472B] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Google দিয়ে লগইন করুন
          </button>
        </div>
      ) : loadingOrders ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div key={n} className="bg-white border border-[#E3E7E2] rounded-xl p-6 animate-pulse space-y-4">
              <div className="h-5 w-48 bg-[#EBEEEA] rounded" />
              <div className="h-16 w-full bg-[#EBEEEA] rounded" />
            </div>
          ))}
        </div>
      ) : visibleOrders.length === 0 ? (
        <div className="bg-white border border-[#E3E7E2] rounded-xl p-10 text-center space-y-4">
          <h2 className="text-lg font-semibold text-[#181A18]">
            {orders.length === 0 ? 'এখনও কোনো অর্ডার করা হয়নি' : 'এই কোডে কোনো অর্ডার মেলেনি'}
          </h2>
          <p className="text-sm text-[#5B635C]">
            {orders.length === 0
              ? 'তাজা সবজি ও খাঁটি মসলা অর্ডার করলে এখানে সরাসরি ট্র্যাকিং দেখতে পারবেন।'
              : 'অর্ডার কোডটি পুনরায় যাচাই করুন।'}
          </p>
          <button
            type="button"
            onClick={orders.length === 0 ? onGoHome : () => setTrackingQuery('')}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1B5E3A] hover:bg-[#14472B] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            {orders.length === 0 ? 'বাজারে যান' : 'সব অর্ডার দেখুন'}
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {visibleOrders.map((order) => {
            const currentStepIdx = PROGRESS_STEPS.indexOf(order.status);
            const isCancelled = order.status === 'cancelled';
            const isHighlighted = highlightedOrderId === order.id;

            return (
              <article
                key={order.id}
                className={`bg-white rounded-xl border p-6 space-y-6 ${
                  isHighlighted ? 'border-[#1B5E3A] ring-2 ring-[#1B5E3A]/15' : 'border-[#E3E7E2]'
                }`}
              >
                {/* Order Summary Row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EEF1ED]">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#5B635C]">
                      <span className="font-mono-num text-sm font-bold text-[#181A18]">
                        {order.trackingCode}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatOrderTime(order)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{PAYMENT_METHOD_LABELS[order.paymentMethod]}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          order.paymentStatus === 'paid'
                            ? 'text-[#1B5E3A] font-semibold'
                            : 'text-[#B45309] font-semibold'
                        }
                      >
                        {order.paymentStatus === 'paid' ? 'পরিশোধিত' : 'ডেলিভারিতে নগদ'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-mono-num text-lg font-bold text-[#181A18]">
                      ₹{order.totalAmount}
                    </span>
                    {order.status === 'placed' && (
                      <button
                        type="button"
                        disabled={cancellingId === order.id}
                        onClick={() => void handleCancel(order)}
                        className="text-xs font-semibold text-[#B91C1C] hover:underline whitespace-nowrap cursor-pointer"
                      >
                        {cancellingId === order.id ? 'বাতিল হচ্ছে...' : 'অর্ডার বাতিল করুন'}
                      </button>
                    )}
                  </div>
                </div>

                {/* Live 5-Step Progress Tracker */}
                {isCancelled ? (
                  <div className="flex items-center gap-2.5 text-sm font-semibold text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-4 py-3">
                    <XCircle className="w-4 h-4 shrink-0" />
                    <span>এই অর্ডারটি বাতিল করা হয়েছে।</span>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="grid grid-cols-5 gap-2">
                      {PROGRESS_STEPS.map((stepKey, idx) => {
                        const completed = idx <= currentStepIdx;
                        const active = idx === currentStepIdx;
                        return (
                          <div key={stepKey} className="flex flex-col items-center text-center">
                            <div className="w-full flex items-center">
                              <div
                                className={`h-0.5 flex-1 ${
                                  idx === 0
                                    ? 'bg-transparent'
                                    : idx <= currentStepIdx
                                      ? 'bg-[#1B5E3A]'
                                      : 'bg-[#DCE2DA]'
                                }`}
                              />
                              <div
                                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-mono-num shrink-0 ${
                                  completed
                                    ? 'bg-[#1B5E3A] text-white'
                                    : 'bg-[#F2F4F1] text-[#6B736C] border border-[#D4DBD3]'
                                }`}
                              >
                                {completed ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                              </div>
                              <div
                                className={`h-0.5 flex-1 ${
                                  idx === PROGRESS_STEPS.length - 1
                                    ? 'bg-transparent'
                                    : idx < currentStepIdx
                                      ? 'bg-[#1B5E3A]'
                                      : 'bg-[#DCE2DA]'
                                }`}
                              />
                            </div>
                            <span
                              className={`mt-2 text-[11px] sm:text-xs leading-tight ${
                                active
                                  ? 'font-bold text-[#1B5E3A]'
                                  : completed
                                    ? 'font-medium text-[#181A18]'
                                    : 'text-[#7B837C]'
                              }`}
                            >
                              {ORDER_STATUS_LABELS[stepKey]}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {/* Live Delivery Partner & Note */}
                    {(order.deliveryPartnerName || order.deliveryNote) && (
                      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#2E3630] bg-[#F7F8F6] border border-[#E3E7E2] rounded-lg px-4 py-3">
                        {order.deliveryPartnerName && (
                          <span className="inline-flex items-center gap-1.5 font-medium">
                            <Truck className="w-4 h-4 text-[#1B5E3A]" />
                            ডেলিভারি কর্মী: <strong>{order.deliveryPartnerName}</strong>
                          </span>
                        )}
                        {order.deliveryNote && (
                          <span>
                            সর্বশেষ আপডেট: <strong>{order.deliveryNote}</strong>
                          </span>
                        )}
                      </div>
                    )}
                    {/* Live Delivery Route Map */}
                    <OrderRouteMap order={order} />

                    {/* Google Maps Open Navigation Panel Toggle */}
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenNavOrderId((prev) => (prev === order.id ? null : order.id))
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1B5E3A] bg-white border border-[#1B5E3A] hover:bg-[#EEF6F0] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        <span>
                          {openNavOrderId === order.id
                            ? 'গুগল ম্যাপ প্যানেল বন্ধ করুন'
                            : 'গুগল ম্যাপে লোকেশন ও রুট খুলুন'}
                        </span>
                      </button>
                    </div>

                    {openNavOrderId === order.id && (
                      <GoogleMapsNavigationPanel
                        destination={{
                          title: `${order.customerName} — ডেলিভারি ঠিকানা`,
                          address: order.deliveryAddress,
                          landmark: order.landmark,
                          pincode: order.pincode,
                          lat: order.deliveryLat,
                          lng: order.deliveryLng,
                        }}
                        defaultOrigin="hub"
                        onClose={() => setOpenNavOrderId(null)}
                        compact
                      />
                    )}
                  </div>
                )}

                {/* Items & Address Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 text-sm">
                  <div>
                    <h3 className="text-xs font-semibold text-[#5B635C] mb-2">অর্ডারকৃত সবজি ও মসলা</h3>
                    <ul className="space-y-1.5">
                      {order.items.map((item, i) => (
                        <li
                          key={`${item.productId}-${i}`}
                          className="flex items-center justify-between text-xs sm:text-sm text-[#2E3630]"
                        >
                          <span>
                            {item.nameBn} ({item.unit}) ×{' '}
                            <span className="font-mono-num font-semibold">{item.quantity}</span>
                          </span>
                          <span className="font-mono-num font-medium">
                            ₹{item.price * item.quantity}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-1.5 text-xs sm:text-sm text-[#4B524C]">
                    <h3 className="text-xs font-semibold text-[#5B635C] mb-2">ডেলিভারি ঠিকানা</h3>
                    <p className="font-semibold text-[#181A18]">{order.customerName}</p>
                    <p className="flex items-start gap-1.5">
                      <MapPin className="w-4 h-4 text-[#6B736C] shrink-0 mt-0.5" />
                      <span>
                        {order.deliveryAddress}
                        {order.landmark ? `, ${order.landmark}` : ''} — {order.pincode}
                      </span>
                    </p>
                    <p className="flex items-center gap-1.5 font-mono-num">
                      <Phone className="w-3.5 h-3.5 text-[#6B736C] shrink-0" />
                      <span>{order.customerPhone}</span>
                    </p>
                    {order.upiReference && (
                      <p className="text-xs text-[#5B635C] font-mono-num pt-1">
                        রেফারেন্স: {order.upiReference}
                      </p>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
