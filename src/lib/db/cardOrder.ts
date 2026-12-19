import type { Prisma } from "@prisma/client";

export async function nextCardIndex(transaction: Prisma.TransactionClient, projectId: string) {
  const last = await transaction.cardItem.findFirst({
    where: { projectId },
    orderBy: { orderIndex: "desc" },
    select: { orderIndex: true },
  });
  return (last?.orderIndex ?? -1) + 1;
}
