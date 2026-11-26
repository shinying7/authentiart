package authentiart.exception;

/**
 * Owner: A. Thrown inside MediaManager.decide() when the creator's declaration conflicts with
 * the detection result (or the result is UNCERTAIN). MediaManager.upload() catches it, marks the
 * work as DISPUTED and still answers the request successfully.
 */
public class DisputedDeclarationException extends AuthentiArtException {
    public DisputedDeclarationException(String message) {
        super(message);
    }
}
