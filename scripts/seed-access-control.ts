import { seedAccessControl } from "../src/modules/auth/services/seed-access-control";

async function main(): Promise<void> {
  await seedAccessControl();
  console.log("System roles dan permission catalog tersedia.");
}

void main();
