import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { gsap } from "gsap";
import { LoginCard } from "../auth/LoginPage";
import { fullMotion, useLandingMotion, usePointerTilt } from "./landingMotion";
import spotlightImage from "./mri-spotlight.png";
import "./LandingPage.css";

const workflow = [
  { title: "Open the study", text: "The radiologist opens the assigned MRI study and reviews DWI, ADC and FLAIR." },
  { title: "Review the draft", text: "The model drafts a lesion outline, measurements and suggested findings. The radiologist checks and edits the draft against the scans." },
  { title: "Release the report", text: "The radiologist signs the findings. The stroke team can then read the released report." },
];

const chapterNumber = (index: number) => String(index + 1).padStart(2, "0");

function Arrow({ previous = false }: { previous?: boolean }) {
  return (
    <svg className={previous ? "story-arrow-previous" : undefined} width="18" height="18"
      viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.45"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 12h15m-6-6 6 6-6 6" />
    </svg>
  );
}

export default function LandingPage({ children }: { children: ReactNode }) {
  const hero = useRef<HTMLElement>(null);
  const storyDialog = useRef<HTMLDialogElement>(null);
  const storyFrame = useRef<HTMLDivElement>(null);
  const [chapter, setChapter] = useState({ current: 0, previous: 0 });
  useLandingMotion(hero);
  usePointerTilt(storyFrame);

  useLayoutEffect(() => {
    const dialog = storyDialog.current;
    if (!dialog?.open || chapter.current === chapter.previous) return;
    const panels = Array.from(dialog.querySelectorAll<HTMLElement>("[data-story-chapter]"));
    const outgoing = panels[chapter.previous];
    const incoming = panels[chapter.current];
    const direction = Math.sign(chapter.current - chapter.previous);
    const context = gsap.context(() => {
      const media = gsap.matchMedia(dialog);
      media.add(fullMotion, () => {
        gsap.timeline({ defaults: { ease: "power2.out" } })
          .fromTo(outgoing, { autoAlpha: 1, x: 0 }, { autoAlpha: 0, x: -8 * direction, duration: .16 }, 0)
          .fromTo(incoming, { autoAlpha: 0, x: 12 * direction }, { autoAlpha: 1, x: 0, duration: .24 }, .08);
      });
      return () => media.revert();
    }, dialog);
    return () => context.revert();
  }, [chapter]);

  function moveChapter(direction: number) {
    setChapter(({ current, previous }) => {
      const next = Math.max(0, Math.min(workflow.length - 1, current + direction));
      return next === current ? { current, previous } : { current: next, previous: current };
    });
  }

  function watchStory() {
    setChapter({ current: 0, previous: 0 });
    storyDialog.current?.showModal();
  }

  return (
    <div className="landing">
      <a className="landing-skip" href="#sign-in">Skip to sign-in</a>
      <main className="landing-hero" ref={hero} aria-labelledby="landing-title">
        <div className="landing-scene" aria-hidden="true">
          <img src={spotlightImage} alt="" width="1536" height="1024" fetchPriority="high" />
          <div className="landing-beam" />
        </div>

        <header className="landing-header">
          <a className="landing-wordmark" href="/">UDA<span>-</span>StrokeSeg</a>
        </header>

        <div className="landing-layout">
          <div className="landing-content">
            <h1 id="landing-title">
              <span className="hero-line-mask"><span data-hero-line>AI-assisted</span></span>{" "}
              <span className="hero-line-mask"><em data-hero-line>stroke MRI review</em></span>
            </h1>
            <p data-hero-copy>Review DWI, ADC and FLAIR alongside AI-drafted lesion outlines and measurements. Sign the report in one workspace.</p>
            <button className="landing-watch" type="button" data-hero-copy onClick={watchStory}>
              <span className="landing-circle">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M8.5 5.5a.75.75 0 0 0-1.1.65v11.7a.75.75 0 0 0 1.1.65l10-5.85a.75.75 0 0 0 0-1.3Z" />
                </svg>
              </span>
              Watch the story
            </button>
          </div>
          <LoginCard>{children}</LoginCard>
        </div>
      </main>

      <dialog className="landing-story" ref={storyDialog} aria-labelledby="landing-story-title"
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            moveChapter(event.key === "ArrowLeft" ? -1 : 1);
          }
        }}>
        <button className="landing-circle landing-story-close" type="button" aria-label="Close story"
          onClick={() => storyDialog.current?.close()}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.45" strokeLinecap="round" aria-hidden="true">
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
        <h2 id="landing-story-title">From MRI to signed report</h2>
        <div className="landing-tilt" ref={storyFrame}>
          <div data-tilt-surface className="tilt-surface story-stage">
            {workflow.map(({ title, text }, index) => (
              <article key={title} data-story-chapter aria-hidden={index !== chapter.current}>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </div>
        <div className="story-controls">
          <div className="story-position">
            <span className="story-count" aria-hidden="true">
              <strong>{chapterNumber(chapter.current)}</strong> — {chapterNumber(workflow.length - 1)}
            </span>
            <span className="sr-only" aria-live="polite">
              Chapter {chapter.current + 1} of {workflow.length}. {workflow[chapter.current].title}
            </span>
            <div className="story-progress" role="progressbar" aria-label="Story progress"
              aria-valuemin={1} aria-valuemax={workflow.length} aria-valuenow={chapter.current + 1}>
              <span style={{ transform: `scaleX(${(chapter.current + 1) / workflow.length})` }} />
            </div>
          </div>
          <button className="landing-circle" type="button" aria-label="Previous chapter"
            aria-disabled={chapter.current === 0} onClick={() => moveChapter(-1)}><Arrow previous /></button>
          <button className="landing-circle" type="button" aria-label="Next chapter"
            aria-disabled={chapter.current === workflow.length - 1} onClick={() => moveChapter(1)}><Arrow /></button>
        </div>
      </dialog>
    </div>
  );
}
