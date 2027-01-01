import { Icon } from "./WorkspacePrimitives";
import "./loading-screen.css";

type LoadingScreenProps = {
  message: string;
  onBack?: () => void;
};

export function LoadingScreen({ message, onBack }: LoadingScreenProps) {
  return (
    <section className="loading-screen" data-ui-region="content" data-state="loading">
      <div className="loading-screen__body">
        <span className="loading-screen__mark" aria-hidden="true">
          <Icon name={onBack ? "people" : "activity"} size={24} />
        </span>
        <div className="loading-screen__copy">
          <h1>{onBack ? "Consultation" : "UDA-StrokeSeg"}</h1>
          <p role="status">{message}</p>
        </div>
        {onBack && (
          <button type="button" className="secondary-button" onClick={onBack}>
            Back to consultations
          </button>
        )}
      </div>
    </section>
  );
}
