import { createBrowserRouter } from "react-router";
import { Landing, Generate, Verify, About } from "./pages";
import { Layout } from "./components";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: Layout,
    children: [
      { index: true, Component: Landing },
      { path: "generate", Component: Generate },
      { path: "verify", Component: Verify },
      { path: "about", Component: About },
    ],
  },
]);