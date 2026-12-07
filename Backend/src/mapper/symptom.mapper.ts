import {
  ISymptomDocument,
  SymptomSeverity,
} from "../models/symptom.model.js";
import { SymptomDTO } from "../dtos/symptom.dto.js";

const HIGH_CONCERN_KEYWORDS = [
  "bleeding",
  "spotting",
  "hemorrhage",
  "difficulty breathing",
  "shortness of breath",
  "trouble breathing",
  "chest pain",
  "blurred vision",
  "vision change",
  "fetal movement",
  "reduced movement",
  "fluid leak",
  "water broke",
  "seizure",
  "fainting",
];

const SEVERE_CONCERN_KEYWORDS = [
  "headache",
  "swelling",
  "edema",
  "abdominal pain",
  "stomach pain",
  "cramps",
  "cramping",
  "vomiting",
  "dizziness",
  "fever",
];

export const evaluateSymptomSafety = (
  symptomName: string,
  severity: SymptomSeverity,
  notes?: string
): { isUrgentWarning: boolean; urgentWarningMessage?: string } => {
  const combined = `${symptomName} ${notes ?? ""}`.toLowerCase();

  const hasAlwaysUrgentKeyword = HIGH_CONCERN_KEYWORDS.some((keyword) =>
    combined.includes(keyword)
  );

  const hasSeverityDependentKeyword = SEVERE_CONCERN_KEYWORDS.some((keyword) =>
    combined.includes(keyword)
  );

  const isHighSeverity = severity === "severe" || severity === "very_severe";

  if (
    hasAlwaysUrgentKeyword ||
    (isHighSeverity && hasSeverityDependentKeyword) ||
    severity === "very_severe"
  ) {
    return {
      isUrgentWarning: true,
      urgentWarningMessage:
        "This symptom may require prompt medical attention during pregnancy. Please contact your doctor or seek urgent care right away if you feel unwell or symptoms worsen.",
    };
  }

  return { isUrgentWarning: false };
};

export const formatDateOnlyUTC = (date: Date): string =>
  date.toISOString().slice(0, 10);

export const toSymptomDTO = (doc: ISymptomDocument): SymptomDTO => {
  const safety = evaluateSymptomSafety(
    doc.symptomName,
    doc.severity,
    doc.notes
  );

  return {
    id: doc._id.toString(),
    symptomName: doc.symptomName,
    category: doc.category,
    severity: doc.severity,
    date: formatDateOnlyUTC(doc.date),
    time: doc.time,
    notes: doc.notes,
    isUrgentWarning: safety.isUrgentWarning,
    urgentWarningMessage: safety.urgentWarningMessage,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
};
