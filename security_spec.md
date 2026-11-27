# Security Specification — কাঁচাবাজার (KachaBazar)

## 1. Data Invariants

1. **Public Catalog Integrity (`/products/{productId}`)**: Anyone may browse vegetable listings (`get`, `list`), but only verified store admins may create, modify prices/stock, or delete products. All numeric fields (`price`, `mrp`, `stock`) and string sizes are strictly bounded.
2. **Order Ownership & PII Isolation (`/orders/{orderId}`)**: Orders contain sensitive PII (`customerPhone`, `deliveryAddress`, `pincode`). Only the ordering customer (`customerId == request.auth.uid`), the assigned delivery partner (`deliveryPartnerId == request.auth.uid`), or a verified admin may read an order. List queries evaluate `resource.data` directly without `get()`/`exists()` calls.
3. **Immutable Order Identity & Timestamps**: On creation, `customerId` must equal `request.auth.uid`, `status` must start at `'placed'`, `deliveryPartnerId` must be `''`, and `createdAt`/`updatedAt` must equal `request.time`. On updates, `customerId`, `trackingCode`, and `createdAt` remain immutable.
4. **Terminal State Locking**: Once an order reaches `'delivered'` or `'cancelled'`, non-admin users (customers and delivery partners) cannot alter it further.
5. **No Self-Assigned Privileges (`/users/{userId}`, `/admins/{userId}`, `/delivery_partners/{partnerId}`)**: User profiles strictly disallow RBAC fields (`role`, `isAdmin`). Only the bootstrapped verified admin may manage `/admins` or `/delivery_partners`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)

1. **Price Tampering by Shopper**: Authenticated non-admin attempts `update /products/potato-jyoti` with `{ price: 1 }`.
2. **Shadow Field Injection on Order**: Authenticated shopper creates `/orders/ord_1` including extra ghost field `{ isAdminApproved: true }`.
3. **Identity Spoofing on Order**: User A creates `/orders/ord_2` setting `customerId: "user_B"`.
4. **Status Shortcutting on Create**: User A creates `/orders/ord_3` with `status: "delivered"` instead of `"placed"`.
5. **Client Timestamp Forgery**: User A creates `/orders/ord_4` with a backdated client timestamp instead of `request.time`.
6. **PII Cross-Read**: User B attempts `get /orders/ord_of_user_A`.
7. **Unfiltered Order Scraping**: Non-admin attempts `list /orders` without matching `customerId == request.auth.uid` or `deliveryPartnerId == request.auth.uid`.
8. **Terminal State Reopening**: Delivery partner attempts to change an already `'delivered'` order back to `'packed'`.
9. **Value Poisoning on Whitelisted Update Key**: Delivery partner updates `deliveryNote` to a 500-character string exceeding the 160-char bound or sets `status: "free_food"`.
10. **ID Poisoning**: Attacker attempts `create /orders/$$invalid..id$$` with invalid characters or >128 length.
11. **Unverified Admin Spoofing**: Request with `email: "sumitamondal6802@gmail.com"` and `email_verified: false` attempts to modify `/products/potato-jyoti`.
12. **Privilege Escalation via Profile**: Shopper creates/updates `/users/{uid}` with `{ role: "admin" }` or writes to `/admins/{uid}`.
