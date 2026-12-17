/* Rutas con división de código: cada pantalla se carga al visitarla. */
import { createBrowserRouter } from "react-router";
import { RequireSession, RootError, Shell } from "./Shell.js";

export const router = createBrowserRouter([
  {
    path: "/",
    errorElement: <RootError />,
    children: [
      { index: true, lazy: () => import("../pages/EntryPage.js").then((m) => ({ Component: m.EntryPage })) },
      {
        element: <RequireSession />,
        children: [
          {
            element: <Shell />,
            children: [
              { path: "expedientes", lazy: () => import("../pages/CasesPage.js").then((m) => ({ Component: m.CasesPage })) },
              { path: "expedientes/nuevo", lazy: () => import("../pages/NewCasePage.js").then((m) => ({ Component: m.NewCasePage })) },
              { path: "expedientes/:id", lazy: () => import("../pages/CaseDetailPage.js").then((m) => ({ Component: m.CaseDetailPage })) },
              { path: "auditoria", lazy: () => import("../pages/AuditPage.js").then((m) => ({ Component: m.AuditPage })) },
            ],
          },
        ],
      },
      { path: "*", lazy: () => import("../pages/NotFoundPage.js").then((m) => ({ Component: m.NotFoundPage })) },
    ],
  },
]);
