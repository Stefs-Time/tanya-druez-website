'use strict';

/**
 * Structured data (schema.org JSON-LD) for search engines.
 *
 * Everything here repeats what the visible page already says: no extra facts
 * about the author or her health belong in this file.
 */

const CONTEXT = 'https://schema.org';

/** JSON that is safe inside a <script type="application/ld+json"> block. */
function serialise(data) {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function authorOf(s, origin) {
  const sameAs = [s.facebook_url, s.instagram_url].filter(Boolean);
  return {
    '@type': 'Person',
    '@id': `${origin}/#author`,
    name: s.author_name,
    url: `${origin}/`,
    ...(sameAs.length ? { sameAs } : {}),
  };
}

/** "R150" or "R1 250,50" → "1250.50"; null when it isn't a plain rand amount. */
function randAmount(text) {
  const m = /^R\s*(\d[\d\s]*)(?:[.,](\d{2}))?$/.exec(String(text ?? '').trim());
  return m ? `${m[1].replace(/\s/g, '')}.${m[2] ?? '00'}` : null;
}

function bookOf(s, origin, { onSale }) {
  const pages = /^(\d+)\s*pages?$/i.exec(String(s.book_length ?? '').trim());
  const price = randAmount(s.book_price);
  return {
    '@type': 'Book',
    '@id': `${origin}/#the-book`,
    name: s.book_title,
    description: s.site_description,
    url: `${origin}/`,
    image: `${origin}/images/book-cover.jpg`,
    author: { '@id': `${origin}/#author` },
    ...(pages ? { numberOfPages: Number(pages[1]) } : {}),
    ...(onSale && price
      ? { offers: { '@type': 'Offer', price, priceCurrency: 'ZAR', availability: `${CONTEXT}/InStock`, url: `${origin}/buy` } }
      : {}),
  };
}

function breadcrumbs(origin, trail) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: [{ name: 'Home', path: '/' }, ...trail].map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      item: origin + c.path,
    })),
  };
}

const graph = (...nodes) => ({ '@context': CONTEXT, '@graph': nodes });

/** The site's own name is what Google shows above each result. */
function home(s, origin, opts) {
  return graph(
    { '@type': 'WebSite', '@id': `${origin}/#website`, name: s.book_title, alternateName: [s.site_title, s.author_name], url: `${origin}/`, inLanguage: 'en-ZA' },
    authorOf(s, origin),
    bookOf(s, origin, opts),
  );
}

function page(origin, name, path) {
  return graph(breadcrumbs(origin, [{ name, path }]));
}

function journalPost(s, origin, post) {
  const url = `${origin}/journal/${post.slug}`;
  return graph(
    {
      '@type': 'BlogPosting',
      headline: post.title,
      ...(post.excerpt ? { description: post.excerpt } : {}),
      url,
      mainEntityOfPage: url,
      image: `${origin}${post.coverUrl || '/images/book-cover.jpg'}`,
      datePublished: new Date(post.published_at).toISOString(),
      dateModified: new Date(post.updated_at).toISOString(),
      inLanguage: 'en-ZA',
      author: authorOf(s, origin),
    },
    breadcrumbs(origin, [{ name: 'Journal', path: '/journal' }, { name: post.title, path: `/journal/${post.slug}` }]),
  );
}

module.exports = { serialise, randAmount, home, page, journalPost };
