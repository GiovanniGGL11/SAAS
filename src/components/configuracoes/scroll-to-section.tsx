'use client';

import * as React from 'react';

/**
 * Leva até a seção `id` quando a página abre com `?ver=<id>` (um atalho de outra tela). Não usa
 * `#id` porque o Clerk desta página usa o hash para a própria navegação.
 */
export function ScrollToSection({ id }: { id: string }) {
  React.useEffect(() => {
    if (new URLSearchParams(window.location.search).get('ver') !== id) return;
    const go = () =>
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    go();
    // Os cartões de cima carregam dados e crescem depois; ajusta mais uma vez.
    const timer = window.setTimeout(go, 700);
    return () => window.clearTimeout(timer);
  }, [id]);
  return null;
}
