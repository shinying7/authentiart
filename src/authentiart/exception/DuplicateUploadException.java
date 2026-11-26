package authentiart.exception;

/** Owner: A. Thrown when a file with the same SHA-256 hash has already been uploaded. */
public class DuplicateUploadException extends AuthentiArtException {
    public DuplicateUploadException(String message) {
        super(message);
    }
}
