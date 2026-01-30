import { useState } from "react";
import { ChevronLeft, Send } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCreateInquiry } from "@/hooks/useInquiries";
import { useAuth } from "@/hooks/useAuth";

const Inquiry = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const createInquiry = useCreateInquiry();
  
  const [formData, setFormData] = useState({
    name: "",
    email: user?.email || "",
    phone: "",
    subject: "",
    message: "",
    reply_method: "email",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    await createInquiry.mutateAsync({
      ...formData,
      user_id: user?.id,
    });

    setFormData({
      name: "",
      email: user?.email || "",
      phone: "",
      subject: "",
      message: "",
      reply_method: "email",
    });
    
    navigate("/support");
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border z-10">
        <div className="flex items-center gap-3 px-4 py-3">
          <Link to="/support" className="p-1">
            <ChevronLeft className="w-6 h-6" />
          </Link>
          <h1 className="text-lg font-bold">1:1 문의</h1>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="p-4 space-y-4">
        <div className="space-y-2">
          <Label htmlFor="name">이름 *</Label>
          <Input
            id="name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="홍길동"
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">이메일 *</Label>
          <Input
            id="email"
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            placeholder="example@email.com"
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="phone">연락처</Label>
          <Input
            id="phone"
            type="tel"
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            placeholder="010-0000-0000"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="reply_method">희망 답변 방식</Label>
          <Select
            value={formData.reply_method}
            onValueChange={(value) => setFormData({ ...formData, reply_method: value })}
          >
            <SelectTrigger>
              <SelectValue placeholder="답변 방식 선택" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="email">이메일</SelectItem>
              <SelectItem value="phone">전화</SelectItem>
              <SelectItem value="kakao">카카오톡</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="subject">제목 *</Label>
          <Input
            id="subject"
            value={formData.subject}
            onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
            placeholder="문의 제목을 입력해주세요"
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="message">문의 내용 *</Label>
          <Textarea
            id="message"
            value={formData.message}
            onChange={(e) => setFormData({ ...formData, message: e.target.value })}
            placeholder="문의하실 내용을 자세히 입력해주세요"
            rows={6}
            required
          />
        </div>

        <Button
          type="submit"
          className="w-full"
          disabled={createInquiry.isPending}
        >
          {createInquiry.isPending ? (
            "전송 중..."
          ) : (
            <>
              <Send className="w-4 h-4 mr-2" />
              문의 접수하기
            </>
          )}
        </Button>
      </form>
    </div>
  );
};

export default Inquiry;
