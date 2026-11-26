package authentiart.model;

import authentiart.exception.AIServiceException;
import authentiart.manager.AIDetector;

/** Owner: A. An uploaded video (MP4). It is analysed through frames captured in the browser. */
public class VideoItem extends MediaItem {
    private int frameCount;

    public VideoItem(String id, String creatorId, String originalName, String storedName,
                     String hash, String declared, String timestamp) {
        super(id, creatorId, originalName, storedName, hash, declared, timestamp);
        this.frameCount = 0;
    }

    public int getFrameCount() {
        return frameCount;
    }

    public void setFrameCount(int frameCount) {
        this.frameCount = frameCount;
    }

    @Override
    public String getMediaType() {
        return "VIDEO";
    }

    /** A video is analysed frame by frame: uploads/frames/<id>_<index>.jpg */
    @Override
    public DetectionResult analyze(AIDetector detector, String uploadsDir) throws AIServiceException {
        String[] framePaths = new String[frameCount];
        for (int i = 0; i < frameCount; i++) {
            framePaths[i] = uploadsDir + "/frames/" + id + "_" + i + ".jpg";
        }
        return detector.analyzeFrames(framePaths, frameCount);
    }

    @Override
    public String getDisplayInfo() {
        return "Video \"" + originalName + "\" (" + id + ")";
    }
}
