import {
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  boolean,
} from "drizzle-orm/pg-core";
import { user } from "./auth";
import { productVariants } from "./inventory";
import { createdAtColumn } from "./columns";
import {
  auditActorColumns,
  organizationBranchScopeColumns,
  organizationScopeColumns,
  timestampColumns,
} from "./scoped";

export const cartStatus = pgEnum("cart_status", ["active", "converted", "abandoned"]);
export const orderStatus = pgEnum("order_status", [
  "pending",
  "confirmed",
  "processing",
  "ready",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
]);
export const paymentStatus = pgEnum("payment_status", [
  "pending",
  "posted",
  "failed",
  "reversed",
]);
export const shippingStatus = pgEnum("shipping_status", [
  "not_required",
  "pending",
  "packed",
  "handover",
  "in_transit",
  "delivered",
  "cancelled",
]);
export const posStatus = pgEnum("pos_status", [
  "open",
  "closed",
]);

export const shippingZone = pgEnum("shipping_zone", [
  "jakarta",
  "jabodetabek",
  "jawa",
  "sumatera",
  "kalimantan",
  "sulawesi",
  "bali_nusa",
  "maluku_papua",
  "other",
]);

export const shippingMethod = pgEnum("shipping_method", [
  "regular",
  "express",
  "same_day",
  "pickup",
]);

export const shippingZones = pgTable("shipping_zones", {
  id: uuid("id").defaultRandom().primaryKey(),
  ...organizationScopeColumns(),
  name: text("name").notNull(),
  zone: shippingZone("zone").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  ...auditActorColumns(),
}, (table) => [
  uniqueIndex("shipping_zones_org_zone_unique").on(table.organizationId, table.zone),
]);

export const shippingMethods = pgTable("shipping_methods", {
  id: uuid("id").defaultRandom().primaryKey(),
  ...organizationScopeColumns(),
  zoneId: uuid("zone_id")
    .notNull()
    .references(() => shippingZones.id, { onDelete: "cascade" }),
  method: shippingMethod("method").notNull(),
  name: text("name").notNull(),
  baseFee: numeric("base_fee", { precision: 14, scale: 2 }).notNull(),
  perKgFee: numeric("per_kg_fee", { precision: 14, scale: 2 }).notNull().default("0"),
  minWeightKg: numeric("min_weight_kg", { precision: 10, scale: 2 }).notNull().default("0"),
  maxWeightKg: numeric("max_weight_kg", { precision: 10, scale: 2 }),
  estimatedDaysMin: integer("estimated_days_min").notNull(),
  estimatedDaysMax: integer("estimated_days_max").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  ...auditActorColumns(),
}, (table) => [
  uniqueIndex("shipping_methods_zone_method_unique").on(table.zoneId, table.method),
]);

export const carts = pgTable("carts", {
  id: uuid("id").defaultRandom().primaryKey(),
  ...organizationBranchScopeColumns("cascade"),
  customerUserId: text("customer_user_id").references(() => user.id, {
    onDelete: "set null",
  }),
  status: cartStatus("status").notNull().default("active"),
  ...timestampColumns(),
}, (table) => [
  index("carts_customer_status_idx").on(table.customerUserId, table.status),
]);

export const cartItems = pgTable("cart_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  cartId: uuid("cart_id")
    .notNull()
    .references(() => carts.id, { onDelete: "cascade" }),
  productVariantId: uuid("product_variant_id")
    .notNull()
    .references(() => productVariants.id, { onDelete: "restrict" }),
  quantity: integer("quantity").notNull(),
  priceSnapshot: numeric("price_snapshot", { precision: 14, scale: 2 }).notNull(),
}, (table) => [
  uniqueIndex("cart_items_unique").on(table.cartId, table.productVariantId),
]);

export const orders = pgTable("orders", {
  id: uuid("id").defaultRandom().primaryKey(),
  ...organizationBranchScopeColumns("restrict"),
  customerUserId: text("customer_user_id").references(() => user.id, {
    onDelete: "set null",
  }),
  status: orderStatus("status").notNull().default("pending"),
  subtotal: numeric("subtotal", { precision: 14, scale: 2 }).notNull(),
  taxAmount: numeric("tax_amount", { precision: 14, scale: 2 }).notNull().default("0"),
  shippingAmount: numeric("shipping_amount", { precision: 14, scale: 2 }).notNull().default("0"),
  totalAmount: numeric("total_amount", { precision: 14, scale: 2 }).notNull(),
  shippingAddress: text("shipping_address"),
  idempotencyKey: text("idempotency_key").notNull(),
  ...auditActorColumns(),
}, (table) => [
  uniqueIndex("orders_idempotency_unique").on(
    table.organizationId,
    table.idempotencyKey,
  ),
]);

export const orderItems = pgTable("order_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  productVariantId: uuid("product_variant_id")
    .notNull()
    .references(() => productVariants.id, { onDelete: "restrict" }),
  nameSnapshot: text("name_snapshot").notNull(),
  skuSnapshot: text("sku_snapshot").notNull(),
  quantity: integer("quantity").notNull(),
  unitPrice: numeric("unit_price", { precision: 14, scale: 2 }).notNull(),
  lineTotal: numeric("line_total", { precision: 14, scale: 2 }).notNull(),
});

export const orderStatusHistory = pgTable("order_status_history", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  fromStatus: orderStatus("from_status"),
  toStatus: orderStatus("to_status").notNull(),
  reason: text("reason"),
  changedBy: text("changed_by")
    .notNull()
    .references(() => user.id, { onDelete: "restrict" }),
  createdAt: createdAtColumn(),
});

export const payments = pgTable("payments", {
  id: uuid("id").defaultRandom().primaryKey(),
  ...organizationScopeColumns(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "restrict" }),
  provider: text("provider").notNull(),
  externalReference: text("external_reference"),
  amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
  status: paymentStatus("status").notNull().default("pending"),
  metadata: jsonb("metadata").$type<Record<string, string | number | boolean | null>>().notNull().default({}),
  postedBy: text("posted_by").references(() => user.id, { onDelete: "set null" }),
  postedAt: timestamp("posted_at", { withTimezone: true }),
  ...timestampColumns(),
}, (table) => [
  index("payments_order_status_idx").on(table.orderId, table.status),
]);

export const paymentReversals = pgTable("payment_reversals", {
  id: uuid("id").defaultRandom().primaryKey(),
  paymentId: uuid("payment_id")
    .notNull()
    .references(() => payments.id, { onDelete: "restrict" }),
  amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
  reason: text("reason").notNull(),
  reversedBy: text("reversed_by")
    .notNull()
    .references(() => user.id, { onDelete: "restrict" }),
  createdAt: createdAtColumn(),
});

export const shipping = pgTable("shipping", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id")
    .notNull()
    .unique()
    .references(() => orders.id, { onDelete: "cascade" }),
  status: shippingStatus("status").notNull().default("pending"),
  address: text("address").notNull(),
  trackingNumber: text("tracking_number"),
  courierName: text("courier_name"),
  ...timestampColumns(),
});

export const posSessions = pgTable("pos_sessions", {
  id: uuid("id").defaultRandom().primaryKey(),
  ...organizationBranchScopeColumns("cascade"),
  cashierUserId: text("cashier_user_id")
    .notNull()
    .references(() => user.id, { onDelete: "restrict" }),
  status: posStatus("status").notNull().default("open"),
  openingCash: numeric("opening_cash", { precision: 14, scale: 2 }).notNull(),
  closingCash: numeric("closing_cash", { precision: 14, scale: 2 }),
  openedAt: timestamp("opened_at", { withTimezone: true }).notNull(),
  closedAt: timestamp("closed_at", { withTimezone: true }),
  createdAt: createdAtColumn(),
});

export const posTransactions = pgTable("pos_transactions", {
  id: uuid("id").defaultRandom().primaryKey(),
  sessionId: uuid("session_id")
    .notNull()
    .references(() => posSessions.id, { onDelete: "restrict" }),
  orderId: uuid("order_id")
    .unique()
    .references(() => orders.id, { onDelete: "restrict" }),
  amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
  receivedCash: numeric("received_cash", { precision: 14, scale: 2 }).notNull(),
  changeCash: numeric("change_cash", { precision: 14, scale: 2 }).notNull(),
  createdAt: createdAtColumn(),
});
