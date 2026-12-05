package authentiart.manager;

import authentiart.exception.AlreadyAnsweredException;
import authentiart.exception.InvalidInputException;
import authentiart.model.AnswerResult;
import authentiart.model.ChallengeRecord;
import authentiart.model.MediaItem;
import authentiart.model.DetectionResult;
import authentiart.util.AppConfig;
import authentiart.util.TextFile;
import java.io.IOException;
import java.util.Random;

/**
 * Owner: D. The Human vs AI challenge: questions, scoring, streaks and the leaderboard.
 * SKELETON: signatures are frozen (docs/TEAM_GUIDE.md section 6). See docs/guides/D-challenge.md.
 */
public class ChallengeManager {
    private final MediaManager mediaManager;

    private ChallengeRecord[] records = new ChallengeRecord[20];
    private int recordCount = 0;

    private String[] answerLines = new String[200];   // lines of challenge_answers.txt
    private int answerCount = 0;
    private static final int POINTS_BASE = 10;
    private static final int POINTS_PER_STREAK = 2;
    private final Random random = new Random();

    public ChallengeManager(MediaManager mediaManager) {
        this.mediaManager = mediaManager;
    }

    /** Returns null if no question is available for this user. */
    public MediaItem nextQuestion(String userId) {
        MediaItem[] pool = mediaManager.getChallengePool();
        MediaItem[] eligible = new MediaItem[pool.length];
        int eligibleCount = 0;

        for (int i = 0; i < pool.length; i++) {
            MediaItem item = pool[i];
            boolean answered = false;
            String searchText = userId + "|" + item.getId() + "|";
            for (int j = 0; j < answerCount; j++) {
                if (answerLines[j].startsWith(searchText)) {
                    answered = true;
                }
            }
            if (!item.getCreatorId().equals(userId) && !answered) {
                eligible[eligibleCount] = item;
                eligibleCount = eligibleCount + 1;
            }
        }

        if (eligibleCount == 0) {
        return null;   
    }
        int randomIndex = random.nextInt(eligibleCount);
        return eligible[randomIndex];
    }

    /** True when this user already answered this work in the Challenge. */
    public boolean hasAnswered(String userId, String mediaId) {
        String searchText = userId + "|" + mediaId + "|";
        for (int j = 0; j < answerCount; j++) {
            if (answerLines[j].startsWith(searchText)) {
                return true;
            }
        }
        return false;
    }

    public AnswerResult submitAnswer(String userId, String mediaId, String guess)
            throws AlreadyAnsweredException, InvalidInputException {
       if (guess == null) {
            throw new InvalidInputException("Please answer Human-made or AI-generated.");
        }
        if (!guess.equals("HUMAN") && !guess.equals("AI")) {
            throw new InvalidInputException("Please answer Human-made or AI-generated.");
        }

        MediaItem item = mediaManager.getById(mediaId);
        if (item == null) {
            throw new InvalidInputException("This work is not available as a challenge question.");
        }

        boolean inPool = false;
        String label = item.getFinalLabel();
        if (item.getStatus().equals("VERIFIED")) {
            if (label.equals("HUMAN") || label.equals("AI")) {
                inPool = true;
            }
        }
        if (!inPool) {
            throw new InvalidInputException("This work is not available as a challenge question.");
        }

        if (item.getCreatorId().equals(userId)) {
            throw new InvalidInputException("This work is not available as a challenge question.");
        }

        boolean answered = false;
        String searchText = userId + "|" + mediaId + "|";
        for (int j = 0; j < answerCount; j++) {
            if (answerLines[j].startsWith(searchText)) {
                answered = true;
            }
        }
        if (answered) {
            throw new AlreadyAnsweredException("You have already answered this work.");
        }

        String truth = item.getFinalLabel();
        String detected = item.getDetectedLabel();
        int confidence = item.getConfidence();

        boolean correct = guess.equals(truth);
        boolean aiCorrect = false;
        if (detected.equals("LIKELY_HUMAN") && truth.equals("HUMAN")) {
            aiCorrect = true;
        }
        if (detected.equals("LIKELY_AI") && truth.equals("AI")) {
            aiCorrect = true;
        }

        ChallengeRecord rec = null;
        for (int i = 0; i < recordCount; i++) {
            if (records[i].getUserId().equals(userId)) {
                rec = records[i];
            }
        }
        if (rec == null) {
            rec = new ChallengeRecord(userId);
            if (recordCount == records.length) {
                ChallengeRecord[] bigger = new ChallengeRecord[records.length * 2];
                for (int i = 0; i < recordCount; i++) {
                    bigger[i] = records[i];
                }
                records = bigger;
            }
            records[recordCount] = rec;
            recordCount = recordCount + 1;
        }

        int points = 0;
        if (correct) {
            rec.setCurrentStreak(rec.getCurrentStreak() + 1);
            points = POINTS_BASE + POINTS_PER_STREAK * (rec.getCurrentStreak() - 1);
            rec.setCorrect(rec.getCorrect() + 1);
        } else {
            rec.setCurrentStreak(0);
        }

        if (rec.getCurrentStreak() > rec.getBestStreak()) {
            rec.setBestStreak(rec.getCurrentStreak());
        }
        rec.setAnswered(rec.getAnswered() + 1);
        if (aiCorrect) {
            rec.setAiCorrect(rec.getAiCorrect() + 1);
        }
        rec.setTotalScore(rec.getTotalScore() + points);

        String line = userId + "|" + mediaId + "|" + guess + "|" + correct + "|" + aiCorrect + "|" + TextFile.nowTimestamp();
        if (answerCount == answerLines.length) {
            String[] bigger = new String[answerLines.length * 2];
            for (int i = 0; i < answerCount; i++) {
                bigger[i] = answerLines[i];
            }
            answerLines = bigger;
        }
        answerLines[answerCount] = line;
        answerCount = answerCount + 1;

        mediaManager.recordChallengeResult(mediaId, correct);
        save();

        DetectionResult report = mediaManager.getReport(mediaId);
        String explanation = "";
        if (report != null) {
            explanation = report.getExplanation();
        }

        return new AnswerResult(correct, aiCorrect, truth, detected, confidence, explanation,
                points, rec.getCurrentStreak(), rec.getTotalScore());
    }

    /** A fresh all-zero record if the user has none yet. */
    public ChallengeRecord getRecord(String userId) {
        ChallengeRecord found = null;
        for (int i = 0; i < recordCount; i++) {
            if (records[i].getUserId().equals(userId)) {
                found = records[i];
            }
        }
        if (found != null) {
            return found;
        }
        return new ChallengeRecord(userId);   
    }

    /** Top users sorted by score with a hand-written sort. */
    public ChallengeRecord[] getLeaderboard(int top) {
        int count = 0;
        for (int i = 0; i < recordCount; i++) {
            if (records[i].getAnswered() > 0) {
                count = count + 1;
            }
        }
        ChallengeRecord[] list = new ChallengeRecord[count];
        int index = 0;
        for (int i = 0; i < recordCount; i++) {
            if (records[i].getAnswered() > 0) {
                list[index] = records[i];
                index = index + 1;
            }
        }

        int length = list.length;
        for (int pass = 0; pass < length - 1; pass++) {
            boolean swapped = false;
            for (int i = 0; i < length - 1 - pass; i++) {
                ChallengeRecord a = list[i + 1];
                ChallengeRecord b = list[i];
                boolean better = false;
                if (a.getTotalScore() != b.getTotalScore()) {
                    better = a.getTotalScore() > b.getTotalScore();
                } else if (a.getBestStreak() != b.getBestStreak()) {
                    better = a.getBestStreak() > b.getBestStreak();
                } else if (a.getAnswered() != b.getAnswered()) {
                    better = a.getAnswered() < b.getAnswered();
                } else {
                    better = a.getUserId().compareTo(b.getUserId()) < 0;
                }
                if (better) {
                    ChallengeRecord temp = list[i];
                    list[i] = list[i + 1];
                    list[i + 1] = temp;
                    swapped = true;
                }
            }
            if (swapped == false) {
                break;
            }
        }

        int size = top;
        if (top > list.length) {
            size = list.length;
        }
        ChallengeRecord[] result = new ChallengeRecord[size];
        for (int i = 0; i < size; i++) {
            result[i] = list[i];
        }
        return result;
    }

    public int getTotalAnswers() {
        return answerCount;
    }

    public void save() {
        try {
            String[] scoreLines = new String[recordCount];
            for (int i = 0; i < recordCount; i++) {
                scoreLines[i] = records[i].toLine();
            }
            TextFile.writeLines(scoreLines, recordCount, AppConfig.SCORES_FILE);
            TextFile.writeLines(answerLines, answerCount, AppConfig.ANSWERS_FILE);
        } catch (IOException e) {
            System.err.println("Could not save the challenge data: " + e.getMessage());
        }
    }
        
    

    public void load() {
        recordCount = 0;
        answerCount = 0;
        try {
            String[] scoreLines = TextFile.readLines(AppConfig.SCORES_FILE);
            for (int i = 0; i < scoreLines.length; i++) {
                ChallengeRecord record = ChallengeRecord.fromLine(scoreLines[i]);
                if (record == null) {
                    System.err.println("Skipped a damaged line in " + AppConfig.SCORES_FILE + " (line " + (i + 1) + ")");
                } else {
                    if (recordCount == records.length) {
                        ChallengeRecord[] bigger = new ChallengeRecord[records.length * 2];
                        for (int k = 0; k < recordCount; k++) {
                            bigger[k] = records[k];
                        }
                        records = bigger;
                    }
                    records[recordCount] = record;
                    recordCount = recordCount + 1;
                }
            }
            String[] lines = TextFile.readLines(AppConfig.ANSWERS_FILE);
            for (int i = 0; i < lines.length; i++) {
                String oneLine = lines[i];
                String[] parts = oneLine.split("\\|", -1);
                if (parts.length == 6) {
                    if (answerCount == answerLines.length) {
                        String[] bigger = new String[answerLines.length * 2];
                        for (int k = 0; k < answerCount; k++) {
                            bigger[k] = answerLines[k];
                        }
                        answerLines = bigger;
                    }
                    answerLines[answerCount] = oneLine;
                    answerCount = answerCount + 1;
                } else {
                    System.err.println("Skipped a damaged line in " + AppConfig.ANSWERS_FILE + " (line " + (i + 1) + ")");
                }
            }
        } catch (IOException e) {
            System.err.println("Could not read the challenge data: " + e.getMessage());
        }
    }
        
    }

