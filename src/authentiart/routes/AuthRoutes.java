package authentiart.routes;

import authentiart.exception.AuthentiArtException;
import authentiart.manager.MediaManager;
import authentiart.manager.UserManager;
import authentiart.model.User;
import authentiart.util.AuthGuard;
import authentiart.util.HttpUtil;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;

/**
 * Owner: B. Account endpoints: /api/register, /api/login, /api/logout, /api/me.
 */
public class AuthRoutes {
    private final UserManager users;
    private final MediaManager media;   // may be null until the leader passes it in

    public AuthRoutes(UserManager users) {
        this(users, null);
    }

    public AuthRoutes(UserManager users, MediaManager media) {
        this.users = users;
        this.media = media;
    }

    public void register(HttpServer server) {

        // POST /api/register?username=..&password=..&role=CREATOR|VIEWER
        server.createContext("/api/register", ex -> {
            try {
                if (!HttpUtil.isMethod(ex, "POST")) {
                    methodNotAllowed(ex);
                    return;
                }
                String username = HttpUtil.queryParam(ex, "username");
                String password = HttpUtil.queryParam(ex, "password");
                String role = HttpUtil.queryParam(ex, "role");
                User user = users.register(username, password, role);
                HttpUtil.sendJson(ex, 200,
                    "{\"ok\":true,\"userId\":" + HttpUtil.jsonString(user.getId()) + "}");
            } catch (AuthentiArtException e) {
                HttpUtil.sendError(ex, e);
            } catch (Exception e) {
                HttpUtil.sendServerError(ex, e);
            }
        });

        // POST /api/login?username=..&password=..
        server.createContext("/api/login", ex -> {
            try {
                if (!HttpUtil.isMethod(ex, "POST")) {
                    methodNotAllowed(ex);
                    return;
                }
                String username = HttpUtil.queryParam(ex, "username");
                String password = HttpUtil.queryParam(ex, "password");
                String token = users.login(username, password);
                User user = users.getByToken(token);
                HttpUtil.sendJson(ex, 200,
                    "{\"ok\":true,\"token\":" + HttpUtil.jsonString(token)
                    + ",\"userId\":" + HttpUtil.jsonString(user.getId())
                    + ",\"username\":" + HttpUtil.jsonString(user.getUsername())
                    + ",\"role\":" + HttpUtil.jsonString(user.getRole()) + "}");
            } catch (AuthentiArtException e) {
                HttpUtil.sendError(ex, e);
            } catch (Exception e) {
                HttpUtil.sendServerError(ex, e);
            }
        });

        // POST /api/logout  (token in the X-Token header)
        server.createContext("/api/logout", ex -> {
            try {
                if (!HttpUtil.isMethod(ex, "POST")) {
                    methodNotAllowed(ex);
                    return;
                }
                AuthGuard.require(ex, users);          // must be logged in
                String token = HttpUtil.header(ex, "X-Token");
                if (token == null || token.length() == 0) {
                    token = HttpUtil.queryParam(ex, "token");
                }
                users.logout(token);
                HttpUtil.sendJson(ex, 200, "{\"ok\":true}");
            } catch (AuthentiArtException e) {
                HttpUtil.sendError(ex, e);
            } catch (Exception e) {
                HttpUtil.sendServerError(ex, e);
            }
        });

        // GET /api/me  (token in the X-Token header)
        server.createContext("/api/me", ex -> {
            try {
                User user = AuthGuard.require(ex, users);
                int mediaCount = 0;
                int verifiedHuman = 0;
                if (media != null) {
                    mediaCount = media.countByCreator(user.getId());
                    verifiedHuman = media.countVerifiedHumanBy(user.getId());
                }
                boolean hasBadge = media != null && media.hasBadge(user.getId());   // computed live, never stored
                HttpUtil.sendJson(ex, 200,
                    "{\"ok\":true,\"userId\":" + HttpUtil.jsonString(user.getId())
                    + ",\"username\":" + HttpUtil.jsonString(user.getUsername())
                    + ",\"role\":" + HttpUtil.jsonString(user.getRole())
                    + ",\"registeredDate\":" + HttpUtil.jsonString(user.getRegisteredDate())
                    + ",\"mediaCount\":" + mediaCount
                    + ",\"verifiedHumanCount\":" + verifiedHuman
                    + ",\"hasBadge\":" + hasBadge + "}");
            } catch (AuthentiArtException e) {
                HttpUtil.sendError(ex, e);
            } catch (Exception e) {
                HttpUtil.sendServerError(ex, e);
            }
        });
    }

    private static void methodNotAllowed(HttpExchange ex) throws IOException {
        HttpUtil.sendJson(ex, 405,
            "{\"ok\":false,\"error\":\"MethodNotAllowed\",\"message\":\"Wrong request method.\"}");
    }
}