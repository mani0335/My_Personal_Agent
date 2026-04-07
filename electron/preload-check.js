/* ==========================================
   ARIA – Electron preload check
   Runs BEFORE other scripts to detect if
   running in Electron and patch window drag
   ========================================== */

window.IS_ELECTRON = !!(window.electronAPI && window.electronAPI.isElectron);

if (window.IS_ELECTRON) {
  // When in Electron: patch minimize/close to use IPC
  document.addEventListener('DOMContentLoaded', () => {
    const minBtn = document.getElementById('btn-minimize');
    const closeBtn = document.getElementById('btn-close');

    if (minBtn) {
      minBtn.onclick = (e) => {
        e.stopPropagation();
        window.electronAPI.minimize();
      };
    }
    if (closeBtn) {
      closeBtn.onclick = (e) => {
        e.stopPropagation();
        window.electronAPI.close();
      };
    }

    // Make the agent window use Electron's native move
    // by communicating position via IPC
    const agentWindow = document.getElementById('agent-window');
    const dragHandle = document.getElementById('drag-handle');

    let isDragging = false;
    let startMouseX, startMouseY, startWinX, startWinY;

    dragHandle.addEventListener('mousedown', (e) => {
      if (e.target.classList.contains('win-btn')) return;
      isDragging = true;
      startMouseX = e.screenX;
      startMouseY = e.screenY;
      const pos = window.electronAPI.getPos();
      startWinX = pos[0];
      startWinY = pos[1];
      e.preventDefault();
    });

    document.addEventListener('mousemove', (e) => {
      if (!isDragging) return;
      const dx = e.screenX - startMouseX;
      const dy = e.screenY - startMouseY;
      window.electronAPI.move(startWinX + dx, startWinY + dy);
    });

    document.addEventListener('mouseup', () => {
      isDragging = false;
    });

    // Touch support for mobile-like devices
    dragHandle.addEventListener('touchstart', (e) => {
      if (e.target.classList.contains('win-btn')) return;
      const t = e.touches[0];
      isDragging = true;
      startMouseX = t.clientX;
      startMouseY = t.clientY;
      const pos = window.electronAPI.getPos();
      startWinX = pos[0];
      startWinY = pos[1];
    }, { passive: true });

    document.addEventListener('touchmove', (e) => {
      if (!isDragging) return;
      const t = e.touches[0];
      const dx = t.clientX - startMouseX;
      const dy = t.clientY - startMouseY;
      window.electronAPI.move(startWinX + dx, startWinY + dy);
    }, { passive: true });

    document.addEventListener('touchend', () => { isDragging = false; });
  });

  // Style adjustments for native desktop mode
  const style = document.createElement('style');
  style.textContent = `
    body { background: transparent !important; }
    #bg-canvas { display: none; }  /* Hide web bg in desktop mode — Electron handles transparency */
    .agent-window {
      position: fixed !important;
      top: 0 !important; left: 0 !important; right: 0 !important; bottom: 0 !important;
      width: 100vw !important;
      height: 100vh !important;
      border-radius: 20px !important;
      border: 1.5px solid rgba(0, 245, 255, 0.3) !important;
      margin: 0 !important;
      animation: none !important;
      backdrop-filter: blur(30px) !important;
    }
    /* Show bg canvas as blurred bg instead */
    #bg-canvas { display: block; border-radius: 20px; }
  `;
  document.head.appendChild(style);
}
