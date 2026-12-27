import React, { useEffect, useRef, useState } from "react";
import { Camera, Check, RefreshCw, Square, Video, X } from "lucide-react";

export default function LiveMediaCaptureModal({ open, mode = "photo", onClose, onCapture }) {
  const videoRef = useRef(null);
  const playbackRef = useRef(null);
  const streamRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);

  const [cameraError, setCameraError] = useState("");
  const [starting, setStarting] = useState(false);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [capturedFile, setCapturedFile] = useState(null);
  const [capturedUrl, setCapturedUrl] = useState("");

  const stopStream = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state === "recording") {
      try {
        recorderRef.current.stop();
      } catch {
        // ignore stop errors on unmount
      }
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setRecording(false);
  };

  const clearPreview = () => {
    if (capturedUrl) {
      URL.revokeObjectURL(capturedUrl);
    }
    setCapturedFile(null);
    setCapturedUrl("");
    setSeconds(0);
  };

  const startCamera = async () => {
    stopStream();
    clearPreview();
    setCameraError("");
    setStarting(true);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setStarting(false);
      setCameraError("Live browser camera is unavailable in this context. Use device upload below instead.");
      return;
    }

    try {
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: mode === "video",
        });
      } catch {
        // Fallback when microphone or rear camera constraint is unavailable
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
    } catch (err) {
      setCameraError(err?.message || "Camera permission denied or no camera detected.");
    } finally {
      setStarting(false);
    }
  };

  useEffect(() => {
    if (open) {
      startCamera();
    } else {
      stopStream();
      clearPreview();
    }
    return () => {
      stopStream();
    };
  }, [open, mode]);

  if (!open) return null;

  const snapPhoto = () => {
    const videoEl = videoRef.current;
    if (!videoEl || !videoEl.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = videoEl.videoWidth;
    canvas.height = videoEl.videoHeight;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `live-photo-${Date.now()}.jpg`, { type: "image/jpeg" });
        const url = URL.createObjectURL(blob);
        setCapturedFile(file);
        setCapturedUrl(url);
        stopStream();
      },
      "image/jpeg",
      0.9
    );
  };

  const startVideoRecording = () => {
    if (!streamRef.current || typeof MediaRecorder === "undefined") {
      setCameraError("Video recording is not supported in this browser. Please upload a video file instead.");
      return;
    }
    const candidates = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8", "video/webm", "video/mp4"];
    const mimeType = candidates.find((m) => MediaRecorder.isTypeSupported(m)) || "";

    chunksRef.current = [];
    const recorder = mimeType
      ? new MediaRecorder(streamRef.current, { mimeType, videoBitsPerSecond: 2500000 })
      : new MediaRecorder(streamRef.current);

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
    };

    recorder.onstop = () => {
      const actualMime = recorder.mimeType || mimeType || "video/webm";
      const ext = actualMime.includes("mp4") ? "mp4" : "webm";
      const blob = new Blob(chunksRef.current, { type: actualMime });
      const file = new File([blob], `live-video-${Date.now()}.${ext}`, { type: actualMime });
      const url = URL.createObjectURL(blob);
      setCapturedFile(file);
      setCapturedUrl(url);
      stopStream();
    };

    recorderRef.current = recorder;
    setSeconds(0);
    setRecording(true);
    recorder.start(250);

    timerRef.current = setInterval(() => {
      setSeconds((prev) => {
        if (prev + 1 >= 30) {
          stopVideoRecording();
          return 30;
        }
        return prev + 1;
      });
    }, 1000);
  };

  const stopVideoRecording = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state === "recording") {
      recorderRef.current.stop();
    }
    setRecording(false);
  };

  const handleConfirm = () => {
    if (!capturedFile) return;
    onCapture(capturedFile, mode);
    stopStream();
    onClose();
  };

  const handleDeviceFallback = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    onCapture(file, file.type.startsWith("video/") ? "video" : "photo");
    stopStream();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {mode === "video" ? (
              <Video className="w-4 h-4 text-blue-600" />
            ) : (
              <Camera className="w-4 h-4 text-blue-600" />
            )}
            <h3 className="text-sm font-bold text-slate-900">
              {mode === "video" ? "Record Live Video Evidence" : "Capture Live Photo Evidence"}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              stopStream();
              onClose();
            }}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {cameraError ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 space-y-3">
              <p className="font-semibold">{cameraError}</p>
              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-600 text-white font-semibold cursor-pointer">
                {mode === "video" ? <Video className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
                Open Device Camera / Gallery
                <input
                  type="file"
                  accept={mode === "video" ? "video/*" : "image/*"}
                  capture="environment"
                  onChange={handleDeviceFallback}
                  className="hidden"
                />
              </label>
            </div>
          ) : (
            <div className="relative rounded-2xl overflow-hidden bg-slate-950 aspect-video flex items-center justify-center">
              {capturedUrl ? (
                mode === "video" ? (
                  <video ref={playbackRef} src={capturedUrl} controls autoPlay className="w-full h-full object-contain" />
                ) : (
                  <img src={capturedUrl} alt="Captured preview" className="w-full h-full object-contain" />
                )
              ) : (
                <video ref={videoRef} muted playsInline className="w-full h-full object-cover" />
              )}

              {starting && (
                <span className="absolute text-xs font-semibold text-white bg-slate-900/70 px-3 py-1.5 rounded-full">
                  Starting camera...
                </span>
              )}

              {recording && (
                <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-rose-600 text-white text-xs font-bold flex items-center gap-2 shadow-md">
                  <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                  REC 00:{String(seconds).padStart(2, "0")} / 00:30
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            {!capturedUrl && !cameraError && (
              <div className="flex items-center gap-2">
                {mode === "photo" ? (
                  <button
                    type="button"
                    disabled={starting}
                    onClick={snapPhoto}
                    className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-2 disabled:opacity-50"
                  >
                    <Camera className="w-4 h-4" /> Take Photo
                  </button>
                ) : recording ? (
                  <button
                    type="button"
                    onClick={stopVideoRecording}
                    className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold flex items-center gap-2"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" /> Stop Recording
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={starting}
                    onClick={startVideoRecording}
                    className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-2 disabled:opacity-50"
                  >
                    <Video className="w-4 h-4" /> Start Recording (max 30s)
                  </button>
                )}
              </div>
            )}

            {capturedUrl && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={startCamera}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Retake
                </button>
                <button
                  type="button"
                  onClick={handleConfirm}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" /> Use {mode === "video" ? "Video" : "Photo"}
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                stopStream();
                onClose();
              }}
              className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 ml-auto"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
