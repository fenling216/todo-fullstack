const path = require('path');
const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const dbConfig = {
  host: process.env.DB_HOST || process.env.MYSQLHOST,
  port: process.env.DB_PORT || process.env.MYSQLPORT || 3306,
  user: process.env.DB_USER || process.env.MYSQLUSER,
  password: process.env.DB_PASSWORD || process.env.MYSQLPASSWORD,
  database: process.env.DB_NAME || process.env.MYSQLDATABASE,
  waitForConnections: true,
  connectionLimit: 10
};

const pool = mysql.createPool(dbConfig);

async function createTodosTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS todos (
      id INT AUTO_INCREMENT PRIMARY KEY,
      content VARCHAR(255) NOT NULL,
      completed BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

app.get('/api/todos', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, content, completed, created_at FROM todos ORDER BY created_at DESC'
    );

    const todos = rows.map((todo) => ({
      ...todo,
      completed: Boolean(todo.completed)
    }));

    res.json(todos);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: '查询任务失败' });
  }
});

app.post('/api/todos', async (req, res) => {
  try {
    const content = req.body.content && req.body.content.trim();

    if (!content) {
      return res.status(400).json({ message: '任务内容不能为空' });
    }

    const [result] = await pool.query(
      'INSERT INTO todos (content, completed, created_at) VALUES (?, ?, NOW())',
      [content, false]
    );

    const [rows] = await pool.query(
      'SELECT id, content, completed, created_at FROM todos WHERE id = ?',
      [result.insertId]
    );

    res.status(201).json({
      ...rows[0],
      completed: Boolean(rows[0].completed)
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: '添加任务失败' });
  }
});

app.patch('/api/todos/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const completed = Boolean(req.body.completed);

    const [result] = await pool.query(
      'UPDATE todos SET completed = ? WHERE id = ?',
      [completed, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: '任务不存在' });
    }

    res.json({ message: '任务状态已更新' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: '修改任务失败' });
  }
});

app.delete('/api/todos/completed', async (req, res) => {
  try {
    await pool.query('DELETE FROM todos WHERE completed = ?', [true]);
    res.json({ message: '已清空完成任务' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: '清空完成任务失败' });
  }
});

app.delete('/api/todos/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [result] = await pool.query('DELETE FROM todos WHERE id = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: '任务不存在' });
    }

    res.json({ message: '任务已删除' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: '删除任务失败' });
  }
});

async function startServer() {
  try {
    await createTodosTable();
    app.listen(PORT, () => {
      console.log(`Todo app is running at http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
