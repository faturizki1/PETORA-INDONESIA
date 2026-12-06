import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import {
  cartItems,
  carts,
  productVariants,
  products,
} from "@/db/schema";
import { requireCustomerAccount } from "@/modules/customers";
import { CommerceDomainError } from "../domain/errors";

const addCartItemSchema = z.object({
  organizationId: z.string().uuid(),
  branchId: z.string().uuid(),
  productVariantId: z.string().uuid(),
  quantity: z.coerce.number().int().min(1).max(100),
});

export async function findActiveCart(
  database: ReturnType<typeof getDb>,
  userId: string,
  organizationId: string,
  branchId: string,
) {
  const [existing] = await database
    .select({ id: carts.id })
    .from(carts)
    .where(
      and(
        eq(carts.organizationId, organizationId),
        eq(carts.branchId, branchId),
        eq(carts.customerUserId, userId),
        eq(carts.status, "active"),
      ),
    )
    .limit(1);
  return existing?.id ?? null;
}

async function getOrCreateActiveCart(
  organizationId: string,
  branchId: string,
) {
  const { actor, database } = await requireCustomerAccount();
  const existingId = await findActiveCart(
    database,
    actor.userId,
    organizationId,
    branchId,
  );
  if (existingId) return existingId;

  const [created] = await database
    .insert(carts)
    .values({
      organizationId,
      branchId,
      customerUserId: actor.userId,
    })
    .returning({ id: carts.id });
  return created.id;
}

export async function addCartItem(input: unknown): Promise<void> {
  const parsed = addCartItemSchema.parse(input);
  const cartId = await getOrCreateActiveCart(
    parsed.organizationId,
    parsed.branchId,
  );
  const database = getDb();
  const [variant] = await database
    .select({
      id: productVariants.id,
      sellingPrice: productVariants.sellingPrice,
      productPrice: products.sellingPrice,
    })
    .from(productVariants)
    .innerJoin(products, eq(productVariants.productId, products.id))
    .where(
      and(
        eq(productVariants.id, parsed.productVariantId),
        eq(products.organizationId, parsed.organizationId),
        eq(products.status, "active"),
        eq(productVariants.active, true),
      ),
    )
    .limit(1);
  if (!variant) {
    throw new CommerceDomainError("Varian produk tidak tersedia.", 404);
  }

  await database
    .insert(cartItems)
    .values({
      cartId,
      productVariantId: parsed.productVariantId,
      quantity: parsed.quantity,
      priceSnapshot: variant.sellingPrice ?? variant.productPrice,
    })
    .onConflictDoUpdate({
      target: [cartItems.cartId, cartItems.productVariantId],
      set: {
        quantity: parsed.quantity,
      },
    });
}
