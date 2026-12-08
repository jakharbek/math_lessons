import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// Подпись релиза: ключ из переменных окружения (секреты GitHub Actions). Без них релиз подписывается
// отладочным ключом — APK ставится, но обновление поверх версии с другим ключом потребует переустановки.
val signingProps = Properties().apply {
    System.getenv("ANDROID_KEYSTORE_FILE")?.let { setProperty("storeFile", it) }
    System.getenv("ANDROID_KEYSTORE_PASSWORD")?.let { setProperty("storePassword", it) }
    System.getenv("ANDROID_KEY_ALIAS")?.let { setProperty("keyAlias", it) }
    System.getenv("ANDROID_KEY_PASSWORD")?.let { setProperty("keyPassword", it) }
}
val hasReleaseKey = signingProps.getProperty("storeFile")?.let { file(it).exists() } == true

// server.js — тот же файл, что в claude-server/ (одна копия на репозиторий).
val serverAssets = layout.buildDirectory.dir("generated/serverAssets")
val copyServer by tasks.registering(Copy::class) {
    from(rootProject.file("../claude-server/server.js"))
    into(serverAssets.map { it.dir("claude-server") })
}

android {
    namespace = "uz.javharbek.claudeserver"
    compileSdk = 36

    defaultConfig {
        applicationId = "uz.javharbek.claudeserver"
        minSdk = 26
        targetSdk = 36
        versionCode = (System.getenv("APP_VERSION_CODE") ?: "1").toInt()
        versionName = System.getenv("APP_VERSION_NAME") ?: "1.0"
        ndk { abiFilters += listOf("arm64-v8a", "x86_64") }
    }

    signingConfigs {
        if (hasReleaseKey) {
            create("release") {
                storeFile = file(signingProps.getProperty("storeFile"))
                storePassword = signingProps.getProperty("storePassword")
                keyAlias = signingProps.getProperty("keyAlias")
                keyPassword = signingProps.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            signingConfig = if (hasReleaseKey) signingConfigs.getByName("release") else signingConfigs.getByName("debug")
        }
    }

    buildFeatures { buildConfig = true }

    lint {
        textReport = true
        // Приложение ставится с сайта курса, а не из Google Play: правила магазина о батарее здесь не к месту.
        disable += setOf("BatteryLife")
        // Версии библиотек обновляются осознанно, а не по каждому новому выпуску.
        disable += setOf("GradleDependency", "NewerVersionAvailable", "AndroidGradlePluginVersion")
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    // proot и его загрузчик запускаются как программы, поэтому лежат распакованными в nativeLibraryDir.
    packaging { jniLibs { useLegacyPackaging = true } }

    sourceSets["main"].assets.srcDir(serverAssets)
}

kotlin { jvmToolchain(17) }

tasks.named("preBuild") { dependsOn(copyServer) }

dependencies {
    implementation("androidx.core:core-ktx:1.17.0")
    implementation("androidx.appcompat:appcompat:1.7.1")
    implementation("androidx.activity:activity-ktx:1.10.1")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.9.4")
    implementation("com.google.android.material:material:1.13.0")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.10.2")
    implementation("org.apache.commons:commons-compress:1.28.0")
}
