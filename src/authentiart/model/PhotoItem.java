package authentiart.model;

import authentiart.exception.AIServiceException;
import authentiart.manager.AIDetector;

/** Owner: A. An uploaded image (JPG, JPEG or PNG). */
public class PhotoItem extends MediaItem {

    public PhotoItem(String id, String creatorId, String originalName, String storedName,
                     String hash, String declared, String timestamp) {
        super(id, creatorId, originalName, storedName, hash, declared, timestamp);
    }

    @Override
    public String getMediaType() {
        return "PHOTO";
    }

    /** An image is analysed directly. */
    @Override
    public DetectionResult analyze(AIDetector detector, String uploadsDir) throws AIServiceException {
        return detector.analyzeImage(uploadsDir + "/" + storedName);
    }

    @Override
    public String getDisplayInfo() {
        return "Photo \"" + originalName + "\" (" + id + ")";
    }
}
