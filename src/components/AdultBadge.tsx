import { cn } from "@/lib/utils";

interface AdultBadgeProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const AdultBadge = ({ size = "md", className }: AdultBadgeProps) => {
  const sizeClasses = {
    sm: "w-6 h-6 text-[10px]",
    md: "w-8 h-8 text-xs",
    lg: "w-10 h-10 text-sm",
  };

  return (
    <div
      className={cn(
        "bg-red-600 rounded-full flex items-center justify-center text-white font-bold shadow-md",
        sizeClasses[size],
        className
      )}
      title="19세 미만 판매금지"
    >
      19
    </div>
  );
};

export default AdultBadge;
