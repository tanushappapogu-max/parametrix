interface DesignPlan {
  title: string;
  overview: string;
  steps: Array<{ id: string; action: string; tool: string }>;
  materials: string[];
  complexity: 'simple' | 'medium' | 'complex';
}

interface PlanViewerProps {
  plan: DesignPlan;
  onApprove?: () => void;
}

const TOOL_ICONS: Record<string, string> = {
  build_parametric_model: '🔨',
  apply_parameter_changes: '🔧',
  add_feature: '✨',
  apply_material: '🎨',
  validate_design: '✅',
  render_view: '📷',
  plan_design: '📋',
};

export function PlanViewer({ plan, onApprove: _onApprove }: PlanViewerProps) {
  const complexityColor = {
    simple: 'text-green-600 bg-green-50',
    medium: 'text-amber-600 bg-amber-50',
    complex: 'text-red-600 bg-red-50',
  }[plan.complexity];

  return (
    <div className="space-y-3 rounded-xl border bg-card p-4 text-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-base font-semibold">📋 {plan.title}</p>
          <p className="mt-0.5 text-muted-foreground">{plan.overview}</p>
        </div>
        <span
          className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${complexityColor}`}
        >
          {plan.complexity}
        </span>
      </div>

      <div>
        <p className="mb-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Build Steps
        </p>
        <ol className="space-y-1.5">
          {plan.steps.map((step, i) => (
            <li key={step.id} className="flex items-start gap-2">
              <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium">
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <span className="text-foreground">{step.action}</span>
                <span className="ml-1.5 text-xs text-muted-foreground">
                  {TOOL_ICONS[step.tool] ?? '⚙️'}
                </span>
              </div>
            </li>
          ))}
        </ol>
      </div>

      {plan.materials.length > 0 && (
        <div>
          <p className="mb-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Materials
          </p>
          <div className="flex flex-wrap gap-1">
            {plan.materials.map((mat) => (
              <span
                key={mat}
                className="rounded-full bg-muted px-2 py-0.5 text-xs text-foreground"
              >
                🎨 {mat}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
