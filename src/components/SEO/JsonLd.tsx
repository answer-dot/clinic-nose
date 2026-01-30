import { useSiteSettings } from "@/hooks/useSiteSettings";

interface WebsiteJsonLdProps {
  url?: string;
}

interface SearchResultsJsonLdProps {
  query: string;
  resultCount: number;
  url: string;
}

interface BreadcrumbJsonLdProps {
  items: { name: string; url: string }[];
}

interface ItemListJsonLdProps {
  name: string;
  items: { name: string; url: string; position: number }[];
}

/**
 * 웹사이트 기본 JSON-LD 스키마
 * 검색 엔진이 사이트 구조를 이해하도록 도움
 */
export const WebsiteJsonLd = ({ url }: WebsiteJsonLdProps) => {
  const { data: settings } = useSiteSettings();
  const siteName = settings?.site_name || "JP직구";
  const siteUrl = url || window.location.origin;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteName,
    url: siteUrl,
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${siteUrl}/search?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
};

/**
 * 검색 결과 페이지용 JSON-LD 스키마
 */
export const SearchResultsJsonLd = ({
  query,
  resultCount,
  url,
}: SearchResultsJsonLdProps) => {
  const { data: settings } = useSiteSettings();
  const siteName = settings?.site_name || "JP직구";

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SearchResultsPage",
    name: `'${query}' 검색 결과 - ${siteName}`,
    description: `${siteName}에서 '${query}' 검색 결과 ${resultCount}개 상품을 찾았습니다.`,
    url: url,
    mainEntity: {
      "@type": "ItemList",
      name: `${query} 상품 목록`,
      numberOfItems: resultCount,
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
};

/**
 * 브레드크럼 JSON-LD 스키마
 */
export const BreadcrumbJsonLd = ({ items }: BreadcrumbJsonLdProps) => {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
};

/**
 * 인기 키워드 목록용 JSON-LD 스키마
 */
export const PopularKeywordsJsonLd = ({ name, items }: ItemListJsonLdProps) => {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: name,
    itemListElement: items.map((item) => ({
      "@type": "ListItem",
      position: item.position,
      name: item.name,
      url: item.url,
    })),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
};

/**
 * 조직/회사 정보 JSON-LD 스키마
 */
export const OrganizationJsonLd = () => {
  const { data: settings } = useSiteSettings();
  
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: settings?.company_name || settings?.site_name || "JP직구",
    url: window.location.origin,
    contactPoint: {
      "@type": "ContactPoint",
      telephone: settings?.support_phone || "",
      contactType: "customer service",
      availableLanguage: ["Korean"],
    },
    address: {
      "@type": "PostalAddress",
      addressCountry: "KR",
      streetAddress: settings?.address || "",
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
};

export default {
  WebsiteJsonLd,
  SearchResultsJsonLd,
  BreadcrumbJsonLd,
  PopularKeywordsJsonLd,
  OrganizationJsonLd,
};
