package com.uroapp.clinical;

import android.Manifest;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.provider.CalendarContract;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import org.json.JSONException;
import org.json.JSONObject;

import java.text.ParseException;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.TimeZone;

/**
 * Android side of UroApp's own native bridge (JS: registerPlugin('UroNative'),
 * src/lib/native.ts). The iOS twin is ios/App/App/UroNativePlugin.swift.
 *  - printHtml: Android only. Opens the system print dialog for an export's HTML;
 *    it offers "Save as PDF" as well as printers. (Android has no public API to
 *    write a WebView straight to a PDF file, which is what iOS's htmlToPdf does.)
 *  - addEvents: one event opens the calendar app's "new event" screen, pre-filled
 *    (no permission needed); several are saved to the primary calendar after the
 *    calendar permission is granted.
 */
@CapacitorPlugin(
    name = "UroNative",
    permissions = {
        @Permission(
            alias = "calendar",
            strings = { Manifest.permission.READ_CALENDAR, Manifest.permission.WRITE_CALENDAR }
        )
    }
)
public class UroNativePlugin extends Plugin {

    // Kept alive until printing finishes: a collected WebView cancels the job.
    private WebView printView;

    // MARK: Print / PDF

    @PluginMethod
    public void printHtml(PluginCall call) {
        String html = call.getString("html");
        String jobName = call.getString("jobName", "UroApp document");
        if (html == null) {
            call.reject("html is required");
            return;
        }
        getActivity().runOnUiThread(() -> {
            WebView view = new WebView(getContext());
            printView = view;
            view.setWebViewClient(new WebViewClient() {
                private boolean started = false;

                @Override
                public void onPageFinished(WebView v, String url) {
                    if (started) return; // can fire more than once; print only once
                    started = true;
                    PrintManager pm = (PrintManager) getActivity().getSystemService(Context.PRINT_SERVICE);
                    PrintDocumentAdapter adapter = v.createPrintDocumentAdapter(jobName);
                    PrintAttributes attrs = new PrintAttributes.Builder()
                        .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
                        .build();
                    pm.print(jobName, adapter, attrs);
                    call.resolve();
                }
            });
            view.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null);
        });
    }

    // MARK: Calendar

    private static long utcDayMillis(String day) throws ParseException {
        SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
        f.setTimeZone(TimeZone.getTimeZone("UTC"));
        return f.parse(day).getTime();
    }

    private static final long DAY = 24L * 60 * 60 * 1000;

    /** An all-day event from { title, startDate, endDate (inclusive), location?, url?, notes? }. */
    private static final class Ev {
        String title, location, notes;
        long start, endExclusive;
    }

    private static Ev parse(JSONObject o) {
        try {
            Ev e = new Ev();
            e.title = o.getString("title");
            e.start = utcDayMillis(o.getString("startDate"));
            long end = o.has("endDate") ? utcDayMillis(o.getString("endDate")) : e.start;
            e.endExclusive = Math.max(e.start, end) + DAY;
            e.location = o.optString("location", null);
            String notes = o.optString("notes", null);
            String url = o.optString("url", null);
            if (url != null) notes = notes == null ? url : notes + "\n\n" + url;
            e.notes = notes;
            return e;
        } catch (JSONException | ParseException | NullPointerException ex) {
            return null;
        }
    }

    private static List<Ev> parseAll(PluginCall call) {
        List<Ev> out = new ArrayList<>();
        JSArray arr = call.getArray("events");
        if (arr == null) return out;
        for (int i = 0; i < arr.length(); i++) {
            JSONObject o = arr.optJSONObject(i);
            Ev e = o == null ? null : parse(o);
            if (e != null) out.add(e);
        }
        return out;
    }

    @PluginMethod
    public void addEvents(PluginCall call) {
        List<Ev> events = parseAll(call);
        if (events.isEmpty()) {
            call.reject("No valid events");
            return;
        }
        if (events.size() == 1) {
            openEditor(events.get(0), call);
        } else if (getPermissionState("calendar") == PermissionState.GRANTED) {
            saveAll(events, call);
        } else {
            requestPermissionForAlias("calendar", call, "calendarPermsCallback");
        }
    }

    @PermissionCallback
    private void calendarPermsCallback(PluginCall call) {
        if (getPermissionState("calendar") == PermissionState.GRANTED) {
            saveAll(parseAll(call), call);
        } else {
            call.reject("Calendar access was not allowed", "DENIED");
        }
    }

    private void openEditor(Ev e, PluginCall call) {
        Intent i = new Intent(Intent.ACTION_INSERT)
            .setData(CalendarContract.Events.CONTENT_URI)
            .putExtra(CalendarContract.Events.TITLE, e.title)
            .putExtra(CalendarContract.EXTRA_EVENT_ALL_DAY, true)
            .putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, e.start)
            .putExtra(CalendarContract.EXTRA_EVENT_END_TIME, e.endExclusive);
        if (e.location != null) i.putExtra(CalendarContract.Events.EVENT_LOCATION, e.location);
        if (e.notes != null) i.putExtra(CalendarContract.Events.DESCRIPTION, e.notes);
        try {
            getActivity().startActivity(i);
            // The calendar app does not report whether the event was saved.
            JSObject r = new JSObject();
            r.put("added", 1);
            call.resolve(r);
        } catch (android.content.ActivityNotFoundException ex) {
            call.reject("No calendar app found", "NO_CALENDAR");
        }
    }

    /** The primary writable calendar, or the first writable one. */
    private Long writableCalendarId(ContentResolver cr) {
        String[] cols = { CalendarContract.Calendars._ID, CalendarContract.Calendars.IS_PRIMARY };
        String where = CalendarContract.Calendars.VISIBLE + " = 1 AND "
            + CalendarContract.Calendars.CALENDAR_ACCESS_LEVEL + " >= "
            + CalendarContract.Calendars.CAL_ACCESS_CONTRIBUTOR;
        Long first = null;
        try (Cursor c = cr.query(CalendarContract.Calendars.CONTENT_URI, cols, where, null, null)) {
            if (c == null) return null;
            while (c.moveToNext()) {
                long id = c.getLong(0);
                if (c.getInt(1) == 1) return id;
                if (first == null) first = id;
            }
        }
        return first;
    }

    private void saveAll(List<Ev> events, PluginCall call) {
        ContentResolver cr = getContext().getContentResolver();
        Long calId;
        try {
            calId = writableCalendarId(cr);
        } catch (SecurityException ex) {
            call.reject("Calendar access was not allowed", "DENIED");
            return;
        }
        if (calId == null) {
            call.reject("No writable calendar on this device", "NO_CALENDAR");
            return;
        }
        int added = 0;
        try {
            for (Ev e : events) {
                ContentValues v = new ContentValues();
                v.put(CalendarContract.Events.CALENDAR_ID, calId);
                v.put(CalendarContract.Events.TITLE, e.title);
                v.put(CalendarContract.Events.ALL_DAY, 1);
                v.put(CalendarContract.Events.DTSTART, e.start);
                v.put(CalendarContract.Events.DTEND, e.endExclusive);
                v.put(CalendarContract.Events.EVENT_TIMEZONE, "UTC");
                if (e.location != null) v.put(CalendarContract.Events.EVENT_LOCATION, e.location);
                if (e.notes != null) v.put(CalendarContract.Events.DESCRIPTION, e.notes);
                Uri uri = cr.insert(CalendarContract.Events.CONTENT_URI, v);
                if (uri != null) added++;
            }
        } catch (SecurityException ex) {
            call.reject("Calendar access was not allowed", "DENIED");
            return;
        }
        JSObject r = new JSObject();
        r.put("added", added);
        call.resolve(r);
    }
}
