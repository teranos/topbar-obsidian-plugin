// "Put whatever you want in it."
//
// 「[Opus 5.5] A line under a note's header, for the plugin that knows the note. Plugins claim it:」
// 「[Opus 5.5] the first claim that takes the note draws in it, and a note nobody takes has none.」
import { MarkdownView, Plugin, type TFile } from "obsidian";
import { Claims, ownerOf, type Claim } from "./claims.ts";

export type { Claim } from "./claims.ts";

export default class Topbar extends Plugin {
  claims = new Claims();
  shown: object | null = null;

  override async onload(): Promise<void> {
    this.registerEvent(this.app.workspace.on("active-leaf-change", () => void this.show()));
    this.app.workspace.onLayoutReady(() => void this.show());
  }

  override onunload(): void {
    document.querySelectorAll(".topbar").forEach((el) => el.remove());
  }

  /** What another plugin calls to claim the line; what it answers releases the claim. */
  claim(claim: Claim): () => void {
    const release = this.claims.add(claim);
    void this.show();
    return () => {
      release();
      void this.show();
    };
  }

  async show(): Promise<void> {
    document.querySelectorAll(".topbar").forEach((el) => el.remove());
    const view = this.app.workspace.getActiveViewOfType(MarkdownView);
    const file = view?.file;
    if (!view || !file) return;
    const asked = {};
    this.shown = asked;
    const owner = await ownerOf(this.claims.all(), file);
    if (this.shown !== asked || !owner) return;
    const header = view.containerEl.querySelector(".view-header");
    if (!header) return;
    const el = createDiv({ cls: "topbar" });
    header.after(el);
    if ("error" in owner) return this.failed(el, file, owner.error);
    try {
      await owner.draw(el, file, view);
    } catch (error) {
      this.failed(el, file, error);
    }
  }

  /** An error a claim threw, in the line, as it was thrown. */
  failed(el: HTMLElement, file: TFile, error: unknown): void {
    console.error(`topbar: ${file.path}:`, error);
    el.empty();
    el.addClass("topbar-failed");
    el.setText(error instanceof Error && error.stack ? error.stack : String(error));
  }
}
