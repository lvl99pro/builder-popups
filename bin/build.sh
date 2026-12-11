#!/usr/bin/env bash
# Builds installable packages into dist/: popups-wordpress-<version>.zip and
# popups-joomla-<version>.zip. Replaces the Starter Plugin's Taskfile (no go-task needed).
#
# Usage: bin/build.sh [wordpress|joomla|all] [version]   (default: all, 0.0.0-dev)
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
target="${1:-all}"
version="${2:-0.0.0-dev}"
dist="$root/dist"

if [[ ! "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.]+)?$ ]]; then
    echo "build: invalid version '$version'" >&2
    exit 2
fi

# stage <cms> <module-glob...>: copies the plugin files and installs the runtime autoloader.
stage() {
    local cms="$1"
    shift
    local dir="$dist/$cms/popups"

    rm -rf "$dir"
    mkdir -p "$dir/modules"
    for module in "$@"; do
        cp -R "$root/modules/$module" "$dir/modules/"
    done
    cp "$root/composer.json" "$root/composer.lock" "$root/LICENSE" "$root/NOTICE" "$dir/"
    for file in "$root/build/$cms"/*; do
        # Folders (Joomla language/) are copied as they are.
        if [[ -d "$file" ]]; then
            cp -R "$file" "$dir/"
            continue
        fi
        sed -e "s/{{VERSION}}/$version/g" -e "s/{{DATE}}/$(date -u +%Y-%m-%d)/g" "$file" > "$dir/$(basename "$file")"
    done

    # No runtime dependencies: this only writes vendor/autoload.php for the plugin's classes.
    (cd "$dir" && taskset -c 0-7 composer install --no-dev --no-plugins --no-scripts \
        --optimize-autoloader --classmap-authoritative --no-interaction --quiet)
    rm "$dir/composer.json" "$dir/composer.lock"

    (cd "$dist/$cms" && rm -f "$dist/popups-$cms-$version.zip" && zip -qr "$dist/popups-$cms-$version.zip" popups)
    echo "build: $dist/popups-$cms-$version.zip"
}

case "$target" in
    wordpress) stage wordpress popups popups-wordpress ;;
    joomla) stage joomla popups popups-joomla ;;
    all)
        stage wordpress popups popups-wordpress
        stage joomla popups popups-joomla
        ;;
    *)
        echo "build: unknown target '$target' (wordpress|joomla|all)" >&2
        exit 2
        ;;
esac
