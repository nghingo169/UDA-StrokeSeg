import React, { lazy, Suspense } from "react";
import ReactDOM from "react-dom/client";
import "./styles/design-tokens.css";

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

const Page = lazy(async () => {
  const [workspace] = await Promise.all([import("./App"), import("./index.css")]);
  return workspace;
});

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Suspense fallback={null}>
      <Page />
    </Suspense>
  </React.StrictMode>,
);
