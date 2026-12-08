package uz.javharbek.claudeserver

import android.annotation.SuppressLint
import android.content.Context
import android.os.StatFs
import android.util.Log
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeoutOrNull
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.TimeUnit

enum class Phase { CHECKING, NOT_INSTALLED, INSTALLING, NEED_LOGIN, LOGGING_IN, READY, STARTING, RUNNING, ERROR }

data class UiState(
    val phase: Phase = Phase.CHECKING,
    val installed: Boolean = false,
    val claudeVersion: String? = null,
    val loggedIn: Boolean = false,
    val progress: Int? = null, // null — нет полосы, -1 — без процентов
    val progressText: String? = null,
    val error: String? = null,
    val loginActive: Boolean = false,
    val loginUrl: String? = null,
    val loginMessage: String? = null,
)

/**
 * Всё, что делает приложение: установка, вход, сервер. Живёт столько же, сколько процесс приложения, поэтому
 * работа не прерывается при повороте экрана или уходе из приложения (процесс держит ServerService).
 */
@SuppressLint("StaticFieldLeak") // хранится только applicationContext — он живёт столько же, сколько процесс
object Hub {
    const val PORT = 8137
    private const val TAG = "ClaudeServer"
    private const val LOG_LINES = 600
    private const val MIN_FREE_MB = 1500L
    /** Блог автора курса — тоже клиент сервера (сайты курсов разрешены в server.js по умолчанию). */
    private const val EXTRA_ORIGINS = "https://javharbek.uz"

    private lateinit var app: Context
    lateinit var linux: Linux
        private set

    val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    private val _state = MutableStateFlow(UiState())
    val state: StateFlow<UiState> = _state

    private val logLines = ArrayDeque<String>()
    private val _log = MutableStateFlow("")
    val log: StateFlow<String> = _log

    private var job: Job? = null
    @Volatile private var loginProc: Process? = null
    @Volatile private var serverProc: Process? = null

    fun init(ctx: Context) {
        app = ctx.applicationContext
        linux = Linux(app)
        refresh()
    }

    private fun s(id: Int, vararg args: Any): String = app.getString(id, *args)

    // ------------------------------------------------------------------ журнал

    private val ansi = Regex("""\u001B\[[0-9;?]*[ -/]*[@-~]|\u001B[()][A-Z0-9]|\r""")

    fun log(line: String) {
        val clean = line.replace(ansi, "")
        Log.i(TAG, clean)
        synchronized(logLines) {
            logLines.addLast(clean)
            while (logLines.size > LOG_LINES) logLines.removeFirst()
            _log.value = logLines.joinToString("\n")
        }
    }

    // ------------------------------------------------------------------ состояние

    /** Пересчитать, что установлено и выполнен ли вход (вызывает `claude auth status`). */
    fun refresh() {
        if (job?.isActive == true) return
        job = scope.launch { recompute() }
    }

    private fun recompute(error: String? = null) {
        val installed = linux.isInstalled
        var version: String? = null
        var loggedIn = false
        if (installed) {
            version = runQuiet("claude --version")?.lineSequence()?.firstOrNull()?.substringBefore(" ")
            loggedIn = runQuiet("claude auth status >/dev/null 2>&1 && echo yes")?.trim() == "yes"
        }
        val running = serverProc?.isAlive == true
        val phase = when {
            error != null -> Phase.ERROR
            running -> if (healthy()) Phase.RUNNING else Phase.STARTING
            !installed -> Phase.NOT_INSTALLED
            !loggedIn -> Phase.NEED_LOGIN
            else -> Phase.READY
        }
        _state.update {
            it.copy(
                phase = phase, installed = installed, claudeVersion = version, loggedIn = loggedIn,
                progress = null, progressText = null, error = error,
            )
        }
    }

    private fun runQuiet(script: String, timeoutSec: Long = 60): String? = try {
        val p = linux.command(script).start()
        val out = p.inputStream.bufferedReader().readText()
        if (p.waitFor(timeoutSec, TimeUnit.SECONDS) && p.exitValue() == 0) out else null
    } catch (e: Exception) {
        log("! $script: ${e.message}")
        null
    }

    private fun progress(text: String, value: Int = -1) {
        log("» $text")
        _state.update { it.copy(progress = value, progressText = text, error = null) }
    }

    /** Запустить долгую работу; ошибки превращаются в понятное состояние ERROR. */
    private fun work(phase: Phase, after: (() -> Unit)? = null, block: suspend () -> Unit) {
        if (job?.isActive == true) return
        ServerService.ensure(app)
        _state.update { it.copy(phase = phase, error = null) }
        job = scope.launch {
            try {
                block()
                recompute()
            } catch (e: UserError) {
                log("✗ ${e.message}")
                recompute(e.message)
            } catch (e: kotlinx.coroutines.CancellationException) {
                recompute()
                throw e
            } catch (e: Exception) {
                log("✗ ${e.javaClass.simpleName}: ${e.message}")
                recompute(s(R.string.err_network, e.message ?: e.javaClass.simpleName))
            }
        }
        if (after != null) {
            val j = job
            scope.launch {
                j?.join()
                if (_state.value.phase != Phase.ERROR) after()
            }
        }
    }

    // ------------------------------------------------------------------ установка

    fun install(then: (() -> Unit)? = null) = work(Phase.INSTALLING, then) { installSteps() }

    private suspend fun installSteps() {
        progress(s(R.string.prog_check))
        val arch = linux.ubuntuArch ?: throw UserError(s(R.string.err_abi, android.os.Build.SUPPORTED_ABIS.joinToString()))
        if (!linux.hasProot) throw UserError(s(R.string.err_no_proot))

        if (!linux.hasRootfs) {
            val freeMb = StatFs(app.filesDir.path).availableBytes / (1024 * 1024)
            if (freeMb < MIN_FREE_MB) throw UserError(s(R.string.err_space, freeMb.toInt()))

            val sums = Net.text(UbuntuBase.RELEASE_DIR + "SHA256SUMS")
            val (name, sha) = UbuntuBase.pickLatest(sums, arch) ?: throw UserError(s(R.string.err_checksum))
            log("Ubuntu Base: $name")
            val archive = File(app.cacheDir, name)
            if (!archive.exists() || Net.sha256(archive) != sha) {
                archive.delete()
                Net.download(UbuntuBase.RELEASE_DIR + name, archive) { p ->
                    _state.update { it.copy(progress = p, progressText = s(R.string.prog_download, p)) }
                }
                progress(s(R.string.prog_verify))
                if (Net.sha256(archive) != sha) {
                    archive.delete()
                    throw UserError(s(R.string.err_checksum))
                }
            }
            progress(s(R.string.prog_extract))
            val staging = File(app.filesDir, "ubuntu.new")
            staging.deleteRecursively()
            Tar.extract(archive, staging)
            configureRootfs(staging)
            linux.rootfs.deleteRecursively()
            if (!staging.renameTo(linux.rootfs)) throw UserError("rename ubuntu.new")
            linux.markRootfsReady()
            archive.delete()
        }

        if (!linux.hasNode) {
            progress(s(R.string.prog_packages))
            val apt = "set -e; export DEBIAN_FRONTEND=noninteractive; apt-get update; " +
                "apt-get install -y --no-install-recommends nodejs curl ca-certificates"
            try {
                step(s(R.string.prog_packages), apt)
            } catch (e: UserError) {
                diagnose()
                if (linux.noSeccomp) throw e
                // Второй заход — proot без seccomp: на части ядер Android с ним ломаются системные вызовы.
                log("» proot: PROOT_NO_SECCOMP=1")
                linux.noSeccomp = true
                try {
                    step(s(R.string.prog_packages), apt)
                } catch (e2: UserError) {
                    diagnose()
                    linux.noSeccomp = false
                    throw e2
                }
            }
        }
        if (!linux.hasClaude) {
            progress(s(R.string.prog_claude))
            step(s(R.string.prog_claude), "set -e; curl -fsSL https://claude.ai/install.sh | bash; /root/.local/bin/claude --version")
        }
        copyServer()
    }

    /** Файлы, без которых Ubuntu в proot не работает с сетью и apt. */
    private fun configureRootfs(root: File) {
        File(root, "etc/resolv.conf").apply { delete(); writeText("nameserver 8.8.8.8\nnameserver 1.1.1.1\n") }
        File(root, "etc/hosts").writeText("127.0.0.1 localhost\n::1 localhost ip6-localhost ip6-loopback\n")
        // apt сбрасывает права до пользователя _apt, а в proot это невозможно.
        File(root, "etc/apt/apt.conf.d").mkdirs()
        File(root, "etc/apt/apt.conf.d/99claude-server").writeText(
            "APT::Sandbox::User \"root\";\nAcquire::Retries \"3\";\nDPkg::Options { \"--force-confold\"; };\n",
        )
        File(root, "tmp").mkdirs()
        File(root, "opt/claude-server").mkdirs()
    }

    /** server.js из APK — при каждом запуске, чтобы обновление приложения обновляло и сервер. */
    private fun copyServer() {
        val dest = File(linux.rootfs, "opt/claude-server/server.js")
        dest.parentFile?.mkdirs()
        app.assets.open("claude-server/server.js").use { input -> dest.outputStream().use { input.copyTo(it) } }
    }

    /** Сведения для журнала, когда шаг установки не удался: что видит Ubuntu внутри proot. */
    private fun diagnose() {
        log("» diagnostics (proot no-seccomp=${linux.noSeccomp})")
        val script = """
            uname -a; id
            ls -ld /var/lib/apt/lists /var/lib/apt/lists/partial /var/cache/apt/archives/partial
            stat -c '%n %a %u:%g %F' /var/lib/apt/lists/partial && echo stat-ok
            test -w /var/lib/apt/lists/partial && echo test-w-ok
            mkdir -p /tmp/probe/a && echo mkdir-ok
            chmod 700 /tmp/probe/a && echo chmod-ok
            chown root:root /tmp/probe/a && echo chown-ok
            touch /var/lib/apt/lists/partial/.probe && rm -f /var/lib/apt/lists/partial/.probe && echo write-ok
            ls /tmp/probe >/dev/null && echo readdir-ok
            rm -rf /tmp/probe
            exit 0
        """.trimIndent()
        try {
            val p = linux.command(script).start()
            p.inputStream.bufferedReader().forEachLine { log("  $it") }
            p.waitFor()
        } catch (e: Exception) {
            log("  diagnostics failed: $e")
        }
    }

    /** Команда внутри Ubuntu с выводом в журнал; ненулевой код — понятная ошибка. */
    private fun step(title: String, script: String, env: Map<String, String> = emptyMap()) {
        log("$ $script")
        val p = linux.command(script, env).start()
        p.inputStream.bufferedReader().forEachLine { log(it) }
        val code = p.waitFor()
        if (code != 0) throw UserError(s(R.string.err_step, title, code))
    }

    fun updateClaude() = work(Phase.INSTALLING) {
        progress(s(R.string.prog_update))
        step(s(R.string.prog_update), "claude update")
    }

    // ------------------------------------------------------------------ вход

    private val urlRe = Regex("""https://\S+""")

    fun startLogin() {
        if (loginProc?.isAlive == true || job?.isActive == true) return
        ServerService.ensure(app)
        _state.update { it.copy(phase = Phase.LOGGING_IN, loginActive = true, loginUrl = null, loginMessage = null, error = null) }
        job = scope.launch {
            var ok = false
            try {
                log("$ claude auth login --claudeai")
                val p = linux.command("claude auth logout >/dev/null 2>&1; exec claude auth login --claudeai").start()
                loginProc = p
                p.inputStream.bufferedReader().forEachLine { line ->
                    log(line)
                    val url = urlRe.find(line)?.value
                    if (url != null && _state.value.loginUrl == null) _state.update { it.copy(loginUrl = url) }
                }
                p.waitFor()
                ok = runQuiet("claude auth status >/dev/null 2>&1 && echo yes")?.trim() == "yes"
            } catch (e: Exception) {
                log("✗ login: ${e.message}")
            } finally {
                loginProc = null
                _state.update {
                    it.copy(loginActive = false, loginUrl = null, loginMessage = s(if (ok) R.string.login_ok else R.string.login_fail))
                }
                recompute()
            }
        }
    }

    fun submitCode(code: String) {
        val p = loginProc ?: return
        scope.launch {
            try {
                p.outputStream.write((code.trim() + "\n").toByteArray())
                p.outputStream.flush()
            } catch (e: Exception) {
                log("✗ code: ${e.message}")
            }
        }
    }

    fun cancelLogin() {
        loginProc?.destroy()
    }

    // ------------------------------------------------------------------ сервер

    fun startServer() {
        if (serverProc?.isAlive == true || job?.isActive == true) return
        if (!linux.isInstalled) {
            install { startServer() }
            return
        }
        ServerService.ensure(app)
        _state.update { it.copy(phase = Phase.STARTING, error = null) }
        scope.launch {
            try {
                copyServer()
                val env = mapOf(
                    "CLAUDE_BIN" to "/root/.local/bin/claude",
                    "CLAUDE_SERVER_PORT" to PORT.toString(),
                    "CLAUDE_SERVER_ALLOWED_ORIGINS" to EXTRA_ORIGINS,
                    "DISABLE_AUTOUPDATER" to "1",
                )
                log("$ node /opt/claude-server/server.js")
                val p = linux.command("cd /opt/claude-server && exec node server.js", env).start()
                serverProc = p
                scope.launch { p.inputStream.bufferedReader().forEachLine { log(it) } }
                // Ждём, пока сервер ответит на /health (до минуты: первый запуск Node в proot неспешный).
                val up = withTimeoutOrNull(60_000) {
                    while (isActive && p.isAlive && !healthy()) delay(500)
                    p.isAlive
                } ?: false
                if (up) _state.update { it.copy(phase = Phase.RUNNING, error = null) }
                val code = p.waitFor()
                serverProc = null
                log("server exit $code")
                recompute(if (stopping || code == 0 || code == 143) null else s(R.string.err_server_exit, code))
                stopping = false
            } catch (e: Exception) {
                serverProc = null
                log("✗ server: ${e.message}")
                recompute(s(R.string.err_server_exit, -1))
            }
        }
    }

    @Volatile private var stopping = false

    fun stopServer() {
        val p = serverProc ?: return
        stopping = true
        scope.launch {
            p.destroy()
            if (!p.waitFor(3, TimeUnit.SECONDS)) p.destroyForcibly()
        }
    }

    val serverRunning get() = serverProc?.isAlive == true
    val busy get() = job?.isActive == true || loginProc?.isAlive == true

    fun healthy(): Boolean = try {
        val c = URL("http://127.0.0.1:$PORT/health").openConnection() as HttpURLConnection
        c.connectTimeout = 1000
        c.readTimeout = 2000
        val ok = c.responseCode == 200
        c.disconnect()
        ok
    } catch (_: Exception) {
        false
    }

    // ------------------------------------------------------------------ сброс

    fun reset() {
        if (busy || serverRunning) return
        job = scope.launch {
            progress(app.getString(R.string.btn_reset))
            File(app.filesDir, "ubuntu.new").deleteRecursively()
            linux.rootfs.deleteRecursively()
            app.cacheDir.listFiles()?.forEach { it.deleteRecursively() }
            log("✓ removed")
            recompute()
        }
    }

    /** Для проверки в эмуляторе (только отладочная сборка): установить и запустить без входа. */
    fun autotest() {
        log("autotest: install + start")
        install { startServer() }
    }
}
