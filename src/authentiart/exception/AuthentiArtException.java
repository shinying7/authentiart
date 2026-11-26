package authentiart.exception;

/**
 * Base class of every custom exception in AuthentiArt.
 * It carries the HTTP status that the API should answer with.
 * The class name is sent to the frontend as the "error" field (see docs/API.md).
 */
public class AuthentiArtException extends Exception {
    private final int httpStatus;

    public AuthentiArtException(String message) {
        this(message, 400);
    }

    public AuthentiArtException(String message, int httpStatus) {
        super(message);
        this.httpStatus = httpStatus;
    }

    public int getHttpStatus() {
        return httpStatus;
    }

    /** Short code shown to the frontend, equal to the class name. */
    public String getCode() {
        return getClass().getSimpleName();
    }
}
