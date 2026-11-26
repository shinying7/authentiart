package authentiart.util;

import java.io.BufferedReader;
import java.io.BufferedWriter;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

/**
 * Owner: A. Plain-array text file helpers. No Collections are used:
 * the lines are kept in a String[] that grows by copying into a bigger array.
 */
public class TextFile {
    private static final DateTimeFormatter TIMESTAMP_FORMAT =
            DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss");

    /** Reads all non-empty lines. Returns an array of exactly the right length (empty if no file). */
    public static String[] readLines(String path) throws IOException {
        Path file = Paths.get(path);
        if (!Files.exists(file)) {
            return new String[0];
        }
        String[] lines = new String[32];
        int count = 0;
        try (BufferedReader reader = Files.newBufferedReader(file, StandardCharsets.UTF_8)) {
            String line;
            while ((line = reader.readLine()) != null) {
                if (line.trim().length() == 0) {
                    continue;
                }
                if (count == lines.length) {
                    String[] bigger = new String[lines.length * 2];
                    System.arraycopy(lines, 0, bigger, 0, count);
                    lines = bigger;
                }
                lines[count++] = line;
            }
        }
        String[] exact = new String[count];
        System.arraycopy(lines, 0, exact, 0, count);
        return exact;
    }

    /**
     * Writes the first "count" lines of the array. The data goes to a temporary file first and
     * is then renamed, so a crash in the middle of writing never destroys the old data.
     */
    public static void writeLines(String[] lines, int count, String path) throws IOException {
        Path file = Paths.get(path);
        if (file.getParent() != null) {
            Files.createDirectories(file.getParent());
        }
        Path temp = Paths.get(path + ".tmp");
        try (BufferedWriter writer = Files.newBufferedWriter(temp, StandardCharsets.UTF_8)) {
            for (int i = 0; i < count; i++) {
                writer.write(lines[i]);
                writer.newLine();
            }
        }
        Files.move(temp, file, StandardCopyOption.REPLACE_EXISTING);
    }

    /** Replaces the file delimiter and line breaks so user text can never break the file format. */
    public static String clean(String text) {
        if (text == null) {
            return "";
        }
        return text.replace('|', ' ').replace('\r', ' ').replace('\n', ' ').trim();
    }

    /** Current time as yyyy-MM-dd'T'HH:mm:ss (always includes the seconds). */
    public static String nowTimestamp() {
        return LocalDateTime.now().format(TIMESTAMP_FORMAT);
    }

    /** Current date as yyyy-MM-dd. */
    public static String today() {
        return nowTimestamp().substring(0, 10);
    }
}
