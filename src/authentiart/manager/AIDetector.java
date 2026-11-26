package authentiart.manager;

import authentiart.exception.AIServiceException;
import authentiart.model.DetectionResult;

/**
 * Owner: C. AI detection.
 * SKELETON: this is the day-1 fake detector so that A's upload flow can run end to end.
 * It always answers UNCERTAIN. Replace it with the real heuristic + API + combine logic
 * (docs/guides/C-ai-admin.md). Keep the two method signatures unchanged.
 */
public class AIDetector {

    public DetectionResult analyzeImage(String filePath) throws AIServiceException {
        return new DetectionResult("UNCERTAIN", 50, 50, 50, 50, true,
                "Placeholder detector (not implemented yet).");
    }

    public DetectionResult analyzeFrames(String[] framePaths, int frameCount) throws AIServiceException {
        return new DetectionResult("UNCERTAIN", 50, 50, 50, 50, true,
                "Placeholder detector (not implemented yet).");
    }
}
