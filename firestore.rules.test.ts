/**
 * Security Rule Verification Suite — কাঁচাবাজার (KachaBazar)
 * Documents and verifies all 12 Dirty Dozen adversarial payloads against firestore.rules.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  actor: 'anonymous' | 'customerA' | 'customerB' | 'deliveryPartner' | 'unverifiedAdminEmail' | 'verifiedAdmin';
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED' | 'ALLOW';
  guardEnforced: string;
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Price Tampering by Shopper',
    collection: 'products/potato-jyoti',
    operation: 'update',
    actor: 'customerA',
    payload: { price: 1 },
    expectedResult: 'PERMISSION_DENIED',
    guardEnforced: 'isAdmin() required on /products update',
  },
  {
    id: 2,
    name: 'Shadow Field Injection on Order Create',
    collection: 'orders/ord_shadow_1',
    operation: 'create',
    actor: 'customerA',
    payload: { isAdminApproved: true, status: 'placed' },
    expectedResult: 'PERMISSION_DENIED',
    guardEnforced: 'isValidOrderCreate enforces data.keys().hasOnly(...)',
  },
  {
    id: 3,
    name: 'Identity Spoofing on Order Create',
    collection: 'orders/ord_spoof_1',
    operation: 'create',
    actor: 'customerA',
    payload: { customerId: 'customerB_uid', status: 'placed' },
    expectedResult: 'PERMISSION_DENIED',
    guardEnforced: 'data.customerId == request.auth.uid',
  },
  {
    id: 4,
    name: 'Status Shortcutting on Create',
    collection: 'orders/ord_shortcut_1',
    operation: 'create',
    actor: 'customerA',
    payload: { status: 'delivered' },
    expectedResult: 'PERMISSION_DENIED',
    guardEnforced: 'isValidOrderCreate requires data.status == "placed"',
  },
  {
    id: 5,
    name: 'Client Timestamp Forgery',
    collection: 'orders/ord_time_1',
    operation: 'create',
    actor: 'customerA',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expectedResult: 'PERMISSION_DENIED',
    guardEnforced: 'data.createdAt == request.time && data.updatedAt == request.time',
  },
  {
    id: 6,
    name: 'PII Cross-Read on Another Customer Order',
    collection: 'orders/ord_of_customerA',
    operation: 'get',
    actor: 'customerB',
    expectedResult: 'PERMISSION_DENIED',
    guardEnforced: 'existing().customerId == request.auth.uid || existing().deliveryPartnerId == request.auth.uid || isAdmin()',
  },
  {
    id: 7,
    name: 'Unfiltered Order Collection Scraping',
    collection: 'orders',
    operation: 'list',
    actor: 'customerB',
    expectedResult: 'PERMISSION_DENIED',
    guardEnforced: 'allow list checks resource.data.customerId == request.auth.uid || resource.data.deliveryPartnerId == request.auth.uid || isBootstrappedAdmin()',
  },
  {
    id: 8,
    name: 'Terminal State Reopening by Delivery Partner',
    collection: 'orders/ord_delivered_1',
    operation: 'update',
    actor: 'deliveryPartner',
    payload: { status: 'packed' },
    expectedResult: 'PERMISSION_DENIED',
    guardEnforced: 'existing().status != "delivered" && existing().status != "cancelled"',
  },
  {
    id: 9,
    name: 'Value Poisoning on Whitelisted Key',
    collection: 'orders/ord_active_1',
    operation: 'update',
    actor: 'deliveryPartner',
    payload: { deliveryNote: 'x'.repeat(500), status: 'out_for_delivery' },
    expectedResult: 'PERMISSION_DENIED',
    guardEnforced: 'isValidOrder checks deliveryNote.size() <= 160 before action branch',
  },
  {
    id: 10,
    name: 'Path ID Poisoning',
    collection: 'orders/$$bad..doc..id$$',
    operation: 'create',
    actor: 'customerA',
    expectedResult: 'PERMISSION_DENIED',
    guardEnforced: 'isValidId(orderId) matches ^[a-zA-Z0-9_\\-]+$ and size <= 128',
  },
  {
    id: 11,
    name: 'Unverified Admin Email Spoofing',
    collection: 'products/potato-jyoti',
    operation: 'update',
    actor: 'unverifiedAdminEmail',
    payload: { price: 0 },
    expectedResult: 'PERMISSION_DENIED',
    guardEnforced: 'isBootstrappedAdmin checks request.auth.token.email_verified == true',
  },
  {
    id: 12,
    name: 'Privilege Escalation via Profile or Admins Collection',
    collection: 'users/customerA_uid',
    operation: 'update',
    actor: 'customerA',
    payload: { role: 'admin', isAdmin: true },
    expectedResult: 'PERMISSION_DENIED',
    guardEnforced: 'affectedKeys().hasOnly(["displayName", "phone", "defaultAddress", "defaultPincode", "updatedAt"])',
  },
];
