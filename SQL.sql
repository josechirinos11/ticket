-- ============================================================
-- SQL.sql - Sistema de Tickets Felman
-- Base de datos: almacen (MySQL 192.168.1.81:3306)
-- Ejecutar: mysql -h 192.168.1.81 -u jose -p almacen < SQL.sql
-- NOTA: Las tablas también se crean automáticamente al iniciar
--       la aplicación por primera vez (database.js → init())
-- ============================================================

USE almacen;

-- ------------------------------------------------------------
-- Tabla de usuarios del sistema
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tf_usuarios (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  nombre     VARCHAR(100) NOT NULL,
  username   VARCHAR(50)  NOT NULL UNIQUE,
  password   VARCHAR(255) NOT NULL,
  rol        ENUM('usuario', 'desarrollador') NOT NULL DEFAULT 'usuario',
  activo     TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Tabla principal de tickets
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tf_tickets (
  id                 INT AUTO_INCREMENT PRIMARY KEY,
  titulo             VARCHAR(200) NOT NULL,
  descripcion        TEXT NOT NULL,
  numero_referencia  VARCHAR(100),
  tipo_referencia    ENUM('fabricacion', 'presupuesto', 'oferta') NOT NULL,
  estado             ENUM('abierto', 'procesando', 'pausado', 'terminado') NOT NULL DEFAULT 'abierto',
  prioridad          ENUM('baja', 'media', 'alta', 'urgente') NOT NULL DEFAULT 'media',
  imagen_path        VARCHAR(500),
  usuario_id         INT NOT NULL,
  desarrollador_id   INT,
  created_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (usuario_id)       REFERENCES tf_usuarios(id),
  FOREIGN KEY (desarrollador_id) REFERENCES tf_usuarios(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Historial de cambios y feedback por ticket
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tf_ticket_historial (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  ticket_id       INT NOT NULL,
  usuario_id      INT NOT NULL,
  tipo            ENUM('creacion', 'cambio_estado', 'feedback', 'asignacion') NOT NULL,
  estado_anterior ENUM('abierto', 'procesando', 'pausado', 'terminado'),
  estado_nuevo    ENUM('abierto', 'procesando', 'pausado', 'terminado'),
  mensaje         TEXT,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (ticket_id)  REFERENCES tf_tickets(id)  ON DELETE CASCADE,
  FOREIGN KEY (usuario_id) REFERENCES tf_usuarios(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Usuario administrador / desarrollador por defecto
-- Contraseña: admin123
-- El hash se genera en tiempo de ejecución en database.js
-- Esta línea es solo de referencia; la app lo crea sola.
-- ------------------------------------------------------------
-- INSERT IGNORE INTO tf_usuarios (nombre, username, password, rol)
-- VALUES ('Administrador', 'admin', '<bcrypt_hash_admin123>', 'desarrollador');

-- ------------------------------------------------------------
-- Índices para mejorar consultas frecuentes
-- ------------------------------------------------------------
CREATE INDEX idx_tickets_estado  ON tf_tickets (estado);
CREATE INDEX idx_tickets_usuario ON tf_tickets (usuario_id);
CREATE INDEX idx_historial_ticket ON tf_ticket_historial (ticket_id);
