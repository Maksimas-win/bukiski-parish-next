// Schema.org JSON-LD built only from facts the parish has confirmed in
// content/settings.json and the page itself. Nothing is inferred: no opening
// hours, ratings, events or authors appear unless the data says so.
//
// Nodes share stable @id values so that agents can join them across pages:
// the parish as an Organization (the legal person that publishes the site),
// the church building as a Church (a place), the WebSite and each WebPage.

const escapeJSON = value => JSON.stringify(value, null, 0).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');

const ORGANIZATION = '/#organization';
const CHURCH = '/#church';

function postalAddress(site) {
  const { addressParts } = site.settings;
  return {
    '@type': 'PostalAddress',
    streetAddress: addressParts.street,
    addressLocality: addressParts.locality,
    addressRegion: addressParts.district,
    postalCode: addressParts.postalCode,
    addressCountry: 'LT'
  };
}

/** The registered parish: the organisation behind the church and this website. */
export function organizationNode(site, t, uiLocale) {
  const { settings } = site;
  return {
    '@type': 'Organization',
    '@id': `${site.productionOrigin}${ORGANIZATION}`,
    name: settings.legalName,
    legalName: settings.legalName,
    alternateName: t.name,
    url: site.canonical(site.route(uiLocale, 'home')),
    logo: { '@type': 'ImageObject', url: site.canonical('/assets/img/logo-256.webp'), width: 256, height: 256 },
    image: site.canonical('/assets/img/og-image.jpg'),
    telephone: settings.phone,
    address: postalAddress(site),
    identifier: { '@type': 'PropertyValue', propertyID: 'Juridinių asmenų registro kodas', value: settings.organizationCode },
    contactPoint: { '@type': 'ContactPoint', contactType: 'Parish enquiries', telephone: settings.phone },
    location: { '@id': `${site.productionOrigin}${CHURCH}` },
    sameAs: settings.social.map(item => item.url)
  };
}

/** The parish church as a place of worship, shared by every page that mentions it. */
export function churchNode(site, t, uiLocale) {
  const { settings } = site;
  return {
    '@type': 'Church',
    '@id': `${site.productionOrigin}${CHURCH}`,
    name: t.name,
    legalName: settings.legalName,
    url: site.canonical(site.route(uiLocale, 'home')),
    telephone: settings.phone,
    image: site.canonical('/assets/img/og-image.jpg'),
    logo: site.canonical('/assets/img/logo-256.webp'),
    address: postalAddress(site),
    geo: { '@type': 'GeoCoordinates', latitude: settings.latitude, longitude: settings.longitude },
    sameAs: settings.social.map(item => item.url)
  };
}

function breadcrumbs(site, t, uiLocale, trail, id) {
  return {
    '@type': 'BreadcrumbList',
    '@id': id,
    itemListElement: [{ name: t.home, path: site.route(uiLocale, 'home') }, ...trail].map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: site.canonical(item.path)
    }))
  };
}

/** The schema.org type of a core page; ordinary pages are WebPage. */
const PAGE_TYPES = { about: 'AboutPage', contacts: 'ContactPage', library: 'CollectionPage', news: 'CollectionPage', gallery: 'CollectionPage' };

/**
 * JSON-LD for a page. `page.trail` lists the breadcrumb entries after Home;
 * articles pass their publication date when the source recorded one.
 */
export function structuredData(site, t, uiLocale, page) {
  const organization = organizationNode(site, t, uiLocale);
  const church = churchNode(site, t, uiLocale);
  const home = site.canonical(site.route(uiLocale, 'home'));
  const url = site.canonical(page.canonicalPath || page.path);
  const website = { '@id': `${home}#website` };
  const publisher = { '@id': organization['@id'] };
  const webPage = extra => ({
    '@type': PAGE_TYPES[page.pageId] || 'WebPage',
    '@id': `${url}#webpage`,
    url,
    name: page.title,
    ...(page.description ? { description: page.description } : {}),
    inLanguage: page.lang,
    isPartOf: website,
    about: publisher,
    publisher,
    ...extra
  });
  const graph = [];
  if (page.pageId === 'home') {
    const hero = site.photos.hero.at(-1);
    const image = {
      '@type': 'ImageObject',
      '@id': `${url}#primaryimage`,
      url: site.canonical(`/${hero.file}`),
      contentUrl: site.canonical(`/${hero.file}`),
      width: hero.width,
      height: hero.height,
      caption: t.photo
    };
    graph.push(organization, church, {
      '@type': 'WebSite',
      '@id': website['@id'],
      url: home,
      name: t.name,
      inLanguage: uiLocale,
      publisher
    }, webPage({ mainEntity: { '@id': church['@id'] }, primaryImageOfPage: { '@id': image['@id'] } }), image);
  } else if (page.trail) {
    const crumbs = breadcrumbs(site, t, uiLocale, page.trail, `${url}#breadcrumb`);
    if (['contacts', 'about'].includes(page.pageId)) {
      graph.push(organization, church, webPage({ mainEntity: publisher, breadcrumb: { '@id': crumbs['@id'] } }), crumbs);
    } else if (page.article) {
      graph.push({ '@id': organization['@id'], '@type': 'Organization', name: organization.name, url: organization.url }, crumbs, {
        '@type': 'Article',
        headline: page.title,
        inLanguage: page.lang,
        url,
        ...(page.publishedAt ? { datePublished: page.publishedAt } : {}),
        publisher,
        mainEntityOfPage: url
      });
    } else {
      graph.push({ '@id': organization['@id'], '@type': 'Organization', name: organization.name, url: organization.url },
        webPage({ breadcrumb: { '@id': crumbs['@id'] } }), crumbs);
    }
    if (page.pageId === 'sacraments') {
      graph.push({
        '@type': 'Service',
        '@id': `${url}#pastoral-care`,
        name: page.title,
        description: page.description,
        url,
        provider: publisher,
        location: { '@id': church['@id'] }
      });
    }
    if (page.faq?.length) {
      graph.push({
        '@type': 'FAQPage',
        inLanguage: page.lang,
        mainEntity: page.faq.map(item => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: { '@type': 'Answer', text: item.answer }
        }))
      });
    }
  } else {
    return '';
  }
  return `<script type="application/ld+json">${escapeJSON({ '@context': 'https://schema.org', '@graph': graph })}</script>`;
}
