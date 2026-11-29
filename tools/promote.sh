#!/bin/sh
# Copy the tested version in beta/ to the real site (repo root).
# The manifest and the dictionary stay as they are: beta has its own manifest, and both sites share dict/.
set -e
cd "$(dirname "$0")/.."
cp beta/index.html index.html
cp beta/sw.js sw.js
rm -rf css js icons
cp -r beta/css beta/js beta/icons .
echo "Promoted beta/ to the real site. Commit and push to publish."
