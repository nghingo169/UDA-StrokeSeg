import React, { Suspense } from "react";
import ReactDOM from "react-dom/client";
import "./styles/design-tokens.css";
import "./index.css";
import Page from "./App";
import { LoadingScreen } from "./features/shared/LoadingScreen";

const url = new URL(window.location.href);
const route = url.pathname.replace(/\/$/, "");
if (route === "/login" || route === "/landing") {
  url.pathname = "/";
  if (route === "/login") url.hash = "sign-in";
  window.history.replaceState(window.history.state, "", url);
}
if (url.pathname === "/" && url.hash === "#overview") {
  url.hash = "";
  window.history.replaceState(window.history.state, "", url);
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Suspense fallback={<LoadingScreen message="Loading workspace…" />}>
      <Page />
    </Suspense>
  </React.StrictMode>,
);
