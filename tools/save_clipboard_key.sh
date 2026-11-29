#!/bin/bash
# Save the Claude key from the clipboard to GitHub, but only after testing that it works.
# Copy the key first (Cmd+C), then run:  bash tools/save_clipboard_key.sh
# The key is never printed.
K="$(pbpaste | tr -d '[:space:]')"
echo "Key length: ${#K} characters (starts with ${K:0:10}...)"
case "$K" in sk-ant-oat*) ;; *) echo "That doesn't start with sk-ant-oat. Copy the key again."; exit 1;; esac
echo "Testing it with Claude..."
if OUT="$(env -u ANTHROPIC_API_KEY CLAUDE_CODE_OAUTH_TOKEN="$K" claude -p "Reply with the single word OK." < /dev/null 2>&1)" \
   && ! grep -qi invalid <<<"$OUT"; then
  printf %s "$K" | gh secret set CLAUDE_CODE_OAUTH_TOKEN --repo growtharcco-sudo/lampandclay-studio \
    && echo "WORKS and SAVED to GitHub. You're done."
else
  echo "Claude rejected it: ${OUT//$K/***}" | head -c 300; echo
  echo "Not saved. Copy the whole key again (both lines) and re-run."
fi
unset K OUT
