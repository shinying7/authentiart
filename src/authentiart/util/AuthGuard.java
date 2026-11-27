package authentiart.util;

import authentiart.exception.UnauthorizedException;
import authentiart.manager.UserManager;
import authentiart.model.User;
import com.sun.net.httpserver.HttpExchange;

/**
 * Owner: B. Every protected route calls AuthGuard.require(...) as its first line.
 * Token comes from the X-Token header, or from ?token= (needed for <img> and <video> tags).
 */
public class AuthGuard {

    /**
     * Returns the logged-in user. With no roles given, any logged-in user is accepted.
     * Throws UnauthorizedException when there is no valid token or the role is not allowed.
     */
    public static User require(HttpExchange ex, UserManager users, String... roles)
            throws UnauthorizedException {
        String token = HttpUtil.header(ex, "X-Token");
        if (token == null || token.length() == 0) {
            token = HttpUtil.queryParam(ex, "token");
        }
        if (token == null || token.length() == 0) {
            throw new UnauthorizedException("Please log in first.");
        }
        User user = users.getByToken(token);
        if (roles.length == 0) {
            return user;
        }
        for (int i = 0; i < roles.length; i++) {
            if (roles[i].equals(user.getRole())) {
                return user;
            }
        }
        throw new UnauthorizedException("Your account is not allowed to do this.", 403);
    }
}
