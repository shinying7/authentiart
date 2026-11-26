package authentiart.exception;

/** Owner: B. Thrown when registering with a username that already exists. */
public class DuplicateUsernameException extends AuthentiArtException {
    public DuplicateUsernameException(String message) {
        super(message);
    }
}
