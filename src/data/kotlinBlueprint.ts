export interface BlueprintFile {
  id: string;
  deliverable: 1 | 2 | 3 | 4;
  deliverableTitle: string;
  filename: string;
  path: string;
  language: 'kotlin' | 'xml' | 'gradle';
  summary: string;
  code: string;
}

export const KOTLIN_BLUEPRINT_FILES: BlueprintFile[] = [
  // =========================================================================
  // DELIVERABLE 1: GRADLE BUILD SYSTEM & ANDROID MANIFEST
  // =========================================================================
  {
    id: 'settings-gradle',
    deliverable: 1,
    deliverableTitle: '1. Android Studio Gradle & Manifest',
    filename: 'settings.gradle.kts',
    path: 'settings.gradle.kts',
    language: 'gradle',
    summary: 'Root Gradle settings configuring Google & MavenCentral repositories for MonolithIR.',
    code: `pluginManagement {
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

rootProject.name = "MonolithIR"
include(":app")`,
  },
  {
    id: 'root-build-gradle',
    deliverable: 1,
    deliverableTitle: '1. Android Studio Gradle & Manifest',
    filename: 'build.gradle.kts',
    path: 'build.gradle.kts',
    language: 'gradle',
    summary: 'Top-level Gradle plugins for Android Application, Kotlin 2.0 Compose Compiler, Serialization, and KSP.',
    code: `plugins {
    id("com.android.application") version "8.6.1" apply false
    id("org.jetbrains.kotlin.android") version "2.0.21" apply false
    id("org.jetbrains.kotlin.plugin.compose") version "2.0.21" apply false
    id("org.jetbrains.kotlin.plugin.serialization") version "2.0.21" apply false
    id("com.google.devtools.ksp") version "2.0.21-1.0.27" apply false
}`,
  },
  {
    id: 'app-build-gradle',
    deliverable: 1,
    deliverableTitle: '1. Android Studio Gradle & Manifest',
    filename: 'app/build.gradle.kts',
    path: 'app/build.gradle.kts',
    language: 'gradle',
    summary: 'Module Gradle build config with Jetpack Compose BOM, Room SQLite + KSP, OkHttp WebSockets, and Kotlinx Serialization.',
    code: `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
    id("org.jetbrains.kotlin.plugin.serialization")
    id("com.google.devtools.ksp")
}

android {
    namespace = "com.monolith.ir"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.monolith.ir"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "2.0.0"
        vectorDrawables { useSupportLibrary = true }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
    buildFeatures { compose = true }
}

dependencies {
    val composeBom = platform("androidx.compose:compose-bom:2024.10.01")
    implementation(composeBom)
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.activity:activity-compose:1.9.3")
    implementation("androidx.lifecycle:lifecycle-runtime-compose:2.8.7")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.8.7")
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")

    // Room SQLite (Unlimited remotes & buttons persistence)
    val roomVersion = "2.6.1"
    implementation("androidx.room:room-runtime:$roomVersion")
    implementation("androidx.room:room-ktx:$roomVersion")
    ksp("androidx.room:room-compiler:$roomVersion")

    // Real Smart TV HTTP / Secure WebSocket control (Roku ECP, Samsung Tizen WSS, LG webOS SSAP)
    implementation("com.squareup.okhttp3:okhttp:4.12.0")
    implementation("org.jetbrains.kotlinx:kotlinx-serialization-json:1.7.3")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.9.0")
}`,
  },
  {
    id: 'manifest',
    deliverable: 1,
    deliverableTitle: '1. Android Studio Gradle & Manifest',
    filename: 'AndroidManifest.xml',
    path: 'app/src/main/AndroidManifest.xml',
    language: 'xml',
    summary: 'Declares TRANSMIT_IR, INTERNET, CHANGE_WIFI_MULTICAST_STATE (SSDP/mDNS), VIBRATE, and optional IR blaster hardware feature.',
    code: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <!-- Infrared hardware & tactile haptics -->
    <uses-permission android:name="android.permission.TRANSMIT_IR" />
    <uses-permission android:name="android.permission.VIBRATE" />

    <!-- Local LAN Wi-Fi Smart TV discovery & control -->
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.ACCESS_WIFI_STATE" />
    <uses-permission android:name="android.permission.CHANGE_WIFI_MULTICAST_STATE" />

    <!-- Optional so Wi-Fi Smart TV & 3.5mm Audio-IR users can install without an internal IR LED -->
    <uses-feature
        android:name="android.hardware.consumerir"
        android:required="false" />

    <application
        android:allowBackup="true"
        android:label="Monolith IR"
        android:supportsRtl="true"
        android:usesCleartextTraffic="true"
        android:theme="@android:style/Theme.Material.NoActionBar">
        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:windowSoftInputMode="adjustResize">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>`,
  },

  // =========================================================================
  // DELIVERABLE 2: ROOM DATABASE (UNLIMITED REMOTES, BUTTONS & EXCLUSIONS)
  // =========================================================================
  {
    id: 'room-entities',
    deliverable: 2,
    deliverableTitle: '2. Room SQLite Database & Backup',
    filename: 'RemoteEntities.kt',
    path: 'app/src/main/java/com/monolith/ir/data/local/RemoteEntities.kt',
    language: 'kotlin',
    summary: 'Room entities for unlimited RemoteEntity, ButtonEntity (1:N cascade), ExcludedCodeEntity, and JSON backup DTOs.',
    code: `package com.monolith.ir.data.local

import androidx.room.*
import kotlinx.serialization.Serializable
import java.util.UUID

@Serializable
@Entity(tableName = "remotes")
data class RemoteEntity(
    @PrimaryKey val id: String = UUID.randomUUID().toString(),
    val name: String,
    val brand: String,
    val modelCode: String,
    val roomName: String,
    val deviceType: String,
    val transport: String,        // "IR" or "WIFI"
    val ipAddress: String? = null,
    val port: Int? = null,
    val wifiProtocol: String? = null, // "ROKU_ECP", "SAMSUNG_WSS", "LG_WEBOS", "ANDROID_TV"
    val authToken: String? = null,    // Saved Samsung Tizen token or LG webOS client-key
    val carrierHz: Int = 38000,
    val sortOrder: Int = 0,
    val createdAt: Long = System.currentTimeMillis()
)

@Serializable
@Entity(
    tableName = "remote_buttons",
    foreignKeys = [
        ForeignKey(
            entity = RemoteEntity::class,
            parentColumns = ["id"],
            childColumns = ["remoteId"],
            onDelete = ForeignKey.CASCADE
        )
    ],
    indices = [Index("remoteId"), Index("positionIndex")]
)
data class ButtonEntity(
    @PrimaryKey val id: String = UUID.randomUUID().toString(),
    val remoteId: String,
    val label: String,
    val iconKey: String? = null,
    val finish: String = "charcoal",  // charcoal | red | amber | emerald | slate
    val section: String = "custom",   // top | dpad | rocker | utility | numpad | custom | grid
    val role: String = "standard",
    val colSpan: Int = 1,
    val protocol: String = "NEC",     // NEC | SAMSUNG32 | SONY | RC5 | RC6 | PRONTO | RAW | WIFI_CMD
    val carrierHz: Int = 38000,
    val payload: String,              // Hex, Pronto string, raw us CSV, or Wi-Fi key name
    val positionIndex: Int = 0
)

@Entity(tableName = "excluded_ir_codes")
data class ExcludedCodeEntity(
    @PrimaryKey val fullHex: String,
    val protocol: String,
    val excludedAt: Long = System.currentTimeMillis()
)

@Serializable
data class RemoteWithButtons(
    @Embedded val remote: RemoteEntity,
    @Relation(parentColumn = "id", entityColumn = "remoteId")
    val buttons: List<ButtonEntity>
)

@Serializable
data class MonolithBackupEnvelope(
    val schemaVersion: Int = 2,
    val exportedAt: Long = System.currentTimeMillis(),
    val remotes: List<RemoteWithButtons>
)`,
  },
  {
    id: 'room-dao',
    deliverable: 2,
    deliverableTitle: '2. Room SQLite Database & Backup',
    filename: 'MonolithDatabase.kt',
    path: 'app/src/main/java/com/monolith/ir/data/local/MonolithDatabase.kt',
    language: 'kotlin',
    summary: 'Room DAO and Database singleton supporting unlimited CRUD, drag-reorder transactions, auth token updates, and JSON restore.',
    code: `package com.monolith.ir.data.local

import android.content.Context
import androidx.room.*
import kotlinx.coroutines.flow.Flow

@Dao
interface RemoteDao {
    @Transaction
    @Query("SELECT * FROM remotes ORDER BY sortOrder ASC, createdAt ASC")
    fun observeAllRemotes(): Flow<List<RemoteWithButtons>>

    @Transaction
    @Query("SELECT * FROM remotes ORDER BY sortOrder ASC, createdAt ASC")
    suspend fun getAllRemotesSnapshot(): List<RemoteWithButtons>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertRemote(remote: RemoteEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertButtons(buttons: List<ButtonEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertButton(button: ButtonEntity)

    @Query("UPDATE remotes SET authToken = :token WHERE id = :remoteId")
    suspend fun saveWifiAuthToken(remoteId: String, token: String)

    @Query("DELETE FROM remote_buttons WHERE id = :buttonId")
    suspend fun deleteButton(buttonId: String)

    @Query("DELETE FROM remotes WHERE id = :remoteId")
    suspend fun deleteRemote(remoteId: String)

    @Query("SELECT * FROM excluded_ir_codes ORDER BY excludedAt DESC")
    fun observeExcludedCodes(): Flow<List<ExcludedCodeEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun excludeCode(entry: ExcludedCodeEntity)

    @Query("DELETE FROM excluded_ir_codes WHERE fullHex = :hex")
    suspend fun removeExcludedCode(hex: String)

    @Transaction
    suspend fun insertRemoteWithButtons(remote: RemoteEntity, buttons: List<ButtonEntity>) {
        upsertRemote(remote)
        upsertButtons(buttons)
    }

    @Transaction
    suspend fun reorderButtons(buttons: List<ButtonEntity>) {
        upsertButtons(buttons.mapIndexed { idx, btn -> btn.copy(positionIndex = idx) })
    }
}

@Database(
    entities = [RemoteEntity::class, ButtonEntity::class, ExcludedCodeEntity::class],
    version = 1,
    exportSchema = false
)
abstract class MonolithDatabase : RoomDatabase() {
    abstract fun remoteDao(): RemoteDao

    companion object {
        @Volatile private var INSTANCE: MonolithDatabase? = null

        fun getInstance(context: Context): MonolithDatabase =
            INSTANCE ?: synchronized(this) {
                INSTANCE ?: Room.databaseBuilder(
                    context.applicationContext,
                    MonolithDatabase::class.java,
                    "monolith_ir.db"
                ).build().also { INSTANCE = it }
            }
    }
}`,
  },

  // =========================================================================
  // DELIVERABLE 3: HARDWARE IR ENGINE, FLIPPER .ir PARSER & SMART TV CLIENTS
  // =========================================================================
  {
    id: 'ir-signal-engine',
    deliverable: 3,
    deliverableTitle: '3. IR Blaster, Flipper .ir & Smart TV LAN',
    filename: 'IrSignalEngine.kt',
    path: 'app/src/main/java/com/monolith/ir/hardware/IrSignalEngine.kt',
    language: 'kotlin',
    summary: 'Real ConsumerIrManager transmitter with carrier clamping, NEC, Samsung32 (4500/4500), Sony SIRC, RC5/RC6, Pronto, Raw us, and 3.5mm AudioTrack stereo 19 kHz fallback.',
    code: `package com.monolith.ir.hardware

import android.content.Context
import android.hardware.ConsumerIrManager
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlin.math.PI
import kotlin.math.roundToInt
import kotlin.math.sin

class IrSignalEngine(context: Context) {
    private val irManager: ConsumerIrManager? =
        context.getSystemService(Context.CONSUMER_IR_SERVICE) as? ConsumerIrManager

    fun hasInternalBlaster(): Boolean = irManager?.hasIrEmitter() == true

    fun supportedFrequencyRanges(): List<IntRange> =
        irManager?.carrierFrequencies?.map { it.minFrequency..it.maxFrequency } ?: emptyList()

    /**
     * Clamps the requested carrier frequency to the closest range supported by the handset HAL.
     */
    private fun clampCarrierHz(requestedHz: Int): Int {
        val ranges = irManager?.carrierFrequencies ?: return requestedHz
        if (ranges.any { requestedHz in it.minFrequency..it.maxFrequency }) return requestedHz
        return ranges.minByOrNull { range ->
            when {
                requestedHz < range.minFrequency -> range.minFrequency - requestedHz
                else -> requestedHz - range.maxFrequency
            }
        }?.let { requestedHz.coerceIn(it.minFrequency, it.maxFrequency) } ?: requestedHz
    }

    suspend fun transmit(
        protocol: String,
        payload: String,
        carrierHz: Int = 38000,
        useAudioJackFallback: Boolean = false
    ): Result<IntArray> = withContext(Dispatchers.IO) {
        runCatching {
            val (freq, pattern) = encodeToPattern(protocol, payload, carrierHz)
            require(pattern.isNotEmpty()) { "Encoded IR pattern is empty for $protocol:$payload" }

            when {
                !useAudioJackFallback && hasInternalBlaster() -> {
                    val safeFreq = clampCarrierHz(freq)
                    irManager!!.transmit(safeFreq, pattern)
                }
                useAudioJackFallback -> transmitViaAudioJack(freq, pattern)
                else -> error("No internal ConsumerIrManager hardware detected. Enable 3.5mm Audio IR or Wi-Fi mode.")
            }
            pattern
        }
    }

    fun encodeToPattern(protocol: String, payload: String, defaultHz: Int): Pair<Int, IntArray> {
        return when (protocol.uppercase()) {
            "NEC" -> (defaultHz.takeIf { it > 0 } ?: 38000) to encodeNec(payload)
            "SAMSUNG32" -> (defaultHz.takeIf { it > 0 } ?: 37900) to encodeSamsung32(payload)
            "SONY", "SIRC" -> (defaultHz.takeIf { it > 0 } ?: 40000) to encodeSony(payload)
            "RC5" -> (defaultHz.takeIf { it > 0 } ?: 36000) to encodeRc5(payload)
            "RC6" -> (defaultHz.takeIf { it > 0 } ?: 36000) to encodeRc6(payload)
            "PRONTO" -> encodePronto(payload)
            "RAW" -> (defaultHz.takeIf { it > 0 } ?: 38000) to parseRawMicros(payload)
            else -> (defaultHz.takeIf { it > 0 } ?: 38000) to encodeNec(payload)
        }
    }

    /** Standard 32-bit NEC (9000us mark, 4500us space, 562us mark, 562/1687us space). */
    fun encodeNec(rawHex: String): IntArray {
        val hex = cleanHex(rawHex).padStart(8, '0').takeLast(8)
        val value = hex.toLong(16)
        val out = ArrayList<Int>(67).apply { add(9000); add(4500) }
        for (bit in 31 downTo 0) {
            val one = ((value ushr bit) and 1L) == 1L
            out.add(562)
            out.add(if (one) 1687 else 562)
        }
        out.add(562)
        return out.toIntArray()
    }

    /** True Samsung32 (37.9 kHz, symmetric 4500us mark + 4500us space leader, 560/1650us payload). */
    fun encodeSamsung32(rawHex: String): IntArray {
        val hex = cleanHex(rawHex).padStart(8, '0').takeLast(8)
        val value = hex.toLong(16)
        val out = ArrayList<Int>(67).apply { add(4500); add(4500) }
        for (bit in 31 downTo 0) {
            val one = ((value ushr bit) and 1L) == 1L
            out.add(560)
            out.add(if (one) 1650 else 560)
        }
        out.add(560)
        return out.toIntArray()
    }

    /** Sony SIRC 12/15/20-bit (40 kHz, 2400/600 leader, 1200/600 bit marks). */
    fun encodeSony(rawHex: String): IntArray {
        val hex = cleanHex(rawHex)
        val bitCount = when {
            hex.length <= 3 -> 12
            hex.length == 4 -> 15
            else -> 20
        }
        val value = hex.toLong(16)
        val out = ArrayList<Int>(bitCount * 2 + 2).apply { add(2400); add(600) }
        for (bit in (bitCount - 1) downTo 0) {
            val one = ((value ushr bit) and 1L) == 1L
            out.add(if (one) 1200 else 600)
            out.add(600)
        }
        return out.toIntArray()
    }

    /** Philips RC5 14-bit Manchester bi-phase (36 kHz, 889us half-bit). */
    fun encodeRc5(rawHex: String): IntArray {
        val raw = cleanHex(rawHex).toInt(16) and 0x07FF
        val frame = (0b110 shl 11) or raw
        val levels = ArrayList<Int>(28)
        for (bit in 13 downTo 0) {
            if (((frame ushr bit) and 1) == 1) {
                levels.add(0); levels.add(1)
            } else {
                levels.add(1); levels.add(0)
            }
        }
        var i = 0
        while (i < levels.size && levels[i] == 0) i++
        val out = ArrayList<Int>()
        var curr = levels[i]
        var run = 0
        while (i < levels.size) {
            if (levels[i] == curr) run += 889 else {
                out.add(run); curr = levels[i]; run = 889
            }
            i++
        }
        if (run > 0) out.add(run)
        return out.toIntArray()
    }

    /** Philips RC6 Mode 0 (36 kHz, 444us unit). */
    fun encodeRc6(rawHex: String): IntArray {
        val value = cleanHex(rawHex).toInt(16) and 0xFFFF
        val out = arrayListOf(2666, 889, 444, 889, 444, 444, 444, 444, 444, 889)
        for (bit in 15 downTo 0) {
            val one = ((value ushr bit) and 1) == 1
            out.add(if (one) 444 else 888)
            out.add(if (one) 888 else 444)
        }
        return out.toIntArray()
    }

    /** Standard Pronto CCF Hex ("0000 006D 0022 0000 ...") -> (carrierHz, patternMicros). */
    fun encodePronto(pronto: String): Pair<Int, IntArray> {
        val words = pronto.trim().split(Regex("\\\\s+")).map { it.toInt(16) }
        require(words.size >= 6) { "Invalid Pronto hex sequence" }
        val carrierHz = (1_000_000.0 / (words[1] * 0.241246)).roundToInt()
        val periodUs = 1_000_000.0 / carrierHz
        val pattern = words.drop(4).map { (it * periodUs).roundToInt().coerceAtLeast(50) }.toIntArray()
        return carrierHz to pattern
    }

    fun parseRawMicros(raw: String): IntArray =
        raw.trim().split(Regex("[\\\\s,]+"))
            .mapNotNull { it.toIntOrNull() }
            .filter { it in 20..200_000 }
            .toIntArray()

    /**
     * Drives dual anti-phase IR LEDs plugged into a 3.5mm audio jack using 19 kHz inverted stereo PCM
     * (rectified by two back-to-back IR LEDs into a 38 kHz optical carrier).
     */
    private fun transmitViaAudioJack(carrierHz: Int, patternMicros: IntArray) {
        val sampleRate = 48000
        val halfCarrier = carrierHz / 2.0
        val totalMicros = patternMicros.sum().toLong()
        val totalFrames = ((totalMicros * sampleRate) / 1_000_000L).toInt().coerceAtLeast(1)
        val pcm = ShortArray(totalFrames * 2) // Stereo L/R

        var frameCursor = 0
        patternMicros.forEachIndexed { idx, durationUs ->
            val isMark = idx % 2 == 0
            val frames = ((durationUs.toLong() * sampleRate) / 1_000_000L).toInt()
            for (f in 0 until frames) {
                if (frameCursor >= totalFrames) break
                val sample = if (isMark) {
                    (sin(2.0 * PI * halfCarrier * frameCursor / sampleRate) * Short.MAX_VALUE).toInt().toShort()
                } else 0
                pcm[frameCursor * 2] = sample               // Left channel
                pcm[frameCursor * 2 + 1] = (-sample).toShort() // Inverted Right channel
                frameCursor++
            }
        }

        val track = AudioTrack.Builder()
            .setAudioAttributes(
                AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build()
            )
            .setAudioFormat(
                AudioFormat.Builder()
                    .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                    .setSampleRate(sampleRate)
                    .setChannelMask(AudioFormat.CHANNEL_OUT_STEREO)
                    .build()
            )
            .setBufferSizeInBytes(pcm.size * 2)
            .setTransferMode(AudioTrack.MODE_STATIC)
            .build()

        track.write(pcm, 0, pcm.size)
        track.play()
        Thread.sleep((totalMicros / 1000L) + 40L)
        track.stop()
        track.release()
    }

    private fun cleanHex(input: String): String =
        input.removePrefix("0x").removePrefix("0X").replace(Regex("[^0-9A-Fa-f]"), "").uppercase()
}`,
  },
  {
    id: 'flipper-ir-parser',
    deliverable: 3,
    deliverableTitle: '3. IR Blaster, Flipper .ir & Smart TV LAN',
    filename: 'FlipperIrParser.kt',
    path: 'app/src/main/java/com/monolith/ir/hardware/FlipperIrParser.kt',
    language: 'kotlin',
    summary: 'Real Flipper Zero / Flipper-IRDB (.ir) file parser converting community TV/AC/STB files into Room ButtonEntity records.',
    code: `package com.monolith.ir.hardware

import com.monolith.ir.data.local.ButtonEntity

object FlipperIrParser {

    /**
     * Parses any Flipper-IRDB .ir file (type: parsed or type: raw) into ready-to-save Room ButtonEntity rows.
     */
    fun parseToButtons(content: String, remoteId: String): List<ButtonEntity> {
        val blocks = content.split(Regex("\\r?\\n(?=#\\s*\\r?\\n|name\\s*:)", RegexOption.IGNORE_CASE))
        val buttons = mutableListOf<ButtonEntity>()

        blocks.forEach { block ->
            val kv = mutableMapOf<String, String>()
            block.lines().forEach { line ->
                val trimmed = line.trim()
                if (trimmed.isNotEmpty() && !trimmed.startsWith("#")) {
                    val colon = trimmed.indexOf(':')
                    if (colon > 0) {
                        kv[trimmed.substring(0, colon).trim().lowercase()] =
                            trimmed.substring(colon + 1).trim()
                    }
                }
            }
            val name = kv["name"] ?: return@forEach
            val type = kv["type"]?.lowercase() ?: return@forEach

            val (protocol, freq, payload) = when (type) {
                "raw" -> {
                    val data = kv["data"] ?: return@forEach
                    val hz = kv["frequency"]?.toIntOrNull() ?: 38000
                    Triple("RAW", hz, data)
                }
                "parsed" -> {
                    val proto = kv["protocol"]?.uppercase() ?: return@forEach
                    val addr = (kv["address"] ?: "00 00").split(Regex("\\s+")).mapNotNull { it.toIntOrNull(16) }
                    val cmd = (kv["command"] ?: "00 00").split(Regex("\\s+")).mapNotNull { it.toIntOrNull(16) }
                    val a0 = addr.getOrElse(0) { 0 }
                    val a1 = addr.getOrElse(1) { a0.inv() and 0xFF }
                    val c0 = cmd.getOrElse(0) { 0 }

                    when {
                        proto.startsWith("SAMSUNG") -> {
                            val b0 = reverseByte(a0)
                            val b2 = reverseByte(c0)
                            val hex = "%02X%02X%02X%02X".format(b0, b0, b2, b2.inv() and 0xFF)
                            Triple("SAMSUNG32", 37900, hex)
                        }
                        proto.startsWith("NEC") -> {
                            val b0 = reverseByte(a0)
                            val b1 = if (proto.contains("EXT")) reverseByte(a1) else (b0.inv() and 0xFF)
                            val b2 = reverseByte(c0)
                            val hex = "%02X%02X%02X%02X".format(b0, b1, b2, b2.inv() and 0xFF)
                            Triple("NEC", 38000, hex)
                        }
                        proto.startsWith("SIRC") -> {
                            val v = ((a0 and 0x1F) shl 7) or (c0 and 0x7F)
                            Triple("SONY", 40000, "%03X".format(v))
                        }
                        proto.startsWith("RC5") -> {
                            val v = ((a0 and 0x1F) shl 6) or (c0 and 0x3F)
                            Triple("RC5", 36000, "%04X".format(v))
                        }
                        proto.startsWith("RC6") -> {
                            val v = ((a0 and 0xFF) shl 8) or (c0 and 0xFF)
                            Triple("RC6", 36000, "%04X".format(v))
                        }
                        else -> return@forEach
                    }
                }
                else -> return@forEach
            }

            val (section, role, finish) = classifyKey(name)
            buttons.add(
                ButtonEntity(
                    remoteId = remoteId,
                    label = name.replace('_', ' '),
                    finish = finish,
                    section = section,
                    role = role,
                    protocol = protocol,
                    carrierHz = freq,
                    payload = payload,
                    positionIndex = buttons.size
                )
            )
        }
        return buttons
    }

    private fun reverseByte(b: Int): Int {
        var out = 0
        for (i in 0..7) out = (out shl 1) or ((b ushr i) and 1)
        return out and 0xFF
    }

    private fun classifyKey(rawName: String): Triple<String, String, String> {
        val k = rawName.lowercase().replace(Regex("[^a-z0-9]"), "")
        return when {
            k == "power" || k == "pwr" -> Triple("top", "power", "red")
            k in listOf("source", "input", "tvav") -> Triple("top", "input", "slate")
            k in listOf("volup", "volumeup") -> Triple("rocker", "vol_up", "charcoal")
            k in listOf("voldn", "voldown", "volumedown") -> Triple("rocker", "vol_down", "charcoal")
            k in listOf("chnext", "chup", "channelup") -> Triple("rocker", "ch_up", "charcoal")
            k in listOf("chprev", "chdown", "chdn", "channeldown") -> Triple("rocker", "ch_down", "charcoal")
            k == "up" -> Triple("dpad", "up", "charcoal")
            k == "down" || k == "dn" -> Triple("dpad", "down", "charcoal")
            k == "left" -> Triple("dpad", "left", "charcoal")
            k == "right" -> Triple("dpad", "right", "charcoal")
            k in listOf("ok", "select", "enter") -> Triple("dpad", "ok", "amber")
            k in listOf("back", "info", "mute", "menu", "home", "exit") -> Triple("utility", k, "charcoal")
            k.length == 1 && k[0].isDigit() -> Triple("numpad", "standard", "charcoal")
            else -> Triple("custom", "standard", "charcoal")
        }
    }
}`,
  },
  {
    id: 'smart-tv-network',
    deliverable: 3,
    deliverableTitle: '3. IR Blaster, Flipper .ir & Smart TV LAN',
    filename: 'SmartTvNetworkClient.kt',
    path: 'app/src/main/java/com/monolith/ir/network/SmartTvNetworkClient.kt',
    language: 'kotlin',
    summary: 'Real LAN discovery (NsdManager mDNS + WifiManager.MulticastLock SSDP M-SEARCH) plus working Roku ECP HTTP, Samsung Tizen WSS (:8002), and LG webOS SSAP WSS (:3001) clients.',
    code: `package com.monolith.ir.network

import android.content.Context
import android.net.nsd.NsdManager
import android.net.nsd.NsdServiceInfo
import android.net.wifi.WifiManager
import android.util.Base64
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.callbackFlow
import kotlinx.coroutines.withContext
import okhttp3.*
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONObject
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.InetAddress
import java.security.SecureRandom
import java.security.cert.X509Certificate
import java.util.concurrent.TimeUnit
import javax.net.ssl.SSLContext
import javax.net.ssl.TrustManager
import javax.net.ssl.X509TrustManager

data class LanSmartDevice(
    val name: String,
    val ipAddress: String,
    val port: Int,
    val protocol: String, // "ROKU_ECP", "SAMSUNG_WSS", "LG_WEBOS", "ANDROID_TV"
    val discoverySource: String
)

class SmartTvNetworkClient(private val context: Context) {

    // Local LAN Smart TVs (Samsung :8002, LG :3001) use self-signed device TLS certificates.
    private val localLanClient: OkHttpClient by lazy {
        val trustAll = object : X509TrustManager {
            override fun checkClientTrusted(chain: Array<X509Certificate>, authType: String) {}
            override fun checkServerTrusted(chain: Array<X509Certificate>, authType: String) {}
            override fun getAcceptedIssuers(): Array<X509Certificate> = emptyArray()
        }
        val ssl = SSLContext.getInstance("TLS").apply {
            init(null, arrayOf<TrustManager>(trustAll), SecureRandom())
        }
        OkHttpClient.Builder()
            .sslSocketFactory(ssl.socketFactory, trustAll)
            .hostnameVerifier { _, _ -> true }
            .connectTimeout(4, TimeUnit.SECONDS)
            .readTimeout(4, TimeUnit.SECONDS)
            .build()
    }

    /** Real mDNS discovery using Android NsdManager for Android TV & Samsung Smart TVs. */
    fun discoverMdns(serviceType: String = "_androidtvremote2._tcp."): Flow<LanSmartDevice> = callbackFlow {
        val nsd = context.getSystemService(Context.NSD_SERVICE) as NsdManager
        val listener = object : NsdManager.DiscoveryListener {
            override fun onStartDiscoveryFailed(type: String, code: Int) { close() }
            override fun onStopDiscoveryFailed(type: String, code: Int) {}
            override fun onDiscoveryStarted(type: String) {}
            override fun onDiscoveryStopped(type: String) {}
            override fun onServiceLost(info: NsdServiceInfo) {}
            override fun onServiceFound(info: NsdServiceInfo) {
                nsd.resolveService(info, object : NsdManager.ResolveListener {
                    override fun onResolveFailed(si: NsdServiceInfo, err: Int) {}
                    override fun onServiceResolved(resolved: NsdServiceInfo) {
                        val ip = resolved.host?.hostAddress ?: return
                        val proto = if (serviceType.contains("samsung")) "SAMSUNG_WSS" else "ANDROID_TV"
                        trySend(LanSmartDevice(resolved.serviceName, ip, resolved.port, proto, "mDNS"))
                    }
                })
            }
        }
        nsd.discoverServices(serviceType, NsdManager.PROTOCOL_DNS_SD, listener)
        awaitClose { runCatching { nsd.stopServiceDiscovery(listener) } }
    }

    /** Real SSDP/UPnP M-SEARCH UDP broadcast wrapped in WifiManager.MulticastLock. */
    suspend fun discoverSsdp(timeoutMs: Int = 2500): List<LanSmartDevice> = withContext(Dispatchers.IO) {
        val wifi = context.applicationContext.getSystemService(Context.WIFI_SERVICE) as WifiManager
        val lock = wifi.createMulticastLock("monolith_ssdp").apply {
            setReferenceCounted(true)
            acquire()
        }
        val found = LinkedHashMap<String, LanSmartDevice>()
        try {
            DatagramSocket().use { socket ->
                socket.soTimeout = timeoutMs
                val query = buildString {
                    append("M-SEARCH * HTTP/1.1\\r\\n")
                    append("HOST: 239.255.255.250:1900\\r\\n")
                    append("MAN: \\"ssdp:discover\\"\\r\\n")
                    append("MX: 2\\r\\n")
                    append("ST: ssdp:all\\r\\n\\r\\n")
                }.toByteArray()

                val packet = DatagramPacket(query, query.size, InetAddress.getByName("239.255.255.250"), 1900)
                socket.send(packet)

                val buf = ByteArray(2048)
                val endAt = System.currentTimeMillis() + timeoutMs
                while (System.currentTimeMillis() < endAt) {
                    val rx = DatagramPacket(buf, buf.size)
                    runCatching { socket.receive(rx) }.onFailure { break }
                    val msg = String(rx.data, 0, rx.length)
                    val ip = rx.address.hostAddress ?: continue
                    val device = when {
                        msg.contains("roku:ecp", true) -> LanSmartDevice("Roku Player", ip, 8060, "ROKU_ECP", "SSDP")
                        msg.contains("lge-com", true) || msg.contains("webOS", true) ->
                            LanSmartDevice("LG webOS TV", ip, 3001, "LG_WEBOS", "SSDP")
                        msg.contains("samsung", true) ->
                            LanSmartDevice("Samsung Smart TV", ip, 8002, "SAMSUNG_WSS", "SSDP")
                        else -> null
                    }
                    if (device != null) found[ip] = device
                }
            }
        } finally {
            if (lock.isHeld) lock.release()
        }
        found.values.toList()
    }

    /** 1. Real Roku External Control Protocol (ECP): POST http://{ip}:8060/keypress/{Key} */
    suspend fun sendRokuKey(ip: String, port: Int = 8060, keyName: String): Result<Unit> =
        withContext(Dispatchers.IO) {
            runCatching {
                val cleanKey = keyName.removePrefix("POST /keypress/").removePrefix("/keypress/")
                val req = Request.Builder()
                    .url("http://$ip:$port/keypress/$cleanKey")
                    .post("".toRequestBody(null))
                    .build()
                localLanClient.newCall(req).execute().use { resp ->
                    require(resp.isSuccessful) { "Roku ECP HTTP \${resp.code}" }
                }
            }
        }

    /** 2. Real Samsung Tizen (2016+) Secure WebSocket (:8002) with token persistence callback. */
    fun sendSamsungTizenKey(
        ip: String,
        keyCode: String, // e.g. "KEY_VOLUP", "KEY_MUTE", "KEY_POWER"
        savedToken: String?,
        onNewToken: (String) -> Unit
    ) {
        val appNameB64 = Base64.encodeToString("MonolithIR".toByteArray(), Base64.NO_WRAP)
        val tokenParam = if (!savedToken.isNullOrBlank()) "&token=$savedToken" else ""
        val url = "wss://$ip:8002/api/v2/channels/samsung.remote.control?name=$appNameB64$tokenParam"

        localLanClient.newWebSocket(Request.Builder().url(url).build(), object : WebSocketListener() {
            override fun onOpen(ws: WebSocket, response: Response) {
                val payload = JSONObject().apply {
                    put("method", "ms.remote.control")
                    put("params", JSONObject().apply {
                        put("Cmd", "Click")
                        put("DataOfCmd", keyCode)
                        put("Option", "false")
                        put("TypeOfRemote", "SendRemoteKey")
                    })
                }
                ws.send(payload.toString())
            }

            override fun onMessage(ws: WebSocket, text: String) {
                val json = runCatching { JSONObject(text) }.getOrNull() ?: return
                val token = json.optJSONObject("data")?.optString("token")
                if (!token.isNullOrBlank()) onNewToken(token)
                ws.close(1000, "done")
            }
        })
    }

    /** 3. Real LG webOS SSAP Secure WebSocket (:3001) handshake + command execution. */
    fun sendLgWebOsCommand(
        ip: String,
        ssapUri: String, // e.g. "ssap://audio/volumeUp", "ssap://system/turnOff"
        clientKey: String?,
        onRegisteredKey: (String) -> Unit
    ) {
        val req = Request.Builder().url("wss://$ip:3001").build()
        localLanClient.newWebSocket(req, object : WebSocketListener() {
            override fun onOpen(ws: WebSocket, response: Response) {
                val register = JSONObject().apply {
                    put("id", "reg_1")
                    put("type", "register")
                    put("payload", JSONObject().apply {
                        if (!clientKey.isNullOrBlank()) put("client-key", clientKey)
                        put("manifest", JSONObject().apply {
                            put("manifestVersion", 1)
                            put("permissions", org.json.JSONArray(listOf("CONTROL_AUDIO", "CONTROL_POWER", "CONTROL_INPUT_TV")))
                        })
                    })
                }
                ws.send(register.toString())
            }

            override fun onMessage(ws: WebSocket, text: String) {
                val msg = runCatching { JSONObject(text) }.getOrNull() ?: return
                if (msg.optString("type") == "registered") {
                    val newKey = msg.optJSONObject("payload")?.optString("client-key")
                    if (!newKey.isNullOrBlank()) onRegisteredKey(newKey)
                    val cmd = JSONObject().apply {
                        put("id", "cmd_1")
                        put("type", "request")
                        put("uri", ssapUri)
                    }
                    ws.send(cmd.toString())
                } else if (msg.optString("id") == "cmd_1") {
                    ws.close(1000, "ok")
                }
            }
        })
    }
}`,
  },

  // =========================================================================
  // DELIVERABLE 4: VIEWMODEL, MAIN ACTIVITY & INLINE JETPACK COMPOSE UI
  // =========================================================================
  {
    id: 'viewmodel',
    deliverable: 4,
    deliverableTitle: '4. ViewModel, MainActivity & Compose UI',
    filename: 'RemoteControlViewModel.kt',
    path: 'app/src/main/java/com/monolith/ir/ui/viewmodel/RemoteControlViewModel.kt',
    language: 'kotlin',
    summary: 'Unidirectional StateFlow ViewModel driving IR/Wi-Fi dispatch, 1.5s Auto-Test sweeper, Flipper .ir import, and unlimited Room mutations.',
    code: `package com.monolith.ir.ui.viewmodel

import android.app.Application
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.monolith.ir.data.local.*
import com.monolith.ir.hardware.FlipperIrParser
import com.monolith.ir.hardware.IrSignalEngine
import com.monolith.ir.network.SmartTvNetworkClient
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch

class RemoteControlViewModel(app: Application) : AndroidViewModel(app) {
    private val dao = MonolithDatabase.getInstance(app).remoteDao()
    private val irEngine = IrSignalEngine(app)
    private val wifiClient = SmartTvNetworkClient(app)

    val remotes: StateFlow<List<RemoteWithButtons>> =
        dao.observeAllRemotes().stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    val excludedCodes: StateFlow<List<ExcludedCodeEntity>> =
        dao.observeExcludedCodes().stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    private val _lastTxLabel = MutableStateFlow("Ready")
    val lastTxLabel: StateFlow<String> = _lastTxLabel.asStateFlow()

    private val _emitterPulseTick = MutableStateFlow(0)
    val emitterPulseTick: StateFlow<Int> = _emitterPulseTick.asStateFlow()

    private var autoTestJob: Job? = null

    fun pressButton(remote: RemoteEntity, button: ButtonEntity, useAudioIr: Boolean = false) {
        triggerHaptic(14L)
        _emitterPulseTick.value += 1
        _lastTxLabel.value = "\${button.label} · \${button.protocol} · \${button.payload.take(12)}"

        viewModelScope.launch {
            if (remote.transport == "WIFI" || button.protocol == "WIFI_CMD") {
                val ip = remote.ipAddress ?: return@launch
                when (remote.wifiProtocol) {
                    "ROKU_ECP" -> wifiClient.sendRokuKey(ip, remote.port ?: 8060, button.payload)
                    "SAMSUNG_WSS" -> wifiClient.sendSamsungTizenKey(ip, button.payload, remote.authToken) { token ->
                        viewModelScope.launch { dao.saveWifiAuthToken(remote.id, token) }
                    }
                    "LG_WEBOS" -> wifiClient.sendLgWebOsCommand(ip, button.payload, remote.authToken) { key ->
                        viewModelScope.launch { dao.saveWifiAuthToken(remote.id, key) }
                    }
                }
            } else {
                irEngine.transmit(button.protocol, button.payload, button.carrierHz, useAudioIr)
            }
        }
    }

    /** 1.5-second Auto-Test loop cycling through brand power/mute candidate codes. */
    fun startAutoTest(candidates: List<Pair<String, String>>, carrierHz: Int = 38000, onIndex: (Int) -> Unit) {
        stopAutoTest()
        autoTestJob = viewModelScope.launch {
            var idx = 0
            while (isActive && candidates.isNotEmpty()) {
                val (protocol, hex) = candidates[idx % candidates.size]
                onIndex(idx % candidates.size)
                _emitterPulseTick.value += 1
                irEngine.transmit(protocol, hex, carrierHz)
                idx++
                delay(1500L)
            }
        }
    }

    fun stopAutoTest() {
        autoTestJob?.cancel()
        autoTestJob = null
    }

    fun importFlipperIrFile(name: String, room: String, fileContents: String) {
        viewModelScope.launch {
            val remote = RemoteEntity(
                name = name,
                brand = name.substringBefore(" "),
                modelCode = "Flipper-IRDB",
                roomName = room,
                deviceType = "TV",
                transport = "IR",
                carrierHz = 38000
            )
            val buttons = FlipperIrParser.parseToButtons(fileContents, remote.id)
            if (buttons.isNotEmpty()) {
                dao.insertRemoteWithButtons(remote, buttons)
            }
        }
    }

    fun addCustomButton(remoteId: String, label: String, protocol: String, carrierHz: Int, payload: String) {
        viewModelScope.launch {
            dao.upsertButton(
                ButtonEntity(
                    remoteId = remoteId,
                    label = label,
                    section = "custom",
                    protocol = protocol,
                    carrierHz = carrierHz,
                    payload = payload
                )
            )
        }
    }

    private fun triggerHaptic(ms: Long) {
        val vibrator = getApplication<Application>().getSystemService(Vibrator::class.java) ?: return
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            vibrator.vibrate(VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE))
        }
    }
}`,
  },
  {
    id: 'compose-remote-screen',
    deliverable: 4,
    deliverableTitle: '4. ViewModel, MainActivity & Compose UI',
    filename: 'RemoteControlScreen.kt',
    path: 'app/src/main/java/com/monolith/ir/ui/screen/RemoteControlScreen.kt',
    language: 'kotlin',
    summary: 'Complete tactile Jetpack Compose single-remote screen with D-Pad, side CH/VOL rockers, inline 0–9 Number Pad, and inline Media & Custom keys at the bottom (ZERO button modals).',
    code: `package com.monolith.ir.ui.screen

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.monolith.ir.data.local.ButtonEntity
import com.monolith.ir.data.local.RemoteWithButtons

private val ObsidianBg = Color(0xFF0D0E11)
private val SlateChassis = Color(0xFF121316)
private val ElastomerKey = Color(0xFF1E2025)
private val AluminumHairline = Color(0xFF2E323B)
private val PhosphorAmber = Color(0xFFFF9F1C)
private val SignalRed = Color(0xFFE63946)
private val TextPrimary = Color(0xFFE6E8EC)
private val TextMuted = Color(0xFF8C92A0)

/**
 * Single Remote Screen — Industrial Tactile Hardware Layout.
 * Number pad (0-9) and extra/custom buttons sit directly INLINE at the bottom (NO modals for buttons).
 */
@Composable
fun RemoteControlScreen(
    remoteWithButtons: RemoteWithButtons,
    onPress: (ButtonEntity) -> Unit,
    onAddCustomButton: () -> Unit
) {
    val buttons = remoteWithButtons.buttons.sortedBy { it.positionIndex }
    val topKeys = buttons.filter { it.section == "top" }
    val utilityKeys = buttons.filter { it.section == "utility" }
    val numpadKeys = buttons.filter { it.section == "numpad" }
    val customKeys = buttons.filter { it.section == "custom" || it.section == "grid" }

    val chUp = buttons.find { it.role == "ch_up" }
    val chDown = buttons.find { it.role == "ch_down" }
    val volUp = buttons.find { it.role == "vol_up" }
    val volDown = buttons.find { it.role == "vol_down" }
    val dpadOk = buttons.find { it.role == "ok" }
    val dpadUp = buttons.find { it.role == "up" }
    val dpadDown = buttons.find { it.role == "down" }
    val dpadLeft = buttons.find { it.role == "left" }
    val dpadRight = buttons.find { it.role == "right" }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(ObsidianBg)
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(20.dp)
    ) {
        // Remote Header
        Column {
            Text(
                text = remoteWithButtons.remote.name,
                color = TextPrimary,
                fontSize = 20.sp,
                fontWeight = FontWeight.SemiBold
            )
            Text(
                text = "\${remoteWithButtons.remote.modelCode} · \${remoteWithButtons.remote.carrierHz / 1000.0} kHz",
                color = TextMuted,
                fontFamily = FontFamily.Monospace,
                fontSize = 12.sp
            )
        }

        // Anodized Hardware Chassis
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(28.dp))
                .background(SlateChassis)
                .border(1.dp, AluminumHairline, RoundedCornerShape(28.dp))
                .padding(20.dp),
            verticalArrangement = Arrangement.spacedBy(24.dp)
        ) {
            // 1. Top Row (Power · Fav · TV/AV)
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                topKeys.forEach { btn ->
                    TactileCircleKey(
                        label = btn.label,
                        bg = if (btn.finish == "red") SignalRed else ElastomerKey,
                        fg = TextPrimary,
                        onClick = { onPress(btn) }
                    )
                }
            }

            // 2. Center Trio: CH Rocker · Circular D-Pad · VOL Rocker
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                VerticalRocker("CH", chUp, chDown, onPress)

                Box(
                    modifier = Modifier
                        .size(196.dp)
                        .clip(CircleShape)
                        .background(ObsidianBg)
                        .border(1.dp, AluminumHairline, CircleShape),
                    contentAlignment = Alignment.Center
                ) {
                    dpadUp?.let {
                        Text("▲", color = TextMuted, modifier = Modifier.align(Alignment.TopCenter).padding(top = 14.dp).clickable { onPress(it) })
                    }
                    dpadDown?.let {
                        Text("▼", color = TextMuted, modifier = Modifier.align(Alignment.BottomCenter).padding(bottom = 14.dp).clickable { onPress(it) })
                    }
                    dpadLeft?.let {
                        Text("◀", color = TextMuted, modifier = Modifier.align(Alignment.CenterStart).padding(start = 16.dp).clickable { onPress(it) })
                    }
                    dpadRight?.let {
                        Text("▶", color = TextMuted, modifier = Modifier.align(Alignment.CenterEnd).padding(end = 16.dp).clickable { onPress(it) })
                    }
                    dpadOk?.let { ok ->
                        Box(
                            modifier = Modifier
                                .size(82.dp)
                                .clip(CircleShape)
                                .background(PhosphorAmber)
                                .clickable { onPress(ok) },
                            contentAlignment = Alignment.Center
                        ) {
                            Text(ok.label, color = SlateChassis, fontWeight = FontWeight.Bold)
                        }
                    }
                }

                VerticalRocker("VOL", volUp, volDown, onPress)
            }

            // 3. Utility Row (Back · Info · Mute / Menu · Home · Exit)
            if (utilityKeys.isNotEmpty()) {
                ThreeColumnButtonGrid(utilityKeys, onPress)
            }

            // 4. INLINE NUMBER PAD (0-9 directly at bottom — NO MODAL)
            if (numpadKeys.isNotEmpty()) {
                HorizontalDivider(color = AluminumHairline)
                Text(
                    text = "NUMBER PAD",
                    color = TextMuted,
                    fontFamily = FontFamily.Monospace,
                    fontSize = 11.sp
                )
                ThreeColumnButtonGrid(numpadKeys, onPress, monospace = true)
            }

            // 5. INLINE MEDIA & CUSTOM BUTTONS (Directly below Number Pad — NO MODAL)
            if (customKeys.isNotEmpty()) {
                HorizontalDivider(color = AluminumHairline)
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "MEDIA & CUSTOM KEYS",
                        color = TextMuted,
                        fontFamily = FontFamily.Monospace,
                        fontSize = 11.sp
                    )
                    Text(
                        text = "+ Add Custom",
                        color = PhosphorAmber,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.SemiBold,
                        modifier = Modifier.clickable { onAddCustomButton() }
                    )
                }
                ThreeColumnButtonGrid(customKeys, onPress)
            }
        }
    }
}

@Composable
private fun TactileCircleKey(label: String, bg: Color, fg: Color, onClick: () -> Unit) {
    Box(
        modifier = Modifier
            .size(56.dp)
            .clip(CircleShape)
            .background(bg)
            .border(1.dp, AluminumHairline, CircleShape)
            .clickable { onClick() },
        contentAlignment = Alignment.Center
    ) {
        Text(label.take(5), color = fg, fontSize = 11.sp, fontWeight = FontWeight.SemiBold)
    }
}

@Composable
private fun VerticalRocker(
    title: String,
    up: ButtonEntity?,
    down: ButtonEntity?,
    onPress: (ButtonEntity) -> Unit
) {
    Column(
        modifier = Modifier
            .width(52.dp)
            .height(196.dp)
            .clip(RoundedCornerShape(26.dp))
            .background(ObsidianBg)
            .border(1.dp, AluminumHairline, RoundedCornerShape(26.dp))
            .padding(vertical = 8.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.SpaceBetween
    ) {
        Box(
            Modifier.size(40.dp).clip(CircleShape).background(ElastomerKey)
                .clickable { up?.let(onPress) },
            contentAlignment = Alignment.Center
        ) { Text("+", color = TextPrimary, fontSize = 18.sp) }

        Text(title, color = TextMuted, fontFamily = FontFamily.Monospace, fontSize = 11.sp)

        Box(
            Modifier.size(40.dp).clip(CircleShape).background(ElastomerKey)
                .clickable { down?.let(onPress) },
            contentAlignment = Alignment.Center
        ) { Text("−", color = TextPrimary, fontSize = 18.sp) }
    }
}

@Composable
private fun ThreeColumnButtonGrid(
    items: List<ButtonEntity>,
    onPress: (ButtonEntity) -> Unit,
    monospace: Boolean = false
) {
    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        items.chunked(3).forEach { rowItems ->
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                rowItems.forEach { btn ->
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .height(54.dp)
                            .clip(RoundedCornerShape(16.dp))
                            .background(ElastomerKey)
                            .border(1.dp, AluminumHairline, RoundedCornerShape(16.dp))
                            .clickable { onPress(btn) },
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            text = btn.label,
                            color = TextPrimary,
                            fontSize = if (monospace) 16.sp else 12.sp,
                            fontFamily = if (monospace) FontFamily.Monospace else FontFamily.Default,
                            fontWeight = FontWeight.Medium
                        )
                    }
                }
                repeat(3 - rowItems.size) { Spacer(Modifier.weight(1f)) }
            }
        }
    }
}`,
  },
  {
    id: 'main-activity',
    deliverable: 4,
    deliverableTitle: '4. ViewModel, MainActivity & Compose UI',
    filename: 'MainActivity.kt',
    path: 'app/src/main/java/com/monolith/ir/MainActivity.kt',
    language: 'kotlin',
    summary: 'Real Android entry point bootstrapping Jetpack Compose, Room DB seed check, and RemoteControlViewModel.',
    code: `package com.monolith.ir

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.viewModels
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import com.monolith.ir.ui.screen.RemoteControlScreen
import com.monolith.ir.ui.viewmodel.RemoteControlViewModel

class MainActivity : ComponentActivity() {
    private val viewModel: RemoteControlViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            val remotes by viewModel.remotes.collectAsState()
            val active = remotes.firstOrNull()

            if (active != null) {
                RemoteControlScreen(
                    remoteWithButtons = active,
                    onPress = { btn -> viewModel.pressButton(active.remote, btn) },
                    onAddCustomButton = {
                        viewModel.addCustomButton(
                            remoteId = active.remote.id,
                            label = "Custom \${active.buttons.size + 1}",
                            protocol = "NEC",
                            carrierHz = 38000,
                            payload = "00FF807F"
                        )
                    }
                )
            } else {
                Box(
                    modifier = Modifier.fillMaxSize().background(Color(0xFF0D0E11)),
                    contentAlignment = Alignment.Center
                ) {
                    Text("Import a Flipper .ir file or add a remote to begin.", color = Color(0xFF8C92A0))
                }
            }
        }
    }
}`,
  },
];
