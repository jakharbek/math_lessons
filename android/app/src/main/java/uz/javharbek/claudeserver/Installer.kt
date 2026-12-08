package uz.javharbek.claudeserver

import android.system.Os
import org.apache.commons.compress.archivers.tar.TarArchiveEntry
import org.apache.commons.compress.archivers.tar.TarArchiveInputStream
import java.io.BufferedInputStream
import java.io.File
import java.io.FileInputStream
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.util.zip.GZIPInputStream
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.ensureActive

/** Ошибка, понятная человеку: текст уже переведён и показывается как есть. */
class UserError(message: String) : Exception(message)

/**
 * Ubuntu Base от Canonical: маленький официальный образ Ubuntu (≈30 МБ в архиве) без Docker Hub и сторонних
 * зеркал. Архив сверяется с SHA256SUMS из того же каталога.
 */
object UbuntuBase {
    const val RELEASE_DIR = "https://cdimage.ubuntu.com/ubuntu-base/releases/24.04/release/"

    /** Самый свежий архив для [arch] из SHA256SUMS: имя и контрольная сумма. */
    fun pickLatest(sums: String, arch: String): Pair<String, String>? {
        val re = Regex("""^([0-9a-f]{64}) \*?(ubuntu-base-([0-9.]+)-base-$arch\.tar\.gz)$""")
        return sums.lineSequence()
            .mapNotNull { re.find(it.trim())?.groupValues }
            .maxWithOrNull(compareBy<List<String>, String>(versionComparator) { it[3] })
            ?.let { it[2] to it[1] }
    }

    private val versionComparator = Comparator<String> { a, b ->
        val pa = a.split('.').map { it.toIntOrNull() ?: 0 }
        val pb = b.split('.').map { it.toIntOrNull() ?: 0 }
        for (i in 0 until maxOf(pa.size, pb.size)) {
            val c = (pa.getOrElse(i) { 0 }).compareTo(pb.getOrElse(i) { 0 })
            if (c != 0) return@Comparator c
        }
        0
    }
}

object Net {
    fun open(url: String): HttpURLConnection {
        val c = URL(url).openConnection() as HttpURLConnection
        c.connectTimeout = 20_000
        c.readTimeout = 60_000
        c.instanceFollowRedirects = true
        c.setRequestProperty("User-Agent", "claude-server-android")
        if (c.responseCode !in 200..299) throw IOException("HTTP ${c.responseCode} — $url")
        return c
    }

    fun text(url: String): String = open(url).inputStream.use { it.readBytes().toString(Charsets.UTF_8) }

    /** Скачивает [url] в [dest], сообщая долю 0..100. */
    suspend fun download(url: String, dest: File, onProgress: (Int) -> Unit) {
        val c = open(url)
        val total = c.contentLengthLong
        val part = File(dest.path + ".part")
        c.inputStream.use { input ->
            part.outputStream().use { out ->
                val buf = ByteArray(64 * 1024)
                var done = 0L
                var last = -1
                while (true) {
                    currentCoroutineContext().ensureActive()
                    val n = input.read(buf)
                    if (n < 0) break
                    out.write(buf, 0, n)
                    done += n
                    if (total > 0) {
                        val p = (done * 100 / total).toInt()
                        if (p != last) { last = p; onProgress(p) }
                    }
                }
            }
        }
        if (!part.renameTo(dest)) throw IOException("rename ${part.name}")
    }

    fun sha256(f: File): String {
        val md = MessageDigest.getInstance("SHA-256")
        FileInputStream(f).use { input ->
            val buf = ByteArray(64 * 1024)
            while (true) {
                val n = input.read(buf)
                if (n < 0) break
                md.update(buf, 0, n)
            }
        }
        return md.digest().joinToString("") { "%02x".format(it) }
    }
}

/**
 * Распаковка tar.gz в каталог: файлы с правами, символьные ссылки, жёсткие ссылки (копией), каталоги.
 * Пути, выходящие за пределы каталога, отбрасываются.
 */
object Tar {
    suspend fun extract(archive: File, into: File) {
        into.mkdirs()
        val base = into.canonicalPath
        val dirModes = mutableListOf<Pair<File, Int>>()
        TarArchiveInputStream(GZIPInputStream(BufferedInputStream(FileInputStream(archive), 256 * 1024))).use { tar ->
            while (true) {
                currentCoroutineContext().ensureActive()
                val e: TarArchiveEntry = tar.nextEntry ?: break
                val name = clean(e.name) ?: continue
                val out = File(into, name)
                if (out.parentFile?.canonicalPath?.startsWith(base) != true) continue
                when {
                    e.isDirectory -> {
                        out.mkdirs()
                        dirModes += out to e.mode
                    }
                    e.isSymbolicLink -> {
                        out.parentFile?.mkdirs()
                        out.delete()
                        Os.symlink(e.linkName, out.path)
                    }
                    e.isLink -> {
                        val src = clean(e.linkName)?.let { File(into, it) }
                        out.parentFile?.mkdirs()
                        out.delete()
                        if (src != null && src.isFile) {
                            src.copyTo(out, overwrite = true)
                            chmod(out, e.mode)
                        }
                    }
                    e.isFile -> {
                        out.parentFile?.mkdirs()
                        out.delete()
                        out.outputStream().use { tar.copyTo(it, 64 * 1024) }
                        chmod(out, e.mode)
                    }
                    else -> Unit // устройства и FIFO в образе не нужны: proot подставит /dev телефона
                }
            }
        }
        // Права каталогов — в конце, чтобы каталог «только для чтения» не помешал распаковке. Владельцу
        // всегда оставляем rwx: в Ubuntu мы «root» только для вида, а на деле — пользователь приложения.
        for ((dir, mode) in dirModes.asReversed()) chmod(dir, mode or 0b111_000_000)
    }

    private fun clean(raw: String): String? {
        val parts = raw.split('/').filter { it.isNotEmpty() && it != "." }
        if (parts.isEmpty() || parts.any { it == ".." }) return null
        return parts.joinToString("/")
    }

    private fun chmod(f: File, mode: Int) {
        try { Os.chmod(f.path, (mode and 0b111_111_111) or 0b110_000_000) } catch (_: Exception) {}
    }
}
