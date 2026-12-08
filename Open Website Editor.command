#!/bin/zsh

set -e

EDITOR_FOLDER="${0:A:h}"
PYTHON_LOCATION="$(command -v python3 || true)"

if [[ -z "$PYTHON_LOCATION" ]]; then
  osascript -e 'display alert "Python 3 is needed" message "Install Python 3, then open the Website Editor again." as critical'
  exit 1
fi

cd "$EDITOR_FOLDER"
exec "$PYTHON_LOCATION" "tools/editor_server.py"
