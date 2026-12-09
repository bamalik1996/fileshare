/*
 * Homepage share tool (extracted from home.blade.php so browsers can cache it).
 * Server values come from window.ATS_HOME, rendered inline by home.blade.php.
 * Loaded with `defer`: it runs after jQuery and before DOMContentLoaded.
 */
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

let selectedFiles = new Set();
var shareHasPassword = window.ATS_HOME.shareHasPassword;

function getShareUuid() {
    var app = document.getElementById('airtoshare-app');
    if (!app) return null;
    var uuid = app.getAttribute('data-airtoshare-share-uuid');
    return uuid && uuid.length > 0 ? uuid : null;
}

function setShareUuid(uuid) {
    if (!uuid) return;
    var app = document.getElementById('airtoshare-app');
    if (app) app.setAttribute('data-airtoshare-share-uuid', uuid);
}

function getSharePageUrl() {
    var uuid = getShareUuid();
    if (!uuid) return null;
    return window.location.origin + '/s/' + uuid;
}

function copyToClipboard(text, onSuccess) {
    if (!text || !navigator.clipboard) {
        showToast('error', 'Copy failed', 'Could not copy to clipboard.');
        return;
    }
    navigator.clipboard.writeText(text).then(function () {
        if (typeof onSuccess === 'function') onSuccess();
        else showToast('success', 'Copied!', 'Link copied to clipboard.');
    }).catch(function () {
        showToast('error', 'Copy failed', 'Could not copy to clipboard.');
    });
}

var SHARE_LINK_HINT_OPEN = 'Copy this link and send it to anyone. They can open your text and files in any browser — no password needed.';
var SHARE_LINK_HINT_PROTECTED = 'Send this link to others. They must enter your password first — share the password separately (WhatsApp, SMS, etc.), not in the link.';

function updateShareLinkPanel() {
    var panel = document.getElementById('shareLinkPanel');
    var input = document.getElementById('sharePageLinkInput');
    if (!panel || !input) return;

    var app = document.getElementById('airtoshare-app');
    if (app && app.getAttribute('data-airtoshare-viewing') === '1') {
        panel.classList.add('hidden');
        return;
    }

    var url = getSharePageUrl();
    if (!url) {
        panel.classList.add('hidden');
        return;
    }

    input.value = url;
    panel.classList.remove('hidden');

    var badge = document.getElementById('shareLinkPasswordBadge');
    var hint = document.getElementById('shareLinkPanelHint');

    if (shareHasPassword) {
        if (badge) badge.classList.remove('hidden');
        if (hint) hint.textContent = SHARE_LINK_HINT_PROTECTED;
        if (app) app.setAttribute('data-airtoshare-has-password', '1');
        panel.classList.add('share-link-panel--protected');
    } else {
        if (badge) badge.classList.add('hidden');
        if (hint) hint.textContent = SHARE_LINK_HINT_OPEN;
        if (app) app.removeAttribute('data-airtoshare-has-password');
        panel.classList.remove('share-link-panel--protected');
    }
}

function refreshQrModalContent() {
    var shareUrl = getSharePageUrl();
    var display = document.getElementById('qrShareUrlDisplay');
    var line = document.getElementById('qrShareUrlLine');
    var instructions = document.getElementById('qrInstructions');
    var qrcodeDiv = document.getElementById('qrcode');
    var uuid = getShareUuid();

    if (shareUrl && display && line) {
        display.textContent = shareUrl;
        line.classList.remove('hidden');
    } else if (line) {
        line.classList.add('hidden');
    }

    if (instructions) {
        instructions.innerHTML = shareUrl
            ? '<strong>Scan this QR code</strong> to open your share link on another phone or computer.'
            : '<strong>Scan this QR code</strong> to open AirToShare on another device on the same network.';
    }

    if (!qrcodeDiv) return;

    var slot = document.querySelector('[data-qr-slot]');
    var qrImg = document.querySelector('[data-qr-image]');

    if (slot && qrImg && uuid) {
        qrImg.src = window.ATS_HOME.qrBaseUrl + '/' + encodeURIComponent(uuid);
        slot.classList.remove('hidden');
        qrcodeDiv.innerHTML = '';
        qrcodeDiv.style.display = 'none';
        return;
    }

    qrcodeDiv.style.display = '';
    qrcodeDiv.innerHTML = '';

    if (typeof QRCode !== 'undefined') {
        new QRCode(qrcodeDiv, {
            text: shareUrl || window.location.origin + '/',
            width: 200,
            height: 200,
            colorDark: '#0ea5e9',
            colorLight: '#ffffff',
            correctLevel: QRCode.CorrectLevel.H
        });
    } else {
        qrcodeDiv.innerHTML = '<p class="qr-loading-text">QR Code loading...</p>';
    }
}

function openShareQrModal() {
    $('#qrModal').addClass('show');
    refreshQrModalContent();
}

function setupShareLinkPanel() {
    $('#copySharePageLinkBtn').on('click', function () {
        var url = getSharePageUrl();
        if (!url) {
            showToast('info', 'No link yet', 'Save text or upload a file first to get your share link.');
            return;
        }
        var btn = $(this);
        copyToClipboard(url, function () {
            btn.find('span').text('Copied!');
            btn.addClass('success');
            showToast('success', 'Link copied!', 'Send this link to open your share.');
            setTimeout(function () {
                btn.find('span').text('Copy link');
                btn.removeClass('success');
            }, 2000);
        });
    });

    $('#openShareLinkQrBtn, #showQRBtn').on('click', function () {
        if (!getSharePageUrl()) {
            showToast('info', 'No share yet', 'Save text or upload a file first — then share the link or QR code.');
            openShareQrModal();
            return;
        }
        openShareQrModal();
    });
}

function initializeApp() {
    var app = document.getElementById('airtoshare-app');
    var isViewing = app && app.getAttribute('data-airtoshare-viewing') === '1';
    var hasBoundMedia = app && app.getAttribute('data-airtoshare-bound-media') === '1';

    if (isViewing) {
        setupViewerMode();
    } else if (hasBoundMedia) {
        seedBoundShareMedia();
        loadIpInfo();
        loadUploadLimits();
    } else {
        loadIpInfo();
        loadUploadLimits();
        fetchText();
        fetchMedia();
    }

    setupEventListeners();
    setupFaqAccordion();
    setupRealtimeBridge();

    // Restore saved active tab from localStorage
    const savedTab = localStorage.getItem('airtoshare-active-tab');
    if (savedTab && (savedTab === 'text' || savedTab === 'file')) {
        switchTab(savedTab);
    }
}

/** In-memory file map for /s/{uuid} pages (viewer or owner bound). */
var boundShareFiles = {};

function isBoundSharePage() {
    var app = document.getElementById('airtoshare-app');
    return !!(app && (
        app.getAttribute('data-airtoshare-viewing') === '1' ||
        app.getAttribute('data-airtoshare-bound-media') === '1'
    ));
}

function normalizeBoundFile(file) {
    var url = file.url || file.original_url || '';
    var preview = file.preview_url || file.url || file.original_url || url;
    return {
        uuid: file.uuid,
        name: file.name,
        size: file.size,
        mime_type: file.mime_type,
        original_url: url,
        preview_url: preview,
    };
}

function renderBoundShareFiles() {
    displayFiles(boundShareFiles);
    $('#fileCount').text(Object.keys(boundShareFiles).length);
}

function seedBoundShareMedia() {
    var viewerMedia = window.ATS_HOME.boundMedia || [];
    var viewerText = window.ATS_HOME.boundText || '';

    if (viewerText && typeof viewerText === 'string' && viewerText.trim().length > 0) {
        $('#textInput').val(viewerText);
        handleTextInput();
    }

    boundShareFiles = {};
    (viewerMedia || []).forEach(function (file) {
        if (!file || !file.uuid) return;
        boundShareFiles[file.uuid] = normalizeBoundFile(file);
    });
    renderBoundShareFiles();
}

function mergeBoundShareMedia(detail) {
    if (!detail || !detail.uuid) return;
    boundShareFiles[detail.uuid] = normalizeBoundFile(detail);
    renderBoundShareFiles();
}

function removeBoundShareMedia(detail) {
    if (!detail || !detail.uuid) return;
    delete boundShareFiles[detail.uuid];
    renderBoundShareFiles();
}

function applyBoundShareMediaList(list) {
    boundShareFiles = {};
    (list || []).forEach(function (file) {
        if (!file || !file.uuid) return;
        boundShareFiles[file.uuid] = normalizeBoundFile(file);
    });
    renderBoundShareFiles();
}

function setupViewerMode() {
    var viewerText = window.ATS_HOME.viewing ? (window.ATS_HOME.boundText || '') : '';
    var viewerMedia = window.ATS_HOME.viewing ? (window.ATS_HOME.boundMedia || []) : [];

    $('#textInput').val(viewerText).prop('readonly', true);
    handleTextInput();
    if (viewerText.trim().length > 0) {
        updateSaveButton('copy');
    }
    $('#saveBtn, #clearBtn, #clipboardSyncBtn').addClass('hidden');
    $('#uploadZone').addClass('viewer-disabled').css('pointer-events', 'none').css('opacity', '0.55');
    $('#joinRoomBtn, #createRoomBtn, #sharePasswordBtn').prop('disabled', true).css('opacity', '0.5');
    $('#e2eeToggleWrap').css('opacity', '0.5');
    $('#shareLinkPanel').addClass('hidden');

    boundShareFiles = {};
    (viewerMedia || []).forEach(function (file) {
        if (!file || !file.uuid) return;
        boundShareFiles[file.uuid] = normalizeBoundFile(file);
    });
    renderBoundShareFiles();

    var app = document.getElementById('airtoshare-app');
    var hasPassword = app && app.getAttribute('data-airtoshare-has-password') === '1';
    if (viewerText.trim().length || Object.keys(boundShareFiles).length) {
        if (hasPassword) {
            showToast('info', 'Protected share', 'You are viewing a password-protected share (read-only).');
        } else {
            showToast('info', 'Shared with you', 'You are viewing a shared link (read-only).');
        }
    }
}

// FAQ Accordion Functionality
function setupFaqAccordion() {
    const faqItems = document.querySelectorAll('.faq-item');
    
    faqItems.forEach(item => {
        const question = item.querySelector('.faq-question');
        const answer = item.querySelector('.faq-answer');
        
        // Initially hide all answers
        answer.style.maxHeight = '0';
        answer.style.overflow = 'hidden';
        answer.style.transition = 'max-height 0.3s ease, padding 0.3s ease';
        answer.style.paddingTop = '0';
        answer.style.paddingBottom = '0';
        
        question.style.cursor = 'pointer';
        
        question.addEventListener('click', function() {
            const isOpen = item.classList.contains('active');
            
            // Close all other items
            faqItems.forEach(otherItem => {
                if (otherItem !== item) {
                    otherItem.classList.remove('active');
                    const otherAnswer = otherItem.querySelector('.faq-answer');
                    otherAnswer.style.maxHeight = '0';
                    otherAnswer.style.paddingTop = '0';
                    otherAnswer.style.paddingBottom = '0';
                }
            });
            
            // Toggle current item
            if (isOpen) {
                item.classList.remove('active');
                answer.style.maxHeight = '0';
                answer.style.paddingTop = '0';
                answer.style.paddingBottom = '0';
            } else {
                item.classList.add('active');
                answer.style.maxHeight = answer.scrollHeight + 20 + 'px';
                answer.style.paddingTop = '0.5rem';
                answer.style.paddingBottom = '0';
            }
        });
    });
}

function setupEventListeners() {
    // Tab switching
    $('.modern-tab').click(function() {
        const tabName = $(this).data('tab');
        switchTab(tabName);
    });

    // Text input events
    $('#textInput').on('input', handleTextInput);
    $('#saveBtn').off('click.save').on('click.save', handleSaveText);
    $('#clearBtn').off('click').on('click', handleClearText);

    // Clipboard sync
    setupClipboardSync();

    // File upload events
    setupFileUpload();

    // File selection events
    setupFileSelection();

    // Email modal events
    setupEmailModal();

    // QR Code Modal events
    setupQRModal();

    // Sound notifications
    setupSoundNotifications();

    // Auto-refresh for real-time sync
    setupAutoRefresh();

    // Device nickname
    setupDeviceNickname();

    // Share link modal
    setupShareModal();

    setupRoomUi();
    setupSharePasswordUi();
    setupShareLinkPanel();
    updateShareLinkPanel();
    setupE2eeToggle();
}

function setupRoomUi() {
    function openRoomModal() {
        $('#roomModal').addClass('show');
        $('#roomCodeError').addClass('hidden').text('');
        $('#roomCodeInput').val('').focus();
        $('#roomJoinPasswordInput').val('');
    }

    function closeRoomModal() {
        $('#roomModal').removeClass('show');
        $('#roomCodeError').addClass('hidden').text('');
    }

    function openCreateRoomModal() {
        $('#createRoomModal').addClass('show');
        $('#createRoomError').addClass('hidden').text('');
        $('#createRoomPassword').val('');
        $('#createRoomExpiry').val('24h');
    }

    function closeCreateRoomModal() {
        $('#createRoomModal').removeClass('show');
        $('#createRoomError').addClass('hidden').text('');
    }

    function showRoomError(msg) {
        $('#roomCodeError').text(msg).removeClass('hidden');
    }

    function showCreateRoomError(msg) {
        $('#createRoomError').text(msg).removeClass('hidden');
    }

    function submitRoomJoin() {
        var code = ($('#roomCodeInput').val() || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
        var roomPassword = ($('#roomJoinPasswordInput').val() || '').trim();
        $('#roomCodeInput').val(code);
        if (code.length !== 6) {
            showRoomError('Room codes are exactly 6 letters or numbers.');
            showToast('error', 'Invalid code', 'Room codes are 6 characters.');
            return;
        }
        if (roomPassword !== '' && roomPassword.length < 6) {
            showRoomError('Room password must be at least 6 characters.');
            return;
        }

        function goToRoom() {
            window.location.href = '/r/' + encodeURIComponent(code);
        }

        if (roomPassword === '') {
            goToRoom();
            return;
        }

        $.ajax({
            url: '/api/v1/rooms/' + encodeURIComponent(code) + '/verify-password',
            method: 'POST',
            contentType: 'application/json',
            data: JSON.stringify({ password: roomPassword }),
            headers: { 'X-CSRF-TOKEN': $('meta[name="csrf-token"]').attr('content') },
            success: goToRoom,
            error: function (xhr) {
                var msg = xhr.responseJSON?.message || 'Password required';
                showRoomError(msg);
                showToast('error', 'Access denied', msg);
            }
        });
    }

    function submitCreateRoom() {
        var expiry = $('#createRoomExpiry').val() || '24h';
        var password = ($('#createRoomPassword').val() || '').trim();
        if (password !== '' && password.length < 6) {
            showCreateRoomError('Password must be at least 6 characters.');
            return;
        }
        var payload = { expiry: expiry };
        if (password !== '') {
            payload.password = password;
        }
        $('#createRoomConfirm').prop('disabled', true);
        $.ajax({
            url: window.ATS_HOME.routes.roomStore,
            method: 'POST',
            contentType: 'application/json',
            data: JSON.stringify(payload),
            headers: { 'X-CSRF-TOKEN': $('meta[name="csrf-token"]').attr('content') },
            success: function (data) {
                closeCreateRoomModal();
                if (data.code) {
                    showToast('success', 'Room created', 'Code: ' + data.code);
                    window.location.href = data.url || ('/r/' + data.code);
                }
            },
            error: function (xhr) {
                var msg = xhr.responseJSON?.message || xhr.responseJSON?.errors?.password?.[0] || 'Could not create room.';
                showCreateRoomError(msg);
                showToast('error', 'Room failed', msg);
            },
            complete: function () {
                $('#createRoomConfirm').prop('disabled', false);
            }
        });
    }

    $('#joinRoomBtn').on('click', openRoomModal);
    $('#roomModalClose, #roomJoinCancel').on('click', closeRoomModal);
    $('#roomModal').on('click', function (e) {
        if (e.target === this) closeRoomModal();
    });
    $('#roomModal .modal-content').on('click', function (e) {
        e.stopPropagation();
    });
    $('#roomJoinConfirm').on('click', submitRoomJoin);
    $('#roomCodeInput').on('input', function () {
        var cleaned = (this.value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
        if (this.value !== cleaned) this.value = cleaned;
        $('#roomCodeError').addClass('hidden').text('');
    });
    $('#roomCodeInput').on('keydown', function (e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            submitRoomJoin();
        }
        if (e.key === 'Escape') {
            closeRoomModal();
        }
    });
    $(document).on('keydown.roomModal', function (e) {
        if (e.key === 'Escape' && $('#roomModal').hasClass('show')) {
            closeRoomModal();
        }
    });

    $('#createRoomBtn').on('click', openCreateRoomModal);
    $('#createRoomModalClose, #createRoomCancel').on('click', closeCreateRoomModal);
    $('#createRoomModal').on('click', function (e) {
        if (e.target === this) closeCreateRoomModal();
    });
    $('#createRoomConfirm').on('click', submitCreateRoom);
}

function updateSharePasswordUi() {
    var label = shareHasPassword ? 'Password on' : 'Password';
    $('#sharePasswordBtnLabel').text(label);
    $('#sharePasswordBtn').toggleClass('is-active', shareHasPassword);
    $('#sharePasswordClear').toggleClass('hidden', !shareHasPassword);
    $('#sharePasswordModalHint').text(
        shareHasPassword
            ? 'Change the password or remove protection from your share link.'
            : 'Add a password so only people with the secret can open your share link.'
    );
}

function setupSharePasswordUi() {
    var app = document.getElementById('airtoshare-app');
    if (app && app.getAttribute('data-airtoshare-viewing') === '1') {
        $('#sharePasswordBtn').hide();
        return;
    }

    function openSharePasswordModal() {
        $('#sharePasswordModal').addClass('show');
        $('#sharePasswordError').addClass('hidden').text('');
        $('#sharePasswordInput').val('').focus();
    }

    function closeSharePasswordModal() {
        $('#sharePasswordModal').removeClass('show');
        $('#sharePasswordError').addClass('hidden').text('');
    }

    function saveSharePassword(clear) {
        var payload = { password: clear ? '' : ($('#sharePasswordInput').val() || '').trim() };
        if (!clear && payload.password.length < 6) {
            $('#sharePasswordError').text('Password must be at least 6 characters.').removeClass('hidden');
            return;
        }
        $('#sharePasswordSave').prop('disabled', true);
        $.ajax({
            url: window.ATS_HOME.routes.sharePasswordUpdate,
            method: 'POST',
            contentType: 'application/json',
            data: JSON.stringify(payload),
            headers: { 'X-CSRF-TOKEN': $('meta[name="csrf-token"]').attr('content') },
            success: function (data) {
                shareHasPassword = data.has_password === true;
                updateSharePasswordUi();
                updateShareLinkPanel();
                closeSharePasswordModal();
                var msg = data.message || (shareHasPassword ? 'Password protection enabled.' : 'Password removed.');
                showToast('success', shareHasPassword ? 'Password on' : 'Password off', msg);
            },
            error: function (xhr) {
                var msg = xhr.responseJSON?.errors?.password?.[0]
                    || xhr.responseJSON?.message
                    || 'Could not save password.';
                $('#sharePasswordError').text(msg).removeClass('hidden');
                showToast('error', 'Password failed', msg);
            },
            complete: function () {
                $('#sharePasswordSave').prop('disabled', false);
            }
        });
    }

    $('#sharePasswordBtn').on('click', openSharePasswordModal);
    $('#sharePasswordModalClose, #sharePasswordCancel').on('click', closeSharePasswordModal);
    $('#sharePasswordModal').on('click', function (e) {
        if (e.target === this) closeSharePasswordModal();
    });
    $('#sharePasswordSave').on('click', function () { saveSharePassword(false); });
    $('#sharePasswordClear').on('click', function () { saveSharePassword(true); });

    updateSharePasswordUi();
}

function setupE2eeToggle() {
    var toggle = document.getElementById('e2eeToggle');
    var wrap = document.getElementById('e2eeToggleWrap');
    var hint = document.getElementById('e2eeHint');
    var app = document.getElementById('airtoshare-app');
    if (!toggle) return;

    function disableE2ee(message) {
        toggle.checked = false;
        toggle.disabled = true;
        if (app) app.removeAttribute('data-airtoshare-e2ee');
        if (wrap) wrap.classList.add('e2ee-unavailable');
        if (hint) {
            hint.textContent = message;
            hint.classList.remove('hidden');
        }
    }

    function enableE2eeUi() {
        toggle.disabled = false;
        if (wrap) wrap.classList.remove('e2ee-unavailable');
        if (hint) {
            hint.textContent = '';
            hint.classList.add('hidden');
        }
    }

    if (!window.__airtoshareE2ee || !window.__airtoshareE2ee.isSupported()) {
        var msg = window.__airtoshareE2ee && window.__airtoshareE2ee.supportMessage
            ? window.__airtoshareE2ee.supportMessage()
            : 'E2EE is not available in this browser.';
        disableE2ee(msg);
        return;
    }

    enableE2eeUi();

    if (toggle.checked && app) {
        app.setAttribute('data-airtoshare-e2ee', '1');
        window.__airtoshareE2ee.ensureShareKey().catch(function (err) {
            disableE2ee(err && err.message ? err.message : 'Could not generate encryption key.');
            showToast('warning', 'E2EE', err && err.message ? err.message : 'Could not generate encryption key in this browser.');
        });
    }

    $('#e2eeToggle').on('change', function () {
        if (!app) return;
        if (this.checked) {
            app.setAttribute('data-airtoshare-e2ee', '1');
            if (window.__airtoshareE2ee && window.__airtoshareE2ee.ensureShareKey) {
                window.__airtoshareE2ee.ensureShareKey().catch(function (err) {
                    toggle.checked = false;
                    app.removeAttribute('data-airtoshare-e2ee');
                    showToast('warning', 'E2EE', err && err.message ? err.message : 'Could not generate encryption key in this browser.');
                });
            }
        } else {
            app.removeAttribute('data-airtoshare-e2ee');
        }
    });
}

function setupQRModal() {
    $('#qrModalClose').off('click').on('click', function() {
        $('#qrModal').removeClass('show');
    });

    $('#qrModal').off('click').on('click', function(e) {
        if (e.target === this) {
            $(this).removeClass('show');
        }
    });

    $('#copyUrlBtn').off('click').on('click', function() {
        var url = getSharePageUrl() || window.location.origin + '/';
        var btn = $(this);
        copyToClipboard(url, function () {
            btn.find('#copyUrlText').text('Copied!');
            btn.addClass('success');
            showToast('success', 'Link copied!', shareHasPassword
                ? 'Send the link and password separately.'
                : 'Share this link with anyone.');
            setTimeout(function () {
                btn.find('#copyUrlText').text('Copy share link');
                btn.removeClass('success');
            }, 2000);
        });
    });
}

// Device Nickname Functions
function setupDeviceNickname() {
    // Load saved nickname from localStorage
    const savedNickname = localStorage.getItem('airtoshare-device-nickname');
    if (savedNickname) {
        $('#deviceNickname').text(savedNickname);
    }

    // Edit button click
    $('#editNicknameBtn').off('click').on('click', function() {
        toggleNicknameEdit(true);
    });

    // Click on nickname to edit
    $('#deviceNickname').off('click').on('click', function() {
        toggleNicknameEdit(true);
    });

    // Save on Enter, cancel on Escape
    $('#nicknameInput').off('keydown').on('keydown', function(e) {
        if (e.key === 'Enter') {
            saveNickname();
        } else if (e.key === 'Escape') {
            toggleNicknameEdit(false);
        }
    });

    // Save on blur (click outside)
    $('#nicknameInput').off('blur').on('blur', function() {
        setTimeout(saveNickname, 100);
    });
}

function toggleNicknameEdit(editing) {
    const nicknameSpan = $('#deviceNickname');
    const nicknameInput = $('#nicknameInput');
    const editBtn = $('#editNicknameBtn');

    if (editing) {
        nicknameSpan.hide();
        editBtn.hide();
        nicknameInput.val(nicknameSpan.text()).show().focus().select();
    } else {
        nicknameInput.hide();
        nicknameSpan.show();
        editBtn.show();
    }
}

function saveNickname() {
    const nicknameInput = $('#nicknameInput');
    const nicknameSpan = $('#deviceNickname');
    const newNickname = nicknameInput.val().trim();

    if (newNickname && newNickname.length > 0 && newNickname.length <= 30) {
        nicknameSpan.text(newNickname);
        localStorage.setItem('airtoshare-device-nickname', newNickname);
        showToast('success', 'Device Renamed!', `This device is now "${newNickname}"`);
    }

    toggleNicknameEdit(false);
}

// Share Modal Functions
let currentShareFile = null;
let oneTimeLinks = JSON.parse(localStorage.getItem('airtoshare-onetime-links') || '{}');

function setupShareModal() {
    // Close modal
    $('#shareModalClose').off('click').on('click', function() {
        $('#shareModal').removeClass('show');
    });

    // Click outside to close
    $('#shareModal').off('click').on('click', function(e) {
        if (e.target === this) {
            $(this).removeClass('show');
        }
    });

    // Preview share button click
    $('#previewShareBtn').off('click').on('click', function() {
        if (allFiles.length > 0 && currentPreviewIndex >= 0) {
            currentShareFile = allFiles[currentPreviewIndex];
            openShareModal(currentShareFile);
        }
    });

    // One-time toggle change
    $('#oneTimeToggle').off('change').on('change', function() {
        const isOneTime = $(this).is(':checked');
        updateShareLink(isOneTime);
        $('#oneTimeNote').toggle(isOneTime);
        $('#oneTimeBadge').toggle(isOneTime);
    });

    // Copy share link
    $('#copyShareLink').off('click').on('click', function() {
        const link = $('#shareLinkInput').val();
        navigator.clipboard.writeText(link).then(() => {
            const btn = $(this);
            btn.find('span').text('Copied!');
            btn.addClass('success');
            showToast('success', 'Link Copied!', 'Share link copied to clipboard');
            setTimeout(() => {
                btn.find('span').text('Copy');
                btn.removeClass('success');
            }, 2000);
        });
    });
}

function openShareModal(file) {
    $('#shareFileName').text(file.name);
    $('#oneTimeToggle').prop('checked', false);
    $('#oneTimeNote').hide();
    $('#oneTimeBadge').hide();
    updateShareLink(false);
    $('#shareModal').addClass('show');
}

function updateShareLink(isOneTime) {
    if (!currentShareFile) return;

    let shareUrl = currentShareFile.original_url;

    if (isOneTime) {
        // Generate unique one-time token
        const token = generateToken();
        const uuid = currentShareFile.uuid;

        // Store one-time link info
        oneTimeLinks[token] = {
            uuid: uuid,
            fileName: currentShareFile.name,
            createdAt: new Date().toISOString(),
            used: false
        };
        localStorage.setItem('airtoshare-onetime-links', JSON.stringify(oneTimeLinks));

        // Create one-time link with token parameter
        shareUrl = `${window.location.origin}/download/${uuid}?onetime=${token}`;
    }

    $('#shareLinkInput').val(shareUrl);
}

function generateToken() {
    return 'ot_' + Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
}

function generateQRCode() {
    refreshQrModalContent();
}

// Clipboard Sync Functions
function setupClipboardSync() {
    $('#clipboardSyncBtn').off('click').on('click', async function() {
        const btn = $(this);
        const originalHtml = btn.html();

        try {
            // Check if clipboard API is available
            if (!navigator.clipboard || !navigator.clipboard.readText) {
                showToast('warning', 'Not Supported', 'Clipboard access not available in this browser');
                return;
            }

            // Show loading state
            btn.html('<i class="fas fa-spinner fa-spin"></i> <span>Reading...</span>');
            btn.prop('disabled', true);

            // Read clipboard content
            const clipboardText = await navigator.clipboard.readText();

            if (!clipboardText || clipboardText.trim().length === 0) {
                showToast('info', 'Empty Clipboard', 'No text content in clipboard');
                btn.html(originalHtml);
                btn.prop('disabled', false);
                return;
            }

            // Get current text and append or replace
            const currentText = $('#textInput').val();
            const newText = currentText ? currentText + '\n\n' + clipboardText : clipboardText;

            $('#textInput').val(newText);
            handleTextInput(); // Update character counter and detect links

            // Auto-save the pasted content
            btn.html('<i class="fas fa-check"></i> <span>Pasted!</span>');
            showToast('success', 'Clipboard Synced!',
                `Added ${clipboardText.length} characters from clipboard`);

            safeGtag('event', 'paste_clipboard', {
                'clipboard_length': clipboardText.length
            });

            // Auto-save after small delay
            setTimeout(() => {
                handleSaveText();
            }, 500);

            // Reset button after delay
            setTimeout(() => {
                btn.html(originalHtml);
                btn.prop('disabled', false);
            }, 2000);

        } catch (err) {
            console.error('Clipboard read failed:', err);

            if (err.name === 'NotAllowedError') {
                showToast('warning', 'Permission Denied',
                    'Please allow clipboard access when prompted');
            } else {
                showToast('error', 'Clipboard Error', 'Could not read clipboard content');
            }

            btn.html(originalHtml);
            btn.prop('disabled', false);
        }
    });
}

// Sound Notification System
let soundEnabled = localStorage.getItem('airtoshare-sound') !== 'false';
let notificationSound = null;
let previousFileCount = 0;
let previousTextHash = '';

function setupSoundNotifications() {
    // Create notification sound using Web Audio API
    try {
        const audioContext = new(window.AudioContext || window.webkitAudioContext)();
        notificationSound = {
            play: function() {
                if (!soundEnabled) return;

                const oscillator = audioContext.createOscillator();
                const gainNode = audioContext.createGain();

                oscillator.connect(gainNode);
                gainNode.connect(audioContext.destination);

                oscillator.frequency.value = 800;
                oscillator.type = 'sine';

                gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);

                oscillator.start(audioContext.currentTime);
                oscillator.stop(audioContext.currentTime + 0.3);
            }
        };
    } catch (e) {
        console.log('Web Audio not supported');
    }

    // Update sound icon based on saved preference
    updateSoundIcon();

    // Toggle sound on click
    $('#soundToggle').off('click').on('click', function() {
        soundEnabled = !soundEnabled;
        localStorage.setItem('airtoshare-sound', soundEnabled);
        updateSoundIcon();
        showToast('info', soundEnabled ? 'Sound On' : 'Sound Off',
            soundEnabled ? 'You will hear alerts for new content' : 'Notification sounds disabled');
    });
}

function updateSoundIcon() {
    const icon = $('#soundIcon');
    icon.removeClass('fa-volume-up fa-volume-mute');
    icon.addClass(soundEnabled ? 'fa-volume-up' : 'fa-volume-mute');
    $('#soundToggle').toggleClass('muted', !soundEnabled);
}

function playNotificationSound() {
    if (notificationSound && soundEnabled) {
        notificationSound.play();
    }
}

// Auto-refresh for real-time sync
let autoRefreshInterval = null;
let lastActivityTime = new Date();

// Handle visibility change to resume/pause updates efficiently
document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
        // When tab becomes visible, we don't immediately fetch to avoid "flash".
        // We just ensure the interval is running (which it is, but paused effectively by the check).
        // Optionally, we could reset the timer to space out the next check.
    }
});

// Track self-uploads to avoid notifying the sender
let pendingSelfUpload = false;
let pendingSelfText = false;

function markSelfUpload() {
    pendingSelfUpload = true;
    // Reset after 15 seconds (enough time for polling to catch up)
    setTimeout(() => {
        pendingSelfUpload = false;
    }, 15000);
}

function markSelfTextSave() {
    pendingSelfText = true;
    setTimeout(() => {
        pendingSelfText = false;
    }, 15000);
}

function setupAutoRefresh() {
    // Initial state
    updateLastActivityDisplay();

    // Start polling every 10 seconds for new content
    autoRefreshInterval = setInterval(() => {
        if (!document.hidden) {
            checkForUpdates();
        }
    }, 10000);
}

function checkForUpdates() {
    // Check for new files
    $.ajax({
        url: '/api/v1/media/ip-info',
        method: 'GET',
        success: function(data) {
            const currentFileCount = parseInt(data.files_count) || 0;

            // If file count changed and increased, and NOT from self-upload
            if (currentFileCount > previousFileCount && previousFileCount > 0 && !pendingSelfUpload) {
                const newFiles = currentFileCount - previousFileCount;
                showToast('info', 'New Files!', `${newFiles} new file(s) received from another device`);
                playNotificationSound();
                updateLastActivity();
                fetchMedia(); // Refresh file list
            } else if (currentFileCount !== previousFileCount) {
                // Self upload or file removed - just refresh without notification
                fetchMedia();
                updateLastActivity();
            }

            previousFileCount = currentFileCount;
        }
    });

    // Check for text changes
    $.ajax({
        url: window.ATS_HOME.routes.shareGetText,
        method: 'GET',
        success: function(data) {
            if (data.status === 'success' && data.text) {
                const currentHash = hashCode(data.text);

                // Only notify if changed and NOT from self
                if (previousTextHash && currentHash !== previousTextHash && !pendingSelfText) {
                    showToast('info', 'Text Updated!', 'Shared text updated from another device');
                    playNotificationSound();
                    updateLastActivity();
                    $('#textInput').val(data.text);
                    handleTextInput();
                }

                previousTextHash = currentHash;
            }
        }
    });
}

function hashCode(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
    }
    return hash;
}

function updateLastActivity() {
    lastActivityTime = new Date();
    updateLastActivityDisplay();
}

function updateLastActivityDisplay() {
    $('#lastActivity').removeClass('hidden');

    const updateDisplay = () => {
        const now = new Date();
        const diff = Math.floor((now - lastActivityTime) / 1000);

        let text;
        if (diff < 5) text = 'Just now';
        else if (diff < 60) text = `${diff}s ago`;
        else if (diff < 3600) text = `${Math.floor(diff / 60)}m ago`;
        else text = `${Math.floor(diff / 3600)}h ago`;

        $('#lastActivityTime').text(text);
    };

    updateDisplay();
    setInterval(updateDisplay, 10000); // Update every 10 seconds
}

// Expiry Countdown Timer
let expiryTime = null;
let countdownInterval = null;

function startCountdown(expiresAt) {
    if (!expiresAt) return;

    expiryTime = new Date(expiresAt).getTime();
    $('#expiryCountdown').removeClass('hidden');

    if (countdownInterval) clearInterval(countdownInterval);
    countdownInterval = setInterval(updateCountdown, 1000);
    updateCountdown();
}

function updateCountdown() {
    if (!expiryTime) return;

    const now = new Date().getTime();
    const distance = expiryTime - now;

    if (distance < 0) {
        $('#countdownTimer').text('Expired');
        $('#expiryCountdown').addClass('expired');
        clearInterval(countdownInterval);
        return;
    }

    const hours = Math.floor(distance / (1000 * 60 * 60));
    const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((distance % (1000 * 60)) / 1000);

    const timeStr =
        `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    $('#countdownTimer').text(timeStr);

    // Visual warning when time is low (less than 1 hour)
    if (hours < 1) {
        $('#expiryCountdown').addClass('warning');
    } else {
        $('#expiryCountdown').removeClass('warning');
    }
}

function switchTab(tabName) {
    $('.modern-tab').removeClass('active');
    $(`.modern-tab[data-tab="${tabName}"]`).addClass('active');

    $('.tab-content').removeClass('active');
    $(`#${tabName}-tab`).addClass('active');

    // Save active tab to localStorage for persistence
    localStorage.setItem('airtoshare-active-tab', tabName);
}

function loadUploadLimits() {
    fetch(window.ATS_HOME.routes.limitsIndex, { credentials: 'same-origin', headers: { 'Accept': 'application/json' } })
        .then(function (r) { return r.json(); })
        .then(function (data) {
            if (data.status !== 'success' || !data.limits) return;
            var zone = document.getElementById('uploadZone');
            if (!zone) return;
            zone.setAttribute('data-upload-max-files', String(data.limits.active_files_limit));
            zone.setAttribute('data-upload-max-size', String(data.limits.legacy_upload_max_bytes));
            zone.setAttribute('data-upload-chunked-max-size', String(data.limits.chunked_upload_max_bytes));
            var maxMb = Math.round(data.limits.chunked_upload_max_bytes / 1048576);
            $('#maxFileSize').text(maxMb >= 1024 ? (Math.round(maxMb / 102.4) / 10) + ' GB' : maxMb + ' MB');
            if (window.__airtoshareUploadManager && window.__airtoshareUploadManager.init) {
                window.__airtoshareUploadManager.init();
            }
        })
        .catch(function () { /* ignore */ });
}

function setupRealtimeBridge() {
    document.addEventListener('airtoshare:media.added', function (ev) {
        if (isBoundSharePage()) {
            mergeBoundShareMedia(ev.detail || {});
            return;
        }
        fetchMedia();
        loadIpInfo();
    });
    document.addEventListener('airtoshare:media.deleted', function (ev) {
        if (isBoundSharePage()) {
            removeBoundShareMedia(ev.detail || {});
            return;
        }
        fetchMedia();
        loadIpInfo();
    });
    document.addEventListener('airtoshare:text.updated', function () {
        if (isBoundSharePage() && document.getElementById('airtoshare-app')
            && document.getElementById('airtoshare-app').getAttribute('data-airtoshare-viewing') === '1') {
            return;
        }
        fetchText();
    });
    document.addEventListener('airtoshare:state', function (ev) {
        if (isBoundSharePage()) {
            var detail = ev.detail || {};
            if (Array.isArray(detail.media)) {
                applyBoundShareMediaList(detail.media);
            }
            return;
        }
        fetchMedia();
        fetchText();
    });
    var uploadZone = document.getElementById('uploadZone');
    if (uploadZone) {
        uploadZone.addEventListener('upload:summary', function () {
            fetchMedia();
            loadIpInfo();
            if (window.showToast) {
                window.showToast('success', 'Upload complete', 'File queue finished');
            }
            if (window.__airtoshareGuestDiscovery) {
                window.__airtoshareGuestDiscovery.maybeLevelUpAfterSuccess();
            }
        });
    }
}

function loadIpInfo() {
    $.ajax({
        url: '/api/v1/media/ip-info',
        method: 'GET',
        success: function(data) {
            $('#userIp').text(data.ip);
            $('#fileCount').text(data.files_count);
            $('#maxFiles').text(data.max_files);
            // Max chip shows the chunked limit (set in loadUploadLimits), not the legacy 25 MB endpoint.

            // Start countdown timer if there are files
            if (data.expires_at && data.files_count > 0) {
                startCountdown(data.expires_at);
            }

            if (typeof data.has_password === 'boolean') {
                shareHasPassword = data.has_password === true;
                updateSharePasswordUi();
            }
            if (data.share_uuid) {
                setShareUuid(data.share_uuid);
            }
            updateShareLinkPanel();
        },
        error: function() {
            console.error('Failed to load IP info');
        }
    });
}

function fetchText() {
    $.ajax({
        url: window.ATS_HOME.routes.shareGetText,
        method: 'GET',
        success: function(data) {
            if (data.status === 'success') {
                var source = (data.markdown_source && data.markdown_source.length)
                    ? data.markdown_source
                    : (data.text || '');
                $('#textInput').val(source);
                handleTextInput();
                if (source.trim().length > 0) {
                    updateSaveButton('copy');
                }
                if (data.share_id) {
                    var app = document.getElementById('airtoshare-app');
                    if (app) {
                        app.setAttribute('data-airtoshare-share-id', data.share_id);
                    }
                }
                if (data.share_uuid) {
                    setShareUuid(data.share_uuid);
                }
                if (typeof data.has_password === 'boolean') {
                    shareHasPassword = data.has_password === true;
                    updateSharePasswordUi();
                }
                updateShareLinkPanel();
            }
        },
        error: function() {
            console.log('No existing text found');
        }
    });
}

function fetchMedia() {
    $.ajax({
        url: window.ATS_HOME.routes.mediaIndex,
        method: 'GET',
        success: function(response) {
            displayFiles(response.files || []);
            $('#fileCount').text(Object.keys(response.files || {}).length);
            if (response.share_uuid) {
                setShareUuid(response.share_uuid);
            }
            if (typeof response.has_password === 'boolean') {
                shareHasPassword = response.has_password === true;
                updateSharePasswordUi();
            }
            updateShareLinkPanel();
        },
        error: function() {
            console.error('Failed to fetch media');
        }
    });
}

function handleTextInput() {
    const text = $('#textInput').val();
    const length = text.length;

    // Update character counter
    updateCharCounter(length);

    // Show/hide clear button
    $('#clearBtn').toggle(length > 0);

    // Detect links
    detectLinks(text);

    // Update save button
    updateSaveButton('save');
}

function updateCharCounter(length) {
    const counter = $('#charCounter');
    counter.text(`${length.toLocaleString()} / 500,000 characters`);

    counter.removeClass('warning danger');
    if (length > 450000) {
        counter.addClass('danger');
    } else if (length > 400000) {
        counter.addClass('warning');
    }
}

function detectLinks(text) {
    var items = [];
    var seen = Object.create(null);
    var m;

    function add(type, value, href) {
        var key = type + '|' + value.toLowerCase();
        if (seen[key]) return;
        seen[key] = true;
        items.push({ type: type, label: value, href: href });
    }

    function trimTrail(s) {
        return s.replace(/[.,;:!?)>\]]+$/g, '');
    }

    // Emails
    var emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
    while ((m = emailRegex.exec(text)) !== null) {
        add('email', m[0], 'mailto:' + m[0]);
    }

    // http(s) URLs
    var urlRegex = /https?:\/\/[^\s<>"']+/gi;
    while ((m = urlRegex.exec(text)) !== null) {
        var url = trimTrail(m[0]);
        add('url', url, url);
    }

    // www. without protocol
    var wwwRegex = /\bwww\.[^\s<>"']+/gi;
    while ((m = wwwRegex.exec(text)) !== null) {
        var www = trimTrail(m[0]);
        add('url', www, 'https://' + www);
    }

    // Bare domains e.g. dev.fileshare.test/path
    var domainRegex = /\b(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,})(?:\/[^\s]*)?/gi;
    while ((m = domainRegex.exec(text)) !== null) {
        var bare = trimTrail(m[0]);
        if (bare.indexOf('@') !== -1) continue;
        var overlaps = items.some(function (i) {
            if (i.type !== 'url') return false;
            var normalized = i.label.replace(/^https?:\/\//i, '');
            return normalized === bare || normalized.indexOf(bare) !== -1 || bare.indexOf(normalized) !== -1;
        });
        if (overlaps) continue;
        add('url', bare, 'http://' + bare);
    }

    var container = $('#linksContainer');
    var linksList = $('#linksList');

    if (items.length > 0) {
        linksList.empty();
        items.forEach(function (item) {
            var icon = item.type === 'email' ? 'fa-envelope' : 'fa-external-link-alt';
            var $link = $('<a>', {
                href: item.href,
                class: 'detected-link detected-link--' + item.type,
                text: item.label
            });
            if (item.type === 'url') {
                $link.attr({ target: '_blank', rel: 'noopener noreferrer' });
            }
            $link.prepend($('<i>', { class: 'fas ' + icon, 'aria-hidden': 'true' }));
            linksList.append($link);
        });
        container.removeClass('hidden');
    } else {
        linksList.empty();
        container.addClass('hidden');
    }
}

function updateSaveButton(mode) {
    const btn = $('#saveBtn');
    const text = $('#saveBtnText');

    if (mode === 'copy') {
        btn.removeClass('modern-btn').addClass('modern-btn success');
        text.html('<i class="fas fa-copy"></i> Copy');
        btn.off('click.save').on('click.save', handleCopyText);
    } else {
        btn.removeClass('success').addClass('modern-btn');
        text.html('<i class="fas fa-save"></i> Save');
        btn.off('click.save').on('click.save', handleSaveText);
    }
}

function handleSaveText() {
    const text = $('#textInput').val();

    if (text.length > 500000) {
        showMessage('textErrorMessage', 'Text is too long. Maximum 500,000 characters allowed.');
        return;
    }

    setButtonLoading(true);

    // Mark self-save to prevent notification on this browser
    markSelfTextSave();

    $.ajax({
        url: window.ATS_HOME.routes.shareStoreText,
        method: 'POST',
        data: JSON.stringify({
            text: text,
            is_e2ee: $('#e2eeToggle').is(':checked') ? 1 : 0
        }),
        contentType: 'application/json',
        headers: {
            'X-CSRF-TOKEN': $('meta[name="csrf-token"]').attr('content')
        },
        success: function(data) {
            setButtonLoading(false);
            showToast('success', 'Saved!', 'Text saved. Copy your share link from the panel above.');
            loadIpInfo(); // Refresh timer and expiry info

            if (data.share_id) {
                var app = document.getElementById('airtoshare-app');
                if (app) app.setAttribute('data-airtoshare-share-id', data.share_id);
            }
            if (data.share_uuid) {
                setShareUuid(data.share_uuid);
                updateShareLinkPanel();
            }
            if (window.__airtoshareRealtime && window.__airtoshareRealtime.init) {
                window.__airtoshareRealtime.init();
            }

            safeGtag('event', 'save_text', {
                'text_length': text.length
            });

            if (text.trim().length > 0) {
                updateSaveButton('copy');
            }

            if (window.__airtoshareGuestDiscovery) {
                window.__airtoshareGuestDiscovery.maybeLevelUpAfterSuccess();
            }
        },
        error: function(xhr) {
            setButtonLoading(false);
            const message = xhr.responseJSON?.message || 'Error occurred while saving text.';
            showToast('error', 'Save Failed!', message);
            if (window.__airtoshareGuestDiscovery) {
                window.__airtoshareGuestDiscovery.maybeLimitFromError(message);
            }
        }
    });
}

function handleCopyText() {
    const text = $('#textInput').val();
    if (navigator.clipboard && navigator.clipboard.writeText) {


        navigator.clipboard.writeText(text).then(() => {
            showToast('success', 'Success!', 'Text copied to clipboard successfully');

            safeGtag('event', 'copy_text', {
                'text_length': text.length
            });

            // Visual feedback
            const btn = $('#saveBtn');
            btn.addClass('success');
            setTimeout(() => btn.removeClass('success'), 1000);
        }).catch(() => {
            showToast('error', 'Error!', 'Failed to copy text to clipboard');
        });
    } else {
        alert("Clipboard API not supported in this browser.");

    }
}

function handleClearText() {
    if (confirm('Are you sure you want to clear all text?')) {
        $('#textInput').val('');
        handleTextInput();
        handleSaveText(); // Save empty text
    }
}

function setButtonLoading(loading) {
    const btn = $('#saveBtn');
    const text = $('#saveBtnText');
    const loader = $('#saveLoader');

    if (loading) {
        btn.prop('disabled', true);
        text.hide();
        loader.show();
    } else {
        btn.prop('disabled', false);
        text.show();
        loader.hide();
    }
}

function setupFileUpload() {
    const uploadZoneEl = document.getElementById('uploadZone');
    if (uploadZoneEl && uploadZoneEl.hasAttribute('data-upload-manager')) {
        // Handled by public/assets/js/upload-manager.js
        return;
    }

    const uploadZone = $('#uploadZone');
    const fileInput = $('#fileInput');

    // Prevent default drag behaviors globally
    $(document).on('dragenter dragover drop', function(e) {
        e.preventDefault();
        e.stopPropagation();
    });

    // Fix click handler to prevent infinite loop
    uploadZone.off('click').on('click', function(e) {
        // Only trigger file input if not clicking on other elements
        if (e.target === this || $(e.target).hasClass('upload-icon') || $(e.target).hasClass(
                'upload-text') || $(e.target).hasClass('upload-subtext')) {
            fileInput.trigger('click');
        }
    });

    uploadZone.off('dragover').on('dragover', function(e) {
        e.preventDefault();
        e.stopPropagation();
        $(this).addClass('dragover');
    });

    uploadZone.off('dragleave').on('dragleave', function(e) {
        e.preventDefault();
        e.stopPropagation();
        // Check if we're really leaving the upload zone
        const rect = this.getBoundingClientRect();
        const x = e.originalEvent.clientX;
        const y = e.originalEvent.clientY;

        if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) {
            $(this).removeClass('dragover');
        }
    });

    uploadZone.off('drop').on('drop', function(e) {
        e.preventDefault();
        e.stopPropagation();
        $(this).removeClass('dragover');
        const files = e.originalEvent.dataTransfer.files;
        markSelfUpload(); // Mark self-upload to prevent notification
        handleFileUpload(files);
    });

    fileInput.off('change').on('change', function() {
        markSelfUpload(); // Mark self-upload to prevent notification
        handleFileUpload(this.files);
    });
}

function setupFileSelection() {
    $('#selectAllBtn').off('click').on('click', function() {
        const allSelected = selectedFiles.size === $('.file-item').length;
        if (allSelected) {
            selectedFiles.clear();
            $('.file-item').removeClass('selected');
            $('.file-checkbox').prop('checked', false);
            $(this).html('<i class="fas fa-check-square"></i> Select All');
        } else {
            $('.file-item').each(function() {
                const uuid = $(this).data('uuid');
                selectedFiles.add(uuid);
                $(this).addClass('selected');
                $(this).find('.file-checkbox').prop('checked', true);
            });
            $(this).html('<i class="fas fa-minus-square"></i> Deselect All');
        }
        updateSelectionUI();
    });

    $('#downloadSelectedBtn').off('click').on('click', downloadSelectedFiles);
    $('#emailSelectedBtn').off('click').on('click', showEmailModal);
    $('#removeAllBtn').off('click').on('click', showRemoveAllModal);
}

document.addEventListener("paste", function(event) {
    let items = (event.clipboardData || event.originalEvent.clipboardData).items;

    for (let index in items) {
        let item = items[index];

        // If clipboard contains image
        if (item.kind === 'file' && item.type.startsWith('image/')) {
            let file = item.getAsFile();

            // Auto-switch to File Upload tab

            switchTab('file');
            // Set file into input for preview/upload
            const fileInput = document.getElementById("fileInput");

            // Create DataTransfer to assign file programmatically
            let dt = new DataTransfer();
            dt.items.add(file);
            fileInput.files = dt.files;

            // Trigger your preview/upload function
            markSelfUpload(); // Mark self-upload to prevent notification
            handleFileUpload(dt.files);

            showToast("success", "Image Detected", "Pasted image added to upload.");
        }
    }
});

function setupEmailModal() {
    $('#emailModalClose').off('click').on('click', hideEmailModal);
    $('#emailModal').off('click').on('click', function(e) {
        if (e.target === this) {
            hideEmailModal();
        }
    });

    $('#emailForm').off('submit').on('submit', function(e) {
        e.preventDefault();
        sendEmailWithFiles();
    });

    // Remove All Modal events
    $('#removeAllModalClose, #cancelRemoveAll').off('click').on('click', hideRemoveAllModal);
    $('#removeAllModal').off('click').on('click', function(e) {
        if (e.target === this) {
            hideRemoveAllModal();
        }
    });
    $('#confirmRemoveAll').off('click').on('click', removeAllFiles);
}

function handleFileUpload(files) {
    if (files.length === 0) return;

    const maxFiles = parseInt($('#maxFiles').text());
    const currentFiles = parseInt($('#fileCount').text());

    if (currentFiles + files.length > maxFiles) {
        showMessage('fileErrorMessage', `You can only upload up to ${maxFiles} files total.`);
        return;
    }

    Array.from(files).forEach(uploadFile);
}

function uploadFile(file) {
    const maxSize = 25 * 1024 * 1024; // 10MB

    if (file.size > maxSize) {
        showMessage('fileErrorMessage', `${file.name} exceeds the 25MB limit.`);
        return;
    }

    const formData = new FormData();
    formData.append('file', file);

    showProgress(true);

    $.ajax({
        url: window.ATS_HOME.routes.mediaStore,
        method: 'POST',
        data: formData,
        processData: false,
        contentType: false,
        headers: {
            'X-CSRF-TOKEN': $('meta[name="csrf-token"]').attr('content')
        },
        xhr: function() {
            const xhr = new window.XMLHttpRequest();
            xhr.upload.addEventListener('progress', function(e) {
                if (e.lengthComputable) {
                    const percent = (e.loaded / e.total) * 100;
                    updateProgress(percent);
                }
            });
            return xhr;
        },
        success: function(data) {
            showProgress(false);
            showToast('success', 'Upload Complete!', `${file.name} uploaded successfully`);
            fetchMedia();
            loadIpInfo();
            safeGtag('event', 'file_upload', {
                'file_name': file.name,
                'file_size': file.size,
                'file_type': file.type
            });
            if (window.__airtoshareGuestDiscovery) {
                window.__airtoshareGuestDiscovery.maybeLevelUpAfterSuccess();
            }
        },
        error: function(xhr) {
            showProgress(false);
            const message = xhr.responseJSON?.message || 'Upload failed.';
            showToast('error', 'Upload Failed!', message);
            if (window.__airtoshareGuestDiscovery) {
                window.__airtoshareGuestDiscovery.maybeLimitFromError(message);
            }
        }
    });
}

function showProgress(show) {
    $('#progressContainer').toggle(show);
    if (!show) {
        $('#progressFill').css('width', '0%');
    }
}

function updateProgress(percent) {
    $('#progressFill').css('width', percent + '%');
    $('#progressText').text(`Uploading... ${Math.round(percent)}%`);
}

function displayFiles(files) {
    const grid = $('#fileGrid');
    const controls = $('#fileControls');
    grid.empty();
    selectedFiles.clear();

    // Store all files for preview navigation
    allFiles = Object.values(files);

    if (!files || Object.keys(files).length === 0) {
        grid.addClass('empty').html(`
    <div class="empty-state">
        <i class="fas fa-folder-open empty-state-icon"></i>
        <p>No files uploaded yet. Start by dragging files above!</p>
    </div>
`);
        // .hidden is display:none !important, so jQuery .show()/.hide()
        // can't toggle it: switch the class instead.
        controls.addClass('hidden');
        return;
    }

    grid.removeClass('empty');
    controls.removeClass('hidden');

    Object.values(files).forEach(file => {
        if (!file.original_url || !file.preview_url) {
            console.warn('File missing URLs:', file);
            return;
        }

        const fileItem = createFileItem(file);
        grid.append(fileItem);
    });

    updateSelectionUI();
    updateRemoveAllButton(Object.keys(files).length);
}

function updateRemoveAllButton(fileCount) {
    const removeAllBtn = $('#removeAllBtn');
    if (fileCount > 0) {
        removeAllBtn.show();
        $('#totalFilesCount').text(fileCount);
    } else {
        removeAllBtn.hide();
    }
}

function showRemoveAllModal() {
    const fileCount = $('.file-item').length;
    if (fileCount === 0) {
        showToast('info', 'No Files', 'No files to remove');
        return;
    }
    $('#totalFilesCount').text(fileCount);
    $('#removeAllModal').addClass('show');
}

function hideRemoveAllModal() {
    $('#removeAllModal').removeClass('show');
}

function removeAllFiles() {
    const btn = $('#confirmRemoveAll');
    const text = $('#removeAllText');
    const loader = $('#removeAllLoader');

    // Show loading state
    btn.prop('disabled', true);
    text.hide();
    loader.show();

    // Get all file UUIDs
    const allUuids = [];
    $('.file-item').each(function() {
        allUuids.push($(this).data('uuid'));
    });

    if (allUuids.length === 0) {
        hideRemoveAllModal();
        showToast('info', 'No Files', 'No files to remove');
        return;
    }

    // Delete all files one by one
    let deletedCount = 0;
    let totalFiles = allUuids.length;

    const deleteNext = () => {
        if (deletedCount >= totalFiles) {
            // All files deleted
            btn.prop('disabled', false);
            text.show();
            loader.hide();
            hideRemoveAllModal();

            showToast('success', 'All Files Removed!', `Successfully removed ${totalFiles} files`);
            fetchMedia();
            loadIpInfo();
            selectedFiles.clear();
            return;
        }

        const uuid = allUuids[deletedCount];

        $.ajax({
            url: window.ATS_HOME.routes.mediaDestroyAll,
            method: 'DELETE',
            data: {
                uuid: uuid
            },
            headers: {
                'X-CSRF-TOKEN': $('meta[name="csrf-token"]').attr('content')
            },
            success: function() {
                deletedCount++;
                deleteNext();
            },
            error: function() {
                // Continue with next file even if one fails
                deletedCount++;
                deleteNext();
            }
        });
    };

    deleteNext();
}
let allFiles = [];
let currentPreviewIndex = 0;

// File-type info for the card tile (icon, colour class, badge label).
function fileTypeInfo(name, mime) {
    const ext = (String(name || '').split('.').pop() || '').toLowerCase();
    const m = String(mime || '').toLowerCase();
    const map = [
        ['pdf',     'fa-solid fa-file-pdf',        ['pdf'], m === 'application/pdf'],
        ['word',    'fa-solid fa-file-word',       ['doc', 'docx', 'odt', 'rtf', 'pages'], m.includes('wordprocessing') || m === 'application/msword'],
        ['excel',   'fa-solid fa-file-excel',      ['xls', 'xlsx', 'ods', 'numbers'], m.includes('spreadsheet') || m === 'application/vnd.ms-excel'],
        ['excel',   'fa-solid fa-file-csv',        ['csv', 'tsv'], m === 'text/csv'],
        ['slides',  'fa-solid fa-file-powerpoint', ['ppt', 'pptx', 'odp', 'key'], m.includes('presentation') || m.includes('powerpoint')],
        ['archive', 'fa-solid fa-file-zipper',     ['zip', 'rar', '7z', 'tar', 'gz', 'bz2', 'xz'], m.includes('zip') || m.includes('compressed') || m.includes('x-tar')],
        ['android', 'fa-brands fa-android',        ['apk', 'aab'], m === 'application/vnd.android.package-archive'],
        ['image',   'fa-solid fa-file-image',      [], m.startsWith('image/')],
        ['video',   'fa-solid fa-file-video',      [], m.startsWith('video/')],
        ['audio',   'fa-solid fa-file-audio',      [], m.startsWith('audio/')],
        ['code',    'fa-solid fa-file-code',       ['js', 'ts', 'jsx', 'tsx', 'php', 'py', 'rb', 'java', 'kt', 'c', 'h', 'cpp', 'cs', 'go', 'rs', 'swift', 'sh', 'sql', 'html', 'css', 'scss', 'json', 'xml', 'yml', 'yaml', 'md'], false],
        ['text',    'fa-solid fa-file-lines',      ['txt', 'log', 'ini', 'cfg'], m.startsWith('text/')]
    ];
    for (const [type, icon, exts, mimeHit] of map) {
        if (mimeHit || exts.includes(ext)) {
            return { type, icon, label: (ext && ext.length <= 5 ? ext : type).toUpperCase() };
        }
    }
    return { type: 'other', icon: 'fa-solid fa-file', label: (ext && ext.length <= 5 ? ext : 'FILE').toUpperCase() };
}

function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function createFileItem(file) {
    const isImage = file.mime_type.startsWith('image/');
    const isVideo = file.mime_type.startsWith('video/');
    const t = fileTypeInfo(file.name, file.mime_type);
    const safeName = escapeHtml(file.name);
    const tile = `<div class="preview-frame"><div class="fc-tile"><i class="${t.icon}" aria-hidden="true"></i></div></div>`;

    const item = $(`
<div class="column is-12 preview-row file-item fc-card fc-t-${t.type}" data-uuid="${escapeHtml(file.uuid)}"
     data-preview-uuid="${escapeHtml(file.uuid)}"
     data-preview-mime="${escapeHtml(file.mime_type)}"
     data-preview-size="${escapeHtml(file.size)}"
     data-preview-url="${escapeHtml(file.original_url)}"
     data-preview-name="${safeName}"
     data-fc-icon="${t.icon}">
    <div class="fc-media">
        <div class="file-preview preview-trigger" data-uuid="${escapeHtml(file.uuid)}" role="button" tabindex="0" aria-label="Preview ${safeName}">
            ${tile}
        </div>
        <label class="fc-check" title="Select">
            <input type="checkbox" class="file-checkbox" aria-label="Select ${safeName}">
            <span class="fc-check-box" aria-hidden="true"><i class="fa-solid fa-check"></i></span>
        </label>
        <span class="fc-badge">${escapeHtml(t.label)}</span>
        ${isVideo ? '<span class="fc-play" aria-hidden="true"><i class="fa-solid fa-play"></i></span>' : ''}
        <span class="fc-zoom" aria-hidden="true"><i class="fa-solid fa-${isImage || isVideo ? 'expand' : 'eye'}"></i></span>
    </div>
    <div class="file-info">
        <div class="file-name" title="${safeName}">${safeName}</div>
        <div class="fc-meta">
            <span class="file-size">${escapeHtml(file.size)}</span>
            <div class="file-actions">
                <a class="action-btn download preview-download" href="${escapeHtml(file.original_url)}" download title="Download" aria-label="Download ${safeName}">
                    <i class="fa-solid fa-download"></i>
                </a>
                <button type="button" class="action-btn fc-del" title="Delete" aria-label="Delete ${safeName}">
                    <i class="fa-solid fa-trash-can"></i>
                </button>
            </div>
        </div>
    </div>
</div>
    `);

    // Checkbox selection
    item.find('.file-checkbox').change(function() {
        const uuid = item.data('uuid');
        if (this.checked) {
            selectedFiles.add(uuid);
            item.addClass('is-selected');
        } else {
            selectedFiles.delete(uuid);
            item.removeClass('is-selected');
        }
        updateSelectionUI();
    });

    // Preview click handler
    item.find('.preview-trigger').off('click').on('click', function() {
        const uuid = $(this).data('uuid');
        openPreviewModal(uuid);
    });
    item.find('.preview-trigger').on('keydown', function(e) {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openPreviewModal($(this).data('uuid'));
        }
    });

    // Download button (anchor — preview-renderer also exposes .preview-download)
    item.find('.download').off('click').on('click', function(e) {
        e.stopPropagation();
    });

    // Delete button
    item.find('.fc-del').off('click').on('click', function(e) {
        e.stopPropagation();
        deleteFile(file.uuid);
    });

    return item;
}

// Preview Modal Functions
function openPreviewModal(uuid) {
    const index = allFiles.findIndex(f => f.uuid === uuid);
    if (index === -1) return;

    currentPreviewIndex = index;
    showPreview(currentPreviewIndex);
    $('#previewModal').addClass('show');
}

function hideAllPreviewElements() {
    $('#previewImage, #previewVideo, #previewAudioWrap, #previewPdf, #previewText, #previewDocument, #pvLoader')
        .addClass('hidden');
}

function showPreviewElement($el) {
    $el.removeClass('hidden');
}

// What the modal can show for a file. Images, video and audio play
// in the browser; PDFs only on desktop (mobile browsers can't embed
// them); small text/code files as text. Everything else: download.
const TEXT_PREVIEW_MAX_BYTES = 512 * 1024;
function previewKind(file) {
    const m = (file.mime_type || '').toLowerCase();
    const n = (file.name || '').toLowerCase();
    const bytes = Number(file.size_bytes) || 0;
    if (m.startsWith('image/')) {
        // formats browsers can't decode
        return /heic|heif|tiff|photoshop|x-icon-raw|raw/.test(m) ? 'download' : 'image';
    }
    if (m.startsWith('video/')) {
        const v = document.getElementById('previewVideo');
        return v && v.canPlayType && v.canPlayType(m) === '' ? 'download' : 'video';
    }
    if (m.startsWith('audio/')) {
        const a = document.getElementById('previewAudio');
        return a && a.canPlayType && a.canPlayType(m) === '' ? 'download' : 'audio';
    }
    if (m === 'application/pdf') return (!bytes || bytes <= PDF_PREVIEW_MAX_BYTES) ? 'pdf' : 'download';
    if (isTextFile(m, n) && (!bytes || bytes <= TEXT_PREVIEW_MAX_BYTES)) return 'text';
    return 'download';
}

// PDF preview with PDF.js (rendered to canvases, so it works on phones
// and doesn't depend on the browser's built-in PDF viewer).
const PDFJS_URL = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js';
const PDFJS_WORKER_URL = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
const PDF_PREVIEW_MAX_PAGES = 20;
const PDF_PREVIEW_MAX_BYTES = 25 * 1024 * 1024;
let pdfJsPromise = null;
let pdfRenderToken = 0;

function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (!pdfJsPromise) {
        pdfJsPromise = new Promise(function (resolve, reject) {
            const s = document.createElement('script');
            s.src = PDFJS_URL;
            s.async = true;
            s.onload = function () {
                if (window.pdfjsLib) {
                    window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_URL;
                    resolve(window.pdfjsLib);
                } else {
                    pdfJsPromise = null;
                    reject(new Error('pdf.js missing'));
                }
            };
            s.onerror = function () { pdfJsPromise = null; reject(new Error('pdf.js failed to load')); };
            document.head.appendChild(s);
        });
    }
    return pdfJsPromise;
}

async function renderPdfPreview(file) {
    const token = ++pdfRenderToken;
    const pagesEl = document.getElementById('pvPdfPages');
    pagesEl.innerHTML = '';
    $('#pvPdfMore').addClass('hidden').text('');
    showPreviewElement($('#pvLoader'));
    let doc = null;
    try {
        const pdfjsLib = await loadPdfJs();
        doc = await pdfjsLib.getDocument({ url: file.preview_url || file.original_url }).promise;
        if (token !== pdfRenderToken) { doc.destroy(); return; }
        $('#pvLoader').addClass('hidden');
        showPreviewElement($('#previewPdf'));
        const box = document.getElementById('previewPdf');
        const targetWidth = Math.max(240, Math.min(box.clientWidth - 24, 900));
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const count = Math.min(doc.numPages, PDF_PREVIEW_MAX_PAGES);
        for (let i = 1; i <= count; i++) {
            if (token !== pdfRenderToken) break;
            const page = await doc.getPage(i);
            const base = page.getViewport({ scale: 1 });
            const viewport = page.getViewport({ scale: (targetWidth / base.width) * dpr });
            const canvas = document.createElement('canvas');
            canvas.className = 'pv-pdf-page';
            canvas.width = Math.floor(viewport.width);
            canvas.height = Math.floor(viewport.height);
            canvas.style.width = Math.floor(viewport.width / dpr) + 'px';
            canvas.setAttribute('aria-label', `Page ${i}`);
            pagesEl.appendChild(canvas);
            await page.render({ canvasContext: canvas.getContext('2d'), viewport: viewport }).promise;
        }
        if (token === pdfRenderToken && doc.numPages > count) {
            $('#pvPdfMore').text(`Showing the first ${count} of ${doc.numPages} pages. Download the PDF to see the rest.`).removeClass('hidden');
        }
    } catch (e) {
        if (token !== pdfRenderToken) return;
        $('#previewPdf').addClass('hidden');
        showDownloadPanel(file, "This PDF couldn't be previewed. Download it to open it.");
    } finally {
        if (doc) { try { doc.destroy(); } catch (e) { /* ignore */ } }
    }
}

function showDownloadPanel(file, note) {
    const t = fileTypeInfo(file.name, file.mime_type);
    $('#pvDlTile').attr('class', `pv-dl-tile fc-card fc-t-${t.type}`);
    $('#pvDlIcon').attr('class', t.icon);
    $('#pvDlExt').text(t.label);
    $('#pvDlName').text(file.name || 'File');
    $('#pvDlMeta').text([file.size, t.label + ' file'].filter(Boolean).join(' · '));
    $('#pvDlNote').text(note || "Preview isn't available for this file type. Download it to open it on your device.");
    $('#pvLoader').addClass('hidden');
    showPreviewElement($('#previewDocument'));
}

function stopPreviewMedia() {
    const video = $('#previewVideo')[0];
    const audio = $('#previewAudio')[0];
    if (video) { video.pause(); video.removeAttribute('src'); video.load(); }
    if (audio) { audio.pause(); audio.removeAttribute('src'); audio.load(); }
    $('#previewImage').off('.preview').attr('src', '');
    pdfRenderToken++;
    $('#pvPdfPages').empty();
}

function showPreview(index) {
    if (index < 0 || index >= allFiles.length) return;

    const file = allFiles[index];
    currentPreviewIndex = index;

    // Update header info
    $('#previewFileName').text(file.name);
    $('#previewFileSize').text(file.size);
    $('#previewCounter').text(`${index + 1} / ${allFiles.length}`);

    hideAllPreviewElements();
    stopPreviewMedia();

    const mediaUrl = file.preview_url || file.original_url;
    const kind = previewKind(file);

    if (kind === 'image') {
        const img = $('#previewImage');
        showPreviewElement($('#pvLoader'));
        img.on('load.preview', function () {
            $('#pvLoader').addClass('hidden');
            showPreviewElement(img);
        }).on('error.preview', function () {
            if (file.original_url && img.attr('src') !== file.original_url) {
                img.attr('src', file.original_url);
                return;
            }
            img.addClass('hidden');
            showDownloadPanel(file, "This image couldn't be shown in the browser. Download it to view it.");
        });
        img.attr('alt', file.name || 'Preview').attr('src', mediaUrl);
    } else if (kind === 'video') {
        const video = $('#previewVideo')[0];
        showPreviewElement($('#pvLoader'));
        video.onloadeddata = function () {
            $('#pvLoader').addClass('hidden');
            showPreviewElement($('#previewVideo'));
        };
        video.onerror = function () {
            $('#previewVideo').addClass('hidden');
            showDownloadPanel(file, "This video format can't be played in the browser. Download it to watch it.");
        };
        video.src = mediaUrl;
        video.load();
    } else if (kind === 'audio') {
        const audio = $('#previewAudio')[0];
        $('#pvAudioName').text(file.name || 'Audio');
        $('#pvAudioMeta').text(file.size || '');
        audio.onerror = function () {
            $('#previewAudioWrap').addClass('hidden');
            showDownloadPanel(file, "This audio format can't be played in the browser. Download it to listen.");
        };
        audio.onplay = function () { $('#previewAudioWrap').addClass('is-playing'); };
        audio.onpause = audio.onended = function () { $('#previewAudioWrap').removeClass('is-playing'); };
        audio.src = mediaUrl;
        audio.load();
        showPreviewElement($('#previewAudioWrap'));
    } else if (kind === 'pdf') {
        renderPdfPreview(file);
    } else if (kind === 'text') {
        loadTextPreview(file);
    } else {
        const why = (file.mime_type || '') === 'application/pdf'
            ? 'This PDF is too large to preview. Download it to open it.'
            : (isTextFile((file.mime_type || '').toLowerCase(), (file.name || '').toLowerCase())
                ? 'This file is too large to preview. Download it to open it.'
                : null);
        showDownloadPanel(file, why);
    }

    // Update navigation buttons
    $('#previewPrevBtn').prop('disabled', index === 0);
    $('#previewNextBtn').prop('disabled', index === allFiles.length - 1);
}

// Check if file is a text/code file
function isTextFile(mimeType, fileName) {
    const textMimes = ['text/', 'application/json', 'application/javascript', 'application/xml',
        'application/x-httpd-php'
    ];
    const codeExtensions = ['.js', '.ts', '.jsx', '.tsx', '.py', '.php', '.html', '.css', '.scss', '.sass',
        '.json', '.xml', '.yaml', '.yml', '.md', '.txt', '.log', '.sql', '.sh', '.bash',
        '.c', '.cpp', '.h', '.java', '.rb', '.go', '.rs', '.swift', '.kt', '.vue', '.svelte'
    ];

    if (textMimes.some(m => mimeType.includes(m))) return true;
    return codeExtensions.some(ext => fileName.endsWith(ext));
}

// Get language from file extension
function getLanguageFromFile(fileName) {
    const ext = fileName.substring(fileName.lastIndexOf('.')).toLowerCase();
    const langMap = {
        '.js': 'JavaScript',
        '.ts': 'TypeScript',
        '.jsx': 'React JSX',
        '.tsx': 'React TSX',
        '.py': 'Python',
        '.php': 'PHP',
        '.html': 'HTML',
        '.css': 'CSS',
        '.scss': 'SCSS',
        '.json': 'JSON',
        '.xml': 'XML',
        '.yaml': 'YAML',
        '.yml': 'YAML',
        '.md': 'Markdown',
        '.txt': 'Text',
        '.log': 'Log',
        '.sql': 'SQL',
        '.sh': 'Shell',
        '.bash': 'Bash',
        '.c': 'C',
        '.cpp': 'C++',
        '.h': 'C Header',
        '.java': 'Java',
        '.rb': 'Ruby',
        '.go': 'Go',
        '.rs': 'Rust',
        '.swift': 'Swift',
        '.kt': 'Kotlin',
        '.vue': 'Vue',
        '.svelte': 'Svelte',
        '.env': 'Environment'
    };
    return langMap[ext] || 'Text';
}

// Load text file content for preview
function loadTextPreview(file) {
    showPreviewElement($('#previewText'));
    $('#previewCodeContent').text('Loading...');
    $('#previewLanguage').text(getLanguageFromFile(file.name));

    fetch(file.preview_url || file.original_url)
        .then(response => response.text())
        .then(text => {
            // Limit preview to first 10000 characters
            const truncated = text.length > 10000 ? text.substring(0, 10000) + '\n\n... (truncated)' : text;
            $('#previewCodeContent').text(truncated);
        })
        .catch(err => {
            $('#previewCodeContent').text('Failed to load file content');
        });
}

// Setup copy code button
document.addEventListener('DOMContentLoaded', function() {
    $(document).on('click', '#previewCopyCodeBtn', function() {
        const code = $('#previewCodeContent').text();
        navigator.clipboard.writeText(code).then(() => {
            const btn = $(this);
            btn.html('<i class="fas fa-check"></i>');
            showToast('success', 'Copied!', 'Code copied to clipboard');
            setTimeout(() => btn.html('<i class="fas fa-copy"></i>'), 2000);
        });
    });
});

function getFileIcon(mimeType) {
    if (mimeType.includes('pdf')) return 'fa-file-pdf';
    if (mimeType.includes('word') || mimeType.includes('document')) return 'fa-file-word';
    if (mimeType.includes('excel') || mimeType.includes('spreadsheet')) return 'fa-file-excel';
    if (mimeType.includes('zip') || mimeType.includes('rar')) return 'fa-file-archive';
    if (mimeType.includes('text')) return 'fa-file-alt';
    return 'fa-file';
}

function closePreviewModal() {
    $('#previewModal').removeClass('show');
    hideAllPreviewElements();
    stopPreviewMedia();
}

function showNextPreview() {
    if (currentPreviewIndex < allFiles.length - 1) {
        showPreview(currentPreviewIndex + 1);
    }
}

function showPrevPreview() {
    if (currentPreviewIndex > 0) {
        showPreview(currentPreviewIndex - 1);
    }
}

function downloadCurrentPreview() {
    if (currentPreviewIndex >= 0 && currentPreviewIndex < allFiles.length) {
        downloadSingleFile(allFiles[currentPreviewIndex]);
    }
}

function updateSelectionUI() {
    const count = selectedFiles.size;
    const total = $('.file-item').length;

    $('#selectionCount').text(`${count} files selected`);
    $('#downloadSelectedBtn').prop('disabled', count === 0);
    $('#emailSelectedBtn').prop('disabled', count === 0);

    const selectAllBtn = $('#selectAllBtn');
    if (count === total && total > 0) {
        selectAllBtn.html('<i class="fas fa-minus-square"></i> Deselect All');
    } else {
        selectAllBtn.html('<i class="fas fa-check-square"></i> Select All');
    }
}

function downloadSingleFile(file) {
    const link = document.createElement('a');
    link.href = file.original_url;
    link.download = file.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function downloadSelectedFiles() {
    if (selectedFiles.size === 0) return;

    if (selectedFiles.size === 1) {
        // Single file download
        const uuid = Array.from(selectedFiles)[0];
        const fileItem = $(`.file-item[data-uuid="${uuid}"]`);
        const fileName = fileItem.find('.file-name').text();
        const fileUrl = fileItem.attr('data-preview-url') ||
            fileItem.find('.preview-download').attr('href') ||
            fileItem.find('.file-preview img.preview-media').attr('src');

        downloadSingleFile({
            original_url: fileUrl,
            name: fileName
        });
    } else {
        // Multiple files - create zip
        downloadAsZip();
    }
}

function downloadAsZip() {
    const selectedUuids = Array.from(selectedFiles);

    showToast('info', 'Preparing Download', 'Creating zip file for multiple files...');

    $.ajax({
        url: '/api/v1/media/download-zip',
        method: 'POST',
        data: JSON.stringify({
            uuids: selectedUuids
        }),
        contentType: 'application/json',
        headers: {
            'X-CSRF-TOKEN': $('meta[name="csrf-token"]').attr('content')
        },
        xhrFields: {
            responseType: 'blob'
        },
        success: function(blob) {
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `shared-files-${Date.now()}.zip`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);

            showToast('success', 'Download Complete!', 'Files downloaded as zip archive');
        },
        error: function() {
            showToast('error', 'Download Failed!', 'Failed to create zip file');
        }
    });
}

function showEmailModal() {
    if (selectedFiles.size === 0) return;
    $('#emailModal').addClass('is-active');
}

function hideEmailModal() {
    $('#emailModal').removeClass('is-active');
    $('#emailForm')[0].reset();
}

function sendEmailWithFiles() {
    const toEmail = $('#toEmail').val();
    const subject = $('#emailSubject').val();
    const message = $('#emailMessage').val();
    const selectedUuids = Array.from(selectedFiles);

    const btn = $('#sendEmailBtn');
    const text = $('#sendEmailText');
    const loader = $('#emailLoader');

    btn.prop('disabled', true);
    text.hide();
    loader.show();

    $.ajax({
        url: '/api/v1/email-files',
        method: 'POST',
        data: JSON.stringify({
            to_email: toEmail,
            subject: subject,
            message: message,
            uuids: selectedUuids
        }),
        contentType: 'application/json',
        headers: {
            'X-CSRF-TOKEN': $('meta[name="csrf-token"]').attr('content')
        },
        success: function() {
            btn.prop('disabled', false);
            text.show();
            loader.hide();

            hideEmailModal();
            showToast('success', 'Email Sent!', 'Files sent successfully via email');
        },
        error: function(xhr) {
            btn.prop('disabled', false);
            text.show();
            loader.hide();

            const message = xhr.responseJSON?.message || 'Failed to send email.';
            showToast('error', 'Email Failed!', message);
        }
    });
}

function deleteFile(uuid) {
    if (!confirm('Are you sure you want to delete this file?')) return;

    selectedFiles.delete(uuid);

    $.ajax({
        url: window.ATS_HOME.routes.mediaDestroyAll,
        method: 'DELETE',
        data: {
            uuid: uuid
        },
        headers: {
            'X-CSRF-TOKEN': $('meta[name="csrf-token"]').attr('content')
        },
        success: function() {
            showToast('success', 'Deleted!', 'File deleted successfully');
            fetchMedia();
            loadIpInfo();
        },
        error: function() {
            showToast('error', 'Delete Failed!', 'Failed to delete file');
        }
    });
}

function showFullscreen(imageSrc) {
    $('#fullscreenImage').attr('src', imageSrc);
    $('#fullscreenOverlay').addClass('is-active');
}

document.addEventListener('DOMContentLoaded', function() {
    $('#fullscreenClose, #fullscreenOverlay').click(function(e) {
        if (e.target === this) {
            $('#fullscreenOverlay').removeClass('is-active');
        }
    });
});

function showMessage(elementId, message) {
    const element = $(`#${elementId}`);
    element.find('span').text(message);
    element.show();

    setTimeout(() => {
        element.hide();
    }, 5000);
}

document.addEventListener('DOMContentLoaded', function() {
    // Close modal
    $('#previewCloseBtn').click(function(e) {

        closePreviewModal();

    });

    // Navigation
    $('#previewNextBtn').click(showNextPreview);
    $('#previewPrevBtn').click(showPrevPreview);

    // Download
    $('#previewDownloadBtn, #previewDocDownloadBtn').click(downloadCurrentPreview);

    // Keyboard navigation
    // Swipe left/right on touch screens to move between files
    (function () {
        const area = document.getElementById('previewContainer');
        if (!area) return;
        let sx = null, sy = null;
        area.addEventListener('touchstart', function (e) {
            if (e.touches.length !== 1) return;
            sx = e.touches[0].clientX; sy = e.touches[0].clientY;
        }, { passive: true });
        area.addEventListener('touchend', function (e) {
            if (sx === null) return;
            const dx = e.changedTouches[0].clientX - sx;
            const dy = e.changedTouches[0].clientY - sy;
            sx = null;
            if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
                if (dx < 0) showNextPreview(); else showPrevPreview();
            }
        }, { passive: true });
    })();

    $(document).keydown(function(e) {
        if ($('#previewModal').hasClass('show')) {
            if (e.key === 'Escape') {
                closePreviewModal();
            } else if (e.key === 'ArrowRight') {
                showNextPreview();
            } else if (e.key === 'ArrowLeft') {
                showPrevPreview();
            }
        }
    });
});

// QR slot fallback wiring (task 7.3, design.md > Component 1 frontend).
//
// Acceptance criterion 1.5: when /qr/{slug} fails (the controller
// returns HTTP 503 with the fallback HTML), the surrounding <img>
// fires its `error` event. We replace the broken image and its
// download anchor with the share URL text plus an error banner so
// the user can still copy the link manually. The download
// affordance is removed entirely in this branch (criterion 1.5
// forbids offering a download when generation failed).
//
// Wired with addEventListener so the handler is independent of the
// jQuery-based UI plumbing above; if jQuery fails to load the
// fallback still works.
(function () {
    var slot = document.querySelector('[data-qr-slot]');
    if (!slot) {
        return;
    }
    var img = slot.querySelector('[data-qr-image]');
    var anchor = slot.querySelector('[data-qr-download]');
    var fallback = slot.querySelector('[data-qr-fallback]');
    if (!img || !fallback) {
        return;
    }

    function revealFallback() {
        if (anchor) {
            anchor.classList.add('hidden');
            // Disable the click-to-download path entirely so a
            // late-arriving click cannot trigger a 503 PNG load.
            anchor.setAttribute('aria-hidden', 'true');
            anchor.setAttribute('tabindex', '-1');
            anchor.addEventListener('click', function (e) {
                e.preventDefault();
            });
        }
        fallback.classList.remove('hidden');
    }

    img.addEventListener('error', revealFallback);
})();

// Landing pages link here with ?share=files so the visitor lands on
// the uploader itself, not the top of the page. Browsers block a
// programmatic file-picker open without a user gesture, so we scroll
// and pulse the dropzone instead.
(function () {
    if (new URLSearchParams(window.location.search).get('share') !== 'files') {
        return;
    }
    var input = document.getElementById('fileInput');
    var target = input ? (input.closest('section, .card, .box, form') || input.parentElement) : null;
    if (!target) {
        return;
    }
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    target.style.transition = 'box-shadow .4s ease';
    target.style.boxShadow = '0 0 0 4px rgba(59,130,246,.45)';
    setTimeout(function () { target.style.boxShadow = ''; }, 2200);
})();
