/**
 * Checks whether a sidebar submenu link is active for the current pathname.
 *
 * Content pages have one sidebar entry per page (e.g. /content/home/hero),
 * while every section of that page has its own nested route
 * (/content/[page]/[section]). Any section under the same page keeps the
 * content submenu open and its page entry highlighted.
 */
export function isSubItemActive(subItemPath: string, pathname: string) {
  if (subItemPath === pathname) return true;
  if (subItemPath.startsWith("/content/")) {
    const pagePath = subItemPath.split("/").slice(0, 3).join("/");
    return pathname === pagePath || pathname.startsWith(`${pagePath}/`);
  }
  return (
    subItemPath === "/ai-settings" && pathname.startsWith("/ai-settings")
  );
}
