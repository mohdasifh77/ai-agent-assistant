const fetch = (...args) => import('node-fetch').then(({default: f}) => f(...args));
const logger = require('../models/logger');

const webSearchTool = {
  name: 'web_search',
  description: 'Search the web using DuckDuckGo (free, no API key required)',

  async execute({ query, max_results = 5 }) {
    try {
      logger.info(`Web search: "${query}"`);

      // Use DuckDuckGo Instant Answer API (free, no key needed)
      const encodedQuery = encodeURIComponent(query);
      const url = `https://api.duckduckgo.com/?q=${encodedQuery}&format=json&no_redirect=1&no_html=1&skip_disambig=1`;

      const response = await fetch(url, {
        headers: { 'User-Agent': 'AI-Agent-Assistant/1.0' },
        timeout: 10000
      });

      if (!response.ok) throw new Error(`Search API returned ${response.status}`);

      const data = await response.json();

      const results = [];

      // Abstract (main answer)
      if (data.Abstract) {
        results.push({
          title: data.Heading || query,
          snippet: data.Abstract,
          url: data.AbstractURL || '',
          source: data.AbstractSource || 'DuckDuckGo'
        });
      }

      // Related topics
      if (data.RelatedTopics && Array.isArray(data.RelatedTopics)) {
        data.RelatedTopics.slice(0, max_results - 1).forEach(topic => {
          if (topic.Text && topic.FirstURL) {
            results.push({
              title: topic.Text.split(' - ')[0] || topic.Text,
              snippet: topic.Text,
              url: topic.FirstURL,
              source: 'DuckDuckGo'
            });
          }
        });
      }

      // Answer (quick answer)
      if (data.Answer) {
        results.unshift({
          title: 'Direct Answer',
          snippet: data.Answer,
          url: '',
          source: 'DuckDuckGo'
        });
      }

      if (results.length === 0) {
        // Fallback: return a note that search returned no instant results
        return {
          query,
          results: [{
            title: 'Search Note',
            snippet: `DuckDuckGo did not return instant results for "${query}". This may require a more specific query or the topic may be too recent/niche for instant answers.`,
            url: `https://duckduckgo.com/?q=${encodedQuery}`,
            source: 'DuckDuckGo'
          }],
          total: 1
        };
      }

      return {
        query,
        results: results.slice(0, max_results),
        total: results.length
      };

    } catch (error) {
      logger.error('Web search failed:', error);
      return {
        error: `Search failed: ${error.message}`,
        query,
        results: []
      };
    }
  }
};

module.exports = webSearchTool;
