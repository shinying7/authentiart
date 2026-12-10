package authentiart.util;

import java.io.IOException;

/**
 * Central place for folder names, limits and the optional config.txt reader.
 * Keep every path and limit here so nobody hard-codes them in other classes.
 */
public class AppConfig {
    /* Hosting platforms (Render, etc.) give the port in the PORT environment variable. Locally it stays 8080. */
    public static final int PORT = readPort();

    public static final String DATA_DIR = "data";
    public static final String SAMPLE_DIR = "data-sample";
    public static final String UPLOADS_DIR = "uploads";
    public static final String FRAMES_DIR = "uploads/frames";
    public static final String CERT_DIR = "certificates";
    public static final String FRONTEND_DIR = "frontend";
    public static final String CONFIG_FILE = "config.txt";

    public static final String USERS_FILE = DATA_DIR + "/users.txt";
    public static final String MEDIA_FILE = DATA_DIR + "/media.txt";
    public static final String REPORTS_FILE = DATA_DIR + "/reports.txt";
    public static final String SCORES_FILE = DATA_DIR + "/challenge_scores.txt";
    public static final String ANSWERS_FILE = DATA_DIR + "/challenge_answers.txt";

    public static final long MAX_IMAGE_BYTES = 10L * 1024 * 1024;
    public static final long MAX_VIDEO_BYTES = 50L * 1024 * 1024;
    /* Hard limit for any request body: a 50 MB video plus headroom for the request itself. */
    public static final int MAX_BODY_BYTES = 60 * 1024 * 1024;
    public static final int VIDEO_FRAME_COUNT = 5;

    /**
     * Reads one KEY=value line from config.txt (used for the AI API key, URL and model).
     * Properties is not used on purpose because it is a Hashtable (a Collection).
     * Returns null when the file or the key does not exist.
     */
    public static String getConfigValue(String key) {
        if (new java.io.File(CONFIG_FILE).exists()) {
            String fromFile = readFromFile(key);
            if (fromFile != null && fromFile.length() > 0) {
                return fromFile;
            }
        }
        /* On a server there is no config.txt: use an environment variable with the same name. */
        String fromEnv = System.getenv(key);
        if (fromEnv != null && fromEnv.trim().length() > 0) {
            return fromEnv.trim();
        }
        return null;
    }

    private static int readPort() {
        String value = System.getenv("PORT");
        if (value != null) {
            try {
                return Integer.parseInt(value.trim());
            } catch (NumberFormatException e) {
                System.err.println("Invalid PORT value, using 8080");
            }
        }
        return 8080;
    }

    private static String readFromFile(String key) {
        try {
            String[] lines = TextFile.readLines(CONFIG_FILE);
            for (int i = 0; i < lines.length; i++) {
                String line = lines[i].trim();
                if (line.length() == 0 || line.startsWith("#")) {
                    continue;
                }
                String[] parts = line.split("=", 2);
                if (parts.length == 2 && parts[0].trim().equals(key)) {
                    return parts[1].trim();
                }
            }
        } catch (IOException e) {
            System.err.println("Could not read " + CONFIG_FILE + ": " + e.getMessage());
        }
        return null;
    }
}
