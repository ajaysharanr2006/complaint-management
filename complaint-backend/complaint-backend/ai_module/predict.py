import os
import joblib
import pandas as pd
import nltk
from nltk.sentiment.vader import SentimentIntensityAnalyzer
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

# Download sentiment model
nltk.download("vader_lexicon")

BASE_DIR = os.path.dirname(__file__)
MODEL_DIR = os.path.join(BASE_DIR, "models")
DATA_PATH = os.path.join(BASE_DIR, "data", "complaints.csv")

# Load trained models
category_model = joblib.load(os.path.join(MODEL_DIR, "category_model.pkl"))
time_model = joblib.load(os.path.join(MODEL_DIR, "time_model.pkl"))

# Load dataset
df = pd.read_csv(DATA_PATH)

# Vectorizer for similarity
vectorizer = TfidfVectorizer(stop_words="english")
tfidf_matrix = vectorizer.fit_transform(df["text"])

sentiment_analyzer = SentimentIntensityAnalyzer()


def analyze_complaint(text):
    text_lower = text.lower()

    # ---------- KEYWORD OVERRIDE (ORDER MATTERS) ----------

    electricity_keywords = [
        "electricity", "electric", "power", "power cut", "power outage",
        "no power", "current", "voltage", "low voltage", "high voltage",
        "transformer", "transformer blast", "transformer failure",
        "substation", "meter", "electric meter",
        "streetlight", "street light", "street lights",
        "streetlight not working", "street lighting",
        "fuse", "short circuit", "line snapped", "wire broken",
        "electric pole", "pole damage", "grid failure"
    ]

    water_keywords = [
        "water", "no water", "water supply", "low water pressure",
        "pipeline", "pipe burst", "leakage", "tap",
        "dirty water", "contaminated water", "drinking water"
    ]

    sanitation_keywords = [
        "garbage", "waste", "solid waste",
        "sewage", "sewer", "drainage", "drain",
        "overflowing drain", "toilet",
        "bad smell", "foul smell","mosquito"
        "waste collection", "sanitation","smell",
    ]

    transport_keywords = [
        "road", "roads", "lane",
        "pothole", "potholes", "road damage",
        "broken road", "road condition",
        "traffic", "traffic jam", "congestion",
        "traffic signal", "signal not working",
        "bus", "bus service", "bus delay",
        "transport", "public transport",
        "accident", "vehicle damage"
    ]

    if any(word in text_lower for word in electricity_keywords):
        category = "Electricity"
    elif any(word in text_lower for word in water_keywords):
        category = "Water"
    elif any(word in text_lower for word in sanitation_keywords):
        category = "Sanitation"
    elif any(word in text_lower for word in transport_keywords):
        category = "Transport"
    else:
        category = category_model.predict([text])[0]

    # ---------- SENTIMENT + PRIORITY ----------

    score = sentiment_analyzer.polarity_scores(text)["compound"]

    if score <= -0.2:
        sentiment = "Negative"
        priority = "High"
    elif score < 0.2:
        sentiment = "Neutral"
        priority = "Medium"
    else:
        sentiment = "Positive"
        priority = "Low"

    # ---------- RESOLUTION TIME (SAFE CLAMP) ----------

    est_time = max(6, int(time_model.predict([text])[0]))

    # ---------- SIMILAR COMPLAINTS ----------

    vec = vectorizer.transform([text])
    similarity = cosine_similarity(vec, tfidf_matrix)[0]
    similar = df.iloc[similarity.argsort()[-3:]]["text"].tolist()

    return {
        "category": str(category),
        "sentiment": sentiment,
        "priority": priority,
        "estimated_resolution_time": f"{est_time} hours",
        "similar_complaints": similar
    }


# Local test
if __name__ == "__main__":
    print(
        analyze_complaint(
            "streetlight is not working in our area"
        )
    )
