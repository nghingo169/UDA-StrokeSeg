import { useLayoutEffect, useRef, type ReactNode } from "react";
// Admin and governance also open this modal before Consultation loads.
import "../consultation/panel.css";

/** Native modal isolation keeps keyboard navigation and Escape browser-managed. */
export function Dialog({title,close,children,busy=false,variant="panel"}:{
  title:string;
  busy?:boolean;
  variant?:"panel"|"navigation";
  close:()=>void;
  children:ReactNode;
}) {
  const ref=useRef<HTMLDialogElement>(null);
  useLayoutEffect(()=>{
    const dialog=ref.current!;
    const trigger=document.activeElement;
    dialog.showModal();
    function trap(e: KeyboardEvent) {
      if (e.key !== "Tab") return;
      const stops = Array.from(dialog.querySelectorAll<HTMLElement>("button:enabled, input:enabled, select:enabled, textarea:enabled, a[href], [tabindex]"))
        .filter(el=>el.tabIndex>=0 && el.getClientRects().length && getComputedStyle(el).visibility==="visible");
      const edge=e.shiftKey?stops[0]:stops[stops.length-1];
      if(!edge||document.activeElement===edge){
        e.preventDefault();
        (e.shiftKey?stops[stops.length-1]:stops[0])?.focus();
      }
    }
    dialog.addEventListener("keydown",trap);
    return ()=>{
      dialog.removeEventListener("keydown",trap);
      dialog.close();
      if(trigger instanceof HTMLElement && trigger.isConnected)trigger.focus({preventScroll:true});
    };
  },[]);
  return <dialog ref={ref} className={variant==="navigation"?"workspace-nav-drawer":"cx-panel-dialog"} data-ui-region="dialog" aria-label={title} onCancel={event=>{if(busy)event.preventDefault();else close()}}>
    <h2>{title}</h2>
    {children}
  </dialog>;
}
