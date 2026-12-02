#!/usr/bin/env bash
set -euo pipefail

DIST_DIR="${1:?Usage: build-android-apk.sh <dist_dir> <out_apk_path> [version_name] [version_code]}"
OUT_APK_PATH="${2:?Usage: build-android-apk.sh <dist_dir> <out_apk_path> [version_name] [version_code]}"
VERSION_NAME="${3:-1.0.0}"
VERSION_CODE="${4:-1}"

if [ ! -d "${DIST_DIR}" ]; then
  echo "Error: dist directory '${DIST_DIR}' not found." >&2
  exit 1
fi

WORK_DIR="/tmp/reshoes-android-shell"
rm -rf "${WORK_DIR}"
mkdir -p "${WORK_DIR}/app/src/main/java/com/reshoes/technician"
mkdir -p "${WORK_DIR}/app/src/main/assets"

cp -R "${DIST_DIR}/." "${WORK_DIR}/app/src/main/assets/"

if [ -f "public/images/reshoes-logo.png" ]; then
  for density in mdpi hdpi xhdpi xxhdpi xxxhdpi; do
    mkdir -p "${WORK_DIR}/app/src/main/res/mipmap-${density}"
    cp "public/images/reshoes-logo.png" "${WORK_DIR}/app/src/main/res/mipmap-${density}/ic_launcher.png"
  done
  ICON_ATTR='android:icon="@mipmap/ic_launcher"'
else
  ICON_ATTR=''
fi

cat > "${WORK_DIR}/settings.gradle" <<'EOF'
pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}
rootProject.name = "ReShoesTechnician"
include(":app")
EOF

cat > "${WORK_DIR}/build.gradle" <<'EOF'
plugins {
    id 'com.android.application' version '8.7.3' apply false
}
EOF

cat > "${WORK_DIR}/gradle.properties" <<'EOF'
org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
android.enableJetifier=false
EOF

cat > "${WORK_DIR}/app/build.gradle" <<EOF
plugins {
    id 'com.android.application'
}

android {
    namespace 'com.reshoes.technician'
    compileSdk 35

    defaultConfig {
        applicationId "com.reshoes.technician"
        minSdk 24
        targetSdk 35
        versionCode ${VERSION_CODE}
        versionName "${VERSION_NAME}"
    }

    buildTypes {
        release {
            minifyEnabled false
        }
    }

    compileOptions {
        sourceCompatibility JavaVersion.VERSION_17
        targetCompatibility JavaVersion.VERSION_17
    }
}

configurations.configureEach {
    // Kotlin 1.8+ folds the JDK 7/8 extension classes into kotlin-stdlib.
    // Exclude legacy split artifacts pulled by older AndroidX transitive dependencies
    // to prevent duplicate classes during D8 packaging.
    exclude group: 'org.jetbrains.kotlin', module: 'kotlin-stdlib-jdk7'
    exclude group: 'org.jetbrains.kotlin', module: 'kotlin-stdlib-jdk8'
}

dependencies {
    implementation 'androidx.appcompat:appcompat:1.7.0'
    implementation 'androidx.webkit:webkit:1.12.1'
}
EOF

cat > "${WORK_DIR}/app/src/main/AndroidManifest.xml" <<EOF
<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-permission android:name="android.permission.READ_MEDIA_IMAGES" />
    <uses-permission
        android:name="android.permission.READ_EXTERNAL_STORAGE"
        android:maxSdkVersion="32" />
    <uses-feature
        android:name="android.hardware.camera"
        android:required="false" />

    <application
        android:allowBackup="true"
        android:label="ReShoes Technician"
        ${ICON_ATTR}
        android:supportsRtl="true"
        android:theme="@style/Theme.AppCompat.DayNight.NoActionBar"
        android:usesCleartextTraffic="true">
        <activity
            android:name=".MainActivity"
            android:configChanges="orientation|screenSize|keyboardHidden"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>

</manifest>
EOF

cat > "${WORK_DIR}/app/src/main/java/com/reshoes/technician/MainActivity.java" <<'EOF'
package com.reshoes.technician;

import android.annotation.SuppressLint;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.annotation.Nullable;
import androidx.appcompat.app.AppCompatActivity;
import androidx.webkit.WebViewAssetLoader;

public class MainActivity extends AppCompatActivity {
    private WebView webView;
    private ValueCallback<Uri[]> filePathCallback;
    private ActivityResultLauncher<Intent> fileChooserLauncher;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        fileChooserLauncher = registerForActivityResult(
            new ActivityResultContracts.StartActivityForResult(),
            result -> {
                if (filePathCallback == null) return;
                Uri[] results = WebChromeClient.FileChooserParams.parseResult(
                    result.getResultCode(),
                    result.getData()
                );
                filePathCallback.onReceiveValue(results);
                filePathCallback = null;
            }
        );

        webView = new WebView(this);
        setContentView(webView);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);

        final WebViewAssetLoader assetLoader = new WebViewAssetLoader.Builder()
            .addPathHandler("/", new WebViewAssetLoader.AssetsPathHandler(this))
            .build();

        webView.setWebViewClient(new WebViewClient() {
            @Nullable
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if ("appassets.androidplatform.net".equals(url.getHost())) {
                    WebResourceResponse res = assetLoader.shouldInterceptRequest(url);
                    if (res != null) return res;
                }
                return super.shouldInterceptRequest(view, request);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if ("appassets.androidplatform.net".equals(uri.getHost())) {
                    return false;
                }
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, uri));
                } catch (Exception ignored) {
                    return false;
                }
                return true;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                view.evaluateJavascript("window.__RESHOES_NATIVE_APK__ = true;", null);
                super.onPageFinished(view, url);
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(
                WebView webView,
                ValueCallback<Uri[]> callback,
                FileChooserParams fileChooserParams
            ) {
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                }
                filePathCallback = callback;
                try {
                    fileChooserLauncher.launch(fileChooserParams.createIntent());
                } catch (Exception e) {
                    filePathCallback = null;
                    return false;
                }
                return true;
            }
        });

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (webView.canGoBack()) {
                    webView.goBack();
                } else {
                    setEnabled(false);
                    getOnBackPressedDispatcher().onBackPressed();
                }
            }
        });

        webView.loadUrl("https://appassets.androidplatform.net/index.html");
    }
}
EOF

pushd "${WORK_DIR}" >/dev/null
gradle assembleDebug --no-daemon --stacktrace
popd >/dev/null

mkdir -p "$(dirname "${OUT_APK_PATH}")"
cp "${WORK_DIR}/app/build/outputs/apk/debug/app-debug.apk" "${OUT_APK_PATH}"
echo "Built Android APK at ${OUT_APK_PATH}"
