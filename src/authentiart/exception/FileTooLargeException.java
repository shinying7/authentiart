package authentiart.exception;

/** Owner: A. Thrown when a file or request body is larger than the allowed size. */
public class FileTooLargeException extends AuthentiArtException {
    public FileTooLargeException(String message) {
        super(message);
    }
}
