package authentiart.model;

/** Owner: B. A user who uploads and manages works. */
public class Creator extends User {

    public Creator(String id, String username, String passwordHash, String registeredDate) {
        super(id, username, passwordHash, registeredDate);
    }

    @Override
    public String getRole() {
        return "CREATOR";
    }

    @Override
    public String getHomePage() {
        return "upload.html";
    }

    @Override
    public boolean canUpload() {
        return true;
    }

    @Override
    public String getPermissionSummary() {
        return "Upload works, read detection reports, earn the Verified Human Creator badge, "
                + "play the challenge and use Lookup.";
    }
}
