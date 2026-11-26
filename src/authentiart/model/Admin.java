package authentiart.model;

/** Owner: B. A user who reviews disputed works and manages the challenge pool. */
public class Admin extends User {

    public Admin(String id, String username, String passwordHash, String registeredDate) {
        super(id, username, passwordHash, registeredDate);
    }

    @Override
    public String getRole() {
        return "ADMIN";
    }

    @Override
    public String getHomePage() {
        return "admin.html";
    }

    @Override
    public boolean canUpload() {
        return false;
    }

    @Override
    public String getPermissionSummary() {
        return "Review disputed works, add known-source works to the challenge and view platform statistics.";
    }
}
