import { lazy, type ComponentType } from 'react';
import type { ViewId } from './nav';
import type { CfoUser } from './services/sheets';

export interface ViewProps {
  user: CfoUser;
  param?: string;
  navigate: (view: ViewId, param?: string) => void;
}

type Loader = () => Promise<{ default: ComponentType<ViewProps> }>;

const loaders: Record<ViewId, Loader> = {
  home: () => import('./features/home/HomeView'),
  classes: () => import('./features/lessons/LessonsView'),
  reports: () => import('./features/report/ReportView'),
  history: () => import('./features/history/HistoryView'),
  correction: () => import('./features/correction/CorrectionView'),
  manual_prof: () => import('./features/manual/ManualView'),
  consulta: () => import('./features/students/ConsultaView'),
};

export const VIEWS = Object.fromEntries(Object.entries(loaders).map(([id, load]) => [id, lazy(load)])) as Record<ViewId, ReturnType<typeof lazy<ComponentType<ViewProps>>>>;

const started = new Set<ViewId>();
export function prefetchView(id: ViewId) {
  if (started.has(id)) return;
  started.add(id);
  loaders[id]().catch(() => started.delete(id));
}

export function prefetchAllViews() {
  (Object.keys(loaders) as ViewId[]).forEach(prefetchView);
}
