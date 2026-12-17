"""
Skills Swap - AI Skill Matching Engine
Uses scikit-learn TF-IDF Vectorizer and Cosine Similarity to compute
complementary skill exchange affinities between students.
"""

import math
import re
from typing import List, Dict, Any

try:
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.metrics.pairwise import cosine_similarity
    import numpy as np
    SKLEARN_AVAILABLE = True
except ImportError:
    SKLEARN_AVAILABLE = False


def normalize_skill(skill: str) -> str:
    """Clean and normalize skill strings for tokenization."""
    return re.sub(r'[^a-zA-Z0-9+#.]', '', skill.lower().strip())


def compute_fallback_tfidf(corpus: List[str], query: str) -> List[float]:
    """
    Mathematical TF-IDF implementation according to standard scikit-learn formula:
    tf = count of term in doc / total terms in doc
    idf = ln((1 + n) / (1 + df)) + 1
    L2 normalized cosine similarity
    """
    if not corpus or not query.strip():
        return [0.0] * len(corpus)

    def tokenize(text: str) -> List[str]:
        return [w for w in re.findall(r'[a-zA-Z0-9+#.]+', text.lower()) if len(w) > 0]

    all_docs = corpus + [query]
    tokenized_docs = [tokenize(d) for d in all_docs]
    vocab = sorted(list(set(t for doc in tokenized_docs for t in doc)))

    if not vocab:
        return [0.0] * len(corpus)

    n_docs = len(all_docs)
    df = {term: sum(1 for doc in tokenized_docs if term in doc) for term in vocab}
    idf = {term: math.log((1 + n_docs) / (1 + df[term])) + 1.0 for term in vocab}

    vectors = []
    for doc in tokenized_docs:
        vec = []
        doc_len = max(len(doc), 1)
        for term in vocab:
            count = doc.count(term)
            tf = count / doc_len
            vec.append(tf * idf[term])
        # L2 normalize
        norm = math.sqrt(sum(x * x for x in vec))
        if norm > 0:
            vec = [x / norm for x in vec]
        vectors.append(vec)

    query_vec = vectors[-1]
    similarities = []
    for i in range(len(corpus)):
        doc_vec = vectors[i]
        sim = sum(q * d for q, d in zip(query_vec, doc_vec))
        similarities.append(max(0.0, min(1.0, sim)))

    return similarities


def calculate_ai_matches(current_user: Dict[str, Any], candidates: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """
    Calculate AI Match Score between current_user and all candidates.
    
    Matching Logic:
    1. Direct need satisfaction: How well candidate's teach_skills match user's learn_skills
    2. Reciprocal offer satisfaction: How well user's teach_skills match candidate's learn_skills
    3. Mutual skill exchange bonus (high similarity when both teach what the other wants)
    """
    if not candidates:
        return []

    user_teach = " ".join([normalize_skill(s) for s in current_user.get("teach_skills", [])])
    user_learn = " ".join([normalize_skill(s) for s in current_user.get("learn_skills", [])])

    if not user_teach and not user_learn:
        # User has not added skills yet
        return [{
            **cand,
            "match_score": 0.0,
            "match_percentage": 0,
            "complementary_teach": [],
            "complementary_learn": []
        } for cand in candidates]

    # Prepare corpus for candidate teach and candidate learn
    cand_teaches = [" ".join([normalize_skill(s) for s in c.get("teach_skills", [])]) for c in candidates]
    cand_learns = [" ".join([normalize_skill(s) for s in c.get("learn_skills", [])]) for c in candidates]

    if SKLEARN_AVAILABLE:
        try:
            # 1. Similarity between user_learn and cand_teaches (They teach what I want)
            if user_learn.strip() and any(t.strip() for t in cand_teaches):
                vectorizer1 = TfidfVectorizer(token_pattern=r'(?u)\b\w+\b|[+#.]+')
                corpus1 = cand_teaches + [user_learn]
                matrix1 = vectorizer1.fit_transform(corpus1)
                user_learn_vec = matrix1[-1]
                sims1 = cosine_similarity(user_learn_vec, matrix1[:-1])[0]
            else:
                sims1 = [0.0] * len(candidates)

            # 2. Similarity between user_teach and cand_learns (I teach what they want)
            if user_teach.strip() and any(l.strip() for l in cand_learns):
                vectorizer2 = TfidfVectorizer(token_pattern=r'(?u)\b\w+\b|[+#.]+')
                corpus2 = cand_learns + [user_teach]
                matrix2 = vectorizer2.fit_transform(corpus2)
                user_teach_vec = matrix2[-1]
                sims2 = cosine_similarity(user_teach_vec, matrix2[:-1])[0]
            else:
                sims2 = [0.0] * len(candidates)
        except Exception:
            sims1 = compute_fallback_tfidf(cand_teaches, user_learn)
            sims2 = compute_fallback_tfidf(cand_learns, user_teach)
    else:
        sims1 = compute_fallback_tfidf(cand_teaches, user_learn)
        sims2 = compute_fallback_tfidf(cand_learns, user_teach)

    results = []
    user_teach_set = set(normalize_skill(s) for s in current_user.get("teach_skills", []))
    user_learn_set = set(normalize_skill(s) for s in current_user.get("learn_skills", []))

    for idx, cand in enumerate(candidates):
        cand_teach_set = set(normalize_skill(s) for s in cand.get("teach_skills", []))
        cand_learn_set = set(normalize_skill(s) for s in cand.get("learn_skills", []))

        s1 = float(sims1[idx])  # They teach what I want
        s2 = float(sims2[idx])  # I teach what they want

        # Direct exact match intersections
        they_teach_i_want = [s for s in cand.get("teach_skills", []) if normalize_skill(s) in user_learn_set]
        i_teach_they_want = [s for s in current_user.get("teach_skills", []) if normalize_skill(s) in cand_learn_set]

        # Exact overlap boosts
        exact_boost = 0.0
        if len(they_teach_i_want) > 0 and len(i_teach_they_want) > 0:
            # Perfect two-way reciprocal match!
            exact_boost = 0.25
        elif len(they_teach_i_want) > 0 or len(i_teach_they_want) > 0:
            exact_boost = 0.15

        # Weighted combination: 50% they teach what I want, 35% I teach what they want, + exact overlap
        score = (0.50 * s1) + (0.35 * s2) + exact_boost
        score = min(1.0, max(0.0, score))
        percentage = round(score * 100)

        results.append({
            **cand,
            "match_score": round(score, 4),
            "match_percentage": percentage,
            "complementary_teach": they_teach_i_want,
            "complementary_learn": i_teach_they_want,
            "they_teach_score": round(s1, 3),
            "i_teach_score": round(s2, 3),
            "is_reciprocal": (len(they_teach_i_want) > 0 and len(i_teach_they_want) > 0)
        })

    # Sort descending by match percentage
    results.sort(key=lambda x: x["match_percentage"], reverse=True)
    return results


if __name__ == "__main__":
    # Self-test demonstration
    user_a = {
        "id": 1,
        "name": "Rahul",
        "teach_skills": ["Java", "Python"],
        "learn_skills": ["React"]
    }
    user_b = {
        "id": 2,
        "name": "Priya",
        "teach_skills": ["React", "HTML"],
        "learn_skills": ["Java"]
    }
    user_c = {
        "id": 3,
        "name": "Amit",
        "teach_skills": ["Docker", "Kubernetes"],
        "learn_skills": ["Go"]
    }

    candidates = [user_b, user_c]
    matches = calculate_ai_matches(user_a, candidates)
    print("AI Match results for Student A (Rahul):")
    for m in matches:
        print(f" -> {m['name']}: {m['match_percentage']}% match (Reciprocal: {m['is_reciprocal']})")
