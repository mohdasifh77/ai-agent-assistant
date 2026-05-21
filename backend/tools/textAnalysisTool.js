// textAnalysisTool.js
const textAnalysisTool = {
  name: 'analyze_text',
  async execute({ text, analysis_type = 'full' }) {
    const words = text.trim().split(/\s+/);
    const sentences = text.split(/[.!?]+/).filter(s => s.trim());
    const chars = text.length;

    // Simple sentiment (keyword based)
    const positiveWords = ['good','great','excellent','amazing','wonderful','love','best','happy','fantastic','perfect','awesome'];
    const negativeWords = ['bad','terrible','awful','hate','worst','horrible','poor','disappointing','frustrating','ugly'];
    const posCount = words.filter(w => positiveWords.includes(w.toLowerCase())).length;
    const negCount = words.filter(w => negativeWords.includes(w.toLowerCase())).length;
    const sentiment = posCount > negCount ? 'positive' : negCount > posCount ? 'negative' : 'neutral';
    const sentimentScore = (posCount - negCount) / Math.max(words.length, 1);

    // Keywords (most frequent non-stopwords)
    const stopWords = new Set(['the','a','an','and','or','but','in','on','at','to','for','of','with','by','is','are','was','were','be','been','have','has','had']);
    const wordFreq = {};
    words.forEach(w => {
      const clean = w.toLowerCase().replace(/[^a-z]/g, '');
      if (clean.length > 3 && !stopWords.has(clean)) wordFreq[clean] = (wordFreq[clean] || 0) + 1;
    });
    const keywords = Object.entries(wordFreq).sort((a,b) => b[1]-a[1]).slice(0,10).map(([word, count]) => ({ word, count }));

    // Readability (Flesch approximation)
    const avgWordsPerSentence = words.length / Math.max(sentences.length, 1);
    const avgSyllables = words.reduce((sum, w) => sum + countSyllables(w), 0) / Math.max(words.length, 1);
    const fleschScore = Math.max(0, Math.min(100, 206.835 - 1.015 * avgWordsPerSentence - 84.6 * avgSyllables));

    const result = {
      stats: {
        word_count: words.length,
        sentence_count: sentences.length,
        character_count: chars,
        avg_words_per_sentence: Math.round(avgWordsPerSentence * 10) / 10,
        reading_time_seconds: Math.ceil(words.length / 3)
      }
    };

    if (analysis_type === 'full' || analysis_type === 'sentiment') {
      result.sentiment = { label: sentiment, score: Math.round(sentimentScore * 100) / 100, positive_words: posCount, negative_words: negCount };
    }
    if (analysis_type === 'full' || analysis_type === 'keywords') {
      result.keywords = keywords;
    }
    if (analysis_type === 'full') {
      result.readability = {
        flesch_score: Math.round(fleschScore),
        level: fleschScore > 70 ? 'Easy' : fleschScore > 50 ? 'Standard' : 'Difficult'
      };
    }

    return result;
  }
};

function countSyllables(word) {
  word = word.toLowerCase().replace(/[^a-z]/g, '');
  if (word.length <= 3) return 1;
  const vowels = word.match(/[aeiouy]+/g);
  return vowels ? Math.max(1, vowels.length) : 1;
}

module.exports = textAnalysisTool;
