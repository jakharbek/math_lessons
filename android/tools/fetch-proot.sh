#!/usr/bin/env bash
# proot для APK — сборка Termux (packages.termux.dev, пакеты proot и libtalloc): её же использует proot-distro.
# В ней есть то, без чего Ubuntu на Android не работает: обработка SIGSYS от seccomp-фильтра приложений Android
# (на x86_64 он запрещает старые вызовы mkdir, dup2, …, и proot подменяет их на mkdirat, dup3, …).
#
# Проверка целостности: InRelease → SHA-256 списка Packages → SHA-256 каждого .deb (всё по HTTPS).
# Результат — app/src/main/jniLibs/<abi>/: libproot.so, libproot-loader.so, libproot-loader32.so и библиотеки,
# от которых зависит proot (libtalloc.so, libandroid-shmem.so). Android кладёт lib*.so в nativeLibraryDir, откуда
# приложению разрешено запускать программы; поэтому libtalloc.so.2 переименован в libtalloc.so, а ссылки в proot
# исправлены patchelf.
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

  # Пакет: скачать, сверить, распаковать. Печатает его зависимости (без версий), через пробел.
  unpack() {
    local pkg="$1" file sum ver
    file=$(field "$dir/Packages" "$pkg" Filename)
    sum=$(field "$dir/Packages" "$pkg" SHA256)
    ver=$(field "$dir/Packages" "$pkg" Version)
    if [ -z "$file" ] || [ -z "$sum" ]; then echo "нет пакета $pkg ($arch)" >&2; exit 1; fi
    get "$REPO/$file" "$dir/$pkg.deb"
    echo "$sum  $dir/$pkg.deb" | sha256sum -c - >/dev/null
    dpkg-deb -x "$dir/$pkg.deb" "$dir/root"
    echo "$abi: $pkg $ver" >&2
    field "$dir/Packages" "$pkg" Depends | sed -E 's/\([^)]*\)//g; s/,/ /g'
  }

  local usr="$dir/root/data/data/com.termux/files/usr"
  local deps dep sub
  deps=$(unpack proot)
  install -m 0755 "$usr/bin/proot" "$OUT/$abi/libproot.so"
  install -m 0755 "$usr/libexec/proot/loader" "$OUT/$abi/libproot-loader.so"
  if [ -f "$usr/libexec/proot/loader32" ]; then
    install -m 0755 "$usr/libexec/proot/loader32" "$OUT/$abi/libproot-loader32.so"
  fi
  patchelf --remove-rpath "$OUT/$abi/libproot.so"

  # Библиотеки-зависимости proot: каждая — lib<имя>.so рядом с proot (Android упакует только *.so).
  for dep in $deps; do
    sub=$(unpack "$dep")
    for d in $sub; do
      case " $deps " in *" $d "*) ;; *) echo "$dep ($arch) зависит от $d — добавьте в сборку" >&2; exit 1 ;; esac
    done
    local need lib real
    need=$(patchelf --print-needed "$OUT/$abi/libproot.so" | grep -E "^${dep}\.so" || true)
    [ -n "$need" ] || { echo "proot ($arch) не ссылается на $dep" >&2; exit 1; }
    real=$(readlink -f "$usr/lib/$need")
    [ -f "$real" ] || { echo "нет $usr/lib/$need" >&2; exit 1; }
    lib="$dep.so"
    install -m 0755 "$real" "$OUT/$abi/$lib"
    patchelf --set-soname "$lib" "$OUT/$abi/$lib"
    [ "$need" = "$lib" ] || patchelf --replace-needed "$need" "$lib" "$OUT/$abi/libproot.so"
  done
  echo "$abi: proot needs $(patchelf --print-needed "$OUT/$abi/libproot.so" | tr '\n' ' ')"
  for f in "$OUT/$abi"/*.so; do
    for n in $(patchelf --print-needed "$f"); do
      case "$n" in libc.so | libdl.so | libm.so | liblog.so) ;;
        *) [ -f "$OUT/$abi/$n" ] || { echo "$(basename "$f") ($arch) требует $n — его нет" >&2; exit 1; } ;;
      esac
    done
  done
}

rm -rf "$OUT"
curl_release
fetch aarch64 arm64-v8a
fetch x86_64 x86_64
ls -la "$OUT"/*
