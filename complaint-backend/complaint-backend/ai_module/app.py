from flask import Flask, request, jsonify
from flask_cors import CORS
from predict import analyze_complaint

app = Flask(__name__)
CORS(app)

@app.route("/analyze", methods=["POST"])
def analyze():
    data = request.json
    result = analyze_complaint(data["text"])
    return jsonify(result)

if __name__ == "__main__":
    app.run(debug=True, port=8000)