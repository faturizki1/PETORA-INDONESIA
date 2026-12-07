import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import * as schema from "../../src/db/schema";

let testPool: Pool | null = null;

export function getTestPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL harus diatur untuk integration test.");
  }

  if (!testPool) {
    testPool = new Pool({ connectionString });
  }
  return testPool;
}

export function getTestDb() {
  return drizzle(getTestPool(), { schema });
}

export async function setupTestDatabase(): Promise<void> {
  const pool = getTestPool();
  const db = getTestDb();

  await migrate(db, { migrationsFolder: "./drizzle" });
}

export async function teardownTestDatabase(): Promise<void> {
  if (testPool) {
    await testPool.end();
    testPool = null;
  }
}

export async function truncateAllTables(): Promise<void> {
  const db = getTestDb();

  const tables = [
    schema.auditLogs,
    schema.petDocuments,
    schema.petBranchShares,
    schema.healthFollowups,
    schema.medicalRecords,
    schema.medications,
    schema.vaccinations,
    schema.groomingRecords,
    schema.boardingLogs,
    schema.boardingReservations,
    schema.pets,
    schema.customerProfiles,
    // Commerce tables (must be before branches/organizations)
    schema.orderStatusHistory,
    schema.orderItems,
    schema.shipping,
    schema.payments,
    schema.paymentReversals,
    schema.posTransactions,
    schema.posSessions,
    schema.orders,
    schema.cartItems,
    schema.carts,
    schema.stockMovements,
    schema.inventory,
    schema.productVariants,
    schema.products,
    schema.productBrands,
    schema.productCategories,
    schema.warehouseLocations,
    schema.warehouses,
    schema.invitations,
    schema.userRoles,
    schema.rolePermissions,
    schema.roles,
    schema.permissions,
    schema.branchMembers,
    schema.organizationMembers,
    schema.branches,
    schema.organizations,
    schema.platformOwnerBootstrap,
    schema.session,
    schema.account,
    schema.verification,
    schema.twoFactor,
    schema.user,
  ];

  for (const table of tables) {
    await db.delete(table);
  }
}

export async function withTestTransaction<T>(
  fn: (tx: ReturnType<typeof getTestDb>["transaction"] extends Promise<infer R> ? R : never) => Promise<T>,
): Promise<T> {
  const db = getTestDb();
  return db.transaction(async (tx) => {
    try {
      return await fn(tx);
    } finally {
      await tx.rollback();
    }
  });
}