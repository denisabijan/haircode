import { useEffect, useRef, useState } from "react";
import {
  BrowserMultiFormatReader,
  type IScannerControls,
} from "@zxing/browser";
import { Camera, ImagePlus, X } from "lucide-react";
import { cameraError } from "./WebcamCapture";
export default function BarcodeReader({
  onCode,
}: {
  onCode: (code: string) => void;
}) {
  const video = useRef<HTMLVideoElement>(null),
    input = useRef<HTMLInputElement>(null),
    controls = useRef<IScannerControls | null>(null);
  const [open, setOpen] = useState(false),
    [message, setMessage] = useState("");
  const reader = useRef(new BrowserMultiFormatReader());
  useEffect(() => {
    if (!open || !video.current) return;
    let active = true;
    reader.current
      .decodeFromVideoDevice(
        undefined,
        video.current,
        (result, _error, ctrl) => {
          if (result && active) {
            setMessage("Barcode detected. Select Look up product.");
            ctrl.stop();
            onCode(result.getText());
            setOpen(false);
          }
        },
      )
      .then((ctrl) => {
        if (active) controls.current = ctrl;
        else ctrl.stop();
      })
      .catch((error) => {
        if (active) {
          setMessage(cameraError(error));
          setOpen(false);
        }
      });
    return () => {
      active = false;
      controls.current?.stop();
      controls.current = null;
    };
  }, [open]);
  async function decode(file?: File) {
    if (!file) return;
    const url = URL.createObjectURL(file);
    try {
      const result = await reader.current.decodeFromImageUrl(url);
      onCode(result.getText());
      setMessage("Barcode detected. Select Look up product.");
    } catch {
      setMessage(
        "Could not read the barcode. Try a clearer photo or type it manually.",
      );
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  return (
    <>
      <div className="button-row">
        <button
          className="secondary"
          onClick={() => {
            setMessage("");
            if (
              !window.isSecureContext ||
              !navigator.mediaDevices?.getUserMedia
            ) {
              setMessage("Camera requires HTTPS or localhost.");
              return;
            }
            setOpen(!open);
          }}
        >
          {open ? <X size={17} /> : <Camera size={17} />}{" "}
          {open ? "Close camera" : "Use webcam"}
        </button>
        <button className="secondary" onClick={() => input.current?.click()}>
          <ImagePlus size={17} /> Barcode photo
        </button>
        <input
          ref={input}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            void decode(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>
      {open && (
        <video ref={video} className="scanner-video" muted playsInline />
      )}
      {message && (
        <p role="status" className="notice">
          {message}
        </p>
      )}
    </>
  );
}
