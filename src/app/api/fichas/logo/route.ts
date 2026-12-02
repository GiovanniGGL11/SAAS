import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';

import {
  NoActiveOrganizationError,
  UnauthenticatedError,
} from '@/server/auth/require-current-company';
import { requireFormAccess } from '@/server/auth/form-access';
import { requireAccess } from '@/server/data/form-permissions';
import { formLogoFolder } from '@/server/data/forms';
import { assertFeature, FeatureUnavailableError } from '@/server/billing/features';
import { UserError } from '@/server/errors';
import {
  PHOTO_TYPES,
  StorageError,
  isStorageConfigured,
  signedPhotoUrls,
  uploadPhoto,
} from '@/server/storage/supabase';

/*
  Logo própria de um modelo de ficha. Vai para o armazenamento privado e só passa a valer quando
  o modelo é salvo com ela; a ficha do cliente a mostra por um link temporário.
*/

const LOGO_MAX_BYTES = 2 * 1024 * 1024;
const EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const fail = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

export async function POST(request: Request) {
  try {
    const { company, access } = await requireFormAccess();
    assertFeature(company, 'forms');
    requireAccess(access, 'canManage', 'gerenciar modelos');
    if (!isStorageConfigured()) return fail('O envio de imagens ainda não está configurado.', 503);

    const form = await request.formData().catch(() => null);
    const file = form?.get('file');
    if (!(file instanceof File)) return fail('Escolha a imagem da logo.');
    if (!(PHOTO_TYPES as readonly string[]).includes(file.type)) {
      return fail('Envie a logo em PNG, JPG ou WebP.');
    }
    if (file.size > LOGO_MAX_BYTES) return fail('A logo passa de 2 MB. Envie uma imagem menor.');

    const path = `${formLogoFolder(company.id)}${randomUUID()}.${EXT[file.type]}`;
    await uploadPhoto(path, Buffer.from(await file.arrayBuffer()), file.type);
    const url = (await signedPhotoUrls([path])).get(path) ?? null;
    return NextResponse.json({ path, url });
  } catch (error) {
    if (error instanceof UnauthenticatedError || error instanceof NoActiveOrganizationError) {
      return fail('Entre na sua conta para enviar a logo.', 401);
    }
    if (error instanceof FeatureUnavailableError) return fail(error.message, 403);
    if (error instanceof UserError || error instanceof StorageError) return fail(error.message);
    console.error('[fichas/logo]', error);
    return fail('Não foi possível enviar a logo agora. Tente de novo.', 500);
  }
}
