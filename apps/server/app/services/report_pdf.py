"""Render the frozen report receipt without querying current study or mask data."""
from io import BytesIO
from pathlib import Path
from xml.sax.saxutils import escape

from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph, SimpleDocTemplate


def _font():
    for file in (Path("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"),
                 Path("C:/Windows/Fonts/arial.ttf"), Path("/Library/Fonts/Arial.ttf")):
        if file.is_file():
            pdfmetrics.registerFont(TTFont("ReportText", str(file)))
            return "ReportText"
    return "Helvetica"


_FONT = _font()


def render_report(report: dict) -> bytes:
    output = BytesIO()
    document = SimpleDocTemplate(output, pagesize=A4, title="Signed MRI report", invariant=True)
    story = []

    def line(value, size=11, color="#222326"):
        style = ParagraphStyle("report", fontName=_FONT, fontSize=size, leading=size * 1.5,
                               textColor=color, spaceAfter=10)
        story.append(Paragraph(escape(str(value)).replace("\n", "<br/>"), style))

    if report.get("demo"):
        line("DEMO / Synthetic study / For demonstration only", 12, "#984400")
    line(f"Signed MRI report   /   Version {report['report_version']}", 20)
    line(f"Study   {report['id']}")
    line(f"Signed by   {report['signer']}   /   {report['signed']}")
    if report.get("correction_reason"):
        line(f"Correction   {report['correction_reason']}")
    measurements = report.get("signed_mask_measurements")
    if measurements and {"volume_ml", "clusters"} <= measurements.keys():
        line(f"Signed mask   {measurements['volume_ml']} mL   /   {measurements['clusters']} regions")
    line("Clinical note", 15)
    line(report.get("final_clinical_note") or report.get("clinical_note") or "No note recorded")
    document.build(story)
    return output.getvalue()
