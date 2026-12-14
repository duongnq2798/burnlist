// Exporting a plan as a file (download.ts), with the browser pieces replaced by fakes.
import { describe, expect, it } from "vitest";
import { downloadFile, exportFilename } from "./download";

describe("exportFilename", () => {
  it("names the file after both teams", () => {
    expect(exportFilename("Alpha", "Bravo")).toBe("burnlist-Alpha-vs-Bravo.json");
  });

  it("replaces unsafe characters, path separators included", () => {
    expect(exportFilename("Team Alpha", "B/r\\a:v*o?")).toBe("burnlist-Team-Alpha-vs-B-r-a-v-o-.json");
    // Letters outside ASCII are replaced too (the rule the app had before).
    expect(exportFilename("Équipe <1>", "T_2.x")).toBe("burnlist--quipe-1--vs-T_2.x.json");
  });
});

describe("downloadFile", () => {
  function fakes() {
    const log: string[] = [];
    const timers: { fn: () => void; ms: number }[] = [];
    return {
      log, timers,
      deps: {
        createObjectURL: () => { log.push("create"); return "blob:fake-1"; },
        revokeObjectURL: (url: string) => log.push(`revoke ${url}`),
        clickLink: (href: string, filename: string) => log.push(`click ${href} ${filename}`),
        setTimeout: (fn: () => void, ms: number) => { timers.push({ fn, ms }); },
      },
    };
  }

  it("clicks the link with the object URL and the filename", () => {
    const f = fakes();
    downloadFile(new Blob(["{}"]), "burnlist-A-vs-B.json", f.deps);
    expect(f.log).toEqual(["create", "click blob:fake-1 burnlist-A-vs-B.json"]);
  });

  it("revokes the URL only after the timer fires", () => {
    const f = fakes();
    downloadFile(new Blob(["{}"]), "x.json", f.deps);
    expect(f.log).not.toContain("revoke blob:fake-1");
    expect(f.timers).toHaveLength(1);
    expect(f.timers[0]!.ms).toBeGreaterThan(0);
    f.timers[0]!.fn();
    expect(f.log.at(-1)).toBe("revoke blob:fake-1");
  });
});
