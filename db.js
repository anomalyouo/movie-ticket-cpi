// db.js：建立資料庫、資料表，並放入初始票價資料
// npm start 會先執行這個檔案，重複執行也不會產生重複資料
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sqlite3 from 'sqlite3';

// type 是 module 時沒有內建的 __dirname，要自己算出來
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbDir = path.join(__dirname, 'db');
fs.mkdirSync(dbDir, { recursive: true }); // db 資料夾不存在就建立

// 資料庫檔案不存在時，sqlite3 會自動新增
const db = new sqlite3.Database(path.join(dbDir, 'sqlite.db'), (err) => {
  if (err) {
    console.error('無法開啟資料庫：', err.message);
    process.exit(1);
  }
  console.log('成功開啟資料庫 db/sqlite.db');
});

// 初始資料：台中大遠百威秀影城 2026/12/15 調漲前後的票價
// 2026-10-24 是查到舊票價的日期，2026-12-15 是新票價生效的日期
// 調漲公告：https://www.vscinemas.com.tw/event/news.aspx
// 票價資訊：https://www.vscinemas.com.tw/theater/detail.aspx?id=11
const seedData = [
  ['2026-10-24', '台中大遠百威秀 2D 全票', 340],
  ['2026-10-24', '台中大遠百威秀 3D 全票', 400],
  ['2026-10-24', '台中大遠百威秀 2D iShow會員票', 260],
  ['2026-12-15', '台中大遠百威秀 2D 全票', 350],
  ['2026-12-15', '台中大遠百威秀 3D 全票', 410],
  ['2026-12-15', '台中大遠百威秀 2D iShow會員票', 270],
];

const stop = (message, err) => {
  console.error(message, err.message);
  process.exit(1);
};

// serialize 讓 SQL 依照順序一個一個執行
db.serialize(() => {
  db.run(
    `CREATE TABLE IF NOT EXISTS ticket_prices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      item_name TEXT NOT NULL,
      price INTEGER NOT NULL
    )`,
    (err) => {
      if (err) stop('建立資料表失敗：', err);
      console.log('ticket_prices 資料表已就緒');
    }
  );

  // 只有資料表是空的，才放入初始資料
  db.get('SELECT COUNT(*) AS count FROM ticket_prices', (err, row) => {
    if (err) stop('查詢資料表失敗：', err);
    if (row.count > 0) {
      console.log(`已有 ${row.count} 筆資料，不重複新增`);
      db.close();
      return;
    }
    const placeholders = seedData.map(() => '(?, ?, ?)').join(', ');
    db.run(
      `INSERT INTO ticket_prices (date, item_name, price) VALUES ${placeholders}`,
      seedData.flat(),
      (err) => {
        if (err) stop('新增初始資料失敗：', err);
        console.log(`已新增 ${seedData.length} 筆初始資料`);
        db.close();
      }
    );
  });
});
