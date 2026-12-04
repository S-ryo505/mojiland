plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val runNo = (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()

android {
    namespace = "jp.mojiland.app"
    compileSdk = 34
    defaultConfig {
        applicationId = "jp.mojiland.app"
        minSdk = 26
        targetSdk = 34
        versionCode = runNo
        versionName = "1.0.$runNo"
    }
    // always the same key (from the KEYSTORE_B64 / KEYSTORE_PASS secrets), so a new version
    // installs over the old one and keeps the saved progress
    val pass = (System.getenv("KEYSTORE_PASS") ?: "").ifEmpty { "android" }
    signingConfigs {
        create("family") {
            storeFile = file("family.keystore")
            storePassword = pass
            keyAlias = "mojiland"
            keyPassword = pass
        }
    }
    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("family")
        }
        debug { signingConfig = signingConfigs.getByName("family") }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
    lint { abortOnError = false; checkReleaseBuilds = false }
}

dependencies {
    implementation("androidx.webkit:webkit:1.11.0")
}
