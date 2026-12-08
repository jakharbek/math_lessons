package uz.javharbek.claudeserver

import android.content.Context
import android.os.Build
import java.io.File
import java.io.FileInputStream
import java.nio.file.Files
import java.nio.file.LinkOption

/**
 * Ubuntu внутри приложения: пути и запуск команд через proot.
 *
 * proot (libproot.so) и его загрузчик лежат в nativeLibraryDir: только оттуда Android 10+ разрешает приложению
 * запускать программы. Файлы Ubuntu загрузчик proot отображает в память сам, поэтому их можно хранить в filesDir.
 */
class Linux(private val ctx: Context) {
    val rootfs = File(ctx.filesDir, "ubuntu")
    private val tmp = File(ctx.cacheDir, "proot-tmp")
    private val fakeProc = File(ctx.filesDir, "fakeproc")
    private val libDir = File(ctx.applicationInfo.nativeLibraryDir)
    val proot = File(libDir, "libproot.so")
    private val loader = File(libDir, "libproot-loader.so")
    private val loader32 = File(libDir, "libproot-loader32.so")

    private val marker get() = File(rootfs, ".claude-server-rootfs")
    private val noSeccompFlag = File(ctx.filesDir, "proot-no-seccomp")

    /**
     * proot без ускорения через seccomp: медленнее, но на части ядер Android системные вызовы под seccomp
     * отвечают ENOSYS. Включается сам, если apt в обычном режиме не работает, и запоминается.
     */
    var noSeccomp: Boolean
        get() = noSeccompFlag.exists()
        set(v) { if (v) noSeccompFlag.writeText("1\n") else noSeccompFlag.delete() }

    /**
     * Архитектура Ubuntu Base или null, если устройство не 64-битное. Берётся по родной архитектуре
     * процесса (её же выбрал установщик для libproot.so): эмулятор x86_64 перечисляет в
     * SUPPORTED_64_BIT_ABIS ещё и arm64-v8a (трансляция), но proot не запускает чужие программы.
     */
    val ubuntuArch: String? = when (System.getProperty("os.arch")) {
        "aarch64", "arm64" -> "arm64"
        "x86_64", "amd64" -> "amd64"
        else -> when (Build.SUPPORTED_64_BIT_ABIS.firstOrNull()) {
            "arm64-v8a" -> "arm64"
            "x86_64" -> "amd64"
            else -> null
        }
    }

    val hasProot get() = proot.exists() && loader.exists()
    val hasRootfs get() = marker.exists()
    val hasNode get() = File(rootfs, "usr/bin/node").exists()
    val hasClaude get() = exists(File(rootfs, "root/.local/bin/claude"))
    val isInstalled get() = hasRootfs && hasNode && hasClaude

    fun markRootfsReady() = marker.writeText("ok\n")

    /** Ссылка на файл внутри Ubuntu может быть абсолютной (/root/...), поэтому проверяем саму ссылку. */
    private fun exists(f: File) = Files.exists(f.toPath(), LinkOption.NOFOLLOW_LINKS)

    /**
     * Процесс bash -c [script] внутри Ubuntu. Окружение задаётся явно: в Ubuntu не должно попасть ничего от Android.
     */
    fun command(script: String, env: Map<String, String> = emptyMap()): ProcessBuilder {
        tmp.mkdirs()
        val inner = linkedMapOf(
            "HOME" to "/root",
            "USER" to "root",
            "LOGNAME" to "root",
            "LANG" to "C.UTF-8",
            "TERM" to "dumb",
            "TMPDIR" to "/tmp",
            "PATH" to "/root/.local/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin",
            // Claude Code не должен пытаться открыть браузер внутри Ubuntu: ссылку открывает приложение.
            "BROWSER" to "/bin/true",
        )
        inner.putAll(env)

        val args = mutableListOf(
            proot.path,
            "--kill-on-exit",
            "--link2symlink",
            "-0",
            "-r", rootfs.path,
            "-b", "/dev",
            "-b", "/proc",
            "-b", "/sys",
            "-b", "/proc/self/fd:/dev/fd",
            "-b", "${tmp.path}:/dev/shm",
        )
        for ((name, file) in fakeProcFiles()) args += listOf("-b", "${file.path}:/proc/$name")
        args += listOf("-w", "/root", "/usr/bin/env", "-i")
        args += inner.map { (k, v) -> "$k=$v" }
        args += listOf("/bin/bash", "-c", script)

        return ProcessBuilder(args).redirectErrorStream(true).also { pb ->
            val e = pb.environment()
            e.clear()
            e["PATH"] = "/system/bin"
            e["PROOT_TMP_DIR"] = tmp.path
            e["PROOT_LOADER"] = loader.path
            if (loader32.exists()) e["PROOT_LOADER_32"] = loader32.path
            if (noSeccomp) e["PROOT_NO_SECCOMP"] = "1"
        }
    }

    /**
     * Android не даёт приложениям читать часть /proc (stat, loadavg, uptime…), а Node.js и Claude Code туда
     * заглядывают. Для недоступных файлов подставляем правдоподобные копии, как это делает proot-distro.
     */
    private fun fakeProcFiles(): List<Pair<String, File>> {
        fakeProc.mkdirs()
        val cpus = Runtime.getRuntime().availableProcessors().coerceAtLeast(1)
        val contents = mapOf(
            "loadavg" to "0.12 0.07 0.02 2/165 765\n",
            "uptime" to "124.08 932.80\n",
            "version" to "Linux version 6.1.0-PRoot (claude-server@android) (gcc 12) #1 SMP PREEMPT\n",
            "vmstat" to "nr_free_pages 1743136\nnr_inactive_anon 179281\nnr_active_anon 7183\n",
            "stat" to buildString {
                append("cpu  1957 0 2877 93280 262 342 254 87 0 0\n")
                for (i in 0 until cpus) append("cpu$i 245 0 360 11660 33 43 32 11 0 0\n")
                append("intr 0\nctxt 140223\nbtime 1680020856\nprocesses 772\nprocs_running 2\nprocs_blocked 0\n")
            },
        )
        return contents.mapNotNull { (name, text) ->
            if (readable(File("/proc/$name"))) null
            else File(fakeProc, name).also { if (!it.exists() || it.readText() != text) it.writeText(text) }.let { name to it }
        }
    }

    private fun readable(f: File) = try {
        FileInputStream(f).use { it.read() }
        true
    } catch (_: Exception) {
        false
    }
}
