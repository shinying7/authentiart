package authentiart.manager;

import authentiart.exception.AIServiceException;
import authentiart.exception.DuplicateUploadException;
import authentiart.exception.FileTooLargeException;
import authentiart.exception.InvalidInputException;
import authentiart.exception.UnsupportedFileTypeException;
import authentiart.model.MediaItem;

/**
 * Owner: C. Admin actions: review disputed works, add known-source works, platform statistics.
 * SKELETON: signatures are frozen (docs/TEAM_GUIDE.md section 6). See docs/guides/C-ai-admin.md.
 */
public class AdminManager {
    private final MediaManager mediaManager;

    public AdminManager(MediaManager mediaManager) {
        this.mediaManager = mediaManager;
    }

    public MediaItem[] getDisputed() {
        return mediaManager.getByStatus("DISPUTED");
    }

    /** decision is HUMAN, AI or REJECT; anything else throws InvalidInputException. */
    public void review(String mediaId, String decision) throws InvalidInputException {
        throw new UnsupportedOperationException("TODO(C): review");
    }

    public MediaItem addKnown(String adminId, String filename, String label, byte[] data)
            throws UnsupportedFileTypeException, FileTooLargeException, DuplicateUploadException, AIServiceException {
        throw new UnsupportedOperationException("TODO(C): addKnown");
    }

    /** JSON object with the numbers listed for /api/admin/stats in docs/API.md. */
    public String statsJson() {
        throw new UnsupportedOperationException("TODO(C): statsJson");
    }
}
