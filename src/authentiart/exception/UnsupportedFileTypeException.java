package authentiart.exception;

/* Thrown by MediaManager.upload() when the file is not JPG, JPEG, PNG or MP4, is empty,
 * or its content does not match its extension. Caught in MediaRoutes, which answers HTTP 400
 * through HttpUtil.sendError(); the upload page shows the message. */
public class UnsupportedFileTypeException extends AuthentiArtException {
    public UnsupportedFileTypeException(String message) {
        super(message);
    }
}
