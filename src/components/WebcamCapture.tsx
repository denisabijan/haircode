import { useEffect, useRef, useState } from "react";
import { Camera, X } from "lucide-react";

export function cameraError(error: unknown) {
  const name = (error as { name?: string })?.name;
  if (name === "NotAllowedError" || name === "SecurityError")
    return "Camera permission denied. Allow Camera in your browser's site settings, then try again.";
  if (name === "NotFoundError")
    return "No webcam was found. Connect a camera or upload an image.";
  if (name === "NotReadableError" || name === "AbortError")
    return "The webcam may be in use by another app. Close it and retry.";
  return "Could not start the webcam. Check the browser permission, or upload a photo.";
}

export default function WebcamCapture({
  onCapture,
  onClose,
  disabled = false,
  label = "Capture photo",
}: {
  onCapture: (file: File) => void;
  onClose: () => void;
  disabled?: boolean;
  label?: string;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    let stream: MediaStream | null = null;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setError(
        "Camera requires HTTPS or localhost. Open http://localhost:5173 or upload an image.",
      );
      return;
    }
    const start = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1920 }, height: { ideal: 1080 } },
          audio: false,
        });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const element = video.current;
        if (!element) return;
        element.srcObject = stream;
        await element.play();
        // Wait for video frames, not merely permission.
        if (active && element.videoWidth > 0 && element.videoHeight > 0)
          setReady(true);
      } catch (e) {
        if (active) setError(cameraError(e));
        stream?.getTracks().forEach((t) => t.stop());
      }
    };
    void start();
    return () => {
      active = false;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);
  async function capture() {
    const source = video.current;
    if (
      !source ||
      !source.videoWidth ||
      !source.videoHeight ||
      busy ||
      disabled
    )
      return;
    setBusy(true);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = source.videoWidth;
      canvas.height = source.videoHeight;
      canvas.getContext("2d")?.drawImage(source, 0, 0);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", 0.92),
      );
      if (!blob) throw new Error("Unable to capture an image.");
      onCapture(
        new File([blob], "webcam-" + Date.now() + ".jpg", {
          type: "image/jpeg",
        }),
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="webcam-capture">
      <video
        className="scanner-video"
        ref={video}
        autoPlay
        muted
        playsInline
        onLoadedData={() => {
          if (video.current?.videoWidth) setReady(true);
        }}
      />
      {error ? (
        <p role="alert" className="notice">
          {error}
        </p>
      ) : (
        <p role="status" className="muted small">
          {ready
            ? "Camera ready. Position the subject in the frame."
            : "Waiting for camera permission and video…"}
        </p>
      )}
      <div className="button-row">
        <button
          type="button"
          className="secondary"
          disabled={!ready || busy || disabled}
          onClick={() => void capture()}
        >
          <Camera size={18} />
          {label}
        </button>
        <button type="button" className="text-button" onClick={onClose}>
          <X size={17} /> Close webcam
        </button>
      </div>
    </div>
  );
}
