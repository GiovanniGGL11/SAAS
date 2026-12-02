import { prisma } from '@/lib/db';
import type { Service } from '@/generated/prisma/client';
import { UserError } from '@/server/errors';

export async function listActiveServices(companyId: string): Promise<Service[]> {
  return prisma.service.findMany({
    where: { companyId, active: true },
    orderBy: { name: 'asc' },
  });
}

export async function listAllServices(companyId: string): Promise<Service[]> {
  return prisma.service.findMany({
    where: { companyId },
    orderBy: [{ active: 'desc' }, { name: 'asc' }],
  });
}

export async function getServiceById(companyId: string, id: string): Promise<Service | null> {
  return prisma.service.findFirst({ where: { id, companyId } });
}

export type ServiceInput = {
  name: string;
  description?: string | null;
  category?: string | null;
  durationMinutes: number;
  price: number;
  color: string;
  commissionPercent?: number | null;
  returnAfterDays?: number | null;
  bufferMinutes?: number;
  /** `undefined` mantém o checklist atual. */
  checklistItems?: string[];
  priceKind?: 'fixed' | 'from' | 'on_request';
  publicVisible?: boolean;
};

export async function createService(companyId: string, data: ServiceInput): Promise<Service> {
  return prisma.service.create({
    data: {
      companyId,
      name: data.name,
      description: data.description || null,
      category: data.category || null,
      durationMinutes: data.durationMinutes,
      price: data.price,
      color: data.color,
      commissionPercent: data.commissionPercent ?? null,
      returnAfterDays: data.returnAfterDays ?? null,
      bufferMinutes: data.bufferMinutes ?? 0,
      checklistItems: data.checklistItems ?? [],
      priceKind: data.priceKind ?? 'fixed',
      publicVisible: data.publicVisible ?? true,
    },
  });
}

export async function updateService(
  companyId: string,
  id: string,
  data: ServiceInput,
): Promise<Service> {
  const result = await prisma.service.updateMany({
    where: { id, companyId },
    data: {
      name: data.name,
      description: data.description || null,
      category: data.category || null,
      durationMinutes: data.durationMinutes,
      price: data.price,
      color: data.color,
      commissionPercent: data.commissionPercent ?? null,
      returnAfterDays: data.returnAfterDays ?? null,
      ...(data.bufferMinutes !== undefined ? { bufferMinutes: data.bufferMinutes } : {}),
      ...(data.checklistItems !== undefined ? { checklistItems: data.checklistItems } : {}),
      ...(data.priceKind !== undefined ? { priceKind: data.priceKind } : {}),
      ...(data.publicVisible !== undefined ? { publicVisible: data.publicVisible } : {}),
    },
  });
  if (result.count === 0) throw new UserError('Serviço não encontrado.');

  return (await getServiceById(companyId, id))!;
}

export async function setServiceActive(
  companyId: string,
  id: string,
  active: boolean,
): Promise<void> {
  const result = await prisma.service.updateMany({
    where: { id, companyId },
    data: { active },
  });
  if (result.count === 0) throw new UserError('Serviço não encontrado.');
}

// ---- Categorias ----------------------------------------------------------------------------------
// A categoria é o texto guardado em cada serviço: existe enquanto algum serviço a usa.

const categoryKey = (name: string) => name.trim().toLocaleLowerCase('pt-BR');

/**
 * Cria ou edita uma categoria: `from` é o nome atual (null ao criar). Os serviços escolhidos
 * passam para ela; os que estavam nela e saíram da lista ficam sem categoria.
 */
export async function saveServiceCategory(
  companyId: string,
  input: { from: string | null; name: string; serviceIds: string[] },
) {
  const name = input.name.trim().replace(/\s+/g, ' ');
  if (!name) throw new UserError('Informe o nome da categoria.');
  if (name.length > 100) throw new UserError('Use um nome de até 100 letras.');
  const ids = [...new Set(input.serviceIds)];
  if (ids.length === 0) throw new UserError('Escolha pelo menos um serviço para a categoria.');

  return prisma.$transaction(async (tx) => {
    const owned = await tx.service.count({ where: { companyId, id: { in: ids } } });
    if (owned !== ids.length) throw new UserError('Serviço não encontrado.');

    const existing = await tx.service.findMany({
      where: { companyId, category: { not: null } },
      select: { category: true },
      distinct: ['category'],
    });
    const clash = existing
      .map((s) => s.category!)
      .find((c) => categoryKey(c) === categoryKey(name) && c !== input.from);
    if (clash) {
      throw new UserError(`Já existe a categoria "${clash}". Edite essa na lista.`);
    }

    if (input.from) {
      await tx.service.updateMany({
        where: { companyId, category: input.from, id: { notIn: ids } },
        data: { category: null },
      });
    }
    const moved = await tx.service.updateMany({
      where: { companyId, id: { in: ids } },
      data: { category: name },
    });
    return { name, count: moved.count };
  });
}

/** Tira a categoria de todos os serviços dela (os serviços continuam). */
export async function removeServiceCategory(companyId: string, name: string) {
  const result = await prisma.service.updateMany({
    where: { companyId, category: name },
    data: { category: null },
  });
  return { count: result.count };
}
