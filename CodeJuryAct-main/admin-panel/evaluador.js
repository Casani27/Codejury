const API_BASE = 'http://192.168.1.11:5202/api';
const session = JSON.parse(localStorage.getItem('codejury_session') || 'null');

if (!session || session.role !== 'Evaluador') {
    window.location.href = 'index.html';
}

document.getElementById('user-name').textContent = session.user.nombre;

function logout() {
    localStorage.removeItem('codejury_session');
    window.location.href = 'index.html';
}

function getFullUrl(url) {
    if (!url) return '';
    if (url.startsWith('/api')) return API_BASE.replace('/api', '') + url;
    return url;
}

function getYoutubeEmbedUrl(url) {
    if (!url) return null;
    let videoId = null;
    if (url.includes('youtube.com/watch?v=')) {
        videoId = url.split('v=')[1].split('&')[0];
    } else if (url.includes('youtu.be/')) {
        videoId = url.split('youtu.be/')[1].split('?')[0];
    }
    return videoId ? `https://www.youtube.com/embed/${videoId}?autoplay=1&mute=1&loop=1&playlist=${videoId}` : null;
}

function getGoogleDriveEmbedUrl(url) {
    if (!url) return null;
    // Handle both /file/d/ID/view and /open?id=ID formats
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
}

async function loadProyectos() {
    const grid = document.getElementById('projects-grid');
    const loading = document.getElementById('loading-state');
    const empty = document.getElementById('empty-state');
    
    grid.innerHTML = '';
    loading.style.display = 'block';
    empty.style.display = 'none';

    try {
        const res = await fetch(`${API_BASE}/Proyectos?estadoAprobacion=Activo`);
        if (!res.ok) throw new Error('Error al cargar');
        const proyectos = await res.json();

        loading.style.display = 'none';

        if (proyectos.length === 0) {
            empty.style.display = 'block';
            return;
        }

        proyectos.forEach((p, idx) => {
            const hasVideo = p.videoUrl;
            const hasPreview = p.videoPreviewUrl;
            const hasInforme = p.informeUrl;
            const equipo = (p.equipo || []).join(', ');
            const tech = (p.tecnologias || []).join(', ');

            let mediaHtml = '';
            if (hasPreview || hasVideo) {
                const vidSrc = getFullUrl(hasPreview ? p.videoPreviewUrl : p.videoUrl);
                const embed = getEmbedInfo(vidSrc);
                const vidId = 'vid-' + Math.random().toString(36).substring(7);
                
                if (embed) {
                    mediaHtml = `
                        <div style="position: relative; width: 100%; border-radius: 12px; overflow: hidden; margin-top: 15px; margin-bottom: 15px; background: #000; height: 200px;">
                            <iframe src="${embed.src}" style="width: 100%; height: 100%; border: none;" allow="autoplay; encrypted-media" playsinline allowfullscreen></iframe>
                        </div>
                    `;
                } else {
                    mediaHtml = `
                        <div style="position: relative; width: 100%; border-radius: 12px; overflow: hidden; margin-top: 15px; margin-bottom: 15px; background: #000; cursor: pointer;"
                             onclick="openViewer('${escapeAttr(getFullUrl(hasVideo ? p.videoUrl : p.videoPreviewUrl))}', 'video')">
                            <video id="${vidId}" src="${escapeAttr(vidSrc)}" muted loop autoplay playsinline style="width: 100%; display: block; height: 200px; object-fit: cover; opacity: 0.9;">
                            </video>
                            <button onclick="window.toggleMute(this, '${vidId}', event)" 
                                style="position: absolute; bottom: 10px; right: 10px; background: rgba(0,0,0,0.6); color: white; border: none; border-radius: 20px; padding: 6px 12px; cursor: pointer; font-size: 14px; z-index: 10;">
                                🔇
                            </button>
                        </div>
                    `;
                }
            }

            const card = `
                <div class="project-card" style="animation-delay: ${idx * 0.05}s">
                    <div class="card-top">
                        <div class="card-avatar" style="background:#6366f1;">${p.nombre.charAt(0).toUpperCase()}</div>
                        <div class="card-info">
                            <div class="card-name">${escapeHtml(p.nombre)}</div>
                            <span style="display:inline-block; background:rgba(255,255,255,0.1); padding:2px 8px; border-radius:12px; font-size:12px; margin-top:4px;">💻 ${escapeHtml(p.categoria || 'App')}</span>
                        </div>
                    </div>
                    
                    ${mediaHtml}

                    <div style="padding: 0 5px; margin-bottom: 15px; color: #cbd5e1; font-size: 14px; line-height: 1.5;">
                        ${escapeHtml(p.descripcion)}
                    </div>

                    ${equipo ? `<div style="font-size: 13px; color: #94a3b8; margin-bottom: 8px;"><strong>👥 Equipo:</strong> ${escapeHtml(equipo)}</div>` : ''}
                    ${tech ? `<div style="font-size: 13px; color: #94a3b8; margin-bottom: 15px;"><strong>⚙️ Tecnologías:</strong> ${escapeHtml(tech)}</div>` : ''}

                    <div class="card-files" style="border-top: 1px solid rgba(255,255,255,0.1); padding-top: 15px; display:flex; gap:10px;">
                        ${hasPreview && hasVideo ? `<button class="file-btn" onclick="openViewer('${escapeAttr(getFullUrl(p.videoUrl))}', 'video')">🕹️ Ver Gameplay</button>` : ''}
                        ${hasVideo && !hasPreview ? `<button class="file-btn" onclick="openViewer('${escapeAttr(getFullUrl(p.videoUrl))}', 'video')">🎬 Ver Video Full</button>` : ''}
                        ${hasInforme ? `<button class="file-btn" onclick="openViewer('${escapeAttr(getFullUrl(p.informeUrl))}', 'doc')">📄 Ver Documentación</button>` : ''}
                    </div>
                </div>
            `;
            grid.innerHTML += card;
        });
    } catch (e) {
        console.error(e);
        loading.style.display = 'none';
        showToast('Error cargando proyectos', 'error');
    }
}

// Viewer Logic
const viewerModal = document.getElementById('file-viewer-modal');
const viewerBody = document.getElementById('viewer-body');
document.getElementById('close-viewer').onclick = () => {
    viewerModal.classList.remove('active');
    viewerBody.innerHTML = '';
};

function openViewer(url, type) {
    const embed = getEmbedInfo(url);
    if (embed) {
        const src = embed.muteParam ? embed.src.replace(embed.muteParam, embed.muteParam.replace('=1','=0')) : embed.src;
        viewerBody.innerHTML = `<iframe src="${src}" style="width: 100%; height: 75vh; border: none;" allow="autoplay; encrypted-media" allowfullscreen></iframe>`;
    } else if (type === 'video') {
         viewerBody.innerHTML = `<video src="${escapeAttr(getFullUrl(url))}" controls autoplay style="width: 100%; max-height: 70vh;">
            Tu navegador no soporta video.
        </video>`;
    } else {
        viewerBody.innerHTML = `<iframe src="${getFullUrl(url)}" style="width: 100%; height: 75vh; border: none;"></iframe>`;
    }
    viewerModal.classList.add('active');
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

function showToast(message, type = 'info') {
    const cont = document.getElementById('toast-container');
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    t.textContent = message;
    cont.appendChild(t);
    setTimeout(() => {
        t.classList.add('removing');
        setTimeout(() => t.remove(), 300);
    }, 3500);
}

loadProyectos();
