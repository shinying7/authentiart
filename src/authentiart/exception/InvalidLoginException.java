package authentiart.exception;

/** Owner: B. Thrown when the username or password is wrong at login. */
public class InvalidLoginException extends AuthentiArtException {
    public InvalidLoginException(String message) {
        super(message);
    }
}
