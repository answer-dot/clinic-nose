import { useState, useEffect } from "react";
import { Clock, Users } from "lucide-react";

interface GroupBuyBannerProps {
  endDate?: Date;
  targetQuantity?: number;
  currentParticipants?: number;
  groupBuyPrice?: number;
  originalPrice?: number;
  totalAmount?: number;
}

// 카운트다운 타이머 - 텀블벅 스타일
const CountdownTimer = ({ endDate }: { endDate: Date }) => {
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });

  useEffect(() => {
    const calculateTimeLeft = () => {
      const difference = endDate.getTime() - new Date().getTime();
      if (difference > 0) {
        setTimeLeft({
          days: Math.floor(difference / (1000 * 60 * 60 * 24)),
          hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
          minutes: Math.floor((difference / 1000 / 60) % 60),
          seconds: Math.floor((difference / 1000) % 60),
        });
      }
    };

    calculateTimeLeft();
    const timer = setInterval(calculateTimeLeft, 1000);
    return () => clearInterval(timer);
  }, [endDate]);

  // 총 남은 시간을 문자열로 표현
  const formatTimeString = () => {
    if (timeLeft.days > 0) {
      return `${timeLeft.days}일 ${timeLeft.hours}시간`;
    }
    if (timeLeft.hours > 0) {
      return `${timeLeft.hours}시간 ${timeLeft.minutes}분`;
    }
    return `${timeLeft.minutes}분 ${timeLeft.seconds}초`;
  };

  return (
    <div className="flex items-center gap-1.5">
      <Clock className="w-4 h-4 text-muted-foreground" />
      <span className="font-semibold text-foreground">{formatTimeString()}</span>
    </div>
  );
};

const GroupBuyBanner = ({
  endDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
  targetQuantity = 100,
  currentParticipants = 67,
  totalAmount = 2847000,
}: GroupBuyBannerProps) => {
  const progressPercent = Math.min((currentParticipants / targetQuantity) * 100, 100);

  // 금액 포맷팅
  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat("ko-KR").format(amount);
  };

  return (
    <div className="bg-background py-5 px-4 space-y-4">
      {/* 상단: 달성 (왼쪽) + 퍼센트 (오른쪽) */}
      <div className="flex items-center justify-between">
        <span className="text-base font-medium text-foreground">달성</span>
        <span 
          className="text-3xl font-bold"
          style={{ color: "#ff4b4b" }}
        >
          {progressPercent.toFixed(0)}%
        </span>
      </div>

      {/* 얇고 긴 레드 프로그레스 바 */}
      <div className="w-full h-1 bg-muted rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500 ease-out"
          style={{ 
            width: `${progressPercent}%`,
            backgroundColor: "#ff4b4b"
          }}
        />
      </div>

      {/* 하단: 모인 금액 | 참여 인원 | 남은 시간 */}
      <div className="flex items-start justify-between pt-2">
        {/* 모인 금액 */}
        <div className="flex flex-col">
          <span className="text-xs text-muted-foreground mb-1">모인 금액</span>
          <span className="text-base font-semibold text-foreground">
            {formatAmount(totalAmount)}원
          </span>
        </div>

        {/* 구분선 */}
        <div className="h-10 w-px bg-border mx-2" />

        {/* 참여 인원 */}
        <div className="flex flex-col items-center">
          <span className="text-xs text-muted-foreground mb-1">참여 인원</span>
          <div className="flex items-center gap-1">
            <Users className="w-4 h-4 text-muted-foreground" />
            <span className="text-base font-semibold text-foreground">
              {currentParticipants}명
            </span>
          </div>
        </div>

        {/* 구분선 */}
        <div className="h-10 w-px bg-border mx-2" />

        {/* 남은 시간 */}
        <div className="flex flex-col items-end">
          <span className="text-xs text-muted-foreground mb-1">남은 시간</span>
          <CountdownTimer endDate={endDate} />
        </div>
      </div>
    </div>
  );
};

export default GroupBuyBanner;
