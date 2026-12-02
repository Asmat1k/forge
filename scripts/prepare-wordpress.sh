#!/bin/sh
set -eu

mkdir -p build
workdir=$(mktemp -d build/wordpress.XXXXXX)
trap 'rm -rf "$workdir"' EXIT

curl --fail --silent --show-error --location --retry 2 --max-time 120 \
  https://wordpress.org/wordpress-6.9.12.zip -o "$workdir/core.zip"
unzip -oq "$workdir/core.zip" -d "$workdir"
node scripts/install-wordpress.js "$PWD/$workdir/wordpress"
tar -czf "$workdir/site.tar.gz" -C "$workdir/wordpress" .
mv "$workdir/site.tar.gz" build/wordpress.tar.gz
