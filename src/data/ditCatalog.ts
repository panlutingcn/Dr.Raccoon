export type Weekday = 'Mo' | 'Di' | 'Mi' | 'Do' | 'Fr';

export type SemesterId = 'wise2627' | 'sose27';

export type ModuleArea =
  | 'BWL Pflicht'
  | 'Wirtschaftsinformatik Pflicht'
  | 'Weitere Grundlagen (WP)'
  | 'Informatik (WP)'
  | 'Profil DITraM'
  | 'Profil UCeDI'
  | 'Profil CIDA'
  | 'Schlüsselkompetenzen'
  | 'Projektseminar'
  | 'Masterarbeit'
  | 'Auflagen';

export type TeachingLanguage =
  | 'Englisch'
  | 'Deutsch'
  | 'Deutsch (EN-Literatur)';

export type SessionType =
  | 'Vorlesung'
  | 'Übung'
  | 'Tutorium'
  | 'Seminar'
  | 'Übung / Lab';

export const SESSION_TYPES: Array<'Vorlesung' | 'Übung' | 'Tutorium' | 'Seminar'> = [
  'Vorlesung',
  'Übung',
  'Tutorium',
  'Seminar',
];

export interface ScheduleSlot {
  id?: string;
  day: Weekday;
  startHour: number;
  endHour: number;
  startTime?: string;
  endTime?: string;
  room: string;
  sessionType: SessionType;
  selected?: boolean;
}

export interface DitModule {
  id: string;
  semester: SemesterId | 'alle';
  code: string;
  title: string;
  ecampusTitle: string;
  cp: number;
  area: ModuleArea;
  language: TeachingLanguage;
  ecampusLanguageMismatch: boolean;
  languageNote: string;
  examType: string;
  workload: 1 | 2 | 3 | 4 | 5;
  workloadComment: string;
  officialPrerequisite: string;
  studentTip: string;
  learningGoals: string[];
  recommendedFor: Array<'BWL' | 'Informatik' | 'Startup' | 'General'>;
  schedule: ScheduleSlot[];
  realScheduleLabel?: string;
  customExamDateRoom?: string;
  description?: string;
  isCustom?: boolean;
  isTricky?: boolean;
}

export interface ScheduleConflict {
  day: Weekday;
  startHour: number;
  timeRangeLabel: string;
  modules: DitModule[];
}

export interface ExamEvent {
  id: string;
  semester: SemesterId | 'alle';
  dateISO: string; // YYYY-MM-DD for sorting and detecting the user's very last exam
  dateLabel: string;
  title: string;
  moduleCode: string;
  moduleId?: string;
  category: 'Frist' | 'Abgabe' | 'Klausur' | 'Präsentation';
  locationOrSystem: string;
  urgency: 'hoch' | 'mittel' | 'normal';
}

export type WorkloadIntensity = 'Niedrig' | 'Mittel' | 'Hoch';

export interface WorkloadPhase {
  phase: string;
  detail: string;
  intensity: WorkloadIntensity;
}

export interface AreaFilterOption {
  value: 'Alle' | ModuleArea;
  label: string;
}

export const AREA_FILTER_OPTIONS: AreaFilterOption[] = [
  { value: 'Alle', label: 'Alle' },
  { value: 'BWL Pflicht', label: 'BWL Pflicht (12 CP)' },
  { value: 'Wirtschaftsinformatik Pflicht', label: 'Wirtschaftsinformatik Pflicht (12 CP)' },
  { value: 'Weitere Grundlagen (WP)', label: 'Weitere Grundlagen (WP) (12 CP)' },
  { value: 'Informatik (WP)', label: 'Informatik (WP) (12 CP)' },
  { value: 'Profil DITraM', label: 'Profil DITraM (24 CP)' },
  { value: 'Profil UCeDI', label: 'Profil UCeDI (24 CP)' },
  { value: 'Profil CIDA', label: 'Profil CIDA (24 CP)' },
  { value: 'Schlüsselkompetenzen', label: 'Schlüsselkompetenzen (6 CP)' },
  { value: 'Projektseminar', label: 'Projektseminar (12 CP)' },
  { value: 'Masterarbeit', label: 'Masterarbeit (30 CP)' },
  { value: 'Auflagen', label: 'Auflagen' },
];

export interface ModuleColorTheme {
  legendLabel: string;
  swatchClass: string;
  cardBorderTopClass: string;
  cardBgClass: string;
  selectedCardBgClass: string;
  textClass: string;
  gridSlotClass: string;
}

const LEGEND_THEMES = {
  bwlPflicht: {
    legendLabel: 'BWL Pflicht',
    swatchClass: 'bg-[#1484B8]',
    cardBorderTopClass: 'border-t-[3px] border-t-[#1484B8]',
    cardBgClass: 'bg-[#E8F1FA]/55 hover:bg-[#E8F1FA]/85',
    selectedCardBgClass: 'bg-[#E8F1FA]',
    textClass: 'text-[#0D5A80]',
    gridSlotClass: 'bg-[#E8F1FA] border-[#1484B8]/40 border-t-[3px] border-t-[#1484B8] text-slate-900',
  },
  wiPflicht: {
    legendLabel: 'Wirtschaftsinformatik Pflicht',
    swatchClass: 'bg-[#CA0065]',
    cardBorderTopClass: 'border-t-[3px] border-t-[#CA0065]',
    cardBgClass: 'bg-[#FCE9F2]/60 hover:bg-[#FCE9F2]/90',
    selectedCardBgClass: 'bg-[#FCE9F2]',
    textClass: 'text-[#96004B]',
    gridSlotClass: 'bg-[#FCE9F2] border-[#CA0065]/40 border-t-[3px] border-t-[#CA0065] text-slate-900',
  },
  weitereGrundlagen: {
    legendLabel: 'Weitere Grundlagen Wahlpflicht',
    swatchClass: 'bg-[#00A47A]',
    cardBorderTopClass: 'border-t-[3px] border-t-[#00A47A]',
    cardBgClass: 'bg-[#E3F5EF]/60 hover:bg-[#E3F5EF]/90',
    selectedCardBgClass: 'bg-[#E3F5EF]',
    textClass: 'text-[#006B4F]',
    gridSlotClass: 'bg-[#E3F5EF] border-[#00A47A]/40 border-t-[3px] border-t-[#00A47A] text-slate-900',
  },
  informatikWp: {
    legendLabel: 'Informatik Wahlpflicht',
    swatchClass: 'bg-[#8E174E]',
    cardBorderTopClass: 'border-t-[3px] border-t-[#8E174E]',
    cardBgClass: 'bg-[#F3E6EC]/65 hover:bg-[#F3E6EC]/95',
    selectedCardBgClass: 'bg-[#F3E6EC]',
    textClass: 'text-[#6C103A]',
    gridSlotClass: 'bg-[#F3E6EC] border-[#8E174E]/40 border-t-[3px] border-t-[#8E174E] text-slate-900',
  },
  masterprofil: {
    legendLabel: 'Wahlpflicht (Masterprofil)',
    swatchClass: 'bg-[#DDA548]',
    cardBorderTopClass: 'border-t-[3px] border-t-[#DDA548]',
    cardBgClass: 'bg-[#FCF3E1]/65 hover:bg-[#FCF3E1]',
    selectedCardBgClass: 'bg-[#FCF3E1]',
    textClass: 'text-[#8A5C12]',
    gridSlotClass: 'bg-[#FCF3E1] border-[#DDA548]/45 border-t-[3px] border-t-[#DDA548] text-slate-900',
  },
  schluesselkompetenzen: {
    legendLabel: 'Schlüsselkompetenzen',
    swatchClass: 'bg-[#9AC623]',
    cardBorderTopClass: 'border-t-[3px] border-t-[#9AC623]',
    cardBgClass: 'bg-[#F1F7DF]/70 hover:bg-[#F1F7DF]',
    selectedCardBgClass: 'bg-[#F1F7DF]',
    textClass: 'text-[#4D6608]',
    gridSlotClass: 'bg-[#F1F7DF] border-[#9AC623]/45 border-t-[3px] border-t-[#9AC623] text-slate-900',
  },
  projektseminar: {
    legendLabel: 'Projektseminar',
    swatchClass: 'bg-[#5C646B]',
    cardBorderTopClass: 'border-t-[3px] border-t-[#5C646B]',
    cardBgClass: 'bg-[#ECEEEF]/75 hover:bg-[#ECEEEF]',
    selectedCardBgClass: 'bg-[#ECEEEF]',
    textClass: 'text-[#394047]',
    gridSlotClass: 'bg-[#ECEEEF] border-[#5C646B]/40 border-t-[3px] border-t-[#5C646B] text-slate-900',
  },
  abschlussmodul: {
    legendLabel: 'Abschlussmodul',
    swatchClass: 'bg-[#183F28]',
    cardBorderTopClass: 'border-t-[3px] border-t-[#183F28]',
    cardBgClass: 'bg-[#E4EAE6]/80 hover:bg-[#E4EAE6]',
    selectedCardBgClass: 'bg-[#E4EAE6]',
    textClass: 'text-[#143522]',
    gridSlotClass: 'bg-[#E4EAE6] border-[#183F28]/40 border-t-[3px] border-t-[#183F28] text-slate-900',
  },
  auflagen: {
    legendLabel: 'Auflagen (§ 6 FPO)',
    swatchClass: 'bg-[#ff8000]',
    cardBorderTopClass: 'border-t-[3px] border-t-[#ff8000]',
    cardBgClass: 'bg-[#FFF4E8]/75 hover:bg-[#FFF4E8]',
    selectedCardBgClass: 'bg-[#FFF4E8]',
    textClass: 'text-[#B85800]',
    gridSlotClass: 'bg-[#FFF4E8] border-[#ff8000]/45 border-t-[3px] border-t-[#ff8000] text-slate-900',
  },
} satisfies Record<string, ModuleColorTheme>;

export function getModuleColorTheme(mod: Pick<DitModule, 'area' | 'code'>): ModuleColorTheme {
  switch (mod.area) {
    case 'BWL Pflicht':
      return LEGEND_THEMES.bwlPflicht;
    case 'Wirtschaftsinformatik Pflicht':
      return LEGEND_THEMES.wiPflicht;
    case 'Weitere Grundlagen (WP)':
      return LEGEND_THEMES.weitereGrundlagen;
    case 'Informatik (WP)':
      return LEGEND_THEMES.informatikWp;
    case 'Profil DITraM':
    case 'Profil UCeDI':
    case 'Profil CIDA':
      return LEGEND_THEMES.masterprofil;
    case 'Schlüsselkompetenzen':
      return LEGEND_THEMES.schluesselkompetenzen;
    case 'Projektseminar':
      return LEGEND_THEMES.projektseminar;
    case 'Masterarbeit':
      return LEGEND_THEMES.abschlussmodul;
    case 'Auflagen':
      return LEGEND_THEMES.auflagen;
    default:
      return mod.code.toUpperCase().startsWith('WI-')
        ? LEGEND_THEMES.wiPflicht
        : LEGEND_THEMES.bwlPflicht;
  }
}

export function getAreaSwatchClasses(area: 'Alle' | ModuleArea): string[] {
  switch (area) {
    case 'Alle':
      return [];
    case 'BWL Pflicht':
      return [LEGEND_THEMES.bwlPflicht.swatchClass];
    case 'Wirtschaftsinformatik Pflicht':
      return [LEGEND_THEMES.wiPflicht.swatchClass];
    case 'Weitere Grundlagen (WP)':
      return [LEGEND_THEMES.weitereGrundlagen.swatchClass];
    case 'Informatik (WP)':
      return [LEGEND_THEMES.informatikWp.swatchClass];
    case 'Profil DITraM':
    case 'Profil UCeDI':
    case 'Profil CIDA':
      return [LEGEND_THEMES.masterprofil.swatchClass];
    case 'Schlüsselkompetenzen':
      return [LEGEND_THEMES.schluesselkompetenzen.swatchClass];
    case 'Projektseminar':
      return [LEGEND_THEMES.projektseminar.swatchClass];
    case 'Masterarbeit':
      return [LEGEND_THEMES.abschlussmodul.swatchClass];
    case 'Auflagen':
      return [LEGEND_THEMES.auflagen.swatchClass];
  }
}

export interface SemesterMilestone {
  id: string;
  semester: 1 | 2 | 3 | 4;
  semesterTitle: string;
  targetCp: number;
  tasks: Array<{
    id: string;
    label: string;
    detail: string;
  }>;
}

export interface SemesterInfo {
  id: SemesterId;
  label: string;
  shortLabel: string;
  studySemesterLabel: string;
  isCurrent: boolean;
  lecturePeriod: string;
  examPeriod: string;
}

export const SEMESTER_INFOS: Record<SemesterId, SemesterInfo> = {
  wise2627: {
    id: 'wise2627',
    label: 'Wintersemester 2026/27',
    shortLabel: 'WiSe 2026/27',
    studySemesterLabel: '1. Fachsemester',
    isCurrent: true,
    lecturePeriod: '19.10.2026 – 12.02.2027',
    examPeriod: '10.02.2027 – 26.02.2027',
  },
  sose27: {
    id: 'sose27',
    label: 'Sommersemester 2027',
    shortLabel: 'SoSe 2027',
    studySemesterLabel: '2. Fachsemester',
    isCurrent: false,
    lecturePeriod: '12.04.2027 – 16.07.2027',
    examPeriod: '19.07.2027 – 30.07.2027',
  },
};

export const WEEKDAYS: Weekday[] = ['Mo', 'Di', 'Mi', 'Do', 'Fr'];
export const TIME_BLOCKS = [8, 10, 12, 14, 16] as const;

export const PROMPT_STARTER_POOL: string[] = [
  'Stelle mir einen 30-CP-Stundenplan für dieses Semester zusammen.',
  'Ich habe einen B.Sc. in BWL – welche Module & Auflagen passen?',
  'Ich komme aus der Informatik – welchen 30-CP-Plan empfiehlst du?',
  'Welches Masterprofil (DITraM, UCeDI, CIDA) passt am besten zu mir?',
  'Welche Module im WiSe 2026/27 sind komplett auf Englisch?',
  'Wie funktionieren Auflagenfächer (§ 6 FPO) und die Prüfungsanmeldung?',
  'Welche Module gelten als besonders arbeitsintensiv („Tricky Modules“)?',
  'Was muss ich bei der Wahl von CIDA und Informatik-WP beachten?',
  'Wann kann ich frühestens das Projektseminar (12 CP) und die Masterarbeit anmelden?',
  'Wie kann ich die 6 CP Additive Schlüsselkompetenzen (KOMPETENZ-K1) einbringen?',
  'Welche Kickoff-Termine stehen zum Semesterstart im WiSe 2026/27 an?',
  'Kann ich mein Masterprofil nach der ersten Prüfung noch wechseln?',
  'Stelle mir einen entspannten 24-CP-Plan plus 6 CP Auflagen zusammen.',
  'Welche Module aus „Weitere Grundlagen (WP)“ eignen sich für BWLer?',
];

export const PROMPT_STARTERS: string[] = PROMPT_STARTER_POOL.slice(0, 3);

export function getRandomPromptStarters(count = 3): string[] {
  const pool = [...PROMPT_STARTER_POOL];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.min(count, pool.length));
}

export const DIT_MODULES: DitModule[] = [
  // ========================
  // WiSe 2026/27 (Echtzeit-Abgleich mit eCampus Studienplaner V-7, Stand Nov. 2026)
  // ========================
  {
    id: 'bwl-p2',
    semester: 'wise2627',
    code: 'BWL-P2',
    title: 'Informationsmanagement',
    ecampusTitle: 'Informationsmanagement (Modul 2010 · WiWi-6010-V1)',
    cp: 6,
    area: 'BWL Pflicht',
    language: 'Deutsch (EN-Literatur)',
    ecampusLanguageMismatch: false,
    languageNote:
      'Vorlesung auf Deutsch mit englischer Fachliteratur. eCampus WiSe 26/27 (jedes 2. Semester): wöchentlich Mo 19.10.26–15.02.27, 08:00–12:00 Uhr (Nora-Platiel 8, R 0422) bei Prof. Dr. Matthias Söllner & Sophia Meywirth.',
    examType: 'Klausur (90 Min.) / Referat+Ausarbeitung / Hausarbeit (ca. 20 S.)',
    workload: 3,
    workloadComment:
      '180 Std. Gesamtaufwand (60 Std. Kontaktstudium + 120 Std. Selbststudium). Klar strukturierte BWL-Pflichtbasis im 1. Semester.',
    officialPrerequisite:
      'Keine formalen Voraussetzungen · Pflichtmodul im Konto 2100 BWL (12 CP insgesamt, PO-2024)',
    studentTip:
      'Abweichung zum älteren Vorstellungs-PDF (dort fehlte die Uhrzeit): Laut aktuellem eCampus-Export findet die Vorlesung regulär Mo 08:00–12:00 Uhr in R 0422 (Nora-Platiel 8) statt; Prüfung 213010 am Di 09.02.27 (10:00–12:00, HS 5 Arnold-Bode 12) bei Dr. Boris Lehnert.',
    learningGoals: [
      'Strategische Bedeutung von IS',
      'Einbettung in Organisationsprozesse',
      'Steuerung von Informationsprozessen',
      'Top-Management-Entscheidungsunterstützung',
    ],
    recommendedFor: ['BWL', 'Startup', 'General'],
    schedule: [
      {
        id: 'bwlp2-vl',
        day: 'Mo',
        startHour: 8,
        endHour: 12,
        startTime: '08:00',
        endTime: '12:00',
        room: 'Nora-Platiel 8, R 0422',
        sessionType: 'Vorlesung',
      },
    ],
    realScheduleLabel:
      'Mo 08:00–12:00 Uhr (19.10.26–15.02.27) · R 0422 (Nora-Platiel 8) · Prof. Söllner / S. Meywirth',
    customExamDateRoom:
      'Di 09.02.27 · 10:00–12:00 Uhr · HS 5 (R 0506, Arnold-Bode 12) · Dr. B. Lehnert · Anm. 01.10.26–04.02.27, Abm. bis 08.02.27',
  },
  {
    id: 'wi-p1',
    semester: 'wise2627',
    code: 'WI-P1',
    title: 'Service-Engineering & -Management',
    ecampusTitle: 'Service-Engineering & -Management (Modul 3310 · WiWi-6320-V1)',
    cp: 6,
    area: 'Wirtschaftsinformatik Pflicht',
    language: 'Deutsch (EN-Literatur)',
    ecampusLanguageMismatch: false,
    languageNote:
      'Turnus: in jedem Semester. Im eCampus WiSe 26/27 ist für die 1. Parallelgruppe (Dienstleistungsengineering und -management) der Termin Do 15.10.26, 10:00–11:00 Uhr bei Antonia Tolzin eingetragen.',
    examType: 'Klausur (90 Min.) / Referat+Ausarbeitung (ca. 12 S.) / Hausarbeit',
    workload: 3,
    workloadComment:
      '180 Std. (60 Std. Kontakt + 120 Std. Selbststudium, V/S 4 SWS). Gut planbarer Arbeitsaufwand mit starkem Praxis- und Gruppenarbeitsanteil.',
    officialPrerequisite:
      'Pflichtmodul im Konto 2500 Wirtschaftsinformatik (12 CP). Turnus: in jedem Semester (eCampus-Empfehlung 2. FS / alt. 1. FS; SVP: 1. FS).',
    studentTip:
      'In eCampus ist aktuell nur der Auftakt Do 15.10.26 (10:00–11:00 Uhr, Antonia Tolzin) hinterlegt; für die zweite Prüfungsoption Collaboration Engineering (217590) stehen im WiSe 26/27 noch keine Prüfungstermine im Export.',
    learningGoals: [
      'Service Economy & IT-Dienstleistungen',
      'Service-Vorgehensmodelle',
      'Collaboration Engineering',
      'CSCW & digitale Arbeitsformen',
    ],
    recommendedFor: ['BWL', 'Startup', 'General'],
    schedule: [
      {
        id: 'wip1-kickoff',
        day: 'Do',
        startHour: 10,
        endHour: 11,
        startTime: '10:00',
        endTime: '11:00',
        room: 'Kickoff 15.10.26 (weitere Termine n.V.)',
        sessionType: 'Vorlesung',
      },
    ],
    realScheduleLabel:
      'Do 15.10.26, 10:00–11:00 Uhr (Dienstleistungsengineering · Antonia Tolzin; weitere Termine in eCampus offen)',
  },
  {
    id: 'wahl-48',
    semester: 'wise2627',
    code: 'WAHL-48',
    title: 'Rechtliche Grundlagen für Wirtschaftsinformatik',
    ecampusTitle: 'Rechtliche Grundlagen für Wirtschaftsinformatik (Modul 3010)',
    cp: 6,
    area: 'Weitere Grundlagen (WP)',
    language: 'Deutsch',
    ecampusLanguageMismatch: false,
    languageNote:
      'eCampus WiSe 26/27: „Zivilrecht für Nebenfach“ (in jedem Semester) läuft Mi 21.10.26–10.02.27, 10:00–12:00 Uhr (+ Kickoff Mi 14.10. 16–17h) in HS 3 (R 1135 CC) bei apl. Prof. Dr. Nikolaj Fischer. Teil „R4 Grundlagen des Rechts der digitalen Gesellschaft“ hat im WiSe 26/27 keine Vorlesungstermine.',
    examType: '2 Teilleistungen P1 (50%) & P2 (50%): je Klausur (60–90 Min.) oder Seminararbeit',
    workload: 3,
    workloadComment:
      '180 Std. Gesamtaufwand mit zwei gleichgewichteten Teilprüfungen (277010 & 277011). Juristische Gutachtentechnik ist anfangs ungewohnt, aber sehr systematisch.',
    officialPrerequisite:
      'Wahlpflichtbereich Konto 3100 „Weitere Grundlagen“ (insgesamt 12 CP erforderlich)',
    studentTip:
      'Wichtiger eCampus-Hinweis: Im WiSe 26/27 findet nur „Zivilrecht für Nebenfach“ (Mi 10–12h, HS 3) regulär statt. Für R4 (277011) lag bereits am Fr 23.10.26 ein früher Prüfungstermin (Anmeldung bis 18.10. abgelaufen); 1. PL (277010) hat noch keinen Termin.',
    learningGoals: [
      'Bürgerliches Recht & Digitalgesellschaft',
      'Rechtliche Verortung digitaler Transformation',
      'Juristische Gutachtentechnik',
      'Privatrechtliche Problembewältigung',
    ],
    recommendedFor: ['BWL', 'Startup', 'General'],
    schedule: [
      {
        id: 'wahl48-zivil',
        day: 'Mi',
        startHour: 10,
        endHour: 12,
        startTime: '10:00',
        endTime: '12:00',
        room: 'HS 3 (R 1135 CC)',
        sessionType: 'Vorlesung',
      },
    ],
    realScheduleLabel:
      'Zivilrecht: Mi 10:00–12:00 Uhr (21.10.–10.02., Kickoff 14.10. 16–17h) · HS 3 (R 1135 CC) · apl. Prof. N. Fischer',
    customExamDateRoom:
      '2. PL R4 (277011): Fr 23.10.26, 10:00–14:00 HS 5 CC (Anm. bis 18.10. abgelaufen); 1. PL (277010): noch kein Termin',
  },
  {
    id: 'wahl-58',
    semester: 'wise2627',
    code: 'WAHL-58',
    title: 'Applied Research',
    ecampusTitle: 'Applied Research (Modul 3090 · Konto 3100 Weitere Grundlagen)',
    cp: 6,
    area: 'Weitere Grundlagen (WP)',
    language: 'Englisch',
    ecampusLanguageMismatch: false,
    languageNote:
      'eCampus WiSe 26/27: „Applied Research (DE/EN)“ (WiWi-7330-V1, jährlich) findet an 5 Blockterminen statt; zusätzlich ist „Advanced Forecasting Methods for Data Science Practitioners“ (Dominik Heinisch, Di 18–20h + Sa/Block) im Modul 3090 zugeordnet.',
    examType: 'Hausarbeit (Studienleistung 277012 & Prüfungsleistung 277013)',
    workload: 3,
    workloadComment:
      '180 Std. (40h Kontaktstudium + 140h Selbststudium). Praxis-Pendant zu WI-P2 für qualitative, quantitative & Design-Science-Forschung.',
    officialPrerequisite:
      'Konto 3100 „Weitere Grundlagen“ (empfohlen für 1. FS, alt. 2. FS) — nicht erst im Sommersemester!',
    studentTip:
      'Abweichung zum alten Studienverlaufsplan (dort 2. Sem./SoSe): Laut aktuellem eCampus-Export ist Applied Research im WiSe 26/27 für das 1. FS aktiv! Hausarbeit-Abgabe (277012/13) am Mi 31.03.27 bei Prof. Söllner / S. Götz (An-/Abmeldung 04.11.–30.11.26).',
    learningGoals: [
      'Qualitative & quantitative Methoden',
      'Design Science & Literaturanalyse',
      'Forschungsfrage & Methodendesign',
      'Wissenschaftliche Ausarbeitung',
    ],
    recommendedFor: ['General', 'BWL', 'Informatik'],
    schedule: [
      {
        id: 'wahl58-forecasting',
        day: 'Di',
        startHour: 18,
        endHour: 20,
        startTime: '18:00',
        endTime: '20:00',
        room: 'R 1110, SR 1 CC (Forecasting)',
        sessionType: 'Seminar',
        selected: false,
      },
    ],
    realScheduleLabel:
      'Applied Research (DE/EN): Do 22.10, 29.10, 05.11 (14–16h), Di 01.12, 02.02 (14–18h) · Alt. im Modul: Forecasting Di 18–20h + Block',
    customExamDateRoom:
      'Hausarbeit (277012/13): Mi 31.03.27 · Prof. M. Söllner / S. Götz · An-/Abm. 04.11.26–30.11.26',
  },
  {
    id: 'wahl-susm',
    semester: 'wise2627',
    code: 'WAHL-SUSM',
    title: 'Analytics for Sustainable Marketing',
    ecampusTitle: 'Analytics for Sustainable Marketing (Modul 2303 · Weitere Grundlagen)',
    cp: 6,
    area: 'Weitere Grundlagen (WP)',
    language: 'Englisch',
    ecampusLanguageMismatch: false,
    languageNote:
      'eCampus WiSe 26/27 im Konto 3100: Zwei aktive englischsprachige Masterseminare zur Wahl (SusM-11 nachmittags oder SusM-12 vormittags).',
    examType: 'Referat mit schriftlicher Ausarbeitung (2030079)',
    workload: 3,
    workloadComment:
      '180 Std. Seminararbeit mit Fokus auf empirische/nachhaltige Marketinganalysen und Students’ Conference im Januar.',
    officialPrerequisite:
      'Wahlpflichtbereich Konto 3100 „Weitere Grundlagen“ (12 CP)',
    studentTip:
      'In eCampus als eigenes Modul 2303 im Konto 3100 gelistet: Wähle entweder SusM-11 (Di 12–16h, R 3516, Prof. Salem) oder SusM-12 (Di 08–12h, R 0211, Prof. Wagner) — Konferenz-/Prüfungstermin bereits am Di 12.01.27!',
    learningGoals: [
      'Sustainable Marketing Analytics',
      'Consumer Engagement & Policy',
      'Empirische Fallstudien',
      'Students’ Conference Präsentation',
    ],
    recommendedFor: ['BWL', 'General', 'Startup'],
    schedule: [
      {
        id: 'wahlsusm-11',
        day: 'Di',
        startHour: 12,
        endHour: 16,
        startTime: '12:00',
        endTime: '16:00',
        room: 'Möncheberg 7, R 3516 (SusM-11)',
        sessionType: 'Seminar',
        selected: true,
      },
      {
        id: 'wahlsusm-12',
        day: 'Di',
        startHour: 8,
        endHour: 12,
        startTime: '08:00',
        endTime: '12:00',
        room: 'Nora-Platiel 6, R 0211 (SusM-12)',
        sessionType: 'Seminar',
        selected: false,
      },
    ],
    realScheduleLabel:
      'SusM-11: Di 12:00–16:00 (R 3516) + Mo 11.01. 10–16h ODER SusM-12: Di 08:00–12:00 (R 0211)',
    customExamDateRoom:
      'Referat + Ausarbeitung (2030079): Di 12.01.27 (12–16h Prof. Salem / 08–12h Prof. Wagner) · Anm. 18.11.26–07.01.27, Abm. bis 11.01.27',
  },
  {
    id: 'wahl-55',
    semester: 'wise2627',
    code: 'WAHL-55',
    title: 'Arbeits- und Organisationspsychologie 2',
    ecampusTitle: 'Arbeits- und Organisationspsychologie 2 (Modul 8006 · 3 CP)',
    cp: 3,
    area: 'Weitere Grundlagen (WP)',
    language: 'Deutsch',
    ecampusLanguageMismatch: false,
    languageNote:
      'eCampus Turnus: nur im Wintersemester! Wöchentlich Mo 19.10.26–08.02.27, 16:00–18:00 Uhr in HS 5 (R 1101 CC) bei Prof. Dr. habil. Oliver Sträter.',
    examType: 'E-Klausur (90 Min. · 101108 für 3 CP / 101008 für 2 CP)',
    workload: 2,
    workloadComment:
      '90 Std. Arbeitsaufwand (3 CP in Kombination z. B. mit Teil 1 aus dem Sommersemester für volle 6 CP).',
    officialPrerequisite:
      'Konto 3100 „Weitere Grundlagen“ · Turnus ausschließlich im Wintersemester',
    studentTip:
      'Wird laut eCampus ausschließlich im Wintersemester angeboten (Teil 1 nur im Sommersemester). E-Klausur am Mo 01.03.27 im E-Assessmentcenter (Anm. 01.02.–21.02.27).',
    learningGoals: [
      'Organisationspsychologie',
      'Arbeitsgestaltung & Belastung',
      'Menschliche Zuverlässigkeit',
      'Führung & Systemergonomie',
    ],
    recommendedFor: ['General', 'BWL'],
    schedule: [
      {
        id: 'wahl55-vl',
        day: 'Mo',
        startHour: 16,
        endHour: 18,
        startTime: '16:00',
        endTime: '18:00',
        room: 'HS 5 (R 1101 CC)',
        sessionType: 'Vorlesung',
      },
    ],
    realScheduleLabel:
      'Mo 16:00–18:00 Uhr (19.10.26–08.02.27) · HS 5 (R 1101 CC) · Prof. Dr. habil. O. Sträter',
    customExamDateRoom:
      'E-Klausur (101108, 3cr): Mo 01.03.27 · 10:00–13:30 (Gr. 1: 10–11:30) · E-Assessmentcenter · Prof. Sträter · Anm. 01.02.–21.02.27',
  },
  {
    id: 'wahl-1',
    semester: 'wise2627',
    code: 'WAHL-1',
    title: 'Pattern Recognition and Machine Learning I',
    ecampusTitle: 'Pattern Recognition and Machine Learning I (Modul 3790)',
    cp: 6,
    area: 'Informatik (WP)',
    language: 'Englisch',
    ecampusLanguageMismatch: false,
    languageNote:
      'eCampus WiSe 26/27 (jedes 2. Semester): VL Mo 14:00–16:00 Uhr (19.10. HS 0425, 26.10. HS -1319, ab 02.11. HS 0315 WA 73); Übung Mi 08:30–10:00 (M.Sc. D. Huseljic) oder 10:00–11:30 (M. Herde).',
    examType: 'Klausur (120 Min.) oder mündl. Prüfung (20 Min.) · Vorleistung S1',
    workload: 5,
    workloadComment:
      '180 Std. (60h Präsenz + 120h Selbststudium) mit verpflichtender Studienleistung S1 (regelmäßige Übungsaufgaben als Klausurzulassung!).',
    officialPrerequisite:
      'Konto 3200 Informatik (WP) oder Konto 3300 Profil CIDA (keine Doppelanrechnung!). Solide Mathe-/Statistik- und Programmierkenntnisse nötig.',
    studentTip:
      'Tricky Module! Wähle in den Details deine passende Übungsgruppe (Mi 08:30–10:00 oder 10:00–11:30). Für die Prüfung (104006) ist im eCampus-Export aktuell noch kein Termin hinterlegt.',
    learningGoals: [
      'Algorithmen der Mustererkennung',
      'Klassifikations- & Regressionsmodelle',
      'Eigenständige ML-Anwendungen',
      'Kritische Verfahrensbewertung',
    ],
    recommendedFor: ['Informatik'],
    isTricky: true,
    schedule: [
      {
        id: 'wahl1-vl',
        day: 'Mo',
        startHour: 14,
        endHour: 16,
        startTime: '14:00',
        endTime: '16:00',
        room: 'HS 0315 WA 73 (ab 02.11.; Start R 0425)',
        sessionType: 'Vorlesung',
        selected: true,
      },
      {
        id: 'wahl1-ue1',
        day: 'Mi',
        startHour: 8.5,
        endHour: 10,
        startTime: '08:30',
        endTime: '10:00',
        room: 'Ü Gr. 1 (D. Huseljic · Raum fehlt)',
        sessionType: 'Übung',
        selected: true,
      },
      {
        id: 'wahl1-ue2',
        day: 'Mi',
        startHour: 10,
        endHour: 11.5,
        startTime: '10:00',
        endTime: '11:30',
        room: 'Ü Gr. 2 (M. Herde · Raum fehlt)',
        sessionType: 'Übung',
        selected: false,
      },
    ],
    realScheduleLabel:
      'VL Mo 14:00–16:00 (HS 0315 WA 73); Ü Mi 08:30–10:00 (Huseljic) oder 10:00–11:30 (Herde)',
  },
  {
    id: 'wahl-8',
    semester: 'wise2627',
    code: 'WAHL-8',
    title: 'Begriffliche Datenanalyse / Conceptual Data Analysis',
    ecampusTitle: 'Begriffliche Datenanalyse (Modul 2414 · Inform-4030-V1/S1)',
    cp: 6,
    area: 'Informatik (WP)',
    language: 'Deutsch (EN-Literatur)',
    ecampusLanguageMismatch: false,
    languageNote:
      'eCampus WiSe 26/27 (jedes 2. Semester): VL Di 20.10.26–09.02.27, 10:15–11:45 Uhr (HS 0315 WA 73); Übung Do 22.10.26–11.02.27, 16:00–17:30 Uhr (R -1606 WA-Neubau).',
    examType: 'Mündliche Prüfung (ca. 30 Min.) oder Klausur (ca. 120 Min.) · Vorleistung S1',
    workload: 4,
    workloadComment:
      '180h (60h Präsenz + 120h Selbststudium). Formale Begriffsanalyse erfordert abstraktes mathematisches Denken; S1-Übungen sind Pflichtzulassung.',
    officialPrerequisite:
      'Konto 3200 Informatik (WP) oder Konto 3300 Profil CIDA (keine Überschneidung bei Doppelwahl).',
    studentTip:
      'Prüfung (225006) findet laut eCampus „nach Vereinbarung“ bei Prof. Dr. Gerd Stumme statt (An-/Abmeldung durchgehend 01.10.26–31.03.27). Ideal kombinierbar mit Labor Qualitative Datenanalyse (WAHL-14).',
    learningGoals: [
      'Formale Begriffsanalyse (FCA)',
      'Wissensverarbeitung & -repräsentation',
      'Strukturierte Datenexploration',
      'Verbandstheoretische Modelle',
    ],
    recommendedFor: ['Informatik', 'General'],
    isTricky: true,
    schedule: [
      {
        id: 'wahl8-vl',
        day: 'Di',
        startHour: 10.25,
        endHour: 11.75,
        startTime: '10:15',
        endTime: '11:45',
        room: 'HS 0315 (WA 73)',
        sessionType: 'Vorlesung',
      },
      {
        id: 'wahl8-ue',
        day: 'Do',
        startHour: 16,
        endHour: 17.5,
        startTime: '16:00',
        endTime: '17:30',
        room: 'R -1606 (WA-Neubau)',
        sessionType: 'Übung',
      },
    ],
    realScheduleLabel:
      'VL Di 10:15–11:45 (HS 0315 WA 73); Ü Do 16:00–17:30 (R -1606 WA-Neubau)',
    customExamDateRoom:
      'Prüfung (225006): nach Vereinbarung · Prof. Dr. Gerd Stumme · An-/Abm. 01.10.26–31.03.27',
  },
  {
    id: 'wahl-16',
    semester: 'wise2627',
    code: 'WAHL-16',
    title: 'Parallele Programmierung',
    ecampusTitle: 'Parallele Programmierung (Modul 2425 · Inform-2540-V1/V2)',
    cp: 6,
    area: 'Informatik (WP)',
    language: 'Deutsch (EN-Literatur)',
    ecampusLanguageMismatch: false,
    languageNote:
      'eCampus WiSe 26/27 (jedes 2. Semester): Mi 21.10.26–10.02.27, 08:30–10:00 (R -1606 WA-Neubau) & Fr 16.10.26–12.02.27, 08:30–10:00 (HS -1319 WA 73) bei Prof. Dr. Claudia Fohry & M.Sc. Rüdiger Nather; Projektarbeit nach Vereinbarung.',
    examType: 'Projektarbeit (214002)',
    workload: 4,
    workloadComment:
      '180h (60h Präsenz + 120h Selbststudium). Hoher Programmier- und Debugging-Anteil bei parallelen Architekturen.',
    officialPrerequisite:
      'NUR Konto 3200 Informatik (WP) — nicht im CIDA-Profil (Konto 3300) enthalten!',
    studentTip:
      'Abweichung zum älteren Vorstellungs-PDF (dort pauschal „ab 26.10.“): Laut eCampus startete die VL bereits am Fr 16.10. bzw. Mi 21.10. um 08:30 Uhr. Ideal für CIDA-Studierende, da nicht im CIDA-Konto! Hinweis Prüfung 214002: Termin Fr 06.11.26 (R 2307A, Anm. bis 30.10. abgelaufen).',
    learningGoals: [
      'Parallele Programmiersysteme',
      'Multicore- & Architekturklassen',
      'Effiziente & wartbare Parallel-Programme',
      'Aktuelle Forschung zu Parallelität',
    ],
    recommendedFor: ['Informatik'],
    isTricky: true,
    schedule: [
      {
        id: 'wahl16-mi',
        day: 'Mi',
        startHour: 8.5,
        endHour: 10,
        startTime: '08:30',
        endTime: '10:00',
        room: 'R -1606 (WA-Neubau)',
        sessionType: 'Vorlesung',
      },
      {
        id: 'wahl16-fr',
        day: 'Fr',
        startHour: 8.5,
        endHour: 10,
        startTime: '08:30',
        endTime: '10:00',
        room: 'HS -1319 (WA 73)',
        sessionType: 'Vorlesung',
      },
    ],
    realScheduleLabel:
      'Mi 08:30–10:00 (R -1606 WA-Neubau) & Fr 08:30–10:00 (HS -1319 WA 73) · Projektarbeit n.V. · Prof. C. Fohry',
    customExamDateRoom:
      'Prüfung (214002): Fr 06.11.26 (Termine n.V., R 2307A) · Prof. C. Fohry · Anm. 01.10.–30.10.26 (abgelaufen)',
  },
  {
    id: 'wahl-7',
    semester: 'wise2627',
    code: 'WAHL-7',
    title: 'Agent-Based Modelling Lab',
    ecampusTitle: 'Agent-Based Modelling Lab (Modul 2440 · ETechn-2340-V1)',
    cp: 6,
    area: 'Informatik (WP)',
    language: 'Englisch',
    ecampusLanguageMismatch: false,
    languageNote:
      'eCampus WiSe 26/27 (jedes 2. Semester): Wöchentlich Do 22.10.26–11.02.27, 14:00–16:00 Uhr bei Dr. Friedrich Krebs & Dr. Sascha Holzhauer (Anmeldung bis 28.02.27).',
    examType: 'Ergebnispräsentation + mündliche Prüfung (ca. 25 Min.) · Vorleistung S1',
    workload: 4,
    workloadComment:
      '180 Std. Praktikum mit Simulationen, Modellierungsprojekten und Abschlusspräsentation.',
    officialPrerequisite:
      'NUR Konto 3200 Informatik (WP) — laut eCampus NICHT im Profil CIDA (Konto 3300) enthalten.',
    studentTip:
      'Laut eCampus-Echtzeitdaten im WiSe 26/27 aktiv (Do 14–16h) und hervorragend als CIDA-Ergänzung in Informatik WP geeignet, da keine Überschneidung mit Konto 3300 besteht.',
    learningGoals: [
      'Agentenbasierte Modellierung',
      'Komplexe soziale & technische Systeme',
      'Simulationsdesign & Validierung',
      'Wissenschaftliche Ergebnispräsentation',
    ],
    recommendedFor: ['Informatik', 'General'],
    schedule: [
      {
        id: 'wahl7-lab',
        day: 'Do',
        startHour: 14,
        endHour: 16,
        startTime: '14:00',
        endTime: '16:00',
        room: 'Raum fehlt',
        sessionType: 'Übung / Lab',
      },
    ],
    realScheduleLabel:
      'Do 14:00–16:00 Uhr (22.10.26–11.02.27) · Dr. F. Krebs, Dr. S. Holzhauer (Anm. bis 28.02.27)',
  },
  {
    id: 'wahl-59',
    semester: 'wise2627',
    code: 'WAHL-59',
    title: 'Prompt Engineering: Innovation Through Generative AI',
    ecampusTitle: 'Prompt Engineering: Innovation Through Generative AI (Modul 5310 · WiWi-7390-V1)',
    cp: 6,
    area: 'Profil UCeDI',
    language: 'Englisch',
    ecampusLanguageMismatch: false,
    languageNote:
      'eCampus WiSe 26/27 (jedes 2. Semester): 4 Blocktermine Mi 21.10., 04.11., 18.11., 09.12.26 jeweils 15:00–17:00 Uhr; zugeordnete Alternativveranstaltung im Modul: GenAI für Produktinnovationen und Prototyping.',
    examType: 'Präsentation mit schriftlicher Ausarbeitung (ACM-Format · 277014)',
    workload: 3,
    workloadComment:
      '180 Std. (40 Std. Kontaktstudium + 140 Std. Selbststudium). Hoher Eigenanteil durch eigenes KI-Projekt und ACM-Paper.',
    officialPrerequisite:
      'Konto 3500 Masterprofil UCeDI (24 CP). Mit Prüfungsantritt wird das Masterprofil UCeDI verbindlich festgelegt!',
    studentTip:
      'Termine im eCampus: Mi 21.10., 04.11., 18.11., 09.12.26 (15:00–17:00). Prüfung (277014, 1. PG) am Mi 09.12.26 15–17h bei F. Weber, Prof. M. Söllner & T. Wambsganss (Anm. 05.11.–29.11.26, Abm. bis 30.11.26).',
    learningGoals: [
      'NLP & Large Language Models',
      'Strukturiertes Prompt Engineering',
      'Ethik, Recht & Social Impact von KI',
      'ACM-Forschungsdokumentation',
    ],
    recommendedFor: ['Startup', 'Informatik', 'BWL'],
    schedule: [],
    realScheduleLabel:
      'Blocktermine: Mi 21.10., 04.11., 18.11., 09.12.26 (15:00–17:00 Uhr) · Alt.: GenAI Block Sa/So 24.–25.10. + Di-Termine',
    customExamDateRoom:
      'Mi 09.12.26 · 15:00–17:00 Uhr (277014 PG 1) · F. Weber / Prof. Söllner / T. Wambsganss · Anm. 05.11.–29.11.26 (GenAI PG 2: Di 15.12.26, Anm. bis 10.12.)',
  },
  {
    id: 'wahl-60',
    semester: 'wise2627',
    code: 'WAHL-60',
    title: 'Skalierbare digitale Unternehmen (B2B) gründen',
    ecampusTitle: 'Skalierbare digitale Unternehmen (B2B) gründen (Modul 5311 · WiWi-7760-V1)',
    cp: 6,
    area: 'Profil UCeDI',
    language: 'Deutsch',
    ecampusLanguageMismatch: false,
    languageNote:
      'eCampus-Hinweis: Auf WiWi-7760-V1 sind im WiSe 26/27 keine eigenen Einzeltermine eingetragen; über die Veranstaltungsgruppe WiWi-7760-VG1 sind „GenAI für Produktinnovationen und Prototyping“ sowie „Prompt Engineering“ verknüpft.',
    examType: 'Präsentation mit schriftlicher Ausarbeitung · Vorleistung S1 (Übungsaufgabe)',
    workload: 3,
    workloadComment:
      'Praxisintensive Fallbearbeitung zu B2B-Gründung und Skalierung mit semantischer KI und Feedback durch Gründer.',
    officialPrerequisite:
      'Konto 3500 Masterprofil UCeDI (24 CP). Festlegung des Profils mit erstem Prüfungsantritt (§ 8 Abs. 5 FPO).',
    studentTip:
      'Prüfe in eCampus bei Belegung von Modul 5311, ob du über WiWi-7760-VG1 an „GenAI für Produktinnovationen und Prototyping“ (Sa/So 24.–25.10., Di 24.11., 15.12., 12.01.) teilnimmst.',
    learningGoals: [
      'Semantische KI in Geschäftsmodellen',
      'B2B-Skalierung & Go-to-Market',
      'Schnelle Produkt-Iteration',
      'Reale Kasseler Startup-Cases',
    ],
    recommendedFor: ['Startup', 'BWL'],
    schedule: [],
    realScheduleLabel:
      'Keine Einzeltermine auf WiWi-7760-V1 · Über VG1 verknüpft: GenAI (24.–25.10., 24.11., 15.12., 12.01.) & Prompt Eng.',
  },
  {
    id: 'wahl-41',
    semester: 'wise2627',
    code: 'WAHL-41',
    title: 'Mensch-Maschine-Systeme 1 (mit Seminarteil)',
    ecampusTitle: 'Mensch-Maschine-Systeme 1 (mit Seminarteil) (Modul 5416 · 6 CP)',
    cp: 6,
    area: 'Profil UCeDI',
    language: 'Deutsch',
    ecampusLanguageMismatch: false,
    languageNote:
      'eCampus WiSe 26/27 (Turnus: nur im Wintersemester): Wöchentlich Do 15.10.26–11.02.27, 14:00–16:00 Uhr in Hörsaal 0400 (Möncheberg 7) bei Prof. Dr.-Ing. Ludger Schmidt.',
    examType: 'Klausur (90 Min.) oder mündl. Prüfung (20 Min.) · Vorleistung S1 (Anwesenheit)',
    workload: 3,
    workloadComment:
      '180 Std. (6 CP Modul inkl. Seminarteil im eCampus Konto 3500 — Abweichung zu älteren 3-CP-Angaben ohne Seminarteil!).',
    officialPrerequisite:
      'Konto 3500 Masterprofil UCeDI (24 CP) · Turnus: nur im Wintersemester',
    studentTip:
      'Wichtig: Im eCampus steht Modul 5416 mit 6 Credits („mit Seminarteil“)! Klausur (102017) am Mi 24.02.27 (10:00–14:00, Klausurzeitraum 10:30–12:00) in HS 0117 (Kurt-Wolters 3), Anm. 27.01.–16.02.27.',
    learningGoals: [
      'Grundlagen Mensch-Maschine-Systeme',
      'Kognitive & physische Ergonomie',
      'Interaktionsgestaltung',
      'Systembewertung im Seminarteil',
    ],
    recommendedFor: ['Informatik', 'General'],
    schedule: [
      {
        id: 'wahl41-vl',
        day: 'Do',
        startHour: 14,
        endHour: 16,
        startTime: '14:00',
        endTime: '16:00',
        room: 'HS 0400 (Möncheberg 7)',
        sessionType: 'Vorlesung',
      },
    ],
    realScheduleLabel:
      'Do 14:00–16:00 Uhr (15.10.26–11.02.27) · HS 0400 (Möncheberg 7) · Prof. Dr.-Ing. L. Schmidt',
    customExamDateRoom:
      'Mi 24.02.27 · 10:00–14:00 (Klausur 10:30–12:00) · HS 0117 (Kurt-Wolters 3) · Prof. L. Schmidt · Anm. 27.01.–16.02.27, Abm. bis 23.02.27',
  },
  {
    id: 'wahl-46',
    semester: 'wise2627',
    code: 'WAHL-46',
    title: 'Seminar Automatisierung',
    ecampusTitle: 'Seminar Automatisierung (Modul 5310 · MaschB-1430)',
    cp: 6,
    area: 'Profil UCeDI',
    language: 'Deutsch',
    ecampusLanguageMismatch: false,
    languageNote:
      'eCampus WiSe 26/27 (nur im Wintersemester / in jedem Semester): Wöchentlich Do 15.10.26–11.02.27, 16:00–18:00 Uhr in Raum 0614 (Möncheberg 7) bei Prof. Dr.-Ing. Ludger Schmidt.',
    examType: 'Seminarvortrag oder Hausarbeit · Vorleistung S1 (Anwesenheitspflicht)',
    workload: 3,
    workloadComment:
      '180 Std. (60h Kontakt + 120h Selbststudium). Fokus auf menschzentrierte Automatisierungssysteme.',
    officialPrerequisite: 'Konto 3500 Masterprofil UCeDI (24 CP) · Anwesenheitspflicht im Seminar',
    studentTip:
      'Abweichung: Anders als früher für das SoSe geführt, findet das Seminar Automatisierung laut eCampus im WiSe 26/27 wöchentlich Do 16:00–18:00 direkt nach Mensch-Maschine-Systeme 1 statt!',
    learningGoals: [
      'Wissenschaftlich-technische Automatisierung',
      'Systemanalyse & Bewertung',
      'Präsentation selbsterarbeiteter Themen',
      'Fachdiskussion',
    ],
    recommendedFor: ['Informatik', 'General'],
    schedule: [
      {
        id: 'wahl46-sem',
        day: 'Do',
        startHour: 16,
        endHour: 18,
        startTime: '16:00',
        endTime: '18:00',
        room: 'R 0614 (Möncheberg 7)',
        sessionType: 'Seminar',
      },
    ],
    realScheduleLabel:
      'Do 16:00–18:00 Uhr (15.10.26–11.02.27) · R 0614 (Möncheberg 7) · Prof. Dr.-Ing. L. Schmidt',
  },
  {
    id: 'wahl-uc1',
    semester: 'wise2627',
    code: 'UCeDI-NEU1',
    title: 'Responsible Design and Sustainable Operation of Enterprise Systems',
    ecampusTitle: 'Responsible Design and Sustainable Operation of Enterprise Systems (unter Modul 5309)',
    cp: 6,
    area: 'Profil UCeDI',
    language: 'Englisch',
    ecampusLanguageMismatch: false,
    languageNote:
      'eCampus WiSe 26/27 (nur im Wintersemester) unter Modul 5309 Forschung unter Anleitung: 4 Präsenztermine bei Prof. Dr. Sebastian Lins (20.10. R 3012, 04.11. R 4314, 20.01. R 0607, 09.02. R 1110 CC).',
    examType: 'Präsentation mit schriftlicher Ausarbeitung (Prüfung 217630)',
    workload: 3,
    workloadComment:
      '180 Std. Arbeitsaufwand mit Fokus auf nachhaltige Unternehmenssysteme und verantwortungsvolles IT-Design.',
    officialPrerequisite:
      'Konto 3500 Masterprofil UCeDI (24 CP, Modul 5309) · Turnus: nur im Wintersemester',
    studentTip:
      'Brandneues Wintersemester-Seminar bei Prof. Dr. Sebastian Lins! Gut planbare Einzeltermine statt wöchentlicher Präsenzpflicht.',
    learningGoals: [
      'Sustainable Enterprise Architecture',
      'Responsible System Design',
      'Green IT Operations',
      'Socio-technical Impact',
    ],
    recommendedFor: ['BWL', 'General', 'Informatik'],
    schedule: [],
    realScheduleLabel:
      'Di 20.10. 10–11:30 (R 3012), Mi 04.11. 10–12 (R 4314), Mi 20.01. 10–12 (R 0607), Di 09.02. 10–11:30 (R 1110 CC) · Prof. S. Lins',
  },
  {
    id: 'wahl-uc2',
    semester: 'wise2627',
    code: 'UCeDI-NEU2',
    title: 'Trustworthy Emerging Information Systems',
    ecampusTitle: 'Trustworthy Emerging Information Systems (unter Modul 5309)',
    cp: 6,
    area: 'Profil UCeDI',
    language: 'Englisch',
    ecampusLanguageMismatch: false,
    languageNote:
      'eCampus WiSe 26/27 (nur im Wintersemester) unter Modul 5309 Forschung unter Anleitung: 5 Blocktermine zwischen Oktober 2026 und Februar 2027 (Raum nach Vereinbarung).',
    examType: 'Seminararbeit & Präsentation (Prüfung 217630)',
    workload: 3,
    workloadComment:
      'Forschungsorientiertes Seminar zu Vertrauen, Transparenz und Governance neuartiger Informationssysteme.',
    officialPrerequisite:
      'Konto 3500 Masterprofil UCeDI (24 CP, Modul 5309) · Turnus: nur im Wintersemester',
    studentTip:
      'Ideal als Vorbereitung für ein Forschungsthema im Bereich Trustworthy AI / Information Systems.',
    learningGoals: [
      'Trustworthy AI & IS',
      'System-Transparenz & Zertifizierung',
      'Emerging Technologies Governance',
      'Empirische Bewertung',
    ],
    recommendedFor: ['General', 'Informatik', 'BWL'],
    schedule: [],
    realScheduleLabel:
      'Do 22.10., Mo 02.11., Mi 25.11., Do 17.12. (je 10–12h) & Mo 08.02. (13–15h) · n.V.',
  },
  {
    id: 'wahl-uc3',
    semester: 'wise2627',
    code: 'UCeDI-NEU3',
    title: 'Information Systems Research and Innovation Seminar',
    ecampusTitle: 'Information Systems Research and Innovation Seminar (unter Modul 5309)',
    cp: 6,
    area: 'Profil UCeDI',
    language: 'Englisch',
    ecampusLanguageMismatch: false,
    languageNote:
      'eCampus WiSe 26/27 (in jedem Semester, Semesterferienkurs unter Modul 5309): Di 16.02.27 & Di 02.03.27 (R 1120 Kurt-Wolters 3) sowie Di 06.04.27 jeweils 10:00–16:00 Uhr bei Prof. Dr. Sebastian Lins.',
    examType: 'Seminararbeit & Präsentation (Prüfung 217630)',
    workload: 3,
    workloadComment:
      '180 Std. Kompakter Ferienkurs mit drei Ganztages-Blockterminen nach der regulären Vorlesungszeit.',
    officialPrerequisite:
      'Konto 3500 Masterprofil UCeDI (24 CP, Modul 5309) · Turnus: in jedem Semester',
    studentTip:
      'Perfekt, um in der vorlesungsfreien Zeit (Feb–Apr) noch 6 CP ohne Überschneidung mit dem regulären Stundenplan zu sammeln!',
    learningGoals: [
      'IS-Forschungsdesign',
      'Innovationsforschung & Prototyping',
      'Literatur- & Empirie-Analyse',
      'Wissenschaftliche Präsentation',
    ],
    recommendedFor: ['General', 'BWL', 'Informatik'],
    schedule: [],
    realScheduleLabel:
      'Ferienkurs: Di 16.02.27, Di 02.03.27 (R 1120 Kurt-Wolters 3) & Di 06.04.27 je 10:00–16:00 Uhr · Prof. S. Lins',
  },
  {
    id: 'wahl-29',
    semester: 'wise2627',
    code: 'WAHL-29',
    title: 'Business Model Innovation',
    ecampusTitle: 'Business Model Innovation (Modul 2320 · DiB-P2)',
    cp: 6,
    area: 'Profil DITraM',
    language: 'Deutsch (EN-Literatur)',
    ecampusLanguageMismatch: false,
    languageNote:
      'eCampus WiSe 26/27 (jedes 2. Semester): Wöchentlich Di 20.10.26–09.02.27, 08:00–12:00 Uhr in HS 3 (R 1135 CC) sowie ab 03.11. in R 3012 (Möncheberg 1) bei Prof. Dr. Patrick Spieth, Laura Hartung-Geyer & M.Sc. Kushagra Goel.',
    examType: 'Klausur (213820) / Referat + Ausarbeitung / Hausarbeit',
    workload: 3,
    workloadComment:
      '180 Std. (60 Std. Kontakt + 120 Std. Selbststudium). Abwechslungsreiche Fallstudien zu digitalen & dualen Geschäftsmodellen.',
    officialPrerequisite:
      'Konto 3400 Masterprofil DITraM (24 CP). Festlegung des Profils DITraM mit Prüfungsantritt!',
    studentTip:
      'Top-Anker im Profil DITraM: Wöchentlich Di 08:00–12:00 Uhr (Anm. zur Veranstaltung bis 28.02.27). Prüfung (213820 PG 1) am Di 09.02.27, 10:00–12:00 Uhr in HS 3 (R 1135 CC), Anm. 02.11.26–04.02.27.',
    learningGoals: [
      'Geschäftsmodellinnovationen',
      'Ideengenerierung & Strukturierung',
      'Duale & multiple Geschäftsmodelle',
      'Technologische Implikationen',
    ],
    recommendedFor: ['BWL', 'Startup'],
    schedule: [
      {
        id: 'wahl29-vl',
        day: 'Di',
        startHour: 8,
        endHour: 12,
        startTime: '08:00',
        endTime: '12:00',
        room: 'HS 3 (R 1135 CC) / R 3012',
        sessionType: 'Vorlesung',
      },
    ],
    realScheduleLabel:
      'Di 08:00–12:00 Uhr (20.10.26–09.02.27) · HS 3 (R 1135 CC) & R 3012 · Prof. P. Spieth, L. Hartung-Geyer, K. Goel',
    customExamDateRoom:
      'Di 09.02.27 · 10:00–12:00 Uhr (213820 PG 1) · HS 3 (R 1135 CC) · L. Hartung-Geyer / Prof. Spieth · Anm. 02.11.26–04.02.27, Abm. bis 08.02.27',
  },
  {
    id: 'wahl-32',
    semester: 'wise2627',
    code: 'WAHL-32',
    title: 'Customer Experience Management',
    ecampusTitle: 'Customer Experience Management (Modul 2302 · Profil DITraM)',
    cp: 6,
    area: 'Profil DITraM',
    language: 'Deutsch (EN-Literatur)',
    ecampusLanguageMismatch: false,
    languageNote:
      'eCampus WiSe 26/27: Seminar „Customer Experience Management“ (jedes 2. Semester) läuft Mo 19.10.26–08.02.27, 14:00–18:00 Uhr (R 4003 Möncheberg 1); Alternative im Modul (WiWi-6220-VG1): „Brand Management“ Fr 23.10.26–12.02.27, 12:00–16:00 Uhr (R 1110 CC, Prof. Dahlhoff).',
    examType: 'Präsentation (inkl. Diskussion) mit schriftlicher Ausarbeitung (261515)',
    workload: 3,
    workloadComment:
      '180 Std. (60h Kontakt + 120h Selbststudium). Customer Journey Touchpoints und verhaltenswissenschaftliche Theorien.',
    officialPrerequisite: 'Konto 3400 Masterprofil DITraM (24 CP)',
    studentTip:
      'Abweichung: Anders als früher für das SoSe angenommen, ist CEM laut aktuellem eCampus-Export regulär im WiSe 26/27 aktiv (Mo 14–18h in R 4003 bzw. Brand Management Fr 12–16h in R 1110)!',
    learningGoals: [
      'Determinanten der Customer Experience',
      'Customer Journey Touchpoints',
      'Verhaltenswissenschaftliche Theorien',
      'Organisatorische CEM-Umsetzung',
    ],
    recommendedFor: ['BWL', 'Startup'],
    schedule: [
      {
        id: 'wahl32-cem',
        day: 'Mo',
        startHour: 14,
        endHour: 18,
        startTime: '14:00',
        endTime: '18:00',
        room: 'Möncheberg 1, R 4003 (CEM)',
        sessionType: 'Seminar',
        selected: true,
      },
      {
        id: 'wahl32-brand',
        day: 'Fr',
        startHour: 12,
        endHour: 16,
        startTime: '12:00',
        endTime: '16:00',
        room: 'R 1110, SR 1 CC (Brand Mgmt)',
        sessionType: 'Seminar',
        selected: false,
      },
    ],
    realScheduleLabel:
      'CEM: Mo 14:00–18:00 (R 4003) ODER Brand Management: Fr 12:00–16:00 (R 1110 CC, Prof. Dahlhoff)',
  },
  {
    id: 'wahl-33',
    semester: 'wise2627',
    code: 'WAHL-33',
    title: 'Marketing Intelligence',
    ecampusTitle: 'Marketing Intelligence (Modul 5214 · Profil DITraM)',
    cp: 6,
    area: 'Profil DITraM',
    language: 'Deutsch (EN-Literatur)',
    ecampusLanguageMismatch: false,
    languageNote:
      'eCampus WiSe 26/27 (jedes 2. Semester): Wöchentlich Do 15.10.26–11.02.27, 14:00–18:00 Uhr in HS 3 (R 1135 CC) bei Prof. Dr. Andreas Mann.',
    examType: 'Klausur / mündl. Prüfung / Referat + Hausarbeit',
    workload: 3,
    workloadComment:
      '180 Std. (4 SWS V/Ü). Datengetriebene Marktforschung und analytische Marketingentscheidungen.',
    officialPrerequisite: 'Konto 3400 Masterprofil DITraM (24 CP)',
    studentTip:
      'Reguläres WiSe-26/27-Modul in HS 3 (Do 14–18h, Veranstaltungsanmeldung in eCampus bis 28.02.27).',
    learningGoals: [
      'Marketing-Datenanalyse',
      'Empirische Marktforschung',
      'Kunden- & Wettbewerbsanalysen',
      'Entscheidungsunterstützung',
    ],
    recommendedFor: ['BWL', 'Startup'],
    schedule: [
      {
        id: 'wahl33-vl',
        day: 'Do',
        startHour: 14,
        endHour: 18,
        startTime: '14:00',
        endTime: '18:00',
        room: 'HS 3 (R 1135 CC)',
        sessionType: 'Vorlesung',
      },
    ],
    realScheduleLabel:
      'Do 14:00–18:00 Uhr (15.10.26–11.02.27) · HS 3 (R 1135 CC) · Prof. Dr. A. Mann',
  },
  {
    id: 'wahl-31',
    semester: 'wise2627',
    code: 'WAHL-31',
    title: 'Technologiemanagement, Innovation & Entrepreneurship',
    ecampusTitle: 'Ausgewählte Themen TIME & Entrepreneurship (Modul 3340 · WiWi-6340-V1)',
    cp: 6,
    area: 'Profil DITraM',
    language: 'Deutsch (EN-Literatur)',
    ecampusLanguageMismatch: false,
    languageNote:
      'eCampus WiSe 26/27: Für das Projektseminar „Ausgewählte Themen TIME“ (in jedem Semester) wurden „noch keine Termine geplant“. Zweite Veranstaltung im Modul: „Künstliche Intelligenz als Innovationstreiber“ (jedes 2. Sem.) am Mo 14.12.26 (12–16h, R 2304) + Block 22.–26.03.27 (08–18h, R 4003) bei Laura Hartung-Geyer.',
    examType: 'Hausarbeit (KI als Innovationstreiber) / Klausur (Business Model Innovations) · 223620',
    workload: 3,
    workloadComment:
      '162 Std. Arbeitsaufwand; hohe Eigenständigkeit durch kompaktes Blockseminar im März.',
    officialPrerequisite: 'Konto 3400 Masterprofil DITraM (24 CP)',
    studentTip:
      'Achtung in eCampus: Das eigentliche Projektseminar WiWi-6340-V1 hat aktuell keine Termine; belege im WiSe 26/27 stattdessen „Künstliche Intelligenz als Innovationstreiber“ (Block im März, Hausarbeit Mi 31.03.27, Anm. 03.11.26–01.01.27).',
    learningGoals: [
      'KI als Innovationstreiber',
      'Strategic Entrepreneurship',
      'Technologie- & Innovationsakzeptanz',
      'Neuproduktentwicklung',
    ],
    recommendedFor: ['Startup', 'BWL'],
    schedule: [],
    realScheduleLabel:
      'TIME-Projektseminar: noch keine Termine geplant · „KI als Innovationstreiber“: Mo 14.12. 12–16h (R 2304) + Block 22.–26.03.27 (R 4003)',
    customExamDateRoom:
      'KI als Innovationstreiber (223620 PG 2): Hausarbeit Mi 31.03.27 (Anm./Abm. 03.11.26–01.01.27); PG 1 Business Model Inn.: Di 09.02.27 10–12h',
  },
  {
    id: 'wahl-34',
    semester: 'wise2627',
    code: 'WAHL-34',
    title: 'Digital Business (Wahl-Alternativen im Modul 3360)',
    ecampusTitle: 'Digital Business (Modul 3360 · WiWi-6360-VG1 / Prüfung 2030052)',
    cp: 6,
    area: 'Profil DITraM',
    language: 'Deutsch',
    ecampusLanguageMismatch: false,
    languageNote:
      'Wichtiger eCampus-Unterschied: Eine eigenständige Vorlesung „Digital Business“ findet im WiSe 26/27 NICHT statt! Unter Modul 3360 ist „GenAI für Produktinnovationen und Prototyping“ (Block 24.–25.10., 24.11., 15.12., 12.01.) verknüpft; Prüfung 2030052 deckt 5 Wahl-Alternativen ab.',
    examType: 'Prüfung 2030052 (z. B. Strategisches Entrepreneurship, GenAI, Prompt Eng., Applied Research)',
    workload: 3,
    workloadComment:
      '180 Std. Je nach gewählter Lehrveranstaltung unter Modul 3360 entweder Klausur (Strategisches Entrepreneurship) oder Seminarleistung.',
    officialPrerequisite: 'Konto 3400 Masterprofil DITraM (24 CP)',
    studentTip:
      'Abweichung zum Modulhandbuch: Die klassische Digital-Business-Vorlesung läuft im WiSe 26/27 nicht! Prüfe für 2030052 die Alternativen „GenAI für Produktinnovationen und Prototyping“ (Prüfung Di 15.12.26, Anm. bis 10.12.) oder „Strategisches Entrepreneurship“ (Do 25.03.27, 14–16h HS 4, Anm. bis 20.03.27).',
    learningGoals: [
      'GenAI-Produktinnovation & Prototyping',
      'Strategisches Entrepreneurship',
      'IT-Management & Wertbeitrag',
      'Digitale Geschäftsprozesse',
    ],
    recommendedFor: ['BWL', 'General', 'Startup'],
    schedule: [],
    realScheduleLabel:
      'Keine klassische VL „Digital Business“ im WiSe 26/27! Verknüpft: GenAI (24.–25.10. 10–17h; 24.11./15.12. 09–12h; 12.01. 14–17h)',
    customExamDateRoom:
      '2030052 PG 1 Strateg. Entrepreneurship: Do 25.03.27 14–16h HS 4 (Anm. bis 20.03.); PG 4 GenAI: Di 15.12.26 (Anm. bis 10.12.26)',
  },
  {
    id: 'wahl-36',
    semester: 'wise2627',
    code: 'WAHL-36',
    title: 'Machine Learning in the Context of Digital Transformation',
    ecampusTitle: 'Machine Learning in the Context of Digital Transformation (Modul 5217)',
    cp: 6,
    area: 'Profil DITraM',
    language: 'Englisch',
    ecampusLanguageMismatch: false,
    languageNote:
      'eCampus WiSe 26/27 (einmalig / unregelmäßig): Blockseminar bei Cornelius Reh am Di 03.11. (10–16h), Fr 06.11. (10–16h R 1111 CC), Fr 20.11. (10–18h), Fr 04.12. & Fr 29.01.27 (10–18h R 2215 Möncheberg 7).',
    examType: 'Hausarbeit (2.500 Wörter) · Vorleistungen S1 & S2 (277002–277004)',
    workload: 4,
    workloadComment:
      '180 Std. (30–60h Kontakt + 120–150h Selbststudium). Zwei Vorleistungen plus Hausarbeit!',
    officialPrerequisite: 'Konto 3400 Masterprofil DITraM (24 CP)',
    studentTip:
      'Achtung bei den Prüfungsfristen in eCampus: Für SL/PL (277002–277004) bei Prof. Hanelt / C. Reh war ein fiktiver Prüfungstermin am Do 05.11.26 (An-/Abmeldung 28.10.–04.11.26 bereits abgelaufen).',
    learningGoals: [
      'Datenanalyse & Preprocessing',
      'Supervised/Unsupervised/RL-Modelle',
      'ML-Anwendungsentwicklung',
      'Modellevaluation in der Praxis',
    ],
    recommendedFor: ['Informatik', 'BWL'],
    isTricky: true,
    schedule: [],
    realScheduleLabel:
      'Blocktermine (C. Reh): 03.11., 06.11. (10–16h R 1111 CC), 20.11., 04.12., 29.01.27 (10–18h R 2215 Möncheberg 7)',
    customExamDateRoom:
      'Fiktiver Termin (277002–4): Do 05.11.26 · Prof. Hanelt / C. Reh (Anm./Abm. 28.10.–04.11.26 abgelaufen)',
  },
  {
    id: 'wahl-37',
    semester: 'wise2627',
    code: 'WAHL-37',
    title: 'Social and Ethical Implications of Digitalization',
    ecampusTitle: 'Social and Ethical Implications of Digitalization (Modul 5218 · Profil DITraM)',
    cp: 6,
    area: 'Profil DITraM',
    language: 'Englisch',
    ecampusLanguageMismatch: false,
    languageNote:
      'eCampus WiSe 26/27 (einmalig / unregelmäßig): 5 Blocktermine (06.11., 27.11. R 1111 CC, 15.01. R 1215 Arnold-Bode 10, 05.02. R 1111 CC jeweils 10–16h; Abschlussklausur Fr 19.02.27 16:00–17:30 Uhr).',
    examType: 'Klausur (90 Min., E-Assessmentcenter · 277006) & Vorleistung S1 (277005)',
    workload: 3,
    workloadComment:
      '180 Std. Blockseminar zu gesellschaftlichen, ethischen und regulatorischen Folgen der Digitalisierung.',
    officialPrerequisite: 'Konto 3400 Masterprofil DITraM (24 CP)',
    studentTip:
      'Prüfungsleistung (277006) am Fr 19.02.27, 16:00–17:30 Uhr bei Prof. Hanelt & Thu Tran (Anmeldung 20.01.–14.02.27, Abmeldung bis 18.02.27; Studienleistungs-Anmeldung war 06.11.–13.11.26).',
    learningGoals: [
      'Digitale Ethik & Verantwortung',
      'Algorithmic Fairness & Bias',
      'Gesellschaftliche Transformation',
      'Regulierung & Governance',
    ],
    recommendedFor: ['General', 'BWL'],
    schedule: [],
    realScheduleLabel:
      'Block: Fr 06.11., 27.11. (R 1111 CC), 15.01. (R 1215 AB 10), 05.02. (R 1111 CC) 10–16h · 19.02. 16–17:30h',
    customExamDateRoom:
      'PL (277006): Fr 19.02.27 · 16:00–17:30 Uhr (E-Assessmentcenter) · Prof. Hanelt / Thu Tran · Anm. 20.01.–14.02.27 (SL-Anm. bis 13.11. abgelaufen)',
  },
  {
    id: 'wahl-21',
    semester: 'wise2627',
    code: 'WAHL-21',
    title: 'Projektmanagement 1: Einführung und Grundlagen',
    ecampusTitle: 'Projektmanagement 1: Einführung und Grundlagen (Modul 8031 / Teil von 4516)',
    cp: 3,
    area: 'Profil DITraM',
    language: 'Deutsch',
    ecampusLanguageMismatch: false,
    languageNote:
      'eCampus WiSe 26/27 (Turnus: nur im Wintersemester!): VL/Ü Di 20.10.26–09.02.27, 16:00–18:00 Uhr in HS 1 (R -1139 CC) bei Prof. Dr. Timo Braun, Eva Kirchner & Pia Hein; Übung Do 12.11.26–11.02.27 (PG 1: 08–10h oder PG 2: 10–12h).',
    examType: 'Klausur (60 Min. · 103011) · Vorleistung S1',
    workload: 2,
    workloadComment:
      '90 Std. (3 CP) — ideal kombinierbar mit weiteren 3-CP-PM-Modulen wie Cases & Debates (WAHL-25) oder Research Methods (WAHL-27).',
    officialPrerequisite:
      'Konto 3400 Masterprofil DITraM (24 CP) · Turnus: nur im Wintersemester (PM 2 nur im Sommersemester!)',
    studentTip:
      'Prüfung (103011) am Mo 15.03.27, 10:00–14:00 Uhr in HS 1 (R -1139 CC), sehr großzügige An-/Abmeldefrist: 01.10.26 bis 15.03.27 10:00 Uhr!',
    learningGoals: [
      'Projektplanungs- & Steuerungsmethoden',
      'Agiles & klassisches PM',
      'Risiko- & Stakeholdermanagement',
      'Projektorganisation',
    ],
    recommendedFor: ['BWL', 'Startup', 'General'],
    schedule: [
      {
        id: 'wahl21-vl',
        day: 'Di',
        startHour: 16,
        endHour: 18,
        startTime: '16:00',
        endTime: '18:00',
        room: 'HS 1 (R -1139 CC)',
        sessionType: 'Vorlesung',
        selected: true,
      },
      {
        id: 'wahl21-ue1',
        day: 'Do',
        startHour: 8,
        endHour: 10,
        startTime: '08:00',
        endTime: '10:00',
        room: 'Ü PG 1 (ab 12.11. · E. Kirchner/P. Hein)',
        sessionType: 'Übung',
        selected: true,
      },
      {
        id: 'wahl21-ue2',
        day: 'Do',
        startHour: 10,
        endHour: 12,
        startTime: '10:00',
        endTime: '12:00',
        room: 'Ü PG 2 (ab 12.11. · E. Kirchner/P. Hein)',
        sessionType: 'Übung',
        selected: false,
      },
    ],
    realScheduleLabel:
      'VL Di 16:00–18:00 (HS 1 R -1139 CC); Ü ab 12.11. Do 08:00–10:00 (PG 1) oder 10:00–12:00 (PG 2) · Prof. T. Braun',
    customExamDateRoom:
      'Mo 15.03.27 · 10:00–14:00 Uhr (103011) · HS 1 (R -1139 CC) · Prof. T. Braun u.a. · An-/Abm. 01.10.26–15.03.27 10:00',
  },
  {
    id: 'wahl-25',
    semester: 'wise2627',
    code: 'WAHL-25',
    title: 'Cases and Debates in Project Management and Transformation',
    ecampusTitle: 'Case and Debates in Project Management and Transformation (Modul 8084)',
    cp: 3,
    area: 'Profil DITraM',
    language: 'Englisch',
    ecampusLanguageMismatch: false,
    languageNote:
      'eCampus WiSe 26/27 (in jedem Semester): Wöchentlich Di 27.10.26–09.02.27, 10:00–12:00 Uhr bei Prof. Dr. Timo Braun (Veranstaltungsanmeldung bis 28.02.27).',
    examType: 'Vortrag (20 Min.) + Ausarbeitung oder mündl. Prüfung (20 Min.) · 201001',
    workload: 2,
    workloadComment: '90 Std. (3 CP) kompaktes Seminar mit Fallstudien-Debatten.',
    officialPrerequisite: 'Konto 3400 Masterprofil DITraM (24 CP)',
    studentTip:
      'Lässt sich perfekt mit einem weiteren 3-CP-Modul von Prof. Braun (PM 1 oder Research Methods) zu vollen 6 CP kombinieren.',
    learningGoals: [
      'Transformationsprojekte analysieren',
      'Akademische Fallstudien-Debatte',
      'Wissenschaftliches Argumentieren',
      'Projektgovernance',
    ],
    recommendedFor: ['BWL', 'Startup', 'General'],
    schedule: [
      {
        id: 'wahl25-sem',
        day: 'Di',
        startHour: 10,
        endHour: 12,
        startTime: '10:00',
        endTime: '12:00',
        room: 'Raum fehlt (Prof. T. Braun)',
        sessionType: 'Seminar',
      },
    ],
    realScheduleLabel:
      'Di 10:00–12:00 Uhr (27.10.26–09.02.27) · Prof. Dr. Timo Braun',
  },
  {
    id: 'wahl-27',
    semester: 'wise2627',
    code: 'WAHL-27',
    title: 'Research Methods and Analytics in Project Studies',
    ecampusTitle: 'Research Methods and Analytics in Project Studies (Modul 8082 · 3 CP)',
    cp: 3,
    area: 'Profil DITraM',
    language: 'Englisch',
    ecampusLanguageMismatch: false,
    languageNote:
      'eCampus WiSe 26/27 (in jedem Semester): Wöchentlich Mi 21.10.26–10.02.27, 10:00–12:00 Uhr + Blocktage Do 12.11.26 & Do 14.01.27 (08:00–16:00 Uhr) bei Prof. Dr. Timo Braun & Jose Arroyo Portillo.',
    examType: 'Projektarbeit (20–30 S.) + Vortrag (15 Min.) · 103117',
    workload: 2,
    workloadComment: '90 Std. (3 CP) empirische Forschungsmethoden für Projektstudien.',
    officialPrerequisite: 'Konto 3400 Masterprofil DITraM (24 CP)',
    studentTip:
      'Gute empirische Ergänzung zu Projektmanagement 1 (3 CP + 3 CP = 6 CP).',
    learningGoals: [
      'Empirische Projektforschung',
      'Quantitative & qualitative Analytics',
      'Studiendesign',
      'Forschungspräsentation',
    ],
    recommendedFor: ['BWL', 'General'],
    schedule: [
      {
        id: 'wahl27-vl',
        day: 'Mi',
        startHour: 10,
        endHour: 12,
        startTime: '10:00',
        endTime: '12:00',
        room: 'Raum fehlt (+ Block 12.11./14.01.)',
        sessionType: 'Vorlesung',
      },
    ],
    realScheduleLabel:
      'Mi 10:00–12:00 Uhr (21.10.–10.02.) + Block Do 12.11. & 14.01. (08–16h) · Prof. T. Braun, J. Arroyo Portillo',
  },
  {
    id: 'wahl-57',
    semester: 'wise2627',
    code: 'WAHL-57',
    title: 'Advanced Supply Chain Management',
    ecampusTitle: 'Advanced Supply Chain Management (Modul 5220 · Profil DITraM)',
    cp: 6,
    area: 'Profil DITraM',
    language: 'Englisch',
    ecampusLanguageMismatch: false,
    languageNote:
      'eCampus WiSe 26/27: Zwei wöchentliche Seminare Mi 21.10.26–10.02.27, 08:00–12:00 Uhr — „Organizational Theories in Sustainability Management“ (R 1124 CC, Prof. Dr. Josua Oll) ODER „Digital and Sustainable Transformation of Supply Chains“ (Prof. Dr. Stefan Seuring-Stella).',
    examType: 'Referat + schriftliche Ausarbeitung (213865)',
    workload: 3,
    workloadComment:
      '180 Std. Forschungsnahes Seminar zu nachhaltigen und digitalen Lieferketten.',
    officialPrerequisite: 'Konto 3400 Masterprofil DITraM (24 CP)',
    studentTip:
      'Hinweis Prüfung 213865 für „Digital & Sustainable Transformation of Supply Chains“: Prüfungstermin war bereits Mi 18.11.26 (Anm. bis 13.11. abgelaufen); wähle ggf. „Organizational Theories“ (Prof. Oll, R 1124 CC).',
    learningGoals: [
      'Nachhaltige Supply Chains',
      'Organisationstheorien',
      'Digitale Lieferkettentransformation',
      'Wissenschaftliche Seminararbeit',
    ],
    recommendedFor: ['BWL', 'General'],
    schedule: [
      {
        id: 'wahl57-oll',
        day: 'Mi',
        startHour: 8,
        endHour: 12,
        startTime: '08:00',
        endTime: '12:00',
        room: 'R 1124, SR 6 CC (Org. Theories · Prof. Oll)',
        sessionType: 'Seminar',
        selected: true,
      },
      {
        id: 'wahl57-sc',
        day: 'Mi',
        startHour: 8,
        endHour: 12,
        startTime: '08:00',
        endTime: '12:00',
        room: 'Supply Chains (Prof. Seuring-Stella)',
        sessionType: 'Seminar',
        selected: false,
      },
    ],
    realScheduleLabel:
      'Mi 08:00–12:00 Uhr (21.10.–10.02.) · Org. Theories (R 1124 CC, Prof. Oll) ODER Digital & Sust. Supply Chains',
    customExamDateRoom:
      '213865 (Supply Chains PG 1): Mi 18.11.26 (Anm. 19.10.–13.11.26 abgelaufen)',
  },
  {
    id: 'wahl-11',
    semester: 'wise2627',
    code: 'WAHL-11',
    title: 'Labor Grand Challenges of Machine Learning',
    ecampusTitle: 'Labor Grand Challenges of Machine Learning (Modul 2418 · Inform-4080-V1)',
    cp: 6,
    area: 'Informatik (WP)',
    language: 'Deutsch (EN-Literatur)',
    ecampusLanguageMismatch: false,
    languageNote:
      'eCampus WiSe 26/27 (jedes 2. Semester): Praktikum Inform-4080-V1 mit Terminen nach Vereinbarung; gleichzeitig in Konto 3200 (Informatik WP) und Konto 3300 (CIDA) wählbar (keine Doppelanrechnung).',
    examType: 'Praktikumsarbeit und mündliche Prüfung (225001)',
    workload: 4,
    workloadComment:
      '180 Std. Forschungsorientiertes Machine-Learning-Praktikum am Fachgebiet Knowledge & Data Engineering.',
    officialPrerequisite:
      'Konto 3200 Informatik (WP) oder Konto 3300 Profil CIDA (keine Doppelanrechnung!).',
    studentTip:
      'Prüfung (225001) bei Prof. Dr. Gerd Stumme nach Vereinbarung (An-/Abmeldung durchgehend 01.10.26–31.03.27).',
    learningGoals: [
      'Aktuelle ML-Herausforderungen',
      'Experimentelle Implementierung',
      'Wissenschaftliche Evaluation',
      'Projektbericht',
    ],
    recommendedFor: ['Informatik'],
    schedule: [],
    realScheduleLabel: 'Termine nach Vereinbarung (Praktikum Inform-4080-V1)',
    customExamDateRoom:
      'Nach Vereinbarung (225001) · Prof. Dr. Gerd Stumme · An-/Abm. 01.10.26–31.03.27',
  },
  {
    id: 'wahl-14',
    semester: 'wise2627',
    code: 'WAHL-14',
    title: 'Labor Qualitative Datenanalyse',
    ecampusTitle: 'Labor Qualitative Datenanalyse (Modul 2421 · Inform-4070-V1)',
    cp: 6,
    area: 'Informatik (WP)',
    language: 'Deutsch (EN-Literatur)',
    ecampusLanguageMismatch: false,
    languageNote:
      'eCampus WiSe 26/27 (jedes 2. Semester): Praktikum Inform-4070-V1 mit Terminen nach Vereinbarung; in Konto 3200 (Informatik WP) und Konto 3300 (CIDA) wählbar.',
    examType: 'Praktikumsarbeit und mündliche Prüfung (225008)',
    workload: 3,
    workloadComment:
      '180 Std. Praxisnahe Anwendung von Verfahren der qualitativen Datenanalyse.',
    officialPrerequisite:
      'Konto 3200 Informatik (WP) oder Konto 3300 Profil CIDA (keine Doppelanrechnung!).',
    studentTip:
      'Lässt sich ideal mit Begriffliche Datenanalyse (WAHL-8) kombinieren; Prüfung (225008) nach Vereinbarung bei Prof. Dr. Gerd Stumme (Anm. 01.10.26–31.03.27).',
    learningGoals: [
      'Qualitative Datenexploration',
      'Struktur- & Konzeptanalyse',
      'Werkzeuggestützte Auswertung',
      'Wissenschaftliche Präsentation',
    ],
    recommendedFor: ['Informatik', 'General'],
    schedule: [],
    realScheduleLabel: 'Termine nach Vereinbarung (Praktikum Inform-4070-V1)',
    customExamDateRoom:
      'Nach Vereinbarung (225008) · Prof. Dr. Gerd Stumme · An-/Abm. 01.10.26–31.03.27',
  },
  {
    id: 'wahl-28',
    semester: 'wise2627',
    code: 'WAHL-28',
    title: 'Ausgewählte Themen zur Digitalisierung in Produktion und Logistik',
    ecampusTitle:
      'Ausgewählte Themen zur Digitalisierung in Produktion und Logistik (Modul 5405 · Konto 3400 DITraM)',
    cp: 3,
    area: 'Profil DITraM',
    language: 'Deutsch',
    ecampusLanguageMismatch: false,
    languageNote:
      'eCampus WiSe 26/27 (in jedem Semester): Auftakttermin Mo 19.10.26, 11:00–13:00 Uhr, danach Termine nach Vereinbarung bei Prof. Dr.-Ing. Sigrid Wenzel & Nicolas Wittine (im eCampus Konto 3400 mit 3 CP ausgewiesen).',
    examType: 'Seminararbeit / Präsentation (nach Vorgabe des Fachgebiets)',
    workload: 2,
    workloadComment: '90 Std. (3 CP im eCampus-Export; thematische Vertiefung in Produktion & Logistik).',
    officialPrerequisite: 'Konto 3400 Masterprofil DITraM (24 CP)',
    studentTip:
      'Auftakt war am Mo 19.10.26 (11–13h), danach individuelle Terminabsprache am Fachgebiet Produktionsorganisation und Fabrikbetrieb.',
    learningGoals: [
      'Digitale Fabrik- & Logistikprozesse',
      'Simulations- & Planungswerkzeuge',
      'Wissenschaftliche Projektarbeit',
      'Praxispräsentation',
    ],
    recommendedFor: ['General', 'BWL'],
    schedule: [],
    realScheduleLabel:
      'Auftakt Mo 19.10.26, 11:00–13:00 Uhr · danach n.V. · Prof. S. Wenzel / N. Wittine',
  },
  {
    id: 'wahl-38',
    semester: 'wise2627',
    code: 'WAHL-38',
    title: 'Ausgewählte Fragestellungen der digitalen Transformation',
    ecampusTitle:
      'Ausgewählte Fragestellungen der digitalen Transformation (Modul 5221 · Konto 3400 DITraM)',
    cp: 6,
    area: 'Profil DITraM',
    language: 'Deutsch (EN-Literatur)',
    ecampusLanguageMismatch: false,
    languageNote:
      'eCampus WiSe 26/27: Veranstaltungstermine nach Vereinbarung; Prüfungen 277007/277008 bei Prof. Dr. André Hanelt.',
    examType: 'Referat + schriftliche Ausarbeitung (277008)',
    workload: 3,
    workloadComment: '180 Std. Forschungsnahes Seminar zu aktuellen Transformationsthemen.',
    officialPrerequisite: 'Konto 3400 Masterprofil DITraM (24 CP)',
    studentTip:
      'Prüfungstermine (277007/277008) lagen laut eCampus am Mo 02.11.26 bzw. Fr 11.12.26 bei Prof. Dr. André Hanelt (Anm. bis 10.12.26).',
    learningGoals: [
      'Aktuelle Transformationsforschung',
      'Strategische IT-Analyse',
      'Wissenschaftliches Schreiben',
      'Präsentation & Diskussion',
    ],
    recommendedFor: ['BWL', 'Startup'],
    schedule: [],
    realScheduleLabel: 'Termine nach Vereinbarung (Prof. Dr. A. Hanelt)',
    customExamDateRoom:
      'PL (277008 PG 4): Fr 11.12.26 (PG 1: Mo 02.11.26) · Prof. Dr. A. Hanelt · Anm. 11.11.–10.12.26',
  },
  {
    id: 'wahl-5303',
    semester: 'wise2627',
    code: 'WAHL-5303',
    title: 'Vorbereitungsseminar Masterarbeit, Wirtschaftsinformatik und Systementwicklung',
    ecampusTitle:
      'Vorbereitungsseminar Masterarbeit, Wirtschaftsinformatik und Systementwicklung (Modul 5303 · inkl. SCM-006 Research Methods for Business)',
    cp: 6,
    area: 'Profil UCeDI',
    language: 'Englisch',
    ecampusLanguageMismatch: false,
    languageNote:
      'eCampus WiSe 26/27 (Konto 3500 UCeDI): Für WiWi-7380-V1 sind noch keine Einzeltermine geplant; die im Modul verknüpfte Vorlesung SCM - 006 „Research Methods for Business“ findet wöchentlich Mi 21.10.26–10.02.27, 08:00–12:00 Uhr in R 0404 (Arnold-Bode 2) bei Prof. Dr. Stefan Seuring-Stella statt.',
    examType: 'Schriftliche Ausarbeitung / Exposé (Prüfung 277009)',
    workload: 3,
    workloadComment:
      '180 Std. Systematische Vorbereitung von Forschungsfrage, Literaturanalyse und Methodik für die Masterarbeit.',
    officialPrerequisite: 'Konto 3500 Masterprofil UCeDI (24 CP · empfohlen 3. FS)',
    studentTip:
      'Im Modul 5303 ist im WiSe 26/27 „Research Methods for Business“ (Mi 08:00–12:00, R 0404 Arnold-Bode 2) aktiv hinterlegt. Prüfungstermin (277009) am Mi 31.03.27, 10:00–11:00 Uhr bei F. Weber / Prof. M. Söllner (Anm. 01.10.26–29.03.27).',
    learningGoals: [
      'Forschungsdesign & Literaturreview',
      'Wissenschaftliche Methodik (WI)',
      'Thesis-Exposé entwickeln',
      'Forschungskolloquium',
    ],
    recommendedFor: ['General', 'BWL', 'Informatik'],
    schedule: [
      {
        id: 'wahl5303-rm',
        day: 'Mi',
        startHour: 8,
        endHour: 12,
        startTime: '08:00',
        endTime: '12:00',
        room: 'Arnold-Bode 2, R 0404 (Research Methods)',
        sessionType: 'Vorlesung',
        selected: true,
      },
    ],
    realScheduleLabel:
      'Research Methods for Business: Mi 08:00–12:00 (21.10.–10.02.) · R 0404 (Arnold-Bode 2) · Prof. S. Seuring-Stella (WiWi-7380-V1 ohne Termine)',
    customExamDateRoom:
      'Mi 31.03.27 · 10:00–11:00 Uhr (277009) · F. Weber / Prof. M. Söllner · Anm. 01.10.26–29.03.27, Abm. bis 30.03.27',
  },

  // ========================
  // Empfohlene Auflagenfächer (gemäß § 6 FPO & offiziellem Empfehlungs-PDF)
  // ========================
  {
    id: 'auf-inf1',
    semester: 'wise2627',
    code: 'AUF-INF1',
    title: 'Einführung in die Informatik (Auflage)',
    ecampusTitle: 'Empfehlung Auflage Informatik: Einführung in die Informatik (9 CP)',
    cp: 9,
    area: 'Auflagen',
    language: 'Deutsch',
    ecampusLanguageMismatch: false,
    languageNote: 'Bachelor-Pflichtmodul aus dem Bachelor Wirtschaftsinformatik (FB 16) auf Deutsch.',
    examType: 'Klausur (manuelle Prüfungsanmeldung über Prüfungsamt)',
    workload: 4,
    workloadComment:
      '9 CP Zusatzleistung (ca. 270 Std.). Für BWL-Absolventen ohne Informatik-Credit-Nachweis häufige Auflage.',
    officialPrerequisite:
      'Auflage gemäß § 6 FPO (max. 12 CP Informatik). Muss bis zur Anmeldung der Masterarbeit bestanden sein; Note zählt nicht in den Master-Schnitt.',
    studentTip:
      'Bei Auflagen zählt jede Prüfung manuell über das Prüfungsamt (eCampus-Anmeldung wird vorbereitet). Früh im 1. Semester angehen!',
    learningGoals: [
      'Informatik-Grundkonzepte',
      'Datenrepräsentation',
      'Algorithmisches Denken',
      'Rechnerarchitektur-Basis',
    ],
    recommendedFor: ['BWL'],
    isTricky: true,
    schedule: [],
  },
  {
    id: 'auf-inf2',
    semester: 'wise2627',
    code: 'AUF-INF2',
    title: 'Programmierung und Modellierung (Auflage)',
    ecampusTitle: 'Empfehlung Auflage Informatik: Programmierung und Modellierung (6 CP)',
    cp: 6,
    area: 'Auflagen',
    language: 'Deutsch',
    ecampusLanguageMismatch: false,
    languageNote: 'Bachelor-Kurs (6 CP) auf Deutsch.',
    examType: 'Klausur & Übungsaufgaben (Prüfungsamt-Anmeldung)',
    workload: 4,
    workloadComment:
      'Praktisches Programmieren & UML/Datenmodellierung – sehr hilfreich vor Informatik-Wahlpflichtmodulen.',
    officialPrerequisite:
      'Auflage gemäß § 6 FPO (max. 12 CP Informatik). Nachweis bis Anmeldung der Masterarbeit.',
    studentTip:
      'Wer diese Auflage hat, sollte sie vor Pattern Recognition / Deep Learning erledigen, damit die Coding-Praxis sitzt.',
    learningGoals: [
      'Objektorientierte Programmierung',
      'Software-Modellierung',
      'Datenstrukturen',
      'Testen & Debugging',
    ],
    recommendedFor: ['BWL'],
    isTricky: true,
    schedule: [],
  },
  {
    id: 'auf-inf3',
    semester: 'wise2627',
    code: 'AUF-INF3',
    title: 'Datenbanken (Auflage)',
    ecampusTitle: 'Empfehlung Auflage Informatik: Datenbanken (6 CP)',
    cp: 6,
    area: 'Auflagen',
    language: 'Deutsch',
    ecampusLanguageMismatch: false,
    languageNote: 'Bachelor-Kurs (6 CP) auf Deutsch.',
    examType: 'Klausur (manuelle Prüfungsanmeldung über Prüfungsamt)',
    workload: 3,
    workloadComment:
      'Relationale Datenmodelle, SQL und Normalformen – klar abgegrenzter und gut lernbarer Stoff.',
    officialPrerequisite:
      'Auflage gemäß § 6 FPO (Informatik). Bis zur Anmeldung der Masterarbeit nachzuholen.',
    studentTip:
      'Gute Einstiegsauflage neben dem 1. Mastersemester; SQL-Übungen direkt aktiv mitbearbeiten.',
    learningGoals: [
      'ER-Modellierung',
      'Relationale Algebra & SQL',
      'Normalisierung',
      'Transaktionsmanagement',
    ],
    recommendedFor: ['BWL', 'General'],
    schedule: [],
  },
  {
    id: 'auf-mat1',
    semester: 'wise2627',
    code: 'AUF-MAT1',
    title: 'Mathematik (Auflage)',
    ecampusTitle: 'Empfehlung Auflage Mathe/Statistik: Mathematik (9 CP)',
    cp: 9,
    area: 'Auflagen',
    language: 'Deutsch',
    ecampusLanguageMismatch: false,
    languageNote: 'Bachelor-Modul Mathematik (9 CP) auf Deutsch.',
    examType: 'Klausur (manuelle Prüfungsanmeldung über Prüfungsamt)',
    workload: 5,
    workloadComment:
      'Rechenintensives 9-CP-Modul; regelmäßige Übungsblätter sind entscheidend zum Bestehen.',
    officialPrerequisite:
      'Auflage gemäß § 6 FPO (Mathematik, Statistik oder Ökonometrie bis max. 18 CP).',
    studentTip:
      'Altklausuren und Tutorien unbedingt mitnehmen – am besten gleich im 1. oder 2. Semester abhaken, da Note nicht in den Master-Schnitt zählt (4,0 reicht)!',
    learningGoals: [
      'Lineare Algebra',
      'Analysis & Optimierung',
      'Mathematische Beweistechnik',
      'Wahrscheinlichkeitsrechnung',
    ],
    recommendedFor: ['General', 'BWL'],
    isTricky: true,
    schedule: [],
  },
  {
    id: 'auf-mat2',
    semester: 'wise2627',
    code: 'AUF-MAT2',
    title: 'Deskriptive Statistik / Induktive Statistik (Auflage)',
    ecampusTitle: 'Empfehlung Auflage Statistik: Deskriptive / Induktive Statistik (je 6 CP)',
    cp: 6,
    area: 'Auflagen',
    language: 'Deutsch',
    ecampusLanguageMismatch: false,
    languageNote: 'Bachelor-Statistik (je 6 CP) auf Deutsch.',
    examType: 'Klausur (manuelle Prüfungsanmeldung über Prüfungsamt)',
    workload: 4,
    workloadComment:
      'Wichtige Basis für WI-P2 (Forschungsmethoden) und Data-Analytics-Module.',
    officialPrerequisite:
      'Auflage gemäß § 6 FPO (Mathe/Statistik, mind. 18 CP erforderlich). Bis Anmeldung Masterarbeit nachzuweisen.',
    studentTip:
      'Auch wenn du Deskriptive oder Induktive Statistik nachholen musst: hilft direkt im 2. Semester bei Forschungsmethoden in der Wirtschaftsinformatik!',
    learningGoals: [
      'Verteilungen & Kennzahlen',
      'Schätz- & Testverfahren',
      'Hypothesentests',
      'Regressionsgrundlagen',
    ],
    recommendedFor: ['General'],
    isTricky: true,
    schedule: [],
  },
  {
    id: 'auf-winf1',
    semester: 'wise2627',
    code: 'AUF-WINF1',
    title: 'Betriebliche Informationssysteme / Wirtschaftsinformatik (Auflage)',
    ecampusTitle: 'Empfehlung Auflage Wirtschaftsinformatik (6 CP)',
    cp: 6,
    area: 'Auflagen',
    language: 'Deutsch',
    ecampusLanguageMismatch: false,
    languageNote: 'Empfohlenes Wirtschaftsinformatik-Bachelor-Modul (alternativ: IS Analysis & Design oder Prozessmanagement).',
    examType: 'Klausur (manuelle Anmeldung über Prüfungsamt)',
    workload: 3,
    workloadComment:
      'Gut machbarer 6-CP-Einstieg für reine BWL- oder Informatik-Absolventen mit fehlender Wirtschaftsinformatik-Basis.',
    officialPrerequisite:
      'Auflage gemäß § 6 FPO (Wirtschaftsinformatik max. 6 CP). Bei Unsicherheiten vorher studienkoordination-dit@uni-kassel.de fragen!',
    studentTip:
      'Weitere anerkannte Kurse (z. B. Prozessmanagement, Marketing, Finanzwirtschaft, Digitale Disruption) können nach Absprache mit der Studienkoordination gewählt werden.',
    learningGoals: [
      'ERP- & Anwendungssysteme',
      'Geschäftsprozessdigitalisierung',
      'IS Analysis & Design',
      'IT-Business-Alignment',
    ],
    recommendedFor: ['BWL', 'Informatik'],
    schedule: [],
  },

  // ========================
  // SoSe 2027 / Module ohne WiSe-26/27-Vorlesungstermine (Echtzeit-Abgleich eCampus)
  // ========================
  {
    id: 'bwl-p1',
    semester: 'sose27',
    code: 'BWL-P1',
    title: 'Digital Transformation',
    ecampusTitle: 'Digitale Transformation (Modul 2310 · WiWi-6290-V1)',
    cp: 6,
    area: 'BWL Pflicht',
    language: 'Englisch',
    ecampusLanguageMismatch: true,
    languageNote:
      'Sprachbrücke: Im eCampus unter „Digitale Transformation“ (Modul 2310, jedes 2. Semester). Im WiSe 26/27 keine Vorlesungs- oder Prüfungstermine → findet regulär im Sommersemester statt.',
    examType: 'Klausur (90 Min.) / Referat (20 Min.)+Ausarbeitung (12 S.) / Hausarbeit (20 S.)',
    workload: 3,
    workloadComment:
      '180 Std. (60h Kontakt + 120h Selbststudium). Fallstudien und Wertschöpfungsstrategien – zentrale Pflichtsäule des Studiengangs.',
    officialPrerequisite:
      'Keine formalen Voraussetzungen · Pflichtmodul Konto 2100 BWL (empfohlen für 2. FS / SoSe)',
    studentTip:
      'Laut eCampus-Export im WiSe 26/27 ohne Termine (Turnus jedes 2. Semester → SoSe 2027). Zentrale Basis für viele Wahlpflichtseminare.',
    learningGoals: [
      'Technologische Trends & Gesellschaft',
      'IS in Geschäftsprozessen & Produkten',
      'Forschungsstand Digitale Transformation',
      'IT-Wertschöpfungsstrategien & Fallstudien',
    ],
    recommendedFor: ['BWL', 'Startup', 'General'],
    schedule: [],
    realScheduleLabel: 'Regulär im SoSe (im WiSe 26/27 keine Termine in eCampus)',
  },
  {
    id: 'wi-p2',
    semester: 'sose27',
    code: 'WI-P2',
    title: 'Forschungsmethoden in der Wirtschaftsinformatik',
    ecampusTitle: 'Forschungsmethoden in der Wirtschaftsinformatik (Modul 2520 · WiWi-7310-V1)',
    cp: 6,
    area: 'Wirtschaftsinformatik Pflicht',
    language: 'Deutsch (EN-Literatur)',
    ecampusLanguageMismatch: false,
    languageNote:
      'eCampus Turnus eindeutig: „nur im Sommersemester“ (WiWi-7310-V1, 277017), keine Termine im WiSe 26/27.',
    examType: 'Schriftliche Ausarbeitung (15–20 Seiten)',
    workload: 4,
    workloadComment:
      '180 Std. (60h Kontakt + 120h Selbststudium). Wissenschaftliches Arbeiten und Team-Koordination (80% Fachkompetenz / 20% Sozialkompetenz).',
    officialPrerequisite:
      'Pflichtmodul Konto 2500 Wirtschaftsinformatik · Turnus: nur im Sommersemester (entspricht SVP 2. FS)',
    studentTip:
      'Hinweis zur eCampus-Metadaten-Abweichung: Der Knoten listet „empf. 1. FS, alt. 2. FS“, der maßgebliche Veranstaltungsturnus lautet jedoch explizit „nur im Sommersemester“ (keine WiSe-26/27-Termine).',
    learningGoals: [
      'Empirische & gestaltungsorientierte Methoden',
      'Forschungsfragestellungen konzipieren',
      'Wissenschaftliche Dokumentation',
      'Team-Argumentation & Lösungstransfer',
    ],
    recommendedFor: ['General', 'BWL', 'Informatik'],
    isTricky: true,
    schedule: [],
    realScheduleLabel: 'Nur im Sommersemester (im WiSe 26/27 keine Termine)',
  },
  {
    id: 'wahl-51',
    semester: 'alle',
    code: 'WAHL-51',
    title: 'Leadership & Change Management',
    ecampusTitle: 'Leadership & Change Management (Modul 2220 · WiWi-6200-V1)',
    cp: 6,
    area: 'Weitere Grundlagen (WP)',
    language: 'Deutsch (EN-Literatur)',
    ecampusLanguageMismatch: false,
    languageNote:
      'eCampus Turnus: jedes 2. Semester — im WiSe 26/27 KEINE Vorlesungstermine! Nur Wiederholungsprüfung aus dem SoSe26 am Mi 03.02.27.',
    examType: 'Klausur (90 Min.) oder Referat+Ausarbeitung (12 S.) oder Hausarbeit (20 S.)',
    workload: 2,
    workloadComment:
      '180 Std. Gesamtaufwand; gut planbare Konzepte zu Führung und organisatorischem Wandel.',
    officialPrerequisite: 'Wahlpflichtbereich Konto 3100 „Weitere Grundlagen“ (12 CP)',
    studentTip:
      'Abweichung zum alten Studienplan: Im WiSe 26/27 findet keine Vorlesung statt! Laut eCampus ist die Prüfung 211725 am Mi 03.02.27 (Prof. Eberl / L. Dobler, Anm. 04.01.–29.01.27) explizit die Wiederholungsprüfung aus dem SoSe26.',
    learningGoals: [
      'Leadership-Theorien',
      'Change-Management-Modelle',
      'Organisatorische Umsetzung',
      'Veränderungsprozesse steuern',
    ],
    recommendedFor: ['BWL', 'Startup', 'General'],
    schedule: [],
    realScheduleLabel: 'Keine VL im WiSe 26/27 (SoSe-Turnus; Wdh.-Klausur 03.02.27)',
    customExamDateRoom:
      'Wiederholungsklausur SoSe26 (211725): Mi 03.02.27 (E-Klausur) · Prof. Eberl / L. Dobler · Anm. 04.01.–29.01.27, Abm. bis 02.02.27',
  },
  {
    id: 'wahl-49',
    semester: 'alle',
    code: 'WAHL-49',
    title: 'Introduction to Behavioral Economics (Verhaltensökonomik / Umweltökonomik)',
    ecampusTitle:
      'Introduction to Behavioral Economics (Modul 3020 · PG 1 Einführung in die Umweltökonomik / PG 2 Einführung in die Verhaltensökonomik)',
    cp: 6,
    area: 'Weitere Grundlagen (WP)',
    language: 'Englisch',
    ecampusLanguageMismatch: false,
    languageNote:
      'eCampus WiSe 26/27 (jedes 2. Semester): Keine wöchentlichen Vorlesungstermine im WiSe 26/27, aber zwei aktive Prüfungs-Parallelgruppen unter Prüfungsnummer 110125 („Einführung in die Verhaltensökonomik“ & „Einführung in die Umweltökonomik“).',
    examType: 'Klausur / E-Klausur (110125 · 2 Parallelgruppen)',
    workload: 3,
    workloadComment: '180 Std. Verhaltens- und umweltökonomische Entscheidungsmodelle.',
    officialPrerequisite: 'Wahlpflichtbereich Konto 3100 „Weitere Grundlagen“ (12 CP)',
    studentTip:
      'Im WiSe 26/27 ohne Vorlesungstermine, aber mit 2 Prüfungen (110125): „Einführung in die Verhaltensökonomik“ (Mi 27.01.27, 09:00–13:00 Uhr, E-Assessmentcenter, Prof. A. Dannenberg / S. C. Klatt, Anm. 28.12.–22.01.) & „Einführung in die Umweltökonomik“ (Di 09.02.27, 14:30–16:00 Uhr, Campus Center HS 5 R 1101, Anm. 01.10.–04.02.).',
    learningGoals: [
      'Begrenzte Rationalität & Heuristiken',
      'Zeitinkonsistenz & Risiko',
      'Soziale Präferenzen',
      'Experimentelle & Umweltökonomik',
    ],
    recommendedFor: ['BWL', 'General'],
    schedule: [],
    realScheduleLabel: 'Keine VL im WiSe 26/27 · WiSe-Prüfungen 27.01. & 09.02.27',
    customExamDateRoom:
      'Verhaltensökonomik: Mi 27.01.27, 09:00–13:00 (E-Assessmentcenter, Anm. 28.12.–22.01.) | Umweltökonomik: Di 09.02.27, 14:30–16:00 (HS 5 R 1101 CC, Anm. bis 04.02.27)',
  },
  {
    id: 'wahl-54',
    semester: 'alle',
    code: 'WAHL-54',
    title: 'Arbeits- und Organisationspsychologie 1',
    ecampusTitle: 'Arbeits- und Organisationspsychologie 1 (Modul 8005 · 3 CP)',
    cp: 3,
    area: 'Weitere Grundlagen (WP)',
    language: 'Deutsch',
    ecampusLanguageMismatch: false,
    languageNote:
      'eCampus Turnus eindeutig: „nur im Sommersemester“ (MaschB-1301). Im WiSe 26/27 nur Prüfungstermin 101107 (3 CP).',
    examType: 'E-Klausur (90 Min. · 101107 für 3 CP / 101007 für 2 CP)',
    workload: 2,
    workloadComment: '90 Std. (3 CP) Grundlagen der Arbeitspsychologie.',
    officialPrerequisite:
      'Wahlpflichtbereich Konto 3100 „Weitere Grundlagen“ · Turnus: nur im Sommersemester',
    studentTip:
      'Vorlesung nur im SoSe; Winter-Prüfung (101107, 3cr) am Fr 05.03.27, 10:00–11:30 Uhr im E-Assessmentcenter bei Prof. Dr. habil. Oliver Sträter (Anm. 05.02.–25.02.27).',
    learningGoals: [
      'Arbeitsanalyse & Belastung',
      'Motivation & Arbeitszufriedenheit',
      'Ergonomie & Arbeitssicherheit',
      'Psychologische Grundkonzepte',
    ],
    recommendedFor: ['General', 'BWL'],
    schedule: [],
    realScheduleLabel: 'VL nur im SoSe · WiSe-Prüfung Fr 05.03.27 (10:00–11:30, E-Assessmentcenter)',
    customExamDateRoom:
      'E-Klausur (101107, 3cr): Fr 05.03.27 · 10:00–11:30 Uhr · E-Assessmentcenter (Henschelstr. 2) · Prof. O. Sträter · Anm. 05.02.–25.02.27, Abm. bis 04.03.27',
  },
  {
    id: 'wahl-4',
    semester: 'sose27',
    code: 'WAHL-4',
    title: 'Labor Deep Learning',
    ecampusTitle: 'Labor Deep Learning (Modul 2310 · Informatik WP / CIDA)',
    cp: 6,
    area: 'Profil CIDA',
    language: 'Englisch',
    ecampusLanguageMismatch: false,
    languageNote:
      'eCampus-Abweichung: Trotz Turnus „jedes 2. Semester“ hat Inform-1880-V1 im WiSe 26/27 KEINE Veranstaltungstermine und keine Prüfungstermine → findet regulär im Sommersemester statt.',
    examType: 'Praktikumsarbeit und Praktikumsbericht · Vorleistung S1 (Praktikumsaufgaben)',
    workload: 5,
    workloadComment:
      '180h (60h Präsenz + 120h Selbststudium). Experimentelles Coding und Deep-Learning-Evaluation – hoher Zeitbedarf!',
    officialPrerequisite:
      'Konto 3300 Masterprofil CIDA (24 CP) oder Konto 3200 Informatik WP (keine Doppelanrechnung!). ML-/Python-Erfahrung nötig.',
    studentTip:
      'Wichtiger Hinweis zu älteren Übersichten: Im aktuellen eCampus-Export für WiSe 26/27 sind für Labor Deep Learning (2310) keine Termine hinterlegt — plane es daher fürs SoSe 2027 ein!',
    learningGoals: [
      'Deep-Learning-Architekturen',
      'Wissenschaftliche Experimente',
      'Modell-Evaluation',
      'Praxisbezogene KI-Forschung',
    ],
    recommendedFor: ['Informatik'],
    isTricky: true,
    schedule: [],
    realScheduleLabel: 'Keine Termine im WiSe 26/27 in eCampus → SoSe 2027',
  },
  {
    id: 'wahl-05',
    semester: 'sose27',
    code: 'WAHL_05',
    title: 'Internet Measurements',
    ecampusTitle: 'Internet Measurements (Modul 2323 · nur Konto 3200 Informatik WP)',
    cp: 6,
    area: 'Informatik (WP)',
    language: 'Englisch',
    ecampusLanguageMismatch: false,
    languageNote:
      'eCampus-Abweichung: Im WiSe 26/27 sind für Inform-3770-V1/V2/S1 KEINE Veranstaltungstermine eingetragen → erst im SoSe 2027 belegbar.',
    examType: 'Klausur (120 Min.) oder mündl. Prüfung (30 Min.) · Vorleistung S1 (50% Aufgaben)',
    workload: 4,
    workloadComment:
      '180 Std. (60h Präsenz + 120h Selbststudium). Mindestens 50% der Praktikums- und Übungsaufgaben als Prüfungszulassung.',
    officialPrerequisite:
      'NUR Konto 3200 Informatik (WP) — nicht im CIDA-Profil (Konto 3300) enthalten.',
    studentTip:
      'Laut eCampus im WiSe 26/27 ohne Termine! Für CIDA-Studierende, die bereits im WiSe 26/27 Informatik-WP (ohne CIDA-Überschneidung) suchen, bieten sich stattdessen Parallele Programmierung (2425) oder Agent-Based Modelling Lab (2440) an.',
    learningGoals: [
      'Empirische Netzwerkmessung',
      'Internetprotokolle & Traffic',
      'Sicherheitseigenschaften bewerten',
      'Large-Scale Measurements',
    ],
    recommendedFor: ['Informatik'],
    schedule: [],
    realScheduleLabel: 'Keine Termine im WiSe 26/27 in eCampus → SoSe 2027',
  },
  {
    id: 'wahl-2',
    semester: 'sose27',
    code: 'WAHL-2',
    title: 'Pattern Recognition and Machine Learning II',
    ecampusTitle: 'Pattern Recognition and Machine Learning II (Modul 2427)',
    cp: 6,
    area: 'Informatik (WP)',
    language: 'Englisch',
    ecampusLanguageMismatch: false,
    languageNote: 'VLmP (2 SWS) + Ü (2 SWS) komplett auf Englisch (im WiSe 26/27 keine Termine).',
    examType: 'Klausur (120 Min.) oder mündl. Prüfung (20 Min.) · Vorleistung S1',
    workload: 5,
    workloadComment:
      '180 Std. (60h Präsenz + 120h Selbststudium). Vertiefende ML-Methoden mit verpflichtenden wöchentlichen Übungsaufgaben (S1).',
    officialPrerequisite:
      'Konto 3200 Informatik (WP) oder Konto 3300 Profil CIDA (keine Doppelanrechnung). PRML I (WAHL-1) dringend empfohlen.',
    studentTip:
      'Tricky Module! Baut direkt auf PRML I aus dem Wintersemester auf – ideal für den zweiten 6-CP-Block in Informatik WP oder im Profil CIDA.',
    learningGoals: [
      'Fortgeschrittene ML-Modelle',
      'Eigenständige Modellierungsansätze',
      'Systematische Evaluation',
      'Kritischer Methodenvergleich',
    ],
    recommendedFor: ['Informatik'],
    isTricky: true,
    schedule: [],
    realScheduleLabel: 'Regulär im SoSe (im WiSe 26/27 keine Termine)',
  },
  {
    id: 'wahl-35',
    semester: 'sose27',
    code: 'WAHL-35',
    title: 'Cases of Digital Transformation',
    ecampusTitle: 'Cases of Digital Transformation (Modul 5216 · Profil DITraM)',
    cp: 6,
    area: 'Profil DITraM',
    language: 'Englisch',
    ecampusLanguageMismatch: false,
    languageNote:
      'Fallstudien-Blockseminar auf Englisch. Im WiSe 26/27 hat das Seminar „Cases of Digital Transformation“ selbst keine Termine (unter der VG ist lediglich Prompt Engineering verlinkt).',
    examType: 'Wissenschaftliche Seminararbeit (4.000 Wörter) · Vorleistung S1 (Zwischenpräsentation)',
    workload: 3,
    workloadComment:
      '180 Std. (30–60h Kontakt + 120–150h Selbststudium). Entwicklung einer umfassenden eigenen Fallstudie.',
    officialPrerequisite: 'Konto 3400 Masterprofil DITraM (24 CP)',
    studentTip:
      'Super Anwendung zu BWL-P1 (Digital Transformation): Statt Klausur schreibst du eine tiefe Fallstudie über ein reales Unternehmen.',
    learningGoals: [
      'Frameworks Digitaler Transformation',
      'Fallstudien-Entwicklung',
      'Technologische Unternehmensfolgen',
      'Analytisches Schreiben',
    ],
    recommendedFor: ['BWL', 'Startup'],
    schedule: [],
    realScheduleLabel: 'Blockseminar im SoSe (keine WiSe-26/27-Termine)',
  },
  {
    id: 'wahl-30',
    semester: 'sose27',
    code: 'WAHL-30',
    title: 'Computing & Society',
    ecampusTitle: 'Computing & Society (Modul 2444 · Konto 3400 Profil DITraM)',
    cp: 6,
    area: 'Profil DITraM',
    language: 'Englisch',
    ecampusLanguageMismatch: false,
    languageNote:
      'VLmP (2 SWS) + Ü (2 SWS) auf Englisch (jedes 2. Semester, im WiSe 26/27 keine Termine).',
    examType: 'Hausarbeit (ca. 4.000 Wörter), Präsentation oder mündl. Prüfung (20 Min.) · S1',
    workload: 3,
    workloadComment:
      '180h (60h Präsenz + 120h Selbststudium). Interdisziplinäre Textarbeit zu Ethik, Politik und Gesellschaft der IT.',
    officialPrerequisite: 'Konto 3400 Masterprofil DITraM (24 CP) — laut eCampus nicht in Informatik WP/CIDA.',
    studentTip:
      'Toller interdisziplinärer Blick über den Tellerrand – im eCampus ausschließlich im Profil DITraM (Konto 3400) verortet.',
    learningGoals: [
      'Kulturelle & politische IT-Kontexte',
      'Verantwortungsvolle Technikgestaltung',
      'Sozial-/Geisteswissenschaftliche Perspektiven',
      'Englisches wissenschaftliches Schreiben',
    ],
    recommendedFor: ['General', 'BWL'],
    schedule: [],
    realScheduleLabel: 'Regulär im SoSe (im WiSe 26/27 keine Termine)',
  },
  {
    id: 'wahl-19',
    semester: 'sose27',
    code: 'WAHL-19',
    title: 'Soziale Netzwerkanalyse / Social Network Analysis',
    ecampusTitle: 'Soziale Netzwerkanalyse (Modul 2429 · Informatik WP / CIDA)',
    cp: 6,
    area: 'Informatik (WP)',
    language: 'Deutsch (EN-Literatur)',
    ecampusLanguageMismatch: false,
    languageNote:
      'VLmP (2 SWS) + Ü (2 SWS), jedes 2. Semester (im WiSe 26/27 keine Termine). Gleichzeitiger Besuch von „Labor Netzwerke“ (WAHL-13) empfohlen.',
    examType: 'Mündliche Prüfung (ca. 30 Min.) oder schriftliche Prüfung (ca. 120 Min.)',
    workload: 3,
    workloadComment:
      '180h (60h Präsenz + 120h Selbststudium). Graphentheoretische Grundlagen für soziale & digitale Netzwerke.',
    officialPrerequisite:
      'Konto 3200 Informatik (WP) oder Konto 3300 Profil CIDA (keine Doppelanrechnung).',
    studentTip:
      'Zählt zu den zugänglicheren Informatik-Wahlpflichtmodulen und verbindet Graphenanalyse sehr schön mit Wirtschaftsinformatik-Fragen.',
    learningGoals: [
      'Netzwerk-Metriken & Zentralität',
      'Community Detection',
      'Soziale Graphenanalyse',
      'Anwendung auf digitale Plattformen',
    ],
    recommendedFor: ['Informatik', 'BWL', 'General'],
    schedule: [],
    realScheduleLabel: 'Regulär im SoSe (im WiSe 26/27 keine Termine)',
  },
  {
    id: 'wahl-53',
    semester: 'alle',
    code: 'WAHL-53',
    title: 'Nachhaltige Unternehmensführung: Grundlagen',
    ecampusTitle: 'Nachhaltige Unternehmensführung: Grundlagen (Modul 3710 · SCM-0006)',
    cp: 6,
    area: 'Weitere Grundlagen (WP)',
    language: 'Deutsch',
    ecampusLanguageMismatch: false,
    languageNote:
      'Vorlesung/Übung Sustainability Management (jedes 2. Semester). Im WiSe 26/27 keine Vorlesungstermine, aber Prüfungstermin am Di 16.03.27.',
    examType: 'Klausur (mind. 90 Min. · 1184037)',
    workload: 2,
    workloadComment:
      '180 Std. (60h Präsenz + 120h Selbststudium). Sehr gut strukturierte Vorlesung ohne verpflichtende Studienleistung.',
    officialPrerequisite: 'Wahlpflichtbereich Konto 3100 „Weitere Grundlagen“ (12 CP)',
    studentTip:
      'Ruhiges Klausurfach zum Ausbalancieren neben arbeitsintensiven Modulen. Winter-Prüfungstermin (1184037) in eCampus am Di 16.03.27, 10:00–12:00 Uhr bei Prof. Dr. Josua Oll (Anm. 03.11.26–11.03.27).',
    learningGoals: [
      'Nachhaltigkeitsparadigma in der BWL',
      'Soziale & ökologische Herausforderungen',
      'Handlungsspielräume von Unternehmen',
      'Nachhaltige Wertschöpfung',
    ],
    recommendedFor: ['BWL', 'General'],
    schedule: [],
    realScheduleLabel: 'Keine VL im WiSe 26/27 (SoSe-Turnus; Prüfung am 16.03.27)',
    customExamDateRoom:
      'Di 16.03.27 · 10:00–12:00 Uhr (1184037) · Prof. Dr. Josua Oll · Anm. 03.11.26–11.03.27, Abm. bis 15.03.27',
  },
  {
    id: 'wahl-56',
    semester: 'alle',
    code: 'WAHL-56',
    title: 'Software and Internet Economics',
    ecampusTitle: 'Software and Internet Economics (Modul 3320 · Konto 3400 DITraM)',
    cp: 6,
    area: 'Profil DITraM',
    language: 'Englisch',
    ecampusLanguageMismatch: false,
    languageNote:
      'eCampus WiSe 26/27: Keine eigenen Vorlesungstermine hinterlegt, aber Prüfungstermin 217640 („Internet Economics / Intermediate Public Economics“) am Do 18.02.27.',
    examType: 'Klausur / Prüfung 217640 (Do 18.02.27)',
    workload: 3,
    workloadComment: '180 Std. Ökonomik digitaler Plattformen, Netzwerkeffekte und Softwaremärkte.',
    officialPrerequisite: 'Konto 3400 Masterprofil DITraM (24 CP)',
    studentTip:
      'Prüfung 217640 (PG 13 Intermediate Public Economics) am Do 18.02.27, 10:00–12:00 Uhr in HS 3 (R 1135 CC) bei Prof. Dr. Ivo Bischoff & Abeer Ibtisam Aziz (Anm. 19.01.–13.02.27).',
    learningGoals: [
      'Netzwerkeffekte & Plattformmärkte',
      'Preisgestaltung digitaler Güter',
      'Wettbewerb & Regulierung',
      'Open-Source- & Lizenzökonomik',
    ],
    recommendedFor: ['BWL', 'Startup'],
    schedule: [],
    realScheduleLabel: 'Keine VL im WiSe 26/27 · WiSe-Prüfung Do 18.02.27 (10:00–12:00, HS 3 CC)',
    customExamDateRoom:
      'Do 18.02.27 · 10:00–12:00 Uhr (217640 PG 13) · HS 3 (R 1135 CC) · Prof. I. Bischoff · Anm. 19.01.–13.02.27, Abm. bis 17.02.27',
  },
  {
    id: 'wahl-43',
    semester: 'alle',
    code: 'WAHL-43',
    title: 'Informationssysteme',
    ecampusTitle: 'Informationssysteme (Modul 2320 · MaschB-2220-M · Konto 3500 UCeDI)',
    cp: 6,
    area: 'Profil UCeDI',
    language: 'Deutsch',
    ecampusLanguageMismatch: false,
    languageNote:
      'eCampus Turnus: nur im Sommersemester (keine WiSe-26/27-Vorlesung), jedoch aktiver WiSe-Prüfungstermin 134006 am Do 25.02.27.',
    examType: 'Klausur mit Hausarbeit (134006)',
    workload: 3,
    workloadComment: '180 Std. (Modul 6 CP / VL 3 CP) Industrielle und betriebliche Informationssysteme.',
    officialPrerequisite: 'Konto 3500 Masterprofil UCeDI (24 CP) · Turnus: nur im Sommersemester',
    studentTip:
      'Winter-Prüfungstermin (134006) am Do 25.02.27, 10:00–12:00 Uhr in Raum 0005 (G.-Forster-Str. 4) bei Prof. Dr.-Ing. S. Wenzel, R. Sutherland & N. Wittine (Anm. 28.01.–17.02.27).',
    learningGoals: [
      'Datenmodellierung & Architektur',
      'Industrielle Informationssysteme',
      'Integration betrieblicher Abläufe',
      'Systemanforderungen',
    ],
    recommendedFor: ['General', 'Informatik'],
    schedule: [],
    realScheduleLabel: 'VL nur im SoSe · WiSe-Prüfung Do 25.02.27 (10:00–12:00, R 0005 G.-Forster-Str. 4)',
    customExamDateRoom:
      'Do 25.02.27 · 10:00–12:00 Uhr (134006) · R 0005 (G.-Forster-Str. 4) · Prof. Wenzel · Anm. 28.01.–17.02.27, Abm. bis 24.02.27',
  },
  {
    id: 'wahl-44',
    semester: 'alle',
    code: 'WAHL-44',
    title: 'Mensch-Maschine-Systeme 2',
    ecampusTitle: 'Mensch-Maschine-Systeme 2 (Modul 8099 · 3 CP · Konto 3500 UCeDI)',
    cp: 3,
    area: 'Profil UCeDI',
    language: 'Deutsch',
    ecampusLanguageMismatch: false,
    languageNote:
      'eCampus Turnus: nur im Sommersemester (keine WiSe-26/27-Vorlesung), aber aktiver WiSe-Prüfungstermin 102009 am Do 25.02.27.',
    examType: 'Klausur (90 Min. · 102009)',
    workload: 2,
    workloadComment: '90 Std. (3 CP) Vertiefung menschzentrierter Systemgestaltung.',
    officialPrerequisite: 'Konto 3500 Masterprofil UCeDI (24 CP) · Turnus: nur im Sommersemester',
    studentTip:
      'Winter-Prüfung (102009) am Do 25.02.27, 10:00–14:00 Uhr (Klausurzeitraum 10:30–12:00 Uhr) in HS 1 (R 0603, Diagonale 1) bei Prof. Dr.-Ing. Ludger Schmidt (Anm. 28.01.–17.02.27).',
    learningGoals: [
      'Fortgeschrittene Ergonomie',
      'Usability Engineering',
      'Adaptive Bedienkonzepte',
      'Empirische Nutzerstudien',
    ],
    recommendedFor: ['Informatik', 'General'],
    schedule: [],
    realScheduleLabel: 'VL nur im SoSe · WiSe-Prüfung Do 25.02.27 (10:30–12:00, HS 1 Diagonale 1)',
    customExamDateRoom:
      'Do 25.02.27 · 10:00–14:00 (Klausur 10:30–12:00 · 102009) · HS 1 (R 0603, Diagonale 1) · Prof. L. Schmidt · Anm. 28.01.–17.02.27',
  },
  {
    id: 'wahl-13',
    semester: 'sose27',
    code: 'WAHL-13',
    title: 'Labor Netzwerke',
    ecampusTitle: 'Labor Netzwerke (Modul 2420 · Informatik WP / CIDA)',
    cp: 6,
    area: 'Profil CIDA',
    language: 'Deutsch (EN-Literatur)',
    ecampusLanguageMismatch: false,
    languageNote:
      'Praktikum (4 SWS), jedes 2. Semester (im WiSe 26/27 keine Termine). Gleichzeitiger oder vorheriger Besuch von Soziale Netzwerkanalyse (WAHL-19) empfohlen.',
    examType: 'Bearbeitung der Praktikumsaufgaben, mündliche Prüfung (ca. 30 Min.)',
    workload: 3,
    workloadComment:
      '180 Std. (60h Präsenz + 120h Selbststudium). Praktische Umsetzung von Netzwerkanalyse-Konzepten.',
    officialPrerequisite:
      'Konto 3300 Masterprofil CIDA (24 CP) oder Konto 3200 Informatik WP (keine Doppelanrechnung!).',
    studentTip:
      'Im Sommersemester eine tolle Ergänzung zu WAHL-19 (Soziale Netzwerkanalyse) – bringt 6 CP direkt fürs CIDA-Profil!',
    learningGoals: [
      'Netzwerkanalyse in der Praxis',
      'Graphen-Implementierung',
      'Empirische Auswertung',
      'Praktikums-Dokumentation',
    ],
    recommendedFor: ['Informatik'],
    schedule: [],
    realScheduleLabel: 'Regulär im SoSe (im WiSe 26/27 keine Termine)',
  },

  // ========================
  // Studienweite Pflichtbereiche (Schlüsselkompetenzen, Projektseminar, Masterarbeit)
  // ========================
  {
    id: 'kompetenz-k1',
    semester: 'alle',
    code: 'KOMPETENZ-K1',
    title: 'Additive Schlüsselkompetenzen',
    ecampusTitle: 'Additive Schlüsselkompetenzen (KOMPETENZ-K1 · 6 CP)',
    cp: 6,
    area: 'Schlüsselkompetenzen',
    language: 'Deutsch',
    ecampusLanguageMismatch: false,
    languageNote:
      'Abhängig von der gewählten Veranstaltung (z. B. ISZ-Sprachkurse, fachübergreifende Kurse, studentisches Engagement oder Auslandsstudium).',
    examType: 'Spezifikation gemäß gewählter Lehrveranstaltung / Anerkennung',
    workload: 2,
    workloadComment:
      '6 CP Pflichtanteil (laut FPO bis 360 Std. Rahmen / 1 CP pro 30 Std. Praktikum). Sehr flexibel über Semester 1–3 einbringbar.',
    officialPrerequisite:
      'Pflichtbereich Schlüsselkompetenzen (6 CP) gemäß § 8 Abs. 4 FPO · Anmeldung i. d. R. über das Prüfungsamt',
    studentTip:
      'Nutze ISZ-Sprachkurse, ehrenamtliches Engagement, Auslandsleistungen oder ein fachbezogenes Vorpraktikum (bis 180 Std. = 6 CP ohne Praxisbericht!).',
    learningGoals: [
      'Kommunikations- & Sprachkompetenz',
      'Organisations- & Methodenkompetenz',
      'Fachübergreifende Studien',
      'Berufsqualifizierung',
    ],
    recommendedFor: ['General', 'BWL', 'Informatik', 'Startup'],
    schedule: [],
  },
  {
    id: 'projektseminar',
    semester: 'alle',
    code: 'PROJEKTSEMINAR',
    title: 'Projektseminar entsprechend dem Masterprofil',
    ecampusTitle: 'Projektseminar (PROJEKTSEMINAR · 12 CP, laut SVP 3. Semester)',
    cp: 12,
    area: 'Projektseminar',
    language: 'Deutsch (EN-Literatur)',
    ecampusLanguageMismatch: false,
    languageNote:
      'Wird passend zum gewählten Masterprofil (DITraM, UCeDI oder CIDA) absolviert – häufig als 12-CP-Seminar oder zwei 6-CP-Kurse.',
    examType: 'Präsentation mit schriftlicher Ausarbeitung oder Hausarbeit (Forschungsbericht)',
    workload: 4,
    workloadComment:
      '360 Std. Gesamtaufwand (20 Std. Kontaktstudium + 340 Std. Selbststudium). Hoher eigenständiger Forschungsanteil.',
    officialPrerequisite:
      'Pflichtmodul im Masterprofil (12 CP) · Voraussetzung: Nachweis von mindestens 30 Credits im Masterstudium',
    studentTip:
      'Ideale Vorbereitung auf die Masterarbeit im 3. Semester – am besten direkt an dem Fachgebiet belegen, an dem du später auch deine Thesis schreiben möchtest.',
    learningGoals: [
      'Empirische Forschungstätigkeit',
      'Untersuchungsmodell konzipieren',
      'Eigenständige Fragestellung',
      'Wissenschaftlicher Forschungsbericht',
    ],
    recommendedFor: ['General', 'BWL', 'Informatik', 'Startup'],
    schedule: [],
  },
  {
    id: 'masterarbeit',
    semester: 'alle',
    code: 'MASTER',
    title: 'Abschlussmodul: Masterarbeit & Masterkolloquium',
    ecampusTitle: 'Abschlussmodul Masterarbeit (MASTER · 30 CP, § 9 FPO)',
    cp: 30,
    area: 'Masterarbeit',
    language: 'Deutsch',
    ecampusLanguageMismatch: false,
    languageNote:
      'Kann im Einvernehmen mit den Prüfern auch in englischer oder einer anderen Sprache erbracht werden (§ 9 Abs. 5 FPO).',
    examType: 'Masterarbeit (24 Wochen) + Masterkolloquium (25% Gewichtung)',
    workload: 5,
    workloadComment:
      '720 Std. Selbststudium + Abschlusskolloquium (30–60 Min.) oder Begleitkolloquium (3 Präsentationen à 10–20 Min.).',
    officialPrerequisite:
      'Abschlussmodul (30 CP) gemäß § 9 FPO · Voraussetzung: Nachweis von 84 Credits im Masterstudium + alle Auflagen bestanden',
    studentTip:
      'Anmeldung erst möglich, wenn 84 CP erreicht UND alle Auflagen erfüllt sind! Das Thema kann einmalig innerhalb der ersten 7 Wochen zurückgegeben werden.',
    learningGoals: [
      'Anwendungsbezogene Forschungsfrage',
      'Selbständige wissenschaftliche Bearbeitung',
      'Fristgerechte Forschung (24 Wochen)',
      'Verteidigung im Kolloquium',
    ],
    recommendedFor: ['General', 'BWL', 'Informatik', 'Startup'],
    isTricky: true,
    schedule: [],
  },
];

// Default empty timetable on page load / reload; users can pick modules or adopt Dr. Raccoon's 5-module (30 CP) plan
export const DEFAULT_SELECTED_BY_SEMESTER: Record<SemesterId, string[]> = {
  wise2627: [],
  sose27: [],
};

// Exact 30-CP conflict-free semester presets aligned with eCampus availability:
// WiSe 1. Sem: BWL-P2 (6) + WI-P1 (6) + WAHL-48 (6) + WAHL-1 (6) + WAHL-59 (6) = 30 CP
// SoSe 2. Sem: BWL-P1 (6) + WI-P2 (6) + WAHL-51 (6) + WAHL-2 (6) + WAHL-35 (6) = 30 CP
export const PRESET_30_CP_BY_SEMESTER: Record<SemesterId, string[]> = {
  wise2627: ['bwl-p2', 'wi-p1', 'wahl-48', 'wahl-1', 'wahl-59'],
  sose27: ['bwl-p1', 'wi-p2', 'wahl-51', 'wahl-2', 'wahl-35'],
};

export const EXAM_EVENTS: ExamEvent[] = [
  {
    id: 'ev-exam-wahl59',
    semester: 'wise2627',
    dateISO: '2026-12-09',
    dateLabel: '09.12.2026 (Mi) · 15:00–17:00 Uhr',
    title: 'Prüfung: Prompt Engineering: Innovation Through Generative AI (277014)',
    moduleCode: 'WAHL-59',
    moduleId: 'wahl-59',
    category: 'Präsentation',
    locationOrSystem: 'eCampus · Anm. 05.11.–29.11.26, Abm. bis 30.11.26',
    urgency: 'hoch',
  },
  {
    id: 'ev-exam-susm',
    semester: 'wise2627',
    dateISO: '2027-01-12',
    dateLabel: '12.01.2027 (Di) · 08–12 / 12–16 Uhr',
    title: 'Prüfung: Analytics for Sustainable Marketing (2030079)',
    moduleCode: 'WAHL-SUSM',
    moduleId: 'wahl-susm',
    category: 'Präsentation',
    locationOrSystem: 'Students’ Conference · Anm. 18.11.26–07.01.27, Abm. bis 11.01.27',
    urgency: 'hoch',
  },
  {
    id: 'ev-exam-wahl49-verh',
    semester: 'wise2627',
    dateISO: '2027-01-27',
    dateLabel: '27.01.2027 (Mi) · 09:00–13:00 Uhr',
    title: 'Prüfung: Einführung in die Verhaltensökonomik (110125 PG 2)',
    moduleCode: 'WAHL-49',
    moduleId: 'wahl-49',
    category: 'Klausur',
    locationOrSystem: 'E-Assessmentcenter · Anm. 28.12.26–22.01.27, Abm. bis 26.01.27',
    urgency: 'hoch',
  },
  {
    id: 'ev-exam-wahl51',
    semester: 'wise2627',
    dateISO: '2027-02-03',
    dateLabel: '03.02.2027 (Mi)',
    title: 'Wdh.-Klausur SoSe26: Leadership & Change Management (211725)',
    moduleCode: 'WAHL-51',
    moduleId: 'wahl-51',
    category: 'Klausur',
    locationOrSystem: 'E-Klausur · Prof. Eberl / L. Dobler · Anm. 04.01.–29.01.27',
    urgency: 'mittel',
  },
  {
    id: 'ev-exam-bwlp2',
    semester: 'wise2627',
    dateISO: '2027-02-09',
    dateLabel: '09.02.2027 (Di) · 10:00–12:00 Uhr',
    title: 'Klausur: Informationsmanagement (213010)',
    moduleCode: 'BWL-P2',
    moduleId: 'bwl-p2',
    category: 'Klausur',
    locationOrSystem: 'HS 5 (R 0506, Arnold-Bode 12) · Anm. bis 04.02.27, Abm. bis 08.02.27',
    urgency: 'hoch',
  },
  {
    id: 'ev-exam-wahl49-umw',
    semester: 'wise2627',
    dateISO: '2027-02-09',
    dateLabel: '09.02.2027 (Di) · 14:30–16:00 Uhr',
    title: 'Klausur: Einführung in die Umweltökonomik (110125 PG 1)',
    moduleCode: 'WAHL-49',
    moduleId: 'wahl-49',
    category: 'Klausur',
    locationOrSystem: 'Campus Center HS 5 (R 1101) · Anm. 01.10.26–04.02.27, Abm. bis 08.02.27',
    urgency: 'hoch',
  },
  {
    id: 'ev-exam-wahl29',
    semester: 'wise2627',
    dateISO: '2027-02-09',
    dateLabel: '09.02.2027 (Di) · 10:00–12:00 Uhr',
    title: 'Klausur: Business Model Innovation (213820)',
    moduleCode: 'WAHL-29',
    moduleId: 'wahl-29',
    category: 'Klausur',
    locationOrSystem: 'HS 3 (R 1135 CC) · Anm. 02.11.26–04.02.27, Abm. bis 08.02.27',
    urgency: 'hoch',
  },
  {
    id: 'ev-exam-wahl56',
    semester: 'wise2627',
    dateISO: '2027-02-18',
    dateLabel: '18.02.2027 (Do) · 10:00–12:00 Uhr',
    title: 'Klausur: Internet Economics / Software & Internet Economics (217640)',
    moduleCode: 'WAHL-56',
    moduleId: 'wahl-56',
    category: 'Klausur',
    locationOrSystem: 'HS 3 (R 1135 CC) · Prof. I. Bischoff · Anm. 19.01.–13.02.27',
    urgency: 'mittel',
  },
  {
    id: 'ev-exam-wahl37',
    semester: 'wise2627',
    dateISO: '2027-02-19',
    dateLabel: '19.02.2027 (Fr) · 16:00–17:30 Uhr',
    title: 'Klausur: Social and Ethical Implications of Digitalization (277006)',
    moduleCode: 'WAHL-37',
    moduleId: 'wahl-37',
    category: 'Klausur',
    locationOrSystem: 'E-Assessmentcenter · Anm. 20.01.–14.02.27, Abm. bis 18.02.27',
    urgency: 'hoch',
  },
  {
    id: 'ev-exam-wahl41',
    semester: 'wise2627',
    dateISO: '2027-02-24',
    dateLabel: '24.02.2027 (Mi) · 10:30–12:00 Uhr',
    title: 'Klausur: Mensch-Maschine-Systeme 1 (102017)',
    moduleCode: 'WAHL-41',
    moduleId: 'wahl-41',
    category: 'Klausur',
    locationOrSystem: 'HS 0117 (Kurt-Wolters 3) · Anm. 27.01.–16.02.27, Abm. bis 23.02.27',
    urgency: 'hoch',
  },
  {
    id: 'ev-exam-wahl43',
    semester: 'wise2627',
    dateISO: '2027-02-25',
    dateLabel: '25.02.2027 (Do) · 10:00–12:00 Uhr',
    title: 'Prüfung: Informationssysteme (134006)',
    moduleCode: 'WAHL-43',
    moduleId: 'wahl-43',
    category: 'Klausur',
    locationOrSystem: 'R 0005 (G.-Forster-Str. 4) · Prof. Wenzel · Anm. 28.01.–17.02.27',
    urgency: 'mittel',
  },
  {
    id: 'ev-exam-wahl44',
    semester: 'wise2627',
    dateISO: '2027-02-25',
    dateLabel: '25.02.2027 (Do) · 10:30–12:00 Uhr',
    title: 'Klausur: Mensch-Maschine-Systeme 2 (102009)',
    moduleCode: 'WAHL-44',
    moduleId: 'wahl-44',
    category: 'Klausur',
    locationOrSystem: 'HS 1 (R 0603, Diagonale 1) · Prof. L. Schmidt · Anm. 28.01.–17.02.27',
    urgency: 'mittel',
  },
  {
    id: 'ev-exam-wahl55',
    semester: 'wise2627',
    dateISO: '2027-03-01',
    dateLabel: '01.03.2027 (Mo) · 10:00–13:30 Uhr',
    title: 'E-Klausur: Arbeits- und Organisationspsychologie 2 (101108)',
    moduleCode: 'WAHL-55',
    moduleId: 'wahl-55',
    category: 'Klausur',
    locationOrSystem: 'E-Assessmentcenter (Henschelstr. 2) · Anm. 01.02.–21.02.27',
    urgency: 'mittel',
  },
  {
    id: 'ev-exam-wahl54',
    semester: 'wise2627',
    dateISO: '2027-03-05',
    dateLabel: '05.03.2027 (Fr) · 10:00–11:30 Uhr',
    title: 'E-Klausur: Arbeits- und Organisationspsychologie 1 (101107)',
    moduleCode: 'WAHL-54',
    moduleId: 'wahl-54',
    category: 'Klausur',
    locationOrSystem: 'E-Assessmentcenter (Henschelstr. 2) · Anm. 05.02.–25.02.27',
    urgency: 'mittel',
  },
  {
    id: 'ev-exam-wahl21',
    semester: 'wise2627',
    dateISO: '2027-03-15',
    dateLabel: '15.03.2027 (Mo) · 10:00–14:00 Uhr',
    title: 'Klausur: Projektmanagement 1 (103011)',
    moduleCode: 'WAHL-21',
    moduleId: 'wahl-21',
    category: 'Klausur',
    locationOrSystem: 'HS 1 (R -1139 CC) · An-/Abm. 01.10.26–15.03.27 10:00',
    urgency: 'mittel',
  },
  {
    id: 'ev-exam-wahl53',
    semester: 'wise2627',
    dateISO: '2027-03-16',
    dateLabel: '16.03.2027 (Di) · 10:00–12:00 Uhr',
    title: 'Klausur: Nachhaltige Unternehmensführung: Grundlagen (1184037)',
    moduleCode: 'WAHL-53',
    moduleId: 'wahl-53',
    category: 'Klausur',
    locationOrSystem: 'Prof. Dr. Josua Oll · Anm. 03.11.26–11.03.27, Abm. bis 15.03.27',
    urgency: 'mittel',
  },
  {
    id: 'ev-exam-wahl58',
    semester: 'wise2627',
    dateISO: '2027-03-31',
    dateLabel: '31.03.2027 (Mi)',
    title: 'Abgabe Hausarbeit: Applied Research (277012/13)',
    moduleCode: 'WAHL-58',
    moduleId: 'wahl-58',
    category: 'Abgabe',
    locationOrSystem: 'Prof. Söllner / S. Götz · An-/Abm. 04.11.–30.11.26',
    urgency: 'hoch',
  },
  {
    id: 'ev-exam-wahl5303',
    semester: 'wise2627',
    dateISO: '2027-03-31',
    dateLabel: '31.03.2027 (Mi) · 10:00–11:00 Uhr',
    title: 'Abgabe/Prüfung: Vorbereitungsseminar Masterarbeit WI (277009)',
    moduleCode: 'WAHL-5303',
    moduleId: 'wahl-5303',
    category: 'Abgabe',
    locationOrSystem: 'F. Weber / Prof. M. Söllner · Anm. 01.10.26–29.03.27',
    urgency: 'mittel',
  },
];

export const SEMESTER_MILESTONES: SemesterMilestone[] = [
  {
    id: 'sem-1',
    semester: 1,
    semesterTitle: '1. Semester (WiSe) · Pflichtbasis & Orientierung',
    targetCp: 30,
    tasks: [
      {
        id: 'm1-1',
        label: 'Moodle-Studiengangskurs & Auflagen-Check (§ 6 FPO)',
        detail:
          'Moodle-Kurs (ID 19889) beitreten. Evtl. Auflagen (max. 30 CP aus B.Sc.-Kursen) prüfen; Anmeldung erfolgt manuell über Prüfungsamt, Fragen an studienkoordination-dit@uni-kassel.de.',
      },
      {
        id: 'm1-2',
        label: 'Pflichtmodule BWL-P2 & WI-P1 abschließen (12 CP)',
        detail:
          'Informationsmanagement (BWL-P2) und Service-Engineering & -Management (WI-P1) gemäß Studienverlaufsplan im 1. Semester belegen.',
      },
      {
        id: 'm1-3',
        label: 'Erste Wahlpflichtmodule wählen (18 CP → 30 CP)',
        detail:
          'Aus „Weitere Grundlagen“ (12 CP gesamt, z. B. WAHL-48 Recht), „Informatik WP“ (12 CP gesamt, z. B. WAHL-1/8/16) und einem Masterprofil.',
      },
    ],
  },
  {
    id: 'sem-2',
    semester: 2,
    semesterTitle: '2. Semester (SoSe) · Profilwahl & Forschungsmethoden',
    targetCp: 60,
    tasks: [
      {
        id: 'm2-1',
        label: 'Pflichtmodule BWL-P1 & WI-P2 abschließen (12 CP)',
        detail:
          'Digital Transformation (BWL-P1) und Forschungsmethoden in der Wirtschaftsinformatik (WI-P2) als Kernfundament für Projektseminar und Thesis.',
      },
      {
        id: 'm2-2',
        label: 'Masterprofil verbindlich festlegen (§ 8 Abs. 5 FPO)',
        detail:
          'Wähle DITraM (BWL), UCeDI (Wirtschaftsinformatik) oder CIDA (Informatik, keine Überschneidung mit Informatik-WP!). Profilwechsel nur mit Genehmigung des Prüfungsausschusses.',
      },
      {
        id: 'm2-3',
        label: 'Grundlagen- & Informatik-WP-Kontingente aufbauen (auf 60 CP)',
        detail:
          'Beide 12-CP-Blöcke („Weitere Grundlagen“ & „Informatik WP“) plus erste Profilmodule vorantreiben.',
      },
    ],
  },
  {
    id: 'sem-3',
    semester: 3,
    semesterTitle: '3. Semester (WiSe) · Projektseminar, Schlüsselkompetenzen & Profilabschluss',
    targetCp: 90,
    tasks: [
      {
        id: 'm3-1',
        label: 'Projektseminar entsprechend dem Masterprofil (PROJEKTSEMINAR · 12 CP)',
        detail:
          'Voraussetzung: mind. 30 CP im Studium. Eigenständige empirische/anwendungsbezogene Forschung (ggf. auch 2×6 CP Kurse) mit Forschungsbericht.',
      },
      {
        id: 'm3-2',
        label: 'Additive Schlüsselkompetenzen einbringen (KOMPETENZ-K1 · 6 CP)',
        detail:
          'Z. B. Sprachkurse (ISZ/Sprachenzentrum), studentisches Engagement, Auslandsstudium oder fachfremde Module (Anmeldung i. d. R. über Prüfungsamt).',
      },
      {
        id: 'm3-3',
        label: 'Masterprofil (24 CP) & alle Auflagen vor 84-CP-Marke abschließen',
        detail:
          'Spätestens jetzt alle Auflagen nach § 6 FPO nachweisen, da ab 84 CP die Masterarbeit angemeldet werden darf.',
      },
    ],
  },
  {
    id: 'sem-4',
    semester: 4,
    semesterTitle: '4. Semester (SoSe) · Masterabschlussmodul (MASTER · 30 CP)',
    targetCp: 120,
    tasks: [
      {
        id: 'm4-1',
        label: 'Anmeldung der Masterarbeit ab 84 Credits (§ 9 FPO)',
        detail:
          'Voraussetzung: mind. 84 Master-CP + alle Auflagen erfüllt. Bearbeitungszeit: 24 Wochen (Thema einmalig in ersten 7 Wochen rückgebbar).',
      },
      {
        id: 'm4-2',
        label: 'Masterarbeit & Masterkolloquium erfolgreich verteidigen (30 CP)',
        detail:
          'Abschlusskolloquium (30–60 Min., max. 10 Wochen nach Abgabe) oder 3 Begleitkolloquiums-Präsentationen (25% Gewichtung) → Master of Science (120 CP).',
      },
    ],
  },
];

export function formatHourToTime(hour: number): string {
  const totalMinutes = Math.max(0, Math.min(23 * 60 + 59, Math.round(hour * 60)));
  const hh = Math.floor(totalMinutes / 60);
  const mm = totalMinutes % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function formatMinutesToTime(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMinutes)));
  const hh = Math.floor(clamped / 60);
  const mm = clamped % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function parseTimeToMinutes(timeStr?: string): number | null {
  if (!timeStr) return null;
  const match = /^(\d{1,2}):(\d{2})$/.exec(timeStr.trim());
  if (!match) return null;
  const hh = Number(match[1]);
  const mm = Number(match[2]);
  if (!Number.isInteger(hh) || !Number.isInteger(mm) || hh < 0 || hh > 23 || mm < 0 || mm > 59) {
    return null;
  }
  return hh * 60 + mm;
}

export function minutesToDecimalHour(minutes: number): number {
  return Math.round((minutes / 60) * 1000) / 1000;
}

export function getSlotTimeRange(
  slot: Pick<ScheduleSlot, 'startHour' | 'endHour' | 'startTime' | 'endTime'>
): { startStr: string; endStr: string; startMin: number; endMin: number } {
  const parsedStart = parseTimeToMinutes(slot.startTime);
  const parsedEnd = parseTimeToMinutes(slot.endTime);
  const startMin =
    parsedStart !== null ? parsedStart : Math.round(slot.startHour * 60);
  const fallbackEnd = Math.round(slot.endHour * 60);
  const endMin =
    parsedEnd !== null
      ? parsedEnd
      : fallbackEnd > startMin
      ? fallbackEnd
      : startMin + 120;
  return {
    startStr: formatMinutesToTime(startMin),
    endStr: formatMinutesToTime(endMin),
    startMin,
    endMin,
  };
}

export function getActiveScheduleSlots(
  mod: Pick<DitModule, 'schedule'>
): ScheduleSlot[] {
  return mod.schedule.filter((s) => s.selected !== false);
}

export function doSlotsOverlap(a: ScheduleSlot, b: ScheduleSlot): boolean {
  if (a.day !== b.day) return false;
  const rangeA = getSlotTimeRange(a);
  const rangeB = getSlotTimeRange(b);
  if (rangeA.endMin <= rangeA.startMin || rangeB.endMin <= rangeB.startMin) {
    return false;
  }
  return rangeA.startMin < rangeB.endMin && rangeB.startMin < rangeA.endMin;
}

export function getTimetableBlockHour(slot: ScheduleSlot): number {
  const { startMin } = getSlotTimeRange(slot);
  const hour = Math.floor(startMin / 60);
  return Math.floor(hour / 2) * 2;
}

export function formatModuleScheduleSummary(mod: DitModule): string {
  const activeSlots = getActiveScheduleSlots(mod);
  if (activeSlots.length > 0) {
    return activeSlots
      .map((s) => {
        const { startStr, endStr } = getSlotTimeRange(s);
        const typeSuffix =
          activeSlots.length > 1 || s.sessionType !== 'Vorlesung'
            ? ` (${s.sessionType})`
            : '';
        return `${s.day} ${startStr}–${endStr}${typeSuffix} · ${s.room}`;
      })
      .join('; ');
  }
  if (mod.realScheduleLabel) return mod.realScheduleLabel;
  if (mod.schedule.length > 0) {
    return 'Kein Termin im Stundenplan ausgewählt';
  }
  return 'Zeit/Raum fehlt';
}

export function detectScheduleConflicts(modules: DitModule[]): ScheduleConflict[] {
  const entries = modules.flatMap((mod) =>
    getActiveScheduleSlots(mod).map((slot) => ({
      mod,
      slot,
      ...getSlotTimeRange(slot),
    }))
  );

  const conflictMap = new Map<
    string,
    { day: Weekday; startHour: number; timeRangeLabel: string; modules: DitModule[] }
  >();

  for (let i = 0; i < entries.length; i++) {
    const a = entries[i];
    if (a.endMin <= a.startMin) continue;
    for (let j = i + 1; j < entries.length; j++) {
      const b = entries[j];
      if (a.mod.id === b.mod.id) continue;
      if (a.slot.day !== b.slot.day) continue;
      if (b.endMin <= b.startMin) continue;

      if (a.startMin < b.endMin && b.startMin < a.endMin) {
        const overlapStart = Math.max(a.startMin, b.startMin);
        const overlapEnd = Math.min(a.endMin, b.endMin);
        const key = `${a.slot.day}-${overlapStart}-${overlapEnd}`;
        const existing = conflictMap.get(key);
        if (existing) {
          if (!existing.modules.some((m) => m.id === a.mod.id)) {
            existing.modules.push(a.mod);
          }
          if (!existing.modules.some((m) => m.id === b.mod.id)) {
            existing.modules.push(b.mod);
          }
        } else {
          conflictMap.set(key, {
            day: a.slot.day,
            startHour: minutesToDecimalHour(overlapStart),
            timeRangeLabel: `${formatMinutesToTime(overlapStart)}–${formatMinutesToTime(overlapEnd)}`,
            modules: [a.mod, b.mod],
          });
        }
      }
    }
  }

  return Array.from(conflictMap.values());
}

export function getLastUserExam(
  semester: SemesterId,
  selectedModuleIds: string[]
): ExamEvent | null {
  const semesterEvents = EXAM_EVENTS.filter((ev) => ev.semester === semester);
  const matching = semesterEvents.filter(
    (ev) => ev.moduleId && selectedModuleIds.includes(ev.moduleId)
  );
  const pool = matching.length > 0 ? matching : semesterEvents;
  if (pool.length === 0) return null;

  return [...pool].sort((a, b) => a.dateISO.localeCompare(b.dateISO))[
    pool.length - 1
  ];
}

export function getModuleWorkloadPhases(mod: DitModule): WorkloadPhase[] {
  const examLower = mod.examType.toLowerCase();
  const hasS1 =
    examLower.includes('vorleistung') ||
    examLower.includes('s1') ||
    mod.workloadComment.toLowerCase().includes('übungs') ||
    mod.workloadComment.toLowerCase().includes('studienleistung');
  const isSeminarOrProject =
    examLower.includes('präsentation') ||
    examLower.includes('ausarbeitung') ||
    examLower.includes('hausarbeit') ||
    examLower.includes('projektarbeit') ||
    examLower.includes('exposé') ||
    examLower.includes('praktikum');

  if (mod.area === 'Masterarbeit') {
    return [
      {
        phase: 'Themenfindung & Exposé (Woche 1–7)',
        detail:
          'Forschungsfrage schärfen, Betreuer abstimmen; einmalige Rückgabe des Themas innerhalb der ersten 7 Wochen möglich.',
        intensity: 'Mittel',
      },
      {
        phase: 'Empirie, Implementierung & Begleitkolloquium',
        detail:
          'Hauptbearbeitungsphase (24 Wochen insgesamt) inkl. Datenerhebung/Prototyping und Zwischenpräsentationen.',
        intensity: 'Hoch',
      },
      {
        phase: 'Schriftliche Finalisierung & Kolloquium',
        detail:
          'Abgabe in 2 gebundenen Exemplaren + PDF sowie Verteidigung (25 % Gewichtung an der Modulnote).',
        intensity: 'Hoch',
      },
    ];
  }

  if (mod.area === 'Projektseminar') {
    return [
      {
        phase: 'Einarbeitung & Untersuchungsmodell',
        detail:
          '20 Std. Kontaktstudium mit Lehrstuhl-Betreuung; Literaturbasis und Forschungsdesign festlegen.',
        intensity: 'Mittel',
      },
      {
        phase: 'Datenerhebung / Empirische Durchführung',
        detail:
          '340 Std. Selbststudium: Interviews, Experimente oder Artefakt-Entwicklung im Team.',
        intensity: 'Hoch',
      },
      {
        phase: 'Forschungsbericht & Abschlusspräsentation',
        detail:
          'Wissenschaftlicher Bericht und Präsentation der Ergebnisse am Fachgebiet.',
        intensity: 'Hoch',
      },
    ];
  }

  if (mod.area === 'Schlüsselkompetenzen') {
    return [
      {
        phase: 'Kurs- / Engagementwahl',
        detail:
          'ISZ-Sprachkurs, studentisches Engagement, Auslandsleistung oder Vorpraktikum (bis 180 Std.) auswählen.',
        intensity: 'Niedrig',
      },
      {
        phase: 'Laufende Teilnahme / Nachweise sammeln',
        detail:
          'Regelmäßige Anwesenheit bzw. Dokumentation der erbrachten Stunden über Semester 1–3.',
        intensity: 'Niedrig',
      },
      {
        phase: 'Anerkennung beim Prüfungsamt',
        detail:
          'Einreichen der Bescheinigung / Teilnahmescheine (ohne Einfluss auf Master-Endnote bei unbenoteten Leistungen).',
        intensity: 'Niedrig',
      },
    ];
  }

  const weeklyIntensity: WorkloadIntensity =
    mod.workload >= 5 || mod.cp >= 9
      ? 'Hoch'
      : mod.workload >= 3 || mod.language === 'Englisch'
      ? 'Mittel'
      : 'Niedrig';

  const midtermIntensity: WorkloadIntensity = hasS1
    ? 'Hoch'
    : isSeminarOrProject
    ? 'Mittel'
    : 'Niedrig';

  const finalIntensity: WorkloadIntensity =
    mod.workload >= 4 || mod.isTricky ? 'Hoch' : 'Mittel';

  return [
    {
      phase: 'Wöchentliche Vorlesung / Seminar & Lektüre',
      detail:
        mod.language === 'Englisch'
          ? `Englischsprachige Sitzungen (${mod.schedule.length > 0 ? `${mod.schedule.length} Blöcke/Woche` : 'Block/Seminar'}) und Fachliteratur.`
          : mod.language === 'Deutsch (EN-Literatur)'
          ? 'Vorlesung/Seminar auf Deutsch mit ergänzender englischsprachiger Fachliteratur.'
          : 'Regelmäßige Teilnahme an Vorlesung/Übung und Nachbereitung auf Deutsch.',
      intensity: weeklyIntensity,
    },
    {
      phase: hasS1
        ? 'Midterm-Leistung & Pflicht-Studienleistung (S1/S2)'
        : 'Zwischenphase: Midterm-Pitch / Fallstudien-Vorbereitung',
      detail: hasS1
        ? 'Verbindliche Übungszettel, Praktikumsaufgaben oder Zwischenpräsentation als Voraussetzung für die Prüfungszulassung.'
        : isSeminarOrProject
        ? 'Themenabstimmung, Literaturrecherche und Gliederung bzw. Gruppen-Pitch zur Semestermitte.'
        : 'Kontinuierliche Übungsfälle und Altklausur-Check zur Festigung vor dem Prüfungszeitraum.',
      intensity: midtermIntensity,
    },
    {
      phase: 'Prüfungsphase / Abschlussleistung',
      detail: mod.examType,
      intensity: finalIntensity,
    },
  ];
}

export function getRaccoonWeekTip(mod: DitModule, currentWeek = 5): string {
  const prefix = `Semesterwoche ${currentWeek}`;
  if (mod.area === 'Auflagen') {
    return `${prefix}: Denke daran, Auflagenprüfungen manuell über das Prüfungsamt anzumelden – die Note zählt nicht in den Master-Schnitt, Hauptsache 4,0 bestanden vor der Masterarbeit!`;
  }
  if (mod.area === 'Masterarbeit') {
    return `${prefix}: Prüfe im eCampus, ob deine 84 CP inkl. aller Auflagen vollständig verbucht sind, und bereite 2–3 Themenvorschläge für das Erstgespräch vor.`;
  }
  if (mod.area === 'Projektseminar') {
    return `${prefix}: Jetzt das Forschungsdesign und den Interview-/Datenzugang fixieren, damit am Semesterende genug Puffer für den Forschungsbericht bleibt.`;
  }
  if (mod.area === 'Schlüsselkompetenzen') {
    return `${prefix}: Prüfe ISZ-Sprachkurs-Fristen oder lass dir bereits geleistete Vorpraktika (bis 180 Std. = 6 CP ohne Bericht) direkt anerkennen.`;
  }
  if (mod.isTricky) {
    return `${prefix}: Achtung bei „${mod.code}“ – bilde jetzt eine feste Lerngruppe für die wöchentlichen Übungsaufgaben (S1/Praktikum), damit die Zulassung nicht wackelt.`;
  }
  if (mod.ecampusLanguageMismatch) {
    return `${prefix}: Sprachbrücke beachten! Auch wenn eCampus einen deutschen Titel anzeigt, lohnt es sich jetzt, englische Fachbegriffe und Folien direkt mitzuschreiben.`;
  }
  if (
    mod.examType.toLowerCase().includes('präsentation') ||
    mod.examType.toLowerCase().includes('ausarbeitung')
  ) {
    return `${prefix}: Guter Zeitpunkt, um innerhalb der Seminargruppe Arbeitspakete, Literaturquellen und Interview-/Case-Partner verbindlich abzustimmen.`;
  }
  return `${prefix}: Nutze die aktuellen Vorlesungsinhalte für eine erste kompakte Zusammenfassung – ${mod.studentTip}`;
}

export function getModuleIntroduction(mod: DitModule): string {
  if (mod.description && mod.description.trim()) {
    return mod.description.trim();
  }
  const goalsText =
    mod.learningGoals.length > 0
      ? `Im Mittelpunkt stehen Themen wie ${mod.learningGoals.join(', ')}.`
      : '';
  const parts = [
    `Das Modul „${mod.title}“ (${mod.code}) umfasst ${mod.cp} ECTS im Bereich „${mod.area}“.`,
    goalsText,
    mod.languageNote,
    mod.workloadComment,
  ].filter(Boolean);
  return parts.join(' ');
}

