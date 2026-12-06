import {
  boolean,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth";
import { createdAtColumn, updatedAtColumn } from "./columns";
import {
  auditActorColumns,
  organizationBranchScopeColumns,
  organizationScopeColumns,
} from "./scoped";

export const productStatus = pgEnum("product_status", [
  "draft",
  "active",
  "inactive",
  "discontinued",
]);

export const stockMovementType = pgEnum("stock_movement_type", [
  "receipt",
  "sale",
  "adjustment",
  "transfer_in",
  "transfer_out",
  "reservation",
  "reservation_release",
  "recount",
]);

export const stockTransferStatus = pgEnum("stock_transfer_status", [
  "draft",
  "submitted",
  "in_transit",
  "received",
  "cancelled",
]);

export const productCategories = pgTable("product_categories", {
  id: uuid("id").defaultRandom().primaryKey(),
  ...organizationScopeColumns(),
  parentId: uuid("parent_id"),
  name: text("name").notNull(),
  slug: text("slug").notNull(),
  createdAt: createdAtColumn(),
  updatedAt: updatedAtColumn(),
}, (table) => [
  uniqueIndex("product_categories_org_slug_unique").on(
    table.organizationId,
    table.slug,
  ),
  index("product_categories_parent_idx").on(table.parentId),
]);

export const productBrands = pgTable("product_brands", {
  id: uuid("id").defaultRandom().primaryKey(),
  ...organizationScopeColumns(),
  name: text("name").notNull(),
  slug: text("slug").notNull(),
  createdAt: createdAtColumn(),
  updatedAt: updatedAtColumn(),
}, (table) => [
  uniqueIndex("product_brands_org_slug_unique").on(
    table.organizationId,
    table.slug,
  ),
]);

export const products = pgTable("products", {
  id: uuid("id").defaultRandom().primaryKey(),
  ...organizationScopeColumns(),
  categoryId: uuid("category_id").references(
    () => productCategories.id,
    { onDelete: "set null" },
  ),
  brandId: uuid("brand_id").references(
    () => productBrands.id,
    { onDelete: "set null" },
  ),
  name: text("name").notNull(),
  slug: text("slug").notNull(),
  sku: text("sku").notNull(),
  barcode: text("barcode"),
  description: text("description"),
  purchasePrice: numeric("purchase_price", { precision: 14, scale: 2 }).notNull(),
  sellingPrice: numeric("selling_price", { precision: 14, scale: 2 }).notNull(),
  promotionalPrice: numeric("promotional_price", { precision: 14, scale: 2 }),
  taxRate: numeric("tax_rate", { precision: 5, scale: 2 }).notNull().default("0"),
  weightGram: integer("weight_gram"),
  dimensions: text("dimensions"),
  featured: boolean("featured").notNull().default(false),
  status: productStatus("status").notNull().default("draft"),
  ...auditActorColumns(),
}, (table) => [
  uniqueIndex("products_org_slug_unique").on(table.organizationId, table.slug),
  uniqueIndex("products_org_sku_unique").on(table.organizationId, table.sku),
  index("products_org_status_idx").on(table.organizationId, table.status),
]);

export const productVariants = pgTable("product_variants", {
  id: uuid("id").defaultRandom().primaryKey(),
  productId: uuid("product_id")
    .notNull()
    .references(() => products.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  sku: text("sku").notNull(),
  barcode: text("barcode"),
  sellingPrice: numeric("selling_price", { precision: 14, scale: 2 }),
  active: boolean("active").notNull().default(true),
  createdAt: createdAtColumn(),
  updatedAt: updatedAtColumn(),
}, (table) => [
  uniqueIndex("product_variants_sku_unique").on(table.sku),
]);

export const warehouses = pgTable("warehouses", {
  id: uuid("id").defaultRandom().primaryKey(),
  ...organizationBranchScopeColumns("cascade"),
  name: text("name").notNull(),
  code: text("code").notNull(),
  capacityUnits: integer("capacity_units"),
  active: boolean("active").notNull().default(true),
  ...auditActorColumns(),
}, (table) => [
  uniqueIndex("warehouses_org_code_unique").on(
    table.organizationId,
    table.code,
  ),
]);

export const warehouseLocations = pgTable("warehouse_locations", {
  id: uuid("id").defaultRandom().primaryKey(),
  warehouseId: uuid("warehouse_id")
    .notNull()
    .references(() => warehouses.id, { onDelete: "cascade" }),
  code: text("code").notNull(),
  name: text("name"),
  createdAt: createdAtColumn(),
  updatedAt: updatedAtColumn(),
}, (table) => [
  uniqueIndex("warehouse_locations_unique").on(table.warehouseId, table.code),
]);

export const inventory = pgTable("inventory", {
  id: uuid("id").defaultRandom().primaryKey(),
  warehouseId: uuid("warehouse_id")
    .notNull()
    .references(() => warehouses.id, { onDelete: "cascade" }),
  productVariantId: uuid("product_variant_id")
    .notNull()
    .references(() => productVariants.id, { onDelete: "cascade" }),
  quantity: integer("quantity").notNull().default(0),
  reservedQuantity: integer("reserved_quantity").notNull().default(0),
  minimumQuantity: integer("minimum_quantity").notNull().default(0),
  maximumQuantity: integer("maximum_quantity"),
  updatedAt: updatedAtColumn(),
}, (table) => [
  uniqueIndex("inventory_warehouse_variant_unique").on(
    table.warehouseId,
    table.productVariantId,
  ),
]);

export const inventoryBatches = pgTable("inventory_batches", {
  id: uuid("id").defaultRandom().primaryKey(),
  inventoryId: uuid("inventory_id")
    .notNull()
    .references(() => inventory.id, { onDelete: "cascade" }),
  batchNumber: text("batch_number").notNull(),
  serialNumber: text("serial_number"),
  quantity: integer("quantity").notNull(),
  expirationDate: timestamp("expiration_date", { withTimezone: false }),
  createdAt: createdAtColumn(),
});

export const stockMovements = pgTable("stock_movements", {
  id: uuid("id").defaultRandom().primaryKey(),
  inventoryId: uuid("inventory_id")
    .notNull()
    .references(() => inventory.id, { onDelete: "restrict" }),
  type: stockMovementType("type").notNull(),
  quantityDelta: integer("quantity_delta").notNull(),
  reason: text("reason"),
  referenceType: text("reference_type"),
  referenceId: text("reference_id"),
  actorUserId: text("actor_user_id")
    .notNull()
    .references(() => user.id, { onDelete: "restrict" }),
  createdAt: createdAtColumn(),
}, (table) => [
  index("stock_movements_inventory_idx").on(table.inventoryId, table.createdAt),
]);

export const stockAdjustments = pgTable("stock_adjustments", {
  id: uuid("id").defaultRandom().primaryKey(),
  warehouseId: uuid("warehouse_id")
    .notNull()
    .references(() => warehouses.id, { onDelete: "restrict" }),
  productVariantId: uuid("product_variant_id")
    .notNull()
    .references(() => productVariants.id, { onDelete: "restrict" }),
  quantityBefore: integer("quantity_before").notNull(),
  quantityAfter: integer("quantity_after").notNull(),
  reason: text("reason").notNull(),
  actorUserId: text("actor_user_id")
    .notNull()
    .references(() => user.id, { onDelete: "restrict" }),
  createdAt: createdAtColumn(),
});

export const stockTransfers = pgTable("stock_transfers", {
  id: uuid("id").defaultRandom().primaryKey(),
  ...organizationScopeColumns(),
  sourceWarehouseId: uuid("source_warehouse_id")
    .notNull()
    .references(() => warehouses.id, { onDelete: "restrict" }),
  destinationWarehouseId: uuid("destination_warehouse_id")
    .notNull()
    .references(() => warehouses.id, { onDelete: "restrict" }),
  status: stockTransferStatus("status").notNull().default("draft"),
  ...auditActorColumns(),
});

export const stockTransferItems = pgTable("stock_transfer_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  transferId: uuid("transfer_id")
    .notNull()
    .references(() => stockTransfers.id, { onDelete: "cascade" }),
  productVariantId: uuid("product_variant_id")
    .notNull()
    .references(() => productVariants.id, { onDelete: "restrict" }),
  quantity: integer("quantity").notNull(),
}, (table) => [
  uniqueIndex("stock_transfer_items_unique").on(
    table.transferId,
    table.productVariantId,
  ),
]);
