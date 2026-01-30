import { Building2, CreditCard, User, Copy, Info } from "lucide-react";
import { useBankAccount } from "@/hooks/useBankAccount";
import { toast } from "sonner";
interface BankAccountInfoProps {
  showTitle?: boolean;
  showNotice?: boolean;
  variant?: "default" | "compact";
}
const BankAccountInfo = ({
  showTitle = true,
  showNotice = true,
  variant = "default"
}: BankAccountInfoProps) => {
  const {
    data: bankAccount,
    isLoading
  } = useBankAccount();
  const handleCopyAccount = () => {
    if (bankAccount?.bank_account) {
      navigator.clipboard.writeText(bankAccount.bank_account);
      toast.success("계좌번호가 복사되었습니다.");
    }
  };
  if (isLoading) {
    return <div className="animate-pulse space-y-2 p-4 bg-muted/30 rounded-xl">
        <div className="h-4 bg-muted rounded w-24" />
        <div className="h-6 bg-muted rounded w-48" />
        <div className="h-4 bg-muted rounded w-32" />
      </div>;
  }

  // 계좌 정보가 없으면 표시하지 않음
  if (!bankAccount?.bank_name || !bankAccount?.bank_account || !bankAccount?.bank_holder) {
    return null;
  }
  if (variant === "compact") {
    return <div className="p-3 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs text-blue-600 dark:text-blue-400 font-medium">입금 계좌</p>
            <p className="font-bold text-blue-800 dark:text-blue-300">
              {bankAccount.bank_name} {bankAccount.bank_account}
            </p>
            <p className="text-xs text-blue-600 dark:text-blue-400">
              예금주: {bankAccount.bank_holder}
            </p>
          </div>
          <button onClick={handleCopyAccount} className="p-2 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded-full transition-colors" title="계좌번호 복사">
            <Copy className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </button>
        </div>
      </div>;
  }
  return <div className="bg-gradient-to-br from-blue-50 to-sky-50 dark:from-blue-950/40 dark:to-sky-950/40 border border-blue-200 dark:border-blue-800 rounded-xl p-5 space-y-4 text-left">
      {showTitle && <h3 className="font-bold text-blue-800 dark:text-blue-300 flex items-center gap-2">
          <Building2 className="w-5 h-5" />
          무통장 입금 계좌 안내
        </h3>}

      <div className="bg-white/80 dark:bg-slate-900/50 rounded-lg p-4 space-y-3">
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <p className="text-xs text-muted-foreground">은행명</p>
            <p className="font-bold text-lg">{bankAccount.bank_name}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex-1">
            <p className="text-xs text-muted-foreground">계좌번호</p>
            <div className="flex items-center gap-2">
              <p className="font-mono font-bold text-lg tracking-wide">{bankAccount.bank_account}</p>
              <button onClick={handleCopyAccount} className="p-1.5 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded-full transition-colors" title="계좌번호 복사">
                <Copy className="w-4 h-4 text-blue-500" />
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex-1">
            <p className="text-xs text-muted-foreground">예금주</p>
            <p className="font-bold text-lg">{bankAccount.bank_holder}</p>
          </div>
        </div>
      </div>

      {showNotice && <div className="flex items-start gap-2 text-xs text-blue-700 dark:text-blue-400 bg-blue-100/50 dark:bg-blue-900/30 p-3 rounded-lg text-left">
          <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <p>
            입금 확인 후 배송이 시작됩니다. 주문자와 입금자명이 다를 경우 고객센터로 연락 바랍니다.
          </p>
        </div>}
    </div>;
};
export default BankAccountInfo;