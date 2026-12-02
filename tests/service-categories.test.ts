import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { prisma } from '@/lib/db';
import { removeServiceCategory, saveServiceCategory } from '@/server/data/services';
import { createTestCompany, deleteTestCompany } from './helpers';

/* Categorias de serviço criadas pela tela de Serviços. Dados fictícios. */

describe('categorias de serviço', () => {
  let a: Awaited<ReturnType<typeof createTestCompany>>;
  let b: Awaited<ReturnType<typeof createTestCompany>>;
  const ids: string[] = [];
  const categoryOf = async (id: string) =>
    (await prisma.service.findUniqueOrThrow({ where: { id } })).category;

  beforeAll(async () => {
    a = await createTestCompany('svc_cat_a');
    b = await createTestCompany('svc_cat_b');
    ids.push(a.service.id);
    for (const name of ['Serviço 2', 'Serviço 3']) {
      const s = await prisma.service.create({
        data: { companyId: a.company.id, name, durationMinutes: 30, price: 50, color: '#000000' },
      });
      ids.push(s.id);
    }
  });

  afterAll(async () => {
    await deleteTestCompany(a.company.id);
    await deleteTestCompany(b.company.id);
  });

  it('cria com os serviços escolhidos e recusa nome repetido, vazio ou serviço de outra empresa', async () => {
    expect(
      await saveServiceCategory(a.company.id, {
        from: null,
        name: '  Facial  ',
        serviceIds: [ids[0], ids[1]],
      }),
    ).toEqual({ name: 'Facial', count: 2 });
    expect(await categoryOf(ids[0])).toBe('Facial');
    expect(await categoryOf(ids[2])).toBeNull();

    await expect(
      saveServiceCategory(a.company.id, { from: null, name: 'facial', serviceIds: [ids[2]] }),
    ).rejects.toThrow('Já existe a categoria "Facial"');
    await expect(
      saveServiceCategory(a.company.id, { from: null, name: ' ', serviceIds: [ids[2]] }),
    ).rejects.toThrow('nome da categoria');
    await expect(
      saveServiceCategory(a.company.id, { from: null, name: 'Corporal', serviceIds: [] }),
    ).rejects.toThrow('pelo menos um serviço');
    await expect(
      saveServiceCategory(a.company.id, {
        from: null,
        name: 'Corporal',
        serviceIds: [b.service.id],
      }),
    ).rejects.toThrow('Serviço não encontrado');
    expect(await categoryOf(b.service.id)).toBeNull();
  });

  it('editar renomeia, tira quem saiu da lista e move quem entrou', async () => {
    await saveServiceCategory(a.company.id, {
      from: 'Facial',
      name: 'Rosto',
      serviceIds: [ids[1], ids[2]],
    });
    expect(await categoryOf(ids[0])).toBeNull();
    expect(await categoryOf(ids[1])).toBe('Rosto');
    expect(await categoryOf(ids[2])).toBe('Rosto');
  });

  it('remover só tira a categoria; os serviços continuam', async () => {
    expect(await removeServiceCategory(a.company.id, 'Rosto')).toEqual({ count: 2 });
    expect(await categoryOf(ids[1])).toBeNull();
    expect(await prisma.service.count({ where: { companyId: a.company.id } })).toBe(3);
  });
});
