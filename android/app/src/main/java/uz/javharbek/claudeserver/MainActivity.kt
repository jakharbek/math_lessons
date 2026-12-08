package uz.javharbek.claudeserver

import android.Manifest
import android.annotation.SuppressLint
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.PowerManager
import android.provider.Settings
import android.view.View
import android.view.inputmethod.EditorInfo
import android.widget.TextView
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.lifecycleScope
import androidx.lifecycle.repeatOnLifecycle
import com.google.android.material.button.MaterialButton
import com.google.android.material.card.MaterialCardView
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import com.google.android.material.progressindicator.LinearProgressIndicator
import com.google.android.material.textfield.TextInputEditText
import kotlinx.coroutines.launch

class MainActivity : AppCompatActivity() {
    private lateinit var status: TextView
    private lateinit var detail: TextView
    private lateinit var progress: LinearProgressIndicator
    private lateinit var progressText: TextView
    private lateinit var openCourse: MaterialButton
    private lateinit var installInfo: TextView
    private lateinit var install: MaterialButton
    private lateinit var loginInfo: TextView
    private lateinit var login: MaterialButton
    private lateinit var loginCard: MaterialCardView
    private lateinit var loginHint: TextView
    private lateinit var openLogin: MaterialButton
    private lateinit var copyLink: MaterialButton
    private lateinit var code: TextInputEditText
    private lateinit var serverInfo: TextView
    private lateinit var server: MaterialButton
    private lateinit var battery: MaterialButton
    private lateinit var update: MaterialButton
    private lateinit var logBox: View
    private lateinit var logView: TextView

    private var shownLoginMessage: String? = null

    private val askNotifications = registerForActivityResult(ActivityResultContracts.RequestPermission()) { }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)
        val content = findViewById<View>(R.id.content)
        ViewCompat.setOnApplyWindowInsetsListener(content) { v, insets ->
            val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.ime())
            val pad = (20 * resources.displayMetrics.density).toInt()
            v.setPadding(pad + bars.left, pad + bars.top, pad + bars.right, pad + bars.bottom)
            insets
        }

        status = findViewById(R.id.status)
        detail = findViewById(R.id.detail)
        progress = findViewById(R.id.progress)
        progressText = findViewById(R.id.progressText)
        openCourse = findViewById(R.id.openCourse)
        installInfo = findViewById(R.id.installInfo)
        install = findViewById(R.id.install)
        loginInfo = findViewById(R.id.loginInfo)
        login = findViewById(R.id.login)
        loginCard = findViewById(R.id.loginCard)
        loginHint = findViewById(R.id.loginHint)
        openLogin = findViewById(R.id.openLogin)
        copyLink = findViewById(R.id.copyLink)
        code = findViewById(R.id.code)
        serverInfo = findViewById(R.id.serverInfo)
        server = findViewById(R.id.server)
        battery = findViewById(R.id.battery)
        update = findViewById(R.id.update)
        logBox = findViewById(R.id.logBox)
        logView = findViewById(R.id.log)

        install.setOnClickListener { askNotificationsOnce(); Hub.install() }
        login.setOnClickListener { askNotificationsOnce(); Hub.startLogin() }
        server.setOnClickListener {
            askNotificationsOnce()
            if (Hub.serverRunning) Hub.stopServer() else Hub.startServer()
        }
        openCourse.setOnClickListener { open(getString(R.string.course_url)) }
        openLogin.setOnClickListener { Hub.state.value.loginUrl?.let { open(it) } }
        copyLink.setOnClickListener {
            Hub.state.value.loginUrl?.let { copy(it); toast(R.string.link_copied) }
        }
        findViewById<View>(R.id.submitCode).setOnClickListener { submitCode() }
        code.setOnEditorActionListener { _, id, _ -> if (id == EditorInfo.IME_ACTION_DONE) { submitCode(); true } else false }
        findViewById<View>(R.id.cancelLogin).setOnClickListener { Hub.cancelLogin() }
        battery.setOnClickListener { askIgnoreBattery() }
        update.setOnClickListener { Hub.updateClaude() }
        findViewById<View>(R.id.logToggle).setOnClickListener {
            logBox.visibility = if (logBox.visibility == View.VISIBLE) View.GONE else View.VISIBLE
        }
        findViewById<View>(R.id.copyLog).setOnClickListener { copy(Hub.log.value); toast(R.string.log_copied) }
        findViewById<View>(R.id.reset).setOnClickListener { confirmReset() }

        lifecycleScope.launch {
            repeatOnLifecycle(Lifecycle.State.STARTED) {
                launch { Hub.state.collect { render(it) } }
                launch { Hub.log.collect { logView.text = it } }
            }
        }

        if (BuildConfig.DEBUG && intent.getBooleanExtra("autotest", false)) Hub.autotest()
    }

    override fun onResume() {
        super.onResume()
        Hub.refresh()
        battery.visibility = if (ignoringBattery()) View.GONE else View.VISIBLE
    }

    private fun render(st: UiState) {
        val busy = Hub.busy
        status.text = getString(
            when (st.phase) {
                Phase.CHECKING -> R.string.st_checking
                Phase.NOT_INSTALLED -> R.string.st_not_installed
                Phase.INSTALLING -> R.string.st_installing
                Phase.NEED_LOGIN -> R.string.st_need_login
                Phase.LOGGING_IN -> R.string.st_logging_in
                Phase.READY -> R.string.st_ready
                Phase.STARTING -> R.string.st_starting
                Phase.RUNNING -> R.string.st_running
                Phase.ERROR -> R.string.st_error
            },
        )
        status.setTextColor(
            when (st.phase) {
                Phase.RUNNING -> ContextCompat.getColor(this, R.color.ok)
                Phase.ERROR -> ContextCompat.getColor(this, R.color.bad)
                else -> resolveTextColor()
            },
        )
        detail.text = when (st.phase) {
            Phase.ERROR -> st.error
            Phase.NOT_INSTALLED, Phase.INSTALLING -> getString(R.string.det_not_installed)
            Phase.NEED_LOGIN, Phase.LOGGING_IN -> getString(R.string.det_need_login)
            Phase.READY, Phase.STARTING -> getString(R.string.det_ready)
            Phase.RUNNING -> getString(R.string.det_running, Hub.PORT)
            Phase.CHECKING -> ""
        }
        openCourse.visibility = if (st.phase == Phase.RUNNING) View.VISIBLE else View.GONE

        val p = st.progress
        progress.visibility = if (p != null) View.VISIBLE else View.GONE
        progressText.visibility = if (st.progressText != null) View.VISIBLE else View.GONE
        progressText.text = st.progressText
        if (p != null) {
            progress.isIndeterminate = p < 0
            if (p >= 0) progress.setProgressCompat(p, true)
        }

        // Шаг 1
        installInfo.text = if (st.installed) getString(R.string.install_done, st.claudeVersion ?: "") else getString(R.string.install_none)
        install.visibility = if (st.installed) View.GONE else View.VISIBLE
        install.isEnabled = !busy
        update.visibility = if (st.installed) View.VISIBLE else View.GONE
        update.isEnabled = !busy && !Hub.serverRunning

        // Шаг 2
        loginInfo.text = getString(if (st.loggedIn) R.string.login_yes else R.string.login_no)
        login.text = getString(if (st.loggedIn) R.string.btn_relogin else R.string.btn_login)
        login.isEnabled = st.installed && !busy && !Hub.serverRunning
        loginCard.visibility = if (st.loginActive) View.VISIBLE else View.GONE
        loginHint.text = getString(if (st.loginUrl == null) R.string.login_wait else R.string.login_hint)
        openLogin.isEnabled = st.loginUrl != null
        copyLink.isEnabled = st.loginUrl != null
        val msg = st.loginMessage
        if (msg != null && msg != shownLoginMessage) {
            shownLoginMessage = msg
            Toast.makeText(this, msg, Toast.LENGTH_LONG).show()
        }

        // Шаг 3
        val running = Hub.serverRunning
        serverInfo.text = if (st.phase == Phase.RUNNING) getString(R.string.server_on, Hub.PORT) else getString(R.string.server_off)
        server.text = getString(if (running) R.string.btn_stop else R.string.btn_start)
        server.isEnabled = running || (st.installed && st.loggedIn && !busy)
    }

    private fun resolveTextColor(): Int {
        val a = obtainStyledAttributes(intArrayOf(android.R.attr.textColorPrimary))
        val c = a.getColor(0, 0)
        a.recycle()
        return c
    }

    private fun submitCode() {
        val text = code.text?.toString()?.trim().orEmpty()
        if (text.isEmpty()) return
        Hub.submitCode(text)
        code.setText("")
    }

    private fun open(url: String) {
        try {
            startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
        } catch (_: Exception) {
            copy(url)
            toast(R.string.link_copied)
        }
    }

    private fun copy(text: String) {
        getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText(getString(R.string.app_name), text))
    }

    private fun toast(id: Int) = Toast.makeText(this, id, Toast.LENGTH_SHORT).show()

    private fun askNotificationsOnce() {
        if (Build.VERSION.SDK_INT >= 33 &&
            ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) {
            askNotifications.launch(Manifest.permission.POST_NOTIFICATIONS)
        }
    }

    private fun ignoringBattery() = getSystemService(PowerManager::class.java).isIgnoringBatteryOptimizations(packageName)

    @SuppressLint("BatteryLife") // приложение ставится с сайта, а не из Google Play; без этого сервер засыпает
    private fun askIgnoreBattery() {
        try {
            startActivity(Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:$packageName")))
        } catch (_: Exception) {
            startActivity(Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS))
        }
    }

    private fun confirmReset() {
        MaterialAlertDialogBuilder(this)
            .setTitle(R.string.reset_title)
            .setMessage(R.string.reset_text)
            .setNegativeButton(R.string.btn_cancel, null)
            .setPositiveButton(R.string.reset_yes) { _, _ -> Hub.reset() }
            .show()
    }
}
