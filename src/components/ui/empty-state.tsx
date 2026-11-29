import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  action?: ReactNode;
}

export function EmptyState({ icon: Icon, title, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
      <div className="rounded-full bg-surface-raised p-3">
        <Icon className="h-5 w-5 text-muted" />
      </div>
      <p className="max-w-xs text-sm text-muted">{title}</p>
      {action}
    </div>
  );
}
