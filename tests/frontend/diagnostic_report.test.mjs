import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const require = createRequire(import.meta.url);
const ts = require("typescript");
const source = readFileSync(resolve("apps/web/src/features/radiologist/diagnosticReport.ts"), "utf8");
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const report = {};
new Function("exports", compiled)(report);

function study(overrides = {}) {
  return {
    id: "AIS-TEST",
    side: "Left",
    territory: "MCA",
    volume: 18.5,
    clusters: 1,
    measurementAvailable: true,
    missingModalities: [],
    criticalFlags: [],
    qcStatus: "good",
    findings: {},
    ...overrides,
  };
}

function reviewed(s) {
  return { ...report.initialAssessment(s), lesion: "confirmed", dwi: "high", adc: "low", flair: "normal" };
}

test("requires ADC correlation and does not claim acute infarction without it", () => {
  const s = study({ missingModalities: ["adc"] });
  const a = reviewed(s);
  const note = report.buildDiagnosticNote(s, a, 18.5, 1, true);
  assert.equal(report.diagnosticStage(a, false, true), "undetermined");
  assert.match(note.Findings, /T2 shine-through/);
  assert.match(note.Impression, /acute infarction remains unconfirmed/);
});

test("diagnostic note suggestions use English labels and text", () => {
  const cases = [
    study({ territory: "PCA" }),
    study({ missingModalities: ["adc", "flair"] }),
    study({ studyMetadata: { sequences_available: ["SWI", "TOF-MRA"] } }),
  ];
  for (const s of cases) {
    for (const assessment of [report.initialAssessment(s), reviewed(s)]) {
      const note = report.buildDiagnosticNote(s, assessment, 0.3, 1, true);
      const text = report.serializeDiagnosticNote(note);
      assert.doesNotMatch(text, /[À-ỹĐđ]/u);
      assert.match(note.Findings, /• Diffusion:/);
      assert.match(note.Findings, /• Core & score:/);
      assert.doesNotMatch(note.Findings.match(/^• Diffusion:.*$/m)[0], /FLAIR/);
      assert.match(note.Findings, /• Other findings:/);
      assert.equal(note.Technique.split("\n").length, 1);
    }
  }
});

test("refreshes untouched bilingual suggestions without changing edited notes", () => {
  const s = study({ territory: "PCA" });
  const generated = report.buildDiagnosticNote(s, report.initialAssessment(s), 0.3, 1, true);
  const legacy = {
    ...generated,
    Technique: `${generated.Technique}\n• Chuỗi xung: DWI, ADC, FLAIR.`,
    Findings: generated.Findings.split("\n").map((line) => {
      const bilingual = line.replace("Diffusion:", "Diffusion / Khuếch tán:")
        .replace("Core & score:", "Size and score / Thể tích và điểm:")
        .replace("Hemorrhage:", "Hemorrhage / Xuất huyết:")
        .replace("Mass effect:", "Mass effect / Hiệu ứng khối:")
        .replace("Vessels:", "Vessels / Mạch máu:")
        .replace("Other findings:", "Other findings / Ghi nhận khác:");
      return `${bilingual.replace(/(• Other findings[^\n]*)\.$/, "$1")} / Bản dịch.`;
    }).join("\n"),
    Impression: generated.Impression.split("\n").map((line) => `${line} / Bản dịch.`).join("\n"),
    Recommendation: generated.Recommendation.split("\n").map((line) => `${line} / Bản dịch.`).join("\n"),
  };
  const saved = report.serializeDiagnosticNote(legacy);
  assert.equal(report.refreshLegacySuggestedNote(saved, generated, s), report.serializeDiagnosticNote(generated));
  const edited = saved.replace("Focus in", "Edited focus in");
  assert.notEqual(edited, saved);
  assert.equal(report.refreshLegacySuggestedNote(edited, generated, s), edited);
});

test("draft summaries omit unavailable Hemorrhage and Vessels lines", () => {
  const s = study({ territory: "PCA" });
  const a = report.initialAssessment(s);
  const note = report.buildDiagnosticNote(s, a, 0.3, 4, true);
  assert.match(note.Findings, /FLAIR: Not read yet/);
  assert.doesNotMatch(note.Findings, /• Hemorrhage:|• Vessels:/);
  assert.doesNotMatch(note.Impression, /Hemorrhage not excluded|Vessel status unknown|SWI|angiography/);
  assert.equal(note.Recommendation.split("\n").length, 1);
  assert.equal(note.Findings.split("\n").filter(report.findingNeedsReview).length, 2);
  assert.ok(report.assessmentGaps(s, a).includes("diffusion"));
});

test("a manual finding survives a structured change in another row", () => {
  const s = study();
  const a = report.initialAssessment(s);
  const previous = report.buildDiagnosticNote(s, a, 18.5, 1, true);
  const next = report.buildDiagnosticNote(s, { ...a, flair: "high" }, 18.5, 1, true);
  const saved = report.serializeDiagnosticNote(previous).replace("None recorded.", "Reviewed text.");
  const merged = report.reconcileDiagnosticNote(saved, previous, next, s);
  assert.deepEqual(merged.stale, []);
  assert.match(merged.value, /Reviewed text/);
  assert.match(merged.value, /FLAIR signal high/);
});

test("maps the DWI ADC FLAIR matrix to early, acute, subacute and chronic stages", () => {
  const a = reviewed(study());
  assert.equal(report.diagnosticStage(a, true, true), "early_hyperacute");
  assert.equal(report.diagnosticStage({ ...a, flair: "high" }, true, true), "acute");
  assert.equal(report.diagnosticStage({ ...a, adc: "normal", flair: "high" }, true, true), "subacute");
  assert.equal(report.diagnosticStage({ ...a, dwi: "low", adc: "high", flair: "low" }, true, true), "chronic");
});

test("revised volume and reviewed MCA regions appear in both report sections", () => {
  const s = study();
  const a = { ...reviewed(s), aspectsReviewed: true, aspectsRegions: ["I", "L", "M2"] };
  const note = report.buildDiagnosticNote(s, a, 22.25, 2, true);
  assert.match(note.Findings, /22\.25 mL/);
  assert.match(note.Findings, /DWI-ASPECTS 7\/10/);
  assert.match(note.Impression, /22\.25 mL, DWI-ASPECTS 7\/10/);
  assert.equal(report.diagnosticAlerts(s, a).includes("DWI–FLAIR mismatch"), true);
});

test("posterior lesions never receive MCA ASPECTS, even if regions are checked", () => {
  const s = study({ territory: "PCA" });
  const a = { ...reviewed(s), aspectsReviewed: true, aspectsRegions: ["I"] };
  const note = report.buildDiagnosticNote(s, a, 3, 1, true);
  assert.match(note.Findings, /DWI-ASPECTS not applicable/);
  assert.doesNotMatch(note.Impression, /DWI-ASPECTS 9\/10/);
});

test("empty mask does not become a negative scan without clinician review", () => {
  const s = study();
  const note = report.buildDiagnosticNote(s, report.initialAssessment(s), 0, 0, true);
  assert.match(note.Findings, /negative mask alone does not exclude ischemia/);
  assert.match(note.Findings, /Volume 0\.00 mL/);
  assert.match(note.Impression, /No segmented core\. Ischemia cannot be excluded on this basis alone\./);
  assert.doesNotMatch(note.Impression, /No acute restricted diffusion|Suspected ischemic lesion in/);
});

test("ECASS, LVO and shift are visible and trigger critical flags", () => {
  const s = study();
  const a = { ...reviewed(s), hemorrhage: "PH2", massEffect: "present", midlineShiftMm: "5.2", vessels: "lvo", occludedVessel: "Left MCA M1" };
  const note = report.buildDiagnosticNote(s, a, 18.5, 1, true);
  const alerts = report.diagnosticAlerts(s, a);
  assert.match(note.Findings, /ECASS PH2/);
  assert.match(note.Findings, /Left MCA M1/);
  assert.deepEqual(alerts, ["DWI–FLAIR mismatch", "Large vessel occlusion", "Hemorrhage", "Midline shift 5.2 mm"]);
});

test("each critical group can trigger independently and clears from the current assessment", () => {
  const s = study({ criticalFlags: ["Stale AI alert"], volume: 100 });
  const a = report.initialAssessment(s);
  assert.deepEqual(report.diagnosticAlerts(s, a), []);
  for (const hemorrhage of ["unclassified", "primary_ich", "HI1", "HI2", "PH1", "PH2", "transformation_ungraded"]) {
    assert.deepEqual(report.diagnosticAlerts(s, { ...a, hemorrhage }), ["Hemorrhage"]);
  }
  assert.deepEqual(report.diagnosticAlerts(s, { ...a, vessels: "lvo" }), ["Large vessel occlusion"]);
  assert.deepEqual(report.diagnosticAlerts(s, { ...a, midlineShiftMm: "5.0" }), ["Midline shift 5.0 mm"]);
  for (const midlineShiftMm of ["4.99", "Infinity", ""]) {
    assert.deepEqual(report.diagnosticAlerts(s, { ...a, midlineShiftMm }), []);
  }
  assert.deepEqual(report.diagnosticAlerts(s, reviewed(s)), ["DWI–FLAIR mismatch"]);
  assert.deepEqual(report.diagnosticAlerts(s, { ...reviewed(s), flair: "high" }), []);
  assert.deepEqual(report.diagnosticAlerts(s, { ...reviewed(s), dwiFlairMismatch: false }), []);
  assert.deepEqual(report.diagnosticAlerts({ ...s, missingModalities: ["adc"] }, reviewed(s)), []);
  const unspecified = study({ findings: { hemorrhage: { present: true } } });
  assert.equal(report.initialAssessment(unspecified).hemorrhage, "unclassified");
});

test("a reported mismatch is surfaced until current signals contradict it", () => {
  const s = study({ findings: { ischemic_lesion: { dwi_flair_mismatch: true } } });
  const a = report.initialAssessment(s);
  assert.deepEqual(report.diagnosticAlerts(s, a), ["DWI–FLAIR mismatch"]);
  assert.deepEqual(report.diagnosticAlerts(s, { ...a, adc: "normal" }), []);
  assert.equal(report.studyDiagnosticStage(s, a), "undetermined");
});

test("recalculated findings replace the prior four flags while preserving clinician edits", () => {
  const s = study();
  const source = report.initialAssessment(s);
  const revised = report.initialAssessment(study({
    findings: {
      ischemic_lesion: { dwi_flair_mismatch: true },
      hemorrhage: { present: true, ecass_grade: "HI2" },
      vascular_status: { lvo_detected: true, occluded_vessel: "Left MCA" },
      mass_effect: { midline_shift_mm: 5 },
    },
  }));
  const fresh = report.mergeRecalculatedAssessment(source, source, revised);
  assert.deepEqual(report.diagnosticAlerts(s, fresh), [
    "DWI–FLAIR mismatch", "Large vessel occlusion", "Hemorrhage", "Midline shift 5 mm",
  ]);
  assert.deepEqual(report.diagnosticAlerts(s, report.mergeRecalculatedAssessment(fresh, revised, source)), []);

  const reviewed = { ...fresh, hemorrhage: "HI1", vessels: "no_lvo", occludedVessel: "" };
  const merged = report.mergeRecalculatedAssessment(reviewed, revised, source);
  assert.equal(merged.hemorrhage, "HI1");
  assert.equal(merged.occludedVessel, "");
  assert.deepEqual(report.diagnosticAlerts(s, merged), ["Hemorrhage"]);
});

test("mask saves send only reviewed groups and keep edits made after submission", () => {
  const s = study({ findings: { hemorrhage: { present: true, ecass_grade: "HI2" } } });
  const source = report.initialAssessment(s);
  assert.deepEqual(report.maskFindingsReview(source, source), {});

  const submitted = { ...source, hemorrhage: "none", aspectsReviewed: true };
  assert.deepEqual(report.maskFindingsReview(submitted, source), {
    hemorrhage: { present: false, type: "none", ecass_grade: null },
  });

  const response = report.initialAssessment(study({ findings: { hemorrhage: { present: false } } }));
  const editedAfterSubmit = { ...submitted, hemorrhage: "HI2" };
  const merged = report.mergeRecalculatedAssessment(editedAfterSubmit, source, response, submitted);
  assert.equal(merged.hemorrhage, "HI2");
  assert.equal(merged.aspectsReviewed, true);
});

test("mask revision refreshes generated measurements and flags clinician edits", () => {
  const s = study();
  const a = reviewed(s);
  const previous = report.buildDiagnosticNote(s, a, 18.5, 1, true);
  const next = report.buildDiagnosticNote(s, a, 22.25, 2, true);
  const untouched = report.reconcileDiagnosticNote(report.serializeDiagnosticNote(previous), previous, next, s);
  assert.equal(untouched.stale.length, 0);
  assert.match(untouched.value, /22\.25 mL/);
  const edited = { ...previous, Impression: "Clinician's own impression." };
  const revised = report.reconcileDiagnosticNote(report.serializeDiagnosticNote(edited), previous, next, s);
  assert.deepEqual(revised.stale, ["Impression"]);
  assert.match(revised.value, /Clinician's own impression/);
  assert.match(revised.value, /22\.25 mL/);
});

test("patient summary follows the clinician stage and does not label chronic injury acute", () => {
  const s = study();
  const chronic = { ...reviewed(s), dwi: "low", adc: "high", flair: "low" };
  const summary = report.buildPatientSummary(s, chronic, 18.5, true);
  assert.match(summary, /old stroke lesion/);
  assert.match(summary, /nhồi máu não cũ/);
  assert.doesNotMatch(summary, /acute reduced-blood-flow lesion/);
});

test("ungraded hemorrhagic transformation is not presented as primary ICH", () => {
  const s = study({ findings: { hemorrhage: { present: true, type: "hemorrhagic_transformation" } } });
  const a = report.initialAssessment(s);
  assert.equal(a.hemorrhage, "transformation_ungraded");
  assert.match(report.buildDiagnosticNote(s, a, 18.5, 1, true).Findings, /ECASS grade not recorded/);
});

test("restricted diffusion without FLAIR correlation does not claim acute timing", () => {
  const s = study({ missingModalities: ["flair"] });
  const a = reviewed(s);
  const note = report.buildDiagnosticNote(s, a, 18.5, 1, true);
  assert.equal(report.diagnosticStage(a, true, false), "restricted");
  assert.match(note.Impression, /timing indeterminate/);
  assert.doesNotMatch(note.Impression, /Acute ischemic infarct/);
  assert.match(report.buildPatientSummary(s, a, 18.5, true), /timing is not established/);
});

test("negative clinician review stays inconclusive when DWI or ADC is absent", () => {
  for (const missing of ["dwi", "adc"]) {
    const s = study({ missingModalities: [missing] });
    const a = { ...reviewed(s), lesion: "absent" };
    const note = report.buildDiagnosticNote(s, a, 0, 0, false);
    assert.match(note.Impression, /cannot be excluded/);
    assert.match(report.buildPatientSummary(s, a, 0, false), /prevents a reliable exclusion/);
  }
});

test("consultation keeps signed text separate from working drafts and generated findings", () => {
  const record = study({ signed: "2026-12-01", clinicalNote: "One signed line", clinicalNoteDraft: "Earlier draft" });
  assert.deepEqual(report.consultationDiagnosticNote(record), { source: "Signed report", text: "One signed line" });
  assert.equal(report.consultationDiagnosticNote({ ...record, clinicalNote: "" }).text, "");
  assert.equal(report.consultationDiagnosticNote(study({ workflow: "Signed off", clinicalNoteDraft: "private" })).text, "");
});

test("consultation uses the saved draft or the reading station template instead of a raw model caption", () => {
  const draft = study({ clinicalNoteDraft: "Findings:\nSaved text", suggestedNote: "Initial suggestion" });
  assert.deepEqual(report.consultationDiagnosticNote(draft), {source:"Saved draft",text:draft.clinicalNoteDraft});
  assert.equal(report.consultationDiagnosticNote({...draft, clinicalNoteDraft:""}).text, report.initialDiagnosticNote(draft));
  assert.equal(report.consultationDiagnosticNote(study()).text, report.initialDiagnosticNote(study()));
  assert.equal(report.consultationDiagnosticNote(study({measurementAvailable:false,seriesAvailable:false})).text, "");
});

test("both workspaces retain edited observations and normalize legacy bilingual rows", () => {
  const draft = [
    "Technique:", "• Sequences: DWI, ADC.", "• Chuỗi xung: DWI, ADC. Chất lượng ảnh: PASSED.",
    "", "Findings:", "• Diffusion / Khuếch tán: Clinician edit DWI / ADC. / Ổ phân vùng tại vùng MCA.",
    "• FLAIR correlation: Not assessed.", "• Size and score: 2 mL.",
    "• Intracranial vessels: Not assessed.", "• Other findings / Ghi nhận khác: None recorded / Không ghi nhận.",
    "", "Impression:", "• Edited impression.", "", "Recommendation:", "• Review MRI."
  ].join("\n");
  const s = study({clinicalNoteDraft:draft});
  const generated = report.buildDiagnosticNote(s, report.initialAssessment(s), s.volume, s.clusters, true);
  const station = report.refreshLegacySuggestedNote(draft, generated, s);
  assert.equal(report.consultationDiagnosticNote(s).text, station);
  assert.equal(report.parseDiagnosticNote(station,s).Findings,
    "• Diffusion: Clinician edit DWI / ADC.\n• FLAIR: Not assessed.\n• Core & score: 2 mL.\n• Vessels: Not assessed.\n• Other findings: None recorded.");
  assert.equal(report.refreshLegacySuggestedNote(station,generated,s), station);
  assert.equal(report.consultationDiagnosticNote({...s, signed:"signed", clinicalNote:draft}).text, draft);
});

test("partial and empty records do not inherit generated clinical statements", () => {
  for (const text of ["", "Recorded text", "Findings:\nRecorded text"]) {
    assert.deepEqual(report.parseDiagnosticNote(text, study()), {
      Technique:"", Findings:text ? "Recorded text" : "", Impression:"", Recommendation:"",
    });
  }
});

test("only generated consultation notes use live outline measurements", () => {
  const live = {volume: 6.68, clusters: 38};
  const record = study({measurementAvailable:false, suggestedNote:"Earlier suggestion"});
  const expected = report.buildDiagnosticNote(record, report.initialAssessment(record), 6.68, 38, true);
  assert.equal(report.consultationDiagnosticNote(record, live).text, report.serializeDiagnosticNote(expected));
  assert.equal(report.consultationDiagnosticNote({...record, clinicalNoteDraft:"Saved"}, live).text, "Saved");
  assert.equal(report.consultationDiagnosticNote({...record, signed:"2026-12-01", clinicalNote:"Signed"}, live).text, "Signed");
});

test("unknown territory preserves laterality and does not rule out MCA", () => {
  const s = study({ side: "Left hemisphere", territory: "Undetermined" });
  const note = report.initialDiagnosticNote(s);
  assert.match(note, /left hemisphere/i);
  assert.match(note, /territory pending review/i);
  assert.doesNotMatch(note, /Left Undetermined|non-MCA/i);
});

test("paired signals are shown only for matching unsigned measurements", () => {
  const s = study({ findings: { automated_measurements: {
    volume_ml: 18.5, clusters: 1, signals: { dwi: {ratio: 1.8}, adc: {ratio: .6}, flair: {ratio: 1} },
  } } });
  const a = report.initialAssessment(s);
  const note = report.initialDiagnosticNote(s);
  assert.match(note, /DWI 1.80×, ADC 0.60×/);
  assert.match(note, /1.00× mirrored control/);
  assert.equal(a.lesion, "unconfirmed");
  assert.equal(a.dwiFlairMismatch, undefined);
  assert.doesNotMatch(report.buildDiagnosticNote(s, a, 19, 1, true).Findings, /mirrored control/);
  assert.doesNotMatch(report.initialDiagnosticNote({...s, signed:true}), /mirrored control/);
  assert.doesNotMatch(report.buildDiagnosticNote(s, reviewed(s), 18.5, 1, true).Findings, /mirrored control/);
});
