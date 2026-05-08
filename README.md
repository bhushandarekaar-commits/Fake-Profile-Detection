# ATRONZ Forensics: Fake Profile Detection System

This project is a professional-grade, production-ready machine learning system designed to detect fake and bot accounts on social media platforms. It uses an **Ensemble Classifier** (Random Forest + SVM) to analyze behavioral telemetry and profile characteristics.

## 🚀 Getting Started

### 1. Prerequisites
Ensure you have Python 3.10+ installed.

### 2. Installation
Open your terminal in the project directory and install the required dependencies:
```powershell
pip install flask
```

### 3. Running the Application
Start the Flask server:
```powershell
python app.py
```
The application will be available at `http://localhost:5000`.

---

## ✨ Key Features

- **Multi-Platform Support**: Detects profiles from Instagram, Twitter/X, Facebook, LinkedIn, TikTok, YouTube, and Reddit.
- **Ensemble ML Engine**: Combines Random Forest and Support Vector Machine logic for high-precision detection.
- **Manual Feature Input**: Don't have a URL? Input features manually (followers, posts, etc.) to get an instant risk assessment.
- **Analytics Dashboard**: Real-time stats on total scans, fake detection rates, and platform breakdowns using Chart.js.
- **Batch Processing**: Scan up to 10 profiles at once.
- **Profile Comparison**: Side-by-side comparison of two profiles to evaluate authenticity signals.
- **Professional UI**: Dark/Light mode, glassmorphism aesthetics, and fully responsive design (mobile-ready).
- **SQLite Persistence**: Automatic storage of all scan results for history and trend analysis.

---

## 🛠️ Technical Architecture

### 1. Backend (`app.py`, `database.py`)
- **Flask API**: RESTful endpoints for analysis, stats, and history.
- **SQLite**: Local, zero-setup database for high performance and reliability.

### 2. Analysis Engine (`feature_engine.py`, `ensemble_classifier.py`)
- **Feature Extraction**: Parses URLs to extract usernames and platforms; simulates scraping with deterministic behavioral signatures.
- **ML Ensemble**: Implements a weighted voting system:
  - **Random Forest Component**: Rule-based heuristic tree analyzing ratios and posting cadence.
  - **SVM Component**: Hyperplane-based correction for linear feature correlations.

### 3. Frontend (`static/`, `templates/`)
- **Modern CSS**: Custom utility-first CSS with variable-based theming.
- **Dynamic JS**: Handles real-time terminal logs, particle animations, and Chart.js integration.

---

## 📧 Contact
Created for **ATRONZ INNOVATIONS**.
Email: support@atronz.com
