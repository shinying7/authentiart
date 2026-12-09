package authentiart.exception;

/**
 * Owner: C. Thrown when the AI service cannot be used: timeout, bad answer, missing key,
 * or an unreadable file. AIDetector.analyzeImage() catches API failures and falls back to the
 * heuristic result.
 */
public class AIServiceException extends AuthentiArtException {
    public AIServiceException(String message) {
        super(message); 
    }
}
