package authentiart.manager;

import authentiart.exception.AIServiceException;
import authentiart.exception.DisputedDeclarationException;
import authentiart.exception.DuplicateUploadException;
import authentiart.exception.FileTooLargeException;
import authentiart.exception.UnsupportedFileTypeException;
import authentiart.model.DetectionResult;
import authentiart.model.MediaItem;
import authentiart.model.PhotoItem;
import authentiart.model.VideoItem;
import authentiart.util.AppConfig;
import authentiart.util.HashUtil;
import authentiart.util.TextFile;

import java.io.File;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;

/**
 * All uploaded works, stored in a plain array with a counter.
 * SKELETON: loading, saving and the read-only queries already work so that everyone can test against the sample data.
 */
public class MediaManager {
    /* A creator with at least this many VERIFIED human works has the Verified Human Creator badge. */
    public static final int BADGE_THRESHOLD = 7;
    private static final int MAX_FRAME_BYTES = 3 * 1024 * 1024;

    private MediaItem[] items = new MediaItem[20];
    private int itemCount = 0;
    private final AIDetector detector;
    private UserManager users; // only used to show names in messages and certificates

    // Detection reports (reports.txt): reportIds[i] belongs to reports[i].
    private String[] reportIds = new String[20];
    private DetectionResult[] reports = new DetectionResult[20];
    private int reportCount = 0;

    public MediaManager(AIDetector detector) {
        this.detector = detector;
    }

    public void setUserManager(UserManager users) {
        this.users = users;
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

    /** True when this account is a Creator with at least BADGE_THRESHOLD VERIFIED human-made works. */
    public boolean hasBadge(String userId) {
        authentiart.model.User user = users == null ? null : users.getById(userId);
        return user != null && user.getRole().equals("CREATOR")
                && countVerifiedHumanBy(userId) >= BADGE_THRESHOLD;
    }

    /** Works that are VERIFIED with final label HUMAN. A creator with 7 or more has the badge. */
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
            String[] reportLines = new String[reportCount];
            for (int i = 0; i < reportCount; i++) {
                DetectionResult r = reports[i];
                reportLines[i] = reportIds[i] + "|" + r.getHeuristicScore() + "|" + r.getAiScore() + "|"
                        + r.getAiProbability() + "|" + r.isUsedFallback() + "|" + TextFile.clean(r.getExplanation());
            }
            TextFile.writeLines(reportLines, reportCount, AppConfig.REPORTS_FILE);
        } catch (IOException e) {
            System.err.println("Could not save the media files: " + e.getMessage());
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
        reportCount = 0;
        try {
            String[] lines = TextFile.readLines(AppConfig.REPORTS_FILE);
            for (int i = 0; i < lines.length; i++) {
                String[] f = lines[i].split("\\|", 6);
                try {
                    if (f.length != 6 || getById(f[0]) == null) {
                        throw new NumberFormatException();
                    }
                    int heuristic = Integer.parseInt(f[1]);
                    int ai = Integer.parseInt(f[2]);
                    int probability = Integer.parseInt(f[3]);
                    MediaItem item = getById(f[0]);
                    setReport(f[0], new DetectionResult(item.getDetectedLabel(), item.getConfidence(), probability,
                            heuristic, ai, Boolean.parseBoolean(f[4]), f[5]));
                } catch (NumberFormatException e) {
                    System.err.println("Skipping corrupted line " + (i + 1) + " in " + AppConfig.REPORTS_FILE);
                }
            }
        } catch (IOException e) {
            System.err.println("Could not read " + AppConfig.REPORTS_FILE + ": " + e.getMessage());
        }
    }

    /** The stored detection report of a work, or null. */
    public DetectionResult getReport(String mediaId) {
        for (int i = 0; i < reportCount; i++) {
            if (reportIds[i].equals(mediaId)) {
                return reports[i];
            }
        }
        return null;
    }

    private void setReport(String mediaId, DetectionResult result) {
        for (int i = 0; i < reportCount; i++) {
            if (reportIds[i].equals(mediaId)) {
                reports[i] = result;
                return;
            }
        }
        if (reportCount == reports.length) {
            String[] biggerIds = new String[reportCount * 2];
            DetectionResult[] biggerReports = new DetectionResult[reportCount * 2];
            System.arraycopy(reportIds, 0, biggerIds, 0, reportCount);
            System.arraycopy(reports, 0, biggerReports, 0, reportCount);
            reportIds = biggerIds;
            reports = biggerReports;
        }
        reportIds[reportCount] = mediaId;
        reports[reportCount] = result;
        reportCount++;
    }

    // ---------- upload pipeline ----------
    /**
     * Upload pipeline: check type, size and file content, hash and duplicate check, store the file,
     * timestamp, detect (images), decide status, save.
     */
    public MediaItem upload(String creatorId, String originalName, String declared, byte[] data)
            throws UnsupportedFileTypeException, FileTooLargeException, DuplicateUploadException, AIServiceException {
        if (!(declared.equals("HUMAN") || declared.equals("AI") || declared.equals("AI_ASSISTED"))) {
            throw new IllegalArgumentException("declared must be HUMAN, AI or AI_ASSISTED");
        }
        MediaItem item = store(creatorId, originalName, declared, data);
        if (item instanceof PhotoItem) {
            try {
                DetectionResult result = item.analyze(detector, AppConfig.UPLOADS_DIR);
                applyDetection(item, result);
            } catch (AIServiceException e) {
                removeStored(item);
                throw e;
            }
        }
        // A video stays PENDING until its frames arrive and analyzeVideo() runs.
        save();
        return item;
    }

    /** Validates the file, rejects duplicates, writes it to uploads/ and registers the new item. */
    private MediaItem store(String creatorId, String originalName, String declared, byte[] data)
            throws UnsupportedFileTypeException, FileTooLargeException, DuplicateUploadException {
        String name = originalName == null ? "" : originalName;
        name = name.substring(Math.max(name.lastIndexOf('/'), name.lastIndexOf('\\')) + 1);
        name = TextFile.clean(name);
        if (name.length() > 80) {
            name = name.substring(name.length() - 80);
        }
        int dot = name.lastIndexOf('.');
        String ext = dot < 0 ? "" : name.substring(dot + 1).toLowerCase();
        boolean isPhoto = ext.equals("jpg") || ext.equals("jpeg") || ext.equals("png");
        boolean isVideo = ext.equals("mp4");
        if (!isPhoto && !isVideo) {
            throw new UnsupportedFileTypeException("Only JPG, JPEG, PNG and MP4 files are accepted.");
        }
        if (data == null || data.length == 0) {
            throw new UnsupportedFileTypeException("The file is empty.");
        }
        if (isPhoto && data.length > AppConfig.MAX_IMAGE_BYTES) {
            throw new FileTooLargeException("Images can be at most 10 MB.");
        }
        if (isVideo && data.length > AppConfig.MAX_VIDEO_BYTES) {
            throw new FileTooLargeException("Videos can be at most 50 MB.");
        }
        if (!contentMatches(data, ext)) {
            throw new UnsupportedFileTypeException("The file content does not match its ." + ext
                    + " extension, so it was not accepted.");
        }
        String hash = HashUtil.sha256Hex(data);
        MediaItem existing = findByHash(hash);
        if (existing != null && existing.getCreatorId().equals(creatorId)
                && existing.getMediaType().equals("VIDEO") && existing.getStatus().equals("PENDING")) {
            // The same creator's earlier upload never finished (its frames never arrived): replace it.
            removeStored(existing);
            existing = null;
        }
        if (existing != null) {
            String by = users == null ? "another user" : users.getUsername(existing.getCreatorId());
            throw new DuplicateUploadException("This exact file was already registered by " + by + " on "
                    + existing.getTimestamp().replace('T', ' ') + " (record " + existing.getId() + ").");
        }
        String id = nextId();
        String storedName = id + "." + (ext.equals("jpeg") ? "jpg" : ext);
        try {
            Files.createDirectories(new File(AppConfig.UPLOADS_DIR).toPath());
            Files.write(new File(AppConfig.UPLOADS_DIR, storedName).toPath(), data);
        } catch (IOException e) {
            throw new UnsupportedFileTypeException("The file could not be stored: " + e.getMessage());
        }
        String timestamp = TextFile.nowTimestamp();
        MediaItem item = isPhoto
                ? new PhotoItem(id, creatorId, name, storedName, hash, declared, timestamp)
                : new VideoItem(id, creatorId, name, storedName, hash, declared, timestamp);
        addItem(item);
        return item;
    }

    private void removeStored(MediaItem item) {
        new File(AppConfig.UPLOADS_DIR, item.getStoredName()).delete();
        for (int i = 0; i < AppConfig.VIDEO_FRAME_COUNT; i++) {
            new File(AppConfig.FRAMES_DIR, item.getId() + "_" + i + ".jpg").delete();
        }
        for (int i = 0; i < itemCount; i++) {
            if (items[i] == item) {
                for (int j = i; j < itemCount - 1; j++) {
                    items[j] = items[j + 1];
                }
                itemCount--;
                items[itemCount] = null;
                return;
            }
        }
    }

    /** Checks the first bytes of the file against its extension. */
    private static boolean contentMatches(byte[] d, String ext) {
        if (ext.equals("png")) {
            return d.length > 8 && (d[0] & 0xff) == 0x89 && d[1] == 'P' && d[2] == 'N' && d[3] == 'G';
        }
        if (ext.equals("jpg") || ext.equals("jpeg")) {
            return d.length > 4 && (d[0] & 0xff) == 0xFF && (d[1] & 0xff) == 0xD8 && (d[2] & 0xff) == 0xFF;
        }
        if (ext.equals("mp4")) {
            return d.length > 12 && d[4] == 'f' && d[5] == 't' && d[6] == 'y' && d[7] == 'p';
        }
        return false;
    }

    /** Next id = highest existing number + 1. */
    private String nextId() {
        int highest = 0;
        for (int i = 0; i < itemCount; i++) {
            try {
                int number = Integer.parseInt(items[i].getId().substring(1));
                if (number > highest) {
                    highest = number;
                }
            } catch (NumberFormatException e) {
                // ignore ids that do not follow the M### pattern
            }
        }
        return String.format("M%03d", highest + 1);
    }

    /**
     * Applies the decision table of docs/TEAM_GUIDE.md section 5 to a detection result:
     * VERIFIED with a final label, or DISPUTED when the declaration conflicts with the result.
     */
    private void applyDetection(MediaItem item, DetectionResult result) {
        item.setDetectedLabel(result.getLabel());
        item.setConfidence(result.getConfidence());
        setReport(item.getId(), result);
        try {
            item.setFinalLabel(decide(item.getDeclared(), result.getLabel()));
            item.setStatus("VERIFIED");
        } catch (DisputedDeclarationException e) {
            item.setFinalLabel("NONE");
            item.setStatus("DISPUTED");
        }
    }

    /** Returns the confirmed final label, or throws DisputedDeclarationException. */
    private static String decide(String declared, String detected) throws DisputedDeclarationException {
        if (detected.equals("UNCERTAIN")) {
            throw new DisputedDeclarationException("The detection result is uncertain.");
        }
        if (declared.equals("AI_ASSISTED")) {
            return "AI_ASSISTED";
        }
        if (declared.equals("HUMAN") && detected.equals("LIKELY_HUMAN")) {
            return "HUMAN";
        }
        if (declared.equals("AI") && detected.equals("LIKELY_AI")) {
            return "AI";
        }
        throw new DisputedDeclarationException("The declaration conflicts with the detection result.");
    }

    /** Stores one captured video frame as uploads/frames/<mediaId>_<index>.jpg. */
    public void addFrame(String mediaId, int index, byte[] jpeg) {
        MediaItem item = getById(mediaId);
        if (!(item instanceof VideoItem) || !item.getStatus().equals("PENDING")) {
            throw new IllegalArgumentException("Frames can only be added to a video that is waiting for analysis.");
        }
        if (index < 0 || index >= AppConfig.VIDEO_FRAME_COUNT) {
            throw new IllegalArgumentException("Frame index must be 0 to " + (AppConfig.VIDEO_FRAME_COUNT - 1) + ".");
        }
        if (jpeg == null || jpeg.length < 4 || jpeg.length > MAX_FRAME_BYTES
                || (jpeg[0] & 0xff) != 0xFF || (jpeg[1] & 0xff) != 0xD8) {
            throw new IllegalArgumentException("A frame must be a JPEG image of at most 3 MB.");
        }
        try {
            Files.createDirectories(new File(AppConfig.FRAMES_DIR).toPath());
            Files.write(new File(AppConfig.FRAMES_DIR, mediaId + "_" + index + ".jpg").toPath(), jpeg);
        } catch (IOException e) {
            throw new IllegalArgumentException("The frame could not be stored.");
        }
        VideoItem video = (VideoItem) item;
        if (index + 1 > video.getFrameCount()) {
            video.setFrameCount(index + 1);
        }
    }

    /** Runs detection on the stored frames of a video and decides its status. */
    public MediaItem analyzeVideo(String mediaId) throws AIServiceException {
        MediaItem item = getById(mediaId);
        if (!(item instanceof VideoItem) || !item.getStatus().equals("PENDING")) {
            throw new IllegalArgumentException("This video is not waiting for analysis.");
        }
        VideoItem video = (VideoItem) item;
        int frames = 0;
        while (frames < AppConfig.VIDEO_FRAME_COUNT
                && new File(AppConfig.FRAMES_DIR, mediaId + "_" + frames + ".jpg").exists()) {
            frames++;
        }
        if (frames == 0) {
            throw new AIServiceException("No video frames were received, so the video cannot be analysed.");
        }
        video.setFrameCount(frames);
        DetectionResult result = video.analyze(detector, AppConfig.UPLOADS_DIR);
        applyDetection(video, result);
        save();
        return video;
    }

    /** decision is HUMAN, AI or REJECT. Counters restart so the work gets a fresh challenge history. */
    public void applyReview(String mediaId, String decision) {
        MediaItem item = getById(mediaId);
        if (item == null) {
            throw new IllegalArgumentException("Unknown work " + mediaId);
        }
        if (decision.equals("HUMAN") || decision.equals("AI")) {
            item.setStatus("VERIFIED");
            item.setFinalLabel(decision);
        } else if (decision.equals("REJECT")) {
            item.setStatus("REJECTED");
            item.setFinalLabel("NONE");
        } else {
            throw new IllegalArgumentException("decision must be HUMAN, AI or REJECT");
        }
        item.setTimesShown(0);
        item.setTimesWrong(0);
        save();
    }

    /** Adds a known-source work for the challenge: VERIFIED immediately with the given label. */
    public MediaItem addKnownItem(String adminId, String originalName, String label, byte[] data)
            throws UnsupportedFileTypeException, FileTooLargeException, DuplicateUploadException, AIServiceException {
        if (!(label.equals("HUMAN") || label.equals("AI"))) {
            throw new IllegalArgumentException("label must be HUMAN or AI");
        }
        MediaItem item = store(adminId, originalName, label, data);
        if (item instanceof PhotoItem) {
            try {
                DetectionResult result = item.analyze(detector, AppConfig.UPLOADS_DIR);
                item.setDetectedLabel(result.getLabel());
                item.setConfidence(result.getConfidence());
                setReport(item.getId(), result);
            } catch (AIServiceException e) {
                removeStored(item);
                throw e;
            }
        } else {
            setReport(item.getId(), new DetectionResult("UNCERTAIN", 50, 50, 50, 50, true,
                    "Known-source video added by an administrator; no frame analysis was run."));
        }
        item.setStatus("VERIFIED");
        item.setFinalLabel(label);
        save();
        return item;
    }

    /** timesShown++, timesWrong++ when wrong, and back to DISPUTED when 5+ answers and 70%+ wrong. */
    public void recordChallengeResult(String mediaId, boolean userWasCorrect) {
        MediaItem item = getById(mediaId);
        if (item == null) {
            return;
        }
        item.setTimesShown(item.getTimesShown() + 1);
        if (!userWasCorrect) {
            item.setTimesWrong(item.getTimesWrong() + 1);
        }
        if (item.getTimesShown() >= 5 && item.getTimesWrong() * 100 >= 70 * item.getTimesShown()) {
            item.setStatus("DISPUTED");
            item.setFinalLabel("NONE");
        }
        save();
    }

    /** Text of the provenance certificate (also written to certificates/<id>.txt). */
    public String getReportText(String mediaId) {
        MediaItem item = getById(mediaId);
        if (item == null) {
            return "";
        }
        DetectionResult r = getReport(mediaId);
        String creator = users == null ? item.getCreatorId() : users.getUsername(item.getCreatorId());
        StringBuilder t = new StringBuilder();
        t.append("AUTHENTIART PROVENANCE CERTIFICATE\n");
        t.append("==================================\n");
        t.append("Record ID:        ").append(item.getId()).append('\n');
        t.append("File name:        ").append(item.getOriginalName()).append('\n');
        t.append("File type:        ").append(item.getMediaType()).append('\n');
        t.append("Registered by:    ").append(creator).append('\n');
        t.append("Registered at:    ").append(item.getTimestamp().replace('T', ' ')).append(" (system time)\n");
        t.append("SHA-256:          ").append(item.getHash()).append('\n');
        t.append("Declared by creator: ").append(item.getDeclared()).append('\n');
        t.append("AI detection:     ").append(item.getDetectedLabel()).append(", confidence ")
                .append(item.getConfidence()).append(" percent (an estimate)\n");
        if (r != null) {
            t.append("Detection notes:  ").append(r.getExplanation()).append('\n');
            if (r.isUsedFallback()) {
                t.append("                  The AI service was unavailable; heuristic analysis only.\n");
            }
        }
        t.append("Review status:    ").append(item.getStatus()).append('\n');
        t.append("Confirmed class:  ").append(item.getFinalLabel()).append('\n');
        t.append('\n');
        t.append("Disclaimer: AI detection results are estimates and do not prove how a file was made.\n");
        t.append("The registered time shows when the file reached AuthentiArt, not when it was created.\n");
        t.append("A matching SHA-256 only proves the file is byte-for-byte identical.\n");
        String text = t.toString();
        try {
            Files.createDirectories(new File(AppConfig.CERT_DIR).toPath());
            Files.write(new File(AppConfig.CERT_DIR, mediaId + ".txt").toPath(), text.getBytes(StandardCharsets.UTF_8));
        } catch (IOException e) {
            System.err.println("Could not write the certificate file: " + e.getMessage());
        }
        return text;
    }
}
