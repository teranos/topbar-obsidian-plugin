// 「[Opus 5.5] Which plugin a note's line is: the first claim that takes the note.」
// "or, and we are supposed to use sacred-error"
import type { MarkdownView, TFile } from "obsidian";
import { from, pass, SacredError } from "sacred-error";

/** What a plugin gives to claim the line: which notes it takes, and how it draws for one. */
export interface Claim {
  takes(file: TFile): boolean | Promise<boolean>;
  draw(el: HTMLElement, file: TFile, view: MarkdownView): void | Promise<void>;
  /** 「[Opus 5.5] Asked after every other claim: it draws where no other takes the note.」 */
  home?: boolean | undefined;
}

const topbar = from("topbar");

/**
 * 「[Opus 5.5] What a claim threw, as the Error that stands in the line. A sacred-error is」
 * 「[Opus 5.5] carried on as it came, with this one line added; anything else is topbar's.」
 */
export function failed(thrown: unknown, title: string, region?: string): SacredError {
  if (thrown instanceof SacredError) return pass(thrown, `topbar: ${title}`);
  const stack = thrown instanceof Error ? thrown.stack : undefined;
  return topbar.make({
    severity: "error",
    context: region === undefined ? { surface: "topbar" } : { surface: "topbar", region },
    title,
    why: thrown instanceof Error ? thrown.message : String(thrown),
    ...(stack === undefined ? {} : { js_stack: stack }),
  });
}

/** The claim whose line a note is, else null. A claim that throws is the note's, as its Error. */
export async function ownerOf(claims: readonly Claim[], file: TFile): Promise<Claim | SacredError | null> {
  for (const claim of claims) {
    try {
      if (await claim.takes(file)) return claim;
    } catch (thrown) {
      return failed(thrown, `a claim could not say whether it takes ${file.path}`, file.path);
    }
  }
  return null;
}

/** The claims made, in the order they were made. */
export class Claims {
  // 「[Opus 5.5] One registration each, so the same claim made twice is released once per release.」
  made: { claim: Claim }[] = [];

  /** Make a claim; what it answers releases it. */
  add(claim: Claim): () => void {
    if (!claim || typeof claim.takes !== "function") throw new Error("a claim says which notes it takes: takes(file)");
    if (typeof claim.draw !== "function") throw new Error("a claim says how it draws: draw(el, file, view)");
    const made = { claim };
    this.made.push(made);
    return () => {
      this.made = this.made.filter((m) => m !== made);
    };
  }

  all(): Claim[] {
    const all = this.made.map((m) => m.claim);
    return [...all.filter((c) => !c.home), ...all.filter((c) => c.home)];
  }
}
