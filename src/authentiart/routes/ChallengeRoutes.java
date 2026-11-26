package authentiart.routes;

import authentiart.manager.ChallengeManager;
import authentiart.manager.MediaManager;
import authentiart.manager.UserManager;
import authentiart.util.HttpUtil;
import com.sun.net.httpserver.HttpServer;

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
        HttpUtil.stub(server, "/api/challenge/next", "D");
        HttpUtil.stub(server, "/api/challenge/answer", "D");
        HttpUtil.stub(server, "/api/challenge/me", "D");
        HttpUtil.stub(server, "/api/leaderboard", "D");
    }
}
