NCC TACTICAL — MYSQL + NODE.JS INTEGRATION
==========================================

WHAT IS INCLUDED
- server.js: Node.js + Express API and static-file server
- schema.sql: MySQL database and table definitions
- database.js: connects your existing frontend features to the API
- package.json: required Node packages
- .env.example: database configuration template

KEEP YOUR EXISTING FILES
Keep your original index.html, style.css and script.js. Do not replace style.css.
Copy the five files in this folder into the same folder as those three files.

STEP 1 — INSTALL SOFTWARE
1. Install Node.js LTS from https://nodejs.org/
2. Start MySQL using XAMPP (or your MySQL server).
3. Open phpMyAdmin: http://localhost/phpmyadmin

STEP 2 — CREATE THE DATABASE
1. In phpMyAdmin, open the Import tab.
2. Choose schema.sql.
3. Click Import / Go.
4. Confirm that the database ncc_tactical and its tables were created.

If your XAMPP MySQL port is 3307, remember to use 3307 in .env.
If it is 3306, use 3306.

STEP 3 — CONFIGURE THE CONNECTION
1. Make a copy of .env.example and name the copy .env.
2. Open .env and enter your MySQL settings.
Example for XAMPP using port 3307:

PORT=3000
DB_HOST=localhost
DB_PORT=3307
DB_USER=root
DB_PASSWORD=
DB_NAME=ncc_tactical

If your MySQL root account has a password, enter it after DB_PASSWORD=.
Do not share your .env file or database password.

STEP 4 — ADD ONE SCRIPT LINE TO index.html
At the very bottom of index.html, find:

<script src="script.js"></script>

Immediately AFTER it, add:

<script src="database.js"></script>

Keep both script tags in that order and before </body>.

STEP 5 — INSTALL AND RUN
1. Open the project folder in VS Code.
2. Open Terminal > New Terminal.
3. Run:

npm install

Then run:

npm start

You should see:
NCC server running at http://localhost:3000

STEP 6 — OPEN THE PROJECT
Open this address in your browser:
http://localhost:3000

Do not double-click index.html and do not use file://.
The app must be opened through localhost so its API requests reach Node.

STEP 7 — CHECK THE DATABASE CONNECTION
Open:
http://localhost:3000/api/health

Expected response:
{"ok":true,"database":"connected"}

WHAT IS SAVED IN MYSQL
- Attendance: create, view, toggle present/absent, delete
- Cadet records used by the leaderboard
- Camp information and camp applications
- Wing profiles
- Fitness run, pushup and BMI logs

NOTES
- The first server start inserts the sample cadets, camps and default profiles.
- Existing browser localStorage records are not automatically imported into MySQL.
- Your original CSS and visual layout remain in place.
- The current sample camp dates are from the original project and may be in the past.
- This is a project/demo backend. Before real deployment, add authentication and role-based access,
  validate all user input more strictly, and restrict who can edit or delete records.
- Never put MySQL credentials in frontend JavaScript.
