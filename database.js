const mysql   = require('mysql2/promise');
const bcrypt  = require('bcryptjs');

// ── Pool de conexiones ────────────────────────────────────────────────────────
const pool = mysql.createPool({
  host:             '192.168.1.81',
  port:             3306,
  user:             'jose',
  password:         '852456',
  database:         'almacen',
  waitForConnections: true,
  connectionLimit:  10,
  queueLimit:       0,
  charset:          'utf8mb4',
});

// ── Inicialización: crea tablas y usuario admin por defecto ───────────────────
async function init() {
  const conn = await pool.getConnection();
  try {
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS tf_usuarios (
        id         INT AUTO_INCREMENT PRIMARY KEY,
        nombre     VARCHAR(100) NOT NULL,
        username   VARCHAR(50)  NOT NULL UNIQUE,
        password   VARCHAR(255) NOT NULL,
        rol        ENUM('usuario','desarrollador') NOT NULL DEFAULT 'usuario',
        activo     TINYINT(1) NOT NULL DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await conn.execute(`
      CREATE TABLE IF NOT EXISTS tf_tickets (
        id                INT AUTO_INCREMENT PRIMARY KEY,
        titulo            VARCHAR(200) NOT NULL,
        descripcion       TEXT NOT NULL,
        numero_referencia VARCHAR(100),
        tipo_referencia   ENUM('fabricacion','presupuesto','oferta') NOT NULL,
        estado            ENUM('abierto','procesando','pausado','terminado') NOT NULL DEFAULT 'abierto',
        prioridad         ENUM('baja','media','alta','urgente') NOT NULL DEFAULT 'media',
        imagen_path       VARCHAR(500),
        usuario_id        INT NOT NULL,
        desarrollador_id  INT,
        created_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (usuario_id)       REFERENCES tf_usuarios(id),
        FOREIGN KEY (desarrollador_id) REFERENCES tf_usuarios(id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await conn.execute(`
      CREATE TABLE IF NOT EXISTS tf_ticket_historial (
        id              INT AUTO_INCREMENT PRIMARY KEY,
        ticket_id       INT NOT NULL,
        usuario_id      INT NOT NULL,
        tipo            ENUM('creacion','cambio_estado','feedback','asignacion') NOT NULL,
        estado_anterior ENUM('abierto','procesando','pausado','terminado'),
        estado_nuevo    ENUM('abierto','procesando','pausado','terminado'),
        mensaje         TEXT,
        created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (ticket_id)  REFERENCES tf_tickets(id)  ON DELETE CASCADE,
        FOREIGN KEY (usuario_id) REFERENCES tf_usuarios(id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // Usuario admin por defecto si no existe
    const [rows] = await conn.execute(
      'SELECT id FROM tf_usuarios WHERE username = ?', ['admin']
    );
    if (rows.length === 0) {
      const hash = await bcrypt.hash('admin123', 10);
      await conn.execute(
        'INSERT INTO tf_usuarios (nombre, username, password, rol) VALUES (?,?,?,?)',
        ['Administrador', 'admin', hash, 'desarrollador']
      );
    }
  } finally {
    conn.release();
  }
}

// ── Auth ──────────────────────────────────────────────────────────────────────
async function login(username, password) {
  try {
    const [rows] = await pool.execute(
      'SELECT * FROM tf_usuarios WHERE username = ? AND activo = 1', [username]
    );
    if (!rows.length) return { success: false, message: 'Usuario no encontrado' };

    const user  = rows[0];
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return { success: false, message: 'Contraseña incorrecta' };

    const { password: _pw, ...safeUser } = user;
    return { success: true, user: safeUser };
  } catch (err) {
    return { success: false, message: err.message };
  }
}

// ── Tickets ───────────────────────────────────────────────────────────────────
async function getAllTickets(filters = {}) {
  try {
    let sql = `
      SELECT t.*,
        u.nombre AS usuario_nombre,
        d.nombre AS desarrollador_nombre
      FROM tf_tickets t
      LEFT JOIN tf_usuarios u ON t.usuario_id      = u.id
      LEFT JOIN tf_usuarios d ON t.desarrollador_id = d.id
    `;
    const params = [];
    const where  = [];

    if (filters.estado)    { where.push('t.estado = ?');     params.push(filters.estado); }
    if (filters.prioridad) { where.push('t.prioridad = ?');  params.push(filters.prioridad); }
    if (filters.search)    {
      where.push('(t.titulo LIKE ? OR t.numero_referencia LIKE ? OR u.nombre LIKE ?)');
      const s = `%${filters.search}%`;
      params.push(s, s, s);
    }
    if (where.length) sql += ' WHERE ' + where.join(' AND ');
    sql += ' ORDER BY t.created_at DESC';

    const [rows] = await pool.execute(sql, params);
    return { success: true, tickets: rows };
  } catch (err) {
    return { success: false, message: err.message };
  }
}

async function getMyTickets(userId) {
  try {
    const [rows] = await pool.execute(`
      SELECT t.*,
        u.nombre AS usuario_nombre,
        d.nombre AS desarrollador_nombre
      FROM tf_tickets t
      LEFT JOIN tf_usuarios u ON t.usuario_id      = u.id
      LEFT JOIN tf_usuarios d ON t.desarrollador_id = d.id
      WHERE t.usuario_id = ?
      ORDER BY t.created_at DESC
    `, [userId]);
    return { success: true, tickets: rows };
  } catch (err) {
    return { success: false, message: err.message };
  }
}

async function createTicket(data) {
  const conn = await pool.getConnection();
  try {
    const { titulo, descripcion, numero_referencia, tipo_referencia,
            prioridad, imagen_path, usuario_id } = data;

    const [res] = await conn.execute(`
      INSERT INTO tf_tickets
        (titulo, descripcion, numero_referencia, tipo_referencia, prioridad, imagen_path, usuario_id)
      VALUES (?,?,?,?,?,?,?)
    `, [titulo, descripcion, numero_referencia || null, tipo_referencia,
        prioridad || 'media', imagen_path || null, usuario_id]);

    const ticketId = res.insertId;

    await conn.execute(`
      INSERT INTO tf_ticket_historial (ticket_id, usuario_id, tipo, estado_nuevo, mensaje)
      VALUES (?, ?, 'creacion', 'abierto', ?)
    `, [ticketId, usuario_id, `Ticket creado: ${titulo}`]);

    return { success: true, ticketId };
  } catch (err) {
    return { success: false, message: err.message };
  } finally {
    conn.release();
  }
}

async function getTicketDetail(id) {
  try {
    const [tickets] = await pool.execute(`
      SELECT t.*,
        u.nombre   AS usuario_nombre,
        u.username AS usuario_username,
        d.nombre   AS desarrollador_nombre
      FROM tf_tickets t
      LEFT JOIN tf_usuarios u ON t.usuario_id      = u.id
      LEFT JOIN tf_usuarios d ON t.desarrollador_id = d.id
      WHERE t.id = ?
    `, [id]);

    if (!tickets.length) return { success: false, message: 'Ticket no encontrado' };

    const [historial] = await pool.execute(`
      SELECT h.*, u.nombre AS usuario_nombre, u.rol AS usuario_rol
      FROM tf_ticket_historial h
      LEFT JOIN tf_usuarios u ON h.usuario_id = u.id
      WHERE h.ticket_id = ?
      ORDER BY h.created_at ASC
    `, [id]);

    return { success: true, ticket: tickets[0], historial };
  } catch (err) {
    return { success: false, message: err.message };
  }
}

async function updateTicketStatus(data) {
  const conn = await pool.getConnection();
  try {
    const { ticket_id, nuevo_estado, usuario_id, feedback } = data;

    const [current] = await conn.execute(
      'SELECT estado FROM tf_tickets WHERE id = ?', [ticket_id]
    );
    if (!current.length) return { success: false, message: 'Ticket no encontrado' };

    const estado_anterior = current[0].estado;

    await conn.execute(`
      UPDATE tf_tickets
      SET estado = ?, desarrollador_id = ?, updated_at = NOW()
      WHERE id = ?
    `, [nuevo_estado, usuario_id, ticket_id]);

    await conn.execute(`
      INSERT INTO tf_ticket_historial
        (ticket_id, usuario_id, tipo, estado_anterior, estado_nuevo, mensaje)
      VALUES (?, ?, 'cambio_estado', ?, ?, ?)
    `, [ticket_id, usuario_id, estado_anterior, nuevo_estado, feedback || null]);

    return { success: true };
  } catch (err) {
    return { success: false, message: err.message };
  } finally {
    conn.release();
  }
}

async function addFeedback(data) {
  try {
    const { ticket_id, usuario_id, mensaje } = data;
    await pool.execute(`
      INSERT INTO tf_ticket_historial (ticket_id, usuario_id, tipo, mensaje)
      VALUES (?, ?, 'feedback', ?)
    `, [ticket_id, usuario_id, mensaje]);
    return { success: true };
  } catch (err) {
    return { success: false, message: err.message };
  }
}

// ── Usuarios ──────────────────────────────────────────────────────────────────
async function getUsers() {
  try {
    const [rows] = await pool.execute(
      'SELECT id, nombre, username, rol, activo, created_at FROM tf_usuarios ORDER BY nombre'
    );
    return { success: true, users: rows };
  } catch (err) {
    return { success: false, message: err.message };
  }
}

async function createUser(data) {
  try {
    const { nombre, username, password, rol } = data;
    const hash = await bcrypt.hash(password, 10);
    await pool.execute(
      'INSERT INTO tf_usuarios (nombre, username, password, rol) VALUES (?,?,?,?)',
      [nombre, username, hash, rol || 'usuario']
    );
    return { success: true };
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY')
      return { success: false, message: 'El nombre de usuario ya existe' };
    return { success: false, message: err.message };
  }
}

async function updateUser(data) {
  try {
    const { id, nombre, rol, activo, password } = data;
    if (password && password.trim()) {
      const hash = await bcrypt.hash(password, 10);
      await pool.execute(
        'UPDATE tf_usuarios SET nombre=?, rol=?, activo=?, password=? WHERE id=?',
        [nombre, rol, activo, hash, id]
      );
    } else {
      await pool.execute(
        'UPDATE tf_usuarios SET nombre=?, rol=?, activo=? WHERE id=?',
        [nombre, rol, activo, id]
      );
    }
    return { success: true };
  } catch (err) {
    return { success: false, message: err.message };
  }
}

// ── Estadísticas ──────────────────────────────────────────────────────────────
async function getStats() {
  try {
    const [counts] = await pool.execute(`
      SELECT
        COUNT(*) AS total,
        SUM(estado = 'abierto')     AS abierto,
        SUM(estado = 'procesando')  AS procesando,
        SUM(estado = 'pausado')     AS pausado,
        SUM(estado = 'terminado')   AS terminado
      FROM tf_tickets
    `);

    const [recientes] = await pool.execute(`
      SELECT t.id, t.titulo, t.estado, t.prioridad, t.created_at,
        u.nombre AS usuario_nombre
      FROM tf_tickets t
      LEFT JOIN tf_usuarios u ON t.usuario_id = u.id
      ORDER BY t.created_at DESC
      LIMIT 8
    `);

    return { success: true, counts: counts[0], recientes };
  } catch (err) {
    return { success: false, message: err.message };
  }
}

module.exports = {
  init,
  login,
  getAllTickets, getMyTickets, createTicket, getTicketDetail,
  updateTicketStatus, addFeedback,
  getUsers, createUser, updateUser,
  getStats,
};
