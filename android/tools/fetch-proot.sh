#!/usr/bin/env bash
# proot для APK — сборка Termux (packages.termux.dev, пакеты proot и libtalloc): её же использует proot-distro.
# В ней есть то, без чего Ubuntu на Android не работает: обработка SIGSYS от seccomp-фильтра приложений Android
# (на x86_64 он запрещает старые вызовы mkdir, dup2, …, и proot подменяет их на mkdirat, dup3, …).
#
# Проверка целостности: InRelease → SHA-256 списка Packages → SHA-256 каждого .deb (всё по HTTPS).
# Результат — app/src/main/jniLibs/<abi>/: libproot.so, libproot-loader.so, libproot-loader32.so, libtalloc.so.
# Android кладёт lib*.so в nativeLibraryDir, откуда приложению разрешено запускать программы; поэтому
# libtalloc.so.2 переименован в libtalloc.so, а ссылка на него в proot исправлена patchelf.
#
#   bash android/tools/fetch-proot.sh            (нужны curl, dpkg-deb, patchelf)
set -euo pipefail

REPO=https://packages.termux.dev/apt/termux-main
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
OUT="$HERE/../app/src/main/jniLibs"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
for t in curl dpkg-deb patchelf sha256sum; do
  command -v "$t" >/dev/null || { echo "нужна программа $t" >&2; exit 1; }
done

get() { curl -fsSL --retry 4 --retry-delay 5 -o "$2" "$1"; }

curl_release() {
  get "$REPO/dists/stable/InRelease" "$TMP/InRelease"
}

# Поле пакета из списка Packages: field <Packages> <пакет> <поле>
field() {
  awk -v pkg="$2" -v key="$3" '
    /^Package: / { cur = substr($0, 10) }
    cur == pkg && index($0, key ": ") == 1 { print substr($0, length(key) + 3); exit }
  ' "$1"
}

fetch() { # архитектура Termux, ABI Android
  local arch="$1" abi="$2" dir="$TMP/$1"
  mkdir -p "$dir" "$OUT/$abi"
  local rel="main/binary-$arch/Packages"
  local want
  want=$(awk -v f="$rel" '/^SHA256:/ { s = 1; next } /^[A-Za-z]/ { s = 0 } s && $3 == f { print $1 }' "$TMP/InRelease")
  [ -n "$want" ] || { echo "нет $rel в InRelease" >&2; exit 1; }
  get "$REPO/dists/stable/$rel" "$dir/Packages"
  echo "$want  $dir/Packages" | sha256sum -c - >/dev/null

  local deps
  deps=$(field "$dir/Packages" proot Depends)
  case "$deps" in libtalloc | "libtalloc "*) ;; *) false ;; esac || { echo "proot ($arch) зависит от «$deps» — проверьте сборку" >&2; exit 1; }

  local pkg
  for pkg in proot libtalloc; do
    local file sum ver
    file=$(field "$dir/Packages" "$pkg" Filename)
    sum=$(field "$dir/Packages" "$pkg" SHA256)
    ver=$(field "$dir/Packages" "$pkg" Version)
    if [ -z "$file" ] || [ -z "$sum" ]; then echo "нет пакета $pkg ($arch)" >&2; exit 1; fi
    get "$REPO/$file" "$dir/$pkg.deb"
    echo "$sum  $dir/$pkg.deb" | sha256sum -c - >/dev/null
    dpkg-deb -x "$dir/$pkg.deb" "$dir/root"
    echo "$abi: $pkg $ver"
  done

  local usr="$dir/root/data/data/com.termux/files/usr"
  local talloc
  talloc=$(find "$usr/lib" -maxdepth 1 -type f -name 'libtalloc.so.*' | head -n 1)
  [ -n "$talloc" ] || { echo "нет libtalloc.so.* ($arch)" >&2; exit 1; }
  install -m 0755 "$usr/bin/proot" "$OUT/$abi/libproot.so"
  install -m 0755 "$usr/libexec/proot/loader" "$OUT/$abi/libproot-loader.so"
  if [ -f "$usr/libexec/proot/loader32" ]; then
    install -m 0755 "$usr/libexec/proot/loader32" "$OUT/$abi/libproot-loader32.so"
  fi
  install -m 0755 "$talloc" "$OUT/$abi/libtalloc.so"

  local need
  need=$(patchelf --print-needed "$OUT/$abi/libproot.so" | grep '^libtalloc' || true)
  [ -n "$need" ] || { echo "proot ($arch) не ссылается на libtalloc" >&2; exit 1; }
  patchelf --replace-needed "$need" libtalloc.so "$OUT/$abi/libproot.so"
  patchelf --set-soname libtalloc.so "$OUT/$abi/libtalloc.so"
  patchelf --remove-rpath "$OUT/$abi/libproot.so"
  echo "$abi: proot needs $(patchelf --print-needed "$OUT/$abi/libproot.so" | tr '\n' ' ')"
}

rm -rf "$OUT"
curl_release
fetch aarch64 arm64-v8a
fetch x86_64 x86_64
ls -la "$OUT"/*
