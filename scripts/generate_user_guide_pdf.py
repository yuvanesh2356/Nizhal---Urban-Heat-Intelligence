"""Generate a publication-quality PDF version of USER_GUIDE.md using ReportLab."""
import re
import html
import pathlib
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, HRFlowable
)
from reportlab.pdfgen import canvas

ROOT = pathlib.Path(__file__).resolve().parents[1]
MD_PATH = ROOT / "USER_GUIDE.md"
PDF_PATH = ROOT / "USER_GUIDE.pdf"

class NumberedCanvas(canvas.Canvas):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_decorations(num_pages)
            super().showPage()
        super().save()

    def draw_page_decorations(self, page_count):
        self.saveState()
        self.setFont("Helvetica", 8)
        self.setFillColor(colors.HexColor("#64748b"))
        
        # Header (pages 2+)
        if self._pageNumber > 1:
            self.drawString(54, 805, "NIZHAL · Urban Heat Intelligence & Cooling Optimization Platform")
            self.setStrokeColor(colors.HexColor("#e2e8f0"))
            self.setLineWidth(0.5)
            self.line(54, 798, 541, 798)

        # Footer (all pages)
        self.setStrokeColor(colors.HexColor("#e2e8f0"))
        self.setLineWidth(0.5)
        self.line(54, 45, 541, 45)
        self.drawString(54, 32, "Greater Chennai Corporation (GCC) · Operational User Guide")
        self.drawRightString(541, 32, f"Page {self._pageNumber} of {page_count}")
        self.restoreState()

def sanitize_markup(text: str) -> str:
    """Safely convert markdown formatting to ReportLab-compatible XML."""
    t = text
    # Fix self-closing br tags
    t = re.sub(r'<br\s*/?>', '<br/>', t, flags=re.IGNORECASE)
    # Fix ampersands not part of an existing entity
    t = re.sub(r'&(?!(?:amp|lt|gt|quot|apos|nbsp);)', '&amp;', t)
    # Convert bold **text**
    t = re.sub(r'\*\*(.*?)\*\*', r'<b>\1</b>', t)
    # Convert italic *text*
    t = re.sub(r'(?<!\*)\*(?!\*)(.*?)(?<!\*)\*(?!\*)', r'<i>\1</i>', t)
    # Convert inline code `code`
    t = re.sub(r'`(.*?)`', r'<font face="Courier">\1</font>', t)
    # Math and symbols
    t = re.sub(r'\\ge', '>=', t)
    t = re.sub(r'\\le', '<=', t)
    t = re.sub(r'\\Delta', 'Δ', t)
    t = re.sub(r'\\in', 'in', t)
    t = re.sub(r'\\times', 'x', t)
    t = re.sub(r'\\approx', '~', t)
    t = re.sub(r'\$(.*?)\$', r'\1', t)
    return t

def build_pdf():
    print(f"Reading {MD_PATH}...")
    raw_text = MD_PATH.read_text(encoding="utf-8")

    doc = SimpleDocTemplate(
        str(PDF_PATH),
        pagesize=A4,
        leftMargin=54,
        rightMargin=54,
        topMargin=54,
        bottomMargin=54
    )

    styles = getSampleStyleSheet()

    # Custom typography styles
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=20,
        leading=24,
        textColor=colors.HexColor("#0f3d2e"),
        spaceAfter=5
    )

    subtitle_style = ParagraphStyle(
        'DocSubTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=12,
        leading=15,
        textColor=colors.HexColor("#047857"),
        spaceAfter=10
    )

    meta_style = ParagraphStyle(
        'DocMeta',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8.5,
        leading=12,
        textColor=colors.HexColor("#475569"),
        spaceAfter=12
    )

    h1_style = ParagraphStyle(
        'H1',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=14,
        leading=18,
        textColor=colors.HexColor("#0f3d2e"),
        spaceBefore=14,
        spaceAfter=6,
        keepWithNext=True
    )

    h2_style = ParagraphStyle(
        'H2',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=11,
        leading=14,
        textColor=colors.HexColor("#065f46"),
        spaceBefore=10,
        spaceAfter=5,
        keepWithNext=True
    )

    h3_style = ParagraphStyle(
        'H3',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=9.5,
        leading=12,
        textColor=colors.HexColor("#1e293b"),
        spaceBefore=8,
        spaceAfter=4,
        keepWithNext=True
    )

    body_style = ParagraphStyle(
        'Body',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8.5,
        leading=12,
        textColor=colors.HexColor("#1e293b"),
        spaceAfter=5
    )

    bullet_style = ParagraphStyle(
        'Bullet',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8,
        leading=11.5,
        textColor=colors.HexColor("#334155"),
        leftIndent=14,
        spaceAfter=3
    )

    callout_style = ParagraphStyle(
        'Callout',
        parent=styles['Normal'],
        fontName='Helvetica-Oblique',
        fontSize=8,
        leading=11,
        textColor=colors.HexColor("#0f3d2e"),
        spaceAfter=5
    )

    th_style = ParagraphStyle(
        'TH',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=7.5,
        leading=9.5,
        textColor=colors.HexColor("#0f3d2e")
    )

    td_style = ParagraphStyle(
        'TD',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=7,
        leading=9,
        textColor=colors.HexColor("#1e293b")
    )

    story = []

    # Cover Title
    story.append(Paragraph("NIZHAL — Urban Heat Intelligence Platform", title_style))
    story.append(Paragraph("Complete Operational User Guide & Demonstration Manual", subtitle_style))
    story.append(Paragraph("<b>Territory:</b> Greater Chennai Corporation (GCC), Tamil Nadu, India &nbsp;|&nbsp; <b>Release:</b> Production v2.0", meta_style))
    story.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor("#047857"), spaceBefore=0, spaceAfter=10))

    lines = raw_text.split("\n")
    i = 0
    table_rows = []

    while i < len(lines):
        line = lines[i].rstrip()

        # Table detection
        if line.startswith("|") and line.endswith("|"):
            cells = [c.strip() for c in line.split("|")[1:-1]]
            if all(re.match(r'^:?-+:?$', c) for c in cells):
                i += 1
                continue
            table_rows.append(cells)
            i += 1
            continue
        elif table_rows:
            # Render accumulated table
            t_data = []
            for row_idx, r in enumerate(table_rows):
                styled_row = []
                for c in r:
                    c_clean = sanitize_markup(c)
                    p_style = th_style if row_idx == 0 else td_style
                    styled_row.append(Paragraph(c_clean, p_style))
                t_data.append(styled_row)

            col_count = len(table_rows[0])
            total_w = 487
            col_w = total_w / col_count

            t = Table(t_data, colWidths=[col_w] * col_count)
            t.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#e6f4ea")),
                ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
                ('VALIGN', (0, 0), (-1, -1), 'TOP'),
                ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                ('TOPPADDING', (0, 0), (-1, -1), 3),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 3),
                ('LEFTPADDING', (0, 0), (-1, -1), 3),
                ('RIGHTPADDING', (0, 0), (-1, -1), 3),
            ]))
            story.append(Spacer(1, 3))
            story.append(t)
            story.append(Spacer(1, 6))
            table_rows = []
            continue

        if line.startswith("# NIZHAL") or line.startswith("# CANOPY") or line.startswith("# Complete User Guide"):
            i += 1
            continue

        # Headings & Blocks
        if line.startswith("## "):
            story.append(Spacer(1, 6))
            h_text = sanitize_markup(line[3:].strip())
            story.append(Paragraph(h_text, h1_style))
            story.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor("#cbd5e1"), spaceBefore=1, spaceAfter=6))
        elif line.startswith("### "):
            story.append(Spacer(1, 4))
            h_text = sanitize_markup(line[4:].strip())
            story.append(Paragraph(h_text, h2_style))
        elif line.startswith("#### "):
            story.append(Spacer(1, 3))
            h_text = sanitize_markup(line[5:].strip())
            story.append(Paragraph(h_text, h3_style))
        elif line.startswith("- ") or line.startswith("* "):
            b_clean = sanitize_markup(line[2:].strip())
            story.append(Paragraph(f"• &nbsp;{b_clean}", bullet_style))
        elif line.startswith("> "):
            q_clean = sanitize_markup(line[2:].strip())
            story.append(Paragraph(f"<i>{q_clean}</i>", callout_style))
        elif line.strip() == "---":
            story.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor("#e2e8f0"), spaceBefore=4, spaceAfter=4))
        elif line.strip():
            p_clean = sanitize_markup(line.strip())
            story.append(Paragraph(p_clean, body_style))

        i += 1

    print("Compiling PDF document...")
    doc.build(story, canvasmaker=NumberedCanvas)
    print(f"Generated PDF: {PDF_PATH} ({PDF_PATH.stat().st_size / 1024:.1f} KB)")

if __name__ == "__main__":
    build_pdf()
