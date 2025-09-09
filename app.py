# app.py
from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
import sqlite3
from datetime import date
import os

app = Flask(__name__, static_folder='.')
CORS(app)

DB = "timetable.db"

SLOTS = [
    {"id": 1, "time": "9:00–11:00",  "activity": "Python 🐍"},
    {"id": 2, "time": "11:00–1:00",  "activity": "Java ☕"},
    {"id": 3, "time": "1:00–2:00",   "activity": "Lunch 🍴"},
    {"id": 4, "time": "2:00–3:00",   "activity": "SQL 🗄️"},
    {"id": 5, "time": "3:00–5:00",   "activity": "DSA Concepts ⚡"},
    {"id": 6, "time": "5:00–5:30",   "activity": "Tea Break ☕"},
    {"id": 7, "time": "5:30–7:30",   "activity": "R Language 📊"},
    {"id": 8, "time": "7:30–9:30",   "activity": "DSA Problems ⚡"},
    {"id": 9, "time": "9:30–10:30",  "activity": "Revision & Notes 📒"},
    {"id":10, "time": "10:30–11:00", "activity": "Wind-down 🌙"}
]

def get_conn():
    conn = sqlite3.connect(DB, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    created = False
    if not os.path.exists(DB):
        created = True
    conn = get_conn()
    c = conn.cursor()
    c.execute("""
    CREATE TABLE IF NOT EXISTS completions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        slot_id INTEGER,
        day TEXT,
        completed INTEGER DEFAULT 0
    )
    """)
    conn.commit()
    # insert today's slots if not present
    today = date.today().isoformat()
    for s in SLOTS:
        cur = c.execute("SELECT id FROM completions WHERE slot_id=? AND day=?", (s["id"], today)).fetchone()
        if cur is None:
            c.execute("INSERT INTO completions (slot_id, day, completed) VALUES (?, ?, ?)", (s["id"], today, 0))
    conn.commit()
    conn.close()
    return created

@app.route("/api/slots", methods=["GET"])
def api_slots():
    today = date.today().isoformat()
    conn = get_conn()
    c = conn.cursor()
    c.execute("SELECT slot_id, completed FROM completions WHERE day=?", (today,))
    db_rows = c.fetchall()
    status_map = {r["slot_id"]: r["completed"] for r in db_rows}
    conn.close()
    out = []
    for s in SLOTS:
        out.append({
            "id": s["id"],
            "time": s["time"],
            "activity": s["activity"],
            "completed": bool(status_map.get(s["id"], 0))
        })
    return jsonify({"date": today, "slots": out})

@app.route("/api/toggle", methods=["POST"])
def api_toggle():
    data = request.get_json() or {}
    slot_id = int(data.get("slot_id", 0))
    today = date.today().isoformat()
    conn = get_conn()
    c = conn.cursor()
    cur = c.execute("SELECT completed FROM completions WHERE slot_id=? AND day=?", (slot_id, today)).fetchone()
    if cur is None:
        return jsonify({"error": "slot not found"}), 404
    new = 0 if cur["completed"] else 1
    c.execute("UPDATE completions SET completed=? WHERE slot_id=? AND day=?", (new, slot_id, today))
    conn.commit()
    conn.close()
    return jsonify({"slot_id": slot_id, "completed": bool(new)})

@app.route("/api/reset", methods=["POST"])
def api_reset():
    today = date.today().isoformat()
    conn = get_conn()
    c = conn.cursor()
    c.execute("UPDATE completions SET completed=0 WHERE day=?", (today,))
    conn.commit()
    conn.close()
    return jsonify({"status":"ok"})

# Serve static files (optional: open index.html via browser)
@app.route("/", defaults={'path': 'index.html'})
@app.route("/<path:path>")
def static_proxy(path):
    # send static files from project root
    return send_from_directory('.', path)

if __name__ == "__main__":
    init_db()
    print("Starting server on http://127.0.0.1:5000")
    app.run(debug=True)
