import java.net.URI

plugins {
    id("com.android.application")
}

/** The web app this shows. Test versions reach your computer over USB, see the README. */
val testAddress = "http://localhost:3000"
val address = providers.gradleProperty("ownerpilot.address").orNull

fun addressOf(site: String): Map<String, Any> {
    val uri = URI(site)
    return mapOf("startUrl" to "$site/open-app", "host" to uri.host)
}

fun linkTo(site: String) =
    """[{\"relation\":[\"delegate_permission/common.handle_all_urls\"],\"target\":{\"namespace\":\"web\",\"site\":\"$site\"}}]"""

android {
    namespace = "app.ownerpilot"
    compileSdk = 36

    defaultConfig {
        // Cannot change after the first upload to Google Play.
        applicationId = "app.ownerpilot"
        minSdk = 26
        targetSdk = 36
        versionCode = 1
        versionName = "1.0"
    }

    buildTypes {
        debug {
            // Sits next to the real app on one phone.
            applicationIdSuffix = ".test"
            manifestPlaceholders += addressOf(testAddress) + ("appName" to "OwnerPilot Test")
            resValue("string", "asset_statements", linkTo(testAddress))
        }
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
            // Checked below: a release needs the real address.
            val site = address ?: "https://example.invalid"
            manifestPlaceholders += addressOf(site) + ("appName" to "OwnerPilot")
            resValue("string", "asset_statements", linkTo(site))
        }
    }

    buildFeatures {
        resValues = true
    }

    lint {
        warningsAsErrors = true
        textReport = true
        // Newer versions of libraries and Android are not a mistake.
        disable += setOf("GradleDependency", "AndroidGradlePluginVersion", "OldTargetApi", "NewerVersionAvailable")
    }
}

tasks.matching { it.name == "preReleaseBuild" }.configureEach {
    doFirst {
        require(address != null && address.matches(Regex("https://[a-z0-9.-]+"))) {
            "Build it with -Pownerpilot.address=https://your-address (no slash at the end)."
        }
    }
}

dependencies {
    implementation("com.google.androidbrowserhelper:androidbrowserhelper:2.8.0")
}
