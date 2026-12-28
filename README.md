# 電影票價觀測站

記錄電影票價的變化，算出屬於自己的通膨率。追蹤的商品是台中大遠百威秀影城的電影票。

- 姓名：許廷瑋
- 班級：逢甲資工學士後專班

## 功能

- 新增票價：輸入日期、商品名稱、價格
- 查詢：用關鍵字搜尋商品名稱
- 刪除：移除一筆紀錄
- 自動計算每種票的漲幅

## 使用技術

- 前端：HTML、CSS、JavaScript
- 後端：Express.js
- 資料庫：SQLite

## 執行方式

需要先安裝 Node.js 18 以上的版本。

```bash
git clone https://github.com/anomalyouo/movie-ticket-cpi.git
cd movie-ticket-cpi
npm install
npm start
```

打開 http://localhost:3000

第一次啟動時會自動建立資料庫，並放入 6 筆初始票價。

## API

| 方法 | 路由 | 功能 |
| --- | --- | --- |
| GET | `/api/prices` | 查詢所有票價 |
| GET | `/api?item_name=3D` | 查詢名稱包含關鍵字的票價 |
| POST | `/api/insert` | 新增一筆票價 |
| DELETE | `/api/prices/:id` | 刪除一筆票價 |

## 資料來源

- 調漲公告：https://www.vscinemas.com.tw/event/news.aspx
- 票價資訊：https://www.vscinemas.com.tw/theater/detail.aspx?id=11
