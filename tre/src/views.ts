import { lazy, type ComponentType } from 'react';
import type { ViewId } from './nav';
import type { TreUser } from './hooks/useAuth';

export interface ViewProps {
  user: TreUser;
  param?: string;
  navigate: (view: ViewId, param?: string) => void;
}

type Loader = () => Promise<{ default: ComponentType<ViewProps> }>;

const loaders: Record<ViewId, Loader> = {
  home: () => import('./features/home/HomeView'),
  classes: () => import('./features/lessons/LessonsView'),
  register: () => import('./features/register/RegisterView'),
  rectification: () => import('./features/rectification/RectificationView'),
  consulta: () => import('./features/students/ConsultaView'),
  applications: () => import('./features/applications/ApplicationsView'),
  ranking: () => import('./features/ranking/RankingView'),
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
