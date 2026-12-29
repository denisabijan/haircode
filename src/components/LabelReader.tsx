import { useState, useRef } from "react";
import { ImagePlus, Camera, X, ScanText } from "lucide-react";
import { readLabelPhotos } from "../ocr";
import WebcamCapture from "./WebcamCapture";

export default function LabelReader({
  onRead,
}: {
  onRead: (text: string) => void;
}) {
  const [files, setFiles] = useState<File[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  function add(incoming: FileList | File[] | null) {
    if (!incoming) return;
    const next = Array.from(incoming);
    if (files.length + next.length > 5) {
      setMessage("Maximum 5 photographs. Remove one before adding more.");
      return;
    }
    if (
      next.some(
        (f) =>
          !["image/jpeg", "image/png", "image/webp"].includes(f.type) ||
          f.size > 15 * 1024 * 1024,
      )
    ) {
      setMessage("Choose JPG, PNG or WebP images under 15 MB each.");
      return;
    }
    setFiles([...files, ...next]);
    setMessage("");
    if (files.length + next.length === 5) setCameraOpen(false);
  }
  async function run() {
    setCameraOpen(false);
    setBusy(true);
    setMessage("Preparing OCR…");
    try {
      const text = await readLabelPhotos(files, setMessage);
      if (!text.trim())
        throw new Error("No readable text. Try a sharper photo.");
      onRead(text);
      setMessage(
        "Draft extracted. Check every ingredient against the original label.",
      );
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="ocr-box">
      <div className="flex-between">
        <h3>Read the label</h3>
        <span className="tag">{files.length}/5 photos</span>
      </div>
      <p>
        Upload or capture close-ups of the ingredient list. OCR takes place in
        your browser and does not send images to AI.
      </p>
      <input
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp"
        aria-label="Upload label photos"
        ref={input}
        hidden
        onChange={(e) => {
          add(e.target.files);
          e.target.value = "";
        }}
      />
      <div className="button-row">
        <button
          className="secondary"
          disabled={busy || files.length >= 5}
          onClick={() => input.current?.click()}
        >
          <ImagePlus size={18} /> Upload photos
        </button>
        <button
          className="secondary"
          disabled={busy || files.length >= 5}
          onClick={() => {
            if (!navigator.mediaDevices?.getUserMedia) {
              setMessage("Webcam requires HTTPS or localhost.");
              return;
            }
            setCameraOpen(!cameraOpen);
          }}
        >
          {cameraOpen ? <X size={18} /> : <Camera size={18} />}{" "}
          {cameraOpen ? "Close webcam" : "Take photo"}
        </button>
      </div>
      {cameraOpen && (
        <WebcamCapture
          label="Capture label"
          onCapture={(file) => add([file])}
          onClose={() => setCameraOpen(false)}
          disabled={busy || files.length >= 5}
        />
      )}
      {files.map((f, i) => (
        <div className="file-row" key={i + f.name}>
          <span>{f.name}</span>
          <button
            aria-label={"Remove photo " + (i + 1)}
            className="icon-button"
            disabled={busy}
            onClick={() => setFiles(files.filter((_, j) => i !== j))}
          >
            <X size={16} />
          </button>
        </div>
      ))}
      <button
        className="primary"
        disabled={!files.length || busy}
        onClick={() => void run()}
      >
        <ScanText size={17} />
        {busy ? "Reading…" : "Extract ingredients"}
      </button>
      {message && (
        <p role="status" className="notice">
          {message}
        </p>
      )}
    </div>
  );
}
