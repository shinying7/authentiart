package authentiart.routes;

import authentiart.manager.AdminManager;
import authentiart.manager.UserManager;
import authentiart.util.HttpUtil;
import com.sun.net.httpserver.HttpServer;

/**
 * Owner: C. Admin endpoints. Every handler must start with
 * AuthGuard.require(ex, users, "ADMIN").
 * SKELETON: each line answers "501 not implemented". See docs/API.md.
 */
public class AdminRoutes {
    private final AdminManager admin;
    private final UserManager users;

    public AdminRoutes(AdminManager admin, UserManager users) {
        this.admin = admin;
        this.users = users;
    }

    public void register(HttpServer server) {
        HttpUtil.stub(server, "/api/admin/disputed", "C");
        HttpUtil.stub(server, "/api/admin/review", "C");
        HttpUtil.stub(server, "/api/admin/addknown", "C");
        HttpUtil.stub(server, "/api/admin/stats", "C");
    }
}
