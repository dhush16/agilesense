from flask import Flask, request, jsonify, render_template
from ml_engine import ProjectAI
from db import get_connection
from models import create_tables

app = Flask(__name__)

ai_engine = ProjectAI()

# Initialize DB
create_tables()

@app.route("/")
def home():
    return render_template("index.html")

# Train Dummy Model
@app.route("/train_dummy_model", methods=["POST"])
def train_dummy_model():
    import pandas as pd
    import numpy as np
    
    # Create dummy sprint data for training
    np.random.seed(42)
    dummy_data = pd.DataFrame({
        'velocity': np.random.randint(5, 30, 100),
        'bugs': np.random.randint(0, 20, 100),
        'hours_logged': np.random.randint(20, 100, 100),
        'delay_flag': np.random.randint(0, 2, 100)
    })
    
    result = ai_engine.train_model(dummy_data)
    ai_engine.load_model()
    return jsonify({"message": result})

# Add Project
@app.route("/add_project", methods=["POST"])
def add_project():
    data = request.json
    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute(
        "INSERT INTO projects (name, budget, deadline) VALUES (?, ?, ?)",
        (data["name"], data["budget"], data["deadline"])
    )

    conn.commit()
    conn.close()

    return jsonify({"message": "Project Added Successfully"})

# Predict Delay
@app.route("/predict_delay", methods=["POST"])
def predict_delay():
    data = request.json

    result = ai_engine.predict_delay(
        velocity=data["velocity"],
        bugs=data["bugs"],
        hours_logged=data["hours_logged"]
    )

    return jsonify(result)

# Risk Score API
@app.route("/risk_score", methods=["POST"])
def risk_score():
    data = request.json

    score = (data["bugs"] * 0.4) + \
            (data["hours_logged"] * 0.3) - \
            (data["velocity"] * 0.3)

    risk_level = "Low"
    if score > 50:
        risk_level = "High"
    elif score > 25:
        risk_level = "Medium"

    return jsonify({
        "risk_score": round(score, 2),
        "risk_level": risk_level
    })

if __name__ == "__main__":
    app.run(debug=True)
