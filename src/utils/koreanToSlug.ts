// Korean to English slug conversion utility
// Common Korean category words mapped to English equivalents

const koreanToEnglishMap: Record<string, string> = {
  // Common category names
  '베스트': 'best',
  '신상': 'new',
  '신상품': 'new',
  '뉴': 'new',
  '음식': 'food',
  '푸드': 'food',
  '식품': 'food',
  '이벤트': 'event',
  '기획전': 'event',
  '행사': 'event',
  
  // Alcohol categories
  '위스키': 'whisky',
  '사케': 'sake',
  '전통주': 'traditional',
  '와인': 'wine',
  '소주': 'soju',
  '맥주': 'beer',
  '막걸리': 'makgeolli',
  '브랜디': 'brandy',
  '보드카': 'vodka',
  '럼': 'rum',
  '진': 'gin',
  '데킬라': 'tequila',
  '리큐르': 'liqueur',
  '칵테일': 'cocktail',
  
  // Food categories
  '안주': 'anju',
  '스낵': 'snack',
  '과자': 'snack',
  '음료': 'beverage',
  '말차': 'matcha',
  '디저트': 'dessert',
  
  // Other common words
  '인기': 'popular',
  '추천': 'recommend',
  '한정': 'limited',
  '프리미엄': 'premium',
  '특가': 'sale',
  '할인': 'discount',
  '전체': 'all',
  '기타': 'etc',
};

/**
 * Converts Korean text to a URL-friendly slug
 * First tries dictionary lookup, then falls back to keeping the Korean text
 */
export function koreanToSlug(text: string): string {
  const trimmed = text.trim().toLowerCase();
  
  // 슬래시를 하이픈으로 먼저 변환
  const normalized = trimmed.replace(/\//g, '-');
  
  // Direct dictionary lookup for exact matches
  if (koreanToEnglishMap[normalized]) {
    return koreanToEnglishMap[normalized];
  }
  
  // Check if text is already English/alphanumeric
  if (/^[a-z0-9\s-]+$/i.test(normalized)) {
    return normalized.replace(/\s+/g, '-').toLowerCase();
  }
  
  // Try to find partial matches and convert word by word
  let result = normalized;
  for (const [korean, english] of Object.entries(koreanToEnglishMap)) {
    result = result.replace(new RegExp(korean, 'g'), english);
  }
  
  // Clean up the result
  return result
    .replace(/\s+/g, '-')     // Replace spaces with hyphens
    .replace(/[^a-z0-9가-힣-]/g, '') // Keep only alphanumeric, Korean, and hyphens
    .replace(/-+/g, '-')      // Replace multiple hyphens with single
    .replace(/^-|-$/g, '');   // Remove leading/trailing hyphens
}

/**
 * Generates a full category path from a name
 * Automatically converts slashes to hyphens
 */
export function generateCategoryPath(name: string): string {
  // 슬래시를 하이픈으로 변환
  const safeName = name.replace(/\//g, '-');
  const slug = koreanToSlug(safeName);
  return `/category/${slug}`;
}
