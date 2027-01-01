import { useCallback, useEffect, useRef, useState } from "react";

export type Input = "audio" | "video";
export type Device = Input | "speaker";
export type Devices = Record<Input, boolean> & {
  selected?: Record<Device, string>;
};

export const deviceRows = [
  ["audio", "Microphone", "audioinput"],
  ["video", "Camera", "videoinput"],
  ["speaker", "Speaker", "audiooutput"],
] as const;

export function useMeetingDevices(remote: boolean) {
  const [selected, setSelected] = useState({ audio: "", video: "", speaker: "" });
  const [available, setAvailable] = useState<MediaDeviceInfo[]>([]);
  const revision = useRef(0);
  const canRouteSound = typeof HTMLMediaElement.prototype.setSinkId === "function";
  const refresh = useCallback(async () => {
    const id = ++revision.current;
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      if (id === revision.current) setAvailable(devices);
    } catch {
      // Keep the current selection when enumeration is temporarily blocked.
    }
  }, []);

  useEffect(() => {
    if (!remote) return;
    void refresh();
    const media = navigator.mediaDevices;
    media?.addEventListener?.("devicechange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      revision.current++;
      media?.removeEventListener?.("devicechange", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [remote, refresh]);

  function options(kind: MediaDeviceKind) {
    return available.filter((item) => item.kind === kind && item.deviceId && item.deviceId !== "default");
  }

  const missing = deviceRows.filter(([key, , kind]) =>
    selected[key] && !options(kind).some((item) => item.deviceId === selected[key]),
  );
  const hidden = available.some((item) => !item.label || !item.deviceId);
  return { selected, setSelected, refresh, options, missing, hidden, canRouteSound };
}

// Route the test tone through the same browser output API as LiveKit's remote audio.
export async function playSpeakerTest(deviceId: string) {
  const context = new AudioContext();
  const player = new Audio();
  try {
    const tone = context.createOscillator();
    const gain = context.createGain();
    const output = context.createMediaStreamDestination();
    player.srcObject = output.stream;
    if (deviceId) await player.setSinkId(deviceId);
    await context.resume();
    await player.play();
    gain.gain.value = 0.05;
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.45);
    tone.connect(gain).connect(output);
    await new Promise<void>((resolve) => {
      tone.onended = () => resolve();
      tone.start();
      tone.stop(context.currentTime + 0.5);
    });
  } finally {
    player.pause();
    player.srcObject = null;
    await context.close();
  }
}
