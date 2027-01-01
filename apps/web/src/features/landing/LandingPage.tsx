import { useRef, type ReactNode } from "react";
import { LoginCard } from "../auth/LoginPage";
import strokeSegMark from "../shared/strokeseg-mark.svg";
import { useLandingMotion } from "./landingMotion";
import spotlightImage from "./mri-spotlight.png";
import "./LandingPage.css";

const navigation = [
  ["workflow", "Workflow"], ["adaptation", "Adaptation"], ["roles", "Roles"],
  ["safety", "Safety"], ["faq", "FAQ"],
];

const workflow = [
  ["01 - Draft", "Start from an outline", "With PACS intake configured, incoming MRI studies enter the worklist. The model drafts a lesion mask, measurements and a suggested diagnosis."],
  ["02 - Review", "Stay in control", "Open the assigned study, check DWI, ADC and FLAIR, edit the mask and refine the conclusion."],
  ["03 - Release", "Sign and share", "Sign-off locks the report. The stroke physician reads the signed result and records the treatment plan."],
];

const roles = [
  ["Radiologist", "Opens assigned studies, edits lesion masks and signs reports."],
  ["Stroke physician", "Reads signed reports and records the clinical assessment and treatment plan."],
  ["Head of Department", "Monitors operations, reassigns cases and approves model releases on clinical grounds."],
  ["IT administrator", "Manages service health, staff accounts and technical approval of model releases."],
];

const safeguards = [
  ["Sign-off is final", "Signing locks the released report. Corrections require a new report version."],
  ["Unsigned exports", "Unsigned exports require a DRAFT watermark. PDF export requires deployment support."],
  ["Two approvals", "Model release requires clinical approval from the Head of Department and technical approval from IT."],
  ["180-second limit", "Clinical deployments must route cases to manual reading when inference exceeds 180 seconds."],
];

const integrations = [
  ["PACS and DICOMweb", "Hospital imaging intake requires a configured PACS connection."],
  ["HRM sign-in", "Hospital account sign-in and password recovery require configured identity endpoints."],
  ["Audit trail", "Trace who signed the report and which model and mask versions were used."],
];

const questions = [
  ["Does the model make the diagnosis?", "The model provides a suggested diagnosis. The radiologist reviews the images and signs the final result."],
  ["Does an empty mask rule out stroke?", "No. Review the source images even when the model returns an empty mask."],
  ["Who can access the workspace?", "Authorized hospital staff. Your assigned role determines which studies and actions you can access."],
];

function Chevron() {
  return <svg className="landing-chevron" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m3 6 5 5 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function CardGrid({ items, columns }: { items: string[][]; columns: 3 | 4 }) {
  return (
    <div className="landing-grid" data-columns={columns}>
      {items.map(([title, copy]) => (
        <article className="landing-card" key={title}>
          <h3>{title}</h3>
          <p>{copy}</p>
        </article>
      ))}
    </div>
  );
}

export default function LandingPage({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const storyHeading = useRef<HTMLHeadingElement>(null);
  const motion = useLandingMotion(root);
  const privacyUrl = String(import.meta.env.VITE_PRIVACY_POLICY_URL || "").trim();

  return (
    <div className="landing" ref={root} id="top">
      <svg className="landing-art-filters" width="0" height="0" aria-hidden="true" focusable="false">
        <defs>
          <filter id="landing-mri-cool" colorInterpolationFilters="sRGB">
            <feColorMatrix type="matrix" values="
              .18 .59 .06 0 0
              .20 .68 .07 0 0
              .21 .72 .07 0 0
              0 0 0 1 0" />
          </filter>
        </defs>
      </svg>
      <a className="landing-skip" href="#sign-in">Skip to sign-in</a>
      <header className="landing-header landing-shell">
        <a className="landing-wordmark" href="#top">
          <img src={strokeSegMark} alt="" width="36" height="36" />
          UDA-StrokeSeg
        </a>
        <nav aria-label="Page sections">
          {navigation.map(([id, label]) => <a key={id} href={"#" + id}>{label}</a>)}
        </nav>
      </header>

      <main aria-labelledby="landing-title">
        <section className="landing-hero landing-shell">
          <div className="landing-scene" aria-hidden="true">
            <img data-parallax src={spotlightImage} alt="" width="1536" height="1024" fetchPriority="high" />
          </div>
          <div className="landing-content" data-hero>
            <h1 id="landing-title">AI-based diagnostic <span>stroke support system</span></h1>
            <p>Review DWI, ADC and FLAIR alongside suggested lesion outlines and measurements. Refine the findings and sign the report in one workspace.</p>
            <button className="landing-primary landing-watch" type="button" onClick={() => {
              if (storyHeading.current) motion.current.scroll(storyHeading.current);
            }}>
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true"><path d="M9 3v11m-5-5 5 5 5-5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
              Watch the story
            </button>
          </div>
          <LoginCard>{children}</LoginCard>
        </section>

        <div className="landing-shell landing-sections">
          <section id="workflow" aria-labelledby="workflow-title">
            <h2 id="workflow-title" ref={storyHeading} tabIndex={-1}>From MRI to signed report</h2>
            <p className="landing-intro">Follow the study from intake through review and release.</p>
            <ol className="workflow-grid landing-grid" data-columns="3">
              {workflow.map(([step, title, copy]) => (
                <li className="landing-card workflow-card" key={step}>
                  <span className="workflow-step">{step}</span>
                  <h3>{title}</h3>
                  <p>{copy}</p>
                </li>
              ))}
            </ol>
          </section>

          <section id="adaptation" aria-labelledby="adaptation-title">
            <h2 id="adaptation-title">Adapted for multi-center MRI</h2>
            <div className="adaptation-layout">
              <p>Scanner vendor, field strength and slice thickness can differ across hospitals. UDA-StrokeSeg uses unsupervised domain adaptation to draft lesion outlines across sites. The radiologist checks each outline against the source images.</p>
              <figure className="landing-lesion" data-reveal>
                <svg viewBox="0 0 250 152" role="img" aria-label="Schematic axial brain view with a dashed lesion outline">
                  <path d="M125 15c-9-8-26-6-38-2-24 8-40 31-42 57-3 27 10 52 31 63 16 9 36 11 49 1 13 10 33 8 49-1 21-11 34-36 31-63-2-26-18-49-42-57-12-4-29-6-38 2Z" fill="var(--ds-surface-raised)" stroke="var(--ds-control-border)" strokeWidth="2" />
                  <path d="M125 16v118m-39-90c-14 11-18 24-12 39m88-39c14 11 18 24 12 39m-79 24c6 9 13 12 20 12m40-12c-6 9-13 12-20 12" fill="none" stroke="var(--ds-divider)" strokeWidth="2" strokeLinecap="round" />
                  <path d="M157 55c10-3 21 2 23 12 3 11-3 24-15 27-9 2-21-3-23-12-2-12 5-23 15-27Z" fill="var(--ds-action-bg)" fillOpacity=".18" stroke="var(--ds-action-bg)" strokeWidth="2" strokeDasharray="4 4" />
                </svg>
                <figcaption>Illustrative lesion outline - No patient data</figcaption>
              </figure>
            </div>
          </section>

          <section id="roles" aria-labelledby="roles-title">
            <h2 id="roles-title">Built for the whole care team</h2>
            <CardGrid items={roles} columns={4} />
          </section>

          <section id="safety" aria-labelledby="safety-title">
            <h2 id="safety-title">Safety by design</h2>
            <CardGrid items={safeguards} columns={4} />
          </section>

          <section aria-labelledby="integrations-title">
            <h2 id="integrations-title">Hospital integrations</h2>
            <CardGrid items={integrations} columns={3} />
          </section>

          <section className="landing-faq" id="faq" aria-labelledby="faq-title">
            <h2 id="faq-title">Questions &amp; answers</h2>
            {questions.map(([question, answer]) => (
              <details key={question}>
                <summary>{question}<Chevron /></summary>
                <p>{answer}</p>
              </details>
            ))}
          </section>

          <section className="landing-cta" aria-labelledby="cta-title">
            <h2 id="cta-title">Ready for your next read?</h2>
            <a className="landing-primary" href="#sign-in">Log in to your workspace</a>
          </section>

          <aside className="landing-policies" aria-label="Product policies">
            <section id="intended-use" tabIndex={-1} aria-labelledby="intended-use-title">
              <h2 id="intended-use-title">Intended Use</h2>
              <p>UDA-StrokeSeg supports trained radiologists reviewing acute ischemic stroke MRI. The radiologist verifies and signs the report. Model output does not determine reperfusion eligibility or identify a perfusion penumbra.</p>
            </section>
            {!privacyUrl && <section id="privacy-policy" tabIndex={-1} aria-labelledby="privacy-policy-title">
              <h2 id="privacy-policy-title">Privacy Policy</h2>
              <p>Contact your hospital’s privacy office for the policy that governs staff accounts and clinical data in your deployment.</p>
            </section>}
          </aside>
        </div>
      </main>

      <footer className="landing-footer landing-shell">
        <span>© 2026 UDA-StrokeSeg</span>
        <a href="#intended-use">Intended Use</a>
        <a href={privacyUrl || "#privacy-policy"}>Privacy Policy</a>
      </footer>
    </div>
  );
}
