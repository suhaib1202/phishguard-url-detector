"""
model_trainer.py
────────────────────────────────────────────────────────────────────────────────
Generates a realistic training dataset and trains a RandomForest + rule-based
ensemble. Run this ONCE before starting the API server.

    python model_trainer.py

Outputs: model.pkl, scaler.pkl, feature_columns.pkl
"""

import os
import random
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.metrics import (
    classification_report, confusion_matrix,
    roc_auc_score, accuracy_score,
)
from feature_extractor import extract_features

random.seed(42)
np.random.seed(42)

# ── Realistic URL banks ────────────────────────────────────────────────────
LEGIT_URLS = [
    "https://www.google.com/search?q=python+tutorial",
    "https://github.com/scikit-learn/scikit-learn",
    "https://stackoverflow.com/questions/tagged/python",
    "https://www.wikipedia.org/wiki/Machine_learning",
    "https://docs.python.org/3/library/os.html",
    "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    "https://www.amazon.com/dp/B08N5WRWNW",
    "https://www.linkedin.com/in/johndoe",
    "https://twitter.com/openai",
    "https://www.reddit.com/r/MachineLearning",
    "https://medium.com/@user/article-title",
    "https://www.nytimes.com/2024/01/01/technology/ai.html",
    "https://www.bbc.com/news/technology",
    "https://www.coursera.org/learn/machine-learning",
    "https://www.kaggle.com/competitions",
    "https://pytorch.org/tutorials/beginner/basics/intro.html",
    "https://huggingface.co/models",
    "https://aws.amazon.com/ec2",
    "https://cloud.google.com/compute",
    "https://www.microsoft.com/en-us/windows",
    "https://apple.com/iphone",
    "https://netflix.com/browse",
    "https://www.spotify.com/premium",
    "https://www.adobe.com/products/photoshop.html",
    "https://www.dropbox.com/home",
    "https://zoom.us/meeting",
    "https://slack.com/intl/en-in",
    "https://www.notion.so/workspace",
    "https://trello.com/b/abc123/project",
    "https://www.figma.com/file/xyz/design",
]

PHISHING_URLS = [
    "http://paypal-secure-login.tk/verify.php?user=victim&token=abc123",
    "http://192.168.1.1/amazon/login?redirect=/checkout",
    "https://google-account-verify.xyz/update?email=user@gmail.com",
    "http://secure-banking-update.online/BankOfAmerica/login.php",
    "https://apple-id-locked.ml/unlock?session=xFg7&ref=email",
    "http://microsoft-alert.ga/windows/security/update-required.php",
    "https://netflix-billing-issue.cc/account/billing/update",
    "http://bit.ly/3xK9mPl",
    "https://instagram-verify-account.top/confirm?user=johndoe",
    "http://amazon-prime-renewal.gq/billing/update.html",
    "http://faceb00k-login.xyz/checkpoint/block/?id=12345",
    "https://secure-paypal-verification.loan/login/verify",
    "http://194.59.183.11/hsbc/online/banking/login",
    "https://accounts-google-com.win/signin?service=mail",
    "http://ebay-suspended-account.club/resolve?case=891",
    "https://chase-bank-alert.online/login?verified=false",
    "http://update-your-password-now.info/outlook/reset",
    "https://prize-winner-claim-now.biz/claim?ref=email",
    "http://dropbox-secure.pw/login/verify?auth=expired",
    "https://adobe-license-expired.buzz/renew?user=victim",
    "http://twitter-account-suspended.site/verify/identity",
    "https://linkedin-premium-free.top/activate?days=30",
    "http://zoom-meeting-expired.club/rejoin?mtg=abc&pwd=xyz",
    "https://covid-relief-fund.ml/claim?amount=5000&ref=govt",
    "http://crypto-giveaway-elon.xyz/claim?btc=1&wallet=send",
    "https://irs-tax-refund-pending.loan/claim?ssn=verify",
    "http://wellsfargo-security-alert.online/login/secure",
    "https://citibank-fraud-alert.ga/verify?acct=4532",
    "http://itunes.apple.com-verify.info/account/locked",
    "https://locked-gmail-account.top/recover?step=2",
]


def _mutate_legit(url: str) -> str:
    """Slightly mutate a legit URL to add variety."""
    mutations = [
        lambda u: u + "?ref=nav",
        lambda u: u + "#section-1",
        lambda u: u.replace("www.", ""),
        lambda u: u + "/en-us",
    ]
    return random.choice(mutations)(url)


def _mutate_phishing(url: str) -> str:
    """Slightly mutate a phishing URL for variety."""
    mutations = [
        lambda u: u + "&confirm=true",
        lambda u: u.replace("http://", "https://"),
        lambda u: u + "&session=" + "".join(random.choices("abcdef0123456789", k=8)),
        lambda u: u,  # keep as-is
    ]
    return random.choice(mutations)(url)


def generate_dataset(n_legit: int = 800, n_phish: int = 800) -> pd.DataFrame:
    """Build a labelled DataFrame by extracting features from URL lists."""
    print(f"🔧  Generating dataset  ({n_legit} legit + {n_phish} phishing)…")
    rows = []

    # --- Legit samples ---
    for _ in range(n_legit):
        url = _mutate_legit(random.choice(LEGIT_URLS))
        feats = extract_features(url)
        feats["label"] = 0
        feats["url"]   = url
        rows.append(feats)

    # --- Phishing samples ---
    for _ in range(n_phish):
        url = _mutate_phishing(random.choice(PHISHING_URLS))
        feats = extract_features(url)
        feats["label"] = 1
        feats["url"]   = url
        rows.append(feats)

    df = pd.DataFrame(rows)
    df = df.sample(frac=1, random_state=42).reset_index(drop=True)
    return df


def train_model(df: pd.DataFrame):
    """Train Random Forest on extracted features."""
    feature_cols = [c for c in df.columns if c not in ("label", "url")]
    X = df[feature_cols].values
    y = df["label"].values

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    scaler = StandardScaler()
    X_train_s = scaler.fit_transform(X_train)
    X_test_s  = scaler.transform(X_test)

    print("🌲  Training Random Forest …")
    rf = RandomForestClassifier(
        n_estimators=300,
        max_depth=12,
        min_samples_split=4,
        class_weight="balanced",
        random_state=42,
        n_jobs=-1,
    )
    rf.fit(X_train_s, y_train)

    # ── Evaluation ────────────────────────────────────────────────────────
    y_pred = rf.predict(X_test_s)
    y_prob = rf.predict_proba(X_test_s)[:, 1]

    print("\n" + "=" * 60)
    print("  MODEL EVALUATION REPORT")
    print("=" * 60)
    print(f"  Accuracy  : {accuracy_score(y_test, y_pred):.4f}")
    print(f"  ROC-AUC   : {roc_auc_score(y_test, y_prob):.4f}")
    cv_scores = cross_val_score(rf, X_train_s, y_train, cv=5, scoring="roc_auc")
    print(f"  CV-AUC    : {cv_scores.mean():.4f} ± {cv_scores.std():.4f}")
    print()
    print(classification_report(y_test, y_pred, target_names=["Legit", "Phishing"]))
    print()

    # Feature importance
    importances = sorted(
        zip(feature_cols, rf.feature_importances_),
        key=lambda x: x[1], reverse=True,
    )
    print("  TOP 10 FEATURES:")
    for name, imp in importances[:10]:
        bar = "█" * int(imp * 80)
        print(f"  {name:<25} {bar}  {imp:.4f}")
    print("=" * 60 + "\n")

    # ── Save artefacts ────────────────────────────────────────────────────
    joblib.dump(rf,           "model.pkl")
    joblib.dump(scaler,       "scaler.pkl")
    joblib.dump(feature_cols, "feature_columns.pkl")
    print("✅  Saved: model.pkl | scaler.pkl | feature_columns.pkl")

    return rf, scaler, feature_cols


if __name__ == "__main__":
    df = generate_dataset(n_legit=800, n_phish=800)
    train_model(df)