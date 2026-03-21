const API_BASE = 'http://192.168.1.11:5202/api';
const session = JSON.parse(localStorage.getItem('codejury_session') || 'null');

if (!session || session.role !== 'Evaluado') {
    window.location.href = 'index.html';
}

document.getElementById('user-name').textContent = session.user.nombre;

function logout() {
    localStorage.removeItem('codejury_session');
    window.location.href = 'index.html';
}

// ── URL helpers ──────────────────────────────────────────────
function getFullUrl(url) {
    if (!url) return '';
    if (url.startsWith('/api')) return API_BASE.replace('/api', '') + url;
    return url;
}

function getYoutubeEmbedUrl(url) {
    if (!url) return null;
    let videoId = null;
    if (url.includes('youtube.com/watch?v=')) videoId = url.split('v=')[1].split('&')[0];
    else if (url.includes('youtu.be/')) videoId = url.split('youtu.be/')[1].split('?')[0];
    return videoId ? `https://www.youtube.com/embed/${videoId}?autoplay=1&mute=1&loop=1&playlist=${videoId}` : null;
}

function getGoogleDriveEmbedUrl(url) {
    if (!url) return null;
    let fileId = null;
    const m1 = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (m1) fileId = m1[1];
    const m2 = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
    if (m2) fileId = m2[1];
    return fileId ? `https://drive.google.com/file/d/${fileId}/preview` : null;
}

function getEmbedInfo(url) {
    if (!url) return null;
    const yt = getYoutubeEmbedUrl(url);
    if (yt) return { type: 'iframe', src: yt, muteParam: 'mute=1' };
    const gd = getGoogleDriveEmbedUrl(url);
    if (gd) return { type: 'iframe', src: gd, muteParam: null };
    return null;
}

window.toggleMute = function(btn, videoId, e) {
    if (e) e.stopPropagation();
    const vid = document.getElementById(videoId);
    if (!vid) return;
    vid.muted = !vid.muted;
    btn.innerHTML = vid.muted ? '🔇' : '🔊';
};

// ── Category selector ────────────────────────────────────────
let selectedCategory = 'Aplicacion';

function selectCategory(cat) {
    selectedCategory = cat;
    document.getElementById('proj-cat').value = cat;
    document.getElementById('cat-app').className = 'cat-btn' + (cat === 'Aplicacion' ? ' active-app' : '');
    document.getElementById('cat-game').className = 'cat-btn' + (cat === 'Juego' ? ' active-game' : '');
    // Game section (extra URL field) only visible for Juego
    const gameSection = document.getElementById('game-section');
    gameSection.classList.toggle('visible', cat === 'Juego');
}
window.selectCategory = selectCategory;

// ── Navigation ───────────────────────────────────────────────
const navMisProyectos = document.getElementById('nav-mis-proyectos');
const navSubir = document.getElementById('nav-subir-proyecto');
const viewProyectos = document.getElementById('view-proyectos');
const viewUpload = document.getElementById('view-upload');
const viewTitle = document.getElementById('view-title');

function showView(view) {
    if (view === 'proyectos') {
        navMisProyectos.classList.add('active');
        navSubir.classList.remove('active');
        viewProyectos.style.display = 'block';
        viewUpload.style.display = 'none';
        viewTitle.textContent = 'Mis Proyectos';
        fetchMisProyectos();
    } else {
        navSubir.classList.add('active');
        navMisProyectos.classList.remove('active');
        viewUpload.style.display = 'block';
        viewProyectos.style.display = 'none';
        viewTitle.textContent = 'Subir Nuevo Proyecto';
    }
}

navMisProyectos.addEventListener('click', e => { e.preventDefault(); showView('proyectos'); });
navSubir.addEventListener('click', e => { e.preventDefault(); showView('upload'); });

// ── List of my projects ──────────────────────────────────────
async function fetchMisProyectos() {
    const grid = document.getElementById('projects-grid');
    const loading = document.getElementById('loading-state');
    const empty = document.getElementById('empty-state');

    grid.innerHTML = '';
    loading.style.display = 'block';
    empty.style.display = 'none';

    try {
        const res = await fetch(`${API_BASE}/Proyectos?autorId=${session.user.id}`);
        if (!res.ok) throw new Error('Error al cargar proyectos');
        const proyectos = await res.json();

        loading.style.display = 'none';

        if (proyectos.length === 0) {
            empty.style.display = 'block';
            return;
        }

        proyectos.forEach((p, idx) => {
            const estado = p.estadoAprobacion || 'Pendiente';
            const hasPreview = p.videoPreviewUrl;
            const hasVideo = p.videoUrl;
            const equipo = (p.equipo || []).join(', ');
            const cat = p.categoria || 'Aplicacion';

            let mediaHtml = '';
            if (hasPreview || hasVideo) {
                const vidSrc = getFullUrl(hasPreview ? p.videoPreviewUrl : p.videoUrl);
                const embed = getEmbedInfo(vidSrc);
                const vidId = 'vid-' + Math.random().toString(36).substring(7);

                mediaHtml = embed ? `
                    <div style="position:relative;width:100%;border-radius:12px;overflow:hidden;margin:12px 0;background:#000;height:180px;">
                        <iframe src="${embed.src}" style="width:100%;height:100%;border:none;" allow="autoplay;encrypted-media" playsinline allowfullscreen></iframe>
                    </div>
                ` : `
                    <div style="position:relative;width:100%;border-radius:12px;overflow:hidden;margin:12px 0;background:#000;cursor:pointer;"
                         onclick="window.open('${escapeAttr(getFullUrl(hasVideo ? p.videoUrl : p.videoPreviewUrl))}','_blank')">
                        <video id="${vidId}" src="${escapeAttr(vidSrc)}" muted loop autoplay playsinline
                               style="width:100%;display:block;height:180px;object-fit:cover;opacity:0.9;"></video>
                        <button onclick="window.toggleMute(this,'${vidId}',event)"
                                style="position:absolute;bottom:10px;right:10px;background:rgba(0,0,0,0.6);color:white;border:none;border-radius:20px;padding:6px 12px;cursor:pointer;font-size:14px;z-index:10;">🔇</button>
                    </div>
                `;
            }

            const catBadge = cat === 'Juego'
                ? `<span style="background:rgba(139,92,246,0.2);color:#8b5cf6;border:1px solid rgba(139,92,246,0.4);padding:2px 8px;border-radius:6px;font-size:11px;font-weight:700;">🎮 Juego</span>`
                : `<span style="background:rgba(16,185,129,0.2);color:#10b981;border:1px solid rgba(16,185,129,0.4);padding:2px 8px;border-radius:6px;font-size:11px;font-weight:700;">📱 Aplicación</span>`;

            const statusColor = estado === 'Activo' ? '#10b981' : estado === 'Rechazado' ? '#f87171' : '#f59e0b';

            const cardHtml = `
                <div class="project-card" style="animation-delay:${idx * 0.05}s">
                    <div class="card-top">
                        <div class="card-avatar" style="background:#6366f1;">${p.nombre.charAt(0).toUpperCase()}</div>
                        <div class="card-info">
                            <div class="card-name">${escapeHtml(p.nombre)}</div>
                            <div style="margin-top:4px;">${catBadge}
                                <span style="margin-left:6px;font-size:11px;font-weight:700;color:${statusColor};">● ${estado}</span>
                            </div>
                        </div>
                    </div>
                    ${mediaHtml}
                    <div style="font-size:13px;color:#cbd5e1;line-height:1.5;margin-bottom:10px;">${escapeHtml(p.descripcion)}</div>
                    ${equipo ? `<div style="font-size:12px;color:#94a3b8;margin-bottom:5px;"><strong>👥 Equipo:</strong> ${escapeHtml(equipo)}</div>` : ''}
                    ${p.tecnologias?.length ? `<div style="font-size:12px;color:#94a3b8;"><strong>⚙️ Tecnologías:</strong> ${escapeHtml(p.tecnologias.join(', '))}</div>` : ''}
                    ${p.observacionesRechazo ? `<div style="margin-top:10px;padding:10px;background:rgba(239,68,68,0.1);border-radius:8px;font-size:12px;color:#f87171;border:1px solid rgba(239,68,68,0.2);"><strong>❌ Razón de rechazo:</strong> ${escapeHtml(p.observacionesRechazo)}</div>` : ''}
                </div>
            `;
            grid.innerHTML += cardHtml;
        });
    } catch (e) {
        console.error(e);
        loading.style.display = 'none';
        showToast('Error al cargar proyectos', 'error');
    }
}

// ── Upload form ──────────────────────────────────────────────
const uploadForm = document.getElementById('upload-form');

uploadForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Validations
    const nombre = document.getElementById('proj-nombre').value.trim();
    const desc = document.getElementById('proj-desc').value.trim();
    const equipo = document.getElementById('proj-equipo').value.trim();
    const tech = document.getElementById('proj-tech').value.trim();
    const cat = document.getElementById('proj-cat').value;

    if (!nombre) { showToast('El nombre es obligatorio', 'error'); return; }
    if (!desc) { showToast('La descripción es obligatoria', 'error'); return; }
    if (!equipo) { showToast('Agrega al menos un integrante del equipo', 'error'); return; }
    if (!tech) { showToast('Agrega al menos una tecnología', 'error'); return; }
    if (!cat) { showToast('Selecciona la categoría del proyecto', 'error'); return; }

    // At least one video source (file or URL)
    const videoFile = document.getElementById('proj-video-file').files[0];
    const videoUrl = document.getElementById('proj-video-url').value.trim();
    if (!videoFile && !videoUrl) {
        showToast('Agrega el video principal del proyecto (archivo o link)', 'error');
        return;
    }

    // Start submission
    const btnSubmit = document.getElementById('btn-submit');
    const btnText = document.getElementById('btn-text');
    const progressWrap = document.getElementById('progress-wrap');

    btnSubmit.disabled = true;
    btnText.textContent = 'Subiendo...';
    progressWrap.classList.add('visible');

    const steps = [
        '🔍 Validando datos...',
        '☁️ Subiendo video principal...',
        '🎮 Procesando archivos adicionales...',
        '💾 Guardando en la base de datos...',
        '✅ ¡Proyecto creado exitosamente!'
    ];

    function setStep(i, percent) {
        document.getElementById('progress-bar').style.width = percent + '%';
        document.getElementById('progress-steps').innerHTML = steps.map((s, si) => `
            <div class="progress-step ${si < i ? 'done' : si === i ? 'active' : ''}">
                <span class="step-dot"></span> ${s}
            </div>
        `).join('');
    }

    try {
        setStep(0, 5);

        const formData = new FormData();
        formData.append('Nombre', nombre);
        formData.append('Descripcion', desc);
        formData.append('Categoria', cat);
        formData.append('Estado', 'Activo');
        formData.append('AutorId', session.user.id);
        formData.append('Equipo', equipo);
        formData.append('Tecnologias', tech);

        const repo = document.getElementById('proj-repo').value.trim();
        if (repo) formData.append('RepositorioUrl', repo);

        setStep(1, 25);

        // Video principal: archivo tiene prioridad sobre URL
        if (videoFile) {
            formData.append('VideoFile', videoFile);
        } else if (videoUrl) {
            formData.append('VideoUrl', videoUrl);
        }

        setStep(2, 55);

        // Video preview — always a local file upload (no URL allowed)
        const previewFile = document.getElementById('proj-preview-file').files[0];
        if (previewFile) {
            formData.append('VideoPreviewFile', previewFile);
        }

        // Extra gameplay URL — only for Juego category
        if (cat === 'Juego') {
            const gameUrl = document.getElementById('proj-game-url')?.value?.trim();
            // If they also uploaded a preview file, that takes priority.
            // But if only a game URL exists and no preview file was uploaded, store it as preview too.
            if (gameUrl && !previewFile) {
                formData.append('VideoPreviewUrl', gameUrl);
            }
        }

        // Logo
        const logoFile = document.getElementById('proj-logo').files[0];
        if (logoFile) formData.append('LogoFile', logoFile);

        // Informe
        const docFile = document.getElementById('proj-doc').files[0];
        if (docFile) formData.append('InformeFile', docFile);

        setStep(3, 80);

        const response = await fetch(`${API_BASE}/Proyectos`, {
            method: 'POST',
            body: formData
        });

        if (!response.ok) {
            const errText = await response.text();
            throw new Error(errText || `Error del servidor (${response.status})`);
        }

        setStep(4, 100);
        showToast('¡Proyecto subido con éxito! 🎉', 'success');

        // Reset and go back
        setTimeout(() => {
            uploadForm.reset();
            selectCategory('Aplicacion');
            progressWrap.classList.remove('visible');
            btnSubmit.disabled = false;
            btnText.textContent = 'Subir Proyecto';
            showView('proyectos');
        }, 2000);

    } catch (error) {
        console.error('Upload error:', error);
        showToast('Error: ' + error.message, 'error');
        document.getElementById('progress-bar').style.background = 'linear-gradient(90deg,#f87171,#ef4444)';
        btnSubmit.disabled = false;
        btnText.textContent = 'Reintentar';
    }
});

// ── Toast ─────────────────────────────────────────────────────
function showToast(message, type = 'info') {
    const cont = document.getElementById('toast-container');
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    t.textContent = message;
    cont.appendChild(t);
    setTimeout(() => { t.classList.add('removing'); setTimeout(() => t.remove(), 300); }, 4000);
}

function escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

function escapeAttr(str) {
    if (!str) return '';
    return str.replace(/'/g, "\\'").replace(/"/g, '&quot;');
}

// ── Init ──────────────────────────────────────────────────────
fetchMisProyectos();
