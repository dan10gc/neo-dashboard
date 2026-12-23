// Script to fetch sample RSS feed data for Storybook
import Parser from 'rss-parser';

const parser = new Parser({
  customFields: {
    item: [
      ['media:content', 'mediaContent'],
      ['media:thumbnail', 'mediaThumbnail'],
      ['enclosure', 'enclosure'],
    ],
  },
});

const RSS_SOURCES = [
  {
    name: 'Space.com',
    url: 'https://www.space.com/feeds/all',
    category: 'general',
  },
  {
    name: 'NASA',
    url: 'https://www.nasa.gov/rss/dyn/breaking_news.rss',
    category: 'general',
  },
  {
    name: 'SpaceNews',
    url: 'https://spacenews.com/feed/',
    category: 'general',
  },
];

async function fetchRSSFeed(source) {
  try {
    console.log(`\nFetching from ${source.name}...`);
    const feed = await parser.parseURL(source.url);

    console.log(`✓ Found ${feed.items.length} articles from ${source.name}`);

    // Get first 3 articles
    const articles = feed.items.slice(0, 3).map((item, index) => {
      // Try to categorize based on title/content
      const title = item.title || 'Untitled';
      const content = (title + ' ' + (item.contentSnippet || '')).toLowerCase();

      let category = 'general';
      if (content.includes('asteroid') || content.includes('neo') || content.includes('comet')) {
        category = 'asteroid';
      } else if (content.includes('launch') || content.includes('rocket') || content.includes('spacex')) {
        category = 'launch';
      } else if (content.includes('mission') || content.includes('spacecraft')) {
        category = 'mission';
      } else if (content.includes('discover') || content.includes('found') || content.includes('detect')) {
        category = 'discovery';
      }

      // Extract tags
      const tags = [];
      if (content.includes('asteroid')) tags.push('asteroid');
      if (content.includes('nasa')) tags.push('nasa');
      if (content.includes('spacex')) tags.push('spacex');
      if (content.includes('mars')) tags.push('mars');
      if (content.includes('moon')) tags.push('moon');
      if (content.includes('iss') || content.includes('space station')) tags.push('iss');

      return {
        id: `${source.name.toLowerCase().replace(/\s+/g, '-')}-${index + 1}`,
        title: title,
        description: item.contentSnippet || item.content || '',
        url: item.link || item.guid || '#',
        source: {
          name: source.name,
        },
        publishedAt: item.pubDate || new Date().toISOString(),
        category: category,
        tags: tags.slice(0, 3),
      };
    });

    return articles;
  } catch (error) {
    console.error(`✗ Error fetching ${source.name}:`, error.message);
    return [];
  }
}

async function fetchAllFeeds() {
  console.log('Fetching RSS feeds for Storybook examples...\n');

  const results = await Promise.allSettled(
    RSS_SOURCES.map(source => fetchRSSFeed(source))
  );

  const allArticles = results
    .filter(r => r.status === 'fulfilled')
    .flatMap(r => r.value);

  console.log(`\n✓ Total articles fetched: ${allArticles.length}`);
  console.log('\nSample TypeScript array for Storybook:\n');
  console.log('const realArticles: NewsArticle[] = ' + JSON.stringify(allArticles, null, 2) + ';');

  return allArticles;
}

fetchAllFeeds().catch(console.error);
