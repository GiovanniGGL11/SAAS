'use client';

import { useAuth } from '@clerk/nextjs';
import { PackagePlans } from '@/components/servicos/package-plans';
import { UpgradeCard } from '@/components/assinatura/upgrade-card';
import type { UpgradeOffer } from '@/lib/billing/upgrade';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ConciergeBellIcon, PlusIcon, TagIcon } from 'lucide-react';
import { toast } from 'sonner';

import { unwrapResult } from '@/lib/action-result';
import { optimisticPatchItem } from '@/lib/query-cache';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { EmptyState } from '@/components/ui/empty-state';
import { MobileList, MobileListItem } from '@/components/layout/mobile-list';
import { cn } from '@/lib/utils';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { HowToButton } from '@/components/tutorial/tutorial-kit';
import { PageHeader, Surface } from '@/components/layout/page';
import { ListToolbar, SearchField, matchesSearch } from '@/components/layout/list-controls';
import { ServiceDrawer } from '@/components/servicos/service-drawer';
import { ServiceCategoriesDialog } from '@/components/servicos/service-categories-dialog';
import { listServicesAction, setServiceActiveAction } from '@/server/actions/service-actions';
import { formatCurrencyBRL } from '@/lib/serialize';
import type { SerializedService } from '@/lib/serialize';

const ALL = '__all__';

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours}h ${rest}min` : `${hours}h`;
}

export type ServicesTab = 'services' | 'packages' | 'subscriptions';

const TAB_PARAM: Record<ServicesTab, string | null> = {
  services: null,
  packages: 'pacotes',
  subscriptions: 'assinaturas',
};

export function ServiceList({
  initialServices,
  initialTab = 'services',
  packagesOffer = null,
}: {
  initialServices: SerializedService[];
  initialTab?: ServicesTab;
  /** Pacotes e assinaturas fora do plano: mostra a oferta de upgrade nessas abas. */
  packagesOffer?: UpgradeOffer | null;
}) {
  const isAdmin = useAuth().orgRole === 'org:admin';
  const queryClient = useQueryClient();
  const [tab, setTab] = React.useState<ServicesTab>(initialTab);

  function changeTab(next: ServicesTab) {
    setTab(next);
    // A aba fica no endereço (?aba=assinaturas): dá para voltar direto e mandar o link.
    const url = new URL(window.location.href);
    const param = TAB_PARAM[next];
    if (param) url.searchParams.set('aba', param);
    else url.searchParams.delete('aba');
    window.history.replaceState(window.history.state, '', url);
  }
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [editingService, setEditingService] = React.useState<SerializedService | null>(null);
  const [search, setSearch] = React.useState('');
  const [filter, setFilter] = React.useState<'active' | 'inactive' | 'all'>('active');
  const [category, setCategory] = React.useState<string>(ALL);
  const [categoriesOpen, setCategoriesOpen] = React.useState<false | 'list' | 'new'>(false);

  const { data: services } = useQuery({
    queryKey: ['services'],
    queryFn: listServicesAction,
    initialData: initialServices,
  });

  const toggleActive = useMutation({
    mutationFn: (input: { id: string; active: boolean }) =>
      setServiceActiveAction(input).then(unwrapResult),
    onMutate: async ({ id, active }) => ({
      rollback: await optimisticPatchItem<SerializedService>(queryClient, ['services'], id, {
        active,
      }),
    }),
    onError: (error: Error, _input, context) => {
      context?.rollback();
      toast.error(error.message || 'Não foi possível atualizar.');
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['services'] }),
  });

  function openCreate() {
    setEditingService(null);
    setDrawerOpen(true);
  }

  function openEdit(service: SerializedService) {
    setEditingService(service);
    setDrawerOpen(true);
  }

  const categories = Array.from(
    new Set(services.map((service) => service.category).filter((c): c is string => Boolean(c))),
  ).sort((a, b) => a.localeCompare(b, 'pt-BR'));

  const filtered = services.filter((service) => {
    if (filter === 'active' && !service.active) return false;
    if (filter === 'inactive' && service.active) return false;
    if (category !== ALL && service.category !== category) return false;
    return matchesSearch(search, service.name, service.category);
  });
  const activeCount = services.filter((service) => service.active).length;

  const tabs = (
    <SegmentedControl
      value={tab}
      onValueChange={changeTab}
      options={[
        { value: 'services', label: 'Serviços' },
        { value: 'packages', label: 'Pacotes' },
        { value: 'subscriptions', label: 'Assinaturas' },
      ]}
    />
  );

  if (tab !== 'services') {
    const subscriptions = tab === 'subscriptions';
    return (
      <div className="flex flex-col gap-5">
        <PageHeader
          title={subscriptions ? 'Assinaturas' : 'Pacotes'}
          description={
            subscriptions
              ? 'Serviços recorrentes: o cliente paga todo mês e tem sessões por mês.'
              : 'Várias sessões de um serviço, vendidas de uma vez.'
          }
          actions={
            <HowToButton href={`/servicos/tutorial#${subscriptions ? 'assinaturas' : 'pacotes'}`} />
          }
        />
        {tabs}
        {packagesOffer ? (
          <UpgradeCard offer={packagesOffer} />
        ) : (
          <PackagePlans
            key={tab}
            kind={subscriptions ? 'subscription' : 'package'}
            services={services}
            isAdmin={isAdmin}
          />
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Serviços"
        description={`${activeCount} ${activeCount === 1 ? 'serviço ativo' : 'serviços ativos'} no catálogo.`}
        actions={
          <>
            <HowToButton href="/servicos/tutorial" />
            <Button variant="outline" onClick={() => setCategoriesOpen('list')}>
              <TagIcon className="size-4" />
              Categorias
            </Button>
            <Button onClick={openCreate}>
              <PlusIcon className="size-4" />
              Novo serviço
            </Button>
          </>
        }
      />
      {tabs}

      <ListToolbar>
        <SearchField
          value={search}
          onChange={setSearch}
          placeholder="Buscar serviço ou categoria"
        />
        <SegmentedControl
          value={filter}
          onValueChange={setFilter}
          options={[
            { value: 'active', label: 'Ativos' },
            { value: 'inactive', label: 'Inativos' },
            { value: 'all', label: 'Todos' },
          ]}
        />
      </ListToolbar>

      {services.length > 0 && (
        <div className="-mx-4 -mt-1 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
          {(categories.length > 0 ? [ALL, ...categories] : []).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setCategory(value)}
              className={cn(
                'shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-medium whitespace-nowrap transition-colors',
                category === value
                  ? 'bg-foreground text-background'
                  : 'bg-foreground/[0.06] text-foreground/80 hover:bg-foreground/10',
              )}
            >
              {value === ALL ? 'Todas as categorias' : value}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setCategoriesOpen('new')}
            className="text-system-blue border-system-blue/40 hover:bg-system-blue/[0.06] flex shrink-0 items-center gap-1 rounded-full border border-dashed px-3.5 py-1.5 text-[13px] font-medium whitespace-nowrap transition-colors"
          >
            <PlusIcon className="size-3.5" />
            {categories.length > 0 ? 'Nova categoria' : 'Criar categoria'}
          </button>
        </div>
      )}

      <Surface>
        {filtered.length === 0 ? (
          <EmptyState
            icon={ConciergeBellIcon}
            title={
              services.length === 0 ? 'Nenhum serviço cadastrado' : 'Nenhum serviço encontrado'
            }
            description={
              services.length === 0
                ? 'Cadastre os serviços que sua empresa oferece.'
                : 'Ajuste a busca ou os filtros.'
            }
          />
        ) : (
          <>
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Serviço</TableHead>
                    <TableHead>Categoria</TableHead>
                    <TableHead>Duração</TableHead>
                    <TableHead>Preço</TableHead>
                    <TableHead>Ativo</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((service) => (
                    <TableRow
                      key={service.id}
                      className="cursor-pointer"
                      onClick={() => openEdit(service)}
                    >
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <span
                            className="flex size-8 shrink-0 items-center justify-center rounded-[9px] text-white"
                            style={{ backgroundColor: service.color }}
                          >
                            <ConciergeBellIcon className="size-4" />
                          </span>
                          <span className="font-medium">{service.name}</span>
                          {!service.active && <Badge variant="outline">Inativo</Badge>}
                        </div>
                      </TableCell>
                      <TableCell className="text-label-secondary">
                        {service.category || '—'}
                      </TableCell>
                      <TableCell className="text-label-secondary tabular-nums">
                        {formatDuration(service.durationMinutes)}
                      </TableCell>
                      <TableCell className="font-medium tabular-nums">
                        {formatCurrencyBRL(service.price)}
                      </TableCell>
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        <Switch
                          checked={service.active}
                          onCheckedChange={(checked: boolean) =>
                            toggleActive.mutate({ id: service.id, active: checked })
                          }
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <MobileList>
              {filtered.map((service) => (
                <MobileListItem
                  key={service.id}
                  onClick={() => openEdit(service)}
                  leading={
                    <span
                      className="flex size-10 shrink-0 items-center justify-center rounded-[11px] text-white"
                      style={{ backgroundColor: service.color }}
                    >
                      <ConciergeBellIcon className="size-4" />
                    </span>
                  }
                  title={
                    <>
                      <span className="truncate">{service.name}</span>
                      {!service.active && <Badge variant="outline">Inativo</Badge>}
                    </>
                  }
                  subtitle={[service.category, formatDuration(service.durationMinutes)]
                    .filter(Boolean)
                    .join(' · ')}
                  trailing={
                    <span className="text-[15px] font-semibold tabular-nums">
                      {formatCurrencyBRL(service.price)}
                    </span>
                  }
                />
              ))}
            </MobileList>
          </>
        )}
      </Surface>

      <ServiceDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        service={editingService}
        categories={categories}
      />
      <ServiceCategoriesDialog
        open={categoriesOpen !== false}
        onOpenChange={(next) => !next && setCategoriesOpen(false)}
        startNew={categoriesOpen === 'new'}
        services={services}
      />
    </div>
  );
}
