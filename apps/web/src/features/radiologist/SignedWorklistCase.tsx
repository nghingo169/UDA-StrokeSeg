import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { CornerstoneMaskViewer } from "@/features/shared/WorkspacePrimitives";
import type { LiveStudy } from "@/hooks/useStudies";
import { fetchSignedReport } from "@/services/workspaceApi";

const Thread = lazy(() => import("../shared/ReportCorrespondence").then(m => ({default: m.ReportCorrespondence})));

export function reportDate(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleString("en-GB", {dateStyle:"medium", timeStyle:"short"}) : "Time unavailable";
}

// Display the released wording without applying draft normalization or inference.
function sections(text: string) {
  const fields: Record<string,string> = {Findings:"", Impression:"", Recommendation:"", Technique:""};
  const parts = text.trim().split(/^(Technique|Findings|Impression|Recommendation):[ \t]*/gm);
  fields.Findings = parts[0];
  for(let i=1;i<parts.length;i+=2) fields[parts[i]] = [fields[parts[i]], parts[i+1].trim()].filter(Boolean).join("\n");
  return fields;
}

function PdfPages({url}:{url:string}) {
  const root=useRef<HTMLDivElement>(null);
  const [status,setStatus]=useState("Rendering pages…");
  useEffect(()=>{
    const container=root.current!;
    let disposed=false;
    let task: import("pdfjs-dist").PDFDocumentLoadingTask | undefined;
    async function render() {
      const [pdf,worker]=await Promise.all([import("pdfjs-dist"),import("pdfjs-dist/build/pdf.worker.min.mjs?url")]);
      if(disposed)return;
      pdf.GlobalWorkerOptions.workerSrc=worker.default;
      task=pdf.getDocument({url, isEvalSupported:false});
      const doc=await task.promise;
      for(let i=1;i<=doc.numPages && !disposed;i++){
        const page=await doc.getPage(i);
        if(disposed)return;
        const viewport=page.getViewport({scale:2});
        const canvas=document.createElement("canvas");
        canvas.width=Math.ceil(viewport.width);
        canvas.height=Math.ceil(viewport.height);
        canvas.setAttribute("role","img");
        canvas.setAttribute("aria-label","Signed report page "+i+" of "+doc.numPages);
        await page.render({canvas,viewport}).promise;
        if(disposed)return;
        container.append(canvas);
        page.cleanup();
        setStatus("");
      }
    }
    render().catch(()=>{if(!disposed)setStatus("Preview unavailable. Open the PDF to read or print it.")});
    return ()=>{disposed=true;void task?.destroy();container.replaceChildren()};
  },[url]);
  return <>{status && <p role="status">{status}</p>}<div className="signed-pages" ref={root}/></>;
}

function ExactCopy({study, back}: {study:LiveStudy; back:()=>void}) {
  const [url,setUrl] = useState("");
  const [failed,setFailed] = useState(false);
  const [revision,retry] = useState(0);
  useEffect(() => {
    let active=true, link="";
    setFailed(false);
    if (!study.reportVersion) {setFailed(true);return;}
    fetchSignedReport(study.id,study.reportVersion).then(blob=>{
      if(active) {link=URL.createObjectURL(blob);setUrl(link);}
    }).catch(()=>{if(active)setFailed(true)});
    return ()=>{active=false;if(link)URL.revokeObjectURL(link)};
  },[study.id,study.reportVersion,revision]);
  return <section className="locked-copy" aria-label="Exact signed report">
    <header className="rad-head-actions" data-ui-region="header">
      <button onClick={back}>Back to study</button>
      <span>Exact signed copy, read only · {study.id} · v{study.reportVersion}</span>
      {url && <a className="rad-primary" href={url} download={study.id+"-v"+study.reportVersion+".pdf"}>Export signed PDF</a>}
    </header>
    {failed ? <div className="rad-head-actions"><p role="alert">The signed PDF could not be loaded.</p>
      <button onClick={()=>retry(v=>v+1)}>Retry</button></div> : !url ?
      <p role="status">Loading signed copy…</p> :
      <><PdfPages url={url} /><a href={url} target="_blank" rel="noopener noreferrer">Open PDF to print</a></>}
  </section>;
}

export function LockedReport({study, onBack, backLabel="Back to reports"}: {study:LiveStudy;onBack:()=>void;backLabel?:string}) {
  const [exact,setExact]=useState(false);
  const [pair,setPair]=useState("ADC");
  const [slice,setSlice]=useState<number|null>(null);
  const [depth,setDepth]=useState(study.seriesDepth || 1);
  const [overlay,setOverlay]=useState(study.hasSignedMask);
  const activeSlice=slice ?? Math.floor((depth-1)/2);
  const note=sections(study.clinicalNote || "");
  const lines=note.Findings.split("\n").map(line=>line.replace(/^\s*•\s*/,"")).filter(Boolean);
  const summary=study.reviewGaps;
  useEffect(()=>{window.scrollTo(0,0)},[exact]);
  return <div className="rad-locked-report">
    {exact && <ExactCopy study={study} back={()=>setExact(false)}/>}
    <div hidden={exact}>
      <header className="rad-head-actions" data-ui-region="header">
        <button aria-label={backLabel} onClick={onBack}>‹ {backLabel}</button>
        <button className="rad-primary" disabled={!study.reportVersion} onClick={()=>setExact(true)}>View exact report</button>
      </header>
      <h1>{study.id}</h1>
      <p>Signed and locked{study.reportVersion ? ", version "+study.reportVersion : ""} · {reportDate(study.signed)} · {study.signer}</p>
      <div className="locked-columns">
        <article className="rad-report-comparison" data-comparison={pair}>
          {study.seriesAvailable && study.reportVersion ? <>
            <div className="rad-report-scans">
              <Suspense fallback={<p role="status">Loading MRI series…</p>}>
                <CornerstoneMaskViewer studyId={study.id} signed reportVersion={study.reportVersion}
                  volumeMl={study.volume} side={study.side} territory={study.territory} clusters={study.clusters}
                  tool="Select" showMask={overlay} showHeatmap={false} overlayOpacity={80}
                  layout="triple" activeSequence={0} slice={activeSlice} onSliceChange={setSlice}
                  onDepthChange={setDepth} onMaskChange={()=>{}} onHistoryChange={()=>{}} />
              </Suspense>
            </div>
            <div className="rad-tabs rad-report-sequences" role="group" aria-label="Report MRI comparison">
              {["ADC","FLAIR"].map(m=><button key={m} aria-pressed={pair===m} onClick={()=>setPair(m)}>DWI + {m}</button>)}
              <label>Slice {activeSlice+1}/{depth}<input type="range" min="0" max={depth-1} value={activeSlice} onChange={e=>setSlice(Number(e.target.value))}/></label>
              {study.hasSignedMask && <label><input type="checkbox" checked={overlay} onChange={e=>setOverlay(e.target.checked)}/> Final outline</label>}
            </div>
          </> : <p>Archived MRI comparison unavailable.</p>}
          <h2>Impression</h2><p>{note.Impression || "No separate impression recorded."}</p>
          <h2>Key findings</h2>
          <dl>
            {study.hasSignedMask && study.measurementAvailable && <div><dt>Signed mask</dt><dd>{study.volume.toFixed(2)} mL, {study.clusters} segmented regions</dd></div>}
            {lines.map((line,i)=>{const pos=line.indexOf(":");return <div key={i}>
              <dt>{pos>0 ? line.slice(0,pos) : "Finding"}</dt><dd>{pos>0?line.slice(pos+1).trim():line}</dd>
            </div>})}
          </dl>
          {!lines.length && <p>No separate findings recorded.</p>}
          {note.Recommendation && <><h2>Recommendation</h2><p>{note.Recommendation}</p></>}
          {note.Technique && <><h2>Technique</h2><p>{note.Technique}</p></>}
        </article>
        <aside className="rad-card" data-ui-region="detail">
          <h2>4D completeness</h2>
          <dl>{["Detection","Description","Diagnosis","Decision"].map(k=>
            <div key={k}><dt>{k}</dt><dd>{summary?.[k] ?? "Not checked"}</dd></div>)}</dl>
          <small>Checks documented fields only. Clinical review is required.</small>
          <h2>History</h2>
          <p>Version {study.reportVersion ?? "unknown"} · {reportDate(study.signed)}<br/>{study.correctionReason || "Signed by "+study.signer}</p>
          {study.feedbackCount === null || !study.reportVersion ? <><h2>Physician feedback</h2><p>Messages unavailable for this release.</p></> :
            <Suspense fallback={<p role="status">Loading feedback…</p>}><Thread signer studyId={study.id} version={study.reportVersion}/></Suspense>}
        </aside>
      </div>
    </div>
  </div>;
}

export function SignedWorklistCase(props: {study:LiveStudy;onBack:()=>void}) {
  return <LockedReport {...props} backLabel="Back to worklist"/>;
}
