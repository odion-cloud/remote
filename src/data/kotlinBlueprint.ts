export interface BlueprintFile {
  id: string;
  deliverable: 1 | 2 | 3 | 4;
  deliverableTitle: string;
  path: string;
  filename: string;
  language: 'kotlin' | 'xml';
  summary: string;
  code: string;
}

export const KOTLIN_BLUEPRINT_FILES: BlueprintFile[] = [
  {
    id: 'manifest',
    deliverable: 1,
    deliverableTitle: '01. System Architecture & Room Schema',
    path: 'app/src/main/AndroidManifest.xml',
    filename: 'AndroidManifest.xml',
    language: 'xml',
    summary: 'Declares Consumer IR transmission, Wi-Fi multicast discovery (mDNS/SSDP), and USB host permissions for external IR receivers.',
    code: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <!-- Infrared hardware transmission -->
    <uses-permission android:name="android.permission.TRANSMIT_IR" />

    <!-- Local Wi-Fi / mDNS / SSDP Smart TV discovery & control -->
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.ACCESS_WIFI_STATE" />
    <uses-permission android:name="android.permission.CHANGE_WIFI_MULTICAST_STATE" />

    <!-- Haptic feedback for tactile elastomer key presses -->
    <uses-permission android:name="android.permission.VIBRATE" />

    <!-- Optional hardware features so Wi-Fi-only phones remain eligible -->
    <uses-feature
        android:name="android.hardware.consumerir"
        android:required="false" />
    <uses-feature
        android:name="android.hardware.usb.host"
        android:required="false" />

    <application
        android:name=".MonolithIrApplication"
        android:allowBackup="true"
        android:label="Monolith IR"
        android:supportsRtl="true"
        android:usesCleartextTraffic="true"
        android:theme="@style/Theme.MonolithIR">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:windowSoftInputMode="adjustResize">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
            <!-- External USB-C IR Receiver attach intent -->
            <intent-filter>
                <action android:name="android.hardware.usb.action.USB_DEVICE_ATTACHED" />
            </intent-filter>
        </activity>
    </application>
</manifest>`,
  },
  {
    id: 'room-entities',
    deliverable: 1,
    deliverableTitle: '01. System Architecture & Room Schema',
    path: 'app/src/main/java/com/monolith/ir/data/local/RemoteEntities.kt',
    filename: 'RemoteEntities.kt',
    language: 'kotlin',
    summary: 'Normalized Room SQLite entities supporting unlimited remotes, unlimited buttons per remote, room grouping, ordering, and JSON backup.',
    code: `package com.monolith.ir.data.local

import androidx.room.*
import kotlinx.serialization.Serializable
import java.util.UUID

enum class DeviceType { TV, DECODER, AC, AUDIO, PROJECTOR }
enum class TransportMode { IR, WIFI }
enum class IrProtocol { NEC, SONY, RC5, RC6, PRONTO, WIFI_CMD }
enum class KeycapFinish { CHARCOAL, RED, AMBER, SLATE, COBALT, TEAL }

@Serializable
@Entity(
    tableName = "remotes",
    indices = [Index("room_name"), Index("sort_order")]
)
data class RemoteEntity(
    @PrimaryKey val id: String = UUID.randomUUID().toString(),
    val name: String,
    val brand: String,
    @ColumnInfo(name = "room_name") val roomName: String = "Living Room",
    @ColumnInfo(name = "device_type") val deviceType: DeviceType = DeviceType.TV,
    @ColumnInfo(name = "transport_mode") val transportMode: TransportMode = TransportMode.IR,
    @ColumnInfo(name = "carrier_hz") val carrierHz: Int = 38_000,
    @ColumnInfo(name = "ip_address") val ipAddress: String? = null,
    val port: Int? = null,
    @ColumnInfo(name = "wifi_protocol") val wifiProtocol: String? = null,
    @ColumnInfo(name = "sort_order") val sortOrder: Int = 0,
    @ColumnInfo(name = "created_at") val createdAt: Long = System.currentTimeMillis()
)

@Serializable
@Entity(
    tableName = "remote_buttons",
    foreignKeys = [
        ForeignKey(
            entity = RemoteEntity::class,
            parentColumns = ["id"],
            childColumns = ["remote_id"],
            onDelete = ForeignKey.CASCADE
        )
    ],
    indices = [Index("remote_id"), Index("position_index")]
)
data class RemoteButtonEntity(
    @PrimaryKey val id: String = UUID.randomUUID().toString(),
    @ColumnInfo(name = "remote_id") val remoteId: String,
    val label: String,
    @ColumnInfo(name = "icon_key") val iconKey: String? = null,
    val finish: KeycapFinish = KeycapFinish.CHARCOAL,
    val protocol: IrProtocol = IrProtocol.NEC,
    @ColumnInfo(name = "carrier_hz") val carrierHz: Int = 38_000,
    @ColumnInfo(name = "hex_or_payload") val hexOrPayload: String,
    @ColumnInfo(name = "raw_pattern_csv") val rawPatternCsv: String? = null,
    val section: String = "grid",
    @ColumnInfo(name = "col_span") val colSpan: Int = 1,
    @ColumnInfo(name = "position_index") val positionIndex: Int = 0
)

@Serializable
data class RemoteWithButtons(
    @Embedded val remote: RemoteEntity,
    @Relation(
        parentColumn = "id",
        entityColumn = "remote_id"
    )
    val buttons: List<RemoteButtonEntity>
)

@Serializable
data class MonolithBackupEnvelope(
    val schemaVersion: Int = 1,
    val exportedAtEpochMs: Long = System.currentTimeMillis(),
    val remotes: List<RemoteWithButtons>
)`,
  },
  {
    id: 'room-dao',
    deliverable: 1,
    deliverableTitle: '01. System Architecture & Room Schema',
    path: 'app/src/main/java/com/monolith/ir/data/local/RemoteDao.kt',
    filename: 'RemoteDao.kt',
    language: 'kotlin',
    summary: 'Unrestricted Room DAO & Database definition with atomic duplication, drag-and-drop position reordering, and JSON export/import.',
    code: `package com.monolith.ir.data.local

import androidx.room.*
import kotlinx.coroutines.flow.Flow
import java.util.UUID

@Dao
interface RemoteDao {

    @Transaction
    @Query("SELECT * FROM remotes ORDER BY sort_order ASC, created_at ASC")
    fun observeAllRemotesWithButtons(): Flow<List<RemoteWithButtons>>

    @Transaction
    @Query("SELECT * FROM remotes WHERE id = :remoteId")
    fun observeRemoteById(remoteId: String): Flow<RemoteWithButtons?>

    @Transaction
    @Query("SELECT * FROM remotes ORDER BY sort_order ASC")
    suspend fun getAllForBackup(): List<RemoteWithButtons>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertRemote(remote: RemoteEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertButtons(buttons: List<RemoteButtonEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertButton(button: RemoteButtonEntity)

    @Query("DELETE FROM remotes WHERE id = :remoteId")
    suspend fun deleteRemote(remoteId: String)

    @Query("DELETE FROM remote_buttons WHERE id = :buttonId")
    suspend fun deleteButton(buttonId: String)

    @Query("UPDATE remote_buttons SET position_index = :newIndex WHERE id = :buttonId")
    suspend fun updateButtonPosition(buttonId: String, newIndex: Int)

    @Query("UPDATE remotes SET sort_order = :newOrder WHERE id = :remoteId")
    suspend fun updateRemoteOrder(remoteId: String, newOrder: Int)

    @Transaction
    suspend fun reorderButtons(orderedButtonIds: List<String>) {
        orderedButtonIds.forEachIndexed { index, id ->
            updateButtonPosition(id, index)
        }
    }

    @Transaction
    suspend fun duplicateRemote(source: RemoteWithButtons, newSortOrder: Int): String {
        val clonedRemoteId = UUID.randomUUID().toString()
        upsertRemote(
            source.remote.copy(
                id = clonedRemoteId,
                name = "\${source.remote.name} (Copy)",
                sortOrder = newSortOrder,
                createdAt = System.currentTimeMillis()
            )
        )
        val clonedButtons = source.buttons.map { btn ->
            btn.copy(id = UUID.randomUUID().toString(), remoteId = clonedRemoteId)
        }
        upsertButtons(clonedButtons)
        return clonedRemoteId
    }

    @Transaction
    suspend fun importBackup(remotes: List<RemoteWithButtons>) {
        remotes.forEach { entry ->
            upsertRemote(entry.remote)
            upsertButtons(entry.buttons)
        }
    }
}

@Database(
    entities = [RemoteEntity::class, RemoteButtonEntity::class],
    version = 1,
    exportSchema = true
)
abstract class MonolithDatabase : RoomDatabase() {
    abstract fun remoteDao(): RemoteDao
}`,
  },
  {
    id: 'ir-engine',
    deliverable: 2,
    deliverableTitle: '02. Core IR & Hex Conversion Engine',
    path: 'app/src/main/java/com/monolith/ir/hardware/IrSignalEngine.kt',
    filename: 'IrSignalEngine.kt',
    language: 'kotlin',
    summary: 'Complete ConsumerIrManager hardware wrapper converting NEC, Sony SIRC, RC5, RC6, and Pronto Hex codes into microsecond pulse arrays.',
    code: `package com.monolith.ir.hardware

import android.content.Context
import android.hardware.ConsumerIrManager
import com.monolith.ir.data.local.IrProtocol
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlin.math.abs
import kotlin.math.roundToInt

data class IrTransmissionFrame(
    val protocol: IrProtocol,
    val carrierFrequencyHz: Int,
    val patternMicros: IntArray,
    val hexCode: String
)

class IrSignalEngine(context: Context) {

    private val irManager: ConsumerIrManager? =
        context.getSystemService(Context.CONSUMER_IR_SERVICE) as? ConsumerIrManager

    fun hasHardwareIrEmitter(): Boolean = irManager?.hasIrEmitter() == true

    fun supportedCarrierRanges(): List<IntRange> {
        val manager = irManager ?: return emptyList()
        if (!manager.hasIrEmitter()) return emptyList()
        return manager.carrierFrequencies.map { it.minFrequency..it.maxFrequency }
    }

    /**
     * Converts standard Hex (e.g. "00FF807F") or Pronto Hex ("0000 006D ...")
     * into carrier frequency + alternating mark/space microsecond timings.
     */
    fun encodeToFrame(
        protocol: IrProtocol,
        hexInput: String,
        requestedCarrierHz: Int? = null
    ): IrTransmissionFrame {
        return when (protocol) {
            IrProtocol.NEC -> encodeNec(hexInput, requestedCarrierHz ?: 38_000)
            IrProtocol.SONY -> encodeSonySirc(hexInput, requestedCarrierHz ?: 40_000)
            IrProtocol.RC5 -> encodeRc5(hexInput, requestedCarrierHz ?: 36_000)
            IrProtocol.RC6 -> encodeRc6(hexInput, requestedCarrierHz ?: 36_000)
            IrProtocol.PRONTO -> encodeProntoHex(hexInput)
            IrProtocol.WIFI_CMD -> error("WIFI_CMD must be routed to NetworkCommandClient")
        }
    }

    /**
     * Transmits an encoded frame over Android ConsumerIrManager on Dispatchers.IO.
     * Automatically clamps carrier frequency to nearest supported hardware range.
     */
    suspend fun transmit(frame: IrTransmissionFrame): Result<Unit> = withContext(Dispatchers.IO) {
        runCatching {
            val manager = irManager ?: error("ConsumerIrManager unavailable on device")
            require(manager.hasIrEmitter()) { "No physical IR blaster detected on device" }
            require(frame.patternMicros.isNotEmpty()) { "IR pulse pattern cannot be empty" }

            val hardwareFreq = clampCarrierToHardware(frame.carrierFrequencyHz)
            manager.transmit(hardwareFreq, frame.patternMicros)
        }
    }

    private fun clampCarrierToHardware(targetHz: Int): Int {
        val ranges = supportedCarrierRanges()
        if (ranges.isEmpty()) return targetHz
        if (ranges.any { targetHz in it }) return targetHz
        return ranges.minByOrNull { range ->
            minOf(abs(targetHz - range.first), abs(targetHz - range.last))
        }?.let { best ->
            targetHz.coerceIn(best.first, best.last)
        } ?: targetHz
    }

    // -------------------------------------------------------------------------
    // NEC 32-bit Protocol (38.0 kHz) — e.g. "00FF807F" or 16-bit "0080"
    // -------------------------------------------------------------------------
    private fun encodeNec(rawHex: String, carrierHz: Int): IrTransmissionFrame {
        var clean = rawHex.removePrefix("0x").replace(Regex("[^0-9A-Fa-f]"), "").uppercase()
        if (clean.length == 4) {
            val addr = clean.substring(0, 2).toInt(16)
            val cmd = clean.substring(2, 4).toInt(16)
            val invAddr = addr.inv() and 0xFF
            val invCmd = cmd.inv() and 0xFF
            clean = "%02X%02X%02X%02X".format(addr, invAddr, cmd, invCmd)
        }
        require(clean.length in 1..8) { "Invalid NEC hex: $rawHex" }
        val normalized = clean.padStart(8, '0')
        val word = normalized.toLong(16)

        val pulses = ArrayList<Int>(68).apply {
            add(9000) // AGC leader burst
            add(4500) // Leader space
            for (bit in 31 downTo 0) {
                val isOne = ((word ushr bit) and 1L) == 1L
                add(562)
                add(if (isOne) 1687 else 562)
            }
            add(562) // Trailing stop burst
        }
        return IrTransmissionFrame(IrProtocol.NEC, carrierHz, pulses.toIntArray(), normalized)
    }

    // -------------------------------------------------------------------------
    // Sony SIRC 12/15/20-bit Protocol (40.0 kHz) — e.g. "A90"
    // -------------------------------------------------------------------------
    private fun encodeSonySirc(rawHex: String, carrierHz: Int): IrTransmissionFrame {
        val clean = rawHex.removePrefix("0x").replace(Regex("[^0-9A-Fa-f]"), "").uppercase()
        require(clean.length in 1..5) { "Invalid Sony SIRC hex: $rawHex" }
        val bitCount = when {
            clean.length <= 3 -> 12
            clean.length == 4 -> 15
            else -> 20
        }
        val value = clean.toLong(16)
        val pulses = ArrayList<Int>(bitCount * 2 + 2).apply {
            add(2400)
            add(600)
            for (bit in (bitCount - 1) downTo 0) {
                val isOne = ((value ushr bit) and 1L) == 1L
                add(if (isOne) 1200 else 600)
                add(600)
            }
        }
        return IrTransmissionFrame(IrProtocol.SONY, carrierHz, pulses.toIntArray(), clean)
    }

    // -------------------------------------------------------------------------
    // Philips RC5 14-bit Manchester Bi-Phase (36.0 kHz)
    // -------------------------------------------------------------------------
    private fun encodeRc5(rawHex: String, carrierHz: Int): IrTransmissionFrame {
        val clean = rawHex.removePrefix("0x").replace(Regex("[^0-9A-Fa-f]"), "").uppercase()
        val payload = clean.toInt(16) and 0x07FF
        val frame = (0b110 shl 11) or payload
        val halfBitUs = 889

        val levels = ArrayList<Int>(28)
        for (bit in 13 downTo 0) {
            val isOne = ((frame ushr bit) and 1) == 1
            if (isOne) { levels.add(0); levels.add(1) } else { levels.add(1); levels.add(0) }
        }
        val start = levels.indexOfFirst { it == 1 }.coerceAtLeast(0)
        val pulses = ArrayList<Int>()
        var current = levels[start]
        var run = 0
        for (i in start until levels.size) {
            if (levels[i] == current) {
                run += halfBitUs
            } else {
                pulses.add(run)
                current = levels[i]
                run = halfBitUs
            }
        }
        if (run > 0) pulses.add(run)
        return IrTransmissionFrame(IrProtocol.RC5, carrierHz, pulses.toIntArray(), clean.padStart(4, '0'))
    }

    // -------------------------------------------------------------------------
    // Philips RC6 Mode 0 (36.0 kHz)
    // -------------------------------------------------------------------------
    private fun encodeRc6(rawHex: String, carrierHz: Int): IrTransmissionFrame {
        val clean = rawHex.removePrefix("0x").replace(Regex("[^0-9A-Fa-f]"), "").uppercase()
        val value = clean.toInt(16) and 0xFFFF
        val unit = 444
        val pulses = arrayListOf(2666, 889, 444, 889, 444, 444, 444, 444, 444, 889)
        for (bit in 15 downTo 0) {
            val isOne = ((value ushr bit) and 1) == 1
            pulses.add(if (isOne) unit else unit * 2)
            pulses.add(if (isOne) unit * 2 else unit)
        }
        return IrTransmissionFrame(IrProtocol.RC6, carrierHz, pulses.toIntArray(), clean.padStart(4, '0'))
    }

    // -------------------------------------------------------------------------
    // Pronto Raw Hex ("0000 006D 0022 0000 ...")
    // -------------------------------------------------------------------------
    private fun encodeProntoHex(prontoString: String): IrTransmissionFrame {
        val words = prontoString.trim().split(Regex("\\s+")).map { it.toInt(16) }
        require(words.size >= 6 && words[0] == 0x0000) { "Only learned Pronto format (0000) is supported" }
        val carrierHz = (1_000_000.0 / (words[1] * 0.241246)).roundToInt()
        val periodUs = 1_000_000.0 / carrierHz
        val pattern = words.drop(4).map { cycles ->
            (cycles * periodUs).roundToInt().coerceAtLeast(50)
        }.toIntArray()
        return IrTransmissionFrame(IrProtocol.PRONTO, carrierHz, pattern, prontoString.take(28))
    }
}`,
  },
  {
    id: 'wifi-discovery',
    deliverable: 2,
    deliverableTitle: '02. Core IR & Hex Conversion Engine',
    path: 'app/src/main/java/com/monolith/ir/network/SmartDeviceDiscoveryManager.kt',
    filename: 'SmartDeviceDiscoveryManager.kt',
    language: 'kotlin',
    summary: 'Dual-protocol LAN scanner using Android NsdManager (mDNS) and UDP multicast SSDP/UPnP with manual IP HTTP/ECP command fallback.',
    code: `package com.monolith.ir.network

import android.content.Context
import android.net.nsd.NsdManager
import android.net.nsd.NsdServiceInfo
import android.net.wifi.WifiManager
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.callbackFlow
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.flowOn
import kotlinx.coroutines.withContext
import java.net.*

data class DiscoveredSmartDevice(
    val name: String,
    val ipAddress: String,
    val port: Int,
    val protocol: String,
    val method: String
)

class SmartDeviceDiscoveryManager(private val context: Context) {

    private val nsdManager = context.getSystemService(Context.NSD_SERVICE) as NsdManager
    private val wifiManager = context.applicationContext.getSystemService(Context.WIFI_SERVICE) as WifiManager

    /**
     * Discovers Android TV (_androidtvremote2._tcp.), Samsung SmartView, and Cast receivers via mDNS.
     */
    fun discoverViaMdns(serviceType: String = "_androidtvremote2._tcp."): Flow<DiscoveredSmartDevice> =
        callbackFlow {
            val discoveryListener = object : NsdManager.DiscoveryListener {
                override fun onDiscoveryStarted(regType: String) = Unit
                override fun onServiceFound(service: NsdServiceInfo) {
                    nsdManager.resolveService(service, object : NsdManager.ResolveListener {
                        override fun onResolveFailed(s: NsdServiceInfo, errorCode: Int) = Unit
                        override fun onServiceResolved(resolved: NsdServiceInfo) {
                            val host = resolved.host?.hostAddress ?: return
                            trySend(
                                DiscoveredSmartDevice(
                                    name = resolved.serviceName,
                                    ipAddress = host,
                                    port = resolved.port,
                                    protocol = serviceType,
                                    method = "mDNS"
                                )
                            )
                        }
                    })
                }
                override fun onServiceLost(service: NsdServiceInfo) = Unit
                override fun onDiscoveryStopped(serviceType: String) = Unit
                override fun onStartDiscoveryFailed(s: String, errorCode: Int) { close() }
                override fun onStopDiscoveryFailed(s: String, errorCode: Int) { close() }
            }

            nsdManager.discoverServices(serviceType, NsdManager.PROTOCOL_DNS_SD, discoveryListener)
            awaitClose { runCatching { nsdManager.stopServiceDiscovery(discoveryListener) } }
        }

    /**
     * Broadcasts an SSDP M-SEARCH UDP packet to 239.255.255.250:1900 for Roku ECP, LG WebOS & DIAL TVs.
     */
    fun discoverViaSsdp(timeoutMs: Int = 3500): Flow<DiscoveredSmartDevice> = flow {
        val multicastLock = wifiManager.createMulticastLock("monolith-ssdp-lock").apply {
            setReferenceCounted(true)
            acquire()
        }
        try {
            val searchPayload = buildString {
                append("M-SEARCH * HTTP/1.1\r\n")
                append("HOST: 239.255.255.250:1900\r\n")
                append("MAN: \"ssdp:discover\"\r\n")
                append("MX: 2\r\n")
                append("ST: ssdp:all\r\n\r\n")
            }.toByteArray()

            DatagramSocket().use { socket ->
                socket.soTimeout = timeoutMs
                val group = InetAddress.getByName("239.255.255.250")
                socket.send(DatagramPacket(searchPayload, searchPayload.size, group, 1900))

                val buffer = ByteArray(2048)
                val seen = mutableSetOf<String>()
                val deadline = System.currentTimeMillis() + timeoutMs

                while (System.currentTimeMillis() < deadline) {
                    val packet = DatagramPacket(buffer, buffer.size)
                    try {
                        socket.receive(packet)
                        val response = String(packet.data, 0, packet.length)
                        val ip = packet.address.hostAddress ?: continue
                        if (!seen.add(ip)) continue

                        val isRoku = response.contains("roku:ecp", ignoreCase = true)
                        val isWebOs = response.contains("webos", ignoreCase = true)
                        if (isRoku || isWebOs || response.contains("DIAL", ignoreCase = true)) {
                            emit(
                                DiscoveredSmartDevice(
                                    name = when {
                                        isRoku -> "Roku Streaming Device"
                                        isWebOs -> "LG WebOS Smart TV"
                                        else -> "UPnP Smart TV"
                                    },
                                    ipAddress = ip,
                                    port = if (isRoku) 8060 else 3001,
                                    protocol = if (isRoku) "Roku ECP" else "UPnP / DIAL",
                                    method = "SSDP"
                                )
                            )
                        }
                    } catch (_: SocketTimeoutException) {
                        break
                    }
                }
            }
        } finally {
            if (multicastLock.isHeld) multicastLock.release()
        }
    }.flowOn(Dispatchers.IO)

    /**
     * Manual IP / ECP REST command dispatch (e.g. POST http://192.168.1.74:8060/keypress/Home).
     */
    suspend fun sendHttpControlCommand(ip: String, port: Int, path: String): Result<Int> =
        withContext(Dispatchers.IO) {
            runCatching {
                val url = URL("http://$ip:$port$path")
                val conn = (url.openConnection() as HttpURLConnection).apply {
                    requestMethod = "POST"
                    connectTimeout = 2000
                    readTimeout = 2000
                }
                conn.responseCode.also { conn.disconnect() }
            }
        }
}`,
  },
  {
    id: 'viewmodel-state',
    deliverable: 3,
    deliverableTitle: '03. Auto-Test & Signal Scanner Logic',
    path: 'app/src/main/java/com/monolith/ir/ui/viewmodel/RemoteControlViewModel.kt',
    filename: 'RemoteControlViewModel.kt',
    language: 'kotlin',
    summary: 'StateFlow ViewModel driving the 1.5s Smart Auto-Test discovery coroutine loop and raw IR receiver pulse decoder.',
    code: `package com.monolith.ir.ui.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.monolith.ir.data.local.*
import com.monolith.ir.hardware.IrSignalEngine
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch

data class BrandProfileCandidate(
    val profileId: String,
    val name: String,
    val protocol: IrProtocol,
    val carrierHz: Int,
    val powerHex: String,
    val muteHex: String
)

data class AutoTestState(
    val isRunning: Boolean = false,
    val isPausedOnMatch: Boolean = false,
    val brand: String = "",
    val candidates: List<BrandProfileCandidate> = emptyList(),
    val activeIndex: Int = 0,
    val lastTransmittedHex: String = "",
    val progressFraction: Float = 0f
)

data class DecodedSignalResult(
    val protocol: IrProtocol,
    val carrierHz: Int,
    val addressHex: String,
    val commandHex: String,
    val fullHex: String,
    val rawPatternMicros: IntArray
)

data class ScannerState(
    val isListening: Boolean = false,
    val lastCapture: DecodedSignalResult? = null
)

class RemoteControlViewModel(
    private val remoteDao: RemoteDao,
    private val irEngine: IrSignalEngine
) : ViewModel() {

    val allRemotes: StateFlow<List<RemoteWithButtons>> =
        remoteDao.observeAllRemotesWithButtons()
            .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    private val _autoTestState = MutableStateFlow(AutoTestState())
    val autoTestState: StateFlow<AutoTestState> = _autoTestState.asStateFlow()

    private val _scannerState = MutableStateFlow(ScannerState())
    val scannerState: StateFlow<ScannerState> = _scannerState.asStateFlow()

    private val _irPulseEvent = MutableSharedFlow<Int>(extraBufferCapacity = 4)
    val irPulseEvent: SharedFlow<Int> = _irPulseEvent.asSharedFlow()

    private var autoTestJob: Job? = null

    /**
     * Smart Auto-Test Loop: transmits each candidate Power/Mute pattern at 1.5s intervals.
     * User can invoke pauseOnDeviceReaction() immediately when target hardware responds.
     */
    fun startSmartAutoTest(brand: String, candidates: List<BrandProfileCandidate>) {
        autoTestJob?.cancel()
        if (candidates.isEmpty()) return

        _autoTestState.value = AutoTestState(
            isRunning = true,
            isPausedOnMatch = false,
            brand = brand,
            candidates = candidates,
            activeIndex = 0
        )

        autoTestJob = viewModelScope.launch {
            var idx = 0
            while (isActive && idx < candidates.size) {
                val candidate = candidates[idx]
                val frame = irEngine.encodeToFrame(
                    protocol = candidate.protocol,
                    hexInput = candidate.powerHex,
                    requestedCarrierHz = candidate.carrierHz
                )
                irEngine.transmit(frame)
                _irPulseEvent.tryEmit(frame.carrierFrequencyHz)

                _autoTestState.update {
                    it.copy(
                        activeIndex = idx,
                        lastTransmittedHex = candidate.powerHex,
                        progressFraction = (idx + 1f) / candidates.size.toFloat()
                    )
                }

                // 1.5-second hardware reaction window
                delay(1500L)
                idx++
            }
            _autoTestState.update { it.copy(isRunning = false) }
        }
    }

    fun pauseOnDeviceReaction() {
        autoTestJob?.cancel()
        _autoTestState.update { it.copy(isRunning = false, isPausedOnMatch = true) }
    }

    fun saveMatchedCandidateAsRemote(roomName: String, deviceType: DeviceType) {
        val state = _autoTestState.value
        val matched = state.candidates.getOrNull(state.activeIndex) ?: return
        viewModelScope.launch {
            val remote = RemoteEntity(
                name = "\${state.brand} \${deviceType.name}",
                brand = state.brand,
                roomName = roomName,
                deviceType = deviceType,
                carrierHz = matched.carrierHz,
                sortOrder = allRemotes.value.size
            )
            remoteDao.upsertRemote(remote)
            remoteDao.upsertButtons(
                listOf(
                    RemoteButtonEntity(
                        remoteId = remote.id,
                        label = "Power",
                        iconKey = "power",
                        finish = KeycapFinish.RED,
                        protocol = matched.protocol,
                        carrierHz = matched.carrierHz,
                        hexOrPayload = matched.powerHex,
                        section = "top",
                        positionIndex = 0
                    ),
                    RemoteButtonEntity(
                        remoteId = remote.id,
                        label = "Mute",
                        iconKey = "volume-x",
                        finish = KeycapFinish.SLATE,
                        protocol = matched.protocol,
                        carrierHz = matched.carrierHz,
                        hexOrPayload = matched.muteHex,
                        section = "top",
                        positionIndex = 1
                    )
                )
            )
        }
    }

    /**
     * IR Receiver Signal Decoder: parses raw incoming microsecond pulse buffers
     * from USB-C / 3.5mm IR receivers into NEC or Sony SIRC hex values.
     */
    fun onRawIrPulsesCaptured(patternMicros: IntArray, measuredCarrierHz: Int = 38_000) {
        if (!_scannerState.value.isListening || patternMicros.size < 20) return
        val decoded = decodePulseTrain(patternMicros, measuredCarrierHz)
        _scannerState.update { it.copy(isListening = false, lastCapture = decoded) }
    }

    private fun decodePulseTrain(pulses: IntArray, carrierHz: Int): DecodedSignalResult {
        // NEC leader detection: ~9000us mark + ~4500us space
        if (pulses.size >= 66 && pulses[0] in 7500..10500 && pulses[1] in 3500..5500) {
            var value = 0L
            for (bit in 0 until 32) {
                val spaceUs = pulses[2 + bit * 2 + 1]
                value = (value shl 1) or if (spaceUs > 1100) 1L else 0L
            }
            val hex = "%08X".format(value)
            return DecodedSignalResult(
                protocol = IrProtocol.NEC,
                carrierHz = carrierHz,
                addressHex = "0x\${hex.substring(0, 4)}",
                commandHex = "0x\${hex.substring(4, 6)}",
                fullHex = hex,
                rawPatternMicros = pulses
            )
        }

        // Sony SIRC leader detection: ~2400us mark + ~600us space
        if (pulses.size >= 26 && pulses[0] in 2000..2800 && pulses[1] in 400..800) {
            val bits = ((pulses.size - 2) / 2).coerceAtMost(20)
            var value = 0L
            for (bit in 0 until bits) {
                val markUs = pulses[2 + bit * 2]
                value = (value shl 1) or if (markUs > 900) 1L else 0L
            }
            val hex = "%03X".format(value)
            return DecodedSignalResult(
                protocol = IrProtocol.SONY,
                carrierHz = 40_000,
                addressHex = "0x%02X".format((value ushr 7) and 0x1F),
                commandHex = "0x%02X".format(value and 0x7F),
                fullHex = hex,
                rawPatternMicros = pulses
            )
        }

        return DecodedSignalResult(
            protocol = IrProtocol.PRONTO,
            carrierHz = carrierHz,
            addressHex = "RAW",
            commandHex = "\${pulses.size} pulses",
            fullHex = pulses.take(8).joinToString(" "),
            rawPatternMicros = pulses
        )
    }
}`,
  },
  {
    id: 'compose-theme',
    deliverable: 4,
    deliverableTitle: '04. Tactile Remote UI & Edit Mode (Jetpack Compose)',
    path: 'app/src/main/java/com/monolith/ir/ui/theme/MonolithTheme.kt',
    filename: 'MonolithTheme.kt',
    language: 'kotlin',
    summary: 'Dieter Rams / Teenage Engineering industrial color tokens and Plus Jakarta Sans + JetBrains Mono Compose typography.',
    code: `package com.monolith.ir.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

object MonolithPalette {
    val AnodizedSlate = Color(0xFF121316)      // Matte chassis canvas
    val RecessedWell = Color(0xFF0D0E11)       // Machined D-pad & display recess
    val ElastomerCharcoal = Color(0xFF1E2025)  // Tactile key surface
    val AluminumRim = Color(0xFF2E323B)        // 1dp hairline chamfer border
    val PhosphorAmber = Color(0xFFFF9F1C)      // Active telemetry & emitter accent
    val SignalRed = Color(0xFFE63946)          // Power & IR recording accent
    val LabelPrimary = Color(0xFFE6E8EC)
    val LabelMuted = Color(0xFF8C92A0)
}

private val MonolithColorScheme = darkColorScheme(
    background = MonolithPalette.AnodizedSlate,
    surface = MonolithPalette.ElastomerCharcoal,
    primary = MonolithPalette.PhosphorAmber,
    error = MonolithPalette.SignalRed,
    onBackground = MonolithPalette.LabelPrimary,
    onSurface = MonolithPalette.LabelPrimary,
    outline = MonolithPalette.AluminumRim
)

val MonolithTypography = Typography(
    titleMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 18.sp,
        letterSpacing = (-0.2).sp
    ),
    labelMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Medium,
        fontSize = 12.sp,
        letterSpacing = 0.4.sp
    ),
    bodySmall = TextStyle(
        fontFamily = FontFamily.Monospace, // JetBrains Mono in res/font
        fontWeight = FontWeight.Medium,
        fontSize = 12.sp,
        fontFeatureSettings = "tnum"
    )
)

@Composable
fun MonolithTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = MonolithColorScheme,
        typography = MonolithTypography,
        content = content
    )
}`,
  },
  {
    id: 'compose-remote-ui',
    deliverable: 4,
    deliverableTitle: '04. Tactile Remote UI & Edit Mode (Jetpack Compose)',
    path: 'app/src/main/java/com/monolith/ir/ui/screen/RemoteControlScreen.kt',
    filename: 'RemoteControlScreen.kt',
    language: 'kotlin',
    summary: 'Complete Jetpack Compose tactile remote screen with top-edge IR pulse wave, elastomer key press physics, unlimited remote drawer, and Edit Mode.',
    code: `package com.monolith.ir.ui.screen

import androidx.compose.animation.core.*
import androidx.compose.foundation.*
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.grid.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.*
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.unit.dp
import com.monolith.ir.data.local.*
import com.monolith.ir.ui.theme.MonolithPalette
import kotlinx.coroutines.launch

@Composable
fun RemoteControlScreen(
    remotes: List<RemoteWithButtons>,
    activeRemote: RemoteWithButtons?,
    isEditMode: Boolean,
    irPulseTriggerCount: Int,
    onSelectRemote: (String) -> Unit,
    onAddRemote: () -> Unit,
    onToggleEditMode: () -> Unit,
    onPressButton: (RemoteButtonEntity) -> Unit,
    onEditButton: (RemoteButtonEntity) -> Unit,
    onDeleteButton: (String) -> Unit,
    onAddButton: () -> Unit
) {
    val drawerState = rememberDrawerState(DrawerValue.Closed)
    val scope = rememberCoroutineScope()

    ModalNavigationDrawer(
        drawerState = drawerState,
        drawerContent = {
            ModalDrawerSheet(
                drawerContainerColor = MonolithPalette.AnodizedSlate,
                drawerContentColor = MonolithPalette.LabelPrimary
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 20.dp, vertical = 18.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Remotes (\${remotes.size})", style = MaterialTheme.typography.titleMedium)
                    TextButton(onClick = onAddRemote) {
                        Text("+ New", color = MonolithPalette.PhosphorAmber)
                    }
                }
                HorizontalDivider(color = MonolithPalette.AluminumRim)
                Column(modifier = Modifier.verticalScroll(rememberScrollState())) {
                    remotes.forEach { item ->
                        val selected = item.remote.id == activeRemote?.remote?.id
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable {
                                    onSelectRemote(item.remote.id)
                                    scope.launch { drawerState.close() }
                                }
                                .background(
                                    if (selected) MonolithPalette.ElastomerCharcoal
                                    else Color.Transparent
                                )
                                .padding(horizontal = 20.dp, vertical = 14.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column {
                                Text(item.remote.name, color = MonolithPalette.LabelPrimary)
                                Text(
                                    text = "\${item.remote.roomName} · \${item.remote.brand} · \${item.buttons.size} keys",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MonolithPalette.LabelMuted
                                )
                            }
                            if (selected) {
                                Box(
                                    modifier = Modifier
                                        .size(6.dp)
                                        .clip(CircleShape)
                                        .background(MonolithPalette.PhosphorAmber)
                                )
                            }
                        }
                    }
                }
            }
        }
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .background(MonolithPalette.AnodizedSlate)
                .statusBarsPadding()
        ) {
            // Top-edge hardware IR emitter pulse wave
            IrEmitterWaveBar(pulseKey = irPulseTriggerCount)

            // Precision chassis header
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 20.dp, vertical = 12.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.clickable { scope.launch { drawerState.open() } }) {
                    Text(
                        text = activeRemote?.remote?.name ?: "No Remote Selected",
                        style = MaterialTheme.typography.titleMedium
                    )
                    activeRemote?.remote?.let { r ->
                        val freqLabel = if (r.transportMode == TransportMode.IR) {
                            "\${r.carrierHz / 1000.0} kHz"
                        } else {
                            r.ipAddress ?: "Wi-Fi"
                        }
                        Text(
                            text = "\${r.brand} · \${r.deviceType.name} · \$freqLabel",
                            style = MaterialTheme.typography.bodySmall,
                            color = MonolithPalette.LabelMuted
                        )
                    }
                }
                TextButton(onClick = onToggleEditMode) {
                    Text(
                        text = if (isEditMode) "Done" else "Edit",
                        color = if (isEditMode) MonolithPalette.PhosphorAmber else MonolithPalette.LabelPrimary
                    )
                }
            }

            if (activeRemote != null) {
                LazyVerticalGrid(
                    columns = GridCells.Fixed(3),
                    contentPadding = PaddingValues(20.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                    modifier = Modifier.weight(1f)
                ) {
                    items(
                        items = activeRemote.buttons.sortedBy { it.positionIndex },
                        key = { it.id },
                        span = { GridItemSpan(it.colSpan.coerceIn(1, 3)) }
                    ) { button ->
                        TactileKeyButton(
                            button = button,
                            isEditMode = isEditMode,
                            onClick = {
                                if (isEditMode) onEditButton(button) else onPressButton(button)
                            },
                            onDelete = { onDeleteButton(button.id) }
                        )
                    }

                    if (isEditMode) {
                        item(span = { GridItemSpan(3) }) {
                            OutlinedButton(
                                onClick = onAddButton,
                                border = BorderStroke(1.dp, MonolithPalette.PhosphorAmber),
                                shape = RoundedCornerShape(12.dp),
                                modifier = Modifier.fillMaxWidth().height(52.dp)
                            ) {
                                Text("+ Add Custom Key", color = MonolithPalette.PhosphorAmber)
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun IrEmitterWaveBar(pulseKey: Int) {
    val progress = remember { Animatable(1f) }
    LaunchedEffect(pulseKey) {
        if (pulseKey > 0) {
            progress.snapTo(0f)
            progress.animateTo(1f, tween(durationMillis = 320, easing = FastOutSlowInEasing))
        }
    }
    Canvas(modifier = Modifier.fillMaxWidth().height(4.dp)) {
        drawRect(color = MonolithPalette.RecessedWell)
        if (progress.value < 1f) {
            val alpha = (1f - progress.value).coerceIn(0f, 1f)
            val widthPx = size.width * (0.25f + 0.75f * progress.value)
            val startX = (size.width - widthPx) / 2f
            drawLine(
                color = MonolithPalette.PhosphorAmber.copy(alpha = alpha),
                start = Offset(startX, size.height / 2f),
                end = Offset(startX + widthPx, size.height / 2f),
                strokeWidth = size.height
            )
        }
    }
}

@Composable
fun TactileKeyButton(
    button: RemoteButtonEntity,
    isEditMode: Boolean,
    onClick: () -> Unit,
    onDelete: () -> Unit
) {
    val haptic = LocalHapticFeedback.current
    val interactionSource = remember { MutableInteractionSource() }
    val isPressed by interactionSource.collectIsPressedAsState()

    val surfaceColor = when (button.finish) {
        KeycapFinish.RED -> MonolithPalette.SignalRed
        KeycapFinish.AMBER -> MonolithPalette.PhosphorAmber
        KeycapFinish.SLATE -> Color(0xFF2B2F38)
        KeycapFinish.COBALT -> Color(0xFF2D5BFF)
        KeycapFinish.TEAL -> Color(0xFF2A9D8F)
        KeycapFinish.CHARCOAL -> MonolithPalette.ElastomerCharcoal
    }
    val labelColor = if (button.finish == KeycapFinish.AMBER) Color(0xFF121316) else MonolithPalette.LabelPrimary

    Box(
        modifier = Modifier
            .height(60.dp)
            .graphicsLayer { translationY = if (isPressed) 3f else 0f }
            .clip(RoundedCornerShape(12.dp))
            .background(surfaceColor)
            .border(
                width = 1.dp,
                color = if (isEditMode) MonolithPalette.PhosphorAmber.copy(alpha = 0.7f)
                else MonolithPalette.AluminumRim,
                shape = RoundedCornerShape(12.dp)
            )
            .drawBehind {
                // Machined top specular hairline
                drawLine(
                    color = Color.White.copy(alpha = if (isPressed) 0.02f else 0.08f),
                    start = Offset(12f, 1f),
                    end = Offset(size.width - 12f, 1f),
                    strokeWidth = 1f
                )
            }
            .clickable(
                interactionSource = interactionSource,
                indication = null
            ) {
                haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                onClick()
            },
        contentAlignment = Alignment.Center
    ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text(text = button.label, style = MaterialTheme.typography.labelMedium, color = labelColor)
            if (isEditMode) {
                Text(
                    text = button.hexOrPayload.take(8),
                    style = MaterialTheme.typography.bodySmall,
                    color = labelColor.copy(alpha = 0.65f)
                )
            }
        }
        if (isEditMode) {
            Text(
                text = "×",
                color = MonolithPalette.SignalRed,
                modifier = Modifier
                    .align(Alignment.TopEnd)
                    .padding(horizontal = 6.dp, vertical = 2.dp)
                    .clickable { onDelete() }
            )
        }
    }
}`,
  },
];
