#!/usr/bin/env bash
set -euo pipefail

tag=${1:?Usage: publish.sh v<version> [prerelease]}
prerelease=${2:-false}
version=$(node -p 'require("./package.json").version')

if [[ "$tag" != "v$version" ]]; then
	echo "::error::Release tag must match package.json (expected v$version)."
	exit 1
fi

# Require a package-level dist-tag for prereleases.
dist_tag=$(node -p 'require("./package.json").publishConfig?.tag?.trim() || "latest"')

if [[ "$dist_tag" == latest && ( "$prerelease" == true || ${version%%+*} == *-* ) ]]; then
	echo "::error::Set publishConfig.tag to a prerelease dist-tag in package.json."
	exit 1
fi

# Publish only the root package and skip versions already on npm.
pnpm --filter . --fail-if-no-match -r publish --ignore-scripts --provenance --tag "$dist_tag"
