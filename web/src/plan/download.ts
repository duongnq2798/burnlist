// Saving an exported plan as a file. The browser pieces are passed in, so the order of the steps can be tested in node.

/** The plan file's name, with anything but letters, digits, "_", "." and "-" replaced by "-". */
export function exportFilename(us: string, them: string): string {
  return `burnlist-${us}-vs-${them}.json`.replace(/[^\w.-]+/g, "-");
}

export interface DownloadDeps {
  createObjectURL: (blob: Blob) => string;
  revokeObjectURL: (url: string) => void;
  /** Make a link to `href` that saves as `filename`, click it, and take it away again. */
  clickLink: (href: string, filename: string) => void;
  setTimeout: (fn: () => void, ms: number) => unknown;
}

/** How long the object URL is kept after the click: some browsers start the download after the click returns,
 * and revoking at once can cancel it. */
export const REVOKE_AFTER_MS = 10_000;

export function downloadFile(blob: Blob, filename: string, deps: DownloadDeps): void {
  const url = deps.createObjectURL(blob);
  deps.clickLink(url, filename);
  deps.setTimeout(() => deps.revokeObjectURL(url), REVOKE_AFTER_MS);
}

/** The real browser pieces. The link is added to the document for the click, then removed. */
export const browserDownload: DownloadDeps = {
  createObjectURL: (blob) => URL.createObjectURL(blob),
  revokeObjectURL: (url) => URL.revokeObjectURL(url),
  clickLink: (href, filename) => {
    const a = document.createElement("a");
    a.href = href;
    a.download = filename;
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    a.remove();
  },
  setTimeout: (fn, ms) => window.setTimeout(fn, ms),
};
