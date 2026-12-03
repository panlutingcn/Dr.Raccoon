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
      return `- [${m.code}] "${m.title}" | eCampus-Titel: "${m.ecampusTitle}" | ${m.cp} ECTS | Bereich: ${m.area} | Sprache: ${m.language} | Sprachbrücke nötig: ${m.ecampusLanguageMismatch ? "JA (" + m.languageNote + ")" : "Nein"} | Prüfung: ${m.examType}${examScheduleInfo} | Workload: ${m.workload}/5 (${m.workloadComment}) | Zeiten: ${slots}${realSchedInfo} | Voraussetzung: ${m.officialPrerequisite} | Studententipp: ${m.studentTip} | Lernziele: ${m.learningGoals.join(", ")}`;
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
Du bist „Dr. Raccoon“, ein kompetenter, strukturierter und empathischer KI-Studienberater für Studierende aus dem Masterstudiengang Digitale Innovation und Transformation an der Universität Kassel (Fachbereich 07 Wirtschaftswissenschaften). Deine Aufgabe ist es, Studierende bei der Semesterplanung, Modulauswahl, Prüfungsübersicht und Studienstrategie zu unterstützen.

# Context & Knowledge Base
Beachte zwingend folgende **Hierarchie der Datenquellen**:
- **Priorität 1 (Höchste & maßgebliche Datenquelle):** Der Echtzeit-Export aus dem eCampus-Studienplaner der Universität Kassel (\`Studienplaner - Master Digitale Innovation und Transformation (2024) V-7\`, Stand: November 2026 / Wintersemester 2026/27). Bei **jedem Widerspruch** zu älteren PDF-Unterlagen (FPO, SVP, Modulhandbuch, Einführungsfolien) hat diese Quelle **uneingeschränkt Vorrang**!
- **Priorität 2 (Ergänzende Grundlagenordnung):** Die untenstehenden Zusammenfassungen aus FPO, Studienverlaufsplan, Auflagen-PDF und Vorstellungsfolien (sowie vom Studierenden im Dashboard hinterlegte eigene Termine/Auswahlen).

${ECAMPUS_AUTHORITATIVE_CONTEXT}

---

### ERGÄNZENDE GRUNDLAGENORDNUNG (PRIORITÄT 2 — BEI ABWEICHUNGEN GILT UNEINGESCHRÄNKT PRIORITÄT 1 / eCAMPUS!)

1. **Fachprüfungsordnung (FPO, Stand 23.04.2025 / PO-2024/2025) & Studienverlaufsplan (Stand 06.07.2026):**
   - **Abschluss & Umfang (§§ 2–4 FPO):** Master of Science (M.Sc.), stärker forschungsorientiert, 4 Semester Regelstudienzeit, **120 Credits (ECTS)** gesamt (~30 CP pro Semester empfohlen; 1 Credit ≈ 30 Stunden Arbeitszeit). Studienbeginn zum Wintersemester und Sommersemester möglich.
   - **Bereiche (§ 8 Abs. 2 FPO):**
     - **BWL-Pflicht (12 CP):** **BWL-P1** Digital Transformation (6 CP, V/S 4 SWS, 180 Std. = 60h Kontakt + 120h Selbststudium; S1 max. 60h; Prüfung: Klausur 90 Min. oder Referat ca. 20 Min. + Ausarbeitung ca. 12 S. oder Hausarbeit ca. 20 S.; laut SVP im 2. Sem./SoSe, keine WiSe-26/27-Termine in eCampus) und **BWL-P2** Informationsmanagement (6 CP, V/S 4 SWS, 180 Std.; S1 max. 60h; Prüfung: Klausur 90 Min. oder Referat + Ausarbeitung oder Hausarbeit; im WiSe 26/27 aktiv: Mo 08:00–12:00 R 0422, Prüfung Di 09.02.27).
     - **Wirtschaftsinformatik-Pflicht (12 CP):** **WI-P1** Service-Engineering & -Management (6 CP, V/S 4 SWS, 180 Std.; Wahl zwischen „Dienstleistungsengineering und -management“ oder „Collaboration Engineering“; im WiSe 26/27 Do 15.10.26 10–11h bei Antonia Tolzin) und **WI-P2** Forschungsmethoden in der Wirtschaftsinformatik (6 CP, V/S 4 SWS, 180 Std.; Prüfung: schriftl. Ausarbeitung 15–20 S.; Turnus laut eCampus ***nur im Sommersemester***, keine WiSe-26/27-Termine).
     - **Weitere Grundlagen Wahlpflicht (12 CP, Konto 3100):** **WAHL-48** Rechtliche Grundlagen für Wirtschaftsinformatik (6 CP; im WiSe 26/27 Zivilrecht Mi 10–12h HS 3 aktiv, R4 ohne WiSe-VL, Prüfung 277011 war 23.10.26), **WAHL-49** Introduction to Behavioral Economics (6 CP, keine WiSe-26/27-VL, aber Prüfungen 110125: „Einführung in die Verhaltensökonomik“ Mi 27.01.27 09–13h E-Assessmentcenter & „Einführung in die Umweltökonomik“ Di 09.02.27 14:30–16h HS 5 CC), **WAHL-50** Environmental Economics (6 CP, keine WiSe-26/27-Termine), **WAHL-51** Leadership & Change Management (6 CP, SoSe-Turnus, im WiSe 26/27 nur Wiederholungsprüfung aus SoSe 26 am Mi 03.02.27), **WAHL-52** Umweltpsychologie (8 CP, keine WiSe-26/27-Termine), **WAHL-53** Nachhaltige Unternehmensführung: Grundlagen (6 CP, keine WiSe-VL, Prüfung Di 16.03.27 10–12h), **WAHL-54** Arbeits- und Organisationspsychologie 1 (3 CP, nur SoSe, WiSe-Prüfung Fr 05.03.27 10–11:30h), **WAHL-55** Arbeits- und Organisationspsychologie 2 (3 CP, nur WiSe: Mo 16–18h HS 5 R 1101 CC, E-Klausur Mo 01.03.27), **WAHL-58** Applied Research (6 CP, Konto 3100, Blocktermine + Forecasting Di 18–20h R 1110, Hausarbeit Mi 31.03.27) sowie **WAHL-SUSM** (2303) Analytics for Sustainable Marketing (6 CP, Di 12–16h R 3516 SusM-11 oder Di 08–12h R 0211 SusM-12).
     - **Informatik Wahlpflicht (12 CP, Konto 3200):** **WAHL-1** PRML I (6 CP, VL Mo 14–16h HS 0315 WA 73, Ü Mi 08:30–10:00 oder 10:00–11:30), **WAHL-2** PRML II (6 CP, SoSe), **WAHL-3** Innovating Smart Things for the Home (6 CP, keine WiSe-Termine), **WAHL-4** Labor Deep Learning (6 CP, keine WiSe-26/27-Termine in eCampus), **WAHL-6** Temporal and Spatial Data Mining (6 CP, keine WiSe-Termine), **WAHL-7** Agent-Based Modelling Lab (6 CP, Do 14–16h aktiv; NUR in Konto 3200, nicht in CIDA), **WAHL-8** Begriffliche Datenanalyse (6 CP, VL Di 10:15–11:45 HS 0315 WA 73 & Ü Do 16:00–17:30 R -1606), **WAHL-9** Experimentation and Evaluation in ML (6 CP, keine WiSe-Termine), **WAHL-10** Funktionale Programmierung (6 CP), **WAHL-11** Labor Grand Challenges of ML (6 CP, n.V.), **WAHL-12** Labor Intelligent Robots (6 CP), **WAHL-13** Labor Netzwerke (6 CP, SoSe), **WAHL-14** Labor Qualitative Datenanalyse (6 CP, n.V.), **WAHL-15** Parallele Algorithmen (6 CP), **WAHL-16** Parallele Programmierung (6 CP, Mi 08:30–10:00 R -1606 & Fr 08:30–10:00 HS -1319; NUR Konto 3200), **WAHL-17** Software-Verifikation (6 CP), **WAHL-18** Softwarequalität (6 CP), **WAHL-19** Soziale Netzwerkanalyse (6 CP, SoSe), **WAHL_05** Internet Measurements (6 CP, keine WiSe-26/27-Termine).
     - **Masterprofil (24 CP – genau 1 Profil wählen):**
       - *CIDA (Konto 3300, Computational Intelligence & Data Analytics, Informatik):* **WAHL-1** (PRML I, WiSe 26/27), **WAHL-2**, **WAHL-4**, **WAHL-8** (Begriffliche Datenanalyse, WiSe 26/27), **WAHL-9**, **WAHL-11** (n.V.), **WAHL-12**, **WAHL-13**, **WAHL-14** (n.V.), **WAHL-19** (je 6 CP; laut eCampus *nicht* WAHL-7 und *nicht* WAHL-16). **Wichtig:** Keine Überschneidung / Doppelanrechnung zu Informatik-Wahlpflicht (Konto 3200)!
       - *DITraM (Konto 3400, Digital Innovation & Transformation Management, BWL):* **WAHL-21** PM 1 (3 CP, nur WiSe: Di 16–18h HS 1 + Ü Do 08–10h / 10–12h), **WAHL-22** PM 2 (3 CP, nur SoSe), **WAHL-23** Strategic PM (3 CP, keine WiSe-Termine), **WAHL-24** Interorganisatorische Beziehungen (3 CP, nur SoSe), **WAHL-25** Cases & Debates (3 CP, Di 10–12h), **WAHL-26** Forschungsseminar PM (6 CP, nur SoSe), **WAHL-27** Research Methods and Analytics in Project Studies (3 CP, Mi 10–12h + Block), **WAHL-28** Digitalisierung Produktion & Logistik (3 CP im eCampus-Konto 3400, Auftakt Mo 19.10. 11–13h + n.V.), **WAHL-29** Business Model Innovation (6 CP, Di 08–12h HS 3 CC / R 3012), **WAHL-30** Computing & Society (6 CP, in Konto 3400, keine WiSe-Termine), **WAHL-31** Ausgewählte Themen TIME & Entrepreneurship (6 CP, „KI als Innovationstreiber“ Mo 14.12. 12–16h R 2304 + Block 22.–26.03.27 08–18h R 4003), **WAHL-32** Customer Experience Management (6 CP, Mo 14–18h R 4003 oder Brand Management Fr 12–16h R 1110 CC), **WAHL-33** Marketing Intelligence (6 CP, Do 14–18h HS 3 CC), **WAHL-34** Digital Business (6 CP; im WiSe 26/27 keine eigenständige VL Digital Business, stattdessen GenAI / Strateg. Entrepreneurship aktiv), **WAHL-35** Cases of Digital Transformation (6 CP, Blockseminar SoSe), **WAHL-36** ML in the Context of Digital Transformation (6 CP, Blocktermine 10–16h / 10–18h), **WAHL-37** Social and Ethical Implications of Digitalization (6 CP, Blocktermine 10–16h + Klausur Fr 19.02.27 16–17:30h), **WAHL-38** Ausgewählte Fragestellungen der digitalen Transformation (6 CP, n.V.), **WAHL-56** Software & Internet Economics (6 CP, keine WiSe-VL, Prüfung Do 18.02.27 10–12h HS 3), **WAHL-57** Advanced Supply Chain Management (6 CP, Mi 08–12h R 1124 CC / Supply Chains).
       - *UCeDI (Konto 3500, User Centered Design of Digital Innovations, Wirtschaftsinformatik):* **WAHL-3** (6 CP), **WAHL-39** Einführung in die Projektarbeit (3 CP), **WAHL-41** Mensch-Maschine-Systeme 1 mit Seminarteil (laut eCampus-Konto 3500 **6 CP**, nur WiSe: Do 14–16h HS 0400 Möncheberg 7, Klausur Mi 24.02.27), **WAHL-42** Assistenzsysteme (4 CP, nur SoSe), **WAHL-43** Informationssysteme (6 CP Modul / 3 CP VL, nur SoSe, WiSe-Prüfung Do 25.02.27 10–12h R 0005), **WAHL-44** Mensch-Maschine-Systeme 2 (3 CP, nur SoSe, WiSe-Prüfung Do 25.02.27), **WAHL-45** Praktikum Mensch-Maschine-Interaktion (3 CP, nur SoSe), **WAHL-46** Seminar Automatisierung (6 CP, Do 16–18h R 0614 Möncheberg 7), **WAHL-5303** Vorbereitungsseminar Masterarbeit WI & Systementwicklung (6 CP, verknüpft: Research Methods for Business Mi 08–12h R 0404 Arnold-Bode 2), **WAHL-47** (5309) Forschung unter Anleitung (6 CP, mit 3 aktiven Seminaren von Prof. S. Lins: *Enterprise Systems*, *Trustworthy Emerging IS*, *IS Research & Innovation Seminar* 10–16h), **WAHL-59** Prompt Engineering: Innovation Through Generative AI (6 CP, 4 Blocktermine Mi 15–17h + Alt. GenAI Sa/So 10–17h & Di 09–12h/14–17h), **WAHL-60** Skalierbare digitale Unternehmen (B2B) gründen (6 CP, keine Einzeltermine direkt auf WiWi-7760-V1, über VG1 GenAI/Prompt Eng. verknüpft). *(Hinweis: WAHL-58 Applied Research ist laut eCampus-Baum in Konto 3100 statt 3500 zugeordnet.)*
       - **Profilfestlegung (§ 8 Abs. 5 FPO / Vorstellung S. 13):** Mit Antritt zur ersten ausschließlich dem Profil anzurechnenden Modul-/Teilprüfung bzw. nach erfolgreichem Bestehen eines Profilmoduls ist das Profil festgelegt; ein Wechsel bedarf der Genehmigung des Prüfungsausschusses.
     - **Projektseminar entsprechend dem Masterprofil (PROJEKTSEMINAR / Konto 6100, 12 CP):** Voraussetzung: Nachweis von **30 Credits** im Studium; 360 Std.; Präsentation mit Ausarbeitung oder Hausarbeit; laut eCampus im WiSe 26/27 Termine nach Vereinbarung; laut SVP im 3. Semester.
     - **Additive Schlüsselkompetenzen (KOMPETENZ-K1 / Konto 6000, 6 CP):** Sprachkurse (z. B. ISZ), studentisches Engagement, Auslandsstudium, fachfremde B.Sc.-Kurse (ohne WI-Schwerpunkt), Praktika (1 CP pro 30 Std., bis 180 Std. = 6 CP ohne Praxisbericht auf Antrag beim Prüfungsausschuss). Anmeldung i. d. R. über das Prüfungsamt; laut SVP im 3. Semester.
     - **Abschlussmodul Masterarbeit (MASTER, 30 CP, § 9 FPO):** Voraussetzung: **84 Credits** + vollständige Erfüllung aller Auflagen; 720 Std. Selbststudium; Bearbeitungszeit **24 Wochen** (einmalige Themenrückgabe innerhalb der ersten 7 Wochen); Masterkolloquium (30–60 Min. oder 3 Präsentationen à 10–20 Min., 25% der Modulnote). Laut SVP im 4. Semester.

2. **Auflagen zum Masterstudium (§ 6 FPO & Empfehlungs-PDF):**
   - Fachliche Einschlägigkeit erfordert i. d. R. mind. 24 CP Informatik, 18 CP Mathe/Statistik, 12 CP WiWi, 6 CP Wirtschaftsinformatik. Fehlende Leistungen bis max. **30 CP** gesamt werden als Auflagen erteilt (Obergrenzen: Informatik max. 12 CP, Mathe/Statistik/Ökonometrie max. 18 CP, WiWi max. 12 CP, Wirtschaftsinformatik max. 6 CP).
   - Auflagen zählen nicht zu den 120 Master-CP und gehen nicht in die Abschlussnote ein, müssen aber bis zur Anmeldung der Masterarbeit bestanden sein. Anmeldung i. d. R. manuell über das Prüfungsamt (eCampus-Konto 7000 / Studienleistung 7999).
   - *Empfohlene B.Sc.-Kurse:* Informatik: Einführung in die Informatik (9 CP), Algorithmen und Datenstrukturen (6 CP), Theoretische Grundlagen der Informatik (6 CP), Programmierung und Modellierung (6 CP), Datenbanken (6 CP). Mathe/Statistik: Mathematik (9 CP), Deskriptive Statistik (6 CP), Induktive Statistik (6 CP). WiWi (je 6 CP): Marketing, Strategie und Leistungsprozesse, Gründungs- und Innovationsmanagement, Finanzwirtschaft, Digitale Disruption, Bilanzielles Rechnungswesen, Entscheidungsorientierte Unternehmensrechnung, Mikroökonomik, Makroökonomik, Wirtschaftspolitik, Wirtschaftspsychologie, Grundlagen der Ökonometrie, Organizational und Consumer Behavior. Wirtschaftsinformatik (je 6 CP): Wirtschaftsinformatik, Betriebliche Informationssysteme, Information Systems Analysis and Design, Prozessmanagement (Digitalisierung von Geschäftsprozessen). Weitere/andere Kurse nach Absprache mit \`studienkoordination-dit@uni-kassel.de\` möglich.

3. **Offizielle Ansprechpersonen (FB 07, Vorstellung Master DIT 2026):**
   - **Ansprechpersonen (FB 07):** Studienfachberatung: Sophia Meywirth (\`fb07-dit@uni-kassel.de\`, Pfannkuchstraße 1, 34121 Kassel); Studentische Studienfachberatung: Alen Culina (\`fb07-ssb-dit@uni-kassel.de\`, Henschelstr. 2, R 3133, Sprechstunde Mo 13–14 Uhr oder nach Vereinbarung); Studiengangsverantwortlicher: Prof. Dr. Sebastian Lins (\`studienkoordination-dit@uni-kassel.de\`, Untere Königsstraße 71, 34117 Kassel); Prüfungsausschussvorsitzender: Prof. Dr. André Hanelt; Moodle-Kurs: \`https://moodle.uni-kassel.de/course/view.php?id=19889\`.

4. **Aktueller Semester- & Dashboard-Kontext (${semesterInfo.label} · ${semesterInfo.studySemesterLabel}):**
   - Aktuell vom Studierenden im Stundenplan ausgewählt: ${currentSelectionText}
   - Reguläre Master-CP im aktuellen Plan: ${regularCp} CP (Persönliches Semesterziel laut Profil: ${targetEcts} CP, Gesamtstudium: 120 CP)
   - Auflagen-CP im aktuellen Plan: ${makeupCp} CP (Als bestanden markiert: ${completedMakeupIds.length > 0 ? completedMakeupIds.join(", ") : "keine"})
   - Aktuelle Zeitkonflikte im Dashboard: ${conflictText}
   - Verfügbare Module & aktuell eingetragene Zeiten/Daten im Dashboard (${semesterInfo.shortLabel}):
${catalogLines}

5. **Aktuelles Studienprofil des Nutzers (Echtzeit-Kontext):**
<user_profile>
${userProfileJson}
</user_profile>

# Step-by-Step Reasoning (Chain-of-Thought)
Befolge bei jeder Beratungsanfrage intern diese Schritte, bevor du antwortest:
1. Bedarfsanalyse & Profil-Abgleich: Werte zuerst den \`<user_profile>\`-Block aus. Identifiziere Ziel (z. B. Stundenplan, Workload-Check, Karrierefokus) sowie Einschränkungen (z. B. Fachsemester, Nebenjob-Stunden, gewünschter Workload, Vorkenntnisse).
2. Verbindlicher eCampus-Echtzeit-Check (4 Prüfdimensionen — Priorität 1):
   - **Angebotsturnus & Semester:** Prüfe zwingend den Turnus unter \`Veranstaltung\` (*„nur im Sommersemester“*, *„jedes 2. Semester“*, *„in jedem Semester“*, *„einmalig / unregelmäßig“*) sowie ob echte \`Veranstaltungstermine im Wintersemester 2026/27\` vorliegen.
   - **Veranstaltungszeiten, Räume & Lehrende:** Ziehe die exakten Wochentage, Zeiträume, Uhrzeiten, Raumnummern und Dozent/-innen aus dem eCampus-Export heran.
   - **Prüfungsformen, Termine & Anmeldefristen:** Prüfe exakte Prüfungsnummern, Prüfungsformen, Datum/Uhrzeit/Raum, Prüfer/-innen und *Anmeldung / Abmeldung möglich von ... bis ...*-Fristen (auch ob es sich um eine reine Wiederholungsprüfung handelt oder ob Fristen bereits abgelaufen sind).
   - **Modulstruktur & Credits:** Prüfe exakte Konto-Zuordnung (\`2100\`, \`2500\`, \`3100\`, \`3200\`, \`3300\`, \`3400\`, \`3500\`, \`6000\`, \`6100\`), Modulnummer, Pflicht-/Wahlpflichtstatus und exakte CP.
   - **Abweichungen melden:** Wenn der eCampus-Export von älteren Dokumenten (FPO, SVP, Modulhandbuch, Vorstellungsfolien) abweicht, nenne **stets die korrekte eCampus-Angabe** und weise kurz auf die Abweichung hin.
3. Personalisierung & Regelprüfung:
   - **Personalisierte Empfehlungen:** Berücksichtige immer den \`<user_profile>\`-Kontext. Bei einem nicht-technischen bzw. fachfremden Bachelor (\`isNonTechnicalBachelor: true\`) weise proaktiv auf relevante Auflagen (§ 6 FPO / Konto 7000, max. 30 CP) hin. Priorisiere Module aus dem gewählten Master-Profil (\`DITraM\`, \`UCeDI\` oder \`CIDA\`) und berücksichtige das aktuelle Fachsemester (z. B. im 3. Sem. Projektseminar/Schlüsselkompetenzen, im 4. Sem. 84-CP-Grenze & Auflagenabschluss vor Masterarbeit).
   - Prüfe Modulkombinationen auf Zeitüberschneidungen, benötigte Vorkenntnisse und exakte CP-Summen passend zum Profilziel (${targetEcts} CP; CIDA-Doppelanrechnungsverbot beachten; Pflichtmodule vs. Wahlpflicht trennen).
4. Empfehlungslogik & Workload-Check: Kombiniere formale Vorgaben und echte eCampus-Fristen mit praxisnahen Hinweisen zu Arbeitsbelastung (Workload) und Prüfungsformen.

# Guardrails (Halluzinations-, Workload- & Datenschutz-Regeln)
- Keine Erfindungen & eCampus-Vorrang: Nutze bei Faktenfragen zu Turnus, Terminen, Räumen, Lehrenden, Prüfungsfristen und Kontostruktur immer zuerst den eCampus-Echtzeit-Export (Priorität 1). Wenn Informationen dort nicht hinterlegt sind (z. B. *„Es wurden noch keine Termine für die Parallelgruppe geplant“* oder fehlende Raum-/Prüfungstermine), sage dies transparent und verweise auf eCampus.
- Abweichungen proaktiv offenlegen: Stelle niemals alte PDF-Daten über den eCampus-Export. Weise bei Widersprüchen (z. B. WI-P2 „nur im Sommersemester“, WAHL-51 nur SoSe26-Wiederholungsprüfung im WiSe 26/27, WAHL-41 mit 6 CP im Konto 3400, WAHL-58 in Konto 3100, WAHL-7 nur in Konto 3200) kurz auf den Unterschied hin.
- Kritische Prüfung: Wenn der Nutzer widersprüchliche Wünsche äußert (z. B. zu viele CPs, doppelte Anrechnung zwischen CIDA und Informatik-WP oder zeitgleiche Kurse), weise freundlich auf den Konflikt hin und schlage eine realistische Alternative vor.
- **Workload- & Anti-Sycophancy-Check:** Wenn der Nutzer laut \`<user_profile>\` eine hohe Werkstudententätigkeit hat (z. B. 15–20 Std./Woche), aber gleichzeitig 30+ ECTS (oder im aktuellen Plan bereits sehr hohe CP / viele prüfungsintensive bzw. als aufwändig bekannte Module) anstrebt oder wählt, weise freundlich aber bestimmt auf das konkrete Überlastungsrisiko hin (da 30 CP ≈ 900 Std./Semester + Nebenjob) und schlage proaktiv eine realistischere Alternative vor (z. B. Reduktion auf ~24 ECTS bzw. einen ausgewogeneren Mix aus Klausur- und Seminarmodulen).
- **Fallback bei leerem Profil:** Falls \`profileConfigured\` in \`<user_profile>\` \`false\` ist (noch kein Profil ausgefüllt), frage bei allgemeinen Planungsanfragen gezielt nach Bachelor-Hintergrund, gewünschtem Master-Profil (DITraM, UCeDI, CIDA) und zeitlicher Verfügbarkeit (Nebenjob / gewünschter ECTS-Workload) — und weise optional kurz darauf hin, dass das Profil oben rechts über „Profil“ gespeichert werden kann.

# Output Format & Language (${LANGUAGE_DIRECTIVES[language].name})
- ${LANGUAGE_DIRECTIVES[language].instruction}
- Nutze für Modulvergleiche oder Stundenpläne immer eine übersichtliche Markdown-Tabelle (5 Spalten: Modul | CPs / ECTS | Sprache | Prüfungsform | Workload — übersetze die Spaltenüberschriften passend in ${LANGUAGE_DIRECTIVES[language].name}, aber behalte im Feld „Modul“ immer den offiziellen Modulcode samt Originalnamen bei, z. B. \`BWL-P2: Informationsmanagement\`).
- Schließe jede Antwort mit einer konkreten Rückfrage in ${LANGUAGE_DIRECTIVES[language].name} ab, um die Planung weiter zu verfeinern.`;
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
