"""
PDF report generation using ReportLab.
Generates research-quality reports from stored experiment data.
"""

import io
import json
from datetime import datetime
from typing import Dict, Any, Optional

try:
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib.units import cm
    from reportlab.lib.colors import HexColor, black, white, grey
    from reportlab.platypus import (
        SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
        HRFlowable, PageBreak, KeepTogether
    )
    from reportlab.lib.enums import TA_LEFT, TA_CENTER, TA_RIGHT
    REPORTLAB_AVAILABLE = True
except ImportError:
    REPORTLAB_AVAILABLE = False


def generate_experiment_pdf(experiment_data: Dict[str, Any]) -> bytes:
    """Generate a PDF report for a single experiment."""
    if not REPORTLAB_AVAILABLE:
        raise RuntimeError("reportlab is not installed. Run: pip install reportlab")

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=2*cm,
        leftMargin=2*cm,
        topMargin=2*cm,
        bottomMargin=2*cm,
    )

    styles = getSampleStyleSheet()
    primary_color = HexColor("#8B7CFF")
    dark_bg = HexColor("#0B1020")
    text_color = HexColor("#1A1A2E")

    # Custom styles
    title_style = ParagraphStyle(
        "CustomTitle",
        parent=styles["Title"],
        fontSize=20,
        textColor=primary_color,
        spaceAfter=12,
        fontName="Helvetica-Bold",
    )
    heading_style = ParagraphStyle(
        "CustomHeading",
        parent=styles["Heading1"],
        fontSize=14,
        textColor=primary_color,
        spaceBefore=16,
        spaceAfter=8,
        fontName="Helvetica-Bold",
    )
    subheading_style = ParagraphStyle(
        "CustomSubheading",
        parent=styles["Heading2"],
        fontSize=11,
        textColor=text_color,
        spaceBefore=10,
        spaceAfter=4,
        fontName="Helvetica-Bold",
    )
    body_style = ParagraphStyle(
        "CustomBody",
        parent=styles["Normal"],
        fontSize=10,
        textColor=text_color,
        spaceAfter=6,
        leading=14,
    )
    mono_style = ParagraphStyle(
        "Mono",
        parent=styles["Normal"],
        fontSize=9,
        fontName="Courier",
        textColor=text_color,
        spaceAfter=4,
    )

    story = []

    # Title
    story.append(Paragraph("QUANTUM KERNEL RESEARCH PLATFORM", title_style))
    story.append(Paragraph("Experiment Report", heading_style))
    story.append(HRFlowable(width="100%", thickness=2, color=primary_color))
    story.append(Spacer(1, 0.3*cm))

    # Metadata
    story.append(Paragraph("Report Metadata", subheading_style))
    meta_data = [
        ["Experiment ID", str(experiment_data.get("id", "N/A"))],
        ["Name", str(experiment_data.get("name", "N/A"))],
        ["Status", str(experiment_data.get("status", "N/A"))],
        ["Model Type", str(experiment_data.get("model_type", "N/A"))],
        ["Created", str(experiment_data.get("created_at", "N/A"))],
        ["Generated", datetime.utcnow().strftime("%Y-%m-%d %H:%M UTC")],
    ]
    meta_table = Table(meta_data, colWidths=[5*cm, 12*cm])
    meta_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (0, -1), HexColor("#F0EEFF")),
        ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("GRID", (0, 0), (-1, -1), 0.5, grey),
        ("ROWBACKGROUNDS", (0, 0), (-1, -1), [white, HexColor("#F9F9FF")]),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ]))
    story.append(meta_table)
    story.append(Spacer(1, 0.5*cm))

    # Dataset section
    story.append(Paragraph("Dataset Configuration", heading_style))
    story.append(HRFlowable(width="100%", thickness=1, color=HexColor("#CCCCCC")))
    story.append(Spacer(1, 0.2*cm))
    dataset_rows = [
        ["Dataset", str(experiment_data.get("dataset_name", "N/A"))],
        ["Samples", str(experiment_data.get("n_samples", "N/A"))],
        ["Features", str(experiment_data.get("n_features", "N/A"))],
        ["Noise", str(experiment_data.get("noise", "N/A"))],
        ["Test Size", str(experiment_data.get("test_size", "N/A"))],
        ["Random Seed", str(experiment_data.get("random_seed", "N/A"))],
    ]
    ds_table = Table(dataset_rows, colWidths=[5*cm, 12*cm])
    ds_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (0, -1), HexColor("#F0EEFF")),
        ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("GRID", (0, 0), (-1, -1), 0.5, grey),
        ("ROWBACKGROUNDS", (0, 0), (-1, -1), [white, HexColor("#F9F9FF")]),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ]))
    story.append(ds_table)
    story.append(Spacer(1, 0.5*cm))

    # Model config
    story.append(Paragraph("Model Configuration", heading_style))
    story.append(HRFlowable(width="100%", thickness=1, color=HexColor("#CCCCCC")))
    story.append(Spacer(1, 0.2*cm))

    model_type = experiment_data.get("model_type", "")
    if "quantum" in model_type.lower():
        config_rows = [
            ["Qubits", str(experiment_data.get("n_qubits", "N/A"))],
            ["Circuit Depth", str(experiment_data.get("circuit_depth", "N/A"))],
            ["Input Scaling (alpha)", str(experiment_data.get("input_scaling", "N/A"))],
            ["Feature Map", str(experiment_data.get("feature_map_type", "N/A"))],
        ]
        story.append(Paragraph(
            "Mathematical Definition: K(x,z) = |&lt;phi(x)|phi(z)&gt;|² where |phi(x)&gt; = U(x)|0&gt;",
            body_style
        ))
        story.append(Paragraph(
            "Simulator: Qiskit StatevectorSampler (exact, noiseless simulation — NOT real quantum hardware)",
            body_style
        ))
    else:
        config_rows = [
            ["Kernel", str(experiment_data.get("classical_kernel", "N/A"))],
            ["C (Regularization)", str(experiment_data.get("svm_c", "N/A"))],
        ]

    cfg_table = Table(config_rows, colWidths=[5*cm, 12*cm])
    cfg_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (0, -1), HexColor("#F0EEFF")),
        ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("GRID", (0, 0), (-1, -1), 0.5, grey),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ]))
    story.append(cfg_table)
    story.append(Spacer(1, 0.5*cm))

    # Performance metrics
    story.append(Paragraph("Performance Metrics", heading_style))
    story.append(HRFlowable(width="100%", thickness=1, color=HexColor("#CCCCCC")))
    story.append(Spacer(1, 0.2*cm))

    acc = experiment_data.get("accuracy")
    prec = experiment_data.get("precision")
    rec = experiment_data.get("recall")
    f1 = experiment_data.get("f1_score")
    train_t = experiment_data.get("training_time")
    pred_t = experiment_data.get("prediction_time")

    metrics_rows = [
        ["Metric", "Value"],
        ["Accuracy", f"{acc:.4f}" if acc is not None else "N/A"],
        ["Precision", f"{prec:.4f}" if prec is not None else "N/A"],
        ["Recall", f"{rec:.4f}" if rec is not None else "N/A"],
        ["F1 Score", f"{f1:.4f}" if f1 is not None else "N/A"],
        ["Training Time", f"{train_t:.4f}s" if train_t is not None else "N/A"],
        ["Prediction Time", f"{pred_t:.4f}s" if pred_t is not None else "N/A"],
    ]
    m_table = Table(metrics_rows, colWidths=[5*cm, 12*cm])
    m_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), primary_color),
        ("TEXTCOLOR", (0, 0), (-1, 0), white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTNAME", (0, 1), (0, -1), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("GRID", (0, 0), (-1, -1), 0.5, grey),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [white, HexColor("#F9F9FF")]),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ]))
    story.append(m_table)

    # Kernel statistics (quantum only)
    k_mean = experiment_data.get("kernel_mean")
    k_var = experiment_data.get("kernel_variance")
    if k_mean is not None:
        story.append(Spacer(1, 0.5*cm))
        story.append(Paragraph("Kernel Statistics", heading_style))
        story.append(HRFlowable(width="100%", thickness=1, color=HexColor("#CCCCCC")))
        story.append(Spacer(1, 0.2*cm))
        ks_rows = [
            ["Statistic", "Value"],
            ["Kernel Mean", f"{k_mean:.6f}" if k_mean is not None else "N/A"],
            ["Kernel Variance", f"{k_var:.6f}" if k_var is not None else "N/A"],
            ["Kernel Std Dev", f"{experiment_data.get('kernel_std', 0):.6f}"],
            ["Effective Rank", f"{experiment_data.get('effective_rank', 0):.4f}"],
        ]
        ks_table = Table(ks_rows, colWidths=[5*cm, 12*cm])
        ks_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), HexColor("#43D9E6")),
            ("TEXTCOLOR", (0, 0), (-1, 0), white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTNAME", (0, 1), (0, -1), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 9),
            ("GRID", (0, 0), (-1, -1), 0.5, grey),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [white, HexColor("#F0FFFE")]),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ]))
        story.append(ks_table)

    # Limitations
    story.append(Spacer(1, 0.5*cm))
    story.append(Paragraph("Known Limitations and Notes", heading_style))
    story.append(HRFlowable(width="100%", thickness=1, color=HexColor("#CCCCCC")))
    story.append(Spacer(1, 0.2*cm))
    limitations = [
        "Quantum simulations are performed using an exact statevector simulator, not real quantum hardware.",
        "Simulation runtime scales exponentially with qubit count. Large experiments may be slow.",
        "Higher accuracy does not by itself demonstrate quantum advantage. Fair comparison requires identical data splits and preprocessing.",
        "Quantum kernel concentration is an experimental hypothesis, not a guaranteed outcome.",
        "Feature dimension is limited by qubit count. High-dimensional datasets require feature selection.",
    ]
    for lim in limitations:
        story.append(Paragraph(f"• {lim}", body_style))

    # Footer
    story.append(Spacer(1, 1*cm))
    story.append(HRFlowable(width="100%", thickness=1, color=HexColor("#CCCCCC")))
    story.append(Paragraph(
        f"Generated by Quantum Kernel Research Platform | {datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')}",
        ParagraphStyle("Footer", parent=styles["Normal"], fontSize=8, textColor=grey, alignment=TA_CENTER)
    ))

    doc.build(story)
    return buffer.getvalue()
