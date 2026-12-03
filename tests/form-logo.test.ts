import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import type { FormSchema } from '@/lib/forms/schema';
import { NO_GRANT, resolveFormAccess } from '@/server/data/form-permissions';
import {
  createEntryLink,
  duplicateTemplate,
  formLogoFolder,
  getPublicForm,
  getTemplate,
  requestEntry,
  saveTemplate,
} from '@/server/data/forms';
import { createTestCompany, deleteTestCompany } from './helpers';

/* Logo da ficha (empresa, própria ou nenhuma). Dados fictícios; o armazenamento é simulado. */

const removePhotos = vi.hoisted(() => vi.fn(async (paths: string[]) => void paths));
vi.mock('@/server/storage/supabase', async (original) => ({
  ...(await original<typeof import('@/server/storage/supabase')>()),
  removePhotos,
}));

const schema: FormSchema = {
  sections: [
    {
      id: 's1',
      title: 'Perguntas',
      audience: 'any',
      questions: [{ id: 'q1', type: 'short_text', title: 'Apelido', required: false }],
    },
  ],
};

const reception = resolveFormAccess({
  userId: 'user_recepcao',
  isAdmin: false,
  grant: { ...NO_GRANT },
  professionalId: null,
});

describe('logo da ficha', () => {
  let a: Awaited<ReturnType<typeof createTestCompany>>;
  let b: Awaited<ReturnType<typeof createTestCompany>>;
  const logo = (companyId: string, n: number) =>
    `${formLogoFolder(companyId)}00000000-0000-4000-8000-00000000000${n}.png`;
  const input = (over: Partial<Parameters<typeof saveTemplate>[2]> = {}) => ({
    name: 'Anamnese com logo',
    type: 'ANAMNESIS' as const,
    fillableBy: 'BOTH' as const,
    renewal: 'ONCE' as const,
    requirement: 'NONE' as const,
    schema,
    serviceIds: [] as string[],
    ...over,
  });

  beforeAll(async () => {
    a = await createTestCompany('form_logo_a');
    b = await createTestCompany('form_logo_b');
  });

  afterAll(async () => {
    await deleteTestCompany(a.company.id);
    await deleteTestCompany(b.company.id);
  });

  it('padrão é a logo da empresa; a ficha do cliente recebe a escolha do modelo', async () => {
    const tpl = await saveTemplate(a.company.id, null, input(), 'user_admin');
    expect(await getTemplate(a.company.id, tpl.id)).toMatchObject({
      logoMode: 'COMPANY',
      logoPath: null,
    });

    await saveTemplate(
      a.company.id,
      tpl.id,
      input({ logoMode: 'CUSTOM', logoPath: logo(a.company.id, 1) }),
      'user_admin',
    );
    const { entry } = await requestEntry({
      companyId: a.company.id,
      userId: 'u',
      clientId: a.client.id,
      templateId: tpl.id,
      source: 'manual',
    });
    const link = await createEntryLink(a.company.id, reception, entry.id);
    const page = await getPublicForm(link.token);
    expect(page).toMatchObject({ ok: true, logoMode: 'CUSTOM', logoPath: logo(a.company.id, 1) });
  });

  it('logo própria precisa ser um arquivo desta empresa', async () => {
    await expect(
      saveTemplate(a.company.id, null, input({ logoMode: 'CUSTOM', logoPath: null }), 'u'),
    ).rejects.toThrow('Envie a imagem da logo');
    await expect(
      saveTemplate(
        a.company.id,
        null,
        input({ logoMode: 'CUSTOM', logoPath: logo(b.company.id, 1) }),
        'u',
      ),
    ).rejects.toThrow('Envie a imagem da logo');
    await expect(
      saveTemplate(
        a.company.id,
        null,
        input({ logoMode: 'CUSTOM', logoPath: `${formLogoFolder(a.company.id)}../x.png` }),
        'u',
      ),
    ).rejects.toThrow('Envie a imagem da logo');
  });

  it('trocar ou tirar a logo apaga o arquivo antigo, menos se uma cópia ainda usa', async () => {
    const tpl = await saveTemplate(
      a.company.id,
      null,
      input({ logoMode: 'CUSTOM', logoPath: logo(a.company.id, 2) }),
      'user_admin',
    );
    // A cópia leva a mesma logo.
    const copy = await duplicateTemplate(a.company.id, tpl.id, 'user_admin');
    expect(await getTemplate(a.company.id, copy.id)).toMatchObject({
      logoMode: 'CUSTOM',
      logoPath: logo(a.company.id, 2),
    });

    removePhotos.mockClear();
    await saveTemplate(a.company.id, tpl.id, input({ logoMode: 'NONE', logoPath: null }), 'u');
    expect(removePhotos).not.toHaveBeenCalled();
    expect(await getTemplate(a.company.id, tpl.id)).toMatchObject({
      logoMode: 'NONE',
      logoPath: null,
    });

    await saveTemplate(
      a.company.id,
      copy.id,
      input({ name: 'Cópia', logoMode: 'CUSTOM', logoPath: logo(a.company.id, 3) }),
      'u',
    );
    expect(removePhotos).toHaveBeenCalledWith([logo(a.company.id, 2)]);

    // Salvar sem mexer na logo (renomear) mantém a escolha.
    removePhotos.mockClear();
    await saveTemplate(a.company.id, copy.id, input({ name: 'Cópia renomeada' }), 'u');
    expect(await getTemplate(a.company.id, copy.id)).toMatchObject({
      logoMode: 'CUSTOM',
      logoPath: logo(a.company.id, 3),
    });
    expect(removePhotos).not.toHaveBeenCalled();
  });
});
