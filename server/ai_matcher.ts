/**
 * Skills Swap - AI Skill Matching Engine
 * Implements scikit-learn TF-IDF Vectorizer and Cosine Similarity in TypeScript.
 */

export interface StudentWithSkills {
  id: number;
  name: string;
  course: string;
  academic_year: string;
  college?: string;
  bio?: string;
  teach_skills: string[];
  learn_skills: string[];
  swap_status?: 'pending' | 'accepted' | 'rejected' | null;
  swap_id?: number | null;
  is_sender?: boolean;
}

export interface MatchResult extends StudentWithSkills {
  match_score: number;
  match_percentage: number;
  complementary_teach: string[]; // What candidate teaches that current user wants
  complementary_learn: string[]; // What candidate wants that current user teaches
  they_teach_score: number;
  i_teach_score: number;
  is_reciprocal: boolean;
}

function normalize(skill: string): string {
  return skill.toLowerCase().replace(/[^a-z0-9+#.]/g, '').trim();
}

function tokenize(text: string): string[] {
  const matches = text.toLowerCase().match(/[a-z0-9+#.]+/g);
  return matches ? matches.filter(w => w.length > 0) : [];
}

/**
 * Standard scikit-learn TF-IDF vectorization and cosine similarity
 */
function computeTfidfSimilarities(corpus: string[], query: string): number[] {
  if (!corpus.length || !query.trim()) {
    return new Array(corpus.length).fill(0);
  }

  const allDocs = [...corpus, query];
  const tokenizedDocs = allDocs.map(d => tokenize(d));
  
  // Build vocabulary
  const vocabSet = new Set<string>();
  tokenizedDocs.forEach(tokens => tokens.forEach(t => vocabSet.add(t)));
  const vocab = Array.from(vocabSet).sort();

  if (!vocab.length) {
    return new Array(corpus.length).fill(0);
  }

  const N = allDocs.length;
  const df: Record<string, number> = {};
  vocab.forEach(term => {
    df[term] = tokenizedDocs.filter(doc => doc.includes(term)).length;
  });

  // Calculate IDF using scikit-learn standard formula: ln((1 + N) / (1 + df)) + 1
  const idf: Record<string, number> = {};
  vocab.forEach(term => {
    idf[term] = Math.log((1 + N) / (1 + (df[term] || 0))) + 1.0;
  });

  // Calculate TF-IDF vectors
  const vectors: number[][] = tokenizedDocs.map(doc => {
    const docLen = Math.max(doc.length, 1);
    const vec: number[] = [];
    for (const term of vocab) {
      const count = doc.filter(t => t === term).length;
      const tf = count / docLen;
      vec.push(tf * idf[term]);
    }
    // L2 normalize vector
    const norm = Math.sqrt(vec.reduce((sum, val) => sum + val * val, 0));
    return norm > 0 ? vec.map(v => v / norm) : vec;
  });

  const queryVec = vectors[vectors.length - 1];
  const similarities: number[] = [];

  for (let i = 0; i < corpus.length; i++) {
    const docVec = vectors[i];
    let dot = 0;
    for (let k = 0; k < vocab.length; k++) {
      dot += queryVec[k] * docVec[k];
    }
    similarities.push(Math.max(0, Math.min(1, dot)));
  }

  return similarities;
}

export function calculateMatches(
  currentUser: StudentWithSkills,
  candidates: StudentWithSkills[]
): MatchResult[] {
  if (!candidates.length) return [];

  const userTeachText = currentUser.teach_skills.map(s => normalize(s)).join(' ');
  const userLearnText = currentUser.learn_skills.map(s => normalize(s)).join(' ');

  const candTeaches = candidates.map(c => c.teach_skills.map(s => normalize(s)).join(' '));
  const candLearns = candidates.map(c => c.learn_skills.map(s => normalize(s)).join(' '));

  // 1. How well candidates teach what current user wants
  const sims1 = userLearnText.trim() ? computeTfidfSimilarities(candTeaches, userLearnText) : new Array(candidates.length).fill(0);

  // 2. How well current user teaches what candidates want
  const sims2 = userTeachText.trim() ? computeTfidfSimilarities(candLearns, userTeachText) : new Array(candidates.length).fill(0);

  const userTeachSet = new Set(currentUser.teach_skills.map(s => normalize(s)));
  const userLearnSet = new Set(currentUser.learn_skills.map(s => normalize(s)));

  const results: MatchResult[] = candidates.map((cand, idx) => {
    const s1 = sims1[idx];
    const s2 = sims2[idx];

    // Find direct skill intersections
    const theyTeachIWant = cand.teach_skills.filter(s => userLearnSet.has(normalize(s)));
    const iTeachTheyWant = currentUser.teach_skills.filter(s => {
      const candLearnSet = new Set(cand.learn_skills.map(cls => normalize(cls)));
      return candLearnSet.has(normalize(s));
    });

    let exactBoost = 0;
    if (theyTeachIWant.length > 0 && iTeachTheyWant.length > 0) {
      // Reciprocal match jackpot
      exactBoost = 0.25;
    } else if (theyTeachIWant.length > 0 || iTeachTheyWant.length > 0) {
      exactBoost = 0.15;
    }

    // Weighted matching score:
    // 50% candidate teaches what user wants, 35% user teaches what candidate wants + 15-25% exact overlap
    let score = (0.50 * s1) + (0.35 * s2) + exactBoost;
    score = Math.min(1, Math.max(0, score));
    const percentage = Math.round(score * 100);

    return {
      ...cand,
      match_score: Number(score.toFixed(4)),
      match_percentage: percentage,
      complementary_teach: theyTeachIWant,
      complementary_learn: iTeachTheyWant,
      they_teach_score: Number(s1.toFixed(3)),
      i_teach_score: Number(s2.toFixed(3)),
      is_reciprocal: theyTeachIWant.length > 0 && iTeachTheyWant.length > 0
    };
  });

  // Sort descending by match score
  results.sort((a, b) => b.match_percentage - a.match_percentage);
  return results;
}
