'use client';

import type * as React from 'react';
import Link from 'next/link';
import {
  BookOpenIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  KeyboardIcon,
  PlusIcon,
  SlidersHorizontalIcon,
} from 'lucide-react';

import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { addDays, type CalendarDate } from '@/lib/time';

export type AgendaViewMode = 'day' | 'week' | 'month';

const MONTHS = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

/** Título do período como no Google Agenda: "outubro de 2026", ou "out – nov de 2026" na virada. */
function periodTitle(
  view: AgendaViewMode,
  anchorDate: CalendarDate,
  weekStartDate: CalendarDate,
): string {
  if (view === 'day') {
    const weekday =
      WEEKDAYS[
        new Date(Date.UTC(anchorDate.year, anchorDate.month - 1, anchorDate.day)).getUTCDay()
      ];
    return `${weekday}, ${anchorDate.day} de ${MONTHS[anchorDate.month - 1]} de ${anchorDate.year}`;
  }
  if (view === 'month') return `${MONTHS[anchorDate.month - 1]} de ${anchorDate.year}`;
  const end = addDays(weekStartDate, 6);
  if (end.month === weekStartDate.month)
    return `${MONTHS[weekStartDate.month - 1]} de ${weekStartDate.year}`;
  const short = (m: number) => MONTHS[m - 1].slice(0, 3);
  return end.year === weekStartDate.year
    ? `${short(weekStartDate.month)} – ${short(end.month)} de ${end.year}`
    : `${short(weekStartDate.month)} de ${weekStartDate.year} – ${short(end.month)} de ${end.year}`;
}

/** Versão curta do título para o celular ("Dom, 15 nov"): cabe numa linha ao lado das setas. */
function periodTitleShort(
  view: AgendaViewMode,
  anchorDate: CalendarDate,
  weekStartDate: CalendarDate,
): string {
  const short = (m: number) => MONTHS[m - 1].slice(0, 3);
  if (view === 'day') {
    const weekday =
      WEEKDAYS[
        new Date(Date.UTC(anchorDate.year, anchorDate.month - 1, anchorDate.day)).getUTCDay()
      ];
    return `${weekday.slice(0, 3)}, ${anchorDate.day} ${short(anchorDate.month)}`;
  }
  if (view === 'month') return `${short(anchorDate.month)} ${anchorDate.year}`;
  const end = addDays(weekStartDate, 6);
  return end.month === weekStartDate.month
    ? `${weekStartDate.day}–${end.day} ${short(end.month)}`
    : `${weekStartDate.day} ${short(weekStartDate.month)} – ${end.day} ${short(end.month)}`;
}

/** O topo do Google Agenda: Hoje, ‹ ›, o período por extenso e a troca de visão à direita. */
export function AgendaToolbar({
  view,
  onViewChange,
  anchorDate,
  weekStartDate,
  onPrev,
  onNext,
  onToday,
  onCreate,
  onOpenFilters,
  activeFilterCount,
  onShowShortcuts,
  googleSlot,
}: {
  view: AgendaViewMode;
  onViewChange: (view: AgendaViewMode) => void;
  anchorDate: CalendarDate;
  weekStartDate: CalendarDate;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  /** Só aparece no celular, onde a coluna com o botão "Criar" fica escondida. */
  onCreate: () => void;
  /** Below lg the filters column is hidden; this opens it as a sheet. */
  onOpenFilters: () => void;
  activeFilterCount: number;
  onShowShortcuts: () => void;
  /** Botão do Google Agenda no computador (no celular ele fica na fila de chips da agenda). */
  googleSlot?: React.ReactNode;
}) {
  const label = { day: 'dia', week: 'semana', month: 'mês' }[view];

  const tutorial = (className?: string) => (
    <Button variant="ghost" size="icon-sm" className={className} asChild>
      <Link href="/agenda/tutorial" aria-label="Como usar a agenda" title="Como usar a agenda">
        <BookOpenIcon className="size-4" />
      </Link>
    </Button>
  );
  const filters = (className?: string) => (
    <Button
      variant="outline"
      size="sm"
      className={cn('relative lg:hidden', className)}
      onClick={onOpenFilters}
      aria-label="Calendário e filtros"
    >
      <SlidersHorizontalIcon className="size-4" />
      <span className="hidden sm:inline">Filtros</span>
      {activeFilterCount > 0 && (
        <span className="bg-system-blue absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full text-[10px] font-semibold text-white">
          {activeFilterCount}
        </span>
      )}
    </Button>
  );

  // No celular são duas linhas: período + atalhos em cima; visão (Dia/Semana/Mês) + Criar embaixo.
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5">
      <div className="flex min-w-0 items-center gap-1 max-sm:w-full sm:gap-2">
        <Button
          variant="outline"
          size="sm"
          className="shrink-0 rounded-full px-3 sm:px-4"
          onClick={onToday}
          title="Hoje (T)"
        >
          Hoje
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          className="shrink-0"
          onClick={onPrev}
          aria-label={`${label} anterior`}
          title="Anterior (←)"
        >
          <ChevronLeftIcon className="size-5" />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          className="shrink-0"
          onClick={onNext}
          aria-label={`Próximo ${label}`}
          title="Próximo (→)"
        >
          <ChevronRightIcon className="size-5" />
        </Button>
        <h2 className="ml-0.5 min-w-0 truncate text-[17px] font-semibold tracking-[-0.02em] first-letter:uppercase sm:ml-1 sm:text-[22px]">
          <span className="sm:hidden">{periodTitleShort(view, anchorDate, weekStartDate)}</span>
          <span className="hidden sm:inline">{periodTitle(view, anchorDate, weekStartDate)}</span>
        </h2>
        <div className="ml-auto flex shrink-0 items-center gap-1 sm:hidden">
          {tutorial()}
          {filters('size-8 px-0')}
        </div>
      </div>

      <div className="flex items-center gap-2 max-sm:w-full">
        {tutorial('max-sm:hidden')}
        <Button
          variant="ghost"
          size="icon-sm"
          className="hidden lg:inline-flex"
          onClick={onShowShortcuts}
          aria-label="Atalhos de teclado"
          title="Atalhos de teclado (?)"
        >
          <KeyboardIcon className="size-4" />
        </Button>
        {filters('max-sm:hidden')}
        {googleSlot && <div className="hidden lg:block">{googleSlot}</div>}
        <Button size="sm" className="shrink-0 max-sm:order-last lg:hidden" onClick={onCreate}>
          <PlusIcon className="size-4" />
          Criar
        </Button>
        <SegmentedControl
          className="max-md:flex-nowrap max-sm:flex-1 max-sm:[&>button]:px-2"
          value={view}
          onValueChange={onViewChange}
          options={[
            { value: 'day', label: 'Dia' },
            { value: 'week', label: 'Semana' },
            { value: 'month', label: 'Mês' },
          ]}
        />
      </div>
    </div>
  );
}
