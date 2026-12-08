package uz.javharbek.claudeserver

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/**
 * Служба переднего плана: держит процесс приложения (и сервер внутри Ubuntu) живым, пока идёт установка,
 * вход или работает сервер, и показывает это в шторке. Когда работы нет — останавливается сама.
 */
class ServerService : Service() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
    private var wake: PowerManager.WakeLock? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        createChannel()
        val type = if (Build.VERSION.SDK_INT >= 34) ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE else 0
        ServiceCompat.startForeground(this, NOTIF_ID, notification(Hub.state.value), type)
        wake = (getSystemService(POWER_SERVICE) as PowerManager)
            .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "claudeserver:server")
            .apply { setReferenceCounted(false); acquire(WAKE_MS) }
        scope.launch {
            Hub.state.collect { st ->
                getSystemService(NotificationManager::class.java).notify(NOTIF_ID, notification(st))
            }
        }
        scope.launch {
            // Небольшая пауза: работа могла только что начаться и ещё не отметиться в Hub.
            delay(3000)
            while (true) {
                if (!Hub.busy && !Hub.serverRunning) {
                    stopSelf()
                    break
                }
                wake?.acquire(WAKE_MS) // продлеваем, пока есть работа
                delay(2000)
            }
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_STOP) Hub.stopServer()
        return START_NOT_STICKY
    }

    override fun onDestroy() {
        scope.cancel()
        wake?.let { if (it.isHeld) it.release() }
        super.onDestroy()
    }

    private fun createChannel() {
        val ch = NotificationChannel(CHANNEL, getString(R.string.notif_channel), NotificationManager.IMPORTANCE_LOW)
        ch.setShowBadge(false)
        getSystemService(NotificationManager::class.java).createNotificationChannel(ch)
    }

    private fun notification(st: UiState): Notification {
        val open = PendingIntent.getActivity(
            this, 0, Intent(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP),
            PendingIntent.FLAG_IMMUTABLE,
        )
        val text = when (st.phase) {
            Phase.RUNNING -> getString(R.string.notif_running, Hub.PORT)
            else -> st.progressText ?: getString(R.string.notif_busy)
        }
        val b = NotificationCompat.Builder(this, CHANNEL)
            .setSmallIcon(R.drawable.ic_notification)
            .setContentTitle(getString(R.string.app_name))
            .setContentText(text)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setContentIntent(open)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
        val p = st.progress
        if (p != null && st.phase == Phase.INSTALLING) b.setProgress(100, p.coerceAtLeast(0), p < 0)
        if (Hub.serverRunning) {
            val stop = PendingIntent.getService(
                this, 1, Intent(this, ServerService::class.java).setAction(ACTION_STOP), PendingIntent.FLAG_IMMUTABLE,
            )
            b.addAction(0, getString(R.string.notif_stop), stop)
        }
        return b.build()
    }

    companion object {
        private const val CHANNEL = "server"
        private const val NOTIF_ID = 1
        private const val WAKE_MS = 10 * 60 * 1000L
        private const val ACTION_STOP = "uz.javharbek.claudeserver.STOP"

        fun ensure(ctx: Context) {
            try {
                ContextCompat.startForegroundService(ctx, Intent(ctx, ServerService::class.java))
            } catch (e: Exception) {
                // Android 12+ запрещает запуск из фона; приложение в этот момент на экране, так что это редкость.
                Hub.log("! service: ${e.message}")
            }
        }
    }
}
