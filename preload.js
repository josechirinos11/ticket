const { contextBridge, ipcRenderer } = require('electron');

// Expone una API segura al renderer (sin acceso directo a Node.js)
contextBridge.exposeInMainWorld('api', {

  // ── Autenticación ───────────────────────────────────────────────────────────
  login: (credentials) =>
    ipcRenderer.invoke('auth:login', credentials),

  // ── Tickets ─────────────────────────────────────────────────────────────────
  getTickets:        (filters) => ipcRenderer.invoke('tickets:getAll', filters),
  getMyTickets:      (userId)  => ipcRenderer.invoke('tickets:getMine', userId),
  createTicket:      (data)    => ipcRenderer.invoke('tickets:create', data),
  getTicketDetail:   (id)      => ipcRenderer.invoke('tickets:getDetail', id),
  updateTicketStatus:(data)    => ipcRenderer.invoke('tickets:updateStatus', data),
  addFeedback:       (data)    => ipcRenderer.invoke('tickets:addFeedback', data),

  // ── Archivos / Imágenes ─────────────────────────────────────────────────────
  selectImage: ()         => ipcRenderer.invoke('files:selectImage'),
  getImage:    (filename) => ipcRenderer.invoke('files:getImage', filename),

  // ── Usuarios ────────────────────────────────────────────────────────────────
  getUsers:    ()     => ipcRenderer.invoke('users:getAll'),
  createUser:  (data) => ipcRenderer.invoke('users:create', data),
  updateUser:  (data) => ipcRenderer.invoke('users:update', data),

  // ── Estadísticas ────────────────────────────────────────────────────────────
  getStats: () => ipcRenderer.invoke('stats:get'),
});
