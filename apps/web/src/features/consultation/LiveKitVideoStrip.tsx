import { Icon } from "../shared/WorkspacePrimitives";
import type { Devices } from "./useMeetingDevices";
import { useEffect, useReducer, useRef, useState } from "react";
import { Room, RoomEvent, Track } from "livekit-client";
import type { LiveKitJoinPayload, MeetingDevices } from "../../types/consultation.types";

function Feed({ track, name }: { track: Track; name: string }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = track.attach();
    host.current?.append(element);
    return () => {
      track.detach(element);
      element.remove();
    };
  }, [track]);
  return <div ref={host}>{track.kind === Track.Kind.Video &&
    <span>{name}{track.source === Track.Source.ScreenShare ? " - Screen" : ""}</span>}</div>;
}

export function LiveKitVideoStrip({ connection, retry, devices, signal, raised, onDevices }: {
  onDevices: (devices: MeetingDevices) => void;
  signal: (value: string) => void;
  raised: boolean;
  devices: Devices;
  connection: LiveKitJoinPayload | null;
  retry: () => Promise<void>;
}) {
  const [room, setRoom] = useState<Room>();
  const [status, setStatus] = useState("Connecting");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [layout, setLayout] = useState("Canvas");
  const [reactions, setReactions] = useState(false);
  const [speaker, setSpeaker] = useState("");
  const [, refresh] = useReducer((n: number) => n + 1, 0);

  useEffect(() => {
    if (!room || status !== "connected") {
      onDevices(new Map());
      return;
    }
    const sync = () => {
      const people = [room.localParticipant, ...room.remoteParticipants.values()];
      onDevices(new Map(people.map((person) => [
        person.identity,
        { mic: person.isMicrophoneEnabled, camera: person.isCameraEnabled },
      ])));
    };
    sync();
    const events = [
      RoomEvent.ParticipantConnected, RoomEvent.ParticipantDisconnected,
      RoomEvent.TrackPublished, RoomEvent.TrackUnpublished,
      RoomEvent.TrackMuted, RoomEvent.TrackUnmuted,
      RoomEvent.LocalTrackPublished, RoomEvent.LocalTrackUnpublished,
    ] as const;
    for (const event of events) room.on(event, sync);
    return () => {
      for (const event of events) room.off(event, sync);
      onDevices(new Map());
    };
  }, [room, status, onDevices]);

  useEffect(() => {
    setError("");
    setSpeaker("");
    setLayout("Canvas");
    setReactions(false);
    setRoom(undefined);
    if (!connection) {
      setStatus("Media unavailable");
      return;
    }
    const { url, token } = connection;
    if (location.protocol === "https:" && !url.startsWith("wss://")) {
      setStatus("Secure media URL required");
      return;
    }
    const choice = devices.selected;
    const client = new Room({
      audioCaptureDefaults: choice?.audio ? { deviceId: { exact: choice.audio } } : undefined,
      videoCaptureDefaults: choice?.video ? { deviceId: { exact: choice.video } } : undefined,
      audioOutput: choice?.speaker ? { deviceId: choice.speaker } : undefined,
    });
    setStatus("Connecting");
    let active = true;
    const update = () => { if (active) refresh(); };
    client.on(RoomEvent.ActiveSpeakersChanged, people => active && setSpeaker(people[0]?.identity ?? ""))
      .on(RoomEvent.TrackSubscribed, update)
      .on(RoomEvent.TrackUnsubscribed, update)
      .on(RoomEvent.TrackMuted, update)
      .on(RoomEvent.TrackUnmuted, update)
      .on(RoomEvent.LocalTrackPublished, update)
      .on(RoomEvent.LocalTrackUnpublished, update)
      .on(RoomEvent.AudioPlaybackStatusChanged, update)
      .on(RoomEvent.ConnectionStateChanged, state => {
        if (active) setStatus(state);
      })
      .on(RoomEvent.Disconnected, () => {
        if (active) setRoom(undefined);
      });
    // StrictMode can clean up this mount before the connection starts.
    void Promise.resolve().then(async () => {
      if (!active) return;
      await client.connect(url, token);
      if (active) {
        setStatus("connected");
        setRoom(client);
        const local = client.localParticipant;
        if (devices.audio && devices.video) {
          void run(() => local.enableCameraAndMicrophone());
        } else if (devices.audio) {
          void run(() => local.setMicrophoneEnabled(true));
        } else if (devices.video) {
          void run(() => local.setCameraEnabled(true));
        }
      }
      else void client.disconnect();
    }).catch(() => {
      if (active) setStatus("Connection failed");
    });
    return () => {
      active = false;
      client.removeAllListeners();
      void client.disconnect();
    };
  }, [connection, devices]);

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (cause) {
      const reason = cause instanceof Error ? cause.name : "";
      setError(reason === "NotAllowedError" ? "Allow camera and microphone access in your browser."
        : reason === "OverconstrainedError" || reason === "NotFoundError"
          ? "Selected device unavailable. Reconnect it or rejoin with another device."
        : reason === "NotReadableError" ? "Device busy. Close other apps using it and retry."
        : "Could not publish media. Check the connection and retry.");
      if (import.meta.env.DEV) console.warn("Media action failed", reason, cause instanceof Error ? cause.message : "");

    } finally {
      setBusy(false);
    }
  }

  const local = room?.localParticipant;
  const people = room && local ? [...room.remoteParticipants.values(), local] : [];
  const featured = people.find(person => person.identity === speaker && person.isCameraEnabled)
    ?? people.find(person => person.isCameraEnabled);
  return <section className="media-video-strip" data-layout={layout} aria-label="Consultation media">
    {status !== "connected" && <em role="status">{status}</em>}
    {room && local ? <>
      <div className="media-controls">
        {([
          ["Mic", local.isMicrophoneEnabled, () => local.setMicrophoneEnabled(!local.isMicrophoneEnabled)],
          ["Cam", local.isCameraEnabled, () => local.setCameraEnabled(!local.isCameraEnabled)],
          ["Share", local.isScreenShareEnabled, () => local.setScreenShareEnabled(!local.isScreenShareEnabled)],
        ] as const).map(([label, enabled, toggle]) =>
          <button key={label} className="secondary-button" disabled={busy}
            onClick={() => void run(toggle)} type="button"><Icon name={label === "Mic" ? "mic" : label === "Cam" ? "camera" : "monitor"} size={16}/>{label === "Mic" ? enabled ? "Mute" : "Unmute" : label === "Cam" ? enabled ? "Stop camera" : "Start camera" : enabled ? "Stop sharing" : "Share screen"}</button>)}
        <button aria-pressed={raised} onClick={() => signal(raised ? "lower" : "raise")}><Icon name="hand" size={16}/>{raised ? "Lower hand" : "Raise hand"}</button>
        <button aria-expanded={reactions} onClick={() => setReactions(!reactions)}><Icon name="reaction" size={16}/>React</button>
        {reactions && <div className="cx-reactions" role="group" aria-label="Reactions">
          {["👍","👏","❤️","👋"].map(icon => <button key={icon} onClick={() => { signal(icon); setReactions(false); }}>{icon}</button>)}
        </div>}
        {!room.canPlaybackAudio && <button type="button" className="secondary-button"
          onClick={() => void run(() => room.startAudio())}>Enable sound</button>}
      </div>
      <div className="cx-feeds">{people.flatMap(person =>
        [...person.trackPublications.values()].map(({ track, trackSid, isMuted }) =>
          track && !isMuted && (track.kind === Track.Kind.Audio || layout !== "Speaker" || person === featured || track.source === Track.Source.ScreenShare) && !(person === local && track.kind === Track.Kind.Audio)
            ? <Feed key={trackSid} track={track} name={person.name || person.identity} /> : null))}
        {layout !== "Canvas" && !people.some(person => person.isCameraEnabled || person.isScreenShareEnabled) && <span>No video shared</span>}
      </div>
    </> : status !== "Connecting" && status !== "connecting" &&
      <button type="button" className="secondary-button" disabled={busy}
        onClick={() => void run(retry)}>Retry media</button>}
    {error && <p role="alert">{error}</p>}
  </section>;
}
