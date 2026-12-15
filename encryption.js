// Media encryption helpers (ported from octopiencryption).
// Applied via client.setEncryptionConfig after createClient, before join.

function base64ToUint8Array(string) {
    const raw = window.atob(string);
    const result = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i += 1) {
        result[i] = raw.charCodeAt(i);
    }
    return result;
}

function hex2ascii(hexx) {
    const hex = hexx.toString();
    let str = '';
    for (let i = 0; i < hex.length; i += 2) {
        str += String.fromCharCode(parseInt(hex.substr(i, 2), 16));
    }
    return str;
}

function generateHexKey(bytes = 32) {
    const array = new Uint8Array(bytes);
    window.crypto.getRandomValues(array);
    return Array.from(array).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function generateBase64Salt(bytes = 32) {
    const array = new Uint8Array(bytes);
    window.crypto.getRandomValues(array);
    return btoa(String.fromCharCode(...array));
}

function isGcm2Mode(mode) {
    return mode === 'aes-128-gcm2' || mode === 'aes-256-gcm2';
}

/**
 * Apply encryption to one or more Agora clients.
 * When encryption is not enabled in the UI, clears config to none.
 * @param {Array} clients
 * @returns {Promise<boolean>} false if validation failed
 */
async function applyEncryptionToClients(clients) {
    const enableEl = document.getElementById('enableEncryption');
    const enabled = enableEl && enableEl.checked;

    if (!enabled) {
        for (const c of clients) {
            if (c) await c.setEncryptionConfig('none', 'none');
        }
        return true;
    }

    const mode = document.getElementById('encryptionMode').value;
    const secret = document.getElementById('encryptionSecret').value.trim();
    const saltInput = document.getElementById('encryptionSalt').value.trim();
    const encryptDataStream = document.getElementById('encryptDataStream').checked;

    if (!secret) {
        if (window.showPopup) window.showPopup('Please enter an encryption secret (or generate a key)');
        return false;
    }

    if (isGcm2Mode(mode) && !saltInput) {
        if (window.showPopup) window.showPopup('Please enter a salt for GCM2 mode (or generate one)');
        return false;
    }

    const asciiSecret = hex2ascii(secret);

    for (const c of clients) {
        if (!c) continue;
        if (isGcm2Mode(mode)) {
            const salt = base64ToUint8Array(saltInput);
            await c.setEncryptionConfig(mode, asciiSecret, salt, encryptDataStream);
        } else {
            await c.setEncryptionConfig(mode, asciiSecret);
        }
        c.on('crypt-error', (error) => {
            console.error('Encryption error:', error);
            if (window.showPopup) window.showPopup(`Encryption error: ${error.message || error}`);
        });
    }

    return true;
}

async function clearEncryptionOnClients(clients) {
    for (const c of clients) {
        if (!c) continue;
        try {
            await c.setEncryptionConfig('none', 'none');
        } catch (e) {
            console.warn('Failed to clear encryption:', e);
        }
    }
}

function updateEncryptionFieldVisibility() {
    const enableEl = document.getElementById('enableEncryption');
    const fields = document.getElementById('encryptionFields');
    const saltGroup = document.getElementById('encryptionSaltGroup');
    const dataStreamGroup = document.getElementById('encryptDataStreamGroup');
    const modeEl = document.getElementById('encryptionMode');

    if (!enableEl || !fields) return;

    fields.hidden = !enableEl.checked;
    const gcm2 = enableEl.checked && modeEl && isGcm2Mode(modeEl.value);
    if (saltGroup) saltGroup.hidden = !gcm2;
    if (dataStreamGroup) dataStreamGroup.hidden = !gcm2;
}

function initEncryptionUi() {
    const enableEl = document.getElementById('enableEncryption');
    const modeEl = document.getElementById('encryptionMode');
    const generateKeyBtn = document.getElementById('generateKeyBtn');
    const generateSaltBtn = document.getElementById('generateSaltBtn');

    if (enableEl) {
        enableEl.addEventListener('change', updateEncryptionFieldVisibility);
    }
    if (modeEl) {
        modeEl.addEventListener('change', updateEncryptionFieldVisibility);
    }
    if (generateKeyBtn) {
        generateKeyBtn.addEventListener('click', () => {
            document.getElementById('encryptionSecret').value = generateHexKey();
            if (window.showPopup) window.showPopup('Generated encryption key');
        });
    }
    if (generateSaltBtn) {
        generateSaltBtn.addEventListener('click', () => {
            document.getElementById('encryptionSalt').value = generateBase64Salt();
            if (window.showPopup) window.showPopup('Generated encryption salt');
        });
    }

    updateEncryptionFieldVisibility();
}

window.CatEncryption = {
    applyEncryptionToClients,
    clearEncryptionOnClients,
    initEncryptionUi,
    updateEncryptionFieldVisibility,
    generateHexKey,
    generateBase64Salt,
    hex2ascii,
    base64ToUint8Array,
};
