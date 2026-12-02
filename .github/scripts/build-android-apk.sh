#!/usr/bin/env bash
set -euo pipefail

# Wrapper around scripts/build-android-apk.mjs for CI/bash compatibility.
# Usage:
#   build-android-apk.sh [dist_dir] [out_apk_path] [version_name] [version_code]

OUT_APK_PATH="${2:-}"
VERSION_NAME="${3:-}"
VERSION_CODE="${4:-}"

ARGS=(--skip-web-build)
if [ -n "${VERSION_NAME}" ]; then
  ARGS+=(--version-name "${VERSION_NAME}")
fi
if [ -n "${VERSION_CODE}" ]; then
  ARGS+=(--version-code "${VERSION_CODE}")
fi

node scripts/build-android-apk.mjs "${ARGS[@]}"

if [ -n "${OUT_APK_PATH}" ]; then
  BUILT_APK="$(find release-assets -maxdepth 1 -name '*.apk' ! -name '*-debug.apk' ! -name '*-unsigned.apk' | head -n 1 || true)"
  if [ -z "${BUILT_APK}" ]; then
    BUILT_APK="$(find release-assets -maxdepth 1 -name '*.apk' | head -n 1 || true)"
  fi
  if [ -n "${BUILT_APK}" ] && [ "${BUILT_APK}" != "${OUT_APK_PATH}" ]; then
    mkdir -p "$(dirname "${OUT_APK_PATH}")"
    cp "${BUILT_APK}" "${OUT_APK_PATH}"
  fi
fi
