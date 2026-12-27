// 「[Opus 5.5] Which plugin a note's line is: the first claim that takes the note.」
import type { MarkdownView, TFile } from "obsidian";

/** What a plugin gives to claim the line: which notes it takes, and how it draws for one. */
export interface Claim {
  takes(file: TFile): boolean | Promise<boolean>;
  draw(el: HTMLElement, file: TFile, view: MarkdownView): void | Promise<void>;
}

/** A claim that threw while it was asked, with what it threw. */
export interface Failed {
  claim: Claim;
  error: unknown;
}

/** The claim whose line a note is, else null. A claim that throws is the note's, with its error. */
export async function ownerOf(claims: readonly Claim[], file: TFile): Promise<Claim | Failed | null> {
  for (const claim of claims) {
    try {
      if (await claim.takes(file)) return claim;
    } catch (error) {
      return { claim, error };
    }
  }
  return null;
}

/** The claims made, in the order they were made. */
export class Claims {
  made: Claim[] = [];

  /** Make a claim; what it answers releases it. */
  add(claim: Claim): () => void {
    if (!claim || typeof claim.takes !== "function") throw new Error("a claim says which notes it takes: takes(file)");
    if (typeof claim.draw !== "function") throw new Error("a claim says how it draws: draw(el, file, view)");
    this.made.push(claim);
    return () => {
      this.made = this.made.filter((c) => c !== claim);
    };
  }

  all(): Claim[] {
    return [...this.made];
  }
}
