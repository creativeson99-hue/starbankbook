import "server-only";
import { db, schema } from "@/lib/db";
import { STARTER_PRODUCTS, STARTER_RULES } from "@/lib/catalog";

type Tx = Parameters<Parameters<ReturnType<typeof db>["transaction"]>[0]>[0];
type Runner = ReturnType<typeof db> | Tx;

export async function insertStarterRules(run: Runner, familyId: string) {
  await run.insert(schema.rewardRules).values(STARTER_RULES.map((r) => ({ ...r, familyId })));
}

export async function insertStarterProducts(run: Runner, familyId: string) {
  await run.insert(schema.products).values(STARTER_PRODUCTS.map((p) => ({ ...p, familyId })));
}
