#!/usr/bin/env bash
set -euo pipefail

# Find the package directly under packages/ using the name before @.
tag=${1:?Usage: publish.sh <package>@<version> [prerelease]}
prerelease=${2:-false}
package=${tag%%@*}

if [[ ! "$package" =~ ^[a-z0-9][a-z0-9._-]*$ || ! -f "packages/$package/package.json" ]]; then
	echo "::error::Use <package>@<version> for a package under packages/."
	exit 1
fi

cd "packages/$package"

# Match the release tag to the name and version in package.json.
expected_tag=$(node -p 'const { name, version } = require("./package.json"); `${name}@${version}`')

if [[ "$tag" != "$expected_tag" ]]; then
	echo "::error::Expected release tag $expected_tag."
	exit 1
fi

# Require a package-level dist-tag for prereleases.
version=${tag##*@}
dist_tag=$(node -p "require('./package.json').publishConfig?.tag?.trim() || 'latest'")

if [[ "$dist_tag" == latest && ( "$prerelease" == true || ${version%%+*} == *-* ) ]]; then
	echo "::error::Set publishConfig.tag to a prerelease dist-tag in packages/$package/package.json."
	exit 1
fi

# Let pnpm publish only this workspace package and skip versions already on npm.
pnpm --filter . --fail-if-no-match -r publish --ignore-scripts --tag "$dist_tag"
