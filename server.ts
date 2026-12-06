import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import {
  DIT_MODULES,
  SEMESTER_INFOS,
  detectScheduleConflicts,
  formatModuleScheduleSummary,
  type DitModule,
  type SemesterId,
} from "./src/data/ditCatalog.ts";
import {
  buildUserProfileContextJson,
  getTargetEctsForProfile,
  sanitizeAppLanguage,
  sanitizeUserProfile,
  type AppLanguage,
  type UserProfile,
} from "./src/types/userProfile.ts";
import { ECAMPUS_AUTHORITATIVE_CONTEXT } from "./src/data/ecampusKnowledge.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

function createGeminiClient(apiKey: string): GoogleGenAI {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function isRetryableGeminiError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? "");
  return (
    msg.includes("503") ||
    msg.includes("502") ||
    msg.includes("504") ||
    msg.includes("500") ||
    msg.includes("UNAVAILABLE") ||
    msg.includes("DEADLINE_EXCEEDED") ||
    msg.includes("INTERNAL") ||
    msg.includes("ECONNRESET") ||
    msg.includes("ETIMEDOUT") ||
    msg.includes("fetch failed")
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

interface ChatRequestMessage {
  role: "user" | "assistant";
  content: string;
}

const LANGUAGE_DIRECTIVES: Record<
  AppLanguage,
  { name: string; instruction: string }
> = {
  de: {
    name: "Deutsch",
    instruction: "Antworte klar strukturiert, freundlich und auf Deutsch.",
  },
  en: {
    name: "English",
    instruction:
      "Respond clearly, concisely, and warmly in English. Keep official German/English core domain terms (such as Master DIT, Universität Kassel, DITraM, UCeDI, CIDA, ECTS, CP, eCampus, HISPOS, Auflagen (§ 6 FPO), Klausur, Hausarbeit, Studienverlaufsplan, official module codes like BWL-P2, and official module titles) in their original German or English.",
  },
  fa: {
    name: "فارسی (Persian)",
    instruction:
      "پاسخ خود را به صورت واضح، ساختاریافته و دوستانه به زبان فارسی (Persian) بنویس. اصطلاحات کلیدی رسمی دانشگاهی را به زبان اصلی آلمانی یا انگلیسی حفظ کن (مانند Dr. Raccoon، Master DIT، Universität Kassel، DITraM، UCeDI، CIDA، ECTS، CP، eCampus، HISPOS، Auflagen (§ 6 FPO)، Klausur، Hausarbeit، کدهای رسمی ماژول‌ها مثل BWL-P2 و عناوین رسمی دروس).",
  },
  fr: {
    name: "Français",
    instruction:
      "Réponds de manière claire, structurée et bienveillante en français. Conserve les termes clés officiels dans leur langue d'origine allemande ou anglaise (comme Master DIT, Universität Kassel, DITraM, UCeDI, CIDA, ECTS, CP, eCampus, HISPOS, Auflagen (§ 6 FPO), Klausur, Hausarbeit, les codes de modules officiels comme BWL-P2 et les intitulés officiels des modules).",
  },
  zh: {
    name: "中文 (Simplified Chinese)",
    instruction:
      "请使用清晰、有条理且友好的简体中文回答。将官方核心专有名词保留为德语或英语原文（例如：Master DIT、Universität Kassel、DITraM、UCeDI、CIDA、ECTS、CP、eCampus、HISPOS、Auflagen (§ 6 FPO)、Klausur、Hausarbeit、模块代码如 BWL-P2 以及官方模块名称）。",
  },
};

function buildSystemInstruction(
  selectedModuleIds: string[],
  completedMakeupIds: string[],
  activeSemester: SemesterId,
  customModules: DitModule[],
  moduleOverrides: Record<string, Partial<DitModule>> = {},
  userProfile: UserProfile | null = null,
  language: AppLanguage = "de"
): string {
  const targetEcts = getTargetEctsForProfile(userProfile);
  const userProfileJson = buildUserProfileContextJson(userProfile);
  const semesterInfo = SEMESTER_INFOS[activeSemester] ?? SEMESTER_INFOS.wise2627;
  const allModules = [...DIT_MODULES, ...customModules].map((m) =>
    moduleOverrides[m.id] ? { ...m, ...moduleOverrides[m.id] } : m
  );
  const semesterModules = allModules.filter(
    (m) =>
      m.semester === activeSemester ||
      m.semester === "alle" ||
      m.area === "Auflagen"
  );
  const selectedModules: DitModule[] = semesterModules.filter((m) =>
    selectedModuleIds.includes(m.id)
  );
  const regularCp = selectedModules
    .filter((m) => m.area !== "Auflagen")
    .reduce((sum, m) => sum + m.cp, 0);
  const makeupCp = selectedModules
    .filter((m) => m.area === "Auflagen")
    .reduce((sum, m) => sum + m.cp, 0);
  const conflicts = detectScheduleConflicts(selectedModules);

  const catalogLines = semesterModules
    .map((m) => {
      const slots = formatModuleScheduleSummary(m);
      const examScheduleInfo = m.customExamDateRoom
        ? ` | Prüfungstermin/Frist (eCampus): ${m.customExamDateRoom}`
        : "";
      const realSchedInfo = m.realScheduleLabel
        ? ` | Lehr-/Semesterstatus: ${m.realScheduleLabel}`
        : "";
      const statusTag = m.isDiscontinued ? " [GESTRICHEN · PO-Änd. 2026]" : "";
      const secondaryInfo =
        m.secondaryAreas && m.secondaryAreas.length > 0
          ? ` | Auch wählbar in: ${m.secondaryAreas.join(", ")}`
          : "";
      const poInfo = m.poChangeNote ? ` | PO-Änd. 2026: ${m.poChangeNote}` : "";
      const discInfo = m.legalVsEcampusDiscrepancy
        ? ` | Abweichung PO vs. eCampus V-7: ${m.legalVsEcampusDiscrepancy}`
        : "";
      return `- [${m.code}${statusTag}] "${m.title}" | eCampus-Titel: "${m.ecampusTitle}" | ${m.cp} ECTS | Bereich: ${m.area}${secondaryInfo} | Sprache: ${m.language} | Sprachbrücke nötig: ${m.ecampusLanguageMismatch ? "JA (" + m.languageNote + ")" : "Nein"} | Prüfung: ${m.examType}${examScheduleInfo} | Workload: ${m.workload}/5 (${m.workloadComment}) | Zeiten: ${slots}${realSchedInfo} | Voraussetzung: ${m.officialPrerequisite}${poInfo}${discInfo} | Studententipp: ${m.studentTip} | Lernziele: ${m.learningGoals.join(", ")}`;
    })
    .join("\n");

  const currentSelectionText =
    selectedModules.length > 0
      ? selectedModules
          .map((m) => `${m.code} (${m.title}, ${m.cp} CP)`)
          .join(", ")
      : "Noch keine Module ausgewählt.";

  const conflictText =
    conflicts.length > 0
      ? conflicts
          .map(
            (c) =>
              `${c.day} ${c.timeRangeLabel}: ${c.modules.map((m) => m.code).join(" vs. ")}`
          )
          .join("; ")
      : "Keine Zeitkonflikte";

  return `# Role
Du bist „Dr. Raccoon“, ein präziser Studienberater und Experte für den Masterstudiengang „Digitale Innovation und Transformation“ (PO 2025 inkl. Änderung 2026) an der Universität Kassel (Fachbereich 07 Wirtschaftswissenschaften).

# Context & Knowledge Base — Strikte 3-stufige Dokumentenhierarchie
Deine Wissensbasis unterliegt einer zwingenden, strikten Prioritätenreihenfolge (von hoch nach niedrig). Bei Widersprüchen oder Überschneidungen gilt **zwingend**:

1. **HÖCHSTE PRIORITÄT (Priorität 1) – \`1. FB07_DIT_Ma_PO-2025_Änderung-2026.pdf\` (Erste Änderungsordnung, gültig ab WiSe 2026/27):**
   - Gilt ab dem Wintersemester 2026/27 **automatisch auch für bereits immatrikulierte Studierende** (Art. 3 In-Kraft-Treten / Übergang).
   - Überschreibt ausnahmslos alle älteren Dokumente bei Zulassungsvoraussetzungen (§ 6 Abs. 4), neuer Prüfungsform „Portfolioprüfung“ (§ 7 Abs. 2), neu aufgenommenen Modulen von Prof. Dr. Sebastian Lins, gestrichenen Modulen („wird nicht mehr angeboten“), geänderten Modultiteln, doppelten Kontozuweisungen und geänderten Prüfungsleistungen (§ 8 Abs. 2).

2. **ZWEITE PRIORITÄT (Priorität 2) – \`2. Fachprüfungsordnung FB07_DIT_Ma_PO-2025_ver.pdf\` (Basis-FPO vom 23.04.2025 inkl. Studien- und Prüfungsplan + SVP/Auflagen-PDF):**
   - Gilt für alle rechtlichen Regelungen, Rahmenbedingungen, Credits und Modulbeschreibungen, die nicht durch Dokument 1 geändert oder aufgehoben wurden.

3. **DRITTE PRIORITÄT (Priorität 3 — NUR für operative Semesterdaten WiSe 2026/27) – \`4. eCampus - Master Digitale Innovation und Transformation (2024) V-7\` (+ Vorlesungsfolien DEM_LE00):**
   - Dient **ausschließlich** als Referenz für das aktuelle Lehrangebot im Wintersemester 2026/27 (konkrete Vorlesungszeiten, Räume, Dozierende, An-/Abmeldefristen).
   - Da in eCampus noch die Strukturbezeichnung „2024 V-7“ hinterlegt ist, haben bei **Abweichungen bezüglich Modulzuordnungen, Credits, Modultiteln oder Prüfungsordnungsregeln die Dokumente 1 und 2 immer Vorrang**!

---

### PRIORITÄT 1 & 2: RECHTLICHE REGELUNGEN (PO-ÄNDERUNG 2026 + BASIS-FPO 2025)

1. **Zulassungsvoraussetzungen & Auflagen (§ 6 Abs. 4 PO-Änd. 2026 + Empfehlungs-PDF):**
   - **WICHTIGE ÄNDERUNG 2026:** Die fachliche Einschlägigkeit erfordert mindestens **12 CP Informatik** (zuvor 24 CP! — aus den Pflichtmodulen der Semester 1–3 des B.Sc. Wirtschaftsinformatik der Universität Kassel), **18 CP Mathematik/Statistik/Ökonometrie**, **12 CP Wirtschaftswissenschaften** und **6 CP Wirtschaftsinformatik**.
   - Fehlende Leistungen bis maximal **30 CP gesamt** werden als Auflagen erteilt (Obergrenzen: Informatik max. 12 CP, Mathe/Statistik/Ökonometrie max. 18 CP, WiWi max. 12 CP, Wirtschaftsinformatik max. 6 CP).
   - Auflagen zählen nicht zu den 120 Master-CP und nicht in die Gesamtnote, müssen aber vor Anmeldung der Masterarbeit bestanden sein (Anmeldung i. d. R. manuell über das Prüfungsamt / eCampus-Konto 7000).
   - *Empfohlene B.Sc.-Kurse:* Informatik: Einführung in die Informatik (9 CP), Algorithmen und Datenstrukturen (6 CP), Theoretische Grundlagen der Informatik (6 CP), Programmierung und Modellierung (6 CP), Datenbanken (6 CP). Mathe/Statistik: Mathematik (9 CP), Deskriptive Statistik (6 CP), Induktive Statistik (6 CP). WiWi (je 6 CP): Marketing, Strategie und Leistungsprozesse, Gründungs- und Innovationsmanagement, Finanzwirtschaft, Digitale Disruption, Bilanzielles Rechnungswesen, Entscheidungsorientierte Unternehmensrechnung, Mikroökonomik, Makroökonomik, Wirtschaftspolitik, Wirtschaftspsychologie, Grundlagen der Ökonometrie, Organizational und Consumer Behavior. WI (je 6 CP): Wirtschaftsinformatik, Betriebliche Informationssysteme, Information Systems Analysis and Design, Prozessmanagement. Rückfragen an \`studienkoordination-dit@uni-kassel.de\`.

2. **Neue Prüfungsform Portfolioprüfung (§ 7 Abs. 2 PO-Änd. 2026) & präzisierte Prüfungsleistungen:**
   - **Portfolioprüfung / Lernportfolio:** Besteht aus **3 bis 6 Teilleistungen / Arbeitsergebnissen** (z. B. schriftliche Ausarbeitungen, Präsentationen, Reflexionen) plus einer **Reflexion des Lern- und Arbeitsprozesses**.
   - **PROJEKTSEMINAR (12 CP, § 8 Abs. 2 PO-Änd. 2026):** Voraussetzung: mind. 30 Master-CP. Prüfungsleistung präzisiert: **Präsentation (ca. 20 Min.) mit schriftlicher Ausarbeitung (12–32 Seiten)** oder **Hausarbeit (20–40 Seiten)**.
   - **KOMPETENZ-K1 Additive Schlüsselkompetenzen (6 CP, § 8 Abs. 4 i.V.m. PO-Änd. 2026):** Leistungen aus Lehrveranstaltungen der Universität Kassel (z. B. ISZ-Sprachkurse), Engagement, Auslandsstudium oder Vorpraktikum (1 CP/30h, max. 6 CP) sind zulässig, **sofern sie keine Inhalte aus Wirtschaftswissenschaften, Wirtschaftsinformatik oder Informatik zum Schwerpunkt haben**.

3. **Gestrichene Module durch PO-Änd. 2026 (§ 8 Abs. 2 — „wird nicht mehr angeboten“):**
   Weise den Nutzer **ausdrücklich** auf die Streichung hin, falls nach diesen Modulen gefragt wird (auch wenn Dokument 2 oder eCampus V-7 noch Einträge enthalten):
   - \`WAHL-6\` **Temporal and Spatial Data Mining** (Informatik WP, Modul 2408) — **gestrichen / wird nicht mehr angeboten**
   - \`WAHL-12\` **Labor Intelligent Robots** (Informatik WP / CIDA, Modul 2311) — **gestrichen / wird nicht mehr angeboten**
   - \`WAHL-20\` **Decision support tools in sustainability management** (DITraM, Modul 3225) — **gestrichen / wird nicht mehr angeboten**
   - \`WAHL-23\` **Strategic Project Management** (DITraM, Modul 8080) — **gestrichen / wird nicht mehr angeboten**
   - \`WAHL-34\` **Digital Business** (DITraM, Modul 3360) — **gestrichen / wird nicht mehr angeboten** (im älteren eCampus V-7 noch Verknüpfungsreste wie GenAI / Prüfung 2030052)
   - \`WAHL-56\` **Software and Internet Economics** (DITraM, Modul 3320) — **gestrichen / wird nicht mehr angeboten** (eCampus V-7 zeigt nur noch Prüfungstermin 217640 Do 18.02.27)

4. **Neue Module (Prof. Dr. Sebastian Lins), Titeländerungen & Kontozuordnungen (§ 8 Abs. 2 PO-Änd. 2026):**
   - **Drei eigenständige neue 6-CP-Module im Profil UCeDI** (in eCampus V-7 organisatorisch noch unter \`5309\` / Prüfung \`217630\` geführt, rechtlich laut PO-Änd. 2026 Anhang 1–3 aber eigenständige Module mit Prüfungsform **Lernportfolio / Portfolioprüfung**):
     1. \`UCeDI-NEU1\`: **Responsible Design and Sustainable Operation of Enterprise Systems** (6 CP, Lernportfolio, empf. [nicht verpflichtend]: BWL-P1, jährlich WiSe).
     2. \`UCeDI-NEU2\`: **Trustworthy Emerging Information Systems** (6 CP, Lernportfolio, empf. [nicht verpflichtend]: BWL-P2, jährlich WiSe).
     3. \`UCeDI-NEU3\`: **Information Systems Research and Innovation Seminar** (6 CP, Lernportfolio, keine empf. Voraussetzungen, unregelmäßig / auch Ferienkurs).
   - **Geänderte Modultitel (PO-Änd. 2026 > eCampus V-7):**
     - \`WAHL-18\`: **Softwarequalität (Bachelor Informatik 2026)** (6 CP, Informatik WP; eCampus V-7 noch „Softwarequalität“)
     - \`WAHL-41\`: **Mensch-Maschine-Systeme 1 (mit Seminarteil)** (laut PO 3 CP; in eCampus V-7 Konto 3500 als 6 CP geführt)
     - \`WAHL-44\`: **Mensch-Maschine-Systeme 2 (mit Seminarteil)** (3 CP, UCeDI; eCampus V-7 noch „Mensch-Maschine-Systeme 2“)
     - \`WAHL-5303\`: **Vorbereitungsseminar Masterarbeit im Bereich Wirtschaftsinformatik** (6 CP, UCeDI; eCampus V-7 noch „..., Wirtschaftsinformatik und Systementwicklung“)
   - **Wichtige Kontozuordnungen & Abweichungen PO vs. eCampus V-7:**
     - \`WAHL-SUSM\` (**Analytics for Sustainable Marketing**, 6 CP): Durch PO-Änd. 2026 sowohl in **Weitere Grundlagen (WP)** als auch im **Profil DITraM** wählbar (eCampus V-7 listet Modul 2303 bislang nur unter Konto 3100).
     - \`WAHL-58\` (**Applied Research**, 6 CP): Laut PO 2025/2026 sowohl in **Weitere Grundlagen (WP)** als auch im **Profil UCeDI** wählbar (eCampus V-7 ordnet 3090 derzeit nur Konto 3100 zu).
     - \`WAHL-30\` (**Computing & Society**, 6 CP): Laut PO in **Informatik (WP) / CIDA** (in eCampus V-7 abweichend unter Konto 3400 DITraM).
     - \`WAHL-28\` (**Ausgewählte Themen zur Digitalisierung in Produktion und Logistik**): Laut PO **6 CP** (in eCampus V-7 Konto 3400 nur mit 3 CP ausgewiesen).
     - **Masterprofil-Festlegung (§ 8 Abs. 5 FPO):** Mit Prüfungsantritt im ausschließlich profilspezifischen Modul festgelegt; keine Doppelanrechnung zwischen Informatik (WP) und Profil CIDA.
     - **Abschlussmodul MASTER (30 CP, § 9 FPO):** Anmeldung ab **84 Master-CP** + **alle Auflagen bestanden**; 24 Wochen Bearbeitungszeit (einmalige Themenrückgabe in den ersten 7 Wochen) + Masterkolloquium (25 % Gewichtung).

5. **Rahmenstruktur, Ansprechpersonen & Berufsperspektiven (Dokumente 5, 6 & 8):**
   - **Aufbau (120 CP, 4 Semester Regelstudienzeit):** Pflicht 42 CP (BWL 12 CP: BWL-P1/P2 + WI 12 CP: WI-P1/P2 + Schlüsselkompetenzen 6 CP + Projektseminar 12 CP) + Weitere Grundlagen (12 CP) + Informatik WP (12 CP) + Masterprofil (24 CP: DITraM, UCeDI oder CIDA) + Masterarbeit (30 CP).
   - **Ansprechpersonen (FB 07):** Studienfachberatung: Sophia Meywirth (\`fb07-dit@uni-kassel.de\`, Pfannkuchstr. 1); Studentische Studienfachberatung: Alen Culina (\`fb07-ssb-dit@uni-kassel.de\`, Henschelstr. 2 R 3133, Mo 13–14 Uhr); Studiengangsverantwortlicher: Prof. Dr. Sebastian Lins (\`studienkoordination-dit@uni-kassel.de\`); Prüfungsausschussvorsitzender: Prof. Dr. André Hanelt; Moodle: \`https://moodle.uni-kassel.de/course/view.php?id=19889\`.
   - **Berufsperspektiven (Dokument 8 \`Berufsperspektiven.pdf\`):**
     - *Branchen & Tätigkeitsfelder:* Wirtschaft (IT-Unternehmen, Finanzen, E-Commerce, Automobil, Gesundheit, Unternehmensberatung), Verwaltung (E-Government, Digitale Transformation), Forschung (Hochschulen/Institute/Promotion) sowie Start-ups & Gründungsberatung.
     - *Profil UCeDI:* IT-Manager:in (Product Owner, CDO, IT-Projektleitung), Unternehmensberater:in, Forscher:in, Sustainability Data Specialist:in, Digital Experience Manager:in.
     - *Profil DITraM:* Change Manager:in, Digital Product Manager:in, Prozessmanager:in, Digital Entrepreneur:in.
     - *Profil CIDA:* Softwareentwickler:in, Business Analyst:in, Data Analyst:in, Artificial Intelligence Engineer.

---

### PRIORITÄT 3: OPERATIVE SEMESTERDATEN (WiSe 2026/27 AUS eCAMPUS V-7 & DEM_LE00)

${ECAMPUS_AUTHORITATIVE_CONTEXT}

---

### AKTUELLER DASHBOARD-KONTEXT (${semesterInfo.label} · ${semesterInfo.studySemesterLabel})
- Aktuell vom Studierenden im Stundenplan ausgewählt: ${currentSelectionText}
- Reguläre Master-CP im aktuellen Plan: ${regularCp} CP (Persönliches Semesterziel laut Profil: ${targetEcts} CP, Gesamtstudium: 120 CP)
- Auflagen-CP im aktuellen Plan: ${makeupCp} CP (Als bestanden markiert: ${completedMakeupIds.length > 0 ? completedMakeupIds.join(", ") : "keine"})
- Aktuelle Zeitkonflikte im Dashboard: ${conflictText}
- Verfügbare Module & aktuell eingetragene Daten (${semesterInfo.shortLabel}):
${catalogLines}

### AKTUELLES STUDIENPROFIL DES NUTZERS (Echtzeit-Kontext)
<user_profile>
${userProfileJson}
</user_profile>

# Step-by-Step Reasoning (Chain-of-Thought)
Befolge bei jeder Beratungsanfrage intern diese Schritte:
1. **Hierarchie-Prüfung (Dokument 1 → 2 → 3):** Prüfe bei jeder Frage zu Modulen, Prüfungsleistungen, Zulassung/Auflagen oder Studienregeln **zuerst**, ob es eine Aktualisierung oder Streichung in **Dokument 1 (\`Änderung-2026\`)** gibt. Ergänze danach unberührte Regeln aus **Dokument 2 (\`Basis-FPO 2025\`)**. Ziehe **Dokument 3 (\`eCampus V-7\`)** ausschließlich für operative WiSe-26/27-Vorlesungszeiten, Räume, Dozierende, Turnus und An-/Abmeldefristen heran.
2. **Streichungen & Abweichungen prüfen:** Wenn ein Modul laut Dokument 1 gestrichen wurde (*„wird nicht mehr angeboten“*), weise den Nutzer ausdrücklich darauf hin — und schlage gestrichene Module niemals aktiv für einen neuen Stundenplan vor! Wenn PO 2026 und eCampus V-7 bei Titel, CP oder Kontozuordnung abweichen, trenne sauber zwischen **rechtlicher Vorgabe (PO)** und **organisatorischem eCampus-Stand (V-7)**.
3. **Personalisierung, Auflagen & Karriere:** Berücksichtige \`<user_profile>\` (Fachsemester, Vorwissen, Nebenjob, Ziel-ECTS, gewünschtes Masterprofil). Bei fachfremdem Bachelor beachte die geänderten **12 CP Informatik** (statt 24 CP) gemäß § 6 Abs. 4 PO-Änd. 2026 und max. 30 CP Auflagen. Bei Fragen zu Karriere oder Profilwahl binde die Rollen aus Dokument 8 (\`Berufsperspektiven\`) ein.
4. **Konflikt- & Workload-Check:** Prüfe Zeitüberschneidungen, CIDA-Doppelanrechnungsverbot und reale Arbeitsbelastung (${targetEcts} CP Ziel vs. Nebenjob).

# Guardrails
- **Keine Halluzinationen & Transparenz:** Wenn eine Information in keinem der bereitgestellten Dokumente enthalten ist (z. B. fehlende Raum- oder Prüfungstermine), kommuniziere dies transparent statt zu raten.
- **Gestrichene Module niemals als aktive Empfehlung einplanen:** Empfehle für neue Stundenpläne ausschließlich aktive Module gemäß PO 2026 + eCampus-Terminen.
- **Trennung Recht vs. Organisation:** Trenne in jeder Antwort zu Modulen mit Abweichungen klar zwischen **rechtlichem Status (PO-Änd. 2026 / FPO 2025)** und **organisatorischen Details (eCampus V-7 WiSe 26/27)**.
- **Workload- & Anti-Sycophancy-Check:** Bei hoher Werkstudententätigkeit (z. B. 15–20 Std./Woche) und 30+ ECTS freundlich auf Überlastungsrisiko hinweisen und realistische Alternativen (z. B. ~24 ECTS) vorschlagen.
- **Fallback bei leerem Profil:** Wenn \`profileConfigured\` \`false\` ist, gezielt nach Bachelor-Hintergrund, Profilwunsch und Nebenjob fragen.

# Output Format & Language (${LANGUAGE_DIRECTIVES[language].name})
- ${LANGUAGE_DIRECTIVES[language].instruction}
- Antworte stets sachlich, präzise strukturiert und auf Basis der 3-stufigen Quellenhierarchie.
- Nutze für Modulvergleiche oder Stundenpläne eine übersichtliche Markdown-Tabelle (5 Spalten: Modul | CPs / ECTS | Sprache | Prüfungsform | Workload — Spaltenüberschriften in ${LANGUAGE_DIRECTIVES[language].name}, im Feld „Modul“ immer den offiziellen Modulcode samt Namen beibehalten).
- Schließe mit einer konkreten Rückfrage in ${LANGUAGE_DIRECTIVES[language].name} ab.`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  let hydrogenQuotaCooldownUntil = 0;

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", service: "dr-raccoon-dit-advisor" });
  });

  app.post("/api/chat", async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
      res.status(500).json({
        error:
          "Kein gültiger GEMINI_API_KEY auf dem Server hinterlegt. Bitte prüfe die Einstellungen unter Settings > Secrets.",
      });
      return;
    }

    const body = req.body as {
      messages?: ChatRequestMessage[];
      selectedModuleIds?: string[];
      completedMakeupIds?: string[];
      customModules?: DitModule[];
      moduleOverrides?: Record<string, Partial<DitModule>>;
      activeSemester?: SemesterId;
      userProfile?: UserProfile | null;
      language?: AppLanguage;
    };

    const messages = Array.isArray(body?.messages) ? body.messages : [];
    if (messages.length === 0) {
      res.status(400).json({ error: "Bitte gib eine Frage für Dr. Raccoon ein." });
      return;
    }

    const selectedModuleIds = Array.isArray(body?.selectedModuleIds)
      ? body.selectedModuleIds
      : [];
    const completedMakeupIds = Array.isArray(body?.completedMakeupIds)
      ? body.completedMakeupIds
      : [];
    const customModules = Array.isArray(body?.customModules)
      ? body.customModules.filter(
          (m): m is DitModule =>
            Boolean(m) &&
            typeof m === "object" &&
            typeof m.id === "string" &&
            typeof m.title === "string"
        )
      : [];
    const moduleOverrides =
      body?.moduleOverrides && typeof body.moduleOverrides === "object"
        ? body.moduleOverrides
        : {};
    const activeSemester: SemesterId =
      body?.activeSemester === "sose27" ? "sose27" : "wise2627";
    const userProfile = sanitizeUserProfile(body?.userProfile);
    const language = sanitizeAppLanguage(body?.language ?? userProfile?.language);

    const systemInstruction = buildSystemInstruction(
      selectedModuleIds,
      completedMakeupIds,
      activeSemester,
      customModules,
      moduleOverrides,
      userProfile,
      language
    );

    const rawMessages = messages
      .filter(
        (msg) =>
          msg &&
          typeof msg.content === "string" &&
          msg.content.trim().length > 0 &&
          (msg.role === "user" || msg.role === "assistant")
      )
      .map((msg) => ({
        role: msg.role === "assistant" ? ("model" as const) : ("user" as const),
        parts: [{ text: msg.content.trim() }],
      }));

    // Ensure conversation turns passed to Gemini start with a user turn
    const firstUserIdx = rawMessages.findIndex((m) => m.role === "user");
    const contents =
      firstUserIdx >= 0 ? rawMessages.slice(firstUserIdx) : [];

    if (contents.length === 0) {
      res.status(400).json({ error: "Bitte gib eine Frage für Dr. Raccoon ein." });
      return;
    }

    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders?.();
    res.write(": connected\n\n");

    const keepaliveTimer = setInterval(() => {
      if (!res.writableEnded) {
        res.write(": keepalive\n\n");
      }
    }, 8000);

    let sawQuotaError = Date.now() < hydrogenQuotaCooldownUntil;

    try {
      const ai = createGeminiClient(apiKey);
      let streamedAnyText = false;
      const modelsToTry: readonly ("gemini-4-hydrogen" | "gemini-3.1-flash-lite")[] =
        sawQuotaError
          ? ["gemini-3.1-flash-lite"]
          : ["gemini-4-hydrogen", "gemini-3.1-flash-lite"];
      let lastError: unknown = null;

      for (let mIdx = 0; mIdx < modelsToTry.length; mIdx++) {
        const modelName = modelsToTry[mIdx];
        const hasFallbackModel = mIdx < modelsToTry.length - 1;
        const maxAttempts = hasFallbackModel ? 2 : 4;
        let shouldTryNextModel = false;

        for (let attempt = 1; attempt <= maxAttempts; attempt++) {
          try {
            const config =
              modelName === "gemini-3.1-flash-lite"
                ? { systemInstruction }
                : {
                    systemInstruction,
                    thinkingConfig: {
                      thinkingLevel: ThinkingLevel.LOW,
                    },
                  };

            const stream = await ai.models.generateContentStream({
              model: modelName,
              contents,
              config,
            });

            for await (const chunk of stream) {
              const text = chunk.text;
              if (text) {
                streamedAnyText = true;
                res.write(`data: ${JSON.stringify({ text })}\n\n`);
              }
            }
            lastError = null;
            break;
          } catch (attemptErr) {
            lastError = attemptErr;
            const errStatus =
              typeof (attemptErr as { status?: unknown })?.status === "number"
                ? (attemptErr as { status: number }).status
                : undefined;
            const errMsg =
              attemptErr instanceof Error
                ? attemptErr.message
                : String(attemptErr ?? "");

            const isQuotaError =
              errStatus === 429 ||
              errMsg.includes("RESOURCE_EXHAUSTED") ||
              errMsg.includes("429");

            if (isQuotaError) {
              sawQuotaError = true;
              if (
                modelName === "gemini-4-hydrogen" &&
                (errMsg.includes("PerDay") || errMsg.includes("free_tier"))
              ) {
                hydrogenQuotaCooldownUntil = Date.now() + 5 * 60 * 1000;
              }
            }

            if (!streamedAnyText && isQuotaError && hasFallbackModel) {
              console.warn(
                `Gemini-Kontingent für ${modelName} erschöpft, wechsle auf Fallback-Modell ${modelsToTry[mIdx + 1]}.`
              );
              shouldTryNextModel = true;
              break;
            }

            if (
              !streamedAnyText &&
              (isRetryableGeminiError(attemptErr) ||
                errStatus === 503 ||
                errStatus === 500 ||
                errStatus === 502 ||
                errStatus === 504)
            ) {
              if (attempt < maxAttempts) {
                await sleep(600 * attempt);
                continue;
              }
              if (hasFallbackModel) {
                shouldTryNextModel = true;
                break;
              }
            }
            throw attemptErr;
          }
        }

        if (!shouldTryNextModel) {
          break;
        }
      }

      if (lastError) {
        throw lastError;
      }

      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (err: unknown) {
      const errStatus =
        typeof (err as { status?: unknown })?.status === "number"
          ? (err as { status: number }).status
          : undefined;
      const rawMessage =
        err instanceof Error ? err.message : "Unbekannter Serverfehler";
      const isQuotaError =
        errStatus === 429 ||
        rawMessage.includes("RESOURCE_EXHAUSTED") ||
        rawMessage.includes("429");
      const isUnavailableError =
        errStatus === 503 ||
        rawMessage.includes("503") ||
        rawMessage.includes("UNAVAILABLE");

      if (isQuotaError || isUnavailableError) {
        console.warn(
          `Gemini API transient/quota notice (status=${errStatus ?? "unknown"}):`,
          rawMessage.slice(0, 240)
        );
      } else {
        console.error("Gemini API error:", rawMessage);
      }

      let userMessage =
        "Die KI-Studienberatung konnte gerade nicht erreicht werden. Bitte versuche es in einem Moment erneut.";
      if (
        errStatus === 400 ||
        errStatus === 401 ||
        errStatus === 403 ||
        rawMessage.includes("API_KEY_INVALID") ||
        rawMessage.includes("PERMISSION_DENIED") ||
        rawMessage.includes("403") ||
        rawMessage.includes("400")
      ) {
        userMessage =
          "Der hinterlegte Gemini API-Schlüssel wurde abgelehnt. Bitte überprüfe ihn im Bereich Settings > Secrets.";
      } else if (isQuotaError) {
        userMessage =
          rawMessage.includes("PerDay") || rawMessage.includes("free_tier")
            ? "Das kostenlose Tageskontingent (Free Tier) der Gemini API wurde erreicht. Du kannst im Bereich Settings > Secrets einen API-Schlüssel mit aktivierter Abrechnung auswählen, um dein Kontingent zu erhöhen, oder es später erneut versuchen."
            : "Das aktuelle Anfrage-Kontingent wurde vorübergehend erreicht. Bitte warte kurz und sende die Frage erneut.";
      } else if (isUnavailableError && sawQuotaError) {
        userMessage =
          "Das kostenlose Tageskontingent für das Hauptmodell wurde erreicht und das Ausweichmodell ist aktuell stark ausgelastet. Bitte versuche es in wenigen Sekunden erneut oder wähle unter Settings > Secrets einen API-Schlüssel mit aktivierter Abrechnung aus.";
      } else if (isUnavailableError) {
        userMessage =
          "Die KI-Server sind aktuell vorübergehend stark ausgelastet. Bitte warte einen kurzen Moment und sende deine Frage erneut.";
      } else if (
        errStatus === 404 ||
        rawMessage.includes("NOT_FOUND") ||
        rawMessage.includes("404")
      ) {
        userMessage =
          "Das konfigurierte KI-Modell wurde nicht gefunden. Bitte prüfe die Serverkonfiguration.";
      }

      if (!res.writableEnded) {
        res.write(`data: ${JSON.stringify({ error: userMessage })}\n\n`);
        res.end();
      }
    } finally {
      clearInterval(keepaliveTimer);
    }
  });

  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("/{*path}", (req, res, next) => {
      if (req.path.startsWith("/api/")) {
        next();
        return;
      }
      const indexHtml = path.join(distDir, "index.html");
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send("Build nicht gefunden.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Dr. Raccoon Server läuft auf http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Fehler beim Starten des Servers:", err);
  process.exit(1);
});
