package authentiart.routes;

import authentiart.manager.UserManager;
import authentiart.util.HttpUtil;
import com.sun.net.httpserver.HttpServer;

/**
 * Owner: B. Account endpoints: /api/register, /api/login, /api/logout, /api/me.
 * SKELETON: each line below answers "501 not implemented". To implement an endpoint, replace its
 * HttpUtil.stub(...) line with server.createContext(path, handler), following the HANDLER PATTERN
 * documented in HttpUtil. Request/response fields are in docs/API.md.
 */
public class AuthRoutes {
    private final UserManager users;

    public AuthRoutes(UserManager users) {
        this.users = users;
    }

    public void register(HttpServer server) {
        HttpUtil.stub(server, "/api/register", "B");
        HttpUtil.stub(server, "/api/login", "B");
        HttpUtil.stub(server, "/api/logout", "B");
        HttpUtil.stub(server, "/api/me", "B");
    }
}
