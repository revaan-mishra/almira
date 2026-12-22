#!/bin/bash
# Double-click to run Almira. Close this window to stop it.
cd "$(dirname "$0")" || exit 1
(sleep 1; open "http://127.0.0.1:8123") &
python3 -m http.server 8123 --bind 127.0.0.1
