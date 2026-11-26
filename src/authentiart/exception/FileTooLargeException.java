package authentiart.exception;

/* Thrown by MediaManager.upload() for an image over 10 MB or a video over 50 MB, and by
 * HttpUtil.readBody() when a request body exceeds AppConfig.MAX_BODY_BYTES. Caught in the routes,
 * which answer HTTP 400 through HttpUtil.sendError(). */
public class FileTooLargeException extends AuthentiArtException {
    public FileTooLargeException(String message) {
        super(message);
    }
}
