allprojects {
    repositories {
        google()
        mavenCentral()
    }
}

val newBuildDir: Directory =
    rootProject.layout.buildDirectory
        .dir("../../build")
        .get()
rootProject.layout.buildDirectory.value(newBuildDir)

subprojects {
    val newSubprojectBuildDir: Directory = newBuildDir.dir(project.name)
    project.layout.buildDirectory.value(newSubprojectBuildDir)
}

subprojects {
    project.evaluationDependsOn(":app")

    // tflite_flutter ships with compileSdk 31 but its AndroidX deps need 34+
    if (project.name == "tflite_flutter") {
        project.afterEvaluate {
            val android = project.extensions.findByName("android")
                as? com.android.build.gradle.LibraryExtension
            android?.compileSdk = 36
        }
    }

    if (project.name == "flutter_jailbreak_detection") {
        project.afterEvaluate {
            val android = project.extensions.findByName("android")
                as? com.android.build.gradle.LibraryExtension
            android?.namespace = "appmire.be.flutterjailbreakdetection"
            android?.compileSdk = 36
        }
    }
}

tasks.register<Delete>("clean") {
    delete(rootProject.layout.buildDirectory)
}
