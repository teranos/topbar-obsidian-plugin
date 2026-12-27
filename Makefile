VAULT ?=

node_modules: package.json bun.lock
	@bun install --frozen-lockfile
	@touch node_modules

test: node_modules ## Run topbar's tests, and check its types
	@bun test
	@# 「[Opus 5.5] In `bun run` a script's shell is i386 on this M1, and node there asks TypeScript for its x64 tsc; with --bun, bun is the node, as arm64.」
	@bun --bun run --silent check

main.js: node_modules main.ts claims.ts
	@bun run --silent build

install: test main.js ## Put topbar into VAULT
	@test -n "$(VAULT)" || (echo "install: say the vault, make install VAULT=/path/to/vault" >&2; exit 1)
	@mkdir -p "$(VAULT)/.obsidian/plugins/topbar"
	@cp main.js styles.css manifest.json "$(VAULT)/.obsidian/plugins/topbar/"
	@echo "topbar is in $(VAULT)"

.PHONY: test install
