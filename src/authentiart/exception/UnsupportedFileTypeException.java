package authentiart.exception;

/** Owner: A. Thrown when an uploaded file is not a JPG, JPEG, PNG or MP4 file. */
public class UnsupportedFileTypeException extends AuthentiArtException {
    public UnsupportedFileTypeException(String message) {
        super(message);
    }
}
