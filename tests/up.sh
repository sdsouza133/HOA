#!/bin/bash
# a fresh local copy on port 8791 with its own empty data folder
cd "$(dirname "$0")/.." || exit 1
P=$(lsof -ti tcp:8791 -sTCP:LISTEN); [ -n "$P" ] && kill "$P"; sleep .3; mkdir -p tests/out
DATA_DIR=$(mktemp -d) EXTRA_INVITES=testinvite,t2,t3,t4 DESK_KEY=localdesk PORT=8791 nohup node server.js > tests/out/server.log 2>&1 &
sleep 1.2
