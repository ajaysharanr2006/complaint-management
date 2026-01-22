import pandas as pd
import joblib
import os
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.naive_bayes import MultinomialNB
from sklearn.linear_model import LinearRegression
from sklearn.pipeline import Pipeline

BASE_DIR = os.path.dirname(__file__)
DATA_PATH = os.path.join(BASE_DIR, "data", "complaints.csv")
MODEL_DIR = os.path.join(BASE_DIR, "models")

os.makedirs(MODEL_DIR, exist_ok=True)

df = pd.read_csv(DATA_PATH)

# NLP Category Model
category_model = Pipeline([
    ("tfidf", TfidfVectorizer(stop_words="english")),
    ("clf", MultinomialNB())
])
category_model.fit(df["text"], df["category"])

# Resolution Time Model
time_model = Pipeline([
    ("tfidf", TfidfVectorizer(stop_words="english")),
    ("reg", LinearRegression())
])
time_model.fit(df["text"], df["resolution_time"])

joblib.dump(category_model, os.path.join(MODEL_DIR, "category_model.pkl"))
joblib.dump(time_model, os.path.join(MODEL_DIR, "time_model.pkl"))

print("Models trained and saved successfully.")
