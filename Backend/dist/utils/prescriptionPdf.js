const escapePdfText = (input) => input
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
const wrapLine = (text, maxChars = 84) => {
    const clean = text.replace(/\s+/g, " ").trim();
    if (!clean)
        return [];
    const words = clean.split(" ");
    const lines = [];
    let current = "";
    for (const word of words) {
        if (!current) {
            current = word;
        }
        else if (current.length + 1 + word.length <= maxChars) {
            current += ` ${word}`;
        }
        else {
            lines.push(current);
            current = word;
        }
    }
    if (current)
        lines.push(current);
    return lines;
};
const formatDateShort = (iso) => {
    if (!iso)
        return "Not specified";
    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime()))
        return iso;
    return parsed.toISOString().slice(0, 10);
};
/**
 * Builds a standards-compliant multi-page PDF 1.4 prescription document
 * with zero external dependencies. Never fabricates doctor credentials or signatures.
 */
export const buildPrescriptionPdfBuffer = (rx) => {
    const lines = [];
    const pushWrapped = (text, opts) => {
        const wrapped = wrapLine(text, opts?.maxChars ?? 82);
        wrapped.forEach((chunk, index) => {
            lines.push({
                text: chunk,
                bold: opts?.bold,
                size: opts?.size ?? 10,
                spacingAfter: index === wrapped.length - 1 ? opts?.spacingAfter ?? 4 : 2,
            });
        });
    };
    // Clinic & Prescriber Header
    pushWrapped("PREGNACARE CLINICAL PRESCRIPTION", {
        bold: true,
        size: 15,
        maxChars: 60,
        spacingAfter: 6,
    });
    if (rx.doctorClinicName) {
        pushWrapped(rx.doctorClinicName, { bold: true, size: 12, spacingAfter: 3 });
    }
    if (rx.doctorClinicAddress) {
        pushWrapped(`Clinic Address: ${rx.doctorClinicAddress}`, {
            size: 10,
            spacingAfter: 4,
        });
    }
    const doctorHeadlineParts = [
        rx.doctorName ? `Prescribing Doctor: ${rx.doctorName}` : "Prescribing Doctor",
        rx.doctorQualification ? `(${rx.doctorQualification})` : "",
    ].filter(Boolean);
    pushWrapped(doctorHeadlineParts.join(" "), { bold: true, size: 11, spacingAfter: 3 });
    const regParts = [
        rx.doctorSpecialization ? `Specialization: ${rx.doctorSpecialization}` : "",
        rx.doctorRegistrationNumber
            ? `Medical Reg. No.: ${rx.doctorRegistrationNumber}`
            : "",
    ].filter(Boolean);
    if (regParts.length > 0) {
        pushWrapped(regParts.join(" | "), { size: 10, spacingAfter: 6 });
    }
    lines.push({
        text: "--------------------------------------------------------------------------------",
        size: 10,
        spacingAfter: 6,
    });
    // Patient & Prescription Meta
    pushWrapped(`Patient Name: ${rx.patientName || "PregnaCare Patient"}`, {
        bold: true,
        size: 11,
        spacingAfter: 3,
    });
    pushWrapped(`Prescription Date: ${formatDateShort(rx.prescriptionDate)} | Status: ${rx.status.toUpperCase()} | Prescription ID: ${rx.id}`, { size: 10, spacingAfter: 3 });
    if (rx.consultationNoteId) {
        pushWrapped(`Linked Consultation Record: ${rx.consultationNoteId}`, {
            size: 9,
            spacingAfter: 4,
        });
    }
    if (rx.status === "cancelled" && rx.discontinueReason) {
        pushWrapped(`Prescription Discontinued Reason: ${rx.discontinueReason}`, {
            bold: true,
            size: 10,
            spacingAfter: 6,
        });
    }
    lines.push({
        text: "--------------------------------------------------------------------------------",
        size: 10,
        spacingAfter: 8,
    });
    // Medications Section
    pushWrapped(`Rx Medications (${rx.medications.length})`, {
        bold: true,
        size: 12,
        spacingAfter: 6,
    });
    rx.medications.forEach((med, idx) => {
        const medStatusTag = med.status === "discontinued" ? " [DISCONTINUED]" : "";
        pushWrapped(`${idx + 1}. ${med.medicationName} - ${med.dosage}${medStatusTag}`, { bold: true, size: 11, spacingAfter: 2 });
        const scheduleParts = [
            `Frequency: ${med.frequency}`,
            `Route: ${(med.route || "oral").replace(/_/g, " ")}`,
            `Duration: ${med.duration}`,
            med.mealTiming
                ? `Meal Timing: ${med.mealTiming.replace(/_/g, " ")}`
                : "",
        ].filter(Boolean);
        pushWrapped(`   ${scheduleParts.join(" | ")}`, {
            size: 10,
            maxChars: 80,
            spacingAfter: 2,
        });
        if (med.startDate || med.endDate) {
            pushWrapped(`   Course Dates: Start ${formatDateShort(med.startDate)}${med.endDate ? ` to End ${formatDateShort(med.endDate)}` : ""}`, { size: 9, spacingAfter: 2 });
        }
        if (med.instructions) {
            pushWrapped(`   Instructions: ${med.instructions}`, {
                size: 10,
                maxChars: 80,
                spacingAfter: 3,
            });
        }
        if (med.status === "discontinued" && med.discontinueReason) {
            pushWrapped(`   Discontinued Note: ${med.discontinueReason} (${formatDateShort(med.discontinuedAt)})`, { bold: true, size: 9, maxChars: 80, spacingAfter: 4 });
        }
        else {
            lines.push({ text: "", size: 6, spacingAfter: 4 });
        }
    });
    if (rx.generalInstructions) {
        lines.push({
            text: "--------------------------------------------------------------------------------",
            size: 10,
            spacingAfter: 6,
        });
        pushWrapped("General Clinical Instructions:", {
            bold: true,
            size: 11,
            spacingAfter: 3,
        });
        pushWrapped(rx.generalInstructions, { size: 10, spacingAfter: 8 });
    }
    lines.push({
        text: "--------------------------------------------------------------------------------",
        size: 10,
        spacingAfter: 8,
    });
    // Authorized Verification Footer (only states persisted verification facts)
    if (rx.doctorVerified) {
        pushWrapped(`Electronically Verified by ${rx.doctorName || "Attending Doctor"}${rx.doctorRegistrationNumber ? ` (Reg. ${rx.doctorRegistrationNumber})` : ""}${rx.verifiedAt ? ` on ${formatDateShort(rx.verifiedAt)}` : ""}.`, { bold: true, size: 10, spacingAfter: 4 });
    }
    else {
        pushWrapped(`Issued via PregnaCare Care Management${rx.sharedAt ? ` | Shared with patient on ${formatDateShort(rx.sharedAt)}` : " | Pending formal verification"}.`, { size: 9, spacingAfter: 4 });
    }
    // Paginate lines onto US Letter / A4-friendly 612x792 pages
    const pageHeight = 792;
    const topMargin = 748;
    const bottomMargin = 54;
    const pages = [];
    let streamOps = [];
    let y = topMargin;
    for (const item of lines) {
        const size = item.size ?? 10;
        const stepDown = size + (item.spacingAfter ?? 4);
        if (y - stepDown < bottomMargin && streamOps.length > 0) {
            pages.push(streamOps.join("\n"));
            streamOps = [];
            y = topMargin;
        }
        if (item.text) {
            const font = item.bold ? "/F2" : "/F1";
            streamOps.push(`BT ${font} ${size} Tf 50 ${y.toFixed(1)} Td (${escapePdfText(item.text)}) Tj ET`);
        }
        y -= stepDown;
    }
    if (streamOps.length > 0 || pages.length === 0) {
        pages.push(streamOps.join("\n"));
    }
    // Assemble PDF Objects:
    // 1: Catalog, 2: Pages, 3: F1 Helvetica, 4: F2 Helvetica-Bold, then pairs of (Page, Content)
    const objects = [];
    objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
    const pageRefs = [];
    const firstPageObjId = 5;
    pages.forEach((_, idx) => {
        pageRefs.push(`${firstPageObjId + idx * 2} 0 R`);
    });
    objects.push(`2 0 obj\n<< /Type /Pages /Kids [${pageRefs.join(" ")}] /Count ${pages.length} >>\nendobj\n`);
    objects.push("3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n");
    objects.push("4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n");
    pages.forEach((contentStream, idx) => {
        const pageObjId = firstPageObjId + idx * 2;
        const contentObjId = pageObjId + 1;
        objects.push(`${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 ${pageHeight}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj\n`);
        const contentBytes = Buffer.byteLength(contentStream, "utf8");
        objects.push(`${contentObjId} 0 obj\n<< /Length ${contentBytes} >>\nstream\n${contentStream}\nendstream\nendobj\n`);
    });
    const chunks = ["%PDF-1.4\n"];
    const offsets = [0];
    let byteOffset = Buffer.byteLength(chunks[0], "utf8");
    for (const obj of objects) {
        offsets.push(byteOffset);
        chunks.push(obj);
        byteOffset += Buffer.byteLength(obj, "utf8");
    }
    const xrefOffset = byteOffset;
    chunks.push(`xref\n0 ${objects.length + 1}\n`);
    chunks.push("0000000000 65535 f \n");
    for (let i = 1; i < offsets.length; i++) {
        chunks.push(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
    }
    chunks.push(`trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);
    return Buffer.from(chunks.join(""), "utf8");
};
//# sourceMappingURL=prescriptionPdf.js.map