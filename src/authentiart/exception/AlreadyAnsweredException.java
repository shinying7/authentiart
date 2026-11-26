package authentiart.exception;

/** Owner: D. Thrown when a user tries to answer a challenge item they already answered. */
public class AlreadyAnsweredException extends AuthentiArtException {
    public AlreadyAnsweredException(String message) {
        super(message);
    }
}
