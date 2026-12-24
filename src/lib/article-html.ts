export function sanitizeArticleHtml(html: string): string {
  // Basic sanitization: strip dangerous tags/attributes while keeping common formatting
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
    .replace(/on\w+\s*=\s*("[^"]*"|'[^']*'|[^>\s]+)/gi, '');
}
