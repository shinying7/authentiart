package authentiart.model;

/**
 * Owner: C. Result of one AI detection run.
 * label is LIKELY_HUMAN, UNCERTAIN or LIKELY_AI. confidence (0 to 100) says how sure the system is
 * about that label. aiProbability (0 to 100) is the estimated chance that the work is AI-generated.
 */
public class DetectionResult {
    private final String label;
    private final int confidence;
    private final int aiProbability;
    private final int heuristicScore;
    private final int aiScore;
    private final boolean usedFallback;
    private final String explanation;

    public DetectionResult(String label, int confidence, int aiProbability, int heuristicScore,
                           int aiScore, boolean usedFallback, String explanation) {
        this.label = label;
        this.confidence = confidence;
        this.aiProbability = aiProbability;
        this.heuristicScore = heuristicScore;
        this.aiScore = aiScore;
        this.usedFallback = usedFallback;
        this.explanation = explanation;
    }

    public String getLabel() { return label; }
    public int getConfidence() { return confidence; }
    public int getAiProbability() { return aiProbability; }
    public int getHeuristicScore() { return heuristicScore; }
    public int getAiScore() { return aiScore; }
    public boolean isUsedFallback() { return usedFallback; }
    public String getExplanation() { return explanation; }
}
