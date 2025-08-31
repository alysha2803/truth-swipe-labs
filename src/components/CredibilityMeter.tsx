import { CheckCircle, AlertTriangle, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export type CredibilityScore = "credible" | "unclear" | "false";

interface CredibilityMeterProps {
  score: CredibilityScore;
  percentage: number;
  className?: string;
  showPercentage?: boolean;
}

const credibilityConfig = {
  credible: {
    icon: CheckCircle,
    label: "Likely True",
    emoji: "✅",
    color: "credible",
  },
  unclear: {
    icon: AlertTriangle,
    label: "Needs Context",
    emoji: "⚠️",
    color: "unclear",
  },
  false: {
    icon: XCircle,
    label: "Likely False", 
    emoji: "❌",
    color: "false",
  },
};

export const CredibilityMeter = ({ 
  score, 
  percentage, 
  className,
  showPercentage = true 
}: CredibilityMeterProps) => {
  const config = credibilityConfig[score];
  const Icon = config.icon;

  return (
    <div className={cn("flex items-center gap-3", className)}>
      {/* Visual Meter */}
      <div className="relative w-16 h-3 bg-muted rounded-full overflow-hidden">
        <div 
          className={cn(
            "absolute left-0 top-0 h-full transition-all duration-700 ease-out rounded-full",
            score === "credible" && "bg-credible shadow-credible",
            score === "unclear" && "bg-unclear shadow-unclear", 
            score === "false" && "bg-false shadow-false"
          )}
          style={{ width: `${percentage}%` }}
        />
      </div>

      {/* Badge */}
      <div className={cn("credibility-badge", score)}>
        <Icon className="w-4 h-4" />
        <span className="font-medium">{config.label}</span>
        <span className="text-lg">{config.emoji}</span>
      </div>

      {/* Percentage */}
      {showPercentage && (
        <span className="text-sm font-medium text-muted-foreground">
          {percentage}%
        </span>
      )}
    </div>
  );
};