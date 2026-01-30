import { useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Edit2, Plus, ChevronDown, ChevronRight, Trash2 } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { Category } from "@/hooks/useCategories";

interface SortableCategoryItemProps {
  category: Category;
  childCategories?: Category[];
  onToggleActive: (category: Category) => void;
  onEdit: (category: Category) => void;
  onAddSubcategory?: (parentId: string, name: string) => Promise<void>;
  onDeleteSubcategory?: (subcategory: Category) => Promise<void>;
}

export const SortableCategoryItem = ({
  category,
  childCategories = [],
  onToggleActive,
  onEdit,
  onAddSubcategory,
  onDeleteSubcategory,
}: SortableCategoryItemProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isAddingChild, setIsAddingChild] = useState(false);
  const [newChildName, setNewChildName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: category.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const handleAddChild = async () => {
    if (!newChildName.trim() || !onAddSubcategory) return;
    
    setIsSubmitting(true);
    try {
      await onAddSubcategory(category.id, newChildName.trim());
      setNewChildName("");
      setIsAddingChild(false);
      setIsExpanded(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteChild = async (subcategory: Category) => {
    if (!onDeleteSubcategory) return;
    if (!confirm(`'${subcategory.name}' 중분류를 삭제하시겠습니까?`)) return;
    
    await onDeleteSubcategory(subcategory);
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "border rounded-lg bg-card",
        isDragging && "opacity-50 shadow-lg"
      )}
    >
      {/* Category Header */}
      <div className="flex items-center gap-3 p-3 md:p-4">
        <button
          className="touch-none cursor-grab active:cursor-grabbing p-1 hover:bg-muted rounded"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="w-5 h-5 text-muted-foreground" />
        </button>
        
        {/* Expand/Collapse Button */}
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="p-1 hover:bg-muted rounded transition-colors"
        >
          {isExpanded ? (
            <ChevronDown className="w-4 h-4 text-muted-foreground" />
          ) : (
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          )}
        </button>
        
        <div className="flex-1">
          <span className="font-semibold text-primary">{category.name}</span>
        </div>
        
        <span className="text-xs text-muted-foreground hidden sm:block">
          {category.path}
        </span>
        
        <Switch
          checked={category.is_active}
          onCheckedChange={() => onToggleActive(category)}
        />
        
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={() => onEdit(category)}
        >
          <Edit2 className="w-4 h-4" />
        </Button>
      </div>

      {/* Expanded Content - Subcategories */}
      {isExpanded && (
        <div className="border-t bg-muted/30 p-3 space-y-2">
          {/* Existing Subcategories */}
          {childCategories.length > 0 ? (
            <div className="space-y-1">
              {childCategories.map((child) => (
                <div
                  key={child.id}
                  className="flex items-center gap-2 py-2 px-3 bg-background rounded-lg border"
                >
                  <span className="text-sm text-muted-foreground">└</span>
                  <span className="flex-1 text-sm font-medium">{child.name}</span>
                  <span className="text-xs text-muted-foreground hidden sm:block">
                    {child.slug}
                  </span>
                  <Switch
                    checked={child.is_active ?? true}
                    onCheckedChange={() => onToggleActive(child)}
                    className="scale-75"
                  />
                  {onDeleteSubcategory && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10"
                      onClick={() => handleDeleteChild(child)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground text-center py-2">
              등록된 중분류가 없습니다.
            </p>
          )}

          {/* Add Subcategory */}
          {isAddingChild ? (
            <div className="flex items-center gap-2 mt-2">
              <Input
                value={newChildName}
                onChange={(e) => setNewChildName(e.target.value)}
                placeholder="중분류 이름"
                className="flex-1 h-9 text-sm"
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleAddChild();
                  if (e.key === "Escape") {
                    setIsAddingChild(false);
                    setNewChildName("");
                  }
                }}
                autoFocus
              />
              <Button
                size="sm"
                className="h-9"
                onClick={handleAddChild}
                disabled={isSubmitting || !newChildName.trim()}
              >
                {isSubmitting ? "추가중..." : "추가"}
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-9"
                onClick={() => {
                  setIsAddingChild(false);
                  setNewChildName("");
                }}
              >
                취소
              </Button>
            </div>
          ) : (
            <Button
              variant="outline"
              size="sm"
              className="w-full h-9 text-sm"
              onClick={() => setIsAddingChild(true)}
            >
              <Plus className="w-4 h-4 mr-1" />
              중분류 추가
            </Button>
          )}
        </div>
      )}
    </div>
  );
};
