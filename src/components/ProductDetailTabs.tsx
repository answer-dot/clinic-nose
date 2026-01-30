interface ProductDetailTabsProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  reviewCount: number;
  inquiryCount: number;
}

const ProductDetailTabs = ({
  activeTab,
  onTabChange,
  reviewCount,
  inquiryCount,
}: ProductDetailTabsProps) => {
  const tabs = [
    { id: "detail", label: "상세정보" },
    { id: "review", label: `후기(${reviewCount})` },
    { id: "inquiry", label: `문의(${inquiryCount})` },
    { id: "guide", label: "안내" },
  ];

  return (
    <div className="sticky top-0 z-30 bg-background border-b border-border">
      <div className="flex">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`flex-1 py-3.5 text-sm font-medium transition-colors relative ${
              activeTab === tab.id
                ? "text-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab.label}
            {activeTab === tab.id && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />
            )}
          </button>
        ))}
      </div>
    </div>
  );
};

export default ProductDetailTabs;
