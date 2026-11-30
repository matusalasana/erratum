import { AlertCircle, LoaderCircle, Search } from "lucide-react";

export function LoadingState({ label = "Loading workspace data…" }: { label?: string }) {
  return <div className="feedback" role="status"><LoaderCircle className="spin" size={18} />{label}</div>;
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="feedback feedback--error" role="alert">
      <AlertCircle size={18} />
      <span>{message}</span>
      {onRetry && <button className="button button--secondary button--small" onClick={onRetry}>Retry</button>}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="empty-state">
      <span className="empty-state__icon"><Search size={18} /></span>
      <h2>{title}</h2>
      <p>{description}</p>
      {action}
    </div>
  );
}
