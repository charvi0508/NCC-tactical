require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mysql = require("mysql2/promise");
const path = require("path");

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "ncc_tactical",
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true
});

const validWings = ["army", "navy", "air"];
const defaults = {
  army: {
    name: "Col. Rajeshwar Singh", rank: "Commanding Officer",
    unit: "NCC HQ Directorate, New Delhi", email: "co.command@ncc.gov.in",
    regNo: "DIR/NCC/CMD/2021/001", joined: 2021
  },
  navy: {
    name: "Col. Rajeshwar Singh", rank: "Commanding Officer",
    unit: "NCC HQ Directorate, New Delhi", email: "co.command@ncc.gov.in",
    regNo: "DIR/NCC/CMD/2021/001", joined: 2021
  },
  air: {
    name: "Col. Rajeshwar Singh", rank: "Commanding Officer",
    unit: "NCC HQ Directorate, New Delhi", email: "co.command@ncc.gov.in",
    regNo: "DIR/NCC/CMD/2021/001", joined: 2021
  }
};

const cadetSeed = {
  army: [
    ["CDT Arjun Sharma","Senior Under Officer",2450,91,"gold"],
    ["CDT Priya Menon","Senior Under Officer",2840,96,"gold"],
    ["CDT Rahul Verma","Under Officer",2100,88,"silver"],
    ["CDT Anika Singh","Sergeant",1980,85,"silver"],
    ["CDT Vikram Rao","Corporal",1640,79,"bronze"],
    ["CDT Neha Gupta","Lance Corporal",1420,82,"bronze"],
    ["CDT Suresh Pillai","Cadet",1100,74,"bronze"],
    ["CDT Kavya Nair","Cadet",980,70,"bronze"]
  ],
  navy: [
    ["CDT Anjali Iyer","Senior Under Officer",2710,94,"gold"],
    ["CDT Rohan Das","Under Officer",2350,90,"gold"],
    ["CDT Meera Patel","Sergeant",1900,87,"silver"],
    ["CDT Aryan Shah","Corporal",1650,83,"silver"],
    ["CDT Divya Reddy","Lance Corporal",1380,77,"bronze"],
    ["CDT Sanjay Tiwari","Cadet",1050,72,"bronze"]
  ],
  air: [
    ["CDT Shreya Bose","Senior Under Officer",2990,97,"gold"],
    ["CDT Karan Mehta","Under Officer",2560,93,"gold"],
    ["CDT Pooja Chopra","Sergeant",2100,89,"silver"],
    ["CDT Nikhil Kumar","Corporal",1780,85,"silver"],
    ["CDT Ritu Saxena","Lance Corporal",1430,80,"bronze"],
    ["CDT Anand Joshi","Cadet",1080,73,"bronze"]
  ]
};

const campSeed = [
  ["Annual Training Camp","Dehradun, Uttarakhand","2025-03-15","2025-03-22","training",["army"],"B/C Certificate","fa-shield-halved","Intensive week-long infantry training with field exercises."],
  ["National Integration Camp","New Delhi","2025-04-10","2025-04-20","national",["army","navy","air"],"All Cadets","fa-flag","Annual NIC bringing all wings together for national integration."],
  ["Rock Climbing & Trekking","Manali, HP","2025-05-05","2025-05-12","adventure",["army"],"A Certificate","fa-mountain","Adventure camp with rock climbing, rappelling and trekking."],
  ["Naval Seamanship Camp","Mumbai, Maharashtra","2025-03-20","2025-03-28","training",["navy"],"B/C Certificate","fa-anchor","Seamanship, boat pulling and naval navigation training."],
  ["Nausena Boat Sailing","Kochi, Kerala","2025-05-18","2025-05-26","adventure",["navy"],"A Certificate","fa-sailboat","Competitive sailing and sea adventure camp."],
  ["Air Force Familiarization","Agra AFB, UP","2025-04-01","2025-04-08","training",["air"],"B/C Certificate","fa-jet-fighter-up","Air force base visit with gliding and aeromodelling activities."],
  ["Aeromodelling Workshop","Bengaluru, Karnataka","2025-06-10","2025-06-16","training",["air"],"A Certificate","fa-plane","Technical workshop on aircraft models and aviation science."],
  ["Thal Sainik Camp","Delhi Cantonment","2025-11-01","2025-11-15","national",["army","navy","air"],"C Certificate","fa-star","Prestigious national-level competitive camp for top cadets."]
];

async function seedDatabase() {
  for (const wing of validWings) {
    await pool.query("INSERT IGNORE INTO wings (wing_key,label) VALUES (?,?)", [wing, wing.toUpperCase() + " WING"]);
    const [profileRows] = await pool.query("SELECT id FROM profiles WHERE wing_key=?", [wing]);
    if (!profileRows.length) {
      const p = defaults[wing];
      await pool.query(
        `INSERT INTO profiles (wing_key,name,rank_name,unit_name,email,reg_no,joined_year)
         VALUES (?,?,?,?,?,?,?)`,
        [wing,p.name,p.rank,p.unit,p.email,p.regNo,p.joined]
      );
    }
    const [cadetRows] = await pool.query("SELECT id FROM cadets WHERE wing_key=? LIMIT 1", [wing]);
    if (!cadetRows.length) {
      for (const c of cadetSeed[wing]) {
        await pool.query(
          `INSERT INTO cadets (wing_key,name,rank_name,points,attendance_percent,badge)
           VALUES (?,?,?,?,?,?)`, [wing,...c]
        );
      }
    }
  }

  const [campRows] = await pool.query("SELECT id FROM camps LIMIT 1");
  if (!campRows.length) {
    for (const c of campSeed) {
      await pool.query(
        `INSERT INTO camps (title,location,start_date,end_date,camp_type,wing_keys,eligibility,icon,description)
         VALUES (?,?,?,?,?,?,?,?,?)`,
        [c[0],c[1],c[2],c[3],c[4],JSON.stringify(c[5]),c[6],c[7],c[8]]
      );
    }
  }
}

function checkWing(req, res, next) {
  const wing = req.params.wing;
  if (!validWings.includes(wing)) return res.status(400).json({ error: "Invalid wing." });
  next();
}

app.get("/api/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ ok: true, database: "connected" });
  } catch (err) {
    res.status(500).json({ ok: false, error: "Database connection failed." });
  }
});


// GET ALL CADETS
app.get("/api/cadets/:wing", checkWing, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, name, rank_name AS rank, points,
       attendance_percent AS att, badge
       FROM cadets
       WHERE wing_key = ?
       ORDER BY points DESC`,
      [req.params.wing]
    );

    res.json(rows);
  } catch (error) {
    console.error("Load cadets error:", error);
    res.status(500).json({ error: "Could not load cadets." });
  }
});


// ADD NEW CADET
app.post("/api/cadets/:wing", checkWing, async (req, res) => {
  const {
    name,
    rank,
    points = 0,
    att = 0,
    badge = "bronze"
  } = req.body;

  if (typeof name !== "string" || !name.trim() ||
      typeof rank !== "string" || !rank.trim()) {
    return res.status(400).json({
      error: "Cadet name and rank are required."
    });
  }

  if (!Number.isInteger(Number(points)) ||
      Number(points) < 0 ||
      !Number.isFinite(Number(att)) ||
      Number(att) < 0 ||
      Number(att) > 100 ||
      !["gold", "silver", "bronze"].includes(badge)) {
    return res.status(400).json({
      error: "Invalid cadet details."
    });
  }

  try {
    const [result] = await pool.query(
      `INSERT INTO cadets
       (wing_key, name, rank_name, points, attendance_percent, badge)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        req.params.wing,
        name.trim(),
        rank.trim(),
        Number(points),
        Number(att),
        badge
      ]
    );

    res.status(201).json({
      success: true,
      message: "Cadet added successfully.",
      id: result.insertId
    });
  } catch (error) {
    console.error("Add cadet error:", error);
    res.status(500).json({ error: "Could not add cadet." });
  }
});


// EDIT CADET
app.put("/api/cadets/:wing/:id", checkWing, async (req, res) => {
  const { name, rank, points, att, badge } = req.body;
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0 ||
      typeof name !== "string" || !name.trim() ||
      typeof rank !== "string" || !rank.trim() ||
      !Number.isInteger(Number(points)) || Number(points) < 0 ||
      !Number.isFinite(Number(att)) || Number(att) < 0 ||
      Number(att) > 100 ||
      !["gold", "silver", "bronze"].includes(badge)) {
    return res.status(400).json({ error: "Invalid cadet details." });
  }

  try {
    const [result] = await pool.query(
      `UPDATE cadets
       SET name = ?, rank_name = ?, points = ?,
           attendance_percent = ?, badge = ?
       WHERE id = ? AND wing_key = ?`,
      [
        name.trim(),
        rank.trim(),
        Number(points),
        Number(att),
        badge,
        id,
        req.params.wing
      ]
    );

    if (!result.affectedRows) {
      return res.status(404).json({ error: "Cadet not found." });
    }

    res.json({ success: true, message: "Cadet updated successfully." });
  } catch (error) {
    console.error("Edit cadet error:", error);
    res.status(500).json({ error: "Could not update cadet." });
  }
});


// DELETE CADET
app.delete("/api/cadets/:wing/:id", checkWing, async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid cadet ID." });
  }

  try {
    const [result] = await pool.query(
      "DELETE FROM cadets WHERE id = ? AND wing_key = ?",
      [id, req.params.wing]
    );

    if (!result.affectedRows) {
      return res.status(404).json({ error: "Cadet not found." });
    }

    res.json({ success: true, message: "Cadet deleted successfully." });
  } catch (error) {
    console.error("Delete cadet error:", error);
    res.status(500).json({ error: "Could not delete cadet." });
  }
});

// GET ATTENDANCE
app.get("/api/attendance/:wing", checkWing, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, cadet_name AS name, rank_name AS rank,
       DATE_FORMAT(attendance_date, '%Y-%m-%d') AS date, status
       FROM attendance
       WHERE wing_key = ?
       ORDER BY attendance_date DESC, id DESC`,
      [req.params.wing]
    );

    res.json(rows);
  } catch (error) {
    console.error("Load attendance error:", error);
    res.status(500).json({ error: "Could not load attendance." });
  }
});

app.post("/api/attendance/:wing", checkWing, async (req,res) => {
  const {name,rank,date,status} = req.body;
  if (!name || !rank || !date || !["present","absent"].includes(status))
    return res.status(400).json({error:"Name, rank, date and valid status are required."});
  try {
    const [result] = await pool.query(
      `INSERT INTO attendance (wing_key,cadet_name,rank_name,attendance_date,status)
       VALUES (?,?,?,?,?)`, [req.params.wing,name,rank,date,status]
    );
    res.status(201).json({id:result.insertId,name,rank,date,status});
  } catch (e) { res.status(500).json({error:"Could not save attendance."}); }
});

app.patch("/api/attendance/:wing/:id", checkWing, async (req,res) => {
  const {status} = req.body;
  if (!["present","absent"].includes(status)) return res.status(400).json({error:"Invalid status."});
  try {
    const [result] = await pool.query(
      "UPDATE attendance SET status=? WHERE id=? AND wing_key=?",
      [status,req.params.id,req.params.wing]
    );
    if (!result.affectedRows) return res.status(404).json({error:"Attendance record not found."});
    res.json({ok:true});
  } catch (e) { res.status(500).json({error:"Could not update attendance."}); }
});

app.delete("/api/attendance/:wing/:id", checkWing, async (req,res) => {
  try {
    const [result] = await pool.query(
      "DELETE FROM attendance WHERE id=? AND wing_key=?", [req.params.id,req.params.wing]
    );
    if (!result.affectedRows) return res.status(404).json({error:"Attendance record not found."});
    res.json({ok:true});
  } catch (e) { res.status(500).json({error:"Could not delete attendance."}); }
});

app.get("/api/camps/:wing", checkWing, async (req,res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id,title,location,DATE_FORMAT(start_date,'%Y-%m-%d') AS date,
       DATE_FORMAT(end_date,'%Y-%m-%d') AS endDate,camp_type AS type,wing_keys AS wing,
       eligibility AS elig,icon,description AS \`desc\` FROM camps ORDER BY start_date`
    );
    res.json(rows.filter(c => {
      let wings = c.wing;
      if (typeof wings === "string") { try { wings = JSON.parse(wings); } catch (_) { wings = []; } }
      c.wing = wings;
      return wings.includes(req.params.wing);
    }));
  } catch (e) { res.status(500).json({error:"Could not load camps."}); }
});

app.post("/api/camp-applications", async (req,res) => {
  const {campId,wing,name,regNo,reason} = req.body;
  if (!campId || !validWings.includes(wing) || !name || !regNo)
    return res.status(400).json({error:"Camp, wing, cadet name and registration number are required."});
  try {
    const [result] = await pool.query(
      `INSERT INTO camp_applications (camp_id,wing_key,cadet_name,regimental_no,reason)
       VALUES (?,?,?,?,?)`, [campId,wing,name,regNo,reason || ""]
    );
    res.status(201).json({id:result.insertId,message:"Application submitted."});
  } catch (e) { res.status(500).json({error:"Could not submit camp application."}); }
});

app.get("/api/profile/:wing", checkWing, async (req,res) => {
  try {
    const [rows] = await pool.query(
      `SELECT name,rank_name AS rank,unit_name AS unit,email,reg_no AS regNo,joined_year AS joined
       FROM profiles WHERE wing_key=?`, [req.params.wing]
    );
    if (!rows.length) return res.status(404).json({error:"Profile not found."});
    res.json(rows[0]);
  } catch (e) { res.status(500).json({error:"Could not load profile."}); }
});

app.put("/api/profile/:wing", checkWing, async (req,res) => {
  const {name,rank,unit,email,joined,regNo} = req.body;
  if (!name || !rank || !unit || !email || !Number.isInteger(Number(joined)))
    return res.status(400).json({error:"Please provide valid profile details."});
  try {
    await pool.query(
      `UPDATE profiles SET name=?,rank_name=?,unit_name=?,email=?,joined_year=?,reg_no=?
       WHERE wing_key=?`, [name,rank,unit,email,Number(joined),regNo || "",req.params.wing]
    );
    res.json({name,rank,unit,email,joined:Number(joined),regNo:regNo || ""});
  } catch (e) { res.status(500).json({error:"Could not save profile."}); }
});

app.get("/api/fitness/:wing", checkWing, async (req,res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id,log_type AS type,distance_km AS dist,duration_minutes AS time,
       pace,sets_count AS sets,reps_per_set AS reps,total_reps AS total,
       height_cm AS height,weight_kg AS weight,bmi_value AS bmi,bmi_category AS bmiCat,
       DATE_FORMAT(logged_on,'%d/%m/%Y') AS date
       FROM fitness_logs WHERE wing_key=? ORDER BY created_at DESC`, [req.params.wing]
    );
    res.json(rows);
  } catch (e) { res.status(500).json({error:"Could not load fitness logs."}); }
});

app.post("/api/fitness/:wing", checkWing, async (req,res) => {
  const wing = req.params.wing;
  const b = req.body;
  try {
    let result;
    if (b.type === "run") {
      result = await pool.query(
        `INSERT INTO fitness_logs (wing_key,log_type,distance_km,duration_minutes,pace,logged_on)
         VALUES (?,'run',?,?,?,CURDATE())`, [wing,b.dist,b.time,b.pace]
      );
    } else if (b.type === "pushup") {
      result = await pool.query(
        `INSERT INTO fitness_logs (wing_key,log_type,sets_count,reps_per_set,total_reps,logged_on)
         VALUES (?,'pushup',?,?,?,CURDATE())`, [wing,b.sets,b.reps,b.total]
      );
    } else if (b.type === "bmi") {
      result = await pool.query(
        `INSERT INTO fitness_logs (wing_key,log_type,height_cm,weight_kg,bmi_value,bmi_category,logged_on)
         VALUES (?,'bmi',?,?,?,?,CURDATE())`, [wing,b.height,b.weight,b.bmi,b.bmiCat]
      );
    } else return res.status(400).json({error:"Unknown fitness log type."});
    res.status(201).json({id:result[0].insertId});
  } catch (e) { res.status(500).json({error:"Could not save fitness log."}); }
});

app.get("/api/fitness/:wing/latest-bmi", checkWing, async (req,res) => {
  try {
    const [rows] = await pool.query(
      `SELECT height_cm AS height,weight_kg AS weight,bmi_value AS bmi,bmi_category AS bmiCat
       FROM fitness_logs WHERE wing_key=? AND log_type='bmi' ORDER BY created_at DESC LIMIT 1`,
      [req.params.wing]
    );
    res.json(rows[0] || null);
  } catch (e) { res.status(500).json({error:"Could not load BMI result."}); }
});

app.get("/api", (_req,res) => res.json({message:"NCC Tactical API is running."}));

async function start() {
  try {
    await pool.query("SELECT 1");
    await seedDatabase();
    app.listen(PORT, () => console.log(`NCC server running at http://localhost:${PORT}`));
  } catch (err) {
    console.error("Could not start NCC server. Check MySQL settings and import schema.sql first.");
    console.error(err.message);
    process.exit(1);
  }
}
start();
