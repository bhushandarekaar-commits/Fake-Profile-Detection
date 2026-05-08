from flask import Flask, request, jsonify, render_template
from feature_engine import FeatureEngine
from ensemble_classifier import EnsembleClassifier
from database import Database
import time
import json

app = Flask(__name__)

# ── Pages ──────────────────────────────────────────────────────────────────────

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/dashboard')
def dashboard():
    return render_template('dashboard.html')

@app.route('/compare')
def compare():
    return render_template('compare.html')

@app.route('/batch')
def batch():
    return render_template('batch.html')

# ── API ────────────────────────────────────────────────────────────────────────

@app.route('/api/analyze', methods=['POST'])
def analyze_profile():
    data = request.get_json()
    url = data.get('url', '').strip()
    manual = data.get('manual', {})   # optional manual feature override

    if not url and not manual:
        return jsonify({"error": "No URL or manual data provided"}), 400

    # Cache check
    cache_key = url or json.dumps(manual, sort_keys=True)
    cached = Database.fetch_result(cache_key)
    if cached:
        time.sleep(0.8)
        return jsonify({**cached, "cached": True})

    # Feature extraction
    if manual:
        features = FeatureEngine.from_manual(manual)
    else:
        features = FeatureEngine.extract_features(url)

    time.sleep(1.5)   # simulate real processing

    # Classification
    result = EnsembleClassifier.predict(features)

    # Store result
    Database.store_result(cache_key, result['score'], result['factors'],
                          result.get('platform', 'unknown'),
                          result.get('username', 'unknown'),
                          features)

    return jsonify({**result, "cached": False})


@app.route('/api/analyze-batch', methods=['POST'])
def analyze_batch():
    data = request.get_json()
    urls = data.get('urls', [])
    if not urls or len(urls) > 10:
        return jsonify({"error": "Provide 1–10 URLs"}), 400

    results = []
    for url in urls:
        url = url.strip()
        if not url:
            continue
        cached = Database.fetch_result(url)
        if cached:
            results.append({**cached, "url": url, "cached": True})
            continue
        features = FeatureEngine.extract_features(url)
        result = EnsembleClassifier.predict(features)
        Database.store_result(url, result['score'], result['factors'],
                              result.get('platform', 'unknown'),
                              result.get('username', 'unknown'),
                              features)
        results.append({**result, "url": url, "cached": False})

    return jsonify({"results": results})


@app.route('/api/history', methods=['GET'])
def get_history():
    limit = int(request.args.get('limit', 20))
    rows = Database.get_history(limit)
    return jsonify({"history": rows})


@app.route('/api/stats', methods=['GET'])
def get_stats():
    stats = Database.get_stats()
    return jsonify(stats)


@app.route('/api/delete/<int:row_id>', methods=['DELETE'])
def delete_result(row_id):
    Database.delete_result(row_id)
    return jsonify({"ok": True})


if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
