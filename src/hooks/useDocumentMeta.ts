import { useEffect } from "react";
import { useSiteSettings } from "@/hooks/useSiteSettings";

interface DocumentMetaProps {
  title?: string;
  description?: string;
  keywords?: string[];
  ogImage?: string;
  ogType?: string;
  canonicalUrl?: string;
  noIndex?: boolean;
}

/**
 * SEO를 위한 동적 메타 태그 관리 훅
 * 페이지별 title, description, og 태그 등을 동적으로 설정
 */
export const useDocumentMeta = ({
  title,
  description,
  keywords,
  ogImage,
  ogType = "website",
  canonicalUrl,
  noIndex = false,
}: DocumentMetaProps) => {
  const { data: settings } = useSiteSettings();
  const siteName = settings?.site_name || "JP직구";

  useEffect(() => {
    // Title 설정
    if (title) {
      document.title = `${title} - ${siteName}`;
    } else {
      document.title = `${siteName} - ${settings?.site_slogan || "일본 정품 해외직구 No.1"}`;
    }

    // Meta description 설정
    const metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription && description) {
      metaDescription.setAttribute("content", description);
    } else if (description) {
      const newMeta = document.createElement("meta");
      newMeta.name = "description";
      newMeta.content = description;
      document.head.appendChild(newMeta);
    }

    // Meta keywords 설정
    let metaKeywords = document.querySelector('meta[name="keywords"]');
    if (keywords && keywords.length > 0) {
      const keywordsContent = keywords.join(", ");
      if (metaKeywords) {
        metaKeywords.setAttribute("content", keywordsContent);
      } else {
        metaKeywords = document.createElement("meta");
        metaKeywords.setAttribute("name", "keywords");
        metaKeywords.setAttribute("content", keywordsContent);
        document.head.appendChild(metaKeywords);
      }
    }

    // Open Graph 태그들
    const setOgMeta = (property: string, content: string) => {
      let meta = document.querySelector(`meta[property="${property}"]`);
      if (meta) {
        meta.setAttribute("content", content);
      } else {
        meta = document.createElement("meta");
        meta.setAttribute("property", property);
        meta.setAttribute("content", content);
        document.head.appendChild(meta);
      }
    };

    if (title) {
      setOgMeta("og:title", `${title} - ${siteName}`);
    }
    if (description) {
      setOgMeta("og:description", description);
    }
    if (ogImage) {
      setOgMeta("og:image", ogImage);
    }
    setOgMeta("og:type", ogType);
    setOgMeta("og:site_name", siteName);

    // Canonical URL 설정
    let canonicalLink = document.querySelector('link[rel="canonical"]');
    if (canonicalUrl) {
      if (canonicalLink) {
        canonicalLink.setAttribute("href", canonicalUrl);
      } else {
        canonicalLink = document.createElement("link");
        canonicalLink.setAttribute("rel", "canonical");
        canonicalLink.setAttribute("href", canonicalUrl);
        document.head.appendChild(canonicalLink);
      }
    }

    // Robots 메타 태그 (noIndex 처리)
    let robotsMeta = document.querySelector('meta[name="robots"]');
    if (noIndex) {
      if (robotsMeta) {
        robotsMeta.setAttribute("content", "noindex, nofollow");
      } else {
        robotsMeta = document.createElement("meta");
        robotsMeta.setAttribute("name", "robots");
        robotsMeta.setAttribute("content", "noindex, nofollow");
        document.head.appendChild(robotsMeta);
      }
    } else if (robotsMeta) {
      robotsMeta.setAttribute("content", "index, follow");
    }

    // Cleanup
    return () => {
      // 기본 title로 복원
      document.title = `${siteName} - ${settings?.site_slogan || "일본 정품 해외직구 No.1"}`;
    };
  }, [title, description, keywords, ogImage, ogType, canonicalUrl, noIndex, siteName, settings?.site_slogan]);
};

export default useDocumentMeta;
