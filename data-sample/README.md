# Sample data

These files are copied to `data/` (and the images to `uploads/`) the first time the server starts, when `data/` does not exist.

- The images are **plain gradient placeholders**, not real photos or AI images. Their labels exist only so that
  the Gallery, Challenge, Admin review and Lookup can be tested before the real upload flow works.
- Accounts (password in brackets): `admin` (admin123), `aina` creator (password123), `ben` viewer (password123), `chloe` creator (password123).
- `M001` to `M006` are VERIFIED works (3 human, 3 AI) added by the admin. `M007` is DISPUTED and waits for review.
- `ben` has already answered `M001` and `M004` in the challenge.

To start again from the sample data, stop the server and delete the `data/` and `uploads/` folders.
