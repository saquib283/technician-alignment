import { LucideIcon } from 'lucide-react';

interface PageHeaderProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
}

export function PageHeader({ title, description, icon: Icon }: PageHeaderProps) {
  return (
    <div className="flex items-start gap-4 mb-6">
      {Icon && (
        <div className="bg-brand-50 text-brand-600 p-3 rounded-xl ring-1 ring-inset ring-brand-600/10 hidden sm:flex shrink-0">
          <Icon className="w-6 h-6" />
        </div>
      )}
      <div>
        <h1 className="text-2xl font-bold font-heading text-slate-900 tracking-tight">
          {title}
        </h1>
        {description && (
          <p className="text-sm text-slate-500 mt-1 max-w-2xl leading-relaxed">
            {description}
          </p>
        )}
      </div>
    </div>
  );
}
