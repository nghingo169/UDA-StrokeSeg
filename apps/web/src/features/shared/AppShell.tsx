import {useEffect,useState,useRef, type ReactNode, type Ref} from "react";
import {Dialog} from "./Dialog";
import mark from "./strokeseg-mark.svg";
import { Icon } from "./WorkspacePrimitives";
import "../radiologist/radiologist-portal.css";

type Item = {
  label: string;
  icon: ReactNode;
  count?: number | null;
  active: boolean;
  open: () => void;
};
type Props = {
  role: string;
  items: Item[];
  name?: string | null;
  initials?: string;
  settings: () => void;
  help: () => void;
  logout: () => void;
  navRef?: Ref<HTMLElement>;
  context: ReactNode;
  children: ReactNode;
  className?: string;
};
export function AppShell({
  role,
  items,
  name,
  initials,
  settings,
  help,
  logout,
  navRef,
  context,
  children,
  className = "",
}: Props) {
  const [compact,setCompact]=useState(()=>window.matchMedia("(max-width: 1024px)").matches);
  const [expanded,setExpanded]=useState(false);
  const shell=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const media=window.matchMedia("(max-width: 1024px)");
    const resize=()=>{setCompact(media.matches);setExpanded(false)};
    media.addEventListener("change",resize);
    return ()=>media.removeEventListener("change",resize);
  },[]);
  useEffect(()=>{
    const root=shell.current;
    if(!root)return;
    const watched=new Set<HTMLElement>();
    const update=(el:HTMLElement)=>{
      const remaining=el.scrollWidth-el.clientWidth-el.scrollLeft;
      el.toggleAttribute("data-more-right",remaining>1);
    };
    const observer=new ResizeObserver(()=>watched.forEach(update));
    function sync(){
      observer.disconnect();
      watched.forEach(el=>{if(!root?.contains(el))watched.delete(el)});
      root?.querySelectorAll<HTMLElement>(".week-scroll,.clinical-table,.hd-table,.hd-scroll,.ph-table,.ph-week,.it-scroll,.rad-table-scroll").forEach(el=>{
        watched.add(el);observer.observe(el);
        if(el.firstElementChild)observer.observe(el.firstElementChild);
        update(el)
      })
    }
    const scroll=(event:Event)=>{if(event.target instanceof HTMLElement&&watched.has(event.target))update(event.target)};
    const mutation=new MutationObserver(sync);
    mutation.observe(root,{childList:true,subtree:true});
    root.addEventListener("scroll",scroll,true);
    sync();
    return ()=>{observer.disconnect();mutation.disconnect();root.removeEventListener("scroll",scroll,true)};
  },[]);
  const close=()=>setExpanded(false);
  const sidebar=(
      <aside onClick={(e)=>{if(compact&&e.target instanceof Element&&e.target.closest("button"))close()}} data-ui-region="sidebar" className="rad-nav" aria-label={role + " navigation"}>
        {compact?<button type="button" onClick={close} aria-label="Close navigation"><Icon name="x"/>Close</button>:<div className="rad-brand">
          <img src={mark} alt="" width="27" height="27" />
          UDA-StrokeSeg
        </div>}
        <nav ref={navRef} aria-label={role + " screens"}>
          {items.map(({ label, icon, count, active, open }) => (
            <button type="button"
              key={label}
              className={active ? "active" : ""}
              aria-current={active ? "page" : undefined}
              onClick={open}
            >
              {icon}
              <span className="rad-nav-label">{label}</span>
              {count != null && <span className="rad-nav-count">{count}</span>}
            </button>
          ))}
        </nav>
        <div className="rad-nav-bottom">
          {context}
          <button onClick={settings}>
            <Icon name="settings" />
            Settings
          </button>
          <button onClick={help}>
            <Icon name="alert" />
            Help &amp; support
          </button>
          <div className="rad-user">
            <span className="rad-avatar">{initials}</span>
            <span>
              <strong>{name}</strong>
              <small>{role}</small>
            </span>
            <button aria-label="Sign out" onClick={logout}>
              <Icon name="logout" />
            </button>
          </div>
        </div>
      </aside>
  );
  return (
    <div ref={shell} className={"radiologist-portal " + className}>
      {compact?<header className="workspace-topbar">
        <button type="button" aria-label="Open navigation" aria-expanded={expanded} aria-haspopup="dialog" onClick={()=>setExpanded(true)}><Icon name="menu"/></button>
        <img src={mark} alt="" width="27" height="27"/>
        <strong>UDA-StrokeSeg</strong>
        {expanded&&<Dialog title={role+" navigation"} close={close} variant="navigation">{sidebar}</Dialog>}
      </header>:sidebar}
      {children}
    </div>
  );
}
