// SQLite 数据库初始化与操作
import Database from 'better-sqlite3';
import path from 'path';

const DB_PATH = path.join(process.cwd(), 'search.db');

let db: Database.Database;

function getDb(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.exec(`
      CREATE TABLE IF NOT EXISTS searches (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        query TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS results (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        search_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        url TEXT NOT NULL,
        snippet TEXT,
        source TEXT,
        FOREIGN KEY (search_id) REFERENCES searches(id)
      );
      CREATE TABLE IF NOT EXISTS answers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        search_id INTEGER NOT NULL,
        content TEXT NOT NULL,
        FOREIGN KEY (search_id) REFERENCES searches(id)
      );
    `);
  }
  return db;
}

interface SearchResult {
  id: number;
  search_id: number;
  title: string;
  url: string;
  snippet: string;
  source: string;
}

// 模拟搜索：模糊匹配 results 表
export function search(query: string) {
  const db = getDb();
  const insertSearch = db.prepare('INSERT INTO searches (query) VALUES (?)');
  const searchResult = insertSearch.run(query);
  const searchId = searchResult.lastInsertRowid as number;

  const matchedResults = db
    .prepare('SELECT * FROM results WHERE title LIKE ? OR snippet LIKE ? OR source LIKE ? LIMIT 10')
    .all(`%${query}%`, `%${query}%`, `%${query}%`) as SearchResult[];

  // 如果有匹配结果，为本次搜索创建关联
  if (matchedResults.length > 0) {
    const insertResult = db.prepare('INSERT INTO results (search_id, title, url, snippet, source) VALUES (?, ?, ?, ?, ?)');
    const insertAnswer = db.prepare('INSERT INTO answers (search_id, content) VALUES (?, ?)');
    const txn = db.transaction(() => {
      for (const r of matchedResults) {
        insertResult.run(searchId, r.title, r.url, r.snippet, r.source);
      }
      // 生成模拟 AI 回答
      const answerContent = generateMockAnswer(query, matchedResults);
      insertAnswer.run(searchId, answerContent);
    });
    txn();
  } else {
    // 没有匹配，生成通用回答
    const insertAnswer = db.prepare('INSERT INTO answers (search_id, content) VALUES (?, ?)');
    const answerContent = generateFallbackAnswer(query);
    insertAnswer.run(searchId, answerContent);
  }

  // 返回本次搜索的结果
  const results = db
    .prepare('SELECT * FROM results WHERE search_id = ?')
    .all(searchId) as SearchResult[];

  const answer = db
    .prepare('SELECT * FROM answers WHERE search_id = ? ORDER BY id DESC LIMIT 1')
    .get(searchId) as { id: number; search_id: number; content: string } | undefined;

  return { searchId, results, answer: answer?.content || '' };
}

// 获取搜索历史
export function getHistory(limit = 20) {
  const db = getDb();
  return db
    .prepare('SELECT * FROM searches ORDER BY created_at DESC LIMIT ?')
    .all(limit) as { id: number; query: string; created_at: string }[];
}

// 获取某次搜索的详情
export function getSearchDetail(searchId: number) {
  const db = getDb();
  const search = db.prepare('SELECT * FROM searches WHERE id = ?').get(searchId) as { id: number; query: string; created_at: string } | undefined;
  if (!search) return null;
  const results = db.prepare('SELECT * FROM results WHERE search_id = ?').all(searchId);
  const answer = db.prepare('SELECT * FROM answers WHERE search_id = ? ORDER BY id DESC LIMIT 1').get(searchId);
  return { ...search, results, answer };
}

// 模拟 AI 回答
function generateMockAnswer(query: string, results: SearchResult[]) {
  const sources = results.map((r, i) => `【${i + 1}】${r.title}`).join('\n');
  return `根据搜索结果，关于"${query}"的信息如下：\n\n找到 ${results.length} 条相关结果。主要来源包括：\n${sources}\n\n综合以上信息，这是一个与"${query}"相关的主题。建议您点击上方引用来源查看更详细的信息。`;
}

function generateFallbackAnswer(query: string) {
  return `关于"${query}"，暂时没有找到直接的搜索结果。这可能是由于：\n\n1. 该主题较为冷门或新兴\n2. 相关数据尚未收录\n3. 建议尝试更具体的关键词\n\n您可以尝试换个关键词再搜索，或者查看搜索历史中的其他记录。`;
}

// Seed 数据初始化
export function seedData() {
  const db = getDb();
  const count = (db.prepare('SELECT COUNT(*) as c FROM results').get() as { c: number }).c;
  if (count > 0) return; // 已有数据则跳过

  const seedResults = [
    { title: '中铁四局集团 - 官方网站', url: 'https://www.ctce.com.cn', snippet: '中铁四局集团有限公司是中国中铁股份有限公司下属的骨干企业，拥有铁路、公路、市政、房建等多项施工总承包特级资质。', source: 'ctce.com.cn' },
    { title: '中国中铁股份有限公司 - 百度百科', url: 'https://baike.baidu.com/item/中国中铁', snippet: '中国中铁股份有限公司是集基建建设、勘察设计与咨询服务、工程设备和零部件制造、房地产开发、铁路和公路投资及运营等业务于一体的特大型企业集团。', source: 'baike.baidu.com' },
    { title: '中铁建工集团 - 工程项目展示', url: 'https://www.crceg.com.cn', snippet: '中铁建工集团承建了包括北京南站、国家图书馆、上海虹桥站等一大批标志性工程，具有房屋建筑工程施工总承包特级资质。', source: 'crceg.com.cn' },
    { title: '中铁一局集团有限公司', url: 'https://www.crfeb.com.cn', snippet: '中铁一局集团前身是铁道部第一工程局，成立于1950年，是世界500强企业中国中铁成员企业。', source: 'crfeb.com.cn' },
    { title: 'Next.js 官方文档 - React 全栈框架', url: 'https://nextjs.org/docs', snippet: 'Next.js 是一个基于 React 的全栈框架，支持服务端渲染、静态生成和 App Router 等特性，适用于构建现代 Web 应用。', source: 'nextjs.org' },
    { title: 'SQLite 数据库 - 轻量级嵌入式数据库', url: 'https://www.sqlite.org', snippet: 'SQLite 是一个进程内的库，实现了自给自足的、无服务器的、零配置的事务性 SQL 数据库引擎。', source: 'sqlite.org' },
    { title: 'Tailwind CSS - 实用优先的 CSS 框架', url: 'https://tailwindcss.com', snippet: 'Tailwind CSS 是一个实用优先的 CSS 框架，提供了大量低级实用类，用于快速构建自定义设计。', source: 'tailwindcss.com' },
    { title: 'TypeScript - JavaScript 的超集', url: 'https://www.typescriptlang.org', snippet: 'TypeScript 是 JavaScript 的超集，添加了可选的静态类型和基于类的面向对象编程支持。', source: 'typescriptlang.org' },
    { title: '中铁十二局集团 - 铁路建设专家', url: 'https://www.cr12g.com.cn', snippet: '中铁十二局集团拥有铁路、公路、市政公用、房屋建筑等多项施工总承包壹级资质，参与建设了多条高速铁路。', source: 'cr12g.com.cn' },
    { title: '人工智能搜索技术 - Perplexica 开源方案', url: 'https://github.com/ItzCrazyKns/Perplexica', snippet: 'Perplexica 是一个开源的 AI 搜索引擎，使用先进的 AI 算法为用户提供准确、实时的搜索结果。', source: 'github.com' },
    { title: '中铁电气化局集团 - 城市轨道交通专家', url: 'https://www.crbgc.com', snippet: '中铁电气化局集团是中国电气化铁路和城市轨道交通建设的国家队，参与了全国大部分电气化铁路建设。', source: 'crbgc.com' },
    { title: 'React Server Components - 服务端组件', url: 'https://react.dev/reference/rsc/server-components', snippet: 'React Server Components 允许在服务端渲染组件，减少客户端 JavaScript 体积，提升应用性能。', source: 'react.dev' },
  ];

  const insert = db.prepare('INSERT INTO results (search_id, title, url, snippet, source) VALUES (?, ?, ?, ?, ?)');
  // 创建一个虚拟搜索来关联种子数据
  const searchInsert = db.prepare('INSERT INTO searches (query) VALUES (?)');
  const answerInsert = db.prepare('INSERT INTO answers (search_id, content) VALUES (?, ?)');

  const txn = db.transaction(() => {
    for (const r of seedResults) {
      const sr = searchInsert.run(r.title.split(' - ')[0].split(' ')[0]);
      insert.run(sr.lastInsertRowid, r.title, r.url, r.snippet, r.source);
      answerInsert.run(sr.lastInsertRowid, `这是关于"${r.title.split(' - ')[0]}"的搜索结果摘要。`);
    }
  });
  txn();
}
