import { useState } from "react";
import { ArrowRight, Upload, Check, Sparkles, X, Camera } from "lucide-react";
import { goals, type Profile, type HairReport } from "../domain";
import { request } from "../api";
import WebcamCapture from "../components/WebcamCapture";
type Props = {
  profile: Profile;
  report: HairReport | null;
  live: boolean;
  onSave: (profile: Profile, report?: HairReport) => Promise<void>;
};
const choices = [
  [
    "texture",
    "Hair texture",
    ["Not sure", "Straight", "Wavy", "Curly", "Coily"],
  ],
  ["scalp", "Scalp", ["Balanced", "Oily", "Dry", "Sensitive", "Not sure"]],
  ["thickness", "Strand thickness", ["Fine", "Medium", "Thick", "Not sure"]],
  [
    "treatment",
    "Chemical treatment",
    ["None", "Colour-treated", "Bleached", "Relaxed / permed"],
  ],
  ["wash", "Washing frequency", ["Daily", "Every 2–3 days", "Weekly", "Other"]],
] as const;
async function preparePhoto(file: File) {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 15 * 1024 * 1024
  )
    throw new Error("Choose a JPG, PNG or WebP under 15 MB.");
  const bmp = await createImageBitmap(file),
    canvas = document.createElement("canvas"),
    scale = Math.min(1, 1000 / Math.max(bmp.width, bmp.height));
  canvas.width = Math.max(1, Math.round(bmp.width * scale));
  canvas.height = Math.max(1, Math.round(bmp.height * scale));
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  return canvas.toDataURL("image/jpeg", 0.7);
}
export default function ProfilePage({ profile, report, live, onSave }: Props) {
  const [form, setForm] = useState({ ...profile }),
    [photos, setPhotos] = useState<Record<string, string>>({}),
    [consent, setConsent] = useState(false),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const [currentReport, setCurrentReport] = useState(report);
  const [cameraSlot, setCameraSlot] = useState<string | null>(null);
  const set = (key: keyof Profile, value: string | string[]) =>
    setForm((old) => ({ ...old, [key]: value }));
  async function photo(slot: string, file?: File) {
    if (!file) return;
    try {
      const value = await preparePhoto(file);
      setPhotos((old) => ({ ...old, [slot]: value }));
      setConsent(false);
      setMessage("");
    } catch (e) {
      setMessage((e as Error).message);
    }
  }
  async function save(ai: boolean) {
    setBusy(true);
    setMessage("");
    try {
      if (ai) {
        if (!live)
          throw new Error(
            "Sign in with a configured Firebase account and set a Gemini API key to use real AI.",
          );
        const images = Object.values(photos);
        if (images.length && !consent)
          throw new Error("Confirm consent to send the photos to Gemini.");
        const result = await request<HairReport>("profile", {
          profile: form,
          photos: images,
          consent,
        });
        await onSave(form, result);
        setCurrentReport(result);
        setMessage("Profile and AI report saved.");
      } else {
        await onSave(form);
        setCurrentReport(null);
        setMessage("Hair profile saved. Your routine is now updated.");
      }
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="page-content">
      <div className="page-intro">
        <span className="eyebrow">
          <Sparkles size={14} /> PERSONAL PROFILE
        </span>
        <h1>Know your hair.</h1>
        <p>
          A few details make your routine and ingredient checks more relevant.
        </p>
      </div>
      <div className="page-grid">
        <section className="panel">
          <h2>About your hair</h2>
          <label>
            What should we call you?
            <input
              value={form.name}
              maxLength={70}
              onChange={(e) => set("name", e.target.value)}
              placeholder="Your first name"
            />
          </label>
          <div className="form-grid">
            {choices.map(([key, label, options]) => (
              <label key={key}>
                {label}
                <select
                  value={form[key]}
                  onChange={(e) => set(key, e.target.value)}
                >
                  {options.map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <h3>What are your goals?</h3>
          <div className="chips">
            {goals.map((goal) => (
              <button
                type="button"
                className={
                  "chip " + (form.goals.includes(goal) ? "active" : "")
                }
                aria-pressed={form.goals.includes(goal)}
                key={goal}
                onClick={() =>
                  set(
                    "goals",
                    form.goals.includes(goal)
                      ? form.goals.filter((x) => x !== goal)
                      : [...form.goals, goal],
                  )
                }
              >
                {form.goals.includes(goal) && <Check size={14} />} {goal}
              </button>
            ))}
          </div>
          <label>
            Personal avoid-list
            <textarea
              rows={3}
              value={form.avoid}
              maxLength={1000}
              placeholder="Ingredients you already know you want to avoid, separated by commas"
              onChange={(e) => set("avoid", e.target.value)}
            />
          </label>
          <p className="muted small">
            Only ingredients you explicitly choose are flagged. This is not an
            allergy diagnosis.
          </p>
          <button
            className="primary"
            disabled={busy}
            onClick={() => void save(false)}
          >
            Save hair profile <ArrowRight size={18} />
          </button>
        </section>
        <section className="panel">
          <h2>Optional hair photos</h2>
          <p>
            Photograph the lengths in natural light. Avoid faces and personal
            details.
          </p>
          <div className="photo-pair">
            {["Dry hair", "Wet hair"].map((slot) => (
              <div key={slot} className="photo-slot">
                {photos[slot] ? (
                  <>
                    <img src={photos[slot]} alt={slot} />
                    <button
                      className="icon-button photo-remove"
                      aria-label={"Remove " + slot}
                      onClick={() => {
                        setPhotos((old) => {
                          const n = { ...old };
                          delete n[slot];
                          return n;
                        });
                        setConsent(false);
                      }}
                    >
                      <X size={16} />
                    </button>
                  </>
                ) : (
                  <label>
                    <Upload size={27} />
                    <strong>{slot}</strong>
                    <span>Choose photo</span>
                    <input
                      hidden
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => void photo(slot, e.target.files?.[0])}
                    />
                  </label>
                )}
              </div>
            ))}
          </div>
          <div className="button-row">
            {["Dry hair", "Wet hair"].map((slot) => (
              <button
                key={slot}
                className="secondary"
                disabled={busy}
                onClick={() => setCameraSlot(cameraSlot === slot ? null : slot)}
              >
                <Camera size={17} /> Capture {slot.toLowerCase()}
              </button>
            ))}
          </div>
          {cameraSlot && (
            <WebcamCapture
              key={cameraSlot}
              label={"Take " + cameraSlot.toLowerCase() + " photo"}
              onCapture={(file) => {
                void photo(cameraSlot, file);
                setCameraSlot(null);
              }}
              onClose={() => setCameraSlot(null)}
              disabled={busy}
            />
          )}
          {Object.keys(photos).length > 0 && (
            <label className="check-label">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
              />{" "}
              I agree to send these photos to Gemini for this analysis.
            </label>
          )}
          <p className="muted small">
            Photos are not saved to Firestore. AI cannot measure hair strength,
            porosity or hydration from a photo.
          </p>
          <button
            className="primary"
            disabled={busy}
            onClick={() => void save(true)}
          >
            <Sparkles size={17} />
            {busy ? "Working…" : "Generate AI hair report"}
          </button>
          {!live && (
            <p className="muted small">
              Real AI requires Firebase sign-in and a server API key. The local
              routine works without AI.
            </p>
          )}
          {currentReport && (
            <div className="report">
              <h3>Your AI report</h3>
              <p>{currentReport.summary}</p>
              <h4>Observations</h4>
              <ul>
                {currentReport.observations.map((v, i) => (
                  <li key={i}>{v}</li>
                ))}
              </ul>
              <h4>Suggestions</h4>
              <ul>
                {currentReport.suggestions.map((v, i) => (
                  <li key={i}>{v}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>
      {message && (
        <div className="notice" role="status">
          {message}
        </div>
      )}
    </div>
  );
}
