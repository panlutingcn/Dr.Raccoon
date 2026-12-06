import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileDown,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { exportTimetablePdf } from "../utils/pdfExport";
import {
  getTargetEctsForProfile,
  type AppLanguage,
  type UserProfile,
} from "../types/userProfile";
import {
  AREA_FILTER_OPTIONS,
  EXAM_EVENTS,
  SESSION_TYPES,
  WEEKDAYS,
  detectScheduleConflictsForWeek,
  doSlotsOverlap,
  formatShortDateDE,
  getActiveScheduleSlots,
  getActiveScheduleSlotsForWeek,
  getAreaSwatchClasses,
  getDefaultCalendarWeekMonday,
  getModuleColorTheme,
  getSemesterCalendarWeeks,
  getSlotTimeRange,
  getTodayLocalISO,
  minutesToDecimalHour,
  parseTimeToMinutes,
  type CalendarWeekOption,
  type DitModule,
  type ModuleArea,
  type ScheduleSlot,
  type SemesterId,
  type SessionType,
  type TeachingLanguage,
  type Weekday,
} from "../data/ditCatalog";
import {
  formatCatalogScheduleForWeek,
  getLocalizedModuleIntroduction,
  getLocalizedProfileDisplayParts,
  getTranslations,
  translateScheduleLabel,
} from "../i18n/translations";

interface TimetablePanelProps {
  activeSemester: SemesterId;
  language?: AppLanguage;
  allModules: DitModule[];
  selectedModuleIds: string[];
  moduleOverrides?: Record<string, Partial<DitModule>>;
  userProfile?: UserProfile | null;
  onOpenProfileModal?: () => void;
  onToggleModule: (moduleId: string) => void;
  onAddCustomModule: (newModule: DitModule) => void;
  onUpdateModule: (moduleId: string, patch: Partial<DitModule>) => void;
  onResetModuleOverride: (moduleId: string) => void;
  onDeleteCustomModule: (moduleId: string) => void;
  onClearSchedule: () => void;
}

type AreaFilter = "Alle" | ModuleArea;
type LanguageFilter = "Alle" | "Englisch" | "Deutsch" | "Sprachbrücke";

type SlotRepeatMode = "weekly" | "range" | "dates";

interface DetailSlotDraft {
  id: string;
  sessionType: SessionType;
  day: "" | Weekday;
  startTime: string;
  endTime: string;
  room: string;
  selected: boolean;
  repeatMode: SlotRepeatMode;
  startDate: string;
  endDate: string;
  specificDatesText: string;
  excludedDates?: string[];
}

type DetailEditSection = null | "lecture" | "exercise" | "exam" | "intro";

function isLectureOrSeminarType(type: SessionType): boolean {
  return type === "Vorlesung" || type === "Seminar";
}

function isExerciseOrTutorialType(type: SessionType): boolean {
  return type === "Übung" || type === "Tutorium" || type === "Übung / Lab";
}

function slotToDetailDraft(
  slot: ScheduleSlot,
  idx: number
): DetailSlotDraft {
  const range = getSlotTimeRange(slot);
  return {
    id: slot.id || `slot-${idx}-${Date.now()}`,
    sessionType: slot.sessionType,
    day: slot.day,
    startTime: range.startStr,
    endTime: range.endStr,
    room: slot.room === "Raum fehlt" ? "" : slot.room,
    selected: slot.selected !== false,
    repeatMode: inferRepeatModeFromSlot(slot),
    startDate: slot.startDate ?? "",
    endDate: slot.endDate ?? "",
    specificDatesText: (slot.specificDates ?? []).join(", "),
    excludedDates: slot.excludedDates,
  };
}

function splitOutsideParens(text: string, delimiters: string[]): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = "";

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "(" || ch === "[") depth += 1;
    else if (ch === ")" || ch === "]") depth = Math.max(0, depth - 1);

    let matchedDelim: string | null = null;
    if (depth === 0) {
      for (const delim of delimiters) {
        if (text.startsWith(delim, i)) {
          matchedDelim = delim;
          break;
        }
      }
    }

    if (matchedDelim) {
      const trimmed = current.trim();
      if (trimmed) parts.push(trimmed);
      current = "";
      i += matchedDelim.length - 1;
    } else {
      current += ch;
    }
  }

  const tail = current.trim();
  if (tail) parts.push(tail);
  return parts;
}

function formatExamTypeLines(raw: string): string[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];
  if (trimmed.includes("\n")) {
    return trimmed
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
  }

  // Handle patterns like "130 Pkt. (+5 KI-Bonus): Ausarbeitung (40), Pitch (30), ..."
  let colonIdx = -1;
  let depth = 0;
  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i];
    if (ch === "(") depth += 1;
    else if (ch === ")") depth = Math.max(0, depth - 1);
    else if (ch === ":" && depth === 0) {
      colonIdx = i;
      break;
    }
  }

  if (colonIdx > 0) {
    const head = trimmed.slice(0, colonIdx).trim();
    const rest = trimmed.slice(colonIdx + 1).trim();
    const subItems = splitOutsideParens(rest, [", ", "; "]);
    if (subItems.length >= 3) {
      return [`${head}:`, ...subItems];
    }
  }

  if (trimmed.length > 55) {
    const split = splitOutsideParens(trimmed, ["; ", " · "]);
    if (split.length > 1) return split;
  }

  return [trimmed];
}

function expandExamAbbreviations(text: string): string {
  return text
    .replace(/\bAn-\/Abm\./g, "An- und Abmeldung")
    .replace(/\bAnm\.\/Abm\./g, "An- und Abmeldung")
    .replace(/\bSL-Anm\./g, "Studienleistungs-Anmeldung")
    .replace(/\bAnm\./g, "Anmeldung")
    .replace(/\bAbm\./g, "Abmeldung");
}

function formatExamDateRoomLines(raw: string): string[] {
  const trimmed = expandExamAbbreviations(raw.trim());
  if (!trimmed) return [];
  if (trimmed.includes("\n")) {
    return trimmed
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
  }

  const isDeadlinesList = /^Deadlines:\s*/i.test(trimmed);
  const body = isDeadlinesList
    ? trimmed.replace(/^Deadlines:\s*/i, "")
    : trimmed;

  const primaryChunks = splitOutsideParens(body, ["; ", " | "]);
  const lines: string[] = [];

  for (const chunk of primaryChunks) {
    if (isDeadlinesList || chunk.length > 75) {
      const subParts = isDeadlinesList
        ? splitOutsideParens(chunk, [" · ", ", "])
        : splitOutsideParens(chunk, [" · "]);

      if (subParts.length > 1) {
        // Keep short date + time pair together on one line if not a deadline list
        if (
          !isDeadlinesList &&
          subParts.length >= 2 &&
          /^(Mo|Di|Mi|Do|Fr|Sa|So)\b/i.test(subParts[0]) &&
          /\d{1,2}[:.]\d{2}/.test(subParts[1])
        ) {
          lines.push(`${subParts[0]} · ${subParts[1]}`);
          lines.push(...subParts.slice(2));
        } else {
          lines.push(...subParts);
        }
        continue;
      }
    }
    lines.push(chunk);
  }

  return lines.filter(Boolean);
}

const ABBREV_ENDING_RE =
  /(?:\b(?:z|B|u|a|o|ä|Dr|Prof|ca|bzw|inkl|Nr|Str|vs|S|Min|Std|Pkt|Abs|Tel|Mo|Di|Mi|Do|Fr|v|vgl|ggf|etc|e\.g)\.|[0-9]{1,2}\.)$/i;

function formatReadableLines(text: string, minSplitLen = 95): string[] {
  const rawLines = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const result: string[] = [];
  for (const line of rawLines) {
    if (line.length <= minSplitLen) {
      result.push(line);
      continue;
    }

    // First try splitting on top-level semicolons or bullets if long
    const bySemi = splitOutsideParens(line, ["; ", " · "]);
    if (bySemi.length > 1) {
      result.push(...bySemi);
      continue;
    }

    // Otherwise split cleanly into sentences
    let current = "";
    for (let i = 0; i < line.length; i++) {
      current += line[i];
      if (
        (line[i] === "." || line[i] === "!" || line[i] === "?") &&
        i + 2 < line.length &&
        line[i + 1] === " " &&
        /[A-ZÄÖÜ0-9]/.test(line[i + 2]) &&
        !ABBREV_ENDING_RE.test(current)
      ) {
        result.push(current.trim());
        current = "";
        i += 1; // skip space
      }
    }
    if (current.trim()) result.push(current.trim());
  }

  return result;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const DE_DATE_RE = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/;

function inferRepeatModeFromSlot(slot: ScheduleSlot): SlotRepeatMode {
  if (slot.specificDates && slot.specificDates.length > 0) return "dates";
  if (slot.startDate || slot.endDate) return "range";
  return "weekly";
}

function parseSpecificDatesInput(raw: string): string[] {
  const tokens = raw
    .split(/[,;\s]+/)
    .map((part) => part.trim())
    .filter(Boolean);
  const normalized: string[] = [];
  for (const token of tokens) {
    if (ISO_DATE_RE.test(token)) {
      if (!normalized.includes(token)) normalized.push(token);
      continue;
    }
    const deMatch = token.match(DE_DATE_RE);
    if (deMatch) {
      const dd = deMatch[1].padStart(2, "0");
      const mm = deMatch[2].padStart(2, "0");
      const yyyy = deMatch[3];
      const iso = `${yyyy}-${mm}-${dd}`;
      if (!normalized.includes(iso)) normalized.push(iso);
    }
  }
  return normalized;
}

const CUSTOM_AREAS: ModuleArea[] = [
  "BWL Pflicht",
  "Wirtschaftsinformatik Pflicht",
  "Weitere Grundlagen (WP)",
  "Informatik (WP)",
  "Profil DITraM",
  "Profil UCeDI",
  "Profil CIDA",
  "Schlüsselkompetenzen",
  "Projektseminar",
  "Masterarbeit",
  "Auflagen",
];

const CUSTOM_LANGUAGES: TeachingLanguage[] = [
  "Deutsch",
  "Englisch",
  "Deutsch (EN-Literatur)",
];

const HOUR_ROW_HEIGHT = 56;

interface DayEntry {
  mod: DitModule;
  slot: ScheduleSlot;
  range: { startStr: string; endStr: string; startMin: number; endMin: number };
  hasConflict: boolean;
}

interface PositionedDayEntry extends DayEntry {
  colIdx: number;
  colCount: number;
}

function layoutDayEntries(entries: DayEntry[]): PositionedDayEntry[] {
  if (entries.length === 0) return [];
  const sorted = [...entries].sort(
    (a, b) =>
      a.range.startMin - b.range.startMin || b.range.endMin - a.range.endMin
  );

  const clusters: DayEntry[][] = [];
  let currentCluster: DayEntry[] = [];
  let clusterMaxEnd = -1;

  for (const item of sorted) {
    if (currentCluster.length === 0 || item.range.startMin < clusterMaxEnd) {
      currentCluster.push(item);
      clusterMaxEnd = Math.max(clusterMaxEnd, item.range.endMin);
    } else {
      clusters.push(currentCluster);
      currentCluster = [item];
      clusterMaxEnd = item.range.endMin;
    }
  }
  if (currentCluster.length > 0) {
    clusters.push(currentCluster);
  }

  const result: PositionedDayEntry[] = [];
  for (const cluster of clusters) {
    const colEnds: number[] = [];
    const assigned: Array<{ item: DayEntry; colIdx: number }> = [];

    for (const item of cluster) {
      let placedCol = colEnds.findIndex((endMin) => endMin <= item.range.startMin);
      if (placedCol === -1) {
        placedCol = colEnds.length;
        colEnds.push(item.range.endMin);
      } else {
        colEnds[placedCol] = item.range.endMin;
      }
      assigned.push({ item, colIdx: placedCol });
    }

    const colCount = Math.max(1, colEnds.length);
    for (const { item, colIdx } of assigned) {
      result.push({
        ...item,
        colIdx,
        colCount,
      });
    }
  }
  return result;
}

export const TimetablePanel: React.FC<TimetablePanelProps> = ({
  activeSemester,
  language = "de",
  allModules,
  selectedModuleIds,
  moduleOverrides = {},
  userProfile = null,
  onOpenProfileModal,
  onToggleModule,
  onAddCustomModule,
  onUpdateModule,
  onResetModuleOverride,
  onDeleteCustomModule,
  onClearSchedule,
}) => {
  const tr = getTranslations(language);
  const t = tr.timetable;
  const c = tr.catalog;
  const semesterInfo = c.semesters[activeSemester];
  const targetEcts = getTargetEctsForProfile(userProfile);
  const profileDisplay = userProfile
    ? getLocalizedProfileDisplayParts(userProfile, language)
    : null;
  const [searchQuery, setSearchQuery] = useState("");
  const [areaFilter, setAreaFilter] = useState<AreaFilter>("Alle");
  const [languageFilter, setLanguageFilter] = useState<LanguageFilter>("Alle");

  // Custom module form state
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customCode, setCustomCode] = useState("");
  const [customTitle, setCustomTitle] = useState("");
  const [customCp, setCustomCp] = useState("6");
  const [customArea, setCustomArea] = useState<ModuleArea>("Profil DITraM");
  const [customLanguage, setCustomLanguage] =
    useState<TeachingLanguage>("Deutsch");
  const [customSessionType, setCustomSessionType] =
    useState<SessionType>("Vorlesung");
  const [customDay, setCustomDay] = useState<"" | Weekday>("");
  const [customStartTime, setCustomStartTime] = useState("10:00");
  const [customEndTime, setCustomEndTime] = useState("12:00");
  const [customRoom, setCustomRoom] = useState("");
  const [customExerciseDay, setCustomExerciseDay] = useState<"" | Weekday>("");
  const [customExerciseStartTime, setCustomExerciseStartTime] =
    useState("14:00");
  const [customExerciseEndTime, setCustomExerciseEndTime] = useState("16:00");
  const [customExerciseRoom, setCustomExerciseRoom] = useState("");
  const [customExerciseInfo, setCustomExerciseInfo] = useState("");
  const [customExamType, setCustomExamType] = useState("");
  const [customExamDateRoom, setCustomExamDateRoom] = useState("");
  const [customDescription, setCustomDescription] = useState("");
  const [customEditingSection, setCustomEditingSection] =
    useState<DetailEditSection>(null);
  const [customFormError, setCustomFormError] = useState("");

  // Module detail / edit modal state
  const [detailModuleId, setDetailModuleId] = useState<string | null>(null);
  const [editingSection, setEditingSection] = useState<DetailEditSection>(null);
  const [detailSlots, setDetailSlots] = useState<DetailSlotDraft[]>([]);
  const [detailExerciseInfo, setDetailExerciseInfo] = useState("");
  const [detailExamType, setDetailExamType] = useState("");
  const [detailExamDateRoom, setDetailExamDateRoom] = useState("");
  const [detailDescription, setDetailDescription] = useState("");
  const [detailError, setDetailError] = useState("");

  const semesterWeeks = useMemo(
    () => getSemesterCalendarWeeks(activeSemester),
    [activeSemester]
  );
  const currentWeekMonday = useMemo(
    () => getDefaultCalendarWeekMonday(activeSemester),
    [activeSemester]
  );
  const todayISO = getTodayLocalISO();
  const [selectedWeekMondayBySem, setSelectedWeekMondayBySem] = useState<
    Record<SemesterId, string>
  >(() => ({
    wise2627: getDefaultCalendarWeekMonday("wise2627"),
    sose27: getDefaultCalendarWeekMonday("sose27"),
  }));
  const [showWeekMenu, setShowWeekMenu] = useState(false);
  const weekDropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setShowWeekMenu(false);
  }, [activeSemester]);

  useEffect(() => {
    if (!showWeekMenu) return;
    const handleOutside = (event: MouseEvent) => {
      if (
        weekDropdownRef.current &&
        !weekDropdownRef.current.contains(event.target as Node)
      ) {
        setShowWeekMenu(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowWeekMenu(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [showWeekMenu]);

  useEffect(() => {
    if (!showCustomForm && !detailModuleId) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (showCustomForm) {
          setShowCustomForm(false);
        } else if (detailModuleId) {
          setDetailModuleId(null);
        }
      }
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [showCustomForm, detailModuleId]);

  const activeWeekMonday =
    selectedWeekMondayBySem[activeSemester] ?? currentWeekMonday;
  const selectedWeekIdx = useMemo(() => {
    const idx = semesterWeeks.findIndex(
      (w) => w.mondayISO === activeWeekMonday
    );
    return idx >= 0 ? idx : 0;
  }, [semesterWeeks, activeWeekMonday]);
  const selectedWeek: CalendarWeekOption = semesterWeeks[selectedWeekIdx];

  const selectWeekMonday = (mondayISO: string) => {
    setSelectedWeekMondayBySem((prev) => ({
      ...prev,
      [activeSemester]: mondayISO,
    }));
    setShowWeekMenu(false);
  };

  const availableModules = useMemo(
    () =>
      allModules.filter(
        (m) =>
          m.semester === activeSemester ||
          m.semester === "alle" ||
          m.area === "Auflagen"
      ),
    [allModules, activeSemester]
  );

  const selectedModules = useMemo(
    () => availableModules.filter((m) => selectedModuleIds.includes(m.id)),
    [availableModules, selectedModuleIds]
  );

  const detailModule = useMemo(
    () =>
      detailModuleId
        ? allModules.find((m) => m.id === detailModuleId) ?? null
        : null,
    [allModules, detailModuleId]
  );

  const { gridStartHour, gridEndHour, hourlyRows, weekActiveSlotCount } =
    useMemo(() => {
      let minHour = 8;
      let maxHour = 18;
      let count = 0;
      for (const mod of selectedModules) {
        for (const slot of getActiveScheduleSlotsForWeek(mod, selectedWeek)) {
          count += 1;
          const range = getSlotTimeRange(slot);
          const startFloor = Math.floor(range.startMin / 60);
          const endCeil = Math.ceil(range.endMin / 60);
          if (startFloor < minHour) minHour = startFloor;
          if (endCeil > maxHour) maxHour = endCeil;
        }
      }
      const clampedStart = Math.max(0, minHour);
      const clampedEnd = Math.min(24, Math.max(clampedStart + 1, maxHour));
      const rows: number[] = [];
      for (let h = clampedStart; h < clampedEnd; h++) {
        rows.push(h);
      }
      return {
        gridStartHour: clampedStart,
        gridEndHour: clampedEnd,
        hourlyRows: rows,
        weekActiveSlotCount: count,
      };
    }, [selectedModules, selectedWeek]);

  const openModuleDetail = (mod: DitModule) => {
    setDetailModuleId(mod.id);
    setEditingSection(null);
    setDetailError("");
  };

  const startEditingDetailSection = (
    section: Exclude<DetailEditSection, null>
  ) => {
    if (!detailModule) return;
    setDetailError("");
    setEditingSection(section);

    if (section === "lecture") {
      const lectureDrafts = detailModule.schedule
        .filter((s) => isLectureOrSeminarType(s.sessionType))
        .map((s, idx) => slotToDetailDraft(s, idx));
      setDetailSlots(
        lectureDrafts.length > 0
          ? lectureDrafts
          : [
              {
                id: `slot-lec-0-${Date.now()}`,
                sessionType: "Vorlesung",
                day: "",
                startTime: "10:00",
                endTime: "12:00",
                room: "",
                selected: true,
                repeatMode: "weekly",
                startDate: "",
                endDate: "",
                specificDatesText: "",
              },
            ]
      );
      return;
    }

    if (section === "exercise") {
      const exerciseDrafts = detailModule.schedule
        .filter((s) => isExerciseOrTutorialType(s.sessionType))
        .map((s, idx) => slotToDetailDraft(s, idx));
      setDetailSlots(exerciseDrafts);
      setDetailExerciseInfo(detailModule.exerciseInfo ?? "");
      return;
    }

    if (section === "exam") {
      setDetailExamType(detailModule.examType);
      setDetailExamDateRoom(detailModule.customExamDateRoom ?? "");
      return;
    }

    setDetailDescription(getLocalizedModuleIntroduction(detailModule, language));
  };

  const handleAddDetailSlot = (defaultType: SessionType) => {
    setDetailError("");
    setDetailSlots((prev) => {
      let nextType: SessionType = defaultType;
      if (isExerciseOrTutorialType(defaultType)) {
        nextType = prev.some((s) => s.sessionType === "Übung")
          ? "Tutorium"
          : "Übung";
      }
      return [
        ...prev,
        {
          id: `slot-${prev.length}-${Date.now()}`,
          sessionType: nextType,
          day: "",
          startTime: isExerciseOrTutorialType(nextType) ? "14:00" : "10:00",
          endTime: isExerciseOrTutorialType(nextType) ? "16:00" : "12:00",
          room: "",
          selected: true,
          repeatMode: "weekly",
          startDate: "",
          endDate: "",
          specificDatesText: "",
        },
      ];
    });
  };

  const handleUpdateDetailSlot = (
    slotId: string,
    patch: Partial<DetailSlotDraft>
  ) => {
    setDetailError("");
    setDetailSlots((prev) =>
      prev.map((slot) => (slot.id === slotId ? { ...slot, ...patch } : slot))
    );
  };

  const handleRemoveDetailSlot = (slotId: string) => {
    setDetailError("");
    setDetailSlots((prev) => prev.filter((slot) => slot.id !== slotId));
  };

  const handleSaveDetailSection = (
    section: Exclude<DetailEditSection, null>
  ) => {
    if (!detailModule) return;

    if (section === "exam") {
      onUpdateModule(detailModule.id, {
        examType:
          detailExamType.trim() || "Nach Modulhandbuch / Dozentenangabe",
        customExamDateRoom: detailExamDateRoom.trim() || undefined,
      });
      setEditingSection(null);
      return;
    }

    if (section === "intro") {
      const trimmedDescription = detailDescription.trim();
      const defaultLocalizedIntro = getLocalizedModuleIntroduction(
        { ...detailModule, description: undefined },
        language
      );
      onUpdateModule(detailModule.id, {
        description:
          trimmedDescription && trimmedDescription !== defaultLocalizedIntro
            ? trimmedDescription
            : undefined,
      });
      setEditingSection(null);
      return;
    }

    const parsedEditedSlots: ScheduleSlot[] = [];
    for (const draft of detailSlots) {
      if (!draft.day) {
        if (detailSlots.length > 1 || (section === "exercise" && !detailExerciseInfo.trim())) {
          setDetailError(
            t.detailModal.errMissingWeekday(
              c.sessionTypes[draft.sessionType] ?? draft.sessionType
            )
          );
          return;
        }
        continue;
      }
      const startMin = parseTimeToMinutes(draft.startTime);
      const endMin = parseTimeToMinutes(draft.endTime);
      if (startMin === null || endMin === null || endMin <= startMin) {
        setDetailError(
          t.detailModal.errInvalidSlotTime(
            c.sessionTypes[draft.sessionType] ?? draft.sessionType,
            c.weekdays[draft.day]
          )
        );
        return;
      }
      const slotItem: ScheduleSlot = {
        id: draft.id,
        day: draft.day,
        startHour: minutesToDecimalHour(startMin),
        endHour: minutesToDecimalHour(endMin),
        startTime: draft.startTime,
        endTime: draft.endTime,
        room: draft.room.trim() || "Raum fehlt",
        sessionType: draft.sessionType,
        selected: draft.selected,
      };
      if (draft.repeatMode === "range") {
        if (draft.startDate && ISO_DATE_RE.test(draft.startDate)) {
          slotItem.startDate = draft.startDate;
        }
        if (draft.endDate && ISO_DATE_RE.test(draft.endDate)) {
          slotItem.endDate = draft.endDate;
        }
        if (draft.excludedDates && draft.excludedDates.length > 0) {
          slotItem.excludedDates = draft.excludedDates;
        }
      } else if (draft.repeatMode === "dates") {
        const parsedDates = parseSpecificDatesInput(draft.specificDatesText);
        if (parsedDates.length > 0) {
          slotItem.specificDates = parsedDates;
        }
      }
      parsedEditedSlots.push(slotItem);
    }

    const otherLectureSlots =
      section === "lecture"
        ? parsedEditedSlots
        : detailModule.schedule.filter((s) =>
            isLectureOrSeminarType(s.sessionType)
          );
    const otherExerciseSlots =
      section === "exercise"
        ? parsedEditedSlots
        : detailModule.schedule.filter((s) =>
            isExerciseOrTutorialType(s.sessionType)
          );
    const otherOtherSlots = detailModule.schedule.filter(
      (s) =>
        !isLectureOrSeminarType(s.sessionType) &&
        !isExerciseOrTutorialType(s.sessionType)
    );

    const nextSchedule = [
      ...otherLectureSlots,
      ...otherExerciseSlots,
      ...otherOtherSlots,
    ];
    const activeSavedSlots = nextSchedule.filter((s) => s.selected !== false);
    const unscheduledRoom = detailSlots
      .map((s) => s.room.trim())
      .find((r) => Boolean(r));

    const nextRealScheduleLabel =
      activeSavedSlots.length > 0
        ? activeSavedSlots
            .map((s) => {
              const typeSuffix =
                activeSavedSlots.length > 1 || s.sessionType !== "Vorlesung"
                  ? ` (${s.sessionType})`
                  : "";
              const dateMeta = s.specificDates?.length
                ? ` [${s.specificDates
                    .map((d) => formatShortDateDE(d))
                    .join(", ")}]`
                : "";
              return `${s.day} ${s.startTime}–${s.endTime}${typeSuffix}${dateMeta} · ${s.room}`;
            })
            .join("; ")
        : nextSchedule.length > 0
        ? "Kein Termin im Stundenplan ausgewählt"
        : unscheduledRoom
        ? `Uhrzeit fehlt · ${unscheduledRoom}`
        : detailModule.schedule.length > 0
        ? undefined
        : detailModule.realScheduleLabel;

    const patch: Partial<DitModule> = {
      schedule: nextSchedule,
      realScheduleLabel: nextRealScheduleLabel,
    };
    if (section === "exercise") {
      patch.exerciseInfo = detailExerciseInfo.trim() || undefined;
    }

    onUpdateModule(detailModule.id, patch);
    setEditingSection(null);
  };

  const handleResetDetailModule = () => {
    if (!detailModule) return;
    onResetModuleOverride(detailModule.id);
    setEditingSection(null);
    setDetailModuleId(null);
  };

  const filteredModules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return availableModules.filter((mod) => {
      if (
        areaFilter !== "Alle" &&
        mod.area !== areaFilter &&
        !mod.secondaryAreas?.includes(areaFilter)
      )
        return false;
      if (languageFilter === "Englisch" && mod.language !== "Englisch")
        return false;
      if (
        languageFilter === "Deutsch" &&
        !mod.language.startsWith("Deutsch")
      )
        return false;
      if (languageFilter === "Sprachbrücke" && !mod.ecampusLanguageMismatch)
        return false;

      if (!q) return true;
      const slotSearchText = mod.schedule
        .map(
          (s) =>
            `${s.day} ${s.startTime ?? ""} ${s.endTime ?? ""} ${s.room} ${s.sessionType}`
        )
        .join(" ")
        .toLowerCase();
      return (
        mod.title.toLowerCase().includes(q) ||
        mod.ecampusTitle.toLowerCase().includes(q) ||
        mod.code.toLowerCase().includes(q) ||
        mod.area.toLowerCase().includes(q) ||
        c.areas[mod.area].toLowerCase().includes(q) ||
        (mod.realScheduleLabel ?? "").toLowerCase().includes(q) ||
        (mod.customExamDateRoom ?? "").toLowerCase().includes(q) ||
        mod.languageNote.toLowerCase().includes(q) ||
        mod.studentTip.toLowerCase().includes(q) ||
        slotSearchText.includes(q)
      );
    });
  }, [availableModules, searchQuery, areaFilter, languageFilter, c.areas]);

  const regularCp = selectedModules
    .filter((m) => m.area !== "Auflagen")
    .reduce((sum, m) => sum + m.cp, 0);
  const makeupCp = selectedModules
    .filter((m) => m.area === "Auflagen")
    .reduce((sum, m) => sum + m.cp, 0);

  const conflicts = detectScheduleConflictsForWeek(
    selectedModules,
    selectedWeek
  );

  const wouldConflict = (candidate: DitModule): boolean => {
    if (selectedModuleIds.includes(candidate.id)) return false;
    return getActiveScheduleSlots(candidate).some((slot) =>
      selectedModules.some((existing) =>
        getActiveScheduleSlots(existing).some((es) => doSlotsOverlap(slot, es))
      )
    );
  };

  const resetCustomForm = () => {
    setCustomCode("");
    setCustomTitle("");
    setCustomCp("6");
    setCustomArea("Profil DITraM");
    setCustomLanguage("Deutsch");
    setCustomSessionType("Vorlesung");
    setCustomDay("");
    setCustomStartTime("10:00");
    setCustomEndTime("12:00");
    setCustomRoom("");
    setCustomExerciseDay("");
    setCustomExerciseStartTime("14:00");
    setCustomExerciseEndTime("16:00");
    setCustomExerciseRoom("");
    setCustomExerciseInfo("");
    setCustomExamType("");
    setCustomExamDateRoom("");
    setCustomDescription("");
    setCustomEditingSection(null);
    setCustomFormError("");
  };

  const handleCreateCustomModule = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = customTitle.trim();
    if (!trimmedTitle) {
      setCustomFormError(t.customForm.errMissingTitle);
      return;
    }

    const schedule: ScheduleSlot[] = [];
    const labelParts: string[] = [];
    const trimmedRoom = customRoom.trim();

    if (customDay) {
      const startMin = parseTimeToMinutes(customStartTime);
      const endMin = parseTimeToMinutes(customEndTime);
      if (startMin === null || endMin === null || endMin <= startMin) {
        setCustomFormError(t.customForm.errInvalidTime);
        return;
      }
      schedule.push({
        id: `custom-slot-${Date.now()}`,
        day: customDay,
        startHour: minutesToDecimalHour(startMin),
        endHour: minutesToDecimalHour(endMin),
        startTime: customStartTime,
        endTime: customEndTime,
        room: trimmedRoom || "Raum fehlt",
        sessionType: customSessionType,
        selected: true,
      });
      const typeSuffix =
        customSessionType !== "Vorlesung" ? ` (${customSessionType})` : "";
      labelParts.push(
        `${customDay} ${customStartTime}–${customEndTime}${typeSuffix} · ${
          trimmedRoom || "Raum fehlt"
        }`
      );
    } else if (trimmedRoom) {
      labelParts.push(`Uhrzeit fehlt · ${trimmedRoom}`);
    }

    if (customExerciseDay) {
      const exStartMin = parseTimeToMinutes(customExerciseStartTime);
      const exEndMin = parseTimeToMinutes(customExerciseEndTime);
      if (exStartMin === null || exEndMin === null || exEndMin <= exStartMin) {
        setCustomFormError(t.customForm.errInvalidTime);
        return;
      }
      const trimmedExRoom = customExerciseRoom.trim();
      schedule.push({
        id: `custom-ex-${Date.now()}`,
        day: customExerciseDay,
        startHour: minutesToDecimalHour(exStartMin),
        endHour: minutesToDecimalHour(exEndMin),
        startTime: customExerciseStartTime,
        endTime: customExerciseEndTime,
        room: trimmedExRoom || "Raum fehlt",
        sessionType: "Übung",
        selected: true,
      });
      labelParts.push(
        `${customExerciseDay} ${customExerciseStartTime}–${customExerciseEndTime} (Übung) · ${
          trimmedExRoom || "Raum fehlt"
        }`
      );
    }

    const realScheduleLabel =
      labelParts.length > 0 ? labelParts.join("; ") : undefined;

    const parsedCp = Math.max(1, Math.min(30, Number(customCp) || 6));
    const trimmedCode = (customCode.trim() || "EIGEN").toUpperCase();
    const trimmedExamType =
      customExamType.trim() || "Nach Modulhandbuch / Dozentenangabe";
    const trimmedExamDateRoom = customExamDateRoom.trim();
    const trimmedExerciseInfo = customExerciseInfo.trim();
    const trimmedDescription = customDescription.trim();

    const newModule: DitModule = {
      id: `custom-${Date.now()}`,
      semester: activeSemester,
      code: trimmedCode,
      title: trimmedTitle,
      ecampusTitle: trimmedTitle,
      cp: parsedCp,
      area: customArea,
      language: customLanguage,
      ecampusLanguageMismatch: false,
      languageNote: `Eigenes Modul (${customLanguage}).`,
      description: trimmedDescription || undefined,
      exerciseInfo: trimmedExerciseInfo || undefined,
      examType: trimmedExamType,
      workload: 3,
      workloadComment: `${parsedCp} ECTS (eigenes Modul).`,
      officialPrerequisite: "Individuell hinzugefügtes Modul",
      studentTip: "Eigenes Modul in deinem Stundenplan.",
      learningGoals: [],
      recommendedFor: ["General"],
      schedule,
      realScheduleLabel,
      customExamDateRoom: trimmedExamDateRoom || undefined,
      isCustom: true,
    };

    onAddCustomModule(newModule);
    resetCustomForm();
    setShowCustomForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Minimal Toolbar: Calendar Week Switcher + ECTS + Quiet Actions */}
      <div className="space-y-2.5 pb-4 border-b border-slate-100">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Calendar Week Selector */}
          <div
            ref={weekDropdownRef}
            className="relative inline-flex flex-wrap items-center gap-1.5"
          >
            <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white overflow-hidden">
              <button
                type="button"
                onClick={() => {
                  if (selectedWeekIdx > 0) {
                    selectWeekMonday(
                      semesterWeeks[selectedWeekIdx - 1].mondayISO
                    );
                  }
                }}
                disabled={selectedWeekIdx <= 0}
                aria-label={t.prevWeekAria}
                title={t.prevWeekAria}
                className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-50 border-e border-slate-200 transition-colors disabled:opacity-35 disabled:pointer-events-none"
              >
                <ChevronLeft className="w-3.5 h-3.5 rtl:rotate-180" />
              </button>

              <button
                type="button"
                onClick={() => setShowWeekMenu((prev) => !prev)}
                aria-haspopup="listbox"
                aria-expanded={showWeekMenu}
                aria-label={t.weekDropdownAria}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 transition-colors"
              >
                <CalendarDays className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span dir="ltr" className="tabular-nums whitespace-nowrap">
                  {selectedWeek.kwLabel} · {selectedWeek.rangeShortLabel}
                </span>
                {selectedWeek.mondayISO === currentWeekMonday && (
                  <span className="text-[11px] font-medium text-teal-700 whitespace-nowrap">
                    · {t.currentWeekBadge}
                  </span>
                )}
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                    showWeekMenu ? "rotate-180" : ""
                  }`}
                />
              </button>

              <button
                type="button"
                onClick={() => {
                  if (selectedWeekIdx < semesterWeeks.length - 1) {
                    selectWeekMonday(
                      semesterWeeks[selectedWeekIdx + 1].mondayISO
                    );
                  }
                }}
                disabled={selectedWeekIdx >= semesterWeeks.length - 1}
                aria-label={t.nextWeekAria}
                title={t.nextWeekAria}
                className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-50 border-s border-slate-200 transition-colors disabled:opacity-35 disabled:pointer-events-none"
              >
                <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
              </button>
            </div>

            {selectedWeek.mondayISO !== currentWeekMonday && (
              <button
                type="button"
                onClick={() => selectWeekMonday(currentWeekMonday)}
                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-teal-800 hover:text-teal-950 hover:underline underline-offset-2 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{t.jumpToCurrentWeek}</span>
              </button>
            )}

            {showWeekMenu && (
              <div
                role="listbox"
                aria-label={t.weekDropdownAria}
                className="absolute top-full start-0 mt-1.5 z-30 w-72 max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg p-1.5 space-y-0.5"
              >
                {semesterWeeks.map((week) => {
                  const isSelected = week.mondayISO === selectedWeek.mondayISO;
                  const isCurrent = week.mondayISO === currentWeekMonday;
                  return (
                    <button
                      key={week.mondayISO}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => selectWeekMonday(week.mondayISO)}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs rounded-lg text-start transition-colors ${
                        isSelected
                          ? "bg-teal-700 text-white font-medium"
                          : "text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                      }`}
                    >
                      <span dir="ltr" className="tabular-nums font-medium">
                        {week.kwLabel} · {week.rangeShortLabel}
                      </span>
                      {isCurrent && (
                        <span
                          className={`text-[11px] font-medium shrink-0 ${
                            isSelected ? "text-teal-100" : "text-teal-700"
                          }`}
                        >
                          {t.currentWeekBadge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Status & Quiet Actions */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {conflicts.length > 0 && (
              <>
                <span className="inline-flex items-center gap-1 text-red-600 font-medium">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {conflicts.length}{" "}
                    {conflicts.length === 1
                      ? t.conflictSingular
                      : t.conflictPlural}
                  </span>
                </span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
              </>
            )}

            <span
              dir="ltr"
              className="font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap"
            >
              {regularCp} / {targetEcts} ECTS
            </span>

            {makeupCp > 0 && (
              <span
                dir="ltr"
                className="text-[#ff8000] font-medium tabular-nums whitespace-nowrap"
              >
                {t.makeupAddOn(makeupCp)}
              </span>
            )}

            {onOpenProfileModal && (
              <>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <button
                  type="button"
                  onClick={onOpenProfileModal}
                  className="text-xs font-medium text-teal-800 hover:text-teal-950 hover:underline underline-offset-2 transition-colors whitespace-nowrap"
                >
                  {profileDisplay
                    ? `${profileDisplay.masterOpt.shortLabel} · ${t.adjustProfile}`
                    : t.adjustProfile}
                </button>
              </>
            )}

            <div className="flex items-center gap-1.5 ms-1">
              <button
                type="button"
                onClick={() =>
                  exportTimetablePdf({
                    activeSemester,
                    selectedModules,
                    userProfile,
                    language,
                    selectedWeek,
                  })
                }
                disabled={selectedModules.length === 0}
                title={
                  selectedModules.length === 0
                    ? t.savePdfDisabledTitle
                    : t.savePdfTitle
                }
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 hover:border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 disabled:pointer-events-none"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>{t.savePdf}</span>
              </button>

              <button
                type="button"
                onClick={onClearSchedule}
                disabled={selectedModuleIds.length === 0}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-500 hover:text-slate-900 bg-white border border-slate-200 hover:border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 disabled:pointer-events-none"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{t.clear}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Weekly Timetable Grid (Mo–Fr) */}
      <div className="space-y-3">
        {selectedModules.length === 0 ? (
          <div className="py-10 px-4 text-center">
            <p className="text-sm text-slate-400">{t.emptyGridTitle}</p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="overflow-x-auto border border-slate-200 rounded-xl bg-white">
              <div className="min-w-[640px]">
                {/* Header */}
                <div className="flex bg-white border-b border-slate-200">
                  <div className="w-14 shrink-0 px-2.5 py-2.5 text-start text-xs font-medium text-slate-400">
                    {t.gridTimeCol}
                  </div>
                  <div className="flex-1 min-w-0 grid grid-cols-5">
                    {WEEKDAYS.map((day) => {
                      const dayDateISO = selectedWeek.dayDates[day];
                      const isToday = dayDateISO === todayISO;
                      return (
                        <div
                          key={day}
                          className={`px-2.5 py-2.5 text-start text-xs border-s border-slate-100 ${
                            isToday
                              ? "text-teal-800 font-semibold bg-teal-50/40"
                              : "text-slate-700 font-medium"
                          }`}
                        >
                          <span>{c.weekdays[day]}</span>{" "}
                          <span
                            dir="ltr"
                            className={`font-mono text-[11px] tabular-nums ${
                              isToday ? "text-teal-700" : "text-slate-400"
                            }`}
                          >
                            {formatShortDateDE(dayDateISO)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Proportional Hourly Body */}
                <div className="flex">
                  {/* Left Hourly Time Gutter */}
                  <div className="w-14 shrink-0 bg-white flex flex-col">
                    {hourlyRows.map((hour) => (
                      <div
                        key={hour}
                        style={{ height: `${HOUR_ROW_HEIGHT}px` }}
                        className="px-2.5 pt-1.5 text-[11px] font-mono text-slate-400 tabular-nums border-b border-slate-100 last:border-b-0"
                      >
                        <div dir="ltr" className="leading-tight">
                          {String(hour).padStart(2, "0")}:00
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Weekday Columns */}
                  <div className="flex-1 min-w-0 grid grid-cols-5">
                    {WEEKDAYS.map((day) => {
                      const rawEntries: DayEntry[] = selectedModules.flatMap(
                        (mod) =>
                          getActiveScheduleSlotsForWeek(mod, selectedWeek)
                            .filter((s) => s.day === day)
                            .map((slot) => {
                              const range = getSlotTimeRange(slot);
                              const hasConflict = selectedModules.some(
                                (other) =>
                                  other.id !== mod.id &&
                                  getActiveScheduleSlotsForWeek(
                                    other,
                                    selectedWeek
                                  ).some((otherSlot) =>
                                    doSlotsOverlap(slot, otherSlot)
                                  )
                              );
                              return { mod, slot, range, hasConflict };
                            })
                      );
                      const positionedEntries = layoutDayEntries(rawEntries);
                      const gridStartMin = gridStartHour * 60;
                      const gridEndMin = gridEndHour * 60;

                      return (
                        <div
                          key={day}
                          style={{
                            height: `${hourlyRows.length * HOUR_ROW_HEIGHT}px`,
                          }}
                          className="relative border-s border-slate-100"
                        >
                          {/* Hourly Grid Lines & Conflict Row Highlighting */}
                          {hourlyRows.map((hour) => {
                            const hourStartMin = hour * 60;
                            const hourEndMin = (hour + 1) * 60;
                            const hourHasConflict = positionedEntries.some(
                              (entry) =>
                                entry.hasConflict &&
                                entry.range.startMin < hourEndMin &&
                                entry.range.endMin > hourStartMin
                            );
                            return (
                              <div
                                key={`${day}-bg-${hour}`}
                                aria-hidden="true"
                                style={{ height: `${HOUR_ROW_HEIGHT}px` }}
                                className={`border-b border-slate-100 last:border-b-0 pointer-events-none ${
                                  hourHasConflict ? "bg-red-50/60" : ""
                                }`}
                              />
                            );
                          })}

                          {/* Positioned Slot Blocks */}
                          {positionedEntries.map((entry, idx) => {
                            const { mod, slot, range, hasConflict } = entry;
                            const theme = getModuleColorTheme(mod);
                            const sessionLabel =
                              c.sessionTypes[slot.sessionType] ??
                              slot.sessionType;
                            const roomLabel =
                              slot.room === "Raum fehlt"
                                ? c.noRoom
                                : slot.room;
                            const clampedStart = Math.max(
                              gridStartMin,
                              range.startMin
                            );
                            const clampedEnd = Math.min(
                              gridEndMin,
                              range.endMin
                            );
                            const durationMin = Math.max(
                              15,
                              range.endMin - range.startMin
                            );
                            const topPx =
                              ((clampedStart - gridStartMin) / 60) *
                                HOUR_ROW_HEIGHT +
                              2;
                            const heightPx = Math.max(
                              48,
                              ((clampedEnd - clampedStart) / 60) *
                                HOUR_ROW_HEIGHT -
                                4
                            );
                            const widthPct = 100 / entry.colCount;
                            const startPct = entry.colIdx * widthPct;

                            return (
                              <div
                                key={`${mod.id}-${slot.id ?? idx}-${slot.day}-${range.startStr}`}
                                role="button"
                                tabIndex={0}
                                onClick={() => openModuleDetail(mod)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter" || e.key === " ") {
                                    e.preventDefault();
                                    openModuleDetail(mod);
                                  }
                                }}
                                title={t.editSlotTitle(mod.title, sessionLabel)}
                                style={{
                                  top: `${topPx}px`,
                                  height: `${heightPx}px`,
                                  insetInlineStart: `calc(${startPct}% + 3px)`,
                                  width: `calc(${widthPct}% - 6px)`,
                                }}
                                className={`absolute z-10 overflow-hidden flex flex-col justify-between rounded-md px-2 py-1 border text-xs cursor-pointer transition-colors ${
                                  hasConflict
                                    ? "bg-white/95 border-red-400 text-red-950 ring-1 ring-red-200"
                                    : theme.gridSlotClass
                                }`}
                              >
                                <div className="min-w-0">
                                  <div className="flex items-center justify-between gap-1">
                                    <span
                                      dir="ltr"
                                      className={`font-mono text-[10.5px] font-semibold truncate ${
                                        hasConflict
                                          ? "text-red-700"
                                          : theme.textClass
                                      }`}
                                    >
                                      {mod.code}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onToggleModule(mod.id);
                                      }}
                                      title={t.removeModuleTitle(mod.title)}
                                      className="text-slate-400 hover:text-red-600 rounded transition-colors shrink-0"
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  </div>

                                  <div
                                    className={`font-medium text-[11px] leading-tight mt-0.5 ${
                                      durationMin >= 110
                                        ? "line-clamp-2"
                                        : "truncate"
                                    }`}
                                  >
                                    {mod.title}
                                  </div>
                                </div>

                                <div
                                  className={`text-[10px] leading-tight tabular-nums ${
                                    hasConflict
                                      ? "text-red-700"
                                      : "text-slate-500"
                                  } ${
                                    durationMin >= 110
                                      ? "line-clamp-2"
                                      : "truncate"
                                  }`}
                                >
                                  <span
                                    dir="ltr"
                                    className="inline-block font-medium text-slate-700"
                                  >
                                    {range.startStr}–{range.endStr}
                                  </span>{" "}
                                  · {roomLabel}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {weekActiveSlotCount === 0 && (
              <p className="text-xs text-amber-800 px-1">
                {t.noSessionsInWeekTitle(
                  selectedWeek.kwLabel,
                  selectedWeek.rangeShortLabel
                )}
              </p>
            )}

            {selectedModules.length > 0 && (
              <div className="divide-y divide-slate-100 border-t border-slate-100 text-xs">
                {selectedModules.map((mod) => {
                  const theme = getModuleColorTheme(mod);
                  const timeSummary = formatCatalogScheduleForWeek(
                    mod,
                    selectedWeek,
                    language
                  );
                  const hasWeekSession =
                    getActiveScheduleSlotsForWeek(mod, selectedWeek).length > 0;
                  return (
                    <div
                      key={mod.id}
                      onClick={() => openModuleDetail(mod)}
                      className="flex items-center justify-between gap-3 px-1 py-2.5 hover:bg-slate-50/70 cursor-pointer transition-colors"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-baseline gap-2 min-w-0">
                          <span
                            aria-hidden="true"
                            className={`w-2 h-2 rounded-[2px] shrink-0 self-center ${theme.swatchClass}`}
                          />
                          <span
                            dir="ltr"
                            className={`font-mono font-semibold shrink-0 ${theme.textClass}`}
                          >
                            {mod.code}
                          </span>
                          <span className="font-medium text-slate-900 truncate">
                            {mod.title}
                          </span>
                          <span
                            dir="ltr"
                            className="font-mono text-[11px] text-slate-400 shrink-0 tabular-nums"
                          >
                            {mod.cp} ECTS
                          </span>
                        </div>
                        <div
                          className={`text-[11px] truncate mt-0.5 tabular-nums ${
                            mod.schedule.length > 0 && !hasWeekSession
                              ? "text-amber-700 font-medium"
                              : "text-slate-500"
                          }`}
                        >
                          {mod.schedule.length > 0 && !hasWeekSession
                            ? t.moduleNoSessionInWeek(selectedWeek.kwLabel)
                            : timeSummary}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleModule(mod.id);
                        }}
                        title={t.removeModuleTitle(mod.title)}
                        className="p-1 text-slate-400 hover:text-red-600 transition-colors shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Course Selection Catalog */}
      <div className="pt-5 border-t border-slate-100 space-y-3.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900">
            {t.catalogHeading(semesterInfo.shortLabel)}
          </h3>
          <span className="text-xs text-slate-400 tabular-nums">
            {t.catalogModuleCount(
              filteredModules.length,
              availableModules.length
            )}
          </span>
        </div>

        {/* Search & Language Filter Row */}
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full ps-9 pe-3 py-1.5 text-sm bg-slate-50/70 focus:bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none transition-colors"
            />
          </div>

          <select
            aria-label={t.languageFilterAria}
            value={languageFilter}
            onChange={(e) =>
              setLanguageFilter(e.target.value as LanguageFilter)
            }
            className="px-3 py-1.5 text-xs font-medium bg-slate-50/70 focus:bg-white border border-slate-200 rounded-lg text-slate-700 focus:border-teal-700 focus:outline-none transition-colors"
          >
            <option value="Alle">{t.languageFilterOptions.all}</option>
            <option value="Englisch">{t.languageFilterOptions.english}</option>
            <option value="Deutsch">{t.languageFilterOptions.german}</option>
            <option value="Sprachbrücke">
              {t.languageFilterOptions.bridge}
            </option>
          </select>
        </div>

        {/* Area Filter Tabs + Custom Module Trigger */}
        <div className="flex flex-wrap items-center gap-1.5">
          {AREA_FILTER_OPTIONS.map((opt) => {
            const swatches = getAreaSwatchClasses(opt.value);
            const isActive = areaFilter === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setAreaFilter(opt.value)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  isActive
                    ? "bg-teal-700 text-white"
                    : "bg-slate-100/75 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                {swatches.length > 0 && (
                  <span
                    aria-hidden="true"
                    className={`inline-flex overflow-hidden rounded-[2px] shrink-0 ${
                      isActive ? "ring-1 ring-white/80" : ""
                    }`}
                  >
                    {swatches.map((swatch, idx) => (
                      <span
                        key={idx}
                        className={`${
                          swatches.length > 1 ? "w-1.5" : "w-2.5"
                        } h-2.5 ${swatch}`}
                      />
                    ))}
                  </span>
                )}
                <span>{c.areaFilters[opt.value]}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => {
              resetCustomForm();
              setShowCustomForm(true);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border border-slate-200 bg-white text-teal-800 hover:border-teal-700 transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t.addCustomModule}</span>
          </button>
        </div>

        {/* Clean Unboxed Module List (Click row for Detail Pop-up) */}
        {filteredModules.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm text-slate-500">{t.noModulesFound}</p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setAreaFilter("Alle");
                setLanguageFilter("Alle");
              }}
              className="mt-2 px-3 py-1.5 text-xs font-medium text-teal-800 hover:text-teal-950 hover:underline underline-offset-2 transition-colors"
            >
              {t.resetFilters}
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 border-t border-slate-100">
            {filteredModules.map((mod) => {
              const isSelected = selectedModuleIds.includes(mod.id);
              const conflict = wouldConflict(mod);
              const timeSummary = formatCatalogScheduleForWeek(
                mod,
                selectedWeek,
                language
              );
              const theme = getModuleColorTheme(mod);

              return (
                <div
                  key={mod.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => openModuleDetail(mod)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      openModuleDetail(mod);
                    }
                  }}
                  aria-label={t.moduleAriaLabel(mod.code, mod.title)}
                  className={`flex items-center justify-between gap-3 px-1.5 sm:px-2 py-3.5 cursor-pointer transition-colors ${
                    isSelected
                      ? "bg-teal-50/35 hover:bg-teal-50/60"
                      : "hover:bg-slate-50/70"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span
                        aria-hidden="true"
                        className={`w-2 h-2 rounded-[2px] shrink-0 self-center ${theme.swatchClass}`}
                      />
                      <span
                        dir="ltr"
                        className={`font-mono text-xs font-semibold shrink-0 ${theme.textClass}`}
                      >
                        {mod.code}
                      </span>
                      <span
                        className={`text-sm font-medium ${
                          mod.isDiscontinued
                            ? "text-slate-400 line-through decoration-red-400"
                            : "text-slate-900"
                        }`}
                      >
                        {mod.title}
                      </span>
                      <span
                        dir="ltr"
                        className="font-mono text-xs text-slate-400 tabular-nums shrink-0"
                      >
                        {mod.cp} ECTS
                      </span>
                      {mod.isDiscontinued && (
                        <span className="text-xs font-medium text-red-600 shrink-0">
                          · {t.discontinuedBadge}
                        </span>
                      )}
                      {!mod.isDiscontinued && conflict && (
                        <span className="text-xs font-medium text-[#ff8000] shrink-0">
                          · {t.conflictBadge}
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-slate-500 truncate mt-0.5 tabular-nums">
                      {timeSummary}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {mod.isCustom && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteCustomModule(mod.id);
                        }}
                        title={t.deleteCustomTitle(mod.title)}
                        className="inline-flex items-center justify-center p-1.5 text-slate-400 hover:text-red-600 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleModule(mod.id);
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                        isSelected
                          ? "bg-teal-700 text-white border-teal-700 hover:bg-teal-800"
                          : "bg-white text-slate-700 border-slate-200 hover:border-teal-700 hover:text-teal-800"
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>{t.selectedBtn}</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          <span>{t.addBtn}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Simplified Module Detail & Inline Section Edit Pop-up Modal */}
      {detailModule && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="module-detail-title"
          onClick={() => setDetailModuleId(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          {(() => {
            const theme = getModuleColorTheme(detailModule);
            const hasOverride = Boolean(moduleOverrides[detailModule.id]);
            const lectureSlots = detailModule.schedule.filter((s) =>
              isLectureOrSeminarType(s.sessionType)
            );
            const exerciseSlots = detailModule.schedule.filter((s) =>
              isExerciseOrTutorialType(s.sessionType)
            );

            const formatFullSlotMeta = (slot: ScheduleSlot): string => {
              if (slot.specificDates && slot.specificDates.length > 0) {
                return [...slot.specificDates]
                  .sort()
                  .map((d) => formatShortDateDE(d, true))
                  .join(", ");
              }
              if (slot.startDate && slot.endDate) {
                return `${formatShortDateDE(slot.startDate)}–${formatShortDateDE(
                  slot.endDate,
                  true
                )}`;
              }
              if (slot.startDate) {
                return `${formatShortDateDE(slot.startDate, true)}–`;
              }
              if (slot.endDate) {
                return `–${formatShortDateDE(slot.endDate, true)}`;
              }
              return t.detailModal.weeklyLabel;
            };

            const renderSlotEditorList = (
              allowedTypes: Array<SessionType>
            ) => (
              <div className="space-y-2.5 pt-2">
                {detailError && (
                  <p className="text-xs font-medium text-red-700">
                    {detailError}
                  </p>
                )}

                {detailSlots.map((slot, idx) => (
                  <div
                    key={slot.id}
                    className={`rounded-lg border p-3 space-y-2.5 ${
                      slot.selected
                        ? "border-slate-200 bg-slate-50/70"
                        : "border-slate-200/80 bg-slate-100/60 opacity-85"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <select
                        aria-label={t.detailModal.sessionTypeAria(idx + 1)}
                        value={slot.sessionType}
                        onChange={(e) =>
                          handleUpdateDetailSlot(slot.id, {
                            sessionType: e.target.value as SessionType,
                          })
                        }
                        className="px-2 py-1 text-xs font-semibold bg-white border border-slate-300 rounded-md text-slate-800 focus:border-teal-700 focus:outline-none"
                      >
                        {allowedTypes.map((typeOption) => (
                          <option key={typeOption} value={typeOption}>
                            {c.sessionTypes[typeOption]}
                          </option>
                        ))}
                        {!allowedTypes.includes(slot.sessionType) && (
                          <option value={slot.sessionType}>
                            {c.sessionTypes[slot.sessionType] ??
                              slot.sessionType}
                          </option>
                        )}
                      </select>

                      <div className="flex items-center gap-2.5">
                        <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-700 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={slot.selected}
                            onChange={(e) =>
                              handleUpdateDetailSlot(slot.id, {
                                selected: e.target.checked,
                              })
                            }
                            className="rounded border-slate-300 text-teal-700 focus:ring-teal-700"
                          />
                          <span>{t.detailModal.inTimetableLabel}</span>
                        </label>

                        <button
                          type="button"
                          onClick={() => handleRemoveDetailSlot(slot.id)}
                          title={t.detailModal.removeSlotTitle}
                          className="p-1 text-slate-400 hover:text-red-600 rounded transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-12 gap-2">
                      <div className="col-span-2 sm:col-span-3">
                        <label
                          htmlFor={`detail-day-${slot.id}`}
                          className="block text-[11px] font-medium text-slate-700 mb-1"
                        >
                          {t.detailModal.weekdayLabel}
                        </label>
                        <select
                          id={`detail-day-${slot.id}`}
                          value={slot.day}
                          onChange={(e) =>
                            handleUpdateDetailSlot(slot.id, {
                              day: e.target.value as "" | Weekday,
                            })
                          }
                          className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:border-teal-700 focus:outline-none"
                        >
                          <option value="">
                            {t.customForm.noDayOption}
                          </option>
                          {WEEKDAYS.map((d) => (
                            <option key={d} value={d}>
                              {c.weekdays[d]}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="col-span-1 sm:col-span-3">
                        <label
                          htmlFor={`detail-start-${slot.id}`}
                          className="block text-[11px] font-medium text-slate-700 mb-1"
                        >
                          {t.detailModal.startLabel}
                        </label>
                        <input
                          id={`detail-start-${slot.id}`}
                          type="time"
                          value={slot.startTime}
                          onChange={(e) =>
                            handleUpdateDetailSlot(slot.id, {
                              startTime: e.target.value,
                            })
                          }
                          className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:border-teal-700 focus:outline-none tabular-nums"
                        />
                      </div>

                      <div className="col-span-1 sm:col-span-3">
                        <label
                          htmlFor={`detail-end-${slot.id}`}
                          className="block text-[11px] font-medium text-slate-700 mb-1"
                        >
                          {t.detailModal.endLabel}
                        </label>
                        <input
                          id={`detail-end-${slot.id}`}
                          type="time"
                          value={slot.endTime}
                          onChange={(e) =>
                            handleUpdateDetailSlot(slot.id, {
                              endTime: e.target.value,
                            })
                          }
                          className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:border-teal-700 focus:outline-none tabular-nums"
                        />
                      </div>

                      <div className="col-span-2 sm:col-span-3">
                        <label
                          htmlFor={`detail-room-${slot.id}`}
                          className="block text-[11px] font-medium text-slate-700 mb-1"
                        >
                          {t.detailModal.roomLabel}
                        </label>
                        <input
                          id={`detail-room-${slot.id}`}
                          type="text"
                          value={slot.room}
                          onChange={(e) =>
                            handleUpdateDetailSlot(slot.id, {
                              room: e.target.value,
                            })
                          }
                          placeholder={t.detailModal.roomPlaceholder}
                          className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:border-teal-700 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1.5 border-t border-slate-200/70">
                      <div className="sm:col-span-5">
                        <label
                          htmlFor={`detail-repeat-${slot.id}`}
                          className="block text-[11px] font-medium text-slate-700 mb-1"
                        >
                          {t.detailModal.repeatModeLabel}
                        </label>
                        <select
                          id={`detail-repeat-${slot.id}`}
                          value={slot.repeatMode}
                          onChange={(e) =>
                            handleUpdateDetailSlot(slot.id, {
                              repeatMode: e.target.value as SlotRepeatMode,
                            })
                          }
                          className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:border-teal-700 focus:outline-none"
                        >
                          <option value="weekly">
                            {t.detailModal.repeatWeeklyOption}
                          </option>
                          <option value="range">
                            {t.detailModal.repeatRangeOption}
                          </option>
                          <option value="dates">
                            {t.detailModal.repeatDatesOption}
                          </option>
                        </select>
                      </div>

                      {slot.repeatMode === "range" && (
                        <>
                          <div className="sm:col-span-3">
                            <label
                              htmlFor={`detail-start-date-${slot.id}`}
                              className="block text-[11px] font-medium text-slate-700 mb-1"
                            >
                              {t.detailModal.repeatStartDateLabel}
                            </label>
                            <input
                              id={`detail-start-date-${slot.id}`}
                              type="date"
                              dir="ltr"
                              value={slot.startDate}
                              onChange={(e) =>
                                handleUpdateDetailSlot(slot.id, {
                                  startDate: e.target.value,
                                })
                              }
                              className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:border-teal-700 focus:outline-none tabular-nums"
                            />
                          </div>
                          <div className="sm:col-span-4">
                            <label
                              htmlFor={`detail-end-date-${slot.id}`}
                              className="block text-[11px] font-medium text-slate-700 mb-1"
                            >
                              {t.detailModal.repeatEndDateLabel}
                            </label>
                            <input
                              id={`detail-end-date-${slot.id}`}
                              type="date"
                              dir="ltr"
                              value={slot.endDate}
                              onChange={(e) =>
                                handleUpdateDetailSlot(slot.id, {
                                  endDate: e.target.value,
                                })
                              }
                              className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:border-teal-700 focus:outline-none tabular-nums"
                            />
                          </div>
                        </>
                      )}

                      {slot.repeatMode === "dates" && (
                        <div className="sm:col-span-7">
                          <label
                            htmlFor={`detail-dates-${slot.id}`}
                            className="block text-[11px] font-medium text-slate-700 mb-1"
                          >
                            {t.detailModal.repeatDatesLabel}
                          </label>
                          <input
                            id={`detail-dates-${slot.id}`}
                            type="text"
                            dir="ltr"
                            value={slot.specificDatesText}
                            onChange={(e) =>
                              handleUpdateDetailSlot(slot.id, {
                                specificDatesText: e.target.value,
                              })
                            }
                            placeholder={t.detailModal.repeatDatesPlaceholder}
                            className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:border-teal-700 focus:outline-none tabular-nums"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            );

            return (
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-xl bg-white border border-slate-200 shadow-xl overflow-hidden"
              >
                {/* Clean Header */}
                <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-slate-200 bg-slate-50/50">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs">
                      <span
                        dir="ltr"
                        className={`font-mono font-bold ${theme.textClass}`}
                      >
                        {detailModule.code}
                      </span>
                      <span className="text-slate-300">·</span>
                      <span
                        dir="ltr"
                        className="font-mono font-medium text-slate-600 tabular-nums"
                      >
                        {detailModule.cp} ECTS
                      </span>
                    </div>
                    <h2
                      id="module-detail-title"
                      className="text-base font-bold text-slate-900 mt-0.5 leading-snug"
                    >
                      {detailModule.title}
                    </h2>
                    {detailModule.isDiscontinued && (
                      <p className="text-xs font-medium text-red-700 mt-1">
                        {t.detailModal.discontinuedHeading}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setDetailModuleId(null)}
                    aria-label={t.detailModal.closeAria}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 transition-colors shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Simplified 4-Section Body */}
                <div className="flex-1 overflow-y-auto px-5 divide-y divide-slate-200">
                  {/* 1. Vorlesungs- & Seminartermine */}
                  <section className="py-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-[13px] font-semibold text-teal-900">
                        {t.detailModal.lectureSectionHeading}
                      </h3>
                      {editingSection !== "lecture" && (
                        <button
                          type="button"
                          onClick={() => startEditingDetailSection("lecture")}
                          title={t.detailModal.editBtn}
                          aria-label={`${t.detailModal.lectureSectionHeading}: ${t.detailModal.editBtn}`}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-600 hover:text-teal-800 hover:bg-slate-100 rounded-md transition-colors shrink-0"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>{t.detailModal.editBtn}</span>
                        </button>
                      )}
                    </div>

                    {editingSection === "lecture" ? (
                      <div className="space-y-3">
                        {renderSlotEditorList(["Vorlesung", "Seminar"])}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleAddDetailSlot("Vorlesung")}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg transition-colors"
                          >
                            <Plus className="w-3 h-3" />
                            <span>{t.detailModal.addLectureSlotBtn}</span>
                          </button>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingSection(null);
                                setDetailError("");
                              }}
                              className="px-2.5 py-1 text-xs font-medium text-slate-600 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors"
                            >
                              {t.cancel}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleSaveDetailSection("lecture")
                              }
                              className="inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>{t.detailModal.saveChangesBtn}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : lectureSlots.length > 0 ? (
                      <ul className="space-y-2 text-xs">
                        {lectureSlots.map((slot, idx) => {
                          const { startStr, endStr, startMin, endMin } =
                            getSlotTimeRange(slot);
                          const timeStr =
                            endMin > startMin
                              ? `${startStr}–${endStr}`
                              : c.noTime;
                          const roomLabel =
                            slot.room === "Raum fehlt" ? c.noRoom : slot.room;
                          const dateMeta = formatFullSlotMeta(slot);
                          return (
                            <li
                              key={slot.id ?? `lec-${idx}`}
                              className="text-slate-700 leading-relaxed"
                            >
                              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                                <span className="font-medium text-slate-900 tabular-nums">
                                  {c.weekdays[slot.day]} · {timeStr}
                                </span>
                                <span className="text-slate-500">
                                  {c.sessionTypes[slot.sessionType] ??
                                    slot.sessionType}
                                </span>
                                {slot.selected === false && (
                                  <span className="text-slate-400">
                                    ({t.detailModal.hiddenFromGridLabel})
                                  </span>
                                )}
                              </div>
                              <div className="text-slate-600 tabular-nums">
                                {roomLabel} · {dateMeta}
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    ) : (
                      <ul className="space-y-1 text-xs text-slate-600 leading-relaxed">
                        {(detailModule.realScheduleLabel
                          ? formatReadableLines(
                              translateScheduleLabel(
                                detailModule.realScheduleLabel,
                                language
                              ),
                              55
                            )
                          : [t.detailModal.noLectureSlots]
                        ).map((line, i) => (
                          <li key={i}>{line}</li>
                        ))}
                      </ul>
                    )}
                  </section>

                  {/* 2. Übung & Tutorium */}
                  <section className="py-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-[13px] font-semibold text-teal-900">
                        {t.detailModal.exerciseSectionHeading}
                      </h3>
                      {editingSection !== "exercise" && (
                        <button
                          type="button"
                          onClick={() => startEditingDetailSection("exercise")}
                          title={t.detailModal.editBtn}
                          aria-label={`${t.detailModal.exerciseSectionHeading}: ${t.detailModal.editBtn}`}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-600 hover:text-teal-800 hover:bg-slate-100 rounded-md transition-colors shrink-0"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>{t.detailModal.editBtn}</span>
                        </button>
                      )}
                    </div>

                    {editingSection === "exercise" ? (
                      <div className="space-y-3">
                        {detailSlots.length > 0 &&
                          renderSlotEditorList(["Übung", "Tutorium"])}

                        <div>
                          <label
                            htmlFor="detail-exercise-info"
                            className="block text-[11px] font-medium text-slate-700 mb-1"
                          >
                            {t.detailModal.exerciseNotesLabel}
                          </label>
                          <textarea
                            id="detail-exercise-info"
                            rows={2}
                            value={detailExerciseInfo}
                            onChange={(e) =>
                              setDetailExerciseInfo(e.target.value)
                            }
                            placeholder={t.detailModal.exerciseNotesPlaceholder}
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:border-teal-700 focus:outline-none resize-y"
                          />
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => handleAddDetailSlot("Übung")}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg transition-colors"
                          >
                            <Plus className="w-3 h-3" />
                            <span>{t.detailModal.addSlotBtn}</span>
                          </button>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingSection(null);
                                setDetailError("");
                              }}
                              className="px-2.5 py-1 text-xs font-medium text-slate-600 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors"
                            >
                              {t.cancel}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleSaveDetailSection("exercise")
                              }
                              className="inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>{t.detailModal.saveChangesBtn}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : exerciseSlots.length > 0 ||
                      detailModule.exerciseInfo ? (
                      <div className="space-y-2 text-xs">
                        {exerciseSlots.length > 0 && (
                          <ul className="space-y-2">
                            {exerciseSlots.map((slot, idx) => {
                              const { startStr, endStr, startMin, endMin } =
                                getSlotTimeRange(slot);
                              const timeStr =
                                endMin > startMin
                                  ? `${startStr}–${endStr}`
                                  : c.noTime;
                              const roomLabel =
                                slot.room === "Raum fehlt"
                                  ? c.noRoom
                                  : slot.room;
                              const dateMeta = formatFullSlotMeta(slot);
                              return (
                                <li
                                  key={slot.id ?? `ex-${idx}`}
                                  className="text-slate-700 leading-relaxed"
                                >
                                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                                    <span className="font-medium text-slate-900 tabular-nums">
                                      {c.weekdays[slot.day]} · {timeStr}
                                    </span>
                                    <span className="text-slate-500">
                                      {c.sessionTypes[slot.sessionType] ??
                                        slot.sessionType}
                                    </span>
                                    {slot.selected === false && (
                                      <span className="text-slate-400">
                                        ({t.detailModal.hiddenFromGridLabel})
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-slate-600 tabular-nums">
                                    {roomLabel} · {dateMeta}
                                  </div>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                        {detailModule.exerciseInfo && (
                          <div className="space-y-1 text-slate-700 leading-relaxed">
                            {formatReadableLines(detailModule.exerciseInfo).map(
                              (line, idx) => (
                                <p key={idx}>{line}</p>
                              )
                            )}
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500">
                        {t.detailModal.noExerciseInfo}
                      </p>
                    )}
                  </section>

                  {/* 3. Prüfung & Termine */}
                  <section className="py-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-[13px] font-semibold text-teal-900">
                        {t.detailModal.examSectionHeading}
                      </h3>
                      {editingSection !== "exam" && (
                        <button
                          type="button"
                          onClick={() => startEditingDetailSection("exam")}
                          title={t.detailModal.editBtn}
                          aria-label={`${t.detailModal.examSectionHeading}: ${t.detailModal.editBtn}`}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-600 hover:text-teal-800 hover:bg-slate-100 rounded-md transition-colors shrink-0"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>{t.detailModal.editBtn}</span>
                        </button>
                      )}
                    </div>

                    {editingSection === "exam" ? (
                      <div className="space-y-2.5 pt-1">
                        <div>
                          <label
                            htmlFor="detail-exam-type"
                            className="block text-[11px] font-medium text-slate-700 mb-1"
                          >
                            {t.detailModal.examTypeLabel}
                          </label>
                          <input
                            id="detail-exam-type"
                            type="text"
                            value={detailExamType}
                            onChange={(e) => setDetailExamType(e.target.value)}
                            placeholder={t.customForm.examTypePlaceholder}
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:border-teal-700 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="detail-exam-date"
                            className="block text-[11px] font-medium text-slate-700 mb-1"
                          >
                            {t.detailModal.examDateLabel}
                          </label>
                          <input
                            id="detail-exam-date"
                            type="text"
                            value={detailExamDateRoom}
                            onChange={(e) =>
                              setDetailExamDateRoom(e.target.value)
                            }
                            placeholder={t.customForm.examDatePlaceholder}
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:border-teal-700 focus:outline-none"
                          />
                        </div>

                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingSection(null)}
                            className="px-2.5 py-1 text-xs font-medium text-slate-600 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors"
                          >
                            {t.cancel}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveDetailSection("exam")}
                            className="inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{t.detailModal.saveChangesBtn}</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      (() => {
                        const moduleExamEvents = EXAM_EVENTS.filter(
                          (ev) => ev.moduleId === detailModule.id
                        );
                        const examTypeLines = formatExamTypeLines(
                          detailModule.examType
                        );
                        const examDateLines = detailModule.customExamDateRoom
                          ? formatExamDateRoomLines(
                              detailModule.customExamDateRoom
                            )
                          : [];

                        return (
                          <div className="space-y-2 text-xs text-slate-700 leading-relaxed">
                            {examTypeLines.length <= 1 ? (
                              <p className="font-medium text-slate-900">
                                {examTypeLines[0] ?? detailModule.examType}
                              </p>
                            ) : (
                              <div className="space-y-1">
                                <p className="font-medium text-slate-900">
                                  {examTypeLines[0]}
                                </p>
                                <ul className="space-y-0.5 text-slate-700">
                                  {examTypeLines.slice(1).map((line, idx) => (
                                    <li key={idx}>{line}</li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {examDateLines.length > 0 ? (
                              <ul className="space-y-1 text-slate-600 tabular-nums">
                                {examDateLines.map((line, idx) => (
                                  <li key={idx}>{line}</li>
                                ))}
                              </ul>
                            ) : moduleExamEvents.length > 0 ? (
                              <ul className="space-y-1 text-slate-600 tabular-nums">
                                {moduleExamEvents.map((ev) => (
                                  <li key={ev.id}>
                                    <div>{ev.dateLabel}</div>
                                    <div className="text-slate-500">
                                      {expandExamAbbreviations(
                                        ev.locationOrSystem
                                      )}
                                    </div>
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <p className="text-slate-500">
                                {t.detailModal.noExamDateInfo}
                              </p>
                            )}
                          </div>
                        );
                      })()
                    )}
                  </section>

                  {/* 4. Inhalte & Kurzvorstellung */}
                  <section className="py-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-[13px] font-semibold text-teal-900">
                        {t.detailModal.introSectionHeading}
                      </h3>
                      {editingSection !== "intro" && (
                        <button
                          type="button"
                          onClick={() => startEditingDetailSection("intro")}
                          title={t.detailModal.editBtn}
                          aria-label={`${t.detailModal.introSectionHeading}: ${t.detailModal.editBtn}`}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-600 hover:text-teal-800 hover:bg-slate-100 rounded-md transition-colors shrink-0"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>{t.detailModal.editBtn}</span>
                        </button>
                      )}
                    </div>

                    {editingSection === "intro" ? (
                      <div className="space-y-2.5 pt-1">
                        <textarea
                          rows={4}
                          value={detailDescription}
                          onChange={(e) => setDetailDescription(e.target.value)}
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:border-teal-700 focus:outline-none resize-y"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingSection(null)}
                            className="px-2.5 py-1 text-xs font-medium text-slate-600 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors"
                          >
                            {t.cancel}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveDetailSection("intro")}
                            className="inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{t.detailModal.saveChangesBtn}</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-1.5 text-xs text-slate-700 leading-relaxed">
                        {formatReadableLines(
                          getLocalizedModuleIntroduction(detailModule, language)
                        ).map((line, idx) => (
                          <p key={idx}>{line}</p>
                        ))}
                      </div>
                    )}
                  </section>
                </div>

                {/* Minimal Footer (no Add button) */}
                <div className="flex items-center justify-between gap-2 px-5 py-3 border-t border-slate-200 bg-slate-50/50">
                  <div>
                    {!detailModule.isCustom && hasOverride && (
                      <button
                        type="button"
                        onClick={handleResetDetailModule}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{t.detailModal.resetBtn}</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setDetailModuleId(null)}
                    className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors"
                  >
                    {t.detailModal.closeBtn}
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
      )}
      {/* Simplified Custom Module Modal (4-section structure matching Module Detail View) */}
      {showCustomForm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="custom-module-modal-title"
          onClick={() => {
            resetCustomForm();
            setShowCustomForm(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <form
            onSubmit={handleCreateCustomModule}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-xl bg-white border border-slate-200 shadow-xl overflow-hidden"
          >
            {/* Clean Header */}
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/50 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span
                  id="custom-module-modal-title"
                  className="text-xs font-semibold text-teal-800"
                >
                  {t.newModuleHeading(semesterInfo.shortLabel)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    resetCustomForm();
                    setShowCustomForm(false);
                  }}
                  aria-label={t.detailModal.closeAria}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 transition-colors shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {customFormError && (
                <p className="text-xs font-medium text-red-700">
                  {customFormError}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <div className="sm:col-span-12">
                  <label
                    htmlFor="custom-title"
                    className="block text-[11px] font-medium text-slate-600 mb-1"
                  >
                    {t.customForm.title}
                  </label>
                  <input
                    id="custom-title"
                    type="text"
                    required
                    autoFocus
                    value={customTitle}
                    onChange={(e) => {
                      setCustomTitle(e.target.value);
                      setCustomFormError("");
                    }}
                    placeholder={t.customForm.titlePlaceholder}
                    className="w-full px-2.5 py-1.5 text-sm font-medium bg-white border border-slate-200 rounded-lg text-slate-900 focus:border-teal-700 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-4">
                  <label
                    htmlFor="custom-code"
                    className="block text-[11px] font-medium text-slate-600 mb-1"
                  >
                    {t.customForm.code}
                  </label>
                  <input
                    id="custom-code"
                    type="text"
                    value={customCode}
                    onChange={(e) => setCustomCode(e.target.value)}
                    placeholder={t.customForm.codePlaceholder}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:border-teal-700 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="custom-cp"
                    className="block text-[11px] font-medium text-slate-600 mb-1"
                  >
                    {t.customForm.ects}
                  </label>
                  <input
                    id="custom-cp"
                    type="number"
                    min={1}
                    max={30}
                    value={customCp}
                    onChange={(e) => setCustomCp(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:border-teal-700 focus:outline-none tabular-nums"
                  />
                </div>

                <div className="sm:col-span-6">
                  <label
                    htmlFor="custom-area"
                    className="block text-[11px] font-medium text-slate-600 mb-1"
                  >
                    {t.customForm.area}
                  </label>
                  <select
                    id="custom-area"
                    value={customArea}
                    onChange={(e) =>
                      setCustomArea(e.target.value as ModuleArea)
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:border-teal-700 focus:outline-none"
                  >
                    {CUSTOM_AREAS.map((area) => (
                      <option key={area} value={area}>
                        {c.areas[area]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Simplified 4-Section Body */}
            <div className="flex-1 overflow-y-auto px-5 divide-y divide-slate-200">
              {/* 1. Vorlesungstermine */}
              <section className="py-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[13px] font-semibold text-teal-900">
                    {t.detailModal.lectureSectionHeading}
                  </h3>
                  {customEditingSection !== "lecture" && (
                    <button
                      type="button"
                      onClick={() => setCustomEditingSection("lecture")}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-600 hover:text-teal-800 hover:bg-slate-100 rounded-md transition-colors shrink-0"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>{t.detailModal.editBtn}</span>
                    </button>
                  )}
                </div>

                {customEditingSection === "lecture" ? (
                  <div className="space-y-2.5 pt-1">
                    <div className="grid grid-cols-2 sm:grid-cols-12 gap-2">
                      <div className="col-span-2 sm:col-span-3">
                        <label
                          htmlFor="custom-session-type"
                          className="block text-[11px] font-medium text-slate-700 mb-1"
                        >
                          {t.customForm.sessionType}
                        </label>
                        <select
                          id="custom-session-type"
                          value={customSessionType}
                          onChange={(e) =>
                            setCustomSessionType(e.target.value as SessionType)
                          }
                          className="w-full px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:border-teal-700 focus:outline-none"
                        >
                          {(["Vorlesung", "Seminar"] as SessionType[]).map(
                            (st) => (
                              <option key={st} value={st}>
                                {c.sessionTypes[st]}
                              </option>
                            )
                          )}
                        </select>
                      </div>

                      <div className="col-span-2 sm:col-span-3">
                        <label
                          htmlFor="custom-day"
                          className="block text-[11px] font-medium text-slate-700 mb-1"
                        >
                          {t.detailModal.weekdayLabel}
                        </label>
                        <select
                          id="custom-day"
                          value={customDay}
                          onChange={(e) =>
                            setCustomDay(e.target.value as "" | Weekday)
                          }
                          className="w-full px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:border-teal-700 focus:outline-none"
                        >
                          <option value="">{t.customForm.noDayOption}</option>
                          {WEEKDAYS.map((d) => (
                            <option key={d} value={d}>
                              {c.weekdays[d]}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="col-span-1 sm:col-span-3">
                        <label
                          htmlFor="custom-start-time"
                          className="block text-[11px] font-medium text-slate-700 mb-1"
                        >
                          {t.detailModal.startLabel}
                        </label>
                        <input
                          id="custom-start-time"
                          type="time"
                          value={customStartTime}
                          onChange={(e) => setCustomStartTime(e.target.value)}
                          className="w-full px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:border-teal-700 focus:outline-none tabular-nums"
                        />
                      </div>

                      <div className="col-span-1 sm:col-span-3">
                        <label
                          htmlFor="custom-end-time"
                          className="block text-[11px] font-medium text-slate-700 mb-1"
                        >
                          {t.detailModal.endLabel}
                        </label>
                        <input
                          id="custom-end-time"
                          type="time"
                          value={customEndTime}
                          onChange={(e) => setCustomEndTime(e.target.value)}
                          className="w-full px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:border-teal-700 focus:outline-none tabular-nums"
                        />
                      </div>

                      <div className="col-span-2 sm:col-span-12">
                        <label
                          htmlFor="custom-room"
                          className="block text-[11px] font-medium text-slate-700 mb-1"
                        >
                          {t.detailModal.roomLabel}
                        </label>
                        <input
                          id="custom-room"
                          type="text"
                          value={customRoom}
                          onChange={(e) => setCustomRoom(e.target.value)}
                          placeholder={t.customForm.roomPlaceholder}
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:border-teal-700 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => setCustomEditingSection(null)}
                        className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{t.detailModal.saveChangesBtn}</span>
                      </button>
                    </div>
                  </div>
                ) : customDay ? (
                  <div className="text-xs text-slate-700 leading-relaxed tabular-nums">
                    <div className="font-medium text-slate-900">
                      {c.weekdays[customDay]} · {customStartTime}–
                      {customEndTime}{" "}
                      <span className="font-normal text-slate-500">
                        {c.sessionTypes[customSessionType]}
                      </span>
                    </div>
                    <div className="text-slate-600">
                      {customRoom.trim() || c.noRoom}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">
                    {t.detailModal.noLectureSlots}
                  </p>
                )}
              </section>

              {/* 2. Übung & Tutorium */}
              <section className="py-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[13px] font-semibold text-teal-900">
                    {t.detailModal.exerciseSectionHeading}
                  </h3>
                  {customEditingSection !== "exercise" && (
                    <button
                      type="button"
                      onClick={() => setCustomEditingSection("exercise")}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-600 hover:text-teal-800 hover:bg-slate-100 rounded-md transition-colors shrink-0"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>{t.detailModal.editBtn}</span>
                    </button>
                  )}
                </div>

                {customEditingSection === "exercise" ? (
                  <div className="space-y-2.5 pt-1">
                    <div className="grid grid-cols-2 sm:grid-cols-12 gap-2">
                      <div className="col-span-2 sm:col-span-3">
                        <label
                          htmlFor="custom-ex-day"
                          className="block text-[11px] font-medium text-slate-700 mb-1"
                        >
                          {t.detailModal.weekdayLabel}
                        </label>
                        <select
                          id="custom-ex-day"
                          value={customExerciseDay}
                          onChange={(e) =>
                            setCustomExerciseDay(e.target.value as "" | Weekday)
                          }
                          className="w-full px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:border-teal-700 focus:outline-none"
                        >
                          <option value="">{t.customForm.noDayOption}</option>
                          {WEEKDAYS.map((d) => (
                            <option key={d} value={d}>
                              {c.weekdays[d]}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="col-span-1 sm:col-span-3">
                        <label
                          htmlFor="custom-ex-start"
                          className="block text-[11px] font-medium text-slate-700 mb-1"
                        >
                          {t.detailModal.startLabel}
                        </label>
                        <input
                          id="custom-ex-start"
                          type="time"
                          value={customExerciseStartTime}
                          onChange={(e) =>
                            setCustomExerciseStartTime(e.target.value)
                          }
                          className="w-full px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:border-teal-700 focus:outline-none tabular-nums"
                        />
                      </div>

                      <div className="col-span-1 sm:col-span-3">
                        <label
                          htmlFor="custom-ex-end"
                          className="block text-[11px] font-medium text-slate-700 mb-1"
                        >
                          {t.detailModal.endLabel}
                        </label>
                        <input
                          id="custom-ex-end"
                          type="time"
                          value={customExerciseEndTime}
                          onChange={(e) =>
                            setCustomExerciseEndTime(e.target.value)
                          }
                          className="w-full px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:border-teal-700 focus:outline-none tabular-nums"
                        />
                      </div>

                      <div className="col-span-2 sm:col-span-3">
                        <label
                          htmlFor="custom-ex-room"
                          className="block text-[11px] font-medium text-slate-700 mb-1"
                        >
                          {t.detailModal.roomLabel}
                        </label>
                        <input
                          id="custom-ex-room"
                          type="text"
                          value={customExerciseRoom}
                          onChange={(e) =>
                            setCustomExerciseRoom(e.target.value)
                          }
                          placeholder={t.detailModal.roomPlaceholder}
                          className="w-full px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:border-teal-700 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="custom-ex-info"
                        className="block text-[11px] font-medium text-slate-700 mb-1"
                      >
                        {t.detailModal.exerciseNotesLabel}
                      </label>
                      <textarea
                        id="custom-ex-info"
                        rows={2}
                        value={customExerciseInfo}
                        onChange={(e) => setCustomExerciseInfo(e.target.value)}
                        placeholder={t.detailModal.exerciseNotesPlaceholder}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:border-teal-700 focus:outline-none resize-y"
                      />
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => setCustomEditingSection(null)}
                        className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{t.detailModal.saveChangesBtn}</span>
                      </button>
                    </div>
                  </div>
                ) : customExerciseDay || customExerciseInfo.trim() ? (
                  <div className="space-y-1.5 text-xs text-slate-700 leading-relaxed">
                    {customExerciseDay && (
                      <div className="tabular-nums">
                        <span className="font-medium text-slate-900">
                          {c.weekdays[customExerciseDay]} ·{" "}
                          {customExerciseStartTime}–{customExerciseEndTime}
                        </span>{" "}
                        <span className="text-slate-500">
                          · {customExerciseRoom.trim() || c.noRoom}
                        </span>
                      </div>
                    )}
                    {customExerciseInfo.trim() && (
                      <p>{customExerciseInfo.trim()}</p>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">
                    {t.detailModal.noExerciseInfo}
                  </p>
                )}
              </section>

              {/* 3. Prüfung & Termine */}
              <section className="py-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[13px] font-semibold text-teal-900">
                    {t.detailModal.examSectionHeading}
                  </h3>
                  {customEditingSection !== "exam" && (
                    <button
                      type="button"
                      onClick={() => setCustomEditingSection("exam")}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-600 hover:text-teal-800 hover:bg-slate-100 rounded-md transition-colors shrink-0"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>{t.detailModal.editBtn}</span>
                    </button>
                  )}
                </div>

                {customEditingSection === "exam" ? (
                  <div className="space-y-2.5 pt-1">
                    <div>
                      <label
                        htmlFor="custom-exam-type"
                        className="block text-[11px] font-medium text-slate-700 mb-1"
                      >
                        {t.detailModal.examTypeLabel}
                      </label>
                      <input
                        id="custom-exam-type"
                        type="text"
                        value={customExamType}
                        onChange={(e) => setCustomExamType(e.target.value)}
                        placeholder={t.customForm.examTypePlaceholder}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:border-teal-700 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="custom-exam-date"
                        className="block text-[11px] font-medium text-slate-700 mb-1"
                      >
                        {t.detailModal.examDateLabel}
                      </label>
                      <input
                        id="custom-exam-date"
                        type="text"
                        value={customExamDateRoom}
                        onChange={(e) => setCustomExamDateRoom(e.target.value)}
                        placeholder={t.customForm.examDatePlaceholder}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:border-teal-700 focus:outline-none"
                      />
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => setCustomEditingSection(null)}
                        className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{t.detailModal.saveChangesBtn}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1 text-xs text-slate-600 leading-relaxed">
                    <p className="font-medium text-slate-900">
                      {customExamType.trim() ||
                        "Nach Modulhandbuch / Dozentenangabe"}
                    </p>
                    <p
                      className={
                        customExamDateRoom.trim()
                          ? "text-slate-600 tabular-nums"
                          : "text-slate-500"
                      }
                    >
                      {customExamDateRoom.trim() ||
                        t.detailModal.noExamDateInfo}
                    </p>
                  </div>
                )}
              </section>

              {/* 4. Inhalte & Kurzvorstellung */}
              <section className="py-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[13px] font-semibold text-teal-900">
                    {t.detailModal.introSectionHeading}
                  </h3>
                  {customEditingSection !== "intro" && (
                    <button
                      type="button"
                      onClick={() => setCustomEditingSection("intro")}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-600 hover:text-teal-800 hover:bg-slate-100 rounded-md transition-colors shrink-0"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>{t.detailModal.editBtn}</span>
                    </button>
                  )}
                </div>

                {customEditingSection === "intro" ? (
                  <div className="space-y-2.5 pt-1">
                    <div>
                      <label
                        htmlFor="custom-lang"
                        className="block text-[11px] font-medium text-slate-700 mb-1"
                      >
                        {t.customForm.language}
                      </label>
                      <select
                        id="custom-lang"
                        value={customLanguage}
                        onChange={(e) =>
                          setCustomLanguage(e.target.value as TeachingLanguage)
                        }
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:border-teal-700 focus:outline-none"
                      >
                        {CUSTOM_LANGUAGES.map((lang) => (
                          <option key={lang} value={lang}>
                            {c.teachingLanguages[lang]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <textarea
                      rows={3}
                      value={customDescription}
                      onChange={(e) => setCustomDescription(e.target.value)}
                      placeholder={t.detailModal.notesLabel}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:border-teal-700 focus:outline-none resize-y"
                    />

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => setCustomEditingSection(null)}
                        className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{t.detailModal.saveChangesBtn}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1 text-xs text-slate-700 leading-relaxed">
                    {customDescription.trim() && (
                      <p>{customDescription.trim()}</p>
                    )}
                    <p className="text-slate-500">
                      {c.languageLabel}: {c.teachingLanguages[customLanguage]}
                    </p>
                  </div>
                )}
              </section>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-slate-200 bg-slate-50/50">
              <button
                type="button"
                onClick={() => {
                  resetCustomForm();
                  setShowCustomForm(false);
                }}
                className="px-3 py-1.5 text-xs font-medium text-slate-600 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t.customForm.saveAndAdd}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
