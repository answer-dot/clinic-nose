import { Bell, Check, ShoppingCart, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useNotifications } from "@/contexts/NotificationContext";
import { useNavigate } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import { ko } from "date-fns/locale";

export function AdminNotificationBell() {
  const navigate = useNavigate();
  const {
    unreadCount,
    notifications,
    markAllAsRead,
  } = useNotifications();

  const handleGoToOrders = () => {
    markAllAsRead();
    navigate("/admin/orders");
  };

  const handleNotificationClick = (notification: { id: string; type: string }) => {
    if (notification.type === "inquiry") {
      navigate("/admin/inquiries");
    } else {
      navigate("/admin/orders");
    }
  };

  const formatTime = (date: Date) => {
    return formatDistanceToNow(date, { addSuffix: true, locale: ko });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="w-5 h-5" />
          {unreadCount > 0 && (
            <span className="absolute top-0.5 right-0.5 min-w-[18px] h-[18px] px-1 bg-destructive text-destructive-foreground text-[10px] font-bold rounded-full flex items-center justify-center">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <div className="p-3 border-b border-border">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-sm">알림 센터</h3>
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 text-xs text-muted-foreground hover:text-foreground"
                onClick={markAllAsRead}
              >
                <Check className="w-3 h-3 mr-1" />
                모두 읽음
              </Button>
            )}
          </div>
        </div>

        {/* Notification List */}
        <div className="max-h-[300px] overflow-y-auto">
          {notifications.length > 0 ? (
            notifications.map((notification) => (
              <DropdownMenuItem
                key={notification.id}
                className="flex items-start gap-3 p-3 cursor-pointer hover:bg-muted/50"
                onClick={() => handleNotificationClick(notification)}
              >
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
                  notification.type === "inquiry" ? "bg-blue-500/10" : "bg-primary/10"
                }`}>
                  {notification.type === "inquiry" ? (
                    <MessageSquare className="w-4 h-4 text-blue-500" />
                  ) : (
                    <ShoppingCart className="w-4 h-4 text-primary" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 bg-destructive rounded-full flex-shrink-0" />
                    <span className="text-sm font-medium text-foreground truncate">
                      {notification.title} {notification.message}
                    </span>
                  </div>
                  {notification.orderNumber && (
                    <p className="text-xs text-muted-foreground mt-0.5 pl-4">
                      주문번호: {notification.orderNumber}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground mt-1 pl-4">
                    {formatTime(notification.createdAt)}
                  </p>
                </div>
              </DropdownMenuItem>
            ))
          ) : (
            <div className="p-6 text-center">
              <div className="w-12 h-12 bg-muted/50 rounded-full flex items-center justify-center mx-auto mb-3">
                <Bell className="w-6 h-6 text-muted-foreground" />
              </div>
              <p className="text-sm text-muted-foreground">
                새로운 알림이 없습니다
              </p>
            </div>
          )}
        </div>

        {notifications.length > 0 && (
          <>
            <DropdownMenuSeparator />
            <div className="p-2">
              <Button
                variant="ghost"
                size="sm"
                className="w-full text-xs text-muted-foreground hover:text-foreground"
                onClick={handleGoToOrders}
              >
                전체 주문 보기
              </Button>
            </div>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
