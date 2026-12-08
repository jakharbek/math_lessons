#!/usr/bin/env bash
# Собирает proot для APK: green-green-avk/build-proot-android (proot со статически вшитым talloc и отдельным
# загрузчиком, «make-proot-for-apk»: файлы названы lib*.so, чтобы Android положил их в nativeLibraryDir).
# Результат — app/src/main/jniLibs/<abi>/libproot.so, libproot-loader.so (+ libproot-loader32.so).
#
#   ANDROID_NDK_HOME=… bash android/tools/build-proot.sh
set -euo pipefail

NDK="${ANDROID_NDK_HOME:?Укажите ANDROID_NDK_HOME (NDK 23.2.8568313)}"
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
OUT="$HERE/../app/src/main/jniLibs"
REPO=https://github.com/green-green-avk/build-proot-android.git
WORK="${PROOT_WORK:-$(mktemp -d)}"

git clone --depth 1 "$REPO" "$WORK/src"
cd "$WORK/src"
echo "build-proot-android: $(git rev-parse HEAD)"
ls -la packages || true

sed -i "s|^NDK=.*|NDK=\"$NDK\"|; s|^ARCHS=.*|ARCHS='aarch64 x86_64'|" config
grep -E '^(NDK|ARCHS|PROOT_V|TALLOC_V)=' config

./get-talloc.sh >/dev/null
./get-proot.sh >/dev/null
./make-talloc-static.sh
./make-proot-for-apk.sh

for pair in aarch64:arm64-v8a x86_64:x86_64; do
  arch="${pair%%:*}" abi="${pair#*:}"
  src="build/root-$arch/root-apk/bin"
  ls -la "$src"
  mkdir -p "$OUT/$abi"
  cp "$src/libproot.so" "$src/libproot-loader.so" "$OUT/$abi/"
  if [ -f "$src/libproot-loader32.so" ]; then cp "$src/libproot-loader32.so" "$OUT/$abi/"; fi
done
find "$OUT" -type f -exec ls -la {} \;
