import { requireAdmin } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";

const DEAL_STAGES = [
  { stage: "Lead", probability: 10, variant: "muted" as const },
  { stage: "Qualified", probability: 25, variant: "primary" as const },
  { stage: "Proposal Sent", probability: 50, variant: "primary" as const },
  { stage: "Negotiation", probability: 75, variant: "accent" as const },
  { stage: "Closed Won", probability: 100, variant: "secondary" as const },
  { stage: "Closed Lost", probability: 0, variant: "destructive" as const },
];

export default async function SettingsPage() {
  await requireAdmin();

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold text-foreground mb-6">Settings</h1>

      <div className="border border-border bg-card max-w-lg">
        <div className="px-6 py-4 border-b border-border">
          <h2 className="font-semibold text-foreground">Deal Stages</h2>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted border-b border-border">
              <th className="text-left px-4 py-3 text-xs font-medium uppercase text-muted-foreground">
                Stage
              </th>
              <th className="text-right px-4 py-3 text-xs font-medium uppercase text-muted-foreground font-mono">
                Default Probability
              </th>
            </tr>
          </thead>
          <tbody>
            {DEAL_STAGES.map((item) => (
              <tr
                key={item.stage}
                className="border-b border-border last:border-0"
              >
                <td className="px-4 py-3">
                  <Badge variant={item.variant}>{item.stage}</Badge>
                </td>
                <td className="px-4 py-3 text-right font-mono">
                  {item.probability}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="px-6 py-3 bg-muted border-t border-border">
          <p className="text-xs text-muted-foreground">
            Stages are defined in code for now.
          </p>
        </div>
      </div>
    </div>
  );
}
