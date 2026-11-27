require('dotenv').config();
const express = require('express');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('./db');
const verificarToken = require('./authMiddleware');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => res.redirect('/login.html'));

app.post('/api/login', async (req, res) => {
  const { email, senha } = req.body;
  if (!email || !senha) return res.status(400).json({ erro: 'Preencha e-mail e senha.' });

  try {
    const [rows] = await db.query('SELECT id_usuario, nome, email, senha_hash, perfil FROM usuarios WHERE email = ? LIMIT 1', [email.trim()]);
    const usuario = rows[0];

    if (!usuario || !(await bcrypt.compare(senha, usuario.senha_hash))) {
      return res.status(401).json({ erro: 'E-mail ou senha inválidos.' });
    }

    const token = jwt.sign(
      { id: usuario.id_usuario, nome: usuario.nome, perfil: usuario.perfil },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    res.json({ token, usuario: { id: usuario.id_usuario, nome: usuario.nome, perfil: usuario.perfil } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro no servidor.' });
  }
});

  app.get('/api/me', verificarToken, (req, res) => res.json({ usuario: req.usuario }));

  app.get('/api/tutores', verificarToken, async (req, res) => {
  const busca = (req.query.busca || '').trim();
  const chave = process.env.AES_KEY;

  try {
    let sql = 'SELECT id_tutor, nome, CAST(AES_DECRYPT(cpf_criptografado, ?) AS CHAR) AS cpf, telefone, email FROM tutores';
    const params = [chave];

    if (busca) {
      sql += ' WHERE nome LIKE ? OR CAST(AES_DECRYPT(cpf_criptografado, ?) AS CHAR) LIKE ?';
      params.push(`%${busca}%`, chave, `%${busca}%`);
    }

    const [rows] = await db.query(`${sql} ORDER BY nome ASC`, params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao buscar tutores.' });
  }
});

  app.post('/api/tutores', verificarToken, async (req, res) => {
  const { nome, cpf, telefone, email } = req.body;
  if (!nome || !cpf || !telefone) return res.status(400).json({ erro: 'Nome, CPF e telefone são obrigatórios.' });

  try {
    await db.query(
      'INSERT INTO tutores (nome, cpf_criptografado, telefone, email) VALUES (?, AES_ENCRYPT(?, ?), ?, ?)',
      [nome, cpf, process.env.AES_KEY, telefone, email || null]
    );
    res.status(201).json({ mensagem: 'Tutor cadastrado.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao cadastrar tutor.' });
  }
});

  app.put('/api/tutores/:id', verificarToken, async (req, res) => {
  const { nome, cpf, telefone, email } = req.body;
  if (!nome || !cpf || !telefone) return res.status(400).json({ erro: 'Nome, CPF e telefone são obrigatórios.' });

  try {
    await db.query(
      'UPDATE tutores SET nome = ?, cpf_criptografado = AES_ENCRYPT(?, ?), telefone = ?, email = ? WHERE id_tutor = ?',
      [nome, cpf, process.env.AES_KEY, telefone, email || null, req.params.id]
    );
    res.json({ mensagem: 'Tutor atualizado.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao atualizar tutor.' });
  }
});

  app.get('/api/pets', verificarToken, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT p.*, t.nome AS tutor_nome FROM pets p INNER JOIN tutores t ON p.id_tutor = t.id_tutor ORDER BY p.nome ASC');
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao listar pets.' });
  }
});

  app.post('/api/pets', verificarToken, async (req, res) => {
  const { nome, especie, raca, idade, id_tutor } = req.body;
  if (!nome || !especie || !id_tutor) return res.status(400).json({ erro: 'Nome, espécie e tutor são obrigatórios.' });

  try {
    await db.query(
      'INSERT INTO pets (nome, especie, raca, idade, id_tutor) VALUES (?, ?, ?, ?, ?)',
      [nome, especie, raca || null, idade || null, id_tutor]
    );
    res.status(201).json({ mensagem: 'Pet cadastrado.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao cadastrar pet.' });
  }
});

  app.get('/api/agendamentos', verificarToken, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT a.id_agendamento, a.data_agendamento, a.motivo,
              p.id_pet, p.nome AS pet_nome, p.especie, p.raca, p.idade,
              t.id_tutor, t.nome AS tutor_nome, CAST(AES_DECRYPT(t.cpf_criptografado, ?) AS CHAR) AS tutor_cpf,
              t.telefone AS tutor_telefone, t.email AS tutor_email
       FROM agendamentos a
       INNER JOIN pets p ON a.id_pet = p.id_pet
       INNER JOIN tutores t ON p.id_tutor = t.id_tutor
       ORDER BY a.data_agendamento ASC`,
      [process.env.AES_KEY]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao listar agendamentos.' });
  }
});

  app.post('/api/agendamentos', verificarToken, async (req, res) => {
  const { data_agendamento, motivo, id_pet } = req.body;
  if (!data_agendamento || !motivo || !id_pet) return res.status(400).json({ erro: 'Preencha data, motivo e pet.' });

  try {
    await db.query(
      'INSERT INTO agendamentos (data_agendamento, motivo, id_pet) VALUES (?, ?, ?)',
      [data_agendamento.replace('T', ' '), motivo, id_pet]
    );
    res.status(201).json({ mensagem: 'Agendamento criado.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao criar agendamento.' });
  }
});

  app.put('/api/agendamentos/:id', verificarToken, async (req, res) => {
  const { data_agendamento } = req.body;
  if (!data_agendamento) return res.status(400).json({ erro: 'Informe a nova data.' });

  try {
    await db.query(
      'UPDATE agendamentos SET data_agendamento = ? WHERE id_agendamento = ?',
      [data_agendamento.replace('T', ' '), req.params.id]
    );
    res.json({ mensagem: 'Data atualizada.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao atualizar data.' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor rodando em http://localhost:${PORT}`));