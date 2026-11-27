package authentiart.exception;

/** Thrown when a request has no valid login token or the user's role is not allowed. */
public class UnauthorizedException extends AuthentiArtException {
    /** For a logged-in user who is not allowed to see something: use status 403. */
    public UnauthorizedException(String message, int httpStatus) {
        super(message, httpStatus);
    }

    public UnauthorizedException(String message) {
        super(message, 401);
    }
}