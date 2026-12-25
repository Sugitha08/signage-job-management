import sqlite3

def clear_all_tables():
    conn = sqlite3.connect("signage.db")
    cursor = conn.cursor()

    try:
        cursor.execute("PRAGMA foreign_keys = OFF")

        cursor.execute("""
            SELECT name
            FROM sqlite_master
            WHERE type = 'table'
            AND name NOT LIKE 'sqlite_%'
        """)

        tables = cursor.fetchall()

        for (table_name,) in tables:
            cursor.execute(f'DELETE FROM "{table_name}"')
            print(f"Cleared: {table_name}")

        # Reset auto-increment counters if sqlite_sequence exists
        cursor.execute("""
            SELECT name FROM sqlite_master
            WHERE type = 'table' AND name = 'sqlite_sequence'
        """)

        if cursor.fetchone():
            cursor.execute("DELETE FROM sqlite_sequence")

        conn.commit()
        print("All tables cleared successfully!")

    except Exception as e:
        conn.rollback()
        print(f"Error: {e}")

    finally:
        conn.close()


clear_all_tables()