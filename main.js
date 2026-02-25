const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs   = require('fs');
const { v4: uuidv4 } = require('uuid');
const db = require('./database');

// ── Ruta de imágenes ──────────────────────────────────────────────────────────
// Se usa app.getPath('userData') para garantizar permisos de escritura.
// En producción: C:\Users\<usuario>\AppData\Roaming\ticket-felman\images\
// En desarrollo: <proyecto>/images/
function getImagesPath() {
  const base = app.isPackaged ? app.getPath('userData') : __dirname;
  const dir  = path.join(base, 'images');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}

// ── Ventana principal ─────────────────────────────────────────────────────────
let mainWindow;

function createWindow() {
  const iconPath = path.join(__dirname, 'assets', 'icon.ico');

  mainWindow = new BrowserWindow({
    width: 1366,
    height: 768,
    minWidth: 960,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    title: 'Ticket Felman',
    show: false,
    backgroundColor: '#F1F5F9',
  });

  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    mainWindow.maximize();
  });

  // Eliminar menú de la barra en producción
  if (app.isPackaged) mainWindow.setMenu(null);
}

// ── Ciclo de vida ─────────────────────────────────────────────────────────────
app.whenReady().then(async () => {
  try {
    await db.init();
  } catch (err) {
    console.error('Error inicializando BD:', err);
  }
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// ── IPC: Autenticación ────────────────────────────────────────────────────────
ipcMain.handle('auth:login', async (_e, { username, password }) => {
  return db.login(username, password);
});

// ── IPC: Tickets ──────────────────────────────────────────────────────────────
ipcMain.handle('tickets:getAll', async (_e, filters) => {
  return db.getAllTickets(filters);
});

ipcMain.handle('tickets:getMine', async (_e, userId) => {
  return db.getMyTickets(userId);
});

ipcMain.handle('tickets:create', async (_e, data) => {
  return db.createTicket(data);
});

ipcMain.handle('tickets:getDetail', async (_e, id) => {
  return db.getTicketDetail(id);
});

ipcMain.handle('tickets:updateStatus', async (_e, data) => {
  return db.updateTicketStatus(data);
});

ipcMain.handle('tickets:addFeedback', async (_e, data) => {
  return db.addFeedback(data);
});

// ── IPC: Archivos / Imágenes ──────────────────────────────────────────────────
ipcMain.handle('files:selectImage', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Seleccionar imagen de referencia',
    properties: ['openFile'],
    filters: [{ name: 'Imágenes', extensions: ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'] }],
  });

  if (result.canceled || result.filePaths.length === 0) return { success: false };

  const src  = result.filePaths[0];
  const ext  = path.extname(src).toLowerCase();
  const name = `${uuidv4()}${ext}`;
  const dest = path.join(getImagesPath(), name);

  try {
    fs.copyFileSync(src, dest);
    return { success: true, filename: name };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('files:getImage', async (_e, filename) => {
  if (!filename) return { success: false };
  try {
    const imgPath = path.join(getImagesPath(), filename);
    if (!fs.existsSync(imgPath)) return { success: false };

    const ext  = path.extname(filename).slice(1).toLowerCase();
    const mime = ext === 'png' ? 'image/png'
               : ext === 'gif' ? 'image/gif'
               : ext === 'webp' ? 'image/webp'
               : 'image/jpeg';

    const data   = fs.readFileSync(imgPath);
    const base64 = `data:${mime};base64,${data.toString('base64')}`;
    return { success: true, base64 };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

// ── IPC: Usuarios ─────────────────────────────────────────────────────────────
ipcMain.handle('users:getAll', async () => {
  return db.getUsers();
});

ipcMain.handle('users:create', async (_e, data) => {
  return db.createUser(data);
});

ipcMain.handle('users:update', async (_e, data) => {
  return db.updateUser(data);
});

// ── IPC: Estadísticas ─────────────────────────────────────────────────────────
ipcMain.handle('stats:get', async () => {
  return db.getStats();
});
