import type { OutlineOpinion } from "../../types/consultation.types";

type Draft = { choice?: OutlineOpinion; text: string };
type Props = {
  value: Draft;
  onChange: (value: Draft) => void;
  onSubmit: (choice: OutlineOpinion, comment: string) => void;
  disabled: boolean;
  submitting: boolean;
};

const choices: OutlineOpinion[] = ["Agree", "Partially agree", "Disagree"];

export function agreementLabel(value: string): string {
  if (value === "Agree with AI mask") return "Agree with draft mask";
  if (value === "Adjust mask") return "Adjust mask";
  return value || "—";
}

export function MemberPollPanel({ value, onChange, onSubmit, disabled, submitting }: Props) {
  return (
    <form className="member-poll-panel" onSubmit={event => {
      event.preventDefault();
      if (!disabled && value.choice) onSubmit(value.choice, value.text.trim());
    }}>
      <div className="poll-head">
        <h2>Your opinion</h2>
        <span id="outline-question">Do you agree with the suggested outline?</span>
      </div>
      <fieldset className="poll-group" aria-labelledby="outline-question" disabled={disabled}>
        <div className="poll-options">
          {choices.map(choice => (
            <button key={choice} type="button" aria-pressed={value.choice === choice}
              className={value.choice === choice ? "active" : ""}
              onClick={() => onChange({ ...value, choice })}>
              {choice}
            </button>
          ))}
        </div>
      </fieldset>
      <label className="poll-opinion">
        Comment (optional)
        <textarea placeholder="What should change? Which slices?" rows={5} maxLength={5000}
          disabled={disabled} value={value.text}
          onChange={event => onChange({ ...value, text: event.target.value })} />
      </label>
      <div className="poll-footer">
        <button type="submit" className="poll-submit" disabled={disabled || !value.choice}>
          {submitting ? "Submitting…" : "Submit opinion"}
        </button>
        <small>You can change it until the chair finalizes.</small>
      </div>
    </form>
  );
}
