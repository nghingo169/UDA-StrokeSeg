// Run from the repository root. Use the same TypeScript formatter as Reading Station.
const fs = require("node:fs");
const ts = require("typescript");
function load(name) {
  const source = fs.readFileSync("apps/web/src/" + name + ".ts", "utf8");
  const exports = {};
  const {outputText} = ts.transpileModule(source, { compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
  }});
  new Function("exports", "require", outputText)(exports,
    path => path.endsWith("mriModalities") ? load("services/mriModalities") : {});
  return exports;
}
const { mapLiveStudy } = load("hooks/useStudies");
const notes = load("features/radiologist/diagnosticReport");
const rendered = JSON.parse(fs.readFileSync(0, "utf8")).map(record => {
  const s = mapLiveStudy(record);
  if (s.missingModalities.length || !s.measurementAvailable) throw Error("Incomplete MRI data");
  const generated = notes.buildDiagnosticNote(s, notes.initialAssessment(s), s.volume, s.clusters, true);
  const draft = s.clinicalNoteDraft && notes.refreshLegacySuggestedNote(s.clinicalNoteDraft, generated, s);
  const suggestion = notes.serializeDiagnosticNote(generated);
  const final = {...generated};
  if (record.snapshot) {
    final.Findings = final.Findings.replace(/^• Core & score: /m,
      "• Core & score: " + s.clusters + " segmented " + (s.clusters === 1 ? "region" : "regions") + ". ");
    if (record.amended) final.Impression += "\n• Amended wording. The archived contour is unchanged.";
    if (record.adcReview) final.Technique += " ADC reviewed.";
  }
  return {suggestion, draft, final: notes.serializeDiagnosticNote(final)};
});
process.stdout.write(JSON.stringify(rendered));
