package com.uroapp.clinical;

import android.os.Bundle;
import android.os.Environment;

import com.getcapacitor.BridgeActivity;

import java.io.File;

public class MainActivity extends BridgeActivity {
    /** Camera originals older than this are deleted at launch. */
    private static final long CAMERA_ORIGINAL_MAX_AGE_MS = 60L * 60L * 1000L;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        // UroApp's own plugin (PDF/print, calendar); must be registered before super.onCreate.
        registerPlugin(UroNativePlugin.class);
        super.onCreate(savedInstanceState);
        deleteCameraOriginals();
    }

    /**
     * "Take a photo" (PhotoStrip) has the camera app write a full-size JPEG into
     * this app's own Pictures folder; UroApp keeps only its shrunk copy. Ward
     * photos must not linger, so the originals are removed at launch. Files from
     * the last hour are kept in case Android restarted the app mid-capture.
     */
    private void deleteCameraOriginals() {
        File dir = getExternalFilesDir(Environment.DIRECTORY_PICTURES);
        File[] files = dir == null ? null : dir.listFiles();
        if (files == null) return;
        long cutoff = System.currentTimeMillis() - CAMERA_ORIGINAL_MAX_AGE_MS;
        for (File f : files) {
            if (f.isFile() && f.lastModified() < cutoff) {
                //noinspection ResultOfMethodCallIgnored
                f.delete();
            }
        }
    }
}
