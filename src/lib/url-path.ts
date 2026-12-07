// Compare by decoded NFC segments while retaining encoded separators as data.
export function normalizePathname(pathname: string) {
  return pathname.split('/').map(segment => {
    try {
      const decoded = decodeURIComponent(segment);
      if (!/[/\\]/u.test(decoded)) return decoded.normalize('NFC');
    } catch {
      // Preserve an invalid escape for validation instead of decoding a partial value.
    }
    return segment.replace(/%[0-9a-f]{2}/gi, value => value.toUpperCase());
  }).join('/');
}

function encodeSegment(segment: string) {
  return encodeURIComponent(segment.normalize('NFC')).replace(/[!'()*]/g, char => '%' + char.charCodeAt(0).toString(16).toUpperCase());
}

export function encodePathname(pathname: string) {
  return pathname.split('/').map(segment => {
    try {
      return encodeSegment(decodeURIComponent(segment));
    } catch {
      return encodeSegment(segment);
    }
  }).join('/');
}
