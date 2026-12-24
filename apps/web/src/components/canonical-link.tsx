/** The site's primary domain. The www address redirects here. */
const SITE_URL = "https://neomonitor.app";

/**
 * Tells search engines the page's official address. React moves it to `<head>`,
 * and removes it when the route changes.
 */
export const CanonicalLink = ({ path }: { path: `/${string}` }) => (
  <link rel="canonical" href={`${SITE_URL}${path}`} />
);
