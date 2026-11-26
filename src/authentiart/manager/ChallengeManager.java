package authentiart.manager;

import authentiart.exception.AlreadyAnsweredException;
import authentiart.exception.InvalidInputException;
import authentiart.model.AnswerResult;
import authentiart.model.ChallengeRecord;
import authentiart.model.MediaItem;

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

    public ChallengeManager(MediaManager mediaManager) {
        this.mediaManager = mediaManager;
    }

    /** Returns null if no question is available for this user. */
    public MediaItem nextQuestion(String userId) {
        return null;   // TODO(D)
    }

    public AnswerResult submitAnswer(String userId, String mediaId, String guess)
            throws AlreadyAnsweredException, InvalidInputException {
        throw new UnsupportedOperationException("TODO(D): submitAnswer");
    }

    /** A fresh all-zero record if the user has none yet. */
    public ChallengeRecord getRecord(String userId) {
        return new ChallengeRecord(userId);   // TODO(D): look the record up first
    }

    /** Top users sorted by score with a hand-written sort. */
    public ChallengeRecord[] getLeaderboard(int top) {
        return new ChallengeRecord[0];   // TODO(D)
    }

    public int getTotalAnswers() {
        return answerCount;
    }

    public void save() {
        // TODO(D): write challenge_scores.txt and challenge_answers.txt
    }

    public void load() {
        // TODO(D): read both files, skip corrupted lines
    }
}
