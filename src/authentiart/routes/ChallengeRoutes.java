package authentiart.routes;

import authentiart.manager.ChallengeManager;
import authentiart.manager.MediaManager;
import authentiart.manager.UserManager;
import authentiart.util.HttpUtil;
import com.sun.net.httpserver.HttpServer;
import authentiart.exception.AuthentiArtException;
import authentiart.exception.InvalidInputException;
import authentiart.model.AnswerResult;
import authentiart.model.ChallengeRecord;
import authentiart.model.MediaItem;
import authentiart.model.User;
import authentiart.util.AuthGuard;

/**
 * Owner: D. Challenge and leaderboard endpoints.
 * SKELETON: each line answers "501 not implemented". Replace a stub line with
 * server.createContext(path, handler) using the HANDLER PATTERN in HttpUtil. See docs/API.md.
 * Remember: /api/challenge/next must never reveal the answer.
 */
public class ChallengeRoutes {
    private final ChallengeManager challenge;
    private final MediaManager media;
    private final UserManager users;

    public ChallengeRoutes(ChallengeManager challenge, MediaManager media, UserManager users) {
        this.challenge = challenge;
        this.media = media;
        this.users = users;
    }

    public void register(HttpServer server) {
           
        // 1. give the user the next question
        server.createContext("/api/challenge/next", ex -> {
            try {
                User user = AuthGuard.require(ex, users);
                MediaItem item = challenge.nextQuestion(user.getId());
                if (item == null) {
                    HttpUtil.sendJson(ex, 200, "{\"ok\":true,\"empty\":true}");
                } else {
                    // only the id and the type, never the answer
                    String json = "{\"ok\":true,\"empty\":false"
                            + ",\"mediaId\":" + HttpUtil.jsonString(item.getId())
                            + ",\"mediaType\":" + HttpUtil.jsonString(item.getMediaType()) + "}";
                    HttpUtil.sendJson(ex, 200, json);
                }
            } catch (AuthentiArtException e) {
                HttpUtil.sendError(ex, e);
            } catch (Exception e) {
                HttpUtil.sendServerError(ex, e);
            }
        });

        // 2. check the user's answer
        server.createContext("/api/challenge/answer", ex -> {
            try {
                if (!HttpUtil.isMethod(ex, "POST")) {
                    throw new InvalidInputException("Use POST for this request.");
                }
                User user = AuthGuard.require(ex, users);
                String mediaId = HttpUtil.queryParam(ex, "mediaId");
                String guess = HttpUtil.queryParam(ex, "guess");
                AnswerResult r = challenge.submitAnswer(user.getId(), mediaId, guess);
                String json = "{\"ok\":true"
                        + ",\"correct\":" + r.isCorrect()
                        + ",\"aiCorrect\":" + r.isAiCorrect()
                        + ",\"finalLabel\":" + HttpUtil.jsonString(r.getFinalLabel())
                        + ",\"detectedLabel\":" + HttpUtil.jsonString(r.getDetectedLabel())
                        + ",\"confidence\":" + r.getConfidence()
                        + ",\"explanation\":" + HttpUtil.jsonString(r.getExplanation())
                        + ",\"pointsEarned\":" + r.getPointsEarned()
                        + ",\"streak\":" + r.getStreak()
                        + ",\"totalScore\":" + r.getTotalScore() + "}";
                HttpUtil.sendJson(ex, 200, json);
            } catch (AuthentiArtException e) {
                // AlreadyAnsweredException and InvalidInputException are caught here
                HttpUtil.sendError(ex, e);
            } catch (Exception e) {
                HttpUtil.sendServerError(ex, e);
            }
        });

        // 3. the user's own score
        server.createContext("/api/challenge/me", ex -> {
            try {
                User user = AuthGuard.require(ex, users);
                ChallengeRecord r = challenge.getRecord(user.getId());
                String json = "{\"ok\":true"
                        + ",\"totalScore\":" + r.getTotalScore()
                        + ",\"currentStreak\":" + r.getCurrentStreak()
                        + ",\"bestStreak\":" + r.getBestStreak()
                        + ",\"answered\":" + r.getAnswered()
                        + ",\"correct\":" + r.getCorrect()
                        + ",\"aiCorrect\":" + r.getAiCorrect() + "}";
                HttpUtil.sendJson(ex, 200, json);
            } catch (AuthentiArtException e) {
                HttpUtil.sendError(ex, e);
            } catch (Exception e) {
                HttpUtil.sendServerError(ex, e);
            }
        });

        // 4. leaderboard (public, no login needed)
        server.createContext("/api/leaderboard", ex -> {
            try {
                ChallengeRecord[] top = challenge.getLeaderboard(10);
                String json = "{\"ok\":true,\"top\":[";
                for (int i = 0; i < top.length; i++) {
                    ChallengeRecord r = top[i];
                    int accuracy = 0;
                    if (r.getAnswered() > 0) {
                        accuracy = r.getCorrect() * 100 / r.getAnswered();
                    }
                    if (i > 0) {
                        json = json + ",";
                    }
                    json = json + "{\"rank\":" + (i + 1)
                            + ",\"username\":" + HttpUtil.jsonString(users.getUsername(r.getUserId()))
                            + ",\"totalScore\":" + r.getTotalScore()
                            + ",\"bestStreak\":" + r.getBestStreak()
                            + ",\"accuracy\":" + accuracy + "}";
                }

                // Humans vs AI: add up everyone's answers
                ChallengeRecord[] all = challenge.getLeaderboard(1000);
                int correct = 0;
                int aiCorrect = 0;
                int answered = 0;
                for (int i = 0; i < all.length; i++) {
                    correct = correct + all[i].getCorrect();
                    aiCorrect = aiCorrect + all[i].getAiCorrect();
                    answered = answered + all[i].getAnswered();
                }
                int humanAccuracy = 0;
                int aiAccuracy = 0;
                if (answered > 0) {
                    humanAccuracy = correct * 100 / answered;
                    aiAccuracy = aiCorrect * 100 / answered;
                }
                json = json + "],\"humanAccuracy\":" + humanAccuracy
                        + ",\"aiAccuracy\":" + aiAccuracy + "}";
                HttpUtil.sendJson(ex, 200, json);
            } catch (Exception e) {
                HttpUtil.sendServerError(ex, e);
            }
        });
    }
}