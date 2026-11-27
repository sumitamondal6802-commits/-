import { useCallback, useMemo, useState } from 'react';
import {
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
} from '@vis.gl/react-google-maps';
import type { MapMouseEvent } from '@vis.gl/react-google-maps';
import { Crosshair, Navigation, Truck } from 'lucide-react';
import type { Order } from '../../types';
import { ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS } from '../../types';
import {
  GMP_ATTRIBUTION_IDS,
  GMP_MAP_ID,
  GOOGLE_MAPS_API_KEY,
  STORE_HUB_COORDS,
  hasValidCoords,
  type LatLngPoint,
} from './mapsConfig';
import { RoutePolylineLayer, type RouteMetrics } from './RoutePolylineLayer';
import { GoogleMapsNavigationPanel } from './GoogleMapsNavigationPanel';

interface StoreHubMarkerProps {
  onClick?: () => void;
}

function StoreHubMarker({ onClick }: StoreHubMarkerProps) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [open, setOpen] = useState(false);

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={STORE_HUB_COORDS}
        title="ফ্রেশ সবজি অ্যান্ড মাসালা হাব"
        onClick={() => {
          setOpen((v) => !v);
          onClick?.();
        }}
      >
        <Pin background="#1B5E3A" borderColor="#123D25" glyphColor="#FFFFFF" />
      </AdvancedMarker>
      {open && marker && (
        <InfoWindow anchor={marker} onCloseClick={() => setOpen(false)}>
          <div className="text-xs text-[#181A18] space-y-0.5 pr-1">
            <p className="font-bold text-[#1B5E3A]">ফ্রেশ সবজি অ্যান্ড মাসালা হাব</p>
            <p className="text-[#4B524C]">তাজা সবজি ও খাঁটি মসলা ডেলিভারি কেন্দ্র</p>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

interface FleetOrderPinProps {
  order: Order;
  isSelected: boolean;
  onSelect: (order: Order) => void;
}

function FleetOrderPin({ order, isSelected, onSelect }: FleetOrderPinProps) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const position: LatLngPoint = {
    lat: order.deliveryLat!,
    lng: order.deliveryLng!,
  };

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={position}
        title={`${order.trackingCode} - ${order.customerName}`}
        onClick={() => onSelect(order)}
      >
        <Pin
          background={isSelected ? '#B91C1C' : '#B45309'}
          borderColor={isSelected ? '#7F1D1D' : '#78350F'}
          glyphColor="#FFFFFF"
          scale={isSelected ? 1.2 : 1}
        />
      </AdvancedMarker>
      {isSelected && marker && (
        <InfoWindow anchor={marker} onCloseClick={() => onSelect(order)}>
          <div className="text-xs text-[#181A18] space-y-1 max-w-[210px]">
            <p className="font-mono-num font-bold">{order.trackingCode}</p>
            <p className="font-semibold">{order.customerName}</p>
            <p className="text-[#4B524C]">{order.deliveryAddress}</p>
            <p className="text-[11px] text-[#1B5E3A] font-medium">
              {ORDER_STATUS_LABELS[order.status]} · {PAYMENT_METHOD_LABELS[order.paymentMethod]} (₹{order.totalAmount})
            </p>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

/**
 * 1. Storefront Interactive Delivery Area & ETA Estimator Map
 */
export function StoreDeliveryAreaMap() {
  const [homePin, setHomePin] = useState<LatLngPoint | null>(null);
  const [metrics, setMetrics] = useState<RouteMetrics | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);

  const handleRouteComputed = useCallback((m: RouteMetrics | null) => {
    setMetrics(m);
  }, []);

  const handleRouteError = useCallback((msg: string | null) => {
    setRouteError(msg);
  }, []);

  if (!GOOGLE_MAPS_API_KEY) {
    return null;
  }

  const handleMapClick = (ev: MapMouseEvent) => {
    if (!ev.detail.latLng) return;
    setHomePin({ lat: ev.detail.latLng.lat, lng: ev.detail.latLng.lng });
  };

  const handleLocateMe = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setHomePin({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      () => {
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h3 className="font-display text-xl sm:text-2xl font-bold text-[#181A18]">
            ডেলিভারি এলাকা ও আনুমানিক সময় দেখুন
          </h3>
          <p className="text-sm text-[#5B635C] mt-1">
            ম্যাপে আপনার এলাকা ক্লিক করুন বা বর্তমান লোকেশন দিন — আমাদের ডিসপ্যাচ হাব থেকে দূরত্ব ও ডেলিভারি সময় সাথে সাথে দেখুন।
          </p>
        </div>
        <button
          type="button"
          onClick={handleLocateMe}
          disabled={locating}
          className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] text-xs font-semibold text-[#1B5E3A] bg-white border border-[#1B5E3A] hover:bg-[#1B5E3A] hover:text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Crosshair className="w-4 h-4" />
          <span>{locating ? 'লোকেশন খোঁজা হচ্ছে...' : 'আমার লোকেশন দেখুন'}</span>
        </button>
      </div>

      {/* Explicit height container per CF2 */}
      <div className="w-full h-[360px] rounded-2xl overflow-hidden border border-[#E3E7E2] bg-[#F2F4F1]">
        <GoogleMap
          mapId={GMP_MAP_ID}
          defaultCenter={STORE_HUB_COORDS}
          defaultZoom={12}
          gestureHandling="greedy"
          streetViewControl={false}
          internalUsageAttributionIds={GMP_ATTRIBUTION_IDS}
          onClick={handleMapClick}
          style={{ width: '100%', height: '100%' }}
        >
          <StoreHubMarker />

          {homePin && (
            <>
              <AdvancedMarker position={homePin} title="আপনার নির্বাচিত এলাকা">
                <Pin background="#B91C1C" borderColor="#7F1D1D" glyphColor="#FFFFFF" />
              </AdvancedMarker>
              <RoutePolylineLayer
                origin={STORE_HUB_COORDS}
                destination={homePin}
                onRouteComputed={handleRouteComputed}
                onRouteError={handleRouteError}
              />
            </>
          )}
        </GoogleMap>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#4B524C]">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <span>সবুজ পিন: ফ্রেশ সবজি অ্যান্ড মাসালা হাব</span>
          <span aria-hidden="true">·</span>
          <span>লাল পিন: আপনার এলাকা (ম্যাপে ক্লিক করুন)</span>
        </div>

        {metrics && (
          <div className="inline-flex items-center gap-2 font-semibold text-[#1B5E3A]">
            <Navigation className="w-3.5 h-3.5" />
            <span>
              দূরত্ব: <span className="font-mono-num">{metrics.distanceKm} কিমি</span> · আনুমানিক সময়:{' '}
              <span className="font-mono-num">~{metrics.durationMin + 15} মিনিট</span>
            </span>
          </div>
        )}
        {routeError && <span className="text-[#B91C1C]">{routeError}</span>}
      </div>

      {/* Direct Panel to Open Google Maps for Store Hub or Selected Pin */}
      <GoogleMapsNavigationPanel
        destination={
          homePin
            ? {
                title: 'আপনার নির্বাচিত ডেলিভারি লোকেশন',
                address: 'ম্যাপে পিন করা অবস্থান',
                lat: homePin.lat,
                lng: homePin.lng,
              }
            : {
                title: 'ফ্রেশ সবজি অ্যান্ড মাসালা হাব',
                address: 'তাজা সবজি ও খাঁটি মসলা ডেলিভারি কেন্দ্র, কলকাতা',
                lat: STORE_HUB_COORDS.lat,
                lng: STORE_HUB_COORDS.lng,
              }
        }
        defaultOrigin="current"
        showOriginSelector={Boolean(homePin)}
        compact
      />
    </div>
  );
}

/**
 * 2. Live Order Tracking Route Map (Single Order)
 */
export function OrderRouteMap({ order }: { order: Order }) {
  const [metrics, setMetrics] = useState<RouteMetrics | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);

  const handleRouteComputed = useCallback((m: RouteMetrics | null) => {
    setMetrics(m);
  }, []);

  const handleRouteError = useCallback((msg: string | null) => {
    setRouteError(msg);
  }, []);

  if (!GOOGLE_MAPS_API_KEY) return null;

  const hasCustomerPin = hasValidCoords(order.deliveryLat, order.deliveryLng);
  const destPoint: LatLngPoint | null = hasCustomerPin
    ? { lat: order.deliveryLat!, lng: order.deliveryLng! }
    : null;

  return (
    <div className="space-y-2.5 pt-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-[#181A18] inline-flex items-center gap-1.5">
          <Truck className="w-4 h-4 text-[#1B5E3A]" />
          <span>লাইভ ডেলিভারি ম্যাপ</span>
        </span>
        {metrics ? (
          <span className="text-[#1B5E3A] font-semibold">
            দূরত্ব: <span className="font-mono-num">{metrics.distanceKm} কিমি</span> · আনুমানিক সময়:{' '}
            <span className="font-mono-num">{metrics.durationMin} মিনিট</span>
          </span>
        ) : !hasCustomerPin ? (
          <span className="text-[#5B635C]">
            ডিসপ্যাচ হাব (পিন না দেওয়ায় আনুমানিক এলাকা দেখানো হচ্ছে)
          </span>
        ) : null}
      </div>

      <div className="w-full h-64 rounded-xl overflow-hidden border border-[#E3E7E2] bg-[#F2F4F1]">
        <GoogleMap
          mapId={GMP_MAP_ID}
          defaultCenter={destPoint ?? STORE_HUB_COORDS}
          defaultZoom={13}
          gestureHandling="cooperative"
          streetViewControl={false}
          mapTypeControl={false}
          internalUsageAttributionIds={GMP_ATTRIBUTION_IDS}
          style={{ width: '100%', height: '100%' }}
        >
          <StoreHubMarker />

          {destPoint && (
            <>
              <AdvancedMarker position={destPoint} title={order.deliveryAddress}>
                <Pin background="#B91C1C" borderColor="#7F1D1D" glyphColor="#FFFFFF" />
              </AdvancedMarker>
              <RoutePolylineLayer
                origin={STORE_HUB_COORDS}
                destination={destPoint}
                onRouteComputed={handleRouteComputed}
                onRouteError={handleRouteError}
              />
            </>
          )}

          {/* Active delivery courier position along the live route when out for delivery */}
          {order.status === 'out_for_delivery' && metrics?.midpoint && (
            <AdvancedMarker
              position={metrics.midpoint}
              title={order.deliveryPartnerName || 'ডেলিভারি কর্মী পথে আছেন'}
            >
              <div className="px-2.5 py-1 rounded-lg bg-[#181A18] text-white text-[11px] font-semibold shadow-md border border-white/80 whitespace-nowrap">
                ডেলিভারি কর্মী
              </div>
            </AdvancedMarker>
          )}
        </GoogleMap>
      </div>
      {routeError && <p className="text-[11px] text-[#B91C1C]">{routeError}</p>}
    </div>
  );
}

/**
 * 3. Delivery Management Multi-Order Fleet Route Map
 */
export function DeliveryFleetMap({ orders }: { orders: Order[] }) {
  const pinnedOrders = useMemo(
    () => orders.filter((o) => hasValidCoords(o.deliveryLat, o.deliveryLng)),
    [orders]
  );
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<RouteMetrics | null>(null);

  const selectedOrder = useMemo(
    () => pinnedOrders.find((o) => o.id === selectedOrderId) ?? pinnedOrders[0] ?? null,
    [pinnedOrders, selectedOrderId]
  );

  const handleRouteComputed = useCallback((m: RouteMetrics | null) => {
    setMetrics(m);
  }, []);

  if (!GOOGLE_MAPS_API_KEY) return null;

  return (
    <div className="bg-white border border-[#E3E7E2] rounded-xl p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-[#181A18]">
            ডেলিভারি রুট ও গ্রাহক লোকেশন ম্যাপ
          </h2>
          <p className="text-xs text-[#5B635C]">
            পিন করা অর্ডার: <span className="font-mono-num font-semibold">{pinnedOrders.length}</span> ·
            রুট দেখতে যেকোনো অর্ডার পিনে ক্লিক করুন
          </p>
        </div>

        {selectedOrder && metrics && (
          <div className="text-xs font-semibold text-[#1B5E3A] inline-flex items-center gap-2">
            <Navigation className="w-4 h-4" />
            <span>
              {selectedOrder.trackingCode}:{' '}
              <span className="font-mono-num">{metrics.distanceKm} কিমি</span> ·{' '}
              <span className="font-mono-num">{metrics.durationMin} মিনিট</span>
            </span>
          </div>
        )}
      </div>

      {/* Explicit height container per CF2 */}
      <div className="w-full h-[360px] rounded-xl overflow-hidden border border-[#E3E7E2] bg-[#F2F4F1]">
        <GoogleMap
          mapId={GMP_MAP_ID}
          defaultCenter={
            selectedOrder
              ? { lat: selectedOrder.deliveryLat!, lng: selectedOrder.deliveryLng! }
              : STORE_HUB_COORDS
          }
          defaultZoom={12}
          gestureHandling="greedy"
          streetViewControl={false}
          internalUsageAttributionIds={GMP_ATTRIBUTION_IDS}
          style={{ width: '100%', height: '100%' }}
        >
          <StoreHubMarker />

          {pinnedOrders.map((ord) => (
            <FleetOrderPin
              key={ord.id}
              order={ord}
              isSelected={selectedOrder?.id === ord.id}
              onSelect={(clicked) =>
                setSelectedOrderId((prev) => (prev === clicked.id ? null : clicked.id))
              }
            />
          ))}

          {selectedOrder && (
            <RoutePolylineLayer
              origin={STORE_HUB_COORDS}
              destination={{
                lat: selectedOrder.deliveryLat!,
                lng: selectedOrder.deliveryLng!,
              }}
              onRouteComputed={handleRouteComputed}
            />
          )}
        </GoogleMap>
      </div>

      {selectedOrder && (
        <GoogleMapsNavigationPanel
          destination={{
            title: `${selectedOrder.customerName} (${selectedOrder.trackingCode})`,
            address: selectedOrder.deliveryAddress,
            landmark: selectedOrder.landmark,
            pincode: selectedOrder.pincode,
            lat: selectedOrder.deliveryLat,
            lng: selectedOrder.deliveryLng,
          }}
          defaultOrigin="current"
          compact
        />
      )}
    </div>
  );
}
