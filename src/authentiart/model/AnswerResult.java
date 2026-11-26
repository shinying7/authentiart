package authentiart.model;

/** Owner: D. Everything the frontend needs to reveal the answer after one guess. */
public class AnswerResult {
    private final boolean correct;
    private final boolean aiCorrect;
    private final String finalLabel;
    private final String detectedLabel;
    private final int confidence;
    private final String explanation;
    private final int pointsEarned;
    private final int streak;
    private final int totalScore;

    public AnswerResult(boolean correct, boolean aiCorrect, String finalLabel, String detectedLabel,
                        int confidence, String explanation, int pointsEarned, int streak, int totalScore) {
        this.correct = correct;
        this.aiCorrect = aiCorrect;
        this.finalLabel = finalLabel;
        this.detectedLabel = detectedLabel;
        this.confidence = confidence;
        this.explanation = explanation;
        this.pointsEarned = pointsEarned;
        this.streak = streak;
        this.totalScore = totalScore;
    }

    public boolean isCorrect() { return correct; }
    public boolean isAiCorrect() { return aiCorrect; }
    public String getFinalLabel() { return finalLabel; }
    public String getDetectedLabel() { return detectedLabel; }
    public int getConfidence() { return confidence; }
    public String getExplanation() { return explanation; }
    public int getPointsEarned() { return pointsEarned; }
    public int getStreak() { return streak; }
    public int getTotalScore() { return totalScore; }
}
