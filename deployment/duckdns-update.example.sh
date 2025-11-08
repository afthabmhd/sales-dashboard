#!/usr/bin/env bash
# DuckDNS update helper (example)
#
# This is a template that does NOT contain your DuckDNS token. Do NOT commit
# your actual token into version control. Use this file as a reference and
# create a runtime copy on the server with the token stored only on the host.
#
# Usage (on the server):
#   export DUCKDNS_TOKEN="<your-token>"
#   export DUCKDNS_DOMAIN="newelegance"
#   /path/to/duckdns-update.example.sh
#
set -eu

TOKEN="${DUCKDNS_TOKEN:-}"
DOMAIN="${DUCKDNS_DOMAIN:-newelegance}"

if [ -z "$TOKEN" ]; then
  echo "ERROR: DUCKDNS_TOKEN is not set. Do not store the token in the repo — set it as an environment var on the server."
  exit 1
fi

URL="https://www.duckdns.org/update?domains=${DOMAIN}&token=${TOKEN}&ip="

echo "Updating DuckDNS domain '${DOMAIN}'..."
resp=$(curl -s "$URL")
if [ "$resp" = "OK" ]; then
  echo "DuckDNS update OK"
  exit 0
else
  echo "DuckDNS update response: $resp"
  exit 2
fi
