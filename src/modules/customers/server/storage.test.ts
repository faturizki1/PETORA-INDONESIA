import { describe, expect, it } from "vitest";
import {
  createCustomerObjectKey,
  createPetObjectKey,
} from "./storage";

describe("private object storage keys", () => {
  it("isolates customer and pet objects by owner identifiers", () => {
    const petKey = createPetObjectKey(
      "62ea13e0-6230-45c9-90d5-5f71d16ab344",
      "photo",
      "milo.png",
    );
    const customerKey = createCustomerObjectKey(
      "user-123",
      "profile.jpg",
    );

    expect(petKey).toMatch(/^pets\/[0-9a-f-]+\/photo\/.+\.png$/);
    expect(customerKey).toMatch(/^customers\/user-123\/profile\/.+\.jpg$/);
  });
});
