# Mitsumi Sales Dashboard — Product Walkthrough

---

## What is this app?

The Mitsumi Sales Dashboard replaces the Sales_Reporting_Template.xlsx spreadsheet. Every sales rep logs their daily activity in one place, manages their deals, and submits a weekly summary. The admin gets a live view of the whole team's performance without chasing anyone for updates.

There are two types of users: **Sales Reps** and **Admins**.

---

## Getting Started

### Logging In

Go to the app URL and enter your email and password.

- If it's your first time, the admin will have set a temporary password for you. You'll be asked to create a new one before you can do anything else.
- Forgot your password? Click **Forgot password** on the login page and a reset link will be sent to your email.

---

## For Sales Reps

Once you log in you land on your **personal dashboard** — a summary of how you're tracking this month.

---

### Your Dashboard

At a glance you'll see:
- How many calls, meetings, and how much revenue you've logged this month
- Your progress toward your monthly targets (shown as progress bars)
- The total weighted value of your active pipeline deals
- A 7-day activity chart so you can spot your own trends

---

### Daily Log

This is where you record what you did each day.

**How to log a day:**
1. Click **Daily Log** in the sidebar
2. You'll see a calendar — days you've already logged show as filled in, empty days are blank
3. Click any date to open that day's log
4. Fill in:
   - Calls made
   - Meetings held
   - New leads generated
   - Proposals sent
   - Deals closed (count + revenue in KSh)
5. Optionally add any **blockers** (things stopping you from hitting your targets) and your **priorities for tomorrow**
6. Hit **Save**

> If you fill in the blockers field, the admin is automatically notified by email.

You can go back and edit any previous day's log at any time.

---

### Pipeline

This is your list of active deals — every potential sale you're working on.

**Adding a deal:**
1. Click **Pipeline** in the sidebar
2. Click **Add Deal**
3. Fill in the account name, contact person, deal value (KSh), expected close date, and current stage
4. Hit **Save**

**Deal stages** (in order):
Lead → Qualified → Proposal Sent → Negotiation → Closed Won / Closed Lost

**Updating a deal:**
- Click any deal in the list to edit it
- Move it to the next stage as it progresses
- Add notes or next steps so nothing falls through the cracks

The pipeline page shows you the total **weighted value** of all your active deals — this is a forecast that accounts for how likely each deal is to close based on its stage.

---

### Weekly Summary

At the end of each week (Friday) you submit a short summary.

1. Click **Weekly Summary** in the sidebar
2. Your activity numbers for the week are already pulled in automatically
3. Fill in:
   - **Wins** — what went well this week
   - **Losses** — what didn't go to plan
   - **Next week forecast** — how much revenue you expect to close (KSh)
   - **Forecast context** — a sentence or two explaining the forecast
   - **Support needed** — anything you need from management
4. Click **Submit**

> You'll also get a reminder email on weekday afternoons if you haven't logged the day yet.

---

### Stats

Click **Stats** in the sidebar to see a history of all your previous weekly summaries — useful for tracking your progress over time.

---

### Account

Click **Account** to see your monthly targets and to change your password.

---

## For Admins

Admins see the whole team's data in one place.

---

### Admin Dashboard

The main dashboard shows:
- Team totals for the month: calls, meetings, revenue, pipeline value
- Each rep's performance side by side with their targets
- A pipeline funnel showing deals at each stage across the whole team
- Which reps have submitted their weekly summary and who hasn't

---

### Managing Users

Go to **Users** to see all reps on the team.

**Adding a new rep:**
1. Click **New User**
2. Enter their name, email, temporary password, and monthly targets (revenue, calls, meetings)
3. Click **Save** — the rep receives a welcome email with login instructions and is prompted to set a new password on first login

**Editing a rep:** Click on their name to update their targets or role.

**Deactivating a rep:** Use the deactivate button to remove their access without deleting their data.

**Bulk upload:** You can add multiple reps at once by uploading a CSV file. Download the template first to see the required format.

---

### Rep Detail

Click any rep's name to drill into their full history:
- All their daily logs
- Their pipeline deals
- Their weekly summaries
- Performance charts

---

### Entries

A paginated list of every daily log across the whole team — useful for reviewing activity for a specific period.

---

### Pipeline (Admin view)

All active deals across all reps, grouped by stage. Gives a full picture of what's in the company pipeline.

---

### Reports

Export team data to a spreadsheet (CSV) for offline analysis or reporting to management.

You can also export a single rep's data from their profile page.

---

### Email

Send a manual email to one or all reps directly from the app — useful for announcements or reminders.

---

### Automated Emails

The app sends emails automatically — you don't need to do anything:

| When | Who receives it | What it says |
|------|----------------|--------------|
| Weekday afternoons | Any rep who hasn't logged today | Reminder to fill in their daily log |
| Monday mornings | Admin | Last week's team performance digest |
| Any time a rep logs a blocker | Admin | Alert with the rep's name and blocker description |
| New user created | The new rep | Welcome email with login instructions |
| Password reset requested | The user | A secure link to reset their password |

---

## Quick Reference

| I want to… | Go to… |
|------------|--------|
| Log today's activity | Daily Log → click today |
| Add a new deal | Pipeline → Add Deal |
| Update a deal's stage | Pipeline → click the deal |
| Submit my weekly summary | Weekly Summary |
| See my monthly progress | Dashboard |
| Change my password | Account |
| Add a new rep | Users → New User |
| See a rep's full history | Users → click the rep |
| Export data to spreadsheet | Reports |
| Send the team an email | Email |
