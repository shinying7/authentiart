package authentiart.exception;

/** Owner: B. Thrown when user input fails validation (bad username, short password, unknown value). */
public class InvalidInputException extends AuthentiArtException {
    public InvalidInputException(String message) {
        super(message);
    }
}
