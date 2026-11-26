package authentiart.model;

import authentiart.exception.AIServiceException;
import authentiart.manager.AIDetector;
import authentiart.util.TextFile;

/**
 * Owner: A. Abstract parent of every uploaded work (PhotoItem, VideoItem).
 * analyze(), getMediaType() and getDisplayInfo() are overridden in each subclass (polymorphism).
 *
 * media.txt line format (see docs/TEAM_GUIDE.md section 4):
 * TYPE|ID|CreatorID|OriginalName|StoredName|Hash|Declared|DetectedLabel|Confidence|Status|FinalLabel|Timestamp|TimesShown|TimesWrong
 */
public abstract class MediaItem {
    protected String id;
    protected String creatorId;
    protected String originalName;
    protected String storedName;
    protected String hash;
    protected String declared;       // HUMAN, AI, AI_ASSISTED
    protected String detectedLabel;  // LIKELY_HUMAN, UNCERTAIN, LIKELY_AI
    protected int confidence;        // 0 to 100
    protected String status;         // PENDING, VERIFIED, DISPUTED, REJECTED
    protected String finalLabel;     // HUMAN, AI, AI_ASSISTED, NONE
    protected String timestamp;      // yyyy-MM-dd'T'HH:mm:ss, set by the system only
    protected int timesShown;
    protected int timesWrong;

    public MediaItem(String id, String creatorId, String originalName, String storedName,
                     String hash, String declared, String timestamp) {
        this.id = id;
        this.creatorId = creatorId;
        this.originalName = originalName;
        this.storedName = storedName;
        this.hash = hash;
        this.declared = declared;
        this.timestamp = timestamp;
        this.detectedLabel = "UNCERTAIN";
        this.confidence = 0;
        this.status = "PENDING";
        this.finalLabel = "NONE";
        this.timesShown = 0;
        this.timesWrong = 0;
    }

    /** "PHOTO" or "VIDEO". */
    public abstract String getMediaType();

    /** Runs the AI detector on this work (an image, or the captured frames of a video). */
    public abstract DetectionResult analyze(AIDetector detector, String uploadsDir) throws AIServiceException;

    /** Short text description used in logs and in the certificate. */
    public abstract String getDisplayInfo();

    public String getId() { return id; }
    public String getCreatorId() { return creatorId; }
    public String getOriginalName() { return originalName; }
    public String getStoredName() { return storedName; }
    public String getHash() { return hash; }
    public String getDeclared() { return declared; }
    public String getDetectedLabel() { return detectedLabel; }
    public int getConfidence() { return confidence; }
    public String getStatus() { return status; }
    public String getFinalLabel() { return finalLabel; }
    public String getTimestamp() { return timestamp; }
    public int getTimesShown() { return timesShown; }
    public int getTimesWrong() { return timesWrong; }

    public void setDetectedLabel(String detectedLabel) { this.detectedLabel = detectedLabel; }
    public void setConfidence(int confidence) { this.confidence = confidence; }
    public void setStatus(String status) { this.status = status; }
    public void setFinalLabel(String finalLabel) { this.finalLabel = finalLabel; }
    public void setTimesShown(int timesShown) { this.timesShown = timesShown; }
    public void setTimesWrong(int timesWrong) { this.timesWrong = timesWrong; }

    /** One line of media.txt. */
    public String toLine() {
        return getMediaType() + "|" + id + "|" + creatorId + "|" + TextFile.clean(originalName)
                + "|" + storedName + "|" + hash + "|" + declared + "|" + detectedLabel
                + "|" + confidence + "|" + status + "|" + finalLabel + "|" + timestamp
                + "|" + timesShown + "|" + timesWrong;
    }

    /**
     * Rebuilds a PhotoItem or VideoItem from one line of media.txt.
     * Returns null for a corrupted line so the loader can skip it instead of crashing.
     */
    public static MediaItem fromLine(String line) {
        String[] f = line.split("\\|", -1);
        if (f.length != 14) {
            return null;
        }
        try {
            MediaItem item;
            if (f[0].equals("PHOTO")) {
                item = new PhotoItem(f[1], f[2], f[3], f[4], f[5], f[6], f[11]);
            } else if (f[0].equals("VIDEO")) {
                item = new VideoItem(f[1], f[2], f[3], f[4], f[5], f[6], f[11]);
            } else {
                return null;
            }
            item.detectedLabel = f[7];
            item.confidence = Integer.parseInt(f[8]);
            item.status = f[9];
            item.finalLabel = f[10];
            item.timesShown = Integer.parseInt(f[12]);
            item.timesWrong = Integer.parseInt(f[13]);
            return item;
        } catch (NumberFormatException e) {
            return null;
        }
    }
}
