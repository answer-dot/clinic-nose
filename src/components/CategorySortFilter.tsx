import { useState } from "react";
import { ChevronDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export type SortOption = "newest" | "popular" | "price-low" | "price-high";

interface CategorySortFilterProps {
  totalCount: number;
  currentSort: SortOption;
  onSortChange: (sort: SortOption) => void;
}

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "newest", label: "신상품순" },
  { value: "popular", label: "인기순" },
  { value: "price-low", label: "낮은가격순" },
  { value: "price-high", label: "높은가격순" },
];

const CategorySortFilter = ({
  totalCount,
  currentSort,
  onSortChange,
}: CategorySortFilterProps) => {
  const currentLabel = SORT_OPTIONS.find((o) => o.value === currentSort)?.label || "신상품순";

  return (
    <div className="flex items-center justify-between px-4 py-3">
      {/* 상품 개수 */}
      <span className="text-sm text-muted-foreground">
        <span className="text-foreground font-medium">{totalCount}</span>
        개의 상품
      </span>

      {/* 정렬 드롭다운 */}
      <DropdownMenu>
        <DropdownMenuTrigger className="flex items-center gap-1 text-sm text-foreground hover:text-primary transition-colors">
          {currentLabel}
          <ChevronDown className="w-4 h-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-[120px]">
          {SORT_OPTIONS.map((option) => (
            <DropdownMenuItem
              key={option.value}
              onClick={() => onSortChange(option.value)}
              className={currentSort === option.value ? "bg-muted font-medium" : ""}
            >
              {option.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};

export default CategorySortFilter;