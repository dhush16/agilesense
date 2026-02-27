import numpy as np
import pickle
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split

class ProjectAI:

    def __init__(self):
        self.model = RandomForestClassifier()
    
    def train_model(self, data):
        X = data[['velocity', 'bugs', 'hours_logged']]
        y = data['delay_flag']  # 0 = on time, 1 = delayed
        
        X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2)

        self.model.fit(X_train, y_train)

        with open("delay_model.pkl", "wb") as f:
            pickle.dump(self.model, f)

        return "Model Trained Successfully"

    def load_model(self):
        with open("delay_model.pkl", "rb") as f:
            self.model = pickle.load(f)

    def predict_delay(self, velocity, bugs, hours_logged):
        input_data = np.array([[velocity, bugs, hours_logged]])
        prediction = self.model.predict(input_data)[0]
        probability = self.model.predict_proba(input_data)[0][1]

        return {
            "delay_prediction": int(prediction),
            "delay_probability": round(float(probability * 100), 2)
        }
