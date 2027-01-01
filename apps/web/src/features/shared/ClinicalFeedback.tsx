import {forwardRef, type ReactNode} from "react";
import {Icon} from "./WorkspacePrimitives";

export const DetailPanel=forwardRef<HTMLElement,{label:string;className:string;children:ReactNode}>(
 function DetailPanel({label,className,children},ref){
 return <aside ref={ref} aria-label={label} data-ui-region="panel" className={className}>{children}</aside>;
 }
);
export const Toast=forwardRef<HTMLParagraphElement,{children:string;className:string}>(
 function Toast({children,className},ref){
 return <p ref={ref} role="status" className={className}>{children}</p>;
 }
);
export function Stepper({steps}:{steps:{name:string;current:boolean;done:boolean}[]}){
 return <ol>{steps.map(({name,current,done})=>
 <li key={name} aria-current={current?"step":undefined} data-done={done}>
  <span className="desk-step" aria-label={done?"Completed":undefined}>{done&&<Icon name="check" size={14}/>}</span>
  {name}{current&&<small>Current</small>}
 </li>)}</ol>;
}

export function PageHeader({tag,title,description,children,titleAction,className}:{tag:string;title:string;description:ReactNode;children?:ReactNode;titleAction?:ReactNode;className?:string}){
 return <header className={`rad-page-head ${className ?? ""}`} data-ui-region="header">
  <div className="rad-page-heading">
   <p className="rad-shift-context">{tag}</p>
   <div className="rad-page-title-row">
    <h1>{title}</h1>
    {titleAction&&<div className="rad-head-actions">{titleAction}</div>}
   </div>
   <p>{description}</p>
  </div>
  {children&&<div className="rad-head-actions">{children}</div>}
 </header>
}
export function PersonRow({name,detail,initials,className}:{name:string;detail?:string;initials:string;className:string}){
 return <div className={className}>
  <span className="rad-avatar">{initials}</span>
  <div><strong>{name}</strong><small>{detail}</small></div>
 </div>
}
export function Timeline({title,children}:{title:string;children:ReactNode}){
 return <section aria-label={title}><h2>{title}</h2>{children}</section>
}

export function ErrorState({message,retry,label="Retry"}:{message:ReactNode;retry:()=>void;label?:string}){
  return <div role="alert" className="workspace-error">
    <p>{message}</p>
    <button type="button" onClick={retry}>{label}</button>
  </div>
}
