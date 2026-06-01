import { useState, useMemo } from "react";
import {
  ArrowLeft,
  Clock,
  Info,
  CheckCircle2,
  ChevronRight,
  Trophy,
} from "lucide-react";
import { cn } from "../lib/utils";
import { useLanguage } from "../contexts/LanguageContext";

interface Question {
  id: string;
  text: string;
  options: string[];
}

interface CourseAssessmentProps {
  onBack: () => void;
}

export default function CourseAssessment({ onBack }: CourseAssessmentProps) {
  const { t, language } = useLanguage();
  const [currentStep, setCurrentStep] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<
    Record<string, number>
  >({});
  const [isFinished, setIsFinished] = useState(false);

  const quiz: Question[] = useMemo(
    () => [
      {
        id: "1",
        text: t("assessment.q1Text"),
        options: [
          t("assessment.q1o1"),
          t("assessment.q1o2"),
          t("assessment.q1o3"),
          t("assessment.q1o4"),
        ],
      },
      {
        id: "2",
        text: t("assessment.q2Text"),
        options: [
          t("assessment.q2o1"),
          t("assessment.q2o2"),
          t("assessment.q2o3"),
          t("assessment.q2o4"),
        ],
      },
      {
        id: "3",
        text: t("assessment.q3Text"),
        options: [
          t("assessment.q3o1"),
          t("assessment.q3o2"),
          t("assessment.q3o3"),
          t("assessment.q3o4"),
        ],
      },
    ],
    [language],
  );

  const handleSelect = (index: number) => {
    setSelectedAnswers({ ...selectedAnswers, [quiz[currentStep].id]: index });
  };

  const handleNext = () => {
    if (currentStep < quiz.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      setIsFinished(true);
    }
  };

  if (isFinished) {
    return (
      <div className="max-w-2xl mx-auto h-[80vh] flex flex-col items-center justify-center animate-in zoom-in duration-500 text-center">
        <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center text-green-600 mb-8 shadow-inner">
          <Trophy className="w-12 h-12" />
        </div>
        <h2 className="text-4xl font-display font-bold text-on-surface mb-2">
          {t("assessment.completed")}
        </h2>
        <p className="text-on-surface-variant text-lg mb-10 max-w-md">
          {t("assessment.completedDesc")}
        </p>

        <div className="grid grid-cols-2 gap-4 w-full mb-8">
          <div className="bg-surface-container-lowest border border-outline-variant p-6 rounded-2xl">
            <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest mb-1">
              {t("assessment.totalScore")}
            </p>
            <p className="text-3xl font-display font-bold text-primary">
              100/100
            </p>
          </div>
          <div className="bg-surface-container-lowest border border-outline-variant p-6 rounded-2xl">
            <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest mb-1">
              {t("assessment.timeSpent")}
            </p>
            <p className="text-3xl font-display font-bold text-primary">
              04:32
            </p>
          </div>
        </div>

        <button
          onClick={onBack}
          className="bg-primary-container text-white px-8 py-3 rounded-xl font-bold text-lg hover:opacity-90 transition-all shadow-md active:scale-95"
        >
          {t("assessment.returnToCourse")}
        </button>
      </div>
    );
  }

  const currentQuestion = quiz[currentStep];
  const progress = ((currentStep + 1) / quiz.length) * 100;

  return (
    <div className="max-w-3xl mx-auto py-8 animate-in fade-in duration-500 h-full flex flex-col">
      <div className="flex items-center justify-between mb-12">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="p-2 hover:bg-surface-container rounded-lg text-on-surface-variant"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h2 className="text-xl font-display font-bold">
            {t("assessment.title")}
          </h2>
        </div>
        <div className="flex items-center gap-3">
          <Clock className="w-4 h-4 text-on-surface-variant" />
          <span className="text-sm font-bold font-sans text-on-surface-variant">
            04:32
          </span>
        </div>
      </div>

      <div className="space-y-2 mb-12">
        <div className="flex justify-between text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">
          <span>
            {t("assessment.questionOf")
              .replace("{current}", String(currentStep + 1))
              .replace("{total}", String(quiz.length))}
          </span>
          <span>
            {Math.round(progress)}% {t("assessment.complete")}
          </span>
        </div>
        <div className="w-full bg-surface-container h-1.5 rounded-full overflow-hidden">
          <div
            className="bg-primary-container h-full transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="flex-1 space-y-10">
        <h3 className="text-2xl font-display font-bold text-on-surface leading-tight">
          {currentQuestion.text}
        </h3>

        <div className="grid grid-cols-1 gap-4">
          {currentQuestion.options.map((option, idx) => (
            <button
              key={idx}
              onClick={() => handleSelect(idx)}
              className={cn(
                "w-full text-left p-6 rounded-2xl border-2 transition-all group relative overflow-hidden",
                selectedAnswers[currentQuestion.id] === idx
                  ? "bg-primary-fixed border-primary shadow-md"
                  : "bg-surface-container-lowest border-outline-variant hover:border-primary",
              )}
            >
              <div className="flex items-center gap-4 relative z-10">
                <div
                  className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 transition-colors",
                    selectedAnswers[currentQuestion.id] === idx
                      ? "bg-primary-container text-white"
                      : "bg-surface-container text-on-surface-variant group-hover:bg-primary-fixed",
                  )}
                >
                  {String.fromCharCode(65 + idx)}
                </div>
                <span
                  className={cn(
                    "text-lg font-medium",
                    selectedAnswers[currentQuestion.id] === idx
                      ? "text-primary font-bold"
                      : "text-on-surface-variant group-hover:text-on-surface",
                  )}
                >
                  {option}
                </span>
                {selectedAnswers[currentQuestion.id] === idx && (
                  <CheckCircle2 className="w-6 h-6 text-primary ml-auto animate-in zoom-in" />
                )}
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-12 flex justify-between items-center py-6 border-t border-outline-variant">
        <div className="flex items-center gap-2 text-on-surface-variant">
          <Info className="w-4 h-4" />
          <span className="text-xs font-medium">
            {t("assessment.selectHint")}
          </span>
        </div>
        <button
          onClick={handleNext}
          disabled={selectedAnswers[currentQuestion.id] === undefined}
          className="bg-primary-container text-white px-8 py-3 rounded-xl font-bold text-sm hover:opacity-90 transition-all disabled:opacity-50 disabled:grayscale flex items-center gap-2 active:translate-y-[1px] shadow-sm"
        >
          {currentStep === quiz.length - 1
            ? t("assessment.finish")
            : t("assessment.next")}
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
