import { useLayoutEffect, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { createBrowserRouter, createRoutesFromElements, RouterProvider, useLocation } from 'react-router-dom';
import { consoleApi } from './api/client.ts';

/** Cancel only page GETs, never an in-flight save or authentication operation. */
export function PageRequestBoundary({ children }: { children: ReactNode }) {
  const location = useLocation();
  useLayoutEffect(() => () => consoleApi.cancelPageRequests(), [location.pathname, location.search]);
  return children;
}

/** Reuse every existing Route and guard; change only the routing engine. */
export function ExistingRouteTreeProvider({ children }: { children: ReactElement<{ children: ReactNode }> }) {
  const [router] = useState(() => createBrowserRouter(createRoutesFromElements(children.props.children)));
  return <RouterProvider router={router} />;
}
