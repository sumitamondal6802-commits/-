import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './firebase';
import { INITIAL_VEGETABLES } from './data/initialVegetables';
import type {
  ActiveView,
  CartItem,
  DeliveryPartner,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  UserProfile,
} from './types';
import { VALIDATION } from './types';
import { StorefrontView } from './components/StorefrontView';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';
import { OrderTrackingView } from './components/OrderTrackingView';
import { AdminPanelView } from './components/AdminPanelView';
import { DeliveryManagementView } from './components/DeliveryManagementView';
import { GOOGLE_MAPS_API_KEY, hasValidCoords } from './components/maps/mapsConfig';

const NAV_ITEMS: Array<{ id: ActiveView; label: string }> = [
  { id: 'home', label: 'বাজার' },
  { id: 'tracking', label: 'অর্ডার ট্র্যাক' },
  { id: 'admin', label: 'অ্যাডমিন' },
  { id: 'delivery', label: 'ডেলিভারি' },
];

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);

  // Auth & Role state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdminDoc, setIsAdminDoc] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  // Data state
  const [firestoreProducts, setFirestoreProducts] = useState<Product[]>([]);
  const [productsLoaded, setProductsLoaded] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [deliveryPartners, setDeliveryPartners] = useState<DeliveryPartner[]>([]);
  const [highlightedOrderId, setHighlightedOrderId] = useState<string | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartNotice, setCartNotice] = useState('');
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  const seededRef = useRef(false);
  const syncedMasalaRef = useRef(false);

  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  const isBootstrappedAdmin = Boolean(
    user?.emailVerified && user?.email === BOOTSTRAPPED_ADMIN_EMAIL
  );
  const isAdmin = isBootstrappedAdmin || isAdminDoc;

  // Use live Firestore products once seeded; seamlessly include initial masala items until admin syncs them
  const products = useMemo<Product[]>(() => {
    if (firestoreProducts.length === 0) return INITIAL_VEGETABLES;
    const hasAnyMasala = firestoreProducts.some((p) => p.category === 'masala');
    if (hasAnyMasala) return firestoreProducts;
    const defaultMasalas = INITIAL_VEGETABLES.filter((p) => p.category === 'masala');
    return [...firestoreProducts, ...defaultMasalas].sort((a, b) =>
      a.nameBn.localeCompare(b.nameBn, 'bn')
    );
  }, [firestoreProducts]);

  // 1. Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        setIsAdminDoc(false);
        setUserProfile(null);
        setOrders([]);
        setDeliveryPartners([]);
        return;
      }

      // Check optional /admins/{uid} document
      try {
        const adminSnap = await getDoc(doc(db, 'admins', nextUser.uid));
        setIsAdminDoc(adminSnap.exists());
      } catch {
        setIsAdminDoc(false);
      }

      // Load saved customer profile (/users/{uid})
      try {
        const profileSnap = await getDoc(doc(db, 'users', nextUser.uid));
        if (profileSnap.exists()) {
          setUserProfile(profileSnap.data() as UserProfile);
        } else {
          setUserProfile(null);
        }
      } catch {
        setUserProfile(null);
      }
    });
    return () => unsub();
  }, []);

  // 2. Public vegetable catalog listener (/products)
  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, 'products'),
      (snapshot) => {
        const list: Product[] = snapshot.docs.map((d) => ({
          ...(d.data() as Omit<Product, 'id'>),
          id: d.id,
        }));
        list.sort((a, b) => a.nameBn.localeCompare(b.nameBn, 'bn'));
        setFirestoreProducts(list);
        setProductsLoaded(true);
      },
      (error) => {
        setProductsLoaded(true);
        handleFirestoreError(error, OperationType.LIST, 'products');
      }
    );
    return () => unsub();
  }, []);

  // Auto-seed initial vegetables & spices into Firestore without overwriting existing items
  const seedInitialCatalog = useCallback(async () => {
    if (!isAdmin) return;
    const existingIds = new Set(firestoreProducts.map((p) => p.id));
    const missingItems = INITIAL_VEGETABLES.filter((item) => !existingIds.has(item.id));
    if (missingItems.length === 0) return;

    try {
      await Promise.all(
        missingItems.map((item) => {
          const { id, ...rest } = item;
          return setDoc(doc(db, 'products', id), {
            ...rest,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        })
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'products');
    }
  }, [isAdmin, firestoreProducts]);

  useEffect(() => {
    if (!authReady || !isAdmin || !productsLoaded) return;

    if (firestoreProducts.length === 0 && !seededRef.current) {
      seededRef.current = true;
      void seedInitialCatalog();
      return;
    }

    // If an existing store already has vegetables but no masala products yet, sync the default masala items once
    const hasAnyMasala = firestoreProducts.some((p) => p.category === 'masala');
    if (firestoreProducts.length > 0 && !hasAnyMasala && !syncedMasalaRef.current) {
      syncedMasalaRef.current = true;
      void (async () => {
        const defaultMasalas = INITIAL_VEGETABLES.filter((item) => item.category === 'masala');
        try {
          await Promise.all(
            defaultMasalas.map((item) => {
              const { id, ...rest } = item;
              return setDoc(doc(db, 'products', id), {
                ...rest,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            })
          );
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, 'products');
        }
      })();
    }
  }, [authReady, isAdmin, productsLoaded, firestoreProducts, seedInitialCatalog]);

  // 3. Orders real-time listener (strictly respects security rules)
  useEffect(() => {
    if (!authReady || !user) {
      setOrders([]);
      setLoadingOrders(false);
      return;
    }

    setLoadingOrders(true);

    if (isBootstrappedAdmin) {
      const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
      const unsub = onSnapshot(
        q,
        (snapshot) => {
          const list = snapshot.docs.map((d) => ({
            ...(d.data() as Omit<Order, 'id'>),
            id: d.id,
          }));
          setOrders(list);
          setLoadingOrders(false);
        },
        (error) => {
          setLoadingOrders(false);
          handleFirestoreError(error, OperationType.LIST, 'orders');
        }
      );
      return () => unsub();
    }

    // Non-bootstrapped users: query own customer orders + assigned delivery orders
    const customerMap = new Map<string, Order>();
    const partnerMap = new Map<string, Order>();

    const syncMerged = () => {
      const combined = new Map<string, Order>([...customerMap, ...partnerMap]);
      const sorted = Array.from(combined.values()).sort((a, b) => {
        const tA = a.createdAt ? a.createdAt.toMillis() : Date.now();
        const tB = b.createdAt ? b.createdAt.toMillis() : Date.now();
        return tB - tA;
      });
      setOrders(sorted);
      setLoadingOrders(false);
    };

    const unsubCustomer = onSnapshot(
      query(collection(db, 'orders'), where('customerId', '==', user.uid)),
      (snapshot) => {
        customerMap.clear();
        snapshot.docs.forEach((d) => {
          customerMap.set(d.id, { ...(d.data() as Omit<Order, 'id'>), id: d.id });
        });
        syncMerged();
      },
      (error) => {
        setLoadingOrders(false);
        handleFirestoreError(error, OperationType.LIST, 'orders');
      }
    );

    const unsubPartner = onSnapshot(
      query(collection(db, 'orders'), where('deliveryPartnerId', '==', user.uid)),
      (snapshot) => {
        partnerMap.clear();
        snapshot.docs.forEach((d) => {
          partnerMap.set(d.id, { ...(d.data() as Omit<Order, 'id'>), id: d.id });
        });
        syncMerged();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'orders');
      }
    );

    return () => {
      unsubCustomer();
      unsubPartner();
    };
  }, [authReady, user, isBootstrappedAdmin]);

  // 4. Delivery partners roster listener (bootstrapped admin or matching partner)
  useEffect(() => {
    if (!authReady || !user) {
      setDeliveryPartners([]);
      return;
    }

    const q = isBootstrappedAdmin
      ? collection(db, 'delivery_partners')
      : query(collection(db, 'delivery_partners'), where('uid', '==', user.uid));

    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({
          ...(d.data() as Omit<DeliveryPartner, 'id'>),
          id: d.id,
        }));
        setDeliveryPartners(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'delivery_partners');
      }
    );

    return () => unsub();
  }, [authReady, user, isBootstrappedAdmin]);

  // Auth actions
  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error('Google sign-in error:', err);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  // Cart handlers
  const handleAddToCart = (product: Product) => {
    if (!product.isAvailable || product.stock <= 0) return;
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) return prev;
        return prev.map((i) =>
          i.productId === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      if (prev.length >= VALIDATION.MAX_CART_ITEMS) return prev;
      return [
        ...prev,
        {
          productId: product.id,
          nameBn: product.nameBn,
          unit: product.unit,
          price: product.price,
          quantity: 1,
          imageUrl: product.imageUrl,
          illustrationKey: product.illustrationKey,
          maxStock: product.stock,
        },
      ];
    });
    setCartNotice(`"${product.nameBn}" ঝুড়িতে যোগ হয়েছে`);
    window.setTimeout(() => setCartNotice(''), 2000);
  };

  const handleUpdateQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.productId !== productId) return item;
          const nextQty = item.quantity + delta;
          if (nextQty <= 0) return null;
          return { ...item, quantity: Math.min(nextQty, item.maxStock) };
        })
        .filter((i): i is CartItem => i !== null)
    );
  };

  const handleRemoveItem = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
  };

  // Place Order handler (creates strictly validated Firestore document)
  const handlePlaceOrder = async (payload: {
    customerName: string;
    customerPhone: string;
    deliveryAddress: string;
    landmark: string;
    pincode: string;
    paymentMethod: PaymentMethod;
    upiReference: string;
    deliveryLat?: number;
    deliveryLng?: number;
  }): Promise<string> => {
    if (!user) throw new Error('অনুগ্রহ করে প্রথমে লগইন করুন।');
    if (cart.length === 0) throw new Error('আপনার ঝুড়ি খালি আছে।');

    const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const deliveryFee =
      subtotal >= VALIDATION.FREE_DELIVERY_THRESHOLD ? 0 : VALIDATION.STANDARD_DELIVERY_FEE;
    const totalAmount = subtotal + deliveryFee;

    const orderId = `ord_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;
    const trackingCode = `KB-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const orderItems = cart.slice(0, VALIDATION.MAX_CART_ITEMS).map((item) => {
      const safeOrderImg =
        item.imageUrl &&
        !item.imageUrl.startsWith('data:') &&
        item.imageUrl.length <= VALIDATION.MAX_ORDER_ITEM_IMAGE_URL_LEN
          ? item.imageUrl
          : '';
      return {
        productId: item.productId,
        nameBn: item.nameBn.slice(0, 80),
        unit: item.unit.slice(0, 30),
        price: item.price,
        quantity: item.quantity,
        imageUrl: safeOrderImg,
        illustrationKey: (item.illustrationKey || 'seasonal').slice(0, 40),
      };
    });

    const orderDoc: Record<string, unknown> = {
      trackingCode,
      customerId: user.uid,
      customerName: payload.customerName.slice(0, VALIDATION.MAX_NAME_LEN),
      customerPhone: payload.customerPhone,
      deliveryAddress: payload.deliveryAddress.slice(0, VALIDATION.MAX_ADDRESS_LEN),
      landmark: payload.landmark.slice(0, VALIDATION.MAX_LANDMARK_LEN),
      pincode: payload.pincode,
      items: orderItems,
      subtotal,
      deliveryFee,
      totalAmount,
      paymentMethod: payload.paymentMethod,
      paymentStatus: payload.paymentMethod === 'cod' ? 'pending_cod' : 'paid',
      upiReference: payload.upiReference.slice(0, VALIDATION.MAX_UPI_REF_LEN),
      status: 'placed' as const,
      deliveryPartnerId: '',
      deliveryPartnerName: '',
      deliveryNote: 'আপনার অর্ডার সফলভাবে গৃহীত হয়েছে',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    if (hasValidCoords(payload.deliveryLat, payload.deliveryLng)) {
      orderDoc.deliveryLat = payload.deliveryLat;
      orderDoc.deliveryLng = payload.deliveryLng;
    }

    try {
      await setDoc(doc(db, 'orders', orderId), orderDoc);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `orders/${orderId}`);
    }

    // Save or update user delivery profile cleanly
    try {
      const userRef = doc(db, 'users', user.uid);
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        await updateDoc(userRef, {
          displayName: payload.customerName.slice(0, 80),
          phone: payload.customerPhone.slice(0, 15),
          defaultAddress: payload.deliveryAddress.slice(0, 240),
          defaultPincode: payload.pincode.slice(0, 6),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(userRef, {
          displayName: payload.customerName.slice(0, 80),
          email: (user.email || 'user@example.com').slice(0, 120),
          phone: payload.customerPhone.slice(0, 15),
          defaultAddress: payload.deliveryAddress.slice(0, 240),
          defaultPincode: payload.pincode.slice(0, 6),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setUserProfile({
        displayName: payload.customerName,
        email: user.email || '',
        phone: payload.customerPhone,
        defaultAddress: payload.deliveryAddress,
        defaultPincode: payload.pincode,
      });
    } catch (err) {
      console.warn('Could not save user profile defaults:', err);
    }

    // If admin placed a test order against live Firestore products, deduct stock automatically
    if (isAdmin && firestoreProducts.length > 0) {
      for (const item of orderItems) {
        const prod = firestoreProducts.find((p) => p.id === item.productId);
        if (prod) {
          const nextStock = Math.max(0, prod.stock - item.quantity);
          try {
            await updateDoc(doc(db, 'products', prod.id), {
              stock: nextStock,
              isAvailable: nextStock > 0 ? prod.isAvailable : false,
              updatedAt: serverTimestamp(),
            });
          } catch {
            // Non-blocking stock adjustment
          }
        }
      }
    }

    setCart([]);
    setCartOpen(false);
    setHighlightedOrderId(orderId);
    setActiveView('tracking');
    return trackingCode;
  };

  // Customer cancels freshly placed order
  const handleCancelOrder = async (order: Order) => {
    try {
      await updateDoc(doc(db, 'orders', order.id), {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
    }
  };

  // Admin: update product price, stock, availability, or photo
  const handleUpdateProduct = async (
    productId: string,
    updates: Partial<
      Pick<
        Product,
        'price' | 'mrp' | 'stock' | 'isAvailable' | 'unit' | 'nameBn' | 'imageUrl' | 'illustrationKey'
      >
    >
  ) => {
    const existsInFirestore = firestoreProducts.some((p) => p.id === productId);
    try {
      if (existsInFirestore) {
        await updateDoc(doc(db, 'products', productId), {
          ...updates,
          updatedAt: serverTimestamp(),
        });
      } else {
        const base = INITIAL_VEGETABLES.find((p) => p.id === productId);
        if (!base) return;
        const { id: _id, ...rest } = base;
        await setDoc(doc(db, 'products', productId), {
          ...rest,
          ...updates,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `products/${productId}`);
    }
  };

  // Admin: create new vegetable
  const handleCreateProduct = async (
    product: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>
  ) => {
    const newId = `veg_${Date.now()}`;
    try {
      await setDoc(doc(db, 'products', newId), {
        ...product,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `products/${newId}`);
    }
  };

  // Admin: delete vegetable
  const handleDeleteProduct = async (productId: string) => {
    try {
      await deleteDoc(doc(db, 'products', productId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `products/${productId}`);
    }
  };

  // Admin: update order status & delivery assignment
  const handleAdminUpdateOrder = async (
    order: Order,
    updates: {
      status?: OrderStatus;
      paymentStatus?: Order['paymentStatus'];
      deliveryPartnerId?: string;
      deliveryPartnerName?: string;
      deliveryNote?: string;
    }
  ) => {
    const cleanPatch: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (updates.status !== undefined) cleanPatch.status = updates.status;
    if (updates.paymentStatus !== undefined) cleanPatch.paymentStatus = updates.paymentStatus;
    if (updates.deliveryPartnerId !== undefined)
      cleanPatch.deliveryPartnerId = updates.deliveryPartnerId.slice(0, 128);
    if (updates.deliveryPartnerName !== undefined)
      cleanPatch.deliveryPartnerName = updates.deliveryPartnerName.slice(0, 80);
    if (updates.deliveryNote !== undefined)
      cleanPatch.deliveryNote = updates.deliveryNote.slice(0, VALIDATION.MAX_NOTE_LEN);

    try {
      await updateDoc(doc(db, 'orders', order.id), cleanPatch);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
    }
  };

  // Delivery partner (or admin in delivery view) updates delivery progress
  const handleUpdateDeliveryOrder = async (
    order: Order,
    updates: {
      status?: OrderStatus;
      paymentStatus?: Order['paymentStatus'];
      deliveryNote?: string;
    }
  ) => {
    const cleanPatch: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (updates.status !== undefined) cleanPatch.status = updates.status;
    if (updates.paymentStatus !== undefined) cleanPatch.paymentStatus = updates.paymentStatus;
    if (updates.deliveryNote !== undefined)
      cleanPatch.deliveryNote = updates.deliveryNote.slice(0, VALIDATION.MAX_NOTE_LEN);

    try {
      await updateDoc(doc(db, 'orders', order.id), cleanPatch);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
    }
  };

  // Admin: add / remove delivery partners
  const handleAddDeliveryPartner = async (partner: {
    name: string;
    phone: string;
    area: string;
    uid: string;
  }) => {
    const partnerId = `dp_${Date.now()}`;
    try {
      await setDoc(doc(db, 'delivery_partners', partnerId), {
        name: partner.name,
        phone: partner.phone,
        area: partner.area,
        uid: partner.uid,
        active: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `delivery_partners/${partnerId}`);
    }
  };

  const handleDeleteDeliveryPartner = async (partnerId: string) => {
    try {
      await deleteDoc(doc(db, 'delivery_partners', partnerId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `delivery_partners/${partnerId}`);
    }
  };

  const totalCartItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  const appShell = (
    <div className="min-h-screen flex flex-col bg-[#FAFAF8] text-[#181A18]">
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#FAFAF8]/95 backdrop-blur-sm border-b border-[#E3E7E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              setActiveView('home');
              setMobileMenuOpen(false);
            }}
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#181A18] whitespace-nowrap shrink-0 cursor-pointer"
          >
            ফ্রেশ সবজি অ্যান্ড মাসালা
          </button>

          {/* Zone 2: 4 Clean Single-Line Nav Links */}
          <nav
            aria-label="প্রধান নেভিগেশন"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4B524C]"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveView(item.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    active
                      ? 'text-[#181A18] font-semibold border-[#1B5E3A]'
                      : 'border-transparent hover:text-[#181A18] hover:border-[#D4DBD3]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action (Cart) + Mobile Menu Button */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#1B5E3A] hover:bg-[#14472B] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>ঝুড়ি</span>
              {totalCartItems > 0 && (
                <span className="font-mono-num">({totalCartItems})</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="মেনু খুলুন"
              className="md:hidden w-10 h-10 flex items-center justify-center rounded-lg border border-[#D4DBD3] bg-white text-[#181A18] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Navigation */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#E3E7E2] bg-white px-4 py-3 flex flex-wrap gap-2">
            {NAV_ITEMS.map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveView(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`px-4 py-2 text-sm font-medium rounded-lg whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#1B5E3A] text-white'
                      : 'bg-[#F2F4F1] text-[#2E3630]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        )}
      </header>

      {/* Subtle transient cart confirmation toast */}
      {cartNotice && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-40 px-4 py-3 text-xs font-semibold text-white bg-[#181A18] rounded-lg shadow-lg"
        >
          {cartNotice}
        </div>
      )}

      {/* Main Content View */}
      <main className="flex-1">
        {activeView === 'home' && (
          <StorefrontView
            products={products}
            loadingProducts={false}
            cart={cart}
            onAddToCart={handleAddToCart}
            onUpdateQty={handleUpdateQty}
            onOpenTracking={() => setActiveView('tracking')}
          />
        )}

        {activeView === 'tracking' && (
          <OrderTrackingView
            user={user}
            orders={orders}
            loadingOrders={loadingOrders}
            highlightedOrderId={highlightedOrderId}
            onSignIn={handleSignIn}
            onCancelOrder={handleCancelOrder}
            onGoHome={() => setActiveView('home')}
          />
        )}

        {activeView === 'admin' && (
          <AdminPanelView
            user={user}
            isAdmin={isAdmin}
            products={products}
            orders={orders}
            deliveryPartners={deliveryPartners}
            onSignIn={handleSignIn}
            onSeedCatalog={seedInitialCatalog}
            onUpdateProduct={handleUpdateProduct}
            onCreateProduct={handleCreateProduct}
            onDeleteProduct={handleDeleteProduct}
            onAdminUpdateOrder={handleAdminUpdateOrder}
            onAddDeliveryPartner={handleAddDeliveryPartner}
            onDeleteDeliveryPartner={handleDeleteDeliveryPartner}
          />
        )}

        {activeView === 'delivery' && (
          <DeliveryManagementView
            user={user}
            isAdmin={isAdmin}
            orders={orders}
            loadingOrders={loadingOrders}
            onSignIn={handleSignIn}
            onUpdateDeliveryOrder={handleUpdateDeliveryOrder}
          />
        )}
      </main>

      {/* Quiet Footer with Account Action */}
      <footer className="border-t border-[#E3E7E2] bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#5B635C]">
          <div className="space-y-1">
            <p className="font-display text-base font-bold text-[#181A18]">ফ্রেশ সবজি অ্যান্ড মাসালা</p>
            <p>© {new Date().getFullYear()} ফ্রেশ সবজি অ্যান্ড মাসালা · প্রতিদিনের তাজা সবজি, খাঁটি মসলা ও দ্রুত হোম ডেলিভারি</p>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            {user ? (
              <>
                <span className="text-[#2E3630]">
                  অ্যাকাউন্ট: <strong className="font-mono-num">{user.email}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="font-semibold text-[#181A18] hover:text-[#B91C1C] underline underline-offset-4 whitespace-nowrap cursor-pointer"
                >
                  লগআউট
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => void handleSignIn()}
                className="font-semibold text-[#1B5E3A] hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
              >
                Google দিয়ে লগইন করুন
              </button>
            )}
          </div>
        </div>
      </footer>

      {/* Cart & Checkout Slide-over Drawer */}
      <CartCheckoutDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        user={user}
        userProfile={userProfile}
        onSignIn={handleSignIn}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onPlaceOrder={handlePlaceOrder}
      />
    </div>
  );

  if (!GOOGLE_MAPS_API_KEY) {
    return appShell;
  }

  return (
    <APIProvider
      apiKey={GOOGLE_MAPS_API_KEY}
      language="bn"
      region="IN"
      libraries={['marker']}
    >
      {appShell}
    </APIProvider>
  );
}
