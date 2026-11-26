package authentiart.exception;

/* Thrown by MediaManager.upload() when a file with the same SHA-256 hash is already registered.
 * The message names the first uploader and the time. Caught in MediaRoutes, 
 * which answers HTTP 400 through HttpUtil.sendError(); the upload page shows the message. */
public class DuplicateUploadException extends AuthentiArtException {
    public DuplicateUploadException(String message) {
        super(message);
    }
}
