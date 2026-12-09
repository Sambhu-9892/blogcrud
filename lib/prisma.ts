import type { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

type WorkerEnv = {
  HYPERDRIVE?: { connectionString: string };
};

const requestClients = new WeakMap<object, Promise<PrismaClient>>();

function isCloudflareWorker(): boolean {
  return (
    typeof navigator !== "undefined" &&
    navigator.userAgent === "Cloudflare-Workers"
  );
}

async function getWorkerPrisma(): Promise<PrismaClient> {
  const { getCloudflareContext } = await import("@opennextjs/cloudflare");
  const { env, ctx } = await getCloudflareContext({ async: true });
  const context = ctx as unknown as object;
  const existing = requestClients.get(context);
  if (existing) return existing;

  const connectionString = (env as unknown as WorkerEnv).HYPERDRIVE?.connectionString;
  if (!connectionString) {
    throw new Error("The Cloudflare Hyperdrive binding HYPERDRIVE is not configured.");
  }

  const clientPromise = import("@prisma/client").then(({ PrismaClient }) => {
    const adapter = new PrismaPg({ connectionString, maxUses: 1 });
    return new PrismaClient({
      adapter,
      log: ["error"],
    });
  });

  requestClients.set(context, clientPromise);
  return clientPromise;
}

export async function getPrisma(): Promise<PrismaClient> {
  if (isCloudflareWorker()) return getWorkerPrisma();

  const { prisma } = await import("@/lib/prisma-node");
  return prisma;
}
