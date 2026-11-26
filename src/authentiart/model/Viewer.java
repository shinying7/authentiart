package authentiart.model;

/** Owner: B. A user who browses the gallery and plays the challenge. */
public class Viewer extends User {

    public Viewer(String id, String username, String passwordHash, String registeredDate) {
        super(id, username, passwordHash, registeredDate);
    }

    @Override
    public String getRole() {
        return "VIEWER";
    }

    @Override
    public String getHomePage() {
        return "gallery.html";
    }

    @Override
    public boolean canUpload() {
        return false;
    }

    @Override
    public String getPermissionSummary() {
        return "Browse the gallery, play the challenge, see the leaderboard and use Lookup.";
    }
}
