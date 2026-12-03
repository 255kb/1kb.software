import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import {
  getArticleCanonicalSlug,
  getArticleRouteSlug,
  getArticleRouteSlugs,
} from "@/lib/articleRoutes";
import { getArticle } from "@/lib/articles";
import { renderMdx } from "@/lib/mdx";
import { buildPageMetadata, SITE_NAME, SITE_URL } from "@/lib/seo";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

export function generateStaticParams() {
  return routing.locales.flatMap((locale) =>
    getArticleRouteSlugs(locale).map((slug) => ({ locale, slug })),
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const slugs = getArticleRouteSlugs(locale);
  if (!slugs.includes(slug)) {
    notFound();
  }

  const { meta } = getArticle(slug, locale);
  const altLocale = locale === "fr" ? "en" : "fr";
  const canonicalSlug = getArticleCanonicalSlug(slug, locale);
  const altSlug = getArticleRouteSlug(canonicalSlug, altLocale);
  return buildPageMetadata({
    title: meta.title,
    description: meta.excerpt,
    locale,
    path: `/articles/${slug}`,
    alternatePath: `/articles/${altSlug}`,
    image: meta.image ? `${SITE_URL}${meta.image}` : undefined,
  });
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const slugs = getArticleRouteSlugs(locale);
  if (!slugs.includes(slug)) {
    notFound();
  }

  const { meta, content } = getArticle(slug, locale);
  const MdxContent = await renderMdx(content, locale);
  const t = await getTranslations("common");

  const articleUrl = `${SITE_URL}/${locale}/articles/${slug}`;
  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: meta.title,
    description: meta.excerpt,
    datePublished: meta.date,
    dateModified: meta.date,
    inLanguage: locale,
    url: articleUrl,
    mainEntityOfPage: { "@type": "WebPage", "@id": articleUrl },
    ...(meta.image && { image: `${SITE_URL}${meta.image}` }),
    author: {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
    },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
    },
  };

  return (
    <div className="mx-auto max-w-3xl px-6 py-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
      <Link
        href="/articles"
        className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 dark:text-brand-400"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          strokeWidth={1.8}
          stroke="currentColor"
          className="h-4 w-4"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M19 12H5M11 18l-6-6 6-6"
          />
        </svg>
        {t("back")}
      </Link>

      <article className="mt-8">
        <header>
          <span className="text-xs font-semibold uppercase tracking-widest text-brand-600 dark:text-brand-400">
            {meta.tag}
          </span>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            {meta.title}
          </h1>
          <time
            dateTime={meta.date}
            className="mt-4 block text-sm text-zinc-500 dark:text-zinc-400"
          >
            {new Date(meta.date).toLocaleDateString(locale, {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </time>
        </header>

        <div className="prose prose-zinc mt-10 max-w-none dark:prose-invert prose-headings:font-semibold prose-headings:tracking-tight prose-a:text-brand-600 dark:prose-a:text-brand-400">
          <MdxContent />
        </div>
      </article>
    </div>
  );
}
