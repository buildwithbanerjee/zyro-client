#!/bin/sh
set -eu

BASE="https://zyro-client.pages.dev"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT HUP INT TERM

fail() {
  printf 'Zyro installer: %s\n' "$1" >&2
  exit 1
}

command -v curl >/dev/null 2>&1 || fail "curl is required."
command -v sha256sum >/dev/null 2>&1 || fail "sha256sum is required."
[ "$(uname -m)" = "x86_64" ] || fail "Zyro currently supports x86_64 Linux only."

if [ ! -r /etc/os-release ]; then
  fail "Cannot identify this Linux distribution (/etc/os-release is missing)."
fi

. /etc/os-release
DISTRO_ID="${ID:-unknown}"
DISTRO_LIKE="${ID_LIKE:-}"

case " $DISTRO_ID $DISTRO_LIKE " in
  *" debian "*|*" ubuntu "*)
    PLATFORM="deb"
    FILE="zyro-client_amd64.deb"
    ;;
  *)
    PLATFORM="appimage"
    FILE="ZyroClient.AppImage"
    ;;
esac

META="$TMP/meta.json"
curl --fail --silent --show-error --location --retry 3 "$BASE/api/latest" --output "$META" ||
  fail "Could not retrieve the latest release information."

VERSION="$(sed -n 's/.*"version"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' "$META" | head -n 1)"
[ -n "$VERSION" ] || fail "The latest release metadata did not contain a version."

case "$VERSION" in
  *[!A-Za-z0-9.+-]*|'') fail "The release version contains unsupported characters." ;;
esac

curl --fail --silent --show-error --location --retry 3 \
  "$BASE/download/$PLATFORM/$VERSION" --output "$TMP/$FILE" ||
  fail "Could not download Zyro Client $VERSION."

EXPECTED="$(curl --fail --silent --show-error --location --retry 3 \
  "$BASE/download/$PLATFORM/$VERSION/sha256")" ||
  fail "Could not download the SHA-256 checksum."

EXPECTED="$(printf '%s' "$EXPECTED" | tr -d '[:space:]')"
case "$EXPECTED" in
  *[!a-fA-F0-9]*|'') fail "The published SHA-256 checksum is invalid." ;;
esac
[ "${#EXPECTED}" -eq 64 ] || fail "The published SHA-256 checksum is not 64 characters."

ACTUAL="$(sha256sum "$TMP/$FILE" | awk '{print $1}')"
if [ "$ACTUAL" != "$EXPECTED" ]; then
  fail "SHA-256 verification failed. The downloaded file was NOT installed or executed."
fi

printf 'Verified Zyro Client %s (%s).\n' "$VERSION" "$PLATFORM"

if [ "$PLATFORM" = "deb" ]; then
  command -v apt-get >/dev/null 2>&1 || fail "This distribution was identified as Debian/Ubuntu but apt-get is unavailable."
  if [ "$(id -u)" -eq 0 ]; then
    apt-get install -y "$TMP/$FILE" || fail "The verified .deb package could not be installed."
  elif command -v sudo >/dev/null 2>&1; then
    sudo apt-get install -y "$TMP/$FILE" || fail "The verified .deb package could not be installed."
  else
    fail "Install sudo or run this installer as root to install the verified .deb package."
  fi
else
  mkdir -p "$HOME/.local/bin" || fail "Could not create ~/.local/bin."
  install -m 0755 "$TMP/$FILE" "$HOME/.local/bin/zyro-client" ||
    fail "Could not install the verified AppImage to ~/.local/bin."
  printf 'Installed to %s/.local/bin/zyro-client\n' "$HOME"
  printf 'Run it with: ~/.local/bin/zyro-client\n'
fi
