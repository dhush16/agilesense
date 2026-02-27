from db import get_connection

def create_tables():
    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS projects (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name VARCHAR(255),
        budget FLOAT,
        deadline DATE
    )
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS sprint_data (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        project_id INTEGER,
        velocity FLOAT,
        bugs INTEGER,
        hours_logged FLOAT,
        FOREIGN KEY (project_id) REFERENCES projects(id)
    )
    """)

    conn.commit()
    conn.close()
