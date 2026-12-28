// app.js：Express 後端，提供查詢、新增與刪除票價的 Web API
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import logger from 'morgan';
import sqlite3 from 'sqlite3';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.use(logger('dev'));
app.use(express.json()); // 解析前端送來的 JSON
app.use(express.static(path.join(__dirname, 'public'))); // 提供 index.html

// 打開資料庫
const dbPath = path.join(__dirname, 'db', 'sqlite.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('無法開啟資料庫：', err.message);
  } else {
    console.log('成功連接到資料庫：', dbPath);
  }
});

// GET /api/prices：查詢所有票價
app.get('/api/prices', (req, res) => {
  db.all('SELECT * FROM ticket_prices ORDER BY date, id', (err, rows) => {
    if (err) {
      console.error(err.message);
      return res.status(500).send('伺服器發生錯誤');
    }
    res.json(rows);
  });
});

// GET /api?item_name=關鍵字：查詢名稱包含關鍵字的票價
app.get('/api', (req, res) => {
  const keyword = String(req.query.item_name ?? '').trim();
  // 用 ? 帶入參數，避免 SQL Injection
  const sql = 'SELECT * FROM ticket_prices WHERE item_name LIKE ? ORDER BY date, id';
  db.all(sql, [`%${keyword}%`], (err, rows) => {
    if (err) {
      console.error(err.message);
      return res.status(500).send('伺服器發生錯誤');
    }
    res.json(rows);
  });
});

// POST /api/insert：新增一筆票價，回傳純文字訊息
app.post('/api/insert', (req, res) => {
  const date = String(req.body.date ?? '').trim();
  const itemName = String(req.body.item_name ?? '').trim();
  const price = Number(req.body.price);

  // 1. 檢查輸入是否正確
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !itemName) {
    return res.status(400).send('請輸入日期與商品名稱');
  }
  if (!Number.isInteger(price) || price <= 0) {
    return res.status(400).send('價格必須是大於 0 的整數');
  }

  // 2. 檢查是否重複：同一天的同一種票只能有一筆
  const checkSql = 'SELECT id FROM ticket_prices WHERE date = ? AND item_name = ?';
  db.get(checkSql, [date, itemName], (err, row) => {
    if (err) {
      console.error(err.message);
      return res.status(500).send('伺服器發生錯誤');
    }
    if (row) {
      return res.status(409).send('這一天已經有這種票的紀錄了');
    }

    // 3. 寫入資料庫
    const insertSql = 'INSERT INTO ticket_prices (date, item_name, price) VALUES (?, ?, ?)';
    db.run(insertSql, [date, itemName, price], (err) => {
      if (err) {
        console.error(err.message);
        return res.status(500).send('伺服器發生錯誤');
      }
      res.send('新增成功');
    });
  });
});

// DELETE /api/prices/:id：刪除一筆票價，回傳純文字訊息
app.delete('/api/prices/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).send('編號不正確');
  }

  // 一定要有 WHERE，否則會刪掉整張表的資料
  // 這裡用 function 而不是箭頭函式，才能用 this.changes 取得刪除的筆數
  db.run('DELETE FROM ticket_prices WHERE id = ?', [id], function (err) {
    if (err) {
      console.error(err.message);
      return res.status(500).send('伺服器發生錯誤');
    }
    if (this.changes === 0) {
      return res.status(404).send('找不到這筆紀錄');
    }
    res.send('刪除成功');
  });
});

export default app;
