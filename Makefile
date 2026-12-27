VAULT ?=

test: ## Run topbar's tests
	@node --test main.test.js

install: test ## Put topbar into VAULT
	@test -n "$(VAULT)" || (echo "install: say the vault, make install VAULT=/path/to/vault" >&2; exit 1)
	@mkdir -p "$(VAULT)/.obsidian/plugins/topbar"
	@cp main.js styles.css manifest.json "$(VAULT)/.obsidian/plugins/topbar/"
	@echo "topbar is in $(VAULT)"

.PHONY: test install
