import { useEffect, useRef, useState } from "react";
import "./date-time-field.css";

/** "261220261430" -> "26/12/2026, 14:30" */
function mask(raw: string) {
  const d = raw.replace(/\D/g, "").slice(0, 12);
  const seps = ["", "", "/", "", "/", "", "", "", ", ", "", ":", ""];
  return [...d].map((c, i) => seps[i] + c).join("");
}

/** "26/12/2026, 14:30" -> "2026-12-26T14:30", or "" if not a real date */
function toValue(text: string) {
  const m = text.match(/^(\d{2})\/(\d{2})\/(\d{4}), (\d{2}):(\d{2})$/);
  if (!m) return "";
  const [, dd, mm, yyyy, hh, min] = m;
  const date = new Date(+yyyy, +mm - 1, +dd);
  const valid =
    date.getFullYear() === +yyyy &&
    date.getMonth() === +mm - 1 &&
    date.getDate() === +dd &&
    +hh < 24 &&
    +min < 60;
  return valid ? `${yyyy}-${mm}-${dd}T${hh}:${min}` : "";
}

export function DateTimeField({ name, disabled }: { name: string; disabled?: boolean }) {
  const [text, setText] = useState("");
  const textRef = useRef<HTMLInputElement>(null);
  const pickerRef = useRef<HTMLInputElement>(null);
  const value = toValue(text);

  useEffect(() => {
    textRef.current?.setCustomValidity(
      text && !value ? "Enter a valid date as dd/mm/yyyy, hh:mm" : "",
    );
  }, [text, value]);

  return (
    <div className="cx-req-field">
      <label htmlFor={`${name}-text`}>Scheduled date &amp; time</label>
      <div className="cx-req-date">
        <input
          ref={textRef}
          id={`${name}-text`}
          type="text"
          inputMode="numeric"
          placeholder="dd/mm/yyyy, hh:mm"
          value={text}
          onChange={(e) => setText(mask(e.target.value))}
          required
          disabled={disabled}
        />
        <button
          type="button"
          className="cx-req-date-trigger"
          aria-label="Open calendar"
          disabled={disabled}
          onClick={() => pickerRef.current?.showPicker()}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <rect x="3" y="5" width="18" height="16" rx="2" />
            <path d="M3 10h18M8 3v4M16 3v4" />
          </svg>
        </button>
        {/* Native calendar only; this input also carries the submitted value */}
        <input
          ref={pickerRef}
          className="cx-req-date-native"
          type="datetime-local"
          name={name}
          value={value}
          onChange={(e) => {
            const [day, time] = e.target.value.split("T");
            setText(day ? mask(day.split("-").reverse().join("") + time.replace(":", "")) : "");
          }}
          tabIndex={-1}
          aria-hidden="true"
          disabled={disabled}
        />
      </div>
    </div>
  );
}