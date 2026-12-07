import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import {
  setupTestDatabase,
  teardownTestDatabase,
  truncateAllTables,
  getTestDb,
} from "./db";
import {
  user,
  organizations,
  branches,
  warehouses,
  products,
  productVariants,
  inventory,
  carts,
  cartItems,
  orders,
  payments,
  posTransactions,
  shipping,
  shippingZones,
  shippingMethods,
  stockMovements,
  orderItems,
  orderStatusHistory,
} from "../../src/db/schema";
import { eq, and } from "drizzle-orm";
import { postCashPayment } from "@/modules/commerce/services/payments";
import { checkoutCart } from "@/modules/commerce/services/checkout";
import { createPosSale, openPosSession } from "@/modules/commerce/services/operations";
import { addCartItem } from "@/modules/commerce/services/cart";
import { setTestActor } from "@/modules/auth/server/authorization";
import Decimal from "decimal.js";
import { randomUUID } from "crypto";

interface TestGlobals {
  __testMethodId?: string;
}

const testGlobals = globalThis as unknown as TestGlobals;

function uuid() { return randomUUID(); }

async function setupShipping(db: ReturnType<typeof getTestDb>, orgId: string, customerId: string) {
  const [zone] = await db.insert(shippingZones).values({
    id: uuid(),
    organizationId: orgId,
    name: "Jabodetabek",
    zone: "jabodetabek",
    isActive: true,
    createdBy: customerId,
  }).returning({ id: shippingZones.id });

  const [method] = await db.insert(shippingMethods).values({
    id: uuid(),
    organizationId: orgId,
    zoneId: zone.id,
    method: "regular",
    name: "Regular",
    baseFee: "20000.00",
    perKgFee: "5000.00",
    minWeightKg: "0",
    maxWeightKg: "30",
    estimatedDaysMin: 2,
    estimatedDaysMax: 5,
    isActive: true,
    createdBy: customerId,
  }).returning({ id: shippingMethods.id });

  return { zoneId: zone.id, methodId: method.id };
}

describe("H2: Double Payment Prevention", () => {
  let orgId: string;
  let branchId: string;
  let customerId: string;
  let staffId: string;
  let orderId: string;
  let cartId: string;

  beforeAll(async () => {
    await setupTestDatabase();
  });

  afterAll(async () => {
    await teardownTestDatabase();
  });

  beforeEach(async () => {
    await truncateAllTables();

    const db = getTestDb();

    orgId = uuid();
    branchId = uuid();
    customerId = uuid();
    staffId = uuid();

    await db.insert(user).values([
      { id: customerId, name: "Test Customer", email: "customer-h2@example.com" },
      { id: staffId, name: "Test Staff", email: "staff-h2@example.com" },
    ]);

    await db.insert(organizations).values({
      id: orgId,
      name: "Test Org H2",
      slug: "test-org-h2",
      createdBy: customerId,
    });

    await db.insert(branches).values({
      id: branchId,
      organizationId: orgId,
      name: "Test Branch H2",
      slug: "test-branch-h2",
      createdBy: customerId,
    });

    const warehouseId = uuid();
    await db.insert(warehouses).values({
      id: warehouseId,
      organizationId: orgId,
      branchId,
      name: "Main Warehouse",
      code: "WH-001",
      active: true,
      createdBy: customerId,
    });

    // Setup shipping
    const { methodId } = await setupShipping(db, orgId, customerId);

    const [product] = await db.insert(products).values({
      organizationId: orgId,
      name: "Test Product",
      slug: "test-product-h2",
      sku: "TEST-001",
      purchasePrice: "50000.00",
      sellingPrice: "100000.00",
      status: "active",
      weightGram: 500,
      createdBy: customerId,
    }).returning({ id: products.id });

    const [variant] = await db.insert(productVariants).values({
      productId: product.id,
      name: "Default",
      sku: "TEST-001-DEFAULT",
      sellingPrice: "100000.00",
      active: true,
    }).returning({ id: productVariants.id });

    await db.insert(inventory).values({
      warehouseId,
      productVariantId: variant.id,
      quantity: 10,
      reservedQuantity: 0,
    });

    const [cart] = await db.insert(carts).values({
      organizationId: orgId,
      branchId,
      customerUserId: customerId,
      status: "active",
    }).returning({ id: carts.id });
    cartId = cart.id;

    await db.insert(cartItems).values({
      cartId,
      productVariantId: variant.id,
      quantity: 1,
      priceSnapshot: "100000.00",
    });

    const [order] = await db.insert(orders).values({
      organizationId: orgId,
      branchId,
      customerUserId: customerId,
      status: "pending",
      subtotal: "100000.00",
      taxAmount: "0.00",
      shippingAmount: "0.00",
      totalAmount: "100000.00",
      idempotencyKey: "idem-h2-001",
      createdBy: customerId,
    }).returning({ id: orders.id });
    orderId = order.id;

    setTestActor({
      userId: staffId,
      email: "staff-h2@example.com",
      name: "Test Staff",
      emailVerified: true,
      kind: "branch",
      branchId,
      organizationId: orgId,
    });
    // Store methodId for checkout tests
    testGlobals.__testMethodId = methodId;
  });

  it("should reject concurrent cash payment for same order", async () => {
    const payment1 = postCashPayment({ orderId, amount: "100000.00" });
    const payment2 = postCashPayment({ orderId, amount: "100000.00" });

    const results = await Promise.allSettled([payment1, payment2]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");
    // Debug: log rejection reasons
    rejected.forEach((r) => console.log("Rejected:", (r as PromiseRejectedResult).reason?.message));

    // Exactly one should succeed, one should fail
    expect(fulfilled.length).toBe(1);
    expect(rejected.length).toBe(1);

    const db = getTestDb();
    const postedPayments = await db
      .select()
      .from(payments)
      .where(and(eq(payments.orderId, orderId), eq(payments.status, "posted")));

    expect(postedPayments.length).toBe(1);
  });
});

describe("H3: Stock Oversell Prevention", () => {
  let orgId: string;
  let branchId: string;
  let customerId: string;
  let staffId: string;

  beforeAll(async () => {
    await setupTestDatabase();
  });

  afterAll(async () => {
    await teardownTestDatabase();
  });

  beforeEach(async () => {
    await truncateAllTables();

    const db = getTestDb();

    orgId = uuid();
    branchId = uuid();
    customerId = uuid();
    staffId = uuid();

    await db.insert(user).values([
      { id: customerId, name: "Test Customer", email: "customer-h3@example.com" },
      { id: staffId, name: "Test Staff", email: "staff-h3@example.com" },
    ]);

    await db.insert(organizations).values({
      id: orgId,
      name: "Test Org H3",
      slug: "test-org-h3",
      createdBy: customerId,
    });

    await db.insert(branches).values({
      id: branchId,
      organizationId: orgId,
      name: "Test Branch H3",
      slug: "test-branch-h3",
      createdBy: customerId,
    });

    const warehouseId = uuid();
    await db.insert(warehouses).values({
      id: warehouseId,
      organizationId: orgId,
      branchId,
      name: "Main Warehouse",
      code: "WH-002",
      active: true,
      createdBy: customerId,
    });

    // Setup shipping
    const { methodId } = await setupShipping(db, orgId, customerId);

    const [product] = await db.insert(products).values({
      organizationId: orgId,
      name: "Limited Stock Product",
      slug: "limited-stock-product-h3",
      sku: "LIMITED-001",
      purchasePrice: "25000.00",
      sellingPrice: "50000.00",
      status: "active",
      weightGram: 500,
      createdBy: customerId,
    }).returning({ id: products.id });

    const [variant] = await db.insert(productVariants).values({
      productId: product.id,
      name: "Default",
      sku: "LIMITED-001-DEFAULT",
      sellingPrice: "50000.00",
      active: true,
    }).returning({ id: productVariants.id });

    // Only 2 in stock
    await db.insert(inventory).values({
      warehouseId,
      productVariantId: variant.id,
      quantity: 2,
      reservedQuantity: 0,
    });

    setTestActor({
      userId: customerId,
      email: "customer-h3@example.com",
      name: "Test Customer",
      emailVerified: true,
      kind: "branch",
      branchId,
      organizationId: orgId,
    });
    testGlobals.__testMethodId = methodId;
  });

  it("should reject checkout when stock insufficient (concurrent checkouts)", async () => {
    // Create cart with 2 items (more than stock)
    const [cart1] = await getTestDb().insert(carts).values({
      organizationId: orgId,
      branchId,
      customerUserId: customerId,
      status: "active",
    }).returning({ id: carts.id });

    const [variant] = await getTestDb()
      .select({ id: productVariants.id })
      .from(productVariants)
      .where(eq(productVariants.sku, "LIMITED-001-DEFAULT"))
      .limit(1);

    await getTestDb().insert(cartItems).values({
      cartId: cart1.id,
      productVariantId: variant.id,
      quantity: 2,
      priceSnapshot: "50000.00",
    });

    const [cart2] = await getTestDb().insert(carts).values({
      organizationId: orgId,
      branchId,
      customerUserId: customerId,
      status: "active",
    }).returning({ id: carts.id });

    await getTestDb().insert(cartItems).values({
      cartId: cart2.id,
      productVariantId: variant.id,
      quantity: 2,
      priceSnapshot: "50000.00",
    });

    // Both try to checkout concurrently - total requested = 4, but stock = 2
    const methodId = testGlobals.__testMethodId!;
    const checkout1 = checkoutCart({
      organizationId: orgId,
      branchId,
      cartId: cart1.id,
      shippingMethodId: methodId,
      idempotencyKey: "idem-h3-001",
    });

    const checkout2 = checkoutCart({
      organizationId: orgId,
      branchId,
      cartId: cart2.id,
      shippingMethodId: methodId,
      idempotencyKey: "idem-h3-002",
    });

    const results = await Promise.allSettled([checkout1, checkout2]);

    // At least one should fail due to insufficient stock
    const rejected = results.filter((r) => r.status === "rejected");
    expect(rejected.length).toBeGreaterThanOrEqual(1);

    const db = getTestDb();
    const stock = await db
      .select({ quantity: inventory.quantity })
      .from(inventory)
      .where(eq(inventory.productVariantId, variant.id))
      .limit(1);

    // Stock should not go negative
    expect(stock[0].quantity).toBeGreaterThanOrEqual(0);
  });
});

describe("H4: Idempotency Key Race Prevention", () => {
  let orgId: string;
  let branchId: string;
  let customerId: string;
  let variantId: string;

  beforeAll(async () => {
    await setupTestDatabase();
  });

  afterAll(async () => {
    await teardownTestDatabase();
  });

  beforeEach(async () => {
    await truncateAllTables();

    const db = getTestDb();

    orgId = uuid();
    branchId = uuid();
    customerId = uuid();

    await db.insert(user).values([
      { id: customerId, name: "Test Customer", email: "customer-h4@example.com" },
    ]);

    await db.insert(organizations).values({
      id: orgId,
      name: "Test Org H4",
      slug: "test-org-h4",
      createdBy: customerId,
    });

    await db.insert(branches).values({
      id: branchId,
      organizationId: orgId,
      name: "Test Branch H4",
      slug: "test-branch-h4",
      createdBy: customerId,
    });

    const warehouseId = uuid();
    await db.insert(warehouses).values({
      id: warehouseId,
      organizationId: orgId,
      branchId,
      name: "Main Warehouse",
      code: "WH-003",
      active: true,
      createdBy: customerId,
    });

    // Setup shipping
    const { methodId } = await setupShipping(db, orgId, customerId);

    const [product] = await db.insert(products).values({
      organizationId: orgId,
      name: "Idempotency Product",
      slug: "idempotency-product-h4",
      sku: "IDEMP-001",
      purchasePrice: "12500.00",
      sellingPrice: "25000.00",
      status: "active",
      weightGram: 500,
      createdBy: customerId,
    }).returning({ id: products.id });

    const [variant] = await db.insert(productVariants).values({
      productId: product.id,
      name: "Default",
      sku: "IDEMP-001-DEFAULT",
      sellingPrice: "25000.00",
      active: true,
    }).returning({ id: productVariants.id });
    variantId = variant.id;

    await db.insert(inventory).values({
      warehouseId,
      productVariantId: variantId,
      quantity: 10,
      reservedQuantity: 0,
    });

    setTestActor({
      userId: customerId,
      email: "customer-h4@example.com",
      name: "Test Customer",
      emailVerified: true,
      kind: "branch",
      branchId,
      organizationId: orgId,
    });
    testGlobals.__testMethodId = methodId;
  });

  it("should prevent duplicate orders with same idempotency key", async () => {
    const idempotencyKey = "idem-h4-dup-001";
    const methodId = testGlobals.__testMethodId!;

    // First checkout
    const [cart1] = await getTestDb().insert(carts).values({
      organizationId: orgId,
      branchId,
      customerUserId: customerId,
      status: "active",
    }).returning({ id: carts.id });

    await getTestDb().insert(cartItems).values({
      cartId: cart1.id,
      productVariantId: variantId,
      quantity: 1,
      priceSnapshot: "25000.00",
    });

    const orderId1 = await checkoutCart({
      organizationId: orgId,
      branchId,
      cartId: cart1.id,
      shippingMethodId: methodId,
      idempotencyKey,
    });

    // Second checkout with same idempotency key (different cart) - should return same order
    const [cart2] = await getTestDb().insert(carts).values({
      organizationId: orgId,
      branchId,
      customerUserId: customerId,
      status: "active",
    }).returning({ id: carts.id });

    await getTestDb().insert(cartItems).values({
      cartId: cart2.id,
      productVariantId: variantId,
      quantity: 1,
      priceSnapshot: "25000.00",
    });

    const orderId2 = await checkoutCart({
      organizationId: orgId,
      branchId,
      cartId: cart2.id,
      shippingMethodId: methodId,
      idempotencyKey,
    });

    // Should return same order ID
    expect(orderId1).toBe(orderId2);
  });

  it("should prevent race condition on idempotency key check", async () => {
    // This test simulates concurrent requests with same idempotency key
    // The check is outside transaction, so both could pass and create orders
    const idempotencyKey = "idem-h4-race-001";
    const methodId = testGlobals.__testMethodId!;

    const [cart1] = await getTestDb().insert(carts).values({
      organizationId: orgId,
      branchId,
      customerUserId: customerId,
      status: "active",
    }).returning({ id: carts.id });

    await getTestDb().insert(cartItems).values({
      cartId: cart1.id,
      productVariantId: variantId,
      quantity: 1,
      priceSnapshot: "25000.00",
    });

    const [cart2] = await getTestDb().insert(carts).values({
      organizationId: orgId,
      branchId,
      customerUserId: customerId,
      status: "active",
    }).returning({ id: carts.id });

    await getTestDb().insert(cartItems).values({
      cartId: cart2.id,
      productVariantId: variantId,
      quantity: 1,
      priceSnapshot: "25000.00",
    });

    // Concurrent requests with same idempotencyKey
    const checkout1 = checkoutCart({
      organizationId: orgId,
      branchId,
      cartId: cart1.id,
      shippingMethodId: methodId,
      idempotencyKey,
    });

    const checkout2 = checkoutCart({
      organizationId: orgId,
      branchId,
      cartId: cart2.id,
      shippingMethodId: methodId,
      idempotencyKey,
    });

    const results = await Promise.allSettled([checkout1, checkout2]);

    // At least one should fail or both should return same order ID
    const fulfilled = results.filter((r) => r.status === "fulfilled");

    if (fulfilled.length === 2) {
      // Both succeeded - they should return the SAME order ID
      const orderIds = fulfilled.map((r) => (r as PromiseFulfilledResult<string>).value);
      expect(orderIds[0]).toBe(orderIds[1]);
    } else {
      // One failed - that's also acceptable
      expect(fulfilled.length).toBe(1);
    }
  });
});

describe("H5: Cart Status Race Prevention", () => {
  let orgId: string;
  let branchId: string;
  let customerId: string;
  let variantId: string;

  beforeAll(async () => {
    await setupTestDatabase();
  });

  afterAll(async () => {
    await teardownTestDatabase();
  });

  beforeEach(async () => {
    await truncateAllTables();

    const db = getTestDb();

    orgId = uuid();
    branchId = uuid();
    customerId = uuid();

    await db.insert(user).values([
      { id: customerId, name: "Test Customer", email: "customer-h5@example.com" },
    ]);

    await db.insert(organizations).values({
      id: orgId,
      name: "Test Org H5",
      slug: "test-org-h5",
      createdBy: customerId,
    });

    await db.insert(branches).values({
      id: branchId,
      organizationId: orgId,
      name: "Test Branch H5",
      slug: "test-branch-h5",
      createdBy: customerId,
    });

    const warehouseId = uuid();
    await db.insert(warehouses).values({
      id: warehouseId,
      organizationId: orgId,
      branchId,
      name: "Main Warehouse",
      code: "WH-004",
      active: true,
      createdBy: customerId,
    });

    // Setup shipping
    const { methodId } = await setupShipping(db, orgId, customerId);

    const [product] = await db.insert(products).values({
      organizationId: orgId,
      name: "Cart Race Product",
      slug: "cart-race-product-h5",
      sku: "CARTRACE-001",
      purchasePrice: "15000.00",
      sellingPrice: "30000.00",
      status: "active",
      weightGram: 500,
      createdBy: customerId,
    }).returning({ id: products.id });

    const [variant] = await db.insert(productVariants).values({
      productId: product.id,
      name: "Default",
      sku: "CARTRACE-001-DEFAULT",
      sellingPrice: "30000.00",
      active: true,
    }).returning({ id: productVariants.id });
    variantId = variant.id;

    await db.insert(inventory).values({
      warehouseId,
      productVariantId: variantId,
      quantity: 10,
      reservedQuantity: 0,
    });

    setTestActor({
      userId: customerId,
      email: "customer-h5@example.com",
      name: "Test Customer",
      emailVerified: true,
      kind: "branch",
      branchId,
      organizationId: orgId,
    });
    testGlobals.__testMethodId = methodId;
  });

  it("should prevent checkout of already converted cart", async () => {
    const methodId = testGlobals.__testMethodId!;
    const [cart] = await getTestDb().insert(carts).values({
      organizationId: orgId,
      branchId,
      customerUserId: customerId,
      status: "active",
    }).returning({ id: carts.id });

    await getTestDb().insert(cartItems).values({
      cartId: cart.id,
      productVariantId: variantId,
      quantity: 1,
      priceSnapshot: "30000.00",
    });

    // First checkout
    await checkoutCart({
      organizationId: orgId,
      branchId,
      cartId: cart.id,
      shippingMethodId: methodId,
      idempotencyKey: "idem-h5-001",
    });

    // Second checkout on same cart should fail
    await expect(
      checkoutCart({
        organizationId: orgId,
        branchId,
        cartId: cart.id,
        shippingMethodId: methodId,
        idempotencyKey: "idem-h5-002",
      })
    ).rejects.toThrow("Keranjang tidak tersedia");
  });

  it("should prevent race condition on cart conversion", async () => {
    const methodId = testGlobals.__testMethodId!;
    const [cart] = await getTestDb().insert(carts).values({
      organizationId: orgId,
      branchId,
      customerUserId: customerId,
      status: "active",
    }).returning({ id: carts.id });

    await getTestDb().insert(cartItems).values({
      cartId: cart.id,
      productVariantId: variantId,
      quantity: 1,
      priceSnapshot: "30000.00",
    });

    // Two concurrent checkouts on SAME cart
    const checkout1 = checkoutCart({
      organizationId: orgId,
      branchId,
      cartId: cart.id,
      shippingMethodId: methodId,
      idempotencyKey: "idem-h5-race-001",
    });

    const checkout2 = checkoutCart({
      organizationId: orgId,
      branchId,
      cartId: cart.id,
      shippingMethodId: methodId,
      idempotencyKey: "idem-h5-race-002",
    });

    const results = await Promise.allSettled([checkout1, checkout2]);

    // Exactly one should succeed, one should fail
    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");

    expect(fulfilled.length).toBe(1);
    expect(rejected.length).toBe(1);

    // Cart should be converted
    const db = getTestDb();
    const [finalCart] = await db
      .select({ status: carts.status })
      .from(carts)
      .where(eq(carts.id, cart.id))
      .limit(1);

    expect(finalCart.status).toBe("converted");
  });
});

describe("H3: POS Cross-Branch Prevention", () => {
  let orgId: string;
  let branchId: string;
  let branchId2: string;
  let orgId2: string;
  let customerId: string;
  let staffId: string;
  let orderId: string;
  let sessionId: string;

  beforeAll(async () => {
    await setupTestDatabase();
  });

  afterAll(async () => {
    await teardownTestDatabase();
  });

  beforeEach(async () => {
    await truncateAllTables();

    const db = getTestDb();

    orgId = uuid();
    orgId2 = uuid();
    branchId = uuid();
    branchId2 = uuid();
    customerId = uuid();
    staffId = uuid();

    await db.insert(user).values([
      { id: customerId, name: "Test Customer", email: "customer-h3@example.com" },
      { id: staffId, name: "Test Staff", email: "staff-h3@example.com" },
    ]);

    await db.insert(organizations).values([
      { id: orgId, name: "Test Org H3", slug: "test-org-h3", createdBy: customerId },
      { id: orgId2, name: "Test Org H3-2", slug: "test-org-h3-2", createdBy: customerId },
    ]);

    await db.insert(branches).values([
      { id: branchId, organizationId: orgId, name: "Test Branch H3", slug: "test-branch-h3", createdBy: customerId },
      { id: branchId2, organizationId: orgId, name: "Test Branch H3-2", slug: "test-branch-h3-2", createdBy: customerId },
    ]);

    const warehouseId = uuid();
    await db.insert(warehouses).values({
      id: warehouseId,
      organizationId: orgId,
      branchId,
      name: "Main Warehouse",
      code: "WH-001",
      active: true,
      createdBy: customerId,
    });

    const [product] = await db.insert(products).values({
      organizationId: orgId,
      name: "Test Product",
      slug: "test-product-h3",
      sku: "TEST-001",
      purchasePrice: "50000.00",
      sellingPrice: "100000.00",
      status: "active",
      createdBy: customerId,
    }).returning({ id: products.id });

    const [variant] = await db.insert(productVariants).values({
      productId: product.id,
      name: "Default",
      sku: "TEST-001-DEFAULT",
      sellingPrice: "100000.00",
      active: true,
    }).returning({ id: productVariants.id });

    await db.insert(inventory).values({
      warehouseId,
      productVariantId: variant.id,
      quantity: 10,
      reservedQuantity: 0,
    });

    const [cart] = await db.insert(carts).values({
      organizationId: orgId,
      branchId,
      customerUserId: customerId,
      status: "active",
    }).returning({ id: carts.id });

    await db.insert(cartItems).values({
      cartId: cart.id,
      productVariantId: variant.id,
      quantity: 1,
      priceSnapshot: "100000.00",
    });

    const [order] = await db.insert(orders).values({
      organizationId: orgId,
      branchId,
      customerUserId: customerId,
      status: "pending",
      subtotal: "100000.00",
      taxAmount: "0.00",
      shippingAmount: "0.00",
      totalAmount: "100000.00",
      idempotencyKey: "idem-h3-001",
      createdBy: customerId,
    }).returning({ id: orders.id });
    orderId = order.id;

    // Open POS session
    setTestActor({
      userId: staffId,
      email: "staff-h3@example.com",
      name: "Test Staff",
      emailVerified: true,
      kind: "branch",
      branchId,
      organizationId: orgId,
    });
    sessionId = await openPosSession({
      organizationId: orgId,
      branchId,
      openingCash: "1000000.00",
    });
  });

  it("should reject order from different organization", async () => {
    // Create order in different org
    const [order2] = await getTestDb().insert(orders).values({
      organizationId: orgId2,
      branchId: branchId2,
      customerUserId: customerId,
      status: "pending",
      subtotal: "100000.00",
      taxAmount: "0.00",
      shippingAmount: "0.00",
      totalAmount: "100000.00",
      idempotencyKey: "idem-h3-002",
      createdBy: customerId,
    }).returning({ id: orders.id });

    await expect(
      createPosSale({
        sessionId,
        orderId: order2.id,
        amount: "100000.00",
        receivedCash: "100000.00",
      })
    ).rejects.toThrow("Pesanan POS tidak ditemukan");
  });

  it("should reject order from different branch in same organization", async () => {
    // Create order in different branch but same org
    const [order2] = await getTestDb().insert(orders).values({
      organizationId: orgId,
      branchId: branchId2,
      customerUserId: customerId,
      status: "pending",
      subtotal: "100000.00",
      taxAmount: "0.00",
      shippingAmount: "0.00",
      totalAmount: "100000.00",
      idempotencyKey: "idem-h3-003",
      createdBy: customerId,
    }).returning({ id: orders.id });

    await expect(
      createPosSale({
        sessionId,
        orderId: order2.id,
        amount: "100000.00",
        receivedCash: "100000.00",
      })
    ).rejects.toThrow("Pesanan POS tidak ditemukan");
  });

  it("should reject cancelled order", async () => {
    await getTestDb()
      .update(orders)
      .set({ status: "cancelled" })
      .where(eq(orders.id, orderId));

    await expect(
      createPosSale({
        sessionId,
        orderId,
        amount: "100000.00",
        receivedCash: "100000.00",
      })
    ).rejects.toThrow("Pesanan tidak dapat dibayar");
  });

  it("should reject returned order", async () => {
    await getTestDb()
      .update(orders)
      .set({ status: "returned" })
      .where(eq(orders.id, orderId));

    await expect(
      createPosSale({
        sessionId,
        orderId,
        amount: "100000.00",
        receivedCash: "100000.00",
      })
    ).rejects.toThrow("Pesanan tidak dapat dibayar");
  });

  it("should reject order with posted payment", async () => {
    // Create a posted payment
    await getTestDb().insert(payments).values({
      organizationId: orgId,
      orderId,
      provider: "cash",
      externalReference: `cash-${orderId}`,
      amount: "100000.00",
      status: "posted",
      postedBy: staffId,
      postedAt: new Date(),
    });

    await expect(
      createPosSale({
        sessionId,
        orderId,
        amount: "100000.00",
        receivedCash: "100000.00",
      })
    ).rejects.toThrow("Pesanan sudah memiliki pembayaran");
  });

  it("should reject order with existing POS transaction", async () => {
    // Create a POS transaction for this order
    await getTestDb().insert(posTransactions).values({
      sessionId,
      orderId,
      amount: "100000.00",
      receivedCash: "100000.00",
      changeCash: "0.00",
    });

    await expect(
      createPosSale({
        sessionId,
        orderId,
        amount: "100000.00",
        receivedCash: "100000.00",
      })
    ).rejects.toThrow("Pesanan sudah memiliki transaksi POS");
  });
});