// Agora logging: enableLogUpload must be the first AgoraRTC call (before registerExtensions in beauty.js, etc.).
if (typeof AgoraRTC !== 'undefined' && typeof AgoraRTC.enableLogUpload === 'function') {
    AgoraRTC.enableLogUpload();
}
if (typeof AgoraRTC !== 'undefined' && typeof AgoraRTC.setLogLevel === 'function') {
    AgoraRTC.setLogLevel(0); // 0 = DEBUG — full API logs (max verbosity; not the SDK default)
}

// Agora client configuration
window.LOCAL_VIDEO_PLAY_CONFIG = { fit: 'contain' };

let client;
let client2;
let localAudioTrack;
let localVideoTrack;
const peers = new Map();
let returnTrack;
let clearIncoming = () => {};
let isDualStreamEnabled = false;
let isVirtualBackgroundEnabled = false;
let isAinsEnabled = false;
let startTime;
let statsInterval;
let speakerInterval;

//Agora net-quality stats
var clientNetQuality = {uplink: 0, downlink: 0};
var clientNetQuality2 = {uplink: 0, downlink: 0};

// Add new variables for virtual background
let lastVirtualBgCost = 0;
let joined = false;
let busy = false;
const published = new Set();

// Add audio profiles configuration
const audioProfiles = [{
    label: "speech_low_quality",
    detail: "16 Khz, mono, 24Kbps",
    value: "speech_low_quality"
}, {
    label: "speech_standard",
    detail: "32 Khz, mono, 24Kbps",
    value: "speech_standard"
}, {
    label: "music_standard",
    detail: "48 Khz, mono, 40 Kbps",
    value: "music_standard"
}, {
    label: "standard_stereo",
    detail: "48 Khz, stereo, 64 Kbps",
    value: "standard_stereo"
}, {
    label: "high_quality",
    detail: "48 Khz, mono, 129 Kbps",
    value: "high_quality"
}, {
    label: "high_quality_stereo",
    detail: "48 Khz, stereo, 192 Kbps",
    value: "high_quality_stereo"
}, {
    label: "320_high",
    detail: "48 Khz, stereo, 320 Kbps",
    value: {
        bitrate: 320,
        sampleRate: 48000,
        sampleSize: 16,
        stereo: true
    }
}];

// Add SVC variables
let isSVCEnabled = false;
let currentSpatialLayer = 3;
let currentTemporalLayer = 3;
let layers = {}; // Add layers object to track per-uid settings

// DOM Elements
const appIdInput = document.getElementById('appId');
const tokenInput = document.getElementById('token');
const channelNameInput = document.getElementById('channelName');
const userIdInput = document.getElementById('userId');
const micSelect = document.getElementById('micSelect');
const cameraSelect = document.getElementById('cameraSelect');
const videoProfileSelect = document.getElementById('videoProfile');
const cloudProxySelect = document.getElementById('cloudProxy');
const geoFenceSelect = document.getElementById('geoFence');
const joinBtn = document.getElementById('joinBtn');
const leaveBtn = document.getElementById('leaveBtn');
const muteMicBtn = document.getElementById('muteMicBtn');
const muteCameraBtn = document.getElementById('muteCameraBtn');
const dualStreamBtn = document.getElementById('dualStreamBtn');
const switchStreamBtn = document.getElementById('switchStreamBtn');
const virtualBgBtn = document.getElementById('virtualBgBtn');
const ainsBtn = document.getElementById('ainsBtn');
const beautyBtn = document.getElementById('beautyBtn');
const watermarkBtn = document.getElementById('watermarkBtn');
const localVideo = document.getElementById('localVideo');
const remoteVideo = document.getElementById('remoteVideo');
// Add new DOM elements for virtual background controls
const virtualBgTypeSelect = document.getElementById('virtualBgType');
const virtualBgColorGroup = document.getElementById('virtualBgColorGroup');
const virtualBgColorInput = document.getElementById('virtualBgColor');
const colorValueDisplay = document.getElementById('colorValue');
const virtualBgImgGroup = document.getElementById('virtualBgImgGroup');
const virtualBgImgUrlInput = document.getElementById('virtualBgImgUrl');
const virtualBgVideoGroup = document.getElementById('virtualBgVideoGroup');
const virtualBgVideoUrlInput = document.getElementById('virtualBgVideoUrl');
const virtualBgBlurGroup = document.getElementById('virtualBgBlurGroup');
const virtualBgBlurSelect = document.getElementById('virtualBgBlur');

// Add new chart variables
let virtualBgCostChart;
let resolutionChart;
let virtualBgCostData;
let resolutionData;
let networkChart;
let fpsChart;
let networkData;
let fpsData;

// Add new DOM elements
const audioProfileSelect = document.getElementById('audioProfile');
const svcControls = document.getElementById('svcControls');
const spatialLayerInput = document.getElementById('spatialLayer');
const temporalLayerInput = document.getElementById('temporalLayer');
const applySVCBtn = document.getElementById('applySVCBtn');

// Load charts independently so a blocked chart CDN never prevents joining.
if (window.google?.charts) {
    google.charts.load('current', { packages: ['corechart'] });
    google.charts.setOnLoadCallback(initializeCharts);
}

function initializeCharts() {
    networkData = new google.visualization.DataTable();
    networkData.addColumn('number', 'Time');
    networkData.addColumn('number', 'Upload');
    networkData.addColumn('number', 'Download');

    fpsData = new google.visualization.DataTable();
    fpsData.addColumn('number', 'Time');
    fpsData.addColumn('number', 'Local FPS');
    fpsData.addColumn('number', 'Remote FPS');

    virtualBgCostData = new google.visualization.DataTable();
    virtualBgCostData.addColumn('number', 'Time');
    virtualBgCostData.addColumn('number', 'Cost');

    resolutionData = new google.visualization.DataTable();
    resolutionData.addColumn('number', 'Time');
    resolutionData.addColumn('number', 'Send Width');
    resolutionData.addColumn('number', 'Send Height');
    resolutionData.addColumn('number', 'Receive Width');
    resolutionData.addColumn('number', 'Receive Height');

    networkChart = new google.visualization.LineChart(document.getElementById('networkQualityChart'));
    fpsChart = new google.visualization.LineChart(document.getElementById('fpsChart'));
    virtualBgCostChart = new google.visualization.LineChart(document.getElementById('virtualBgCostChart'));
    resolutionChart = new google.visualization.LineChart(document.getElementById('resolutionChart'));

    drawCharts();
}

function drawCharts() {
    if (!networkChart || byId('analytics').hidden || !joined) return;
    document.querySelector('.graphs-container').hidden = false;
    const textStyle = { color: '#bebbd1', fontSize: 12 };
    const options = {
        backgroundColor: 'transparent',
        colors: ['#c0a2ff', '#74d9ed', '#fda5b7', '#ffcb8e'],
        titleTextStyle: { color: '#f8f7fd', fontSize: 16 },
        legend: { position: 'bottom', textStyle },
        hAxis: { textPosition: 'none', gridlines: { color: 'transparent' } },
        chartArea: { left: 50, right: 15, top: 45, bottom: 55 }
    };
    for (const [chart, data, title] of [
        [networkChart, networkData, 'Bandwidth (Mbps)'],
        [fpsChart, fpsData, 'Frame rate (fps)'],
        [resolutionChart, resolutionData, 'Resolution (px)'],
        [virtualBgCostChart, virtualBgCostData, 'Virtual background cost']
    ]) {
        chart.draw(data, {
            ...options, title,
            vAxis: { minValue: 0, textStyle, gridlines: { color: '#363343' }, minorGridlines: { count: 0 } }
        });
    }
}

// Video profiles configuration
const videoProfiles = [
    { label: "120p", detail: "160×120, 15fps", value: "120p" },
    { label: "120p_1", detail: "160×120, 15fps", value: "120p_1" },
    { label: "120p_3", detail: "120×120, 15fps", value: "120p_3" },
    { label: "180p", detail: "320×180, 15fps", value: "180p" },
    { label: "180p_1", detail: "320×180, 15fps", value: "180p_1" },
    { label: "180p_3", detail: "180×180, 15fps", value: "180p_3" },
    { label: "180p_4", detail: "240×180, 15fps", value: "180p_4" },
    { label: "240p", detail: "320×240, 15fps", value: "240p" },
    { label: "240p_1", detail: "320×240, 15fps", value: "240p_1" },
    { label: "240p_3", detail: "240×240, 15fps", value: "240p_3" },
    { label: "240p_4", detail: "424×240, 15fps", value: "240p_4" },
    { label: "360p", detail: "640×360, 15fps", value: "360p" },
    { label: "360p_1", detail: "640×360, 15fps", value: "360p_1" },
    { label: "360p_3", detail: "360×360, 15fps", value: "360p_3" },
    { label: "360p_4", detail: "640×360, 30fps", value: "360p_4" },
    { label: "360p_6", detail: "360×360, 30fps", value: "360p_6" },
    { label: "360p_7", detail: "480×360, 15fps", value: "360p_7" },
    { label: "360p_8", detail: "480×360, 30fps", value: "360p_8" },
    { label: "360p_9", detail: "640×360, 15fps", value: "360p_9" },
    { label: "360p_10", detail: "640×360, 24fps", value: "360p_10" },
    { label: "360p_11", detail: "640×360, 24fps", value: "360p_11" },
    { label: "480p", detail: "640×480, 15fps", value: "480p" },
    { label: "480p_1", detail: "640×480, 15fps", value: "480p_1" },
    { label: "480p_2", detail: "640×480, 30fps", value: "480p_2" },
    { label: "480p_3", detail: "480×480, 15fps", value: "480p_3" },
    { label: "480p_4", detail: "640×480, 30fps", value: "480p_4" },
    { label: "480p_6", detail: "480×480, 30fps", value: "480p_6" },
    { label: "480p_8", detail: "848×480, 15fps", value: "480p_8" },
    { label: "480p_9", detail: "848×480, 30fps", value: "480p_9" },
    { label: "480p_10", detail: "640×480, 10fps", value: "480p_10" },
    { label: "720p", detail: "1280×720, 15fps", value: "720p" },
    { label: "720p_1", detail: "1280×720, 15fps", value: "720p_1" },
    { label: "720p_2", detail: "1280×720, 30fps", value: "720p_2" },
    { label: "720p_3", detail: "1280×720, 30fps", value: "720p_3" },
    { label: "720p_auto", detail: "1280×720, 30fps", value: "720p_auto" },
    { label: "720p_5", detail: "960×720, 15fps", value: "720p_5" },
    { label: "720p_6", detail: "960×720, 30fps", value: "720p_6" },
    { label: "1080p", detail: "1920×1080, 15fps", value: "1080p" },
    { label: "1080p_1", detail: "1920×1080, 15fps", value: "1080p_1" },
    { label: "1080p_2", detail: "1920×1080, 30fps", value: "1080p_2" },
    { label: "1080p_3", detail: "1920×1080, 30fps", value: "1080p_3" },
    { label: "1080p_5", detail: "1920×1080, 60fps", value: "1080p_5" }
  ];

// Regions configuration
const regions = [
    { label: "Global", value: "GLOBAL" },
    { label: "Africa", value: "AFRICA" },
    { label: "Asia", value: "ASIA" },
    { label: "China", value: "CHINA" },
    { label: "Europe", value: "EUROPE" },
    { label: "Hong Kong & Macau", value: "HKMC" },
    { label: "India", value: "INDIA" },
    { label: "Japan", value: "JAPAN" },
    { label: "North America", value: "NORTH_AMERICA" },
    { label: "Oceania", value: "OCEANIA" },
    { label: "Oversea", value: "OVERSEA" },
    { label: "South America", value: "SOUTH_AMERICA" },
    { label: "United States", value: "US" }
];

// Proxy modes configuration
const proxyModes = [
    {
        label: "Disabled",
        detail: "Disable Cloud Proxy",
        value: "0",
    },
    {
        label: "UDP Mode",
        detail: "Enable Cloud Proxy via UDP protocol",
        value: "3",
    },
    {
        label: "TCP Mode",
        detail: "Enable Cloud Proxy via TCP/TLS port 443",
        value: "5",
    }
];

const enableSVCCheckbox = byId('enableSVC');

// Initialize Agora client
async function initializeAgoraClient() {
    //AgoraRTC.setParameter("TURN_DOMAIN", "edge.sd-rtn.com");
    // Set WebAudio initialization options
    AgoraRTC.setParameter('WEBAUDIO_INIT_OPTIONS', {
        latencyHint: 0.03,
        sampleRate: 48000,
    });

    AgoraRTC.setParameter("EXPERIMENTS", {"netqSensitivityMode": 1});

    client = AgoraRTC.createClient({ mode: "live", codec: "vp9" });
    client2 = AgoraRTC.createClient({ mode: "live", codec: "vp9" });

    await client.setClientRole("host");
    await client2.setClientRole("audience");

    setupEventHandlers();
}

// Set up event handlers
function setupEventHandlers() {
    // Network quality handlers
    client.on("network-quality", (stats) => {
        //console.log("Network quality changed:", stats);
        clientNetQuality.uplink = stats.uplinkNetworkQuality;
        clientNetQuality.downlink = stats.downlinkNetworkQuality;
    });

    client2.on("network-quality", (stats) => {
        //console.log("Client2 network quality changed:", stats);
        clientNetQuality2.uplink = stats.uplinkNetworkQuality;
        clientNetQuality2.downlink = stats.downlinkNetworkQuality;
    });

    // Connection state handlers
    client.on('connection-state-change', state => {
        if (joined && !busy) {
            byId('status').textContent = state[0] + state.slice(1).toLowerCase();
            byId('status').classList.toggle('online', state === 'CONNECTED');
        }
    });

    // Cloud proxy handlers
    client.on("is-using-cloud-proxy", (isUsing) => {
        console.log("Using cloud proxy:", isUsing);
        showPopup(`Cloud proxy ${isUsing ? "enabled" : "disabled"}`);
    });

    client.on("join-fallback-to-proxy", () => {
        console.log("Falling back to proxy");
        showPopup("Falling back to proxy");
    });

    // Stream type change handler
    client2.on("stream-type-changed", (uid, streamType) => {
        console.log("Stream type changed for user", uid, "to", streamType);
        showPopup(`Stream type changed to ${streamType === 0 ? "high" : "low"} quality`);
    });

    // Each host owns its tile. The second client is a video-only monitor of
    // our own publication, never an audio loop or a replacement for a peer.
    const host = client;
    const monitor = client2;
    let active = true;
    let returnRequest;
    function peerFor(uid) {
        if (!peers.has(uid)) {
            const tile = byId('peerTemplate').content.firstElementChild.cloneNode(true);
            tile.querySelector('.preview-label').textContent = 'Received · ' + uid;
            byId('peers').append(tile);
            peers.set(uid, { tile, player: tile.querySelector('.player') });
        }
        return peers.get(uid);
    }
    function removeTrack(peer, type) {
        if (!peer) return;
        peer[type]?.stop();
        delete peer[type];
        delete peer[type + 'Request'];
        if (type === 'video') {
            peer.player.replaceChildren();
            peer.tile.classList.remove('playing');
            peer.tile.querySelector('.feed-info').textContent = '';
        }
    }
    function removePeer(uid) {
        const peer = peers.get(uid);
        if (!peer) return;
        removeTrack(peer, 'audio');
        removeTrack(peer, 'video');
        peer.tile.remove();
        peers.delete(uid);
    }
    host.on('user-joined', user => {
        if (active && user.uid !== monitor.uid) peerFor(user.uid);
    });
    host.on('user-published', async (user, type) => {
        if (!active || user.uid === monitor.uid || !['audio', 'video'].includes(type)) return;
        const peer = peerFor(user.uid);
        const request = Symbol();
        peer[type + 'Request'] = request;
        try {
            await host.subscribe(user, type);
            if (peer[type + 'Request'] !== request) return;
            const track = user[type + 'Track'];
            if (!track) return;
            if (peer[type] !== track) peer[type]?.stop();
            peer[type] = track;
            if (type === 'audio') track.play();
            else {
                track.play(peer.player, { fit: 'contain' });
                peer.tile.classList.add('playing');
            }
        } catch (error) {
            if (active) showPopup('Could not receive ' + type + ' from ' + user.uid + ': ' + error.message);
        }
    });
    host.on('user-unpublished', (user, type) => {
        if (active) removeTrack(peers.get(user.uid), type);
    });
    host.on('user-left', user => {
        if (active) removePeer(user.uid);
    });

    function clearReturn() {
        returnRequest = null;
        returnTrack?.stop();
        returnTrack = null;
        remoteVideo.replaceChildren();
        byId('returnTile').classList.remove('playing');
        byId('receiveInfo').textContent = '';
    }
    monitor.on('user-published', async (user, type) => {
        if (!active || user.uid !== host.uid || type !== 'video') return;
        const request = returnRequest = Symbol();
        try {
            await monitor.subscribe(user, type);
            if (returnRequest !== request || !user.videoTrack) return;
            if (returnTrack !== user.videoTrack) returnTrack?.stop();
            returnTrack = user.videoTrack;
            returnTrack.play(remoteVideo, { fit: 'contain' });
            byId('returnTile').classList.add('playing');
        } catch (error) {
            if (active) showPopup('Could not receive your return video: ' + error.message);
        }
    });
    monitor.on('user-unpublished', (user, type) => {
        if (active && user.uid === host.uid && type === 'video') clearReturn();
    });
    monitor.on('user-left', user => {
        if (active && user.uid === host.uid) clearReturn();
    });
    clearIncoming = () => {
        active = false;
        for (const uid of peers.keys()) removePeer(uid);
        clearReturn();
    };
}

// Enumerate without prompting for permissions; refresh labels after first capture.
async function getDevices() {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        for (const [select, kind, name] of [[micSelect, 'audioinput', 'microphone'], [cameraSelect, 'videoinput', 'camera']]) {
            const previous = select.value;
            const options = devices.filter(d => d.kind === kind && d.deviceId)
                .map((d, i) => new Option(d.label || name + ' ' + (i + 1), d.deviceId));
            select.replaceChildren(...(options.length ? options : [new Option('Default ' + name, '')]));
            if (options.some(option => option.value === previous)) select.value = previous;
        }
    } catch (error) {
        console.warn('Device list unavailable', error);
    }
}

function syncControls() {
    const video = !!localVideoTrack?.enabled;
    const audio = !!localAudioTrack?.enabled;
    byId('stage').classList.toggle('camera-on', video);
    labelButton(muteCameraBtn, video ? 'camera' : 'cameraOff', video ? 'Turn off camera' : 'Turn on camera');
    labelButton(muteMicBtn, audio ? 'mic' : 'micOff', audio ? 'Mute microphone' : 'Turn on microphone');
    muteCameraBtn.setAttribute('aria-pressed', video);
    muteMicBtn.setAttribute('aria-pressed', audio);
    muteMicBtn.disabled = muteCameraBtn.disabled = busy;
    virtualBgBtn.disabled = watermarkBtn.disabled = busy || !video;
    beautyBtn.disabled = busy || !video || !window.toggleBeauty;
    ainsBtn.disabled = busy || !audio;
    byId('effectHelp').hidden = video && audio;
    enableSVCCheckbox.disabled = joined || busy || !!localVideoTrack;
    audioProfileSelect.disabled = busy || !!localAudioTrack;
    applySVCBtn.disabled = !joined || busy;
    dualStreamBtn.disabled = isSVCEnabled || busy;
    switchStreamBtn.disabled = !isDualStreamEnabled || busy;
    joinBtn.disabled = joined || busy;
    leaveBtn.disabled = !joined || busy;
    byId('setup').hidden = joined;
    byId('live').hidden = byId('peers').hidden = !joined;
    const studio = byId('studio');
    if (studio.classList.contains('in-call') !== joined) {
        if (document.querySelector('.expanded')) expandStage();
        studio.classList.toggle('in-call', joined);
        byId(joined ? 'callDock' : 'stage').append(document.querySelector('.dock'));
        labelButton(byId('expand'), 'expand', joined ? 'Expand all videos' : 'Expand preview');
        if (joined) showPage('studio');
    }
    const sending = video && published.has(localVideoTrack);
    byId('localLabel').textContent = !joined ? 'Local preview' :
        (sending ? 'Sent' : video ? 'Preview only' : 'Camera off') + ' · You (' + client.uid + ')';
    byId('startCamera').hidden = !joined || video;
    byId('startCamera').disabled = busy;
    byId('waitingLabel').textContent = sending ? 'Waiting for return video' : 'No video sent';
    if (!sending) byId('sendInfo').textContent = '';
}

function setConnection(label, pending) {
    busy = pending;
    byId('status').textContent = label;
    byId('status').classList.toggle('online', joined && !busy);
    joinBtn.querySelector('span').textContent = pending && !joined ? 'Joining…' : 'Join channel';
    byId('setup').inert = pending;
    syncControls();
}

// Capture only explicitly enabled devices. A track muted before joining has
// never been published, so publish it the first time it is enabled in a call.
async function publishActiveTracks() {
    const tracks = [localAudioTrack, localVideoTrack].filter(track => track?.enabled && !published.has(track));
    if (!tracks.length) return;
    await client.publish(tracks);
    tracks.forEach(track => published.add(track));
}

async function toggleDevice(kind) {
    if (busy) return;
    const video = kind === 'camera';
    busy = true;
    syncControls();
    try {
        if (!window.AgoraRTC) throw new Error('Agora SDK unavailable. Check your connection and reload.');
        const track = video ? localVideoTrack : localAudioTrack;
        if (track) {
            await track.setEnabled(!track.enabled);
        } else if (video) {
            localVideoTrack = await AgoraRTC.createCameraVideoTrack({
                encoderConfig: videoProfileSelect.value,
                cameraId: cameraSelect.value || undefined,
                scalabiltyMode: isSVCEnabled ? '3SL3TL' : undefined
            });
            window.localVideoTrack = localVideoTrack;
        } else {
            const profile = audioProfileSelect.value;
            localAudioTrack = await AgoraRTC.createMicrophoneAudioTrack({
                encoderConfig: profile.startsWith('{') ? JSON.parse(profile) : profile,
                microphoneId: micSelect.value || undefined
            });
        }
        if (video) {
            localVideo.replaceChildren();
            byId('stage').classList.toggle('camera-on', localVideoTrack.enabled);
            if (localVideoTrack.enabled) localVideoTrack.play('localVideo', window.LOCAL_VIDEO_PLAY_CONFIG);
        }
        if (joined) await publishActiveTracks();
        getDevices();
    } catch (error) {
        showPopup('Could not update ' + kind + ': ' + error.message);
    } finally {
        busy = false;
        syncControls();
    }
}

// Join channel
async function joinChannel() {
    if (joined || busy) return;
    try {
        const appId = appIdInput.value.trim();
        const token = tokenInput.value || null;
        const channelName = channelNameInput.value.trim();
        const uid = userIdInput.value ? parseInt(userIdInput.value) : null;

        if (!appId || !channelName) {
            showPopup("Please enter App ID and Channel Name");
            return;
        }

        if (!window.AgoraRTC) {
            showPopup('Agora SDK unavailable. Check your connection and reload.');
            return;
        }
        setConnection('Connecting', true);
        await initializeAgoraClient();

        // Set region if selected
        if (geoFenceSelect.value !== "GLOBAL") {
            showPopup(`Setting region to ${geoFenceSelect.value}...`);
            AgoraRTC.setArea({areaCode: geoFenceSelect.value});
        }

        // Set proxy mode if selected
        const proxyMode = parseInt(cloudProxySelect.value);
        if (proxyMode > 0) {
            showPopup(`Starting proxy server in ${proxyMode === 3 ? 'UDP' : 'TCP'} mode...`);
            await client.startProxyServer(proxyMode);
            await client2.startProxyServer(proxyMode);
        }

        await client.join(appId, channelName, token, uid);
        if (!isSVCEnabled) await client.enableDualStream();
        isDualStreamEnabled = !isSVCEnabled;
        dualStreamBtn.textContent = isDualStreamEnabled ? 'Disable Dual Stream' : 'SVC enabled';
        switchStreamBtn.textContent = 'Set to Low Quality';
        await publishActiveTracks();
        await client2.join(appId, channelName, token, null);
        byId('liveName').textContent = channelName;
        joined = true;
        startTime = Date.now();
        byId('idleStats').hidden = true;
        byId('overallStats').textContent = 'Collecting session data…';
        byId('overallStats').hidden = false;
        setConnection('Connected', false);
        startStatsMonitoring();
    } catch (error) {
        console.error('Error joining channel:', error);
        clearIncoming();
        await Promise.allSettled([client?.leave(), client2?.leave()]);
        published.clear();
        setConnection('Disconnected', false);
        showPopup('Failed to join channel: ' + error.message);
    }
}

// Leave channel
async function leaveChannel() {
    if (!joined || busy) return;
    setConnection('Leaving', true);
    stopStatsMonitoring();
    try {
        
        // Disable beauty effect (if enabled) before closing the track.
        if (window.isBeautyEnabled && typeof window.toggleBeauty === 'function') {
            try {
                await window.toggleBeauty();
            } catch (e) {
                console.warn("Failed to disable beauty on leave:", e);
            }
        }

        if (window.isWatermarkEnabled && typeof window.disableWatermark === 'function') {
            try {
                await window.disableWatermark();
            } catch (e) {
                console.warn("Failed to disable watermark on leave:", e);
            }
        }

        // Remove processors before closing tracks
        if (localVideoTrack && isVirtualBackgroundEnabled) {
            showPopup("Removing virtual background processor...");
            try {
                // Reuse the toggle logic to ensure we disable + release the processor.
                await toggleVirtualBackground();
                showPopup("Virtual background processor removed");
            } catch (error) {
                console.error("Error removing virtual background processor:", error);
                showPopup("Error removing virtual background processor");
            }
        }
        if (localAudioTrack && isAinsEnabled) {
            showPopup("Removing AINS processor...");
            try {
                await localAudioTrack.unpipe();
                showPopup("AINS processor removed");
            } catch (error) {
                console.error("Error removing AINS processor:", error);
                showPopup("Error removing AINS processor");
            }
        }

        // Stop proxy server if enabled
        const proxyMode = parseInt(cloudProxySelect.value);
        if (proxyMode > 0) {
            showPopup("Stopping proxy server...");
            try {
                await client.stopProxyServer();
                await client2.stopProxyServer();
                showPopup("Proxy server stopped");
            } catch (error) {
                console.error("Error stopping proxy server:", error);
                showPopup("Error stopping proxy server");
            }
        }

        for (const track of [localAudioTrack, localVideoTrack]) {
            track?.stop();
            track?.close();
        }
    } finally {
        clearIncoming();
        await Promise.allSettled([client.leave(), client2.leave()]);
        published.clear();
        joined = false;
        localAudioTrack = localVideoTrack = window.localVideoTrack = null;
        localVideo.replaceChildren();
        isVirtualBackgroundEnabled = window.isVirtualBackgroundEnabled = false;
        isDualStreamEnabled = isAinsEnabled = false;
        virtualBgBtn.textContent = 'Enable Virtual Background';
        ainsBtn.textContent = 'Enable AINS';
        for (const data of [networkData, fpsData, virtualBgCostData, resolutionData]) {
            if (data) data.removeRows(0, data.getNumberOfRows());
        }
        byId('idleStats').hidden = false;
        byId('overallStats').hidden = true;
        document.querySelector('.graphs-container').hidden = true;
        byId('videoStats').hidden = true;
        showMetrics();
        setConnection('Disconnected', false);
        showPopup('Left channel');
    }
}

// Toggle dual stream
async function toggleDualStream() {
    if (!client) return;

    // Prevent toggling if SVC is enabled
    if (isSVCEnabled) {
        showPopup("Cannot enable dual stream while SVC is enabled");
        return;
    }

    try {
        if (!isDualStreamEnabled) {
            await client.enableDualStream();
            isDualStreamEnabled = true;
            dualStreamBtn.textContent = "Disable Dual Stream";
        } else {
            await client.disableDualStream();
            isDualStreamEnabled = false;
            dualStreamBtn.textContent = "Enable Dual Stream";
        }
    } catch (error) {
        showPopup("Could not change dual stream");
    } finally {
        syncControls();
    }
}

// Switch stream quality
async function switchStream() {
    if (!client2 || !client2.remoteUsers.length) {
        showPopup("No remote user to switch stream");
        return;
    }

    const remoteUser = client2.remoteUsers.find(user => user.uid === client.uid);
    if (!remoteUser) {
        showPopup("Remote user not found");
        return;
    }

    try {
        // Get current stream type from button text
        const currentText = switchStreamBtn.textContent;
        let newStreamType;
        let newButtonText;

        if (currentText === "Set to High Quality") {
            newStreamType = 0; // High quality
            newButtonText = "Set to Low Quality";
        } else if (currentText === "Set to Low Quality") {
            newStreamType = 1; // Low quality
            newButtonText = "Set to High Quality";
        }
        
        // Set the stream type for the remote user
        await client2.setRemoteVideoStreamType(remoteUser.uid, newStreamType);
        
        switchStreamBtn.textContent = newButtonText;
        showPopup(`Switched to ${newStreamType === 0 ? "high" : "low"} quality stream`);
    } catch (error) {
        console.error("Error switching stream:", error);
        showPopup("Failed to switch stream quality");
    }
}

// Helper function to load media with CORS handling
async function loadMediaWithCORS(url, type) {
    try {
        if (type === 'img') {
            const img = new Image();
            img.crossOrigin = "anonymous";
            img.src = url;
            await new Promise((resolve, reject) => {
                img.onload = resolve;
                img.onerror = reject;
            });
            return img;
        } else if (type === 'video') {
            const video = document.createElement('video');
            video.crossOrigin = "anonymous";
            video.src = url;
            video.loop = true;
            video.muted = true;
            await new Promise((resolve, reject) => {
                video.onloadeddata = resolve;
                video.onerror = reject;
            });
            return video;
        }
    } catch (error) {
        console.error(`Error loading ${type}:`, error);
        throw new Error(`Failed to load ${type}. Make sure the URL is CORS-enabled.`);
    }
}

// Add new function to update virtual background
async function updateVirtualBackground() {
    if (!localVideoTrack || !isVirtualBackgroundEnabled) return;

    try {
        // Get the current processor
        // When Beauty + Virtual Background are both used, the VB processor may not be
        // the one referenced by `localVideoTrack.processor`, so prefer our shared reference.
        const processor = window.virtualBackgroundProcessor || localVideoTrack.processor;
        if (!processor) return;

        // Set options based on selected type
        const options = {
            type: virtualBgTypeSelect.value,
            fit: 'cover'
        };

        switch (virtualBgTypeSelect.value) {
            case 'color':
                options.color = virtualBgColorInput.value;
                break;
            case 'img':
                try {
                    options.source = await loadMediaWithCORS(virtualBgImgUrlInput.value, 'img');
                } catch (error) {
                    showPopup(error.message);
                    return;
                }
                break;
            case 'video':
                try {
                    options.source = await loadMediaWithCORS(virtualBgVideoUrlInput.value, 'video');
                } catch (error) {
                    showPopup(error.message);
                    return;
                }
                break;
            case 'blur':
                options.blurDegree = parseInt(virtualBgBlurSelect.value);
                break;
            case 'none':
                // No additional options needed
                break;
        }

        // Update the processor options
        processor.setOptions(options);
        showPopup("Virtual background updated");
    } catch (error) {
        console.error("Error updating virtual background:", error);
        showPopup("Failed to update virtual background");
    }
}

// Toggle virtual background
async function toggleVirtualBackground() {
    if (!localVideoTrack) {
        console.log("No local video track available");
        showPopup("No video track available");
        return;
    }

    try {
        if (!isVirtualBackgroundEnabled) {
            console.log("Enabling virtual background...");
            showPopup("Enabling virtual background...");
            
            // Create and register virtual background extension
            const vb = new VirtualBackgroundExtension();
            AgoraRTC.registerExtensions([vb]);
            
            // Create processor
            const processor = await vb.createProcessor();
            
            // Set up event handlers
            processor.eventBus.on("PERFORMANCE_WARNING", () => {
                console.warn("Performance warning!");
                showPopup("VirtualBackground performance warning!");
            });
            processor.eventBus.on("cost", (cost) => {
                console.warn(`cost of vb is ${cost}`);
                lastVirtualBgCost = cost;
            });
            processor.onoverload = async () => {
                console.log("overload!");
                showPopup("VirtualBackground overload!");
            };

            // Initialize processor
            try {
                await processor.init("not_needed");
            } catch (error) {
                console.error(error);
                showPopup("Failed to initialize virtual background");
                return;
            }

            // Set options based on selected type
            const options = {
                type: virtualBgTypeSelect.value,
                fit: 'cover'
            };

            switch (virtualBgTypeSelect.value) {
                case 'color':
                    options.color = virtualBgColorInput.value;
                    break;
                case 'img':
                    try {
                        options.source = await loadMediaWithCORS(virtualBgImgUrlInput.value, 'img');
                    } catch (error) {
                        showPopup(error.message);
                        return;
                    }
                    break;
                case 'video':
                    try {
                        options.source = await loadMediaWithCORS(virtualBgVideoUrlInput.value, 'video');
                    } catch (error) {
                        showPopup(error.message);
                        return;
                    }
                    break;
                case 'blur':
                    options.blurDegree = parseInt(virtualBgBlurSelect.value);
                    break;
                case 'none':
                    // No additional options needed
                    break;
            }

            processor.setOptions(options);
            // Enable once inside rebuildVideoPipeline (avoids double-enable flicker)

            // Store for the shared effect pipeline (beauty.js).
            window.virtualBackgroundProcessor = processor;

            isVirtualBackgroundEnabled = true;
            window.isVirtualBackgroundEnabled = true;
            virtualBgBtn.textContent = "Disable Virtual Background";

            // Let the pipeline helper wire processors (supports Beauty + VB together).
            if (window.rebuildVideoPipeline) {
                await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
                await window.rebuildVideoPipeline();
            }

            showPopup("Virtual background enabled");
        } else {
            console.log("Disabling virtual background...");
            showPopup("Disabling virtual background...");

            // Prefer our shared reference (used by beauty.js pipeline).
            const processor = window.virtualBackgroundProcessor || localVideoTrack.processor;

            // Update state/UI before rebuilding pipeline.
            isVirtualBackgroundEnabled = false;
            window.isVirtualBackgroundEnabled = false;

            // VB cost events may stop arriving; force the chart to fall back to 0.
            lastVirtualBgCost = 0;
            virtualBgBtn.textContent = "Enable Virtual Background";

            // Clean up processors first to ensure a clean state.
            if (window.cleanupProcessors) {
                await window.cleanupProcessors();
            }

            // Disable + release the VB processor (cleanupProcessors disables/unpipes but doesn't release).
            if (processor) {
                await processor.disable();
                await processor.release();
                window.virtualBackgroundProcessor = null;
            }

            // Rebuild with remaining processors (e.g. Beauty-only chain).
            if (window.rebuildVideoPipeline) {
                await window.rebuildVideoPipeline();
            }

            showPopup("Virtual background disabled");
        }
    } catch (error) {
        console.error("Error toggling virtual background:", error);
        showPopup("Failed to toggle virtual background");
    }
}

// Toggle AINS
async function toggleAins() {
    if (!localAudioTrack) {
        console.log("No local audio track available");
        showPopup("No audio track available");
        return;
    }

    try {
        if (!isAinsEnabled) {
            console.log("Enabling AINS...");
            showPopup("Enabling AINS...");
            
            // Create and register AINS extension
            const denoiser = new AIDenoiser.AIDenoiserExtension({
                assetsPath: 'https://agora-packages.s3.us-west-2.amazonaws.com/ext/aidenoiser/external'
            });
            AgoraRTC.registerExtensions([denoiser]);
            
            denoiser.onloaderror = (e) => {
                console.error(e);
                showPopup("AINS load error");
            };

            // Create processor
            const processor = denoiser.createProcessor();
            
            // Set up event handlers
            processor.onoverload = async (elapsedTimeInMs) => {
                console.log(`"overload!!! elapsed: ${elapsedTimeInMs}`);
                showPopup(`AINS overload after ${elapsedTimeInMs}ms`);
                try {
                    await processor.disable();
                    isAinsEnabled = false;
                    ainsBtn.textContent = "Enable AINS";
                    showPopup("AINS disabled due to overload");
                } catch (error) {
                    console.error("disable AIDenoiser failure");
                    showPopup("Failed to disable AINS after overload");
                }
            };

            // Pipe the processor
            await localAudioTrack.pipe(processor).pipe(localAudioTrack.processorDestination);
            
            // Enable and configure
            try {
                await processor.enable();
                await processor.setLevel("AGGRESSIVE");
                isAinsEnabled = true;
                ainsBtn.textContent = "Disable AINS";
                showPopup("AINS enabled successfully");
            } catch (error) {
                console.error("enable AIDenoiser failure");
                showPopup("Failed to enable AINS");
            }
        } else {
            console.log("Disabling AINS...");
            showPopup("Disabling AINS...");
            await localAudioTrack.unpipe();
            isAinsEnabled = false;
            ainsBtn.textContent = "Enable AINS";
            showPopup("AINS disabled successfully");
        }
    } catch (error) {
        console.error("Error toggling AINS:", error);
        showPopup("Error toggling AINS");
    }
}

// Start stats monitoring
function startStatsMonitoring() {
    // Keep the speaking animation in the label, outside the video pixels.
    speakerInterval = setInterval(() => {
        byId('localLabel').classList.toggle('speaking',
            !!localAudioTrack?.enabled && localAudioTrack.getVolumeLevel?.() > 0.08);
        for (const peer of peers.values()) {
            peer.tile.querySelector('.preview-label').classList.toggle('speaking',
                peer.audio?.getVolumeLevel?.() > 0.08);
        }
    }, 160);
    statsInterval = setInterval(async () => {
        try {
            const clientStats = await client.getRTCStats();
            const clientStats2 = await client2.getRTCStats();
            const localVideoStats = await client.getLocalVideoStats();
            
            // Get remote stats for the specific user
            let remoteVideoStats = {};
            const remoteUser = client2.remoteUsers.find(user => user.uid === client.uid);
            if (remoteUser) {
                remoteVideoStats = await client2.getRemoteVideoStats()[remoteUser.uid];
            }
            
            if (joined && statsInterval) updateStats(clientStats, clientStats2, localVideoStats, remoteVideoStats);
        } catch (error) {
            console.error("Error getting stats:", error);
        }
    }, 1000);
}

// Stop stats monitoring
function stopStatsMonitoring() {
    clearInterval(speakerInterval);
    byId('localLabel').classList.remove('speaking');
    if (statsInterval) {
        clearInterval(statsInterval);
        statsInterval = null;
    }
}

// Update stats display
function updateStats(clientStats, clientStats2, localVideoStats, remoteVideoStats) {
    const duration = Math.floor((Date.now() - startTime) / 1000);

    // Expose current outgoing send resolution so watermark auto-corners can follow profile changes.
    window.currentSendResolutionWidth = Number(localVideoStats?.sendResolutionWidth) || 0;
    window.currentSendResolutionHeight = Number(localVideoStats?.sendResolutionHeight) || 0;
    if (window.maybeRefreshWatermarkLayoutForResolutionChange) {
        Promise.resolve(window.maybeRefreshWatermarkLayoutForResolutionChange()).catch(() => {});
    }
    
    const local = localVideoTrack?.enabled && published.has(localVideoTrack) ? localVideoStats || {} : {};
    const remote = remoteVideoStats || {};
    showMetrics(duration, local.sendBitrate, local.sendFrameRate, clientStats.RTT, local.currentPacketLossRate);
    const metric = (value, unit = '', scale = 1) => Number.isFinite(value)
        ? (value * scale).toLocaleString('en-US', {maximumFractionDigits: 3}) + unit : '—';
    const resolution = (width, height) => width && height ? width + ' × ' + height : '—';
    function describeFeed(stats, direction) {
        const width = stats?.[direction + 'ResolutionWidth'];
        const height = stats?.[direction + 'ResolutionHeight'];
        const fps = stats?.[direction + 'FrameRate'];
        return [width && height ? resolution(width, height) : '', fps ? fps + ' fps' : ''].filter(Boolean).join(' · ');
    }
    byId('sendInfo').textContent = describeFeed(local, 'send');
    byId('receiveInfo').textContent = describeFeed(remote, 'receive');
    if (peers.size) {
        const incoming = client.getRemoteVideoStats?.() || {};
        for (const [uid, peer] of peers) {
            peer.tile.querySelector('.feed-info').textContent = peer.video ? describeFeed(incoming[uid], 'receive') : '';
        }
    }
    function display(id, values) {
        const lines = Object.entries(values).map(([label, value]) => {
            const line = document.createElement('div');
            line.textContent = label + ': ' + value;
            return line;
        });
        byId(id).replaceChildren(...lines);
    }
    display('overallStats', {
        'Local UID': client.uid, 'Host count': clientStats.UserCount ?? '—',
        'Available bandwidth': metric(clientStats.OutgoingAvailableBandwidth, ' Mbps', .001),
        'Link status': navigator.onLine ? 'Online' : 'Offline'
    });
    byId('videoStats').hidden = false;
    display('localVideoStats', {
        'Capture FPS': metric(local.captureFrameRate), 'Send FPS': metric(local.sendFrameRate),
        'Encode delay': metric(local.encodeDelay, ' ms'),
        Resolution: resolution(local.sendResolutionWidth, local.sendResolutionHeight),
        Bitrate: metric(local.sendBitrate, ' Mbps', 1e-6), Jitter: metric(local.sendJitterMs, ' ms'),
        RTT: metric(local.sendRttMs, ' ms'), 'Packet loss': metric(local.currentPacketLossRate, '%'),
        'Network quality': clientNetQuality.uplink
    });
    display('remoteVideoStats', {
        'Receive FPS': metric(remote.receiveFrameRate), 'Decode FPS': metric(remote.decodeFrameRate),
        'Render FPS': metric(remote.renderFrameRate),
        Resolution: resolution(remote.receiveResolutionWidth, remote.receiveResolutionHeight),
        Bitrate: metric(remote.receiveBitrate, ' Mbps', 1e-6),
        'Receive delay': metric(remote.receiveDelay, ' ms'), 'Packets lost': metric(remote.receivePacketsLost),
        'End-to-end delay': metric(remote.end2EndDelay, ' ms'), 'Transport delay': metric(remote.transportDelay, ' ms'),
        'Freeze rate': metric(remote.freezeRate, '%'), 'Total freeze time': metric(remote.totalFreezeTime, ' s'),
        'Network quality': clientNetQuality2.downlink
    });
    if (!networkData) return;
    const time = (Date.now() - startTime) / 1000;

    for (const [data, ...values] of [
        [networkData, clientStats.SendBitrate / 1e6, clientStats2.RecvBitrate / 1e6],
        [fpsData, local.sendFrameRate, remote.receiveFrameRate],
        [resolutionData, local.sendResolutionWidth, local.sendResolutionHeight, remote.receiveResolutionWidth, remote.receiveResolutionHeight],
        [virtualBgCostData, isVirtualBackgroundEnabled ? lastVirtualBgCost : 0]
    ]) {
        data.addRow([time, ...values.map(value => Number.isFinite(value) ? value : null)]);
        if (data.getNumberOfRows() > 60) data.removeRow(0);
    }
    drawCharts();
}

document.addEventListener('DOMContentLoaded', () => {
    // Populate video profiles
    if (videoProfileSelect) {
        videoProfileSelect.innerHTML = videoProfiles.map(profile => 
            `<option value="${profile.value}" title="${profile.detail}" ${profile.value === "720p_3" ? "selected" : ""}>${profile.label}</option>`
        ).join('');
    }

    // Populate regions
    if (geoFenceSelect) {
        geoFenceSelect.innerHTML = regions.map(region => 
            `<option value="${region.value}">${region.label}</option>`
        ).join('');
    }

    // Populate proxy modes
    if (cloudProxySelect) {
        cloudProxySelect.innerHTML = proxyModes.map(mode => 
            `<option value="${mode.value}" title="${mode.detail}">${mode.label}</option>`
        ).join('');
    }

    // Populate audio profiles
    if (audioProfileSelect) {
        audioProfileSelect.innerHTML = audioProfiles.map(profile => 
            `<option value='${typeof profile.value === 'string' ? profile.value : JSON.stringify(profile.value)}' title="${profile.detail}" ${profile.value === "speech_standard" ? "selected" : ""}>${profile.label}</option>`
        ).join('');
    }

    // Get devices
    getDevices();

    // Add event listeners
    byId('setup').addEventListener('submit', event => {
        event.preventDefault();
        joinChannel();
    });
    leaveBtn.addEventListener('click', leaveChannel);
    muteMicBtn.addEventListener('click', () => toggleDevice('microphone'));
    byId('startCamera').addEventListener('click', () => toggleDevice('camera'));
    muteCameraBtn.addEventListener('click', () => toggleDevice('camera'));
    if (dualStreamBtn) dualStreamBtn.addEventListener('click', toggleDualStream);
    if (switchStreamBtn) switchStreamBtn.addEventListener('click', switchStream);
    if (virtualBgBtn) virtualBgBtn.addEventListener('click', toggleVirtualBackground);
    if (ainsBtn) ainsBtn.addEventListener('click', toggleAins);
    if (watermarkBtn) {
        watermarkBtn.addEventListener('click', async () => {
            if (window.toggleWatermark) {
                await window.toggleWatermark();
            } else {
                showPopup('Watermark module not loaded');
            }
        });
    }
    for (const select of [cameraSelect, micSelect]) {
        select.addEventListener('change', async () => {
            const track = select === cameraSelect ? localVideoTrack : localAudioTrack;
            if (!track || !select.value) return;
            try {
                await track.setDevice(select.value);
                if (select === cameraSelect && isVirtualBackgroundEnabled) await updateVirtualBackground();
            } catch (error) {
                showPopup('Device switch failed: ' + error.message);
            }
        });
    }
    window.initBeautyControls?.();
    syncControls();
    window.addEventListener('resize', drawCharts);
    videoProfileSelect.addEventListener('change', async () => {
        if (!localVideoTrack) return;
        try {
            await localVideoTrack.setEncoderConfiguration(videoProfileSelect.value);
        } catch (error) {
            showPopup('Could not apply video profile: ' + error.message);
        }
    });

    // Add event listeners for virtual background controls
    virtualBgTypeSelect.addEventListener('change', async () => {
        // Hide all groups first
        virtualBgColorGroup.style.display = 'none';
        virtualBgImgGroup.style.display = 'none';
        virtualBgVideoGroup.style.display = 'none';
        virtualBgBlurGroup.style.display = 'none';

        // Show relevant group based on selection
        switch (virtualBgTypeSelect.value) {
            case 'color':
                virtualBgColorGroup.style.display = 'flex';
                break;
            case 'img':
                virtualBgImgGroup.style.display = 'flex';
                break;
            case 'video':
                virtualBgVideoGroup.style.display = 'flex';
                break;
            case 'blur':
                virtualBgBlurGroup.style.display = 'flex';
                break;
        }

        // If virtual background is enabled, update it with new type
        if (isVirtualBackgroundEnabled) {
            await updateVirtualBackground();
        }
    });

    // Add event listeners for virtual background controls
    virtualBgColorInput.addEventListener('input', async (e) => {
        colorValueDisplay.textContent = e.target.value;
        if (isVirtualBackgroundEnabled) {
            await updateVirtualBackground();
        }
    });

    virtualBgImgUrlInput.addEventListener('input', async () => {
        if (isVirtualBackgroundEnabled) {
            await updateVirtualBackground();
        }
    });

    virtualBgVideoUrlInput.addEventListener('input', async () => {
        if (isVirtualBackgroundEnabled) {
            await updateVirtualBackground();
        }
    });

    virtualBgBlurSelect.addEventListener('input', async (e) => {
        const value = parseInt(e.target.value);
        const blurValue = document.getElementById('blurValue');
        blurValue.textContent = value === 1 ? 'Low' : value === 2 ? 'Medium' : 'High';
        if (isVirtualBackgroundEnabled) {
            await updateVirtualBackground();
        }
    });

    enableSVCCheckbox.addEventListener('change', () => {
        isSVCEnabled = enableSVCCheckbox.checked;
        svcControls.style.display = isSVCEnabled ? 'flex' : 'none';
        if (isSVCEnabled && window.AgoraRTC) {
            AgoraRTC.setParameter('SVC', ['vp9']);
            AgoraRTC.setParameter('ENABLE_AUT_CC', true);
        }
    });

    // Add event listeners for SVC sliders
    document.getElementById('spatialLayer').addEventListener('input', (e) => {
        document.getElementById('spatialValue').textContent = e.target.value;
    });

    document.getElementById('temporalLayer').addEventListener('input', (e) => {
        document.getElementById('temporalValue').textContent = e.target.value;
    });

    // Add event listener for apply button
    document.getElementById('applySVCBtn').addEventListener('click', updateSVCLayers);
});

// Add function to update SVC layers
async function updateSVCLayers() {
    if (!client2 || !client2.remoteUsers.length || !isSVCEnabled) {
        showPopup("Cannot update SVC layers - no remote user or SVC not enabled");
        return;
    }

    const remoteUser = client2.remoteUsers.find(user => user.uid === client.uid);
    if (!remoteUser) {
        showPopup("Remote user not found");
        return;
    }

    try {
        const spatialLayer = parseInt(document.getElementById('spatialLayer').value);
        const temporalLayer = parseInt(document.getElementById('temporalLayer').value);

        // Update layers object
        layers[remoteUser.uid] = {
            spatialLayer: spatialLayer,
            temporalLayer: temporalLayer
        };

        // Apply the new layers
        await client2.pickSVCLayer(remoteUser.uid, {
            spatialLayer: spatialLayer,
            temporalLayer: temporalLayer
        });

        currentSpatialLayer = spatialLayer;
        currentTemporalLayer = temporalLayer;
        showPopup(`Updated SVC layers - Spatial: ${spatialLayer}, Temporal: ${temporalLayer}`);
    } catch (error) {
        console.error("Error updating SVC layers:", error);
        showPopup("Failed to update SVC layers");
    }
}
