package authentiart.exception;

/** Owner: B. Thrown when a request has no valid login token or the user's role is not allowed. */
public class UnauthorizedException extends AuthentiArtException {
    public UnauthorizedException(String message) {
        super(message, 401);
    }
}
