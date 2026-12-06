import React, { useMemo } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileDown,
  Lock,
  Square,
} from "lucide-react";
import type { DitModule, SemesterId } from "../data/ditCatalog";
import type { AppLanguage, UserProfile } from "../types/userProfile";
import { getTranslations } from "../i18n/translations";
import { exportExamsPdf } from "../utils/pdfExport";

interface ExamsPanelProps {
  activeSemester: SemesterId;
  language?: AppLanguage;
  allModules: DitModule[];
  selectedModuleIds: string[];
  completedMakeupIds: string[];
  onToggleCompletedMakeup: (moduleId: string) => void;
  wiseCompletedCp: number;
  currentSemesterRegularCp: number;
  totalMasterCp: number;
  targetSemesterEcts?: number;
  userProfile?: UserProfile | null;
  lastExamFinished: boolean;
  onToggleLastExamFinished: () => void;
  onJumpToNextSemester: () => void;
  onJumpToCurrentSemester: () => void;
}

function expandExamText(text: string): string {
  return text
    .replace(/\bAn-\/Abm\./g, "An- und Abmeldung")
    .replace(/\bAnm\.\/Abm\./g, "An- und Abmeldung")
    .replace(/\bSL-Anm\./g, "Studienleistungs-Anmeldung")
    .replace(/\bAnm\./g, "Anmeldung")
    .replace(/\bAbm\./g, "Abmeldung");
}

export const ExamsPanel: React.FC<ExamsPanelProps> = ({
  activeSemester,
  language = "de",
  allModules,
  selectedModuleIds,
  completedMakeupIds,
  onToggleCompletedMakeup,
  wiseCompletedCp,
  currentSemesterRegularCp,
  totalMasterCp,
  targetSemesterEcts = 30,
  userProfile = null,
  lastExamFinished,
  onToggleLastExamFinished,
  onJumpToNextSemester,
  onJumpToCurrentSemester,
}) => {
  const tr = getTranslations(language);
  const t = tr.exams;
  const c = tr.catalog;
  const semesterInfo = c.semesters[activeSemester];

  const selectedModules = useMemo(
    () =>
      allModules.filter(
        (m) =>
          (m.semester === activeSemester ||
            m.semester === "alle" ||
            m.area === "Auflagen") &&
          selectedModuleIds.includes(m.id)
      ),
    [allModules, activeSemester, selectedModuleIds]
  );

  const masterProgressPct = Math.min(
    100,
    Math.round((totalMasterCp / 120) * 100)
  );
  const semesterProgressPct = Math.min(
    100,
    Math.round((currentSemesterRegularCp / targetSemesterEcts) * 100)
  );

  return (
    <div className="space-y-6">
      {/* 1. Minimal ECTS Tracker */}
      <section aria-label={t.trackerAria} className="space-y-3 pb-5 border-b border-slate-100">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <h2 className="text-sm font-semibold text-slate-900">
              {t.trackerTitle}
            </h2>
            <span className="text-xs text-slate-400">
              · {semesterInfo.studySemesterLabel}
            </span>
          </div>
          <div className="tabular-nums text-xs">
            <span dir="ltr" className="font-mono font-semibold text-slate-900">
              {totalMasterCp} / 120 ECTS
            </span>{" "}
            <span dir="ltr" className="text-slate-400">
              · {masterProgressPct}%
            </span>
          </div>
        </div>

        <div
          className="w-full h-1 bg-slate-100 rounded-full overflow-hidden flex"
          role="progressbar"
          aria-valuenow={totalMasterCp}
          aria-valuemin={0}
          aria-valuemax={120}
          aria-label={t.progressAria}
        >
          <div
            className="h-full bg-teal-700 transition-all duration-300"
            style={{ width: `${masterProgressPct}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs pt-0.5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-500 tabular-nums">
            <span>
              {t.collected}:{" "}
              <span dir="ltr" className="font-mono font-medium text-slate-800">
                {wiseCompletedCp} ECTS
              </span>
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>
              {t.planned(semesterInfo.shortLabel)}:{" "}
              <span dir="ltr" className="font-mono font-medium text-teal-800">
                {currentSemesterRegularCp} / {targetSemesterEcts} ECTS
              </span>{" "}
              <span className="text-slate-400">({semesterProgressPct}%)</span>
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>
              {t.remaining}:{" "}
              <span dir="ltr" className="font-mono font-medium text-slate-800">
                {Math.max(0, 120 - totalMasterCp)} ECTS
              </span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {activeSemester === "wise2627" ? (
              <>
                <button
                  type="button"
                  onClick={onToggleLastExamFinished}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-medium transition-colors whitespace-nowrap ${
                    lastExamFinished
                      ? "bg-teal-50/70 text-teal-900 border-teal-300"
                      : "bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900"
                  }`}
                >
                  {lastExamFinished ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-teal-700" />
                      <span>{t.lastExamFinished}</span>
                    </>
                  ) : (
                    <>
                      <Square className="w-3.5 h-3.5 text-slate-400" />
                      <span>{t.confirmLastExam}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={!lastExamFinished}
                  onClick={onJumpToNextSemester}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 font-medium rounded-lg transition-colors whitespace-nowrap ${
                    lastExamFinished
                      ? "bg-teal-700 hover:bg-teal-800 text-white"
                      : "bg-slate-100 text-slate-400 cursor-not-allowed"
                  }`}
                >
                  {!lastExamFinished && <Lock className="w-3 h-3" />}
                  <span dir="ltr">SoSe 2027</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </>
            ) : (
              <>
                <span className="text-slate-400">
                  {t.nextSemesterCarriedOver(wiseCompletedCp)}
                </span>
                <button
                  type="button"
                  onClick={onJumpToCurrentSemester}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 font-medium text-slate-700 hover:text-slate-900 bg-white border border-slate-200 hover:border-slate-300 rounded-lg transition-colors whitespace-nowrap"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{t.backToWise}</span>
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* 2. Selected Modules Exam Overview */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <h3 className="text-sm font-semibold text-slate-900">
              {t.selectedExamsHeading(semesterInfo.shortLabel)}
            </h3>
            <span className="text-xs text-slate-400 tabular-nums">
              {selectedModules.length}{" "}
              {selectedModules.length === 1
                ? t.moduleSingular
                : t.modulePlural}
            </span>
          </div>
          <button
            type="button"
            onClick={() =>
              exportExamsPdf({
                activeSemester,
                selectedModules,
                completedMakeupIds,
                wiseCompletedCp,
                currentSemesterRegularCp,
                totalMasterCp,
                targetSemesterEcts,
                userProfile,
                language,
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
        </div>

        {selectedModules.length === 0 ? (
          <div className="py-10 px-4 text-center">
            <p className="text-sm text-slate-400">{t.emptyTitle}</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 border-t border-slate-100">
            {selectedModules.map((mod) => {
              const isMakeup = mod.area === "Auflagen";
              const isMakeupDone = completedMakeupIds.includes(mod.id);
              const examDateRoom = mod.customExamDateRoom
                ? expandExamText(mod.customExamDateRoom)
                : t.missingDateRoom;

              return (
                <div
                  key={mod.id}
                  className="py-3.5 px-1 space-y-1.5 transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
                      <span
                        dir="ltr"
                        className={`font-mono text-xs font-semibold shrink-0 ${
                          isMakeup ? "text-[#ff8000]" : "text-teal-700"
                        }`}
                      >
                        {mod.code}
                      </span>
                      <span className="text-sm font-medium text-slate-900">
                        {mod.title}
                      </span>
                      <span
                        dir="ltr"
                        className="font-mono text-xs text-slate-400 tabular-nums shrink-0"
                      >
                        {mod.cp} ECTS
                      </span>
                      {mod.isDiscontinued && (
                        <span className="text-xs font-medium text-red-600">
                          · {t.discontinuedBadge}
                        </span>
                      )}
                    </div>

                    {isMakeup && (
                      <button
                        type="button"
                        onClick={() => onToggleCompletedMakeup(mod.id)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto ${
                          isMakeupDone
                            ? "bg-teal-700 text-white border-teal-700"
                            : "bg-white text-slate-600 border-slate-200 hover:border-teal-600 hover:text-teal-800"
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>
                          {isMakeupDone ? t.makeupDone : t.makeupOpen}
                        </span>
                      </button>
                    )}
                  </div>

                  <div className="space-y-0.5 text-xs tabular-nums">
                    <div className="text-slate-600">{mod.examType}</div>
                    <div
                      className={
                        !mod.customExamDateRoom
                          ? "text-slate-400"
                          : "text-slate-500"
                      }
                    >
                      {examDateRoom}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
