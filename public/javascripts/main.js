// main.js：前端程式，用 fetch 呼叫後端 API
const $ = (id) => document.getElementById(id);

// 通膨率 = (新價格 - 舊價格) / 舊價格
function formatChange(oldPrice, newPrice) {
  const diff = newPrice - oldPrice;
  if (diff === 0) return '持平';
  const rate = ((diff / oldPrice) * 100).toFixed(1);
  const sign = diff > 0 ? '+' : '';
  return `${sign}${diff} 元（${sign}${rate}%）`;
}

function changeClass(oldPrice, newPrice) {
  if (newPrice > oldPrice) return 'up';
  if (newPrice < oldPrice) return 'down';
  return '';
}

// 用 textContent 放入文字，避免使用者輸入的內容被當成 HTML 執行
function addText(parent, tag, text, className = '') {
  const el = document.createElement(tag);
  el.textContent = text;
  el.className = className;
  parent.appendChild(el);
}

// 顯示表格（rows 已依日期由舊到新排序）
function showTable(rows) {
  const tbody = $('price_table');
  tbody.replaceChildren();
  const lastPrice = {}; // 記住每種票的前一次價格

  for (const row of rows) {
    const tr = document.createElement('tr');
    const prev = lastPrice[row.item_name];
    addText(tr, 'td', row.date);
    addText(tr, 'td', row.item_name);
    addText(tr, 'td', `${row.price} 元`, 'num');
    if (prev === undefined) {
      addText(tr, 'td', '首筆紀錄', 'num');
    } else {
      addText(tr, 'td', formatChange(prev, row.price), `num ${changeClass(prev, row.price)}`);
    }
    lastPrice[row.item_name] = row.price;

    // 每一列最後放刪除按鈕
    const td = document.createElement('td');
    td.className = 'num';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'delete';
    button.textContent = '刪除';
    button.addEventListener('click', () => deleteRow(row));
    td.appendChild(button);
    tr.appendChild(td);
    tbody.appendChild(tr);
  }
  $('count').textContent = rows.length ? `共 ${rows.length} 筆` : '找不到符合的紀錄';
}

// 顯示每種票從第一筆到最新一筆的漲幅
function showSummary(rows) {
  const items = {};
  for (const row of rows) {
    items[row.item_name] ??= { first: row, last: row };
    items[row.item_name].last = row;
  }

  $('summary').replaceChildren();
  $('item_list').replaceChildren();
  for (const [name, { first, last }] of Object.entries(items)) {
    const li = document.createElement('li');
    addText(li, 'span', name);
    addText(li, 'strong', `${last.price} 元`);
    addText(li, 'span', formatChange(first.price, last.price), changeClass(first.price, last.price));
    $('summary').appendChild(li);

    const option = document.createElement('option');
    option.value = name;
    $('item_list').appendChild(option);
  }
}

async function getRows(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

// 讀取全部資料
async function loadAll() {
  try {
    const rows = await getRows('/api/prices');
    showSummary(rows);
    showTable(rows);
  } catch (err) {
    $('count').textContent = `讀取失敗：${err.message}`;
  }
}

// 新增票價
$('price_form').addEventListener('submit', async (e) => {
  e.preventDefault(); // 避免表單送出後重新整理頁面
  try {
    const res = await fetch('/api/insert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        date: $('date').value,
        item_name: $('item_name').value,
        price: $('price').value,
      }),
    });
    $('log').textContent = await res.text(); // 後端回傳的是純文字
    $('log').className = res.ok ? '' : 'error';
    if (res.ok) {
      $('price').value = '';
      $('keyword').value = '';
      loadAll();
    }
  } catch (err) {
    $('log').textContent = '無法連線到伺服器';
    $('log').className = 'error';
  }
});

// 刪除一筆票價
async function deleteRow(row) {
  const message = `確定要刪除這筆紀錄嗎？\n${row.date} ${row.item_name} ${row.price} 元`;
  if (!confirm(message)) return; // 按「取消」就不刪除

  try {
    const res = await fetch(`/api/prices/${row.id}`, { method: 'DELETE' });
    const text = await res.text();
    $('keyword').value = '';
    await loadAll(); // 重新讀取，漲幅也會重新計算
    $('count').textContent = `${text}，${$('count').textContent}`;
  } catch (err) {
    $('count').textContent = '無法連線到伺服器';
  }
}

// 查詢
$('search_form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const keyword = encodeURIComponent($('keyword').value);
    showTable(await getRows(`/api?item_name=${keyword}`));
  } catch (err) {
    $('count').textContent = `查詢失敗：${err.message}`;
  }
});

$('show_all').addEventListener('click', () => {
  $('keyword').value = '';
  loadAll();
});

// 日期預設為今天
const now = new Date();
$('date').value = [
  now.getFullYear(),
  String(now.getMonth() + 1).padStart(2, '0'),
  String(now.getDate()).padStart(2, '0'),
].join('-');

loadAll();
