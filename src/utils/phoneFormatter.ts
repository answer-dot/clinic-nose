/**
 * 휴대폰 번호 자동 하이픈 포맷팅 유틸리티
 * - 화면: 010-0000-0000 형식으로 표시
 * - 저장: 하이픈 포함 표준 형식으로 통일 (SMS API 호환)
 */

/**
 * 숫자만 추출
 */
export const extractDigits = (value: string): string => {
  return value.replace(/[^\d]/g, '');
};

/**
 * 휴대폰 번호를 010-0000-0000 형식으로 포맷팅
 * @param value - 입력값 (숫자 또는 하이픈 포함)
 * @returns 포맷팅된 전화번호
 */
export const formatPhoneNumber = (value: string): string => {
  const digits = extractDigits(value);
  
  // 최대 11자리까지만 허용
  const limitedDigits = digits.slice(0, 11);
  
  if (limitedDigits.length === 0) {
    return '';
  }
  
  if (limitedDigits.length <= 3) {
    return limitedDigits;
  }
  
  if (limitedDigits.length <= 7) {
    return `${limitedDigits.slice(0, 3)}-${limitedDigits.slice(3)}`;
  }
  
  return `${limitedDigits.slice(0, 3)}-${limitedDigits.slice(3, 7)}-${limitedDigits.slice(7)}`;
};

/**
 * 전화번호에서 하이픈 제거 (DB 저장용 - 필요시)
 * @param phone - 하이픈 포함 전화번호
 * @returns 숫자만 있는 전화번호
 */
export const removeHyphens = (phone: string): string => {
  return extractDigits(phone);
};

/**
 * 전화번호 유효성 검사 (010-0000-0000 형식)
 * @param phone - 검사할 전화번호
 * @returns 유효 여부
 */
export const isValidPhoneNumber = (phone: string): boolean => {
  const pattern = /^01[0-9]-\d{4}-\d{4}$/;
  return pattern.test(phone);
};

/**
 * 입력값이 전화번호로 유효한지 확인 (입력 중 사용)
 * @param digits - 숫자만 있는 값
 * @returns 유효 여부
 */
export const isValidPhoneDigits = (digits: string): boolean => {
  return digits.length === 11 && digits.startsWith('01');
};
