'use client';

import * as React from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeftIcon, CheckIcon, PencilIcon, PlusIcon, TagIcon, Trash2Icon } from 'lucide-react';
import { toast } from 'sonner';

import { cn } from '@/lib/utils';
import { unwrapResult } from '@/lib/action-result';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  removeServiceCategoryAction,
  saveServiceCategoryAction,
} from '@/server/actions/service-actions';
import type { SerializedService } from '@/lib/serialize';

type Editing = { from: string | null; name: string; serviceIds: Set<string> };

/**
 * Categorias dos serviços: criar (nome + quais serviços entram), renomear, mudar os serviços e
 * remover. Abre direto no formulário de nova categoria quando `startNew` é verdadeiro.
 */
export function ServiceCategoriesDialog({
  open,
  onOpenChange,
  services,
  startNew = false,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  services: SerializedService[];
  startNew?: boolean;
}) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = React.useState<Editing | null>(null);
  const [removing, setRemoving] = React.useState<string | null>(null);

  const categories = React.useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of services) {
      if (s.category) counts.set(s.category, (counts.get(s.category) ?? 0) + 1);
    }
    return [...counts.entries()].sort(([a], [b]) => a.localeCompare(b, 'pt-BR'));
  }, [services]);

  const newCategory = (): Editing => ({ from: null, name: '', serviceIds: new Set() });

  // Cada abertura começa do jeito pedido: na lista ou já criando uma categoria.
  const [wasOpen, setWasOpen] = React.useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setEditing(startNew ? newCategory() : null);
  }

  const done = () => queryClient.invalidateQueries({ queryKey: ['services'] });

  const save = useMutation({
    mutationFn: (value: Editing) =>
      saveServiceCategoryAction({
        from: value.from,
        name: value.name,
        serviceIds: [...value.serviceIds],
      }).then(unwrapResult),
    onSuccess: (saved, value) => {
      toast.success(
        value.from ? `Categoria "${saved.name}" atualizada.` : `Categoria "${saved.name}" criada.`,
      );
      void done();
      setEditing(null);
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const remove = useMutation({
    mutationFn: (name: string) => removeServiceCategoryAction({ name }).then(unwrapResult),
    onSuccess: (_result, name) => {
      toast.success(`Categoria "${name}" removida. Os serviços continuam no catálogo.`);
      void done();
      setRemoving(null);
    },
    onError: (error: Error) => toast.error(error.message),
  });

  function toggle(id: string) {
    setEditing((e) => {
      if (!e) return e;
      const next = new Set(e.serviceIds);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return { ...e, serviceIds: next };
    });
  }

  function submit() {
    if (!editing) return;
    if (!editing.name.trim()) {
      toast.error('Informe o nome da categoria.');
      document.getElementById('category-name')?.focus();
      return;
    }
    if (editing.serviceIds.size === 0) {
      toast.error('Escolha pelo menos um serviço para a categoria.');
      return;
    }
    save.mutate(editing);
  }

  // Ativos primeiro; dentro de cada grupo, por nome.
  const ordered = [...services].sort(
    (a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name, 'pt-BR'),
  );

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="flex max-h-[90dvh] flex-col sm:max-w-lg">
          {editing ? (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  {(categories.length > 0 || editing.from) && (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="-ml-2"
                      aria-label="Voltar para as categorias"
                      onClick={() => setEditing(null)}
                    >
                      <ArrowLeftIcon />
                    </Button>
                  )}
                  {editing.from ? 'Editar categoria' : 'Nova categoria'}
                </DialogTitle>
                <DialogDescription>
                  Dê um nome e marque os serviços que fazem parte dela. A categoria organiza a lista
                  e o link de agendamento.
                </DialogDescription>
              </DialogHeader>
              <div className="flex min-h-0 flex-col gap-3">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="category-name" className="text-[13px] font-medium">
                    Nome da categoria
                  </label>
                  <Input
                    id="category-name"
                    autoFocus
                    maxLength={100}
                    placeholder="Ex.: Facial, Corporal, Consultas"
                    value={editing.name}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        submit();
                      }
                    }}
                  />
                </div>
                <span className="text-[13px] font-medium">
                  Serviços nesta categoria{' '}
                  <span className="text-label-secondary font-normal">
                    ({editing.serviceIds.size} de {services.length})
                  </span>
                </span>
                <ul className="ring-foreground/[0.08] -mx-1 flex min-h-0 flex-col overflow-y-auto rounded-xl ring-1">
                  {ordered.map((service) => {
                    const checked = editing.serviceIds.has(service.id);
                    // Em outra categoria: marcar aqui muda o serviço de categoria.
                    const elsewhere =
                      service.category && service.category !== editing.from
                        ? service.category
                        : null;
                    return (
                      <li
                        key={service.id}
                        className="border-foreground/[0.06] border-b last:border-b-0"
                      >
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={checked}
                          onClick={() => toggle(service.id)}
                          className="hover:bg-foreground/[0.03] flex w-full items-center gap-3 px-3 py-2.5 text-left"
                        >
                          <span
                            className={cn(
                              'flex size-5 shrink-0 items-center justify-center rounded-md ring-1',
                              checked
                                ? 'bg-system-blue ring-system-blue text-white'
                                : 'ring-foreground/25',
                            )}
                          >
                            {checked && <CheckIcon className="size-3.5" />}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[14px]">{service.name}</span>
                            {(elsewhere || !service.active) && (
                              <span className="text-label-secondary block text-[12px]">
                                {[
                                  elsewhere &&
                                    (checked ? `Sai de "${elsewhere}"` : `Hoje em "${elsewhere}"`),
                                  !service.active && 'Inativo',
                                ]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </span>
                            )}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => onOpenChange(false)}>
                  Cancelar
                </Button>
                <Button onClick={submit} disabled={save.isPending}>
                  {save.isPending
                    ? 'Salvando…'
                    : editing.from
                      ? 'Salvar categoria'
                      : 'Criar categoria'}
                </Button>
              </DialogFooter>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>Categorias</DialogTitle>
                <DialogDescription>
                  Agrupe os serviços (Ex.: Facial, Corporal). Remover uma categoria não apaga os
                  serviços.
                </DialogDescription>
              </DialogHeader>
              {categories.length === 0 ? (
                <div className="bg-tile flex flex-col items-center gap-2 rounded-2xl px-4 py-8 text-center">
                  <TagIcon className="text-label-secondary size-6" />
                  <p className="text-label-secondary text-[13px]">Nenhuma categoria ainda.</p>
                </div>
              ) : (
                <ul className="ring-foreground/[0.08] flex min-h-0 flex-col overflow-y-auto rounded-xl ring-1">
                  {categories.map(([name, count]) => (
                    <li
                      key={name}
                      className="border-foreground/[0.06] flex items-center gap-2 border-b py-1.5 pr-1.5 pl-3 last:border-b-0"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] font-medium">{name}</span>
                        <span className="text-label-secondary text-[12px]">
                          {count} {count === 1 ? 'serviço' : 'serviços'}
                        </span>
                      </span>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Editar ${name}`}
                        onClick={() =>
                          setEditing({
                            from: name,
                            name,
                            serviceIds: new Set(
                              services.filter((s) => s.category === name).map((s) => s.id),
                            ),
                          })
                        }
                      >
                        <PencilIcon />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Remover ${name}`}
                        onClick={() => setRemoving(name)}
                      >
                        <Trash2Icon />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
              <DialogFooter>
                <Button onClick={() => setEditing(newCategory())} disabled={services.length === 0}>
                  <PlusIcon /> Nova categoria
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(next) => !next && setRemoving(null)}
        title={`Remover a categoria "${removing ?? ''}"?`}
        description="Os serviços dela continuam no catálogo, só ficam sem categoria."
        confirmLabel="Remover categoria"
        destructive
        onConfirm={() => removing && remove.mutate(removing)}
      />
    </>
  );
}
