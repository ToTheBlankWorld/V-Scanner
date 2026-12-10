package com.vsecurity.scanner.guardian

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews
import com.vsecurity.scanner.R
import com.vsecurity.scanner.data.preferences.PreferencesManager
import com.vsecurity.scanner.ui.MainActivity
import dagger.hilt.android.AndroidEntryPoint
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch
import javax.inject.Inject

/**
 * Home-screen widget: brand mark + live Guardian on/off state from the
 * same preference the apps and the QS tile read. Refreshes on the
 * system update period and whenever the launcher asks for an update;
 * tapping it opens V-Scanner.
 */
@AndroidEntryPoint
class GuardianWidgetProvider : AppWidgetProvider() {

    @Inject
    lateinit var preferencesManager: PreferencesManager

    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        val pending = goAsync()
        CoroutineScope(Dispatchers.IO).launch {
            try {
                val active = preferencesManager.guardianEnabled.first()
                for (widgetId in appWidgetIds) {
                    appWidgetManager.updateAppWidget(widgetId, buildViews(context, active))
                }
            } finally {
                pending.finish()
            }
        }
    }

    private fun buildViews(context: Context, active: Boolean): RemoteViews {
        val views = RemoteViews(context.packageName, R.layout.widget_guardian)
        views.setTextViewText(
            R.id.widget_status,
            if (active) "Guardian active" else "Guardian off"
        )
        views.setInt(
            R.id.widget_status,
            "setTextColor",
            if (active) 0xFF6FA876.toInt() else 0xFFB0A58E.toInt()
        )
        val intent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK
        }
        val pendingIntent = PendingIntent.getActivity(
            context,
            0,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        views.setOnClickPendingIntent(R.id.widget_root, pendingIntent)
        return views
    }
}
