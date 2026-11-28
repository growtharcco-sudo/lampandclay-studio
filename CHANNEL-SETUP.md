# Lamp & Clay — channel setup (do this once, about 20 minutes)
Branding files are in the `brand/` folder:
- `logo-800.png`: the clay lantern with a cross, for the YouTube profile picture
- `logo-instagram-1080.png`: the same logo for Instagram and Facebook
- `youtube-banner-2560x1440.jpg`: the night-sky banner with Lumi and the lantern. The text and Lumi sit inside the area every device shows.

You create the accounts yourself: Claude must not create accounts or type passwords for you.

## 1. YouTube (main platform)
1. Go to youtube.com and sign in with the Google account you want to use.
2. Profile picture → **Create a channel**. Choose "use a custom name" (this creates a brand channel, which you can later share with helpers without sharing your password).
3. **Name (display name):** `Lamp & Clay · Bible Stories`. You can change this later without losing anything; the handle stays fixed.
4. **Handle:** `@LampAndClay` (done, 28 Nov 2026).
5. **YouTube Studio → Customization:**
   - Picture: `brand/logo-800.png`
   - Banner: `brand/youtube-banner-2560x1440.jpg`
   - Description:
     > Bible stories, told in clay 🕯️ Wisdom for every family, everywhere ✝️
6. **YouTube Studio → Settings → Upload defaults:**
   - Audience: **"No, it's not made for kids"**
   - Category: Education
   - Language: English
7. **Settings → Channel → Advanced:**
   - Country: India
   - Audience: "No, set this channel as not made for kids"
8. **Verify the channel with your phone number** (Settings → Channel → Feature eligibility). This unlocks custom thumbnails and videos longer than 15 minutes.

## 2. Instagram
1. Account created: **`@thelampandclay`** (`@lampandclay` was taken) and switch it to a **Professional → Creator** account. Set the profile **Name** field to `Lamp & Clay · Bible Stories` (this field is searchable on Instagram).
2. Use the same picture and bio.
3. Connect it to the Facebook Page (step 3). This lets you schedule posts to both from one place.

## 3. Facebook
1. Create a **Page** named `Lamp & Clay · Bible Stories`, category "Education" or "Religious organization".
2. Use the same picture and description. The cover photo can be the banner.

## 4. Posting (until automation is set up)
- **YouTube:** YouTube Studio → Create → Upload. Copy the title, description and settings from the video's `UPLOAD.md`, then pick **Schedule** with the date and **6:30 PM IST**.
- **Instagram + Facebook:** **Meta Business Suite** (business.facebook.com) → Planner → Create reel. Add the caption from `UPLOAD.md`, switch on the AI label, and schedule for **8:00–8:30 PM IST**.
- **Only upload videos the reviewer approved:**
  ```
  python3 tools/review_reel.py verify videos/<folder>
  ```
  It must print **GREEN**.

---
# Automation plan (fastest safe route)
**Recommended: "batch week".** Once a week:
1. Claude drafts 7 scripts and fact sheets. **You approve them in one go** (about 10 minutes).
2. Claude builds, checks and renders all 7, and the independent reviewer must give each one a GREEN flag.
3. **You schedule all 7 at once** in YouTube Studio and Meta Business Suite (about 15–20 minutes). Both tools are free and official.

Result: about 30 minutes of your time per week, and 7 videos go out automatically at the right times.

**Why not fully automatic uploads yet?**
- YouTube's upload API needs a Google Cloud project with sign-in keys. Uploads from a new, unverified project are **forced to "private"** until Google audits the project, which can take weeks.
- Instagram's publishing API needs a business account and an app review.

We can apply for both once the channel is running. Until then, native scheduling is faster and carries no risk to the account.
