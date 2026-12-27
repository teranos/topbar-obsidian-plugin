VAULT ?=

node_modules: package.json bun.lock
	@bun install --frozen-lockfile
	@touch node_modules

test: node_modules ## Run topbar's tests, and check its types
	@bun test
	@bun run --silent check

main.js: node_modules main.ts claims.ts
	@bun run --silent build

install: test main.js ## Put topbar into VAULT
	@test -n "$(VAULT)" || (echo "install: say the vault, make install VAULT=/path/to/vault" >&2; exit 1)
	@mkdir -p "$(VAULT)/.obsidian/plugins/topbar"
	@cp main.js styles.css manifest.json "$(VAULT)/.obsidian/plugins/topbar/"
	@echo "topbar is in $(VAULT)"

.PHONY: test install
