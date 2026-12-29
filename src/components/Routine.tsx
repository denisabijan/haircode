import { useState } from "react";
import { Sun, Moon, Check, ArrowUpRight, Sparkles } from "lucide-react";
import { localDate, makeRoutine, type Period, type Profile } from "../domain";

type Props = {
  profile: Profile;
  completed: Record<string, string[]>;
  onToggle: (key: string, id: string) => void;
  compact?: boolean;
  onOpen?: () => void;
};
// Each scene and progress marker is a React component styled entirely with CSS.
function Sky({ period, progress }: { period: Period; progress: number }) {
  return (
    <div
      className={"sky " + period}
      aria-label={
        period === "day" ? "Animated daytime sun" : "Animated night moon"
      }
    >
      <div className="orbit orbit-one" />
      <div className="orbit orbit-two" />
      <div className="orbit orbit-three" />
      <div className="celestial">
        {period === "day" ? (
          <div className="sun-disc">
            <div className="sun-core" />
          </div>
        ) : (
          <div className="moon-disc" />
        )}
      </div>
      <div className="sky-point point-one" />
      <div className="sky-point point-two" />
      <div className="sky-point point-three" />
      <div className="sky-horizon" />
      <span className="sky-caption">
        {period === "day" ? "Rise & shine" : "Rest & restore"}
      </span>
      <span className="sky-progress">
        {progress === 100 ? "All done!" : progress + "% complete"}
      </span>
    </div>
  );
}
export default function Routine({
  profile,
  completed,
  onToggle,
  compact,
  onOpen,
}: Props) {
  const [period, setPeriod] = useState<Period>("day");
  const key = localDate() + ":" + period,
    steps = makeRoutine(profile, period),
    checked = completed[key] || [];
  const count = steps.filter((step) => checked.includes(step.id)).length,
    progress = Math.round((count / steps.length) * 100);
  return (
    <section
      className={"routine-section " + (compact ? "compact" : "")}
      id="routine"
    >
      <div className="section-header">
        <div>
          <span className="eyebrow">
            <Sparkles size={14} /> YOUR DAILY RITUAL
          </span>
          <h2>Perfect routine.</h2>
          <p>Small steps, better hair days.</p>
        </div>
        {compact && (
          <button className="text-button" onClick={onOpen}>
            View routine <ArrowUpRight size={17} />
          </button>
        )}
      </div>
      <div className="routine-card">
        <div className="routine-scene">
          <div className="period-switch" aria-label="Routine period">
            <button
              className={period === "day" ? "selected" : ""}
              aria-pressed={period === "day"}
              onClick={() => setPeriod("day")}
            >
              <Sun size={17} /> Day
            </button>
            <button
              className={period === "night" ? "selected" : ""}
              aria-pressed={period === "night"}
              onClick={() => setPeriod("night")}
            >
              <Moon size={16} /> Night
            </button>
          </div>
          <Sky period={period} progress={progress} />
        </div>
        <div className="routine-steps">
          <div className="routine-heading">
            <div>
              <h3>{period === "day" ? "Good morning." : "Good night."}</h3>
              <p>
                {period === "day"
                  ? "A fresh start for your hair."
                  : "Give your hair a moment to rest."}
              </p>
            </div>
            <span className="counter">
              {count}/{steps.length}
            </span>
          </div>
          <div className="progress-track">
            <div style={{ width: progress + "%" }} />
          </div>
          {steps.map((step, i) => (
            <button
              key={key + step.id}
              className={"step " + (checked.includes(step.id) ? "done" : "")}
              onClick={() => onToggle(key, step.id)}
              aria-pressed={checked.includes(step.id)}
            >
              <span className="step-check">
                {checked.includes(step.id) ? (
                  <Check size={18} />
                ) : (
                  String(i + 1).padStart(2, "0")
                )}
              </span>
              <span className="step-info">
                <strong>{step.title}</strong>
                <small>{step.description}</small>
              </span>
              <span className="step-timing">{step.timing}</span>
            </button>
          ))}
          <p className="routine-note">
            A flexible cosmetic routine based on your questionnaire, not a
            medical assessment.
          </p>
        </div>
      </div>
    </section>
  );
}
