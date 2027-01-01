"""Render the frozen report receipt without querying current study or mask data."""
from io import BytesIO
from pathlib import Path
from xml.sax.saxutils import escape

from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Image, Paragraph, SimpleDocTemplate, Table, PageBreak, Spacer
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from app.services.report_sections import ANATOMY, LESION, DIAGNOSIS, DECISION, fields, sections
import base64


def _font():
    for file in (Path("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"),
                 Path("C:/Windows/Fonts/arial.ttf"), Path("/Library/Fonts/Arial.ttf")):
        if file.is_file():
            pdfmetrics.registerFont(TTFont("ReportText", str(file)))
            return "ReportText"
    return "Helvetica"


_FONT = _font()


def render_report(report: dict) -> bytes:
    """Only the release snapshot may contribute clinical values to this document."""
    _, pages = _render(report, 0)
    return _render(report, pages)[0]


def _render(report, page_count):
    snapshot = report.get("document") or {}
    patient = snapshot.get("patient") or {}
    note = sections(report.get("final_clinical_note") or report.get("clinical_note"))
    findings = fields(note["Findings"])
    navy = "#135479"
    ink = "#162634"
    muted = "#435967"
    missing = "Not documented"
    width = A4[0] - 84
    story = []

    def value(key):
        v = patient.get(key)
        return str(v) if v is not None and str(v).strip() else missing

    def para(text, size=9, color=ink, *, center=False, heading=False):
        style = ParagraphStyle("report", fontName=_FONT, fontSize=size, leading=size*1.35,
                               textColor=colors.HexColor(color), spaceAfter=3,
                               alignment=TA_CENTER if center else 0, keepWithNext=heading)
        return Paragraph(escape(str(text)).replace("\n", "<br/>"), style)

    def heading(title):
        story.extend([Spacer(1, 5), para(title, 11, navy, heading=True)])

    def patient_info():
        heading("Patient information")
        items = [
            ("Name", value("patient"), "Patient ID", value("patient_id")),
            ("Age / sex", value("age")+" / "+value("sex"), "Study", report["id"]),
            ("Referrer", value("referrer"), "Scan time", value("scan_time")),
            ("Indication", value("indication"), "Report version", report["report_version"]),
        ]
        story.append(Table([[para(f"{a}: {b}", 8.5), para(f"{c}: {d}", 8.5)] for a,b,c,d in items],
                           colWidths=[width/2]*2, style=[("BACKGROUND",(0,0),(-1,-1),colors.HexColor("#EFF3F5")),
                           ("VALIGN",(0,0),(-1,-1),"TOP")], splitInRow=1))
        story.append(Spacer(1, 8))

    def checklist(labels, source):
        for label in labels:
            story.append(para("•  "+label+": "+source.get(label.lower(), missing), 8.7))

    def signed_text(text):
        for line in text.splitlines():
            if line.strip():
                story.append(para(line))

    story.append(para("BRAIN MRI REQUEST AND REPORT", 14, center=True))
    patient_info()
    story.append(para("Technique: " + (note["Technique"] or missing)))
    heading("1. Description")
    story.append(para("Lesion", 10, navy, heading=True))
    measurements = report.get("signed_mask_measurements") or {}
    if measurements.get("volume_ml") is not None and measurements.get("clusters") is not None:
        story.append(para(f"Signed mask: {measurements['volume_ml']} mL, {measurements['clusters']} segmented regions."))
    # Keep unlabeled prose, additional labels, and all continuation lines verbatim.
    anatomy = list(ANATOMY.items())
    known = {label.lower() for label in LESION}
    known.update(label.lower() for group in ANATOMY.values() for label in group)
    for line in note["Findings"].splitlines():
        if line.strip() and not fields(line).keys() & known:
            story.append(para(line))
    checklist(LESION, findings)
    for i, (title, labels) in enumerate(anatomy):
        if i == 3:
            story.append(PageBreak())
        story.append(para(title, 10, navy, heading=True))
        checklist(labels, findings)
    heading("2. Conclusion")
    signed_text(note["Impression"] or "No separate impression documented.")
    diagnosis = fields(note["Impression"])
    absent = [label for label in DIAGNOSIS if label.lower() not in diagnosis]
    if absent:
        story.append(para("Not separately labeled: " + ", ".join(absent).lower() + ".", 8, muted))
    heading("Recommendation")
    signed_text(note["Recommendation"] or missing)
    decisions = fields(note["Recommendation"])
    absent = [label for label in DECISION if label.lower() not in decisions]
    if absent:
        story.append(para("Not separately labeled: " + ", ".join(absent).lower() + ".", 8, muted))
    if report.get("correction_reason"):
        signed_text("Correction: " + report["correction_reason"])
    story.extend([Spacer(1, 9), para("Result released: "+str(report["signed"]), 9, muted),
                  Table([[para(label,9,navy,center=True) for label in ("Consulting doctor (I)", "Consulting doctor (II)", "Reading doctor")],
                         [para(text,9,center=True) for text in (missing,missing,str(report["signer"])+"\nElectronically signed")]],
                        colWidths=[width/3]*3, splitInRow=1), PageBreak()])
    patient_info()
    heading("Key images")
    tiles = []
    for name in ("DWI", "ADC", "FLAIR", "Second DWI"):
        item = (snapshot.get("images") or {}).get(name)
        tile = para("Not attached", 10, muted, center=True)
        caption = name
        if item:
            tile = Image(BytesIO(base64.b64decode(item["png"])), width=width/2-16, height=193, kind="proportional")
            caption += "  /  Slice " + str(item["slice"])
        tiles.append((tile, para(caption, 9)))
    rows = []
    for left, right in (tiles[:2], tiles[2:]):
        rows.extend([[left[0], right[0]], [left[1], right[1]]])
    story.append(Table(rows, colWidths=[width/2]*2, rowHeights=[208,24]*2,
                       style=[("VALIGN",(0,0),(-1,-1),"MIDDLE"),("ALIGN",(0,0),(-1,-1),"CENTER"),
                              ("ROWBACKGROUNDS",(0,0),(-1,-1),[colors.HexColor("#E8EEF3"),colors.white]),
                              ("INNERGRID",(0,0),(-1,-1),3,colors.white)]))
    if snapshot.get("images"):
        story.append(para("Reference slices selected by signed mask area. Teal overlay: signed outline. Review the source series for interpretation.",8,muted))
    story.append(para("Documentation gaps indicate missing labeled fields, not normal findings. Automated measurements require clinical verification.",8,muted))

    # A second layout pass gives accurate page totals even for long signed notes.
    def build(total):
        output = BytesIO()
        doc = SimpleDocTemplate(output, pagesize=A4, title="Signed MRI report", invariant=True,
                                 leftMargin=36,rightMargin=36,topMargin=77,bottomMargin=55)
        def frame(canvas, doc):
            canvas.saveState()
            canvas.setFillColor(colors.HexColor(navy))
            canvas.setFont(_FONT, 12)
            canvas.drawCentredString(A4[0]/2, A4[1]-32, str(patient.get("hospital") or "UDA-StrokeSeg")[:62])
            canvas.setFont(_FONT, 9)
            canvas.drawCentredString(A4[0]/2, A4[1]-47, "DEPARTMENT OF DIAGNOSTIC IMAGING")
            canvas.setStrokeColor(colors.HexColor(navy))
            canvas.line(42,A4[1]-69,A4[0]-42,A4[1]-69)
            canvas.line(42,43,A4[0]-42,43)
            canvas.setFont(_FONT, 8)
            canvas.drawString(42,29, f"Signed MRI report   /   {report['id']}   /   Version {report['report_version']}")
            canvas.drawRightString(A4[0]-42,29, f"Page {doc.page} of {total}")
            if report.get("demo"):
                canvas.setFillColor(colors.HexColor("#984400"))
                canvas.drawCentredString(A4[0]/2, A4[1]-60,"DEMO / Synthetic study / For demonstration only")
            canvas.restoreState()
        doc.build(list(story),onFirstPage=frame,onLaterPages=frame)
        return output.getvalue(),doc.page
    return build(page_count)
