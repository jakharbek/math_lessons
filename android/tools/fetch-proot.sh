#!/usr/bin/env bash
# proot для APK: сборка green-green-avk/build-proot-android (её использует терминал AnotherTerm) — proot со
# статически вшитым talloc и отдельным загрузчиком, зависит только от libc/libdl Android. Архивы сверяются по
# SHA-256: другой файл по тому же адресу сборку остановит.
# Результат — app/src/main/jniLibs/<abi>/libproot.so, libproot-loader.so, libproot-loader32.so: Android кладёт
# lib*.so в nativeLibraryDir, откуда приложению разрешено запускать программы.
#
#   bash android/tools/fetch-proot.sh
set -euo pipefail

BASE=https://raw.githubusercontent.com/green-green-avk/build-proot-android/master/packages
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
OUT="$HERE/../app/src/main/jniLibs"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

fetch() { # архитектура proot, ABI Android, SHA-256 архива
  local arch="$1" abi="$2" sum="$3" f="$TMP/proot-$1.tar.gz"
  curl -fsSL --retry 3 -o "$f" "$BASE/proot-android-$arch.tar.gz"
  echo "$sum  $f" | sha256sum -c -
  mkdir -p "$TMP/$arch" "$OUT/$abi"
  tar -xzf "$f" -C "$TMP/$arch"
  cp "$TMP/$arch/root/bin/proot" "$OUT/$abi/libproot.so"
  cp "$TMP/$arch/root/libexec/proot/loader" "$OUT/$abi/libproot-loader.so"
  cp "$TMP/$arch/root/libexec/proot/loader32" "$OUT/$abi/libproot-loader32.so"
}

fetch aarch64 arm64-v8a 9629eb30cdf86e95c6ba681f8ab89c6fdaa9eca093d5577163513c99af5ca281
fetch x86_64 x86_64 f7ecbd4ee1041eefc2d843aa9c080a583fd6c3bb010b3bb7b7522ba05e06bf95
ls -la "$OUT"/*
