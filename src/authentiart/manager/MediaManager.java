package authentiart.manager;

import authentiart.exception.AIServiceException;
import authentiart.exception.DuplicateUploadException;
import authentiart.exception.FileTooLargeException;
import authentiart.exception.UnsupportedFileTypeException;
import authentiart.model.MediaItem;
import authentiart.util.AppConfig;
import authentiart.util.TextFile;

import java.io.IOException;

/**
 * Owner: A. All uploaded works, stored in a plain array with a counter.
 * SKELETON: loading, saving and the read-only queries already work so that B, C and D can test
 * against the sample data. The methods marked TODO(A) are for A (see docs/guides/A-leader.md).
 */
public class MediaManager {
    private MediaItem[] items = new MediaItem[20];
    private int itemCount = 0;
    private final AIDetector detector;

    public MediaManager(AIDetector detector) {
        this.detector = detector;
    }

    // ---------- array handling ----------

    private void grow() {
        MediaItem[] bigger = new MediaItem[items.length * 2];
        System.arraycopy(items, 0, bigger, 0, itemCount);
        items = bigger;
    }

    private void addItem(MediaItem item) {
        if (itemCount == items.length) {
            grow();
        }
        items[itemCount++] = item;
    }

    /** Copies the items whose flag is true into a new array of exactly the right length. */
    private MediaItem[] collect(boolean[] match) {
        int count = 0;
        for (int i = 0; i < itemCount; i++) {
            if (match[i]) {
                count++;
            }
        }
        MediaItem[] result = new MediaItem[count];
        int next = 0;
        for (int i = 0; i < itemCount; i++) {
            if (match[i]) {
                result[next++] = items[i];
            }
        }
        return result;
    }

    public int getItemCount() {
        return itemCount;
    }

    // ---------- read-only queries (working) ----------

    /** Returns null if the id does not exist. */
    public MediaItem getById(String id) {
        for (int i = 0; i < itemCount; i++) {
            if (items[i].getId().equals(id)) {
                return items[i];
            }
        }
        return null;
    }

    public MediaItem[] getByCreator(String creatorId) {
        boolean[] match = new boolean[itemCount];
        for (int i = 0; i < itemCount; i++) {
            match[i] = items[i].getCreatorId().equals(creatorId);
        }
        return collect(match);
    }

    public MediaItem[] getByStatus(String status) {
        boolean[] match = new boolean[itemCount];
        for (int i = 0; i < itemCount; i++) {
            match[i] = items[i].getStatus().equals(status);
        }
        return collect(match);
    }

    /** Works shown in the public gallery: status VERIFIED. */
    public MediaItem[] getGallery() {
        return getByStatus("VERIFIED");
    }

    /** Works that can be used as challenge questions: VERIFIED with a final label of HUMAN or AI. */
    public MediaItem[] getChallengePool() {
        boolean[] match = new boolean[itemCount];
        for (int i = 0; i < itemCount; i++) {
            String label = items[i].getFinalLabel();
            match[i] = items[i].getStatus().equals("VERIFIED")
                    && (label.equals("HUMAN") || label.equals("AI"));
        }
        return collect(match);
    }

    public int countByCreator(String creatorId) {
        int count = 0;
        for (int i = 0; i < itemCount; i++) {
            if (items[i].getCreatorId().equals(creatorId)) {
                count++;
            }
        }
        return count;
    }

    /** Works that are VERIFIED with final label HUMAN. A creator with 3 or more has the badge. */
    public int countVerifiedHumanBy(String creatorId) {
        int count = 0;
        for (int i = 0; i < itemCount; i++) {
            if (items[i].getCreatorId().equals(creatorId)
                    && items[i].getStatus().equals("VERIFIED")
                    && items[i].getFinalLabel().equals("HUMAN")) {
                count++;
            }
        }
        return count;
    }

    /** Finds a work with this SHA-256 hash (any status). Returns null if none. */
    public MediaItem findByHash(String hash) {
        for (int i = 0; i < itemCount; i++) {
            if (items[i].getHash().equalsIgnoreCase(hash)) {
                return items[i];
            }
        }
        return null;
    }

    // ---------- file I/O (working) ----------

    public void save() {
        try {
            String[] lines = new String[itemCount];
            for (int i = 0; i < itemCount; i++) {
                lines[i] = items[i].toLine();
            }
            TextFile.writeLines(lines, itemCount, AppConfig.MEDIA_FILE);
        } catch (IOException e) {
            System.err.println("Could not save " + AppConfig.MEDIA_FILE + ": " + e.getMessage());
        }
    }

    public void load() {
        itemCount = 0;
        try {
            String[] lines = TextFile.readLines(AppConfig.MEDIA_FILE);
            for (int i = 0; i < lines.length; i++) {
                MediaItem item = MediaItem.fromLine(lines[i]);
                if (item == null) {
                    System.err.println("Skipping corrupted line " + (i + 1) + " in " + AppConfig.MEDIA_FILE);
                } else {
                    addItem(item);
                }
            }
        } catch (IOException e) {
            System.err.println("Could not read " + AppConfig.MEDIA_FILE + ": " + e.getMessage());
        }
    }

    // ---------- TODO(A) ----------

    /**
     * Upload pipeline: check type and size, hash and duplicate check, store the file, timestamp,
     * detect (images), decide status, save. See docs/guides/A-leader.md section 4.
     */
    public MediaItem upload(String creatorId, String originalName, String declared, byte[] data)
            throws UnsupportedFileTypeException, FileTooLargeException, DuplicateUploadException, AIServiceException {
        throw new UnsupportedOperationException("TODO(A): upload");
    }

    /** Stores one captured video frame as uploads/frames/<mediaId>_<index>.jpg. */
    public void addFrame(String mediaId, int index, byte[] jpeg) {
        throw new UnsupportedOperationException("TODO(A): addFrame");
    }

    /** Runs detection on the stored frames of a video and decides its status. */
    public MediaItem analyzeVideo(String mediaId) throws AIServiceException {
        throw new UnsupportedOperationException("TODO(A): analyzeVideo");
    }

    /** decision is HUMAN, AI or REJECT. */
    public void applyReview(String mediaId, String decision) {
        throw new UnsupportedOperationException("TODO(A): applyReview");
    }

    /** Adds a known-source work for the challenge: VERIFIED immediately with the given label. */
    public MediaItem addKnownItem(String adminId, String originalName, String label, byte[] data)
            throws UnsupportedFileTypeException, FileTooLargeException, DuplicateUploadException, AIServiceException {
        throw new UnsupportedOperationException("TODO(A): addKnownItem");
    }

    /** timesShown++, timesWrong++ when wrong, and back to DISPUTED when 5+ answers and 70%+ wrong. */
    public void recordChallengeResult(String mediaId, boolean userWasCorrect) {
        throw new UnsupportedOperationException("TODO(A): recordChallengeResult");
    }

    /** Text of the provenance certificate (also written to certificates/<id>.txt). */
    public String getReportText(String mediaId) {
        throw new UnsupportedOperationException("TODO(A): getReportText");
    }
}
