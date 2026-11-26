package authentiart.model;

/**
 * Owner: D. One user's challenge statistics.
 * challenge_scores.txt line: UserID|TotalScore|CurrentStreak|BestStreak|Answered|Correct|AICorrect
 */
public class ChallengeRecord {
    private final String userId;
    private int totalScore;
    private int currentStreak;
    private int bestStreak;
    private int answered;
    private int correct;
    private int aiCorrect;

    /** A fresh all-zero record. */
    public ChallengeRecord(String userId) {
        this.userId = userId;
    }

    public String getUserId() { return userId; }
    public int getTotalScore() { return totalScore; }
    public int getCurrentStreak() { return currentStreak; }
    public int getBestStreak() { return bestStreak; }
    public int getAnswered() { return answered; }
    public int getCorrect() { return correct; }
    public int getAiCorrect() { return aiCorrect; }

    public void setTotalScore(int totalScore) { this.totalScore = totalScore; }
    public void setCurrentStreak(int currentStreak) { this.currentStreak = currentStreak; }
    public void setBestStreak(int bestStreak) { this.bestStreak = bestStreak; }
    public void setAnswered(int answered) { this.answered = answered; }
    public void setCorrect(int correct) { this.correct = correct; }
    public void setAiCorrect(int aiCorrect) { this.aiCorrect = aiCorrect; }

    public String toLine() {
        return userId + "|" + totalScore + "|" + currentStreak + "|" + bestStreak
                + "|" + answered + "|" + correct + "|" + aiCorrect;
    }

    /** Returns null for a corrupted line. */
    public static ChallengeRecord fromLine(String line) {
        String[] f = line.split("\\|", -1);
        if (f.length != 7) {
            return null;
        }
        try {
            ChallengeRecord record = new ChallengeRecord(f[0]);
            record.totalScore = Integer.parseInt(f[1]);
            record.currentStreak = Integer.parseInt(f[2]);
            record.bestStreak = Integer.parseInt(f[3]);
            record.answered = Integer.parseInt(f[4]);
            record.correct = Integer.parseInt(f[5]);
            record.aiCorrect = Integer.parseInt(f[6]);
            return record;
        } catch (NumberFormatException e) {
            return null;
        }
    }
}
