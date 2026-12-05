package authentiart.model;

// stores the result of one ai detection analysis

public class DetectionResult {
    private final String label; // classification
    private final int confidence; // how confident the system is in its classification
    private final int aiProbability; // the probability that the artwork is AI generated
    private final int heuristicScore; // score from checking image metadata and other indicators
    private final int aiScore; // Score returned by the AI detection service
    private final boolean usedFallback; // whether the system had to use its fallback method
    private final String explanation; // reason behind the detection result

    // API works normally = AI API will analyse the image & heuristic detection also checks its metadata (usedFallback = False)
    // API fail = uses heuristic detection (usedFallback = True)

    public DetectionResult(String label, int confidence, int aiProbability, int heuristicScore, int aiScore, boolean usedFallback, String explanation){
        if (!"LIKELY_AI".equals(label) && !"LIKELY_HUMAN".equals(label) && !"UNCERTAIN".equals(label)){
            throw new IllegalArgumentException("Invalid detection label."); // checks whether label is valid before storing
        }

        if (!isValidScore(confidence)|| !isValidScore(aiProbability) || !isValidScore(heuristicScore) || !isValidScore(aiScore)){
            throw new IllegalArgumentException("Scores must be between 0 and 100"); // checking if scores are between 0 and 100
        }
        // store info
        this.label = label;
        this.confidence = confidence;
        this.aiProbability = aiProbability;
        this.heuristicScore = heuristicScore;
        this.aiScore = aiScore;
        this.usedFallback = usedFallback;
        this.explanation = explanation;
    }
    private static boolean isValidScore(int score){
        return score >= 0 && score <= 100;
    }
    public String getLabel(){
        return label;
    }
    public int getConfidence(){
        return confidence;
    }
    public int getAiProbability(){
        return aiProbability;
    }
    public int getHeuristicScore(){
        return heuristicScore;
    }
    public int getAiScore(){
        return aiScore;
    }
    public boolean isUsedFallback(){
        return usedFallback;
    }
    public String getExplanation(){
        return explanation;
    }
}