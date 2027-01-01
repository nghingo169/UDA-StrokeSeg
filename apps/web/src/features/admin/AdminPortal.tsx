import { ErrorState } from "../shared/ClinicalFeedback";
import { AppShell } from "../shared/AppShell";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { navByRole } from "../../config/workspace";
import { initialPage, savePage } from "../../services/workspaceApi";
import { useWorkspaceMotion } from "../../hooks/useWorkspaceMotion";
import { AdminRefresh } from "./Actions";
import { Icon } from "../shared/WorkspacePrimitives";
import { empty, loadAdmin, type Data, type Page, type Props } from "./data";
import "./admin.css";

const screens = {
  Home: lazy(() => import("./Overview").then((module) => ({ default: module.Home }))),
  "Ops dashboard": lazy(() => import("./Overview").then((module) => ({ default: module.Operations }))),
  Accounts: lazy(() => import("./Records").then((module) => ({ default: module.Accounts }))),
  "Model versions": lazy(() => import("./Infrastructure").then((module) => ({ default: module.Models }))),
  "Quarantine & backups": lazy(() => import("./Infrastructure").then((module) => ({ default: module.Quarantine }))),
  "Audit log": lazy(() => import("./Records").then((module) => ({ default: module.Audit }))),
  "My schedule": lazy(() => import("./Schedule").then((module) => ({ default: module.Schedule }))),
};
export function AdminPortal({
  name,
  initials,
  logout,
  notify,

  settings,
}: {
  name: string;
  initials: string;
  logout: () => void;
  notify: (message: string) => void;
  settings?: React.ReactNode;
}) {
  const [route, setRoute] = useState<{ page: Page; item?: string }>(() => ({ page: initialPage(Object.keys(screens) as Page[]) }));
  const [data, setData] = useState<Data>();
  const [revision, retry] = useState(0);
  const [account, showAccount] = useState(false);
  const main = useRef<HTMLElement>(null);
  useWorkspaceMotion(main, route.page, ".it-body, .it-side");
  useEffect(() => {
    let current = true;
    loadAdmin()
      .then((d) => {
        if (current) setData(d);
      })
      .catch((e) => {
        if (current)
          setData({ ...empty, errors: [e instanceof Error ? e.message : "System data"] });
      });
    return () => {
      current = false;
    };
  }, [revision]);
  const go: Props["go"] = (page, item) => {
    showAccount(false);
    setRoute({ page, item });
    savePage(page);
    window.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  };
  const d = data ?? empty;
  const View = screens[route.page];
  return (
    <AppShell role="IT administrator" name={name} initials={initials} logout={logout} settings={()=>settings?showAccount(true):notify("Settings are managed through your hospital account.")}
 items={navByRole.it.map(({label,icon})=>({label,icon:<Icon name={icon}/>,active:!account&&label===route.page,open:()=>go(label as Page),count:(label==="Accounts"?d.accounts.filter(a=>a.status==="Missing a role").length:label==="Quarantine & backups"?d.held.length:0)||null}))} help={()=>notify("Contact your hospital IT service desk for help.")} context={<>
          <button
            onClick={() => {
              setData(undefined);
              retry(revision + 1);
            }}
          >
            <Icon name="refresh" />
            Refresh data
          </button>
          {!!d.failed && (
            <div className="rad-shift">
              <strong>{d.failed} failed jobs to check</strong>
              <p>{d.jobs.length ? "Latest failure " + d.jobs[0].time : "Review operations"}</p>
              <button className="rad-primary" onClick={() => go("Ops dashboard")}>
                Open
              </button>
            </div>
          )}
          </>}> <div className="it-portal">
      <main id="main-content" ref={main} tabIndex={-1}>
        {account ? (
          <section className="it-body dark-glass">{settings}</section>
        ) : !data ? (
          <p role="status">Loading system data…</p>
        ) : (
          <>
            {!!d.errors.length && (
              <ErrorState message={d.errors.join(", ")+" unavailable"} retry={()=>{setData(undefined);retry(revision+1)}}/>
            )}
            {!d.errors.length && (
              <AdminRefresh.Provider
                value={(msg) => {
                  notify(msg);
                  retry((v) => v + 1);
                }}
              >
                <Suspense fallback={<p role="status">Loading {route.page.toLowerCase()}…</p>}>
                  <View key={route.page} data={d} name={name} go={go} item={route.item} />
                </Suspense>
              </AdminRefresh.Provider>
            )}
          </>
        )}
      </main>
    </div></AppShell>
  );
}
