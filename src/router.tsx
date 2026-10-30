import { useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { createBrowserRouter, createRoutesFromElements, RouterProvider } from 'react-router-dom';

/** Reuse every existing Route and guard; change only the routing engine. */
export function ExistingRouteTreeProvider({ children }: { children: ReactElement<{ children: ReactNode }> }) {
  const [router] = useState(() => createBrowserRouter(createRoutesFromElements(children.props.children)));
  return <RouterProvider router={router} />;
}
