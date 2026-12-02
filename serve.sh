#!/bin/sh
# Serve Hotkey Hazing at http://127.0.0.1:5173
cd "$(dirname "$0")" && exec python3 -m http.server "${PORT:-5173}" --bind 127.0.0.1
