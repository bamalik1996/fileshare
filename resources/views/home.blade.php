@extends('layouts.app')

{{-- Brand-led title: the generic "send files between devices" keyword belongs
     to the /send-files-between-devices pillar page, so the two stop competing
     for the same query (GSC showed near-identical titles cannibalising). --}}
@section('title', 'AirToShare – Share Files & Text Instantly, No App')
@section('description', 'Send files and text between any devices, phone to PC or Android to iPhone, instantly in your browser. A free AirDrop alternative. No app, no signup.')

@section('keywords', 'airdrop for pc, airdrop for windows, airdrop for android, send files between devices, transfer files from phone to pc, share files between devices, wetransfer alternative, online clipboard, share text between devices, file sharing no signup')

@section('schema')
    <script type="application/ld+json">
{
  "@@context": "https://schema.org",
  "@@type": "WebSite",
  "@@id": "{{ url('/') }}#website",
  "name": "AirToShare",
  "url": "{{ url('/') }}",
  "description": "Free browser-based file and text sharing between any devices: on the same Wi-Fi, by share link, QR code or room code. No app, no signup.",
  "inLanguage": "en",
  "publisher": { "@@type": "Organization", "name": "AirToShare", "url": "{{ url('/') }}" }
}
</script>
@endsection

@section('content')

    <div id="airtoshare-app"
        @if (isset($share) && $share)
            data-airtoshare-share-id="{{ $share->id }}"
            data-airtoshare-share-uuid="{{ $share->uuid }}"
        @endif
        @if (isset($room) && $room)
            data-airtoshare-room-id="{{ $room->id }}"
            data-airtoshare-room-code="{{ $room->code }}"
        @endif
        @if (isset($share) && $share && $share->is_e2ee)
            data-airtoshare-e2ee="1"
        @endif
        @if (isset($viewingShare) && $viewingShare)
            data-airtoshare-viewing="1"
        @endif
        @if (isset($shareMedia))
            data-airtoshare-bound-media="1"
        @endif
        @if (isset($share) && $share && $share->hasPassword())
            data-airtoshare-has-password="1"
        @endif
    >

    @if (session('status'))
        <div class="message success" style="margin-bottom: 1rem;">
            <i class="fas fa-check-circle"></i>
            <span>{{ session('status') }}</span>
        </div>
    @endif

    <!-- Hero + tool (split stage on wide screens, stacked on mobile) -->
    <div class="home-stage-band">
    <div class="home-stage">
    <header class="home-hero">
        <span class="home-hero-badge">Free · No install · Any browser</span>
        <h1 class="home-hero-title">
            Share text &amp; files
            <span class="rd-underline">instantly<svg viewBox="0 0 220 14" preserveAspectRatio="none" aria-hidden="true"><path d="M4 10 C 60 2, 160 2, 216 8" fill="none" stroke="#0891B2" stroke-width="5" stroke-linecap="round"></path></svg></span>
        </h1>
        <p class="home-hero-lead">A free, no-install AirDrop alternative for Windows, Mac, Android and iPhone. Save on this device, then open it on any other — over Wi‑Fi, a share link or a QR code.</p>
        <ul class="rd-checks">
            <li><svg viewBox="0 0 24 24" fill="none" stroke="#0E9F6E" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"></path></svg>No app</li>
            <li><svg viewBox="0 0 24 24" fill="none" stroke="#0E9F6E" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"></path></svg>No signup</li>
            <li><svg viewBox="0 0 24 24" fill="none" stroke="#0E9F6E" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"></path></svg><span class="rd-mono">500 MB</span>&nbsp;per file</li>
        </ul>
        <p class="rd-platforms"><span class="rd-dot-live" aria-hidden="true"></span>Works on Windows · Mac · Android · iPhone · Linux</p>
    </header>

    <div class="home-workspace">

    <!-- Status chips -->
    <div class="home-status-bar" aria-label="Session status">
        <div class="home-chip home-chip--device device-nickname-container">
            <i class="fas fa-laptop" aria-hidden="true"></i>
            <span class="device-nickname" id="deviceNickname" title="Click to edit">My Device</span>
            <input type="text" class="nickname-input hidden" id="nicknameInput" placeholder="Device name">
            <button class="nickname-edit-btn" id="editNicknameBtn" type="button" title="Edit name" aria-label="Edit device name">
                <i class="fas fa-pencil-alt"></i>
            </button>
        </div>
        <div class="home-chip">
            <i class="fas fa-network-wired" aria-hidden="true"></i>
            <span class="home-chip-label">IP</span>
            <span id="userIp">…</span>
        </div>
        <div class="home-chip">
            <i class="fas fa-folder" aria-hidden="true"></i>
            <span class="home-chip-label">Files</span>
            <span><span id="fileCount">0</span>/<span id="maxFiles">20</span></span>
        </div>
        <div class="home-chip">
            <i class="fas fa-weight-hanging" aria-hidden="true"></i>
            <span class="home-chip-label">Max</span>
            <span id="maxFileSize">500 MB</span>
        </div>
        <div class="home-chip home-chip--expiry hidden" id="expiryCountdown">
            <i class="fas fa-hourglass-half" aria-hidden="true"></i>
            <span class="home-chip-label">Expires</span>
            <span id="countdownTimer" class="countdown-badge">--:--:--</span>
        </div>
        <div class="home-chip home-chip--sync hidden" id="lastActivity">
            <i class="fas fa-clock" aria-hidden="true"></i>
            <span class="home-chip-label">Sync</span>
            <span id="lastActivityTime">Just now</span>
        </div>
        @if (isset($room) && $room)
            <div class="home-chip home-chip--room">
                <i class="fas fa-users" aria-hidden="true"></i>
                <span class="home-chip-label">Room</span>
                <span>{{ $room->code }}</span>
            </div>
        @endif
    </div>

    <!-- Actions toolbar -->
    <div class="home-toolbar" role="toolbar" aria-label="Share actions">
        <div class="home-toolbar-group">
            <button class="home-tool-btn home-tool-btn--primary" id="showQRBtn" type="button" title="Share link and QR code">
                <i class="fas fa-share-nodes" aria-hidden="true"></i>
                <span>Share link</span>
            </button>
        </div>
        <span class="home-toolbar-divider" aria-hidden="true"></span>
        <div class="home-toolbar-group">
            <button class="home-tool-btn" id="joinRoomBtn" type="button">
                <i class="fas fa-door-open" aria-hidden="true"></i>
                <span>Join room</span>
            </button>
            <button class="home-tool-btn" id="createRoomBtn" type="button">
                <i class="fas fa-plus-circle" aria-hidden="true"></i>
                <span>New room</span>
            </button>
        </div>
        <span class="home-toolbar-divider" aria-hidden="true"></span>
        <div class="home-toolbar-group">
            <button class="home-tool-btn" id="sharePasswordBtn" type="button" title="Password-protect this share">
                <i class="fas fa-key" aria-hidden="true"></i>
                <span id="sharePasswordBtnLabel">Password</span>
            </button>
            <label class="home-tool-btn home-tool-btn--toggle" id="e2eeToggleWrap"
                title="End-to-end encryption (key in URL # only)">
                <input type="checkbox" id="e2eeToggle" @if(isset($share) && $share && $share->is_e2ee) checked @endif>
                <i class="fas fa-lock" aria-hidden="true"></i>
                <span>E2EE</span>
            </label>
        </div>
        <span class="home-toolbar-spacer"></span>
        <button class="home-tool-btn home-tool-btn--icon" id="soundToggle" type="button" title="Notification sounds">
            <i class="fas fa-volume-up" id="soundIcon" aria-hidden="true"></i>
        </button>
    </div>

    <p class="e2ee-hint hidden" id="e2eeHint" role="status"></p>

    {{-- Share link panel: appears once the user has saved text or uploaded files --}}
    @php
        $initialShareUrl = (isset($share) && $share && empty($viewingShare))
            ? url('/s/' . $share->uuid)
            : '';
        $showShareLinkPanel = $initialShareUrl !== '';
    @endphp
    <div class="share-link-panel{{ $showShareLinkPanel ? '' : ' hidden' }}" id="shareLinkPanel" role="region"
        aria-label="Share link">
        <div class="share-link-panel-top">
            <div class="share-link-panel-title">
                <i class="fas fa-share-nodes" aria-hidden="true"></i>
                <strong>Your share link</strong>
                <span class="share-link-badge hidden" id="shareLinkPasswordBadge">
                    <i class="fas fa-key" aria-hidden="true"></i> Password on
                </span>
            </div>
            <p class="share-link-panel-hint" id="shareLinkPanelHint">
                Copy this link and send it to anyone. They can open your text and files in any browser.
            </p>
        </div>
        <div class="share-link-panel-row">
            <input type="text" class="share-link-panel-input" id="sharePageLinkInput" readonly
                value="{{ $initialShareUrl }}"
                aria-label="Share link URL">
            <button type="button" class="modern-btn share-link-copy-btn" id="copySharePageLinkBtn"
                title="Copy share link">
                <i class="fas fa-copy" aria-hidden="true"></i>
                <span>Copy link</span>
            </button>
            <button type="button" class="modern-btn secondary share-link-qr-btn" id="openShareLinkQrBtn"
                title="Show QR code for this link">
                <i class="fas fa-qrcode" aria-hidden="true"></i>
                <span>QR</span>
            </button>
        </div>
    </div>

    <!-- Modern Tabs -->
    <div class="home-editor">
    <div class="modern-tabs home-tabs">
        <button class="modern-tab active" data-tab="text" type="button">
            <i class="fas fa-align-left" aria-hidden="true"></i>
            Text
        </button>
        <button class="modern-tab" data-tab="file" type="button">
            <i class="fas fa-file-upload" aria-hidden="true"></i>
            Files
        </button>
    </div>

    <!-- Tab Contents -->
    <div class="modern-card home-editor-card">
        <!-- Text Tab -->
        <div class="tab-content active" id="text-tab">
            <div class="text-container">
                <textarea class="modern-textarea" id="textInput" data-airtoshare-clipboard-target
                    placeholder="Type or paste your text here…"
                    maxlength="500000"></textarea>

                <div class="textarea-footer">
                    <div class="char-counter" id="charCounter">0 / 500,000 characters</div>
                    <div class="button-group">
                        <button class="modern-btn clipboard-sync-btn" id="clipboardSyncBtn" title="Paste from Clipboard">
                            <i class="fas fa-clipboard"></i>
                            <span>Paste Clipboard</span>
                        </button>
                        <button class="modern-btn danger hidden" id="clearBtn">
                            <i class="fas fa-trash"></i>
                            Clear
                        </button>
                        {{--
                            Server-rendered Copy button (task 9.2, Requirement 5.1).

                            Acceptance criterion 5.1 mandates that a "Copy"
                            button be displayed next to the text panel iff
                            the Share contains at least one character of
                            text. The visibility decision is therefore made
                            on the server using the resolved $share
                            aggregate, not in JavaScript: the button is
                            simply absent from the DOM when the share has
                            no text, so the markup itself is the contract.

                            The element is data-attribute driven via
                            `data-copy="#textInput"` so the clipboard
                            module from task 9.1 handles activation,
                            tri-strategy fallback, in-flight disabling, and
                            the success indicator (Reqs 5.2-5.6) without
                            any per-page JavaScript here.
                        --}}
                        @if (isset($share) && $share && strlen((string) ($share->text_content ?? '')) >= 1)
                            <button
                                class="modern-btn"
                                type="button"
                                id="copyTextBtn"
                                data-copy="#textInput"
                                title="Copy shared text to clipboard"
                                aria-label="Copy shared text to clipboard"
                            >
                                <i class="fas fa-copy"></i>
                                <span>Copy</span>
                            </button>
                        @endif
                        <button class="modern-btn" id="saveBtn">
                            {{-- <i class="fas fa-save"></i> --}}
                            <span id="saveBtnText">Save</span>
                            <div class="loading-spinner hidden" id="saveLoader"></div>
                        </button>
                    </div>
                </div>

                <div class="links-container hidden" id="linksContainer">
                    <strong><i class="fas fa-link"></i> Detected links &amp; emails:</strong>
                    <div id="linksList" class="detected-links-list"></div>
                </div>

                <div class="message success" id="textSuccessMessage">
                    <i class="fas fa-check-circle"></i>
                    <span></span>
                </div>
                <div class="message error" id="textErrorMessage">
                    <i class="fas fa-exclamation-circle"></i>
                    <span></span>
                </div>
            </div>
        </div>

        <!-- File Tab -->
        <div class="tab-content" id="file-tab">
            <div class="file-container">
                <div class="upload-zone" id="uploadZone"
                    data-upload-manager
                    data-upload-endpoint="{{ route('media.store') }}"
                    data-upload-field="file"
                    data-upload-max-files="50"
                    data-upload-active-files="0"
                    data-upload-max-size="26214400"
                    data-chunked-start="{{ url('/api/v1/chunked-upload/start') }}"
                    data-chunked-chunk="{{ url('/api/v1/chunked-upload/chunk') }}"
                    data-chunked-status="{{ url('/api/v1/chunked-upload/status') }}"
                    data-chunked-complete="{{ url('/api/v1/chunked-upload/complete') }}">
                    <i class="fas fa-cloud-upload-alt upload-icon"></i>
                    <div class="upload-text">Drag & Drop Files Here</div>
                    <div class="upload-subtext">
                        or click to browse • Large files use resumable chunked upload
                        <br>
                        <small>Supported: {{ config('airtoshare.upload_types.label') }}</small>
                    </div>
                    <input type="file" id="fileInput" data-upload-input multiple
                        accept="{{ config('airtoshare.upload_types.accept') }}"
                        class="hidden">

                    <div class="progress-container" id="progressContainer">
                        <div class="progress-bar">
                            <div class="progress-fill" id="progressFill"></div>
                        </div>
                        <div class="progress-text" id="progressText">Uploading...</div>
                    </div>
                </div>

                <div class="message success" id="fileSuccessMessage">
                    <i class="fas fa-check-circle"></i>
                    <span></span>
                </div>
                <div class="message error" id="fileErrorMessage">
                    <i class="fas fa-exclamation-circle"></i>
                    <span></span>
                </div>
                <br />
                <!-- File Controls -->
                <div class="file-controls hidden" id="fileControls">
                    <div class="selection-info">
                        <button class="select-all-btn" id="selectAllBtn">
                            <i class="fas fa-check-square"></i>
                            Select All
                        </button>
                        <span id="selectionCount">0 files selected</span>
                    </div>
                    <div class="download-controls">
                        <button class="download-btn" id="downloadSelectedBtn" disabled>
                            <i class="fas fa-download"></i>
                            Download
                        </button>
                        {{-- <button class="download-btn email-btn" id="emailSelectedBtn" disabled>
                            <i class="fas fa-envelope"></i>
                            Email
                        </button> --}}
                        <button class="modern-btn danger hidden" id="removeAllBtn">
                            <i class="fas fa-trash-alt"></i>
                            Remove All Files
                        </button>
                    </div>
                </div>
                <div class="file-grid" id="fileGrid">
                    <div class="empty-state">
                        <i class="fas fa-folder-open empty-state-icon"></i>
                        <p>No files uploaded yet. Start by dragging files above!</p>
                    </div>
                </div>
            </div>
        </div>
    </div>
    </div>{{-- .home-editor --}}
    </div>{{-- .home-workspace --}}
    </div>{{-- .home-stage --}}
    </div>{{-- .home-stage-band --}}

    <!-- Fullscreen Preview -->
    <div class="preview-modal-overlay" id="previewModal">
        <div class="preview-modal-content">
            <div class="preview-modal-header">
                <div class="preview-file-info">
                    <p class="preview-file-name" id="previewFileName">File Name</p>
                    <span id="previewFileSize">File Size</span>
                </div>
                <div class="preview-modal-actions">
                    <button class="preview-action-btn share-btn" id="previewShareBtn" title="Share Link">
                        <i class="fas fa-share-alt"></i>
                    </button>
                    <button class="preview-action-btn" id="previewDownloadBtn" title="Download">
                        <i class="fas fa-download"></i>
                    </button>
                    <button class="preview-action-btn" id="previewCloseBtn" title="Close">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            </div>

            <div class="preview-modal-body">
                <button class="preview-nav-btn prev" id="previewPrevBtn">
                    <i class="fas fa-chevron-left"></i>
                </button>

                <div class="preview-container" id="previewContainer">
                    <!-- Loading spinner (images / video) -->
                    <div class="pv-loader hidden" id="pvLoader" aria-live="polite">
                        <span class="pv-spinner" aria-hidden="true"></span>
                        <span class="pv-loader-text">Loading preview…</span>
                    </div>

                    <!-- Image Preview -->
                    <img class="preview-image hidden" id="previewImage" src="" alt="Preview">

                    <!-- Video Preview -->
                    <video class="preview-video hidden" id="previewVideo" controls playsinline preload="metadata">
                        Your browser does not support the video tag.
                    </video>

                    <!-- Audio Preview -->
                    <div class="pv-audio hidden" id="previewAudioWrap">
                        <div class="pv-audio-art" aria-hidden="true">
                            <i class="fa-solid fa-music"></i>
                            <span class="pv-eq"><i></i><i></i><i></i><i></i></span>
                        </div>
                        <div class="pv-audio-name" id="pvAudioName"></div>
                        <div class="pv-audio-meta" id="pvAudioMeta"></div>
                        <audio class="preview-audio" id="previewAudio" controls preload="metadata">
                            Your browser does not support the audio tag.
                        </audio>
                    </div>

                    <!-- PDF Preview -->
                    <div class="pv-pdf hidden" id="previewPdf">
                        <div class="pv-pdf-pages" id="pvPdfPages"></div>
                        <div class="pv-pdf-more hidden" id="pvPdfMore"></div>
                    </div>

                    <!-- Text/Code Preview -->
                    <div class="preview-text hidden" id="previewText">
                        <div class="preview-text-header">
                            <span class="preview-language" id="previewLanguage">Text</span>
                            <button class="preview-copy-btn" id="previewCopyCodeBtn" title="Copy to clipboard">
                                <i class="fas fa-copy"></i>
                            </button>
                        </div>
                        <pre class="preview-code"><code id="previewCodeContent"></code></pre>
                    </div>

                    <!-- Document/Other Files Preview -->
                    <div class="preview-document pv-download hidden" id="previewDocument">
                        <div class="pv-dl-tile fc-card fc-t-other" id="pvDlTile" aria-hidden="true">
                            <i class="fa-solid fa-file" id="pvDlIcon"></i>
                            <span class="pv-dl-ext" id="pvDlExt">FILE</span>
                        </div>
                        <p class="pv-dl-name" id="pvDlName"></p>
                        <p class="pv-dl-meta" id="pvDlMeta"></p>
                        <p class="pv-dl-note" id="pvDlNote">Preview isn't available for this file type. Download it to open it on your device.</p>
                        <button class="modern-btn pv-dl-btn" id="previewDocDownloadBtn">
                            <i class="fa-solid fa-download"></i>
                            Download
                        </button>
                    </div>
                </div>

                <button class="preview-nav-btn next" id="previewNextBtn">
                    <i class="fas fa-chevron-right"></i>
                </button>
            </div>

            <div class="preview-modal-footer">
                <span id="previewCounter">1 / 10</span>
            </div>
        </div>
    </div>

    <!-- Email Modal -->
    <div class="modal-overlay" id="emailModal">
        <div class="modal-content">
            <div class="modal-header">
                <div class="modal-title">
                    <i class="fas fa-envelope"></i>
                    Email Files
                </div>
                <button class="modal-close" id="emailModalClose">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <form id="emailForm">
                <div class="form-group">
                    <label class="form-label">To Email:</label>
                    <input type="email" class="form-input" id="toEmail" placeholder="recipient@example.com"
                        required>
                </div>
                <div class="form-group">
                    <label class="form-label">Subject:</label>
                    <input type="text" class="form-input" id="emailSubject" value="Shared Files from AirToShare">
                </div>
                <div class="form-group">
                    <label class="form-label">Message:</label>
                    <textarea class="form-input" id="emailMessage" rows="4" placeholder="Optional message..."></textarea>
                </div>
                <div class="form-group">
                    <button type="submit" class="modern-btn" id="sendEmailBtn">
                        <i class="fas fa-paper-plane"></i>
                        <span id="sendEmailText">Send Email</span>
                        <div class="loading-spinner hidden" id="emailLoader"></div>
                    </button>
                    <button class="download-btn danger-btn" id="removeAllBtn">
                        <i class="fas fa-trash-alt"></i>
                        Remove All
                    </button>
                </div>
            </form>
        </div>
    </div>

    <!-- Join Room Modal -->
    <div class="modal-overlay" id="roomModal" role="dialog" aria-modal="true" aria-labelledby="roomModalTitle">
        <div class="modal-content room-modal">
            <div class="modal-header">
                <div class="modal-title room-modal-title" id="roomModalTitle">
                    <i class="fas fa-door-open" aria-hidden="true"></i>
                    Join Room
                </div>
                <button class="modal-close" id="roomModalClose" type="button" aria-label="Close">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="room-modal-body">
                <p class="room-modal-subtitle">
                    Enter the 6-character code shared with you to sync clipboard and files in a private room.
                </p>
                <label class="form-label" for="roomCodeInput">Room code</label>
                <input type="text" id="roomCodeInput" class="form-input room-code-input"
                    maxlength="6" placeholder="ABC234" autocomplete="off"
                    inputmode="text" autocapitalize="characters" spellcheck="false"
                    aria-describedby="roomCodeError">
                <p class="room-code-hint">Letters A–Z and numbers 2–9 (no O, I, 0, 1)</p>
                <label class="form-label" for="roomJoinPasswordInput">Room password <span class="form-label-optional">(optional)</span></label>
                <input type="password" id="roomJoinPasswordInput" class="form-input"
                    autocomplete="current-password" minlength="6" maxlength="128"
                    placeholder="Only if the room is protected">
                <p class="room-code-error hidden" id="roomCodeError" role="alert"></p>
                <div class="room-modal-actions">
                    <button type="button" class="modern-btn secondary" id="roomJoinCancel">Cancel</button>
                    <button type="button" class="modern-btn" id="roomJoinConfirm">
                        <i class="fas fa-sign-in-alt" aria-hidden="true"></i>
                        Join room
                    </button>
                </div>
            </div>
        </div>
    </div>

    <!-- Create Room Modal -->
    <div class="modal-overlay" id="createRoomModal" role="dialog" aria-modal="true" aria-labelledby="createRoomModalTitle">
        <div class="modal-content room-modal">
            <div class="modal-header">
                <div class="modal-title room-modal-title" id="createRoomModalTitle">
                    <i class="fas fa-plus-circle" aria-hidden="true"></i>
                    Create Room
                </div>
                <button class="modal-close" id="createRoomModalClose" type="button" aria-label="Close">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="room-modal-body">
                <p class="room-modal-subtitle">
                    Create a collaborative room and share the 6-character code with others.
                </p>
                <label class="form-label" for="createRoomExpiry">Expiry</label>
                <select id="createRoomExpiry" class="form-input">
                    <option value="1h">1 hour</option>
                    <option value="6h">6 hours</option>
                    <option value="24h" selected>24 hours</option>
                    <option value="7d">7 days</option>
                </select>
                <label class="form-label" for="createRoomPassword">Room password <span class="form-label-optional">(optional)</span></label>
                <input type="password" id="createRoomPassword" class="form-input"
                    autocomplete="new-password" minlength="6" maxlength="128"
                    placeholder="6–128 characters to protect the room">
                <p class="room-code-error hidden" id="createRoomError" role="alert"></p>
                <div class="room-modal-actions">
                    <button type="button" class="modern-btn secondary" id="createRoomCancel">Cancel</button>
                    <button type="button" class="modern-btn" id="createRoomConfirm">
                        <i class="fas fa-check" aria-hidden="true"></i>
                        Create room
                    </button>
                </div>
            </div>
        </div>
    </div>

    <!-- Share Password Modal -->
    <div class="modal-overlay" id="sharePasswordModal" role="dialog" aria-modal="true" aria-labelledby="sharePasswordModalTitle">
        <div class="modal-content room-modal">
            <div class="modal-header">
                <div class="modal-title room-modal-title" id="sharePasswordModalTitle">
                    <i class="fas fa-key" aria-hidden="true"></i>
                    Share password
                </div>
                <button class="modal-close" id="sharePasswordModalClose" type="button" aria-label="Close">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="room-modal-body">
                <p class="room-modal-subtitle" id="sharePasswordModalHint">
                    Add a password so only people with the secret can open your share link.
                </p>
                <label class="form-label" for="sharePasswordInput">Password</label>
                <input type="password" id="sharePasswordInput" class="form-input"
                    autocomplete="new-password" minlength="6" maxlength="128"
                    placeholder="6–128 characters">
                <p class="room-code-error hidden" id="sharePasswordError" role="alert"></p>
                <div class="room-modal-actions">
                    <button type="button" class="modern-btn secondary hidden" id="sharePasswordClear">Remove password</button>
                    <button type="button" class="modern-btn secondary" id="sharePasswordCancel">Cancel</button>
                    <button type="button" class="modern-btn" id="sharePasswordSave">
                        <i class="fas fa-save" aria-hidden="true"></i>
                        Save
                    </button>
                </div>
            </div>
        </div>
    </div>

    <!-- Remove All Confirmation Modal -->
    <div class="modal-overlay" id="removeAllModal">
        <div class="modal-content">
            <div class="modal-header">
                <div class="modal-title modal-title-danger">
                    <i class="fas fa-exclamation-triangle"></i>
                    Remove All Files
                </div>
                <button class="modal-close" id="removeAllModalClose">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="modal-body">
                <p class="modal-text-primary">
                    <strong>Are you sure you want to remove all files?</strong>
                </p>
                <p class="modal-text-secondary">
                    This action will permanently delete all <span id="totalFilesCount">0</span> files from your session.
                    This cannot be undone.
                </p>
                <div class="modal-actions">
                    <button class="modern-btn secondary" id="cancelRemoveAll">
                        <i class="fas fa-times"></i>
                        Cancel
                    </button>
                    <button class="modern-btn danger" id="confirmRemoveAll">
                        <i class="fas fa-trash-alt"></i>
                        <span id="removeAllText">Remove All Files</span>
                        <div class="loading-spinner hidden" id="removeAllLoader"></div>
                    </button>
                </div>
            </div>
        </div>
    </div>

    <!-- Share Link Modal -->
    <div class="modal-overlay" id="shareModal">
        <div class="modal-content share-modal">
            <div class="modal-header">
                <div class="modal-title">
                    <i class="fas fa-share-alt"></i>
                    <span>Share File</span>
                </div>
                <button class="modal-close-btn" id="shareModalClose">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="share-modal-body">
                <div class="share-file-name" id="shareFileName">file.jpg</div>

                <div class="share-option one-time-option">
                    <label class="toggle-switch">
                        <input type="checkbox" id="oneTimeToggle">
                        <span class="toggle-slider"></span>
                    </label>
                    <div class="share-option-info">
                        <strong>One-Time Download</strong>
                        <small>File will be deleted after first download</small>
                    </div>
                    <i class="fas fa-lock one-time-badge hidden" id="oneTimeBadge"></i>
                </div>

                <div class="share-link-container">
                    <input type="text" class="share-link-input" id="shareLinkInput" readonly>
                    <button class="modern-btn copy-share-btn" id="copyShareLink">
                        <i class="fas fa-copy"></i>
                        <span>Copy</span>
                    </button>
                </div>

                <div class="share-link-note hidden" id="oneTimeNote">
                    <i class="fas fa-info-circle"></i>
                    This link will expire after a single download
                </div>
            </div>
        </div>
    </div>

    <!-- QR Code Modal -->
    <div class="modal-overlay" id="qrModal">
        <div class="modal-content qr-modal">
            <div class="modal-header">
                <div class="modal-title">
                    <i class="fas fa-qrcode"></i>
                    Share link &amp; QR
                </div>
                <button class="modal-close" id="qrModalClose">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="qr-container">
                @if (isset($share) && $share)
                    {{--
                        Server-rendered QR slot (task 7.3, design.md > Component 1 frontend).

                        Acceptance criteria:
                          1.4 - clicking the QR offers the PNG as a download
                                via a native anchor `download` attribute, so
                                the click-to-download path works without JS.
                          1.5 - if /qr/{slug} fails (HTTP 5xx or network
                                error), the inline `error` listener replaces
                                the slot with the share URL text and an
                                error banner. No PNG download is offered in
                                that branch.

                        The slot also renders a generic <div id="qrcode"> for
                        the legacy client-side QRCode.js library so the
                        existing `generateQRCode()` flow keeps working as a
                        belt-and-braces second copy. The two are visually
                        equivalent; the server-rendered image is the
                        canonical Requirement-1 surface.
                    --}}
                    <div class="qr-slot" data-qr-slot data-share-uuid="{{ $share->uuid }}">
                        @php
                            $qrShowUrl = route('qr.show', ['slug' => $share->uuid]);
                            $qrDownloadUrl = $qrShowUrl . '?download=1';
                            $shareUrl = $share->public_slug
                                ? url('/p/' . $share->public_slug)
                                : url('/s/' . $share->uuid);
                        @endphp
                        <a
                            href="{{ $qrDownloadUrl }}"
                            download="share-{{ $share->uuid }}.png"
                            class="qr-slot-link"
                            data-qr-download
                            title="Download QR code as PNG"
                            aria-label="Download QR code as PNG"
                        >
                            <img
                                src="{{ $qrShowUrl }}"
                                alt="QR code for this share. Click to download as PNG."
                                width="200"
                                height="200"
                                loading="lazy"
                                decoding="async"
                                data-qr-image
                                data-qr-share-url="{{ $shareUrl }}"
                            >
                        </a>
                        <div
                            class="qr-slot-fallback hidden"
                            role="alert"
                            aria-live="polite"
                            data-qr-fallback
                        >
                            <p class="qr-slot-fallback-banner">
                                <i class="fas fa-exclamation-triangle"></i>
                                <strong>QR code unavailable.</strong>
                                <span>We could not generate a QR image for this share right now. Use the link below to open it.</span>
                            </p>
                            <p class="qr-slot-fallback-url" data-qr-fallback-url>
                                {{ $shareUrl }}
                            </p>
                        </div>
                    </div>
                @endif
                <div id="qrcode"></div>
                <p class="qr-share-url-line hidden" id="qrShareUrlLine">
                    <code id="qrShareUrlDisplay"></code>
                </p>
                <p class="qr-instructions" id="qrInstructions">
                    <strong>Scan this QR code</strong> with your phone camera to open your shared content.
                </p>
                <button class="modern-btn" id="copyUrlBtn">
                    <i class="fas fa-link"></i>
                    <span id="copyUrlText">Copy share link</span>
                </button>
            </div>
        </div>
    </div>

    <!-- Why AirToShare (bento) -->
    <section class="rd-section" aria-labelledby="rdWhyTitle">
        <div class="rd-section-head">
            <div>
                <span class="rd-eyebrow">01 · Why AirToShare</span>
                <h2 class="rd-section-title" id="rdWhyTitle">Built for every device you own</h2>
            </div>
        </div>
        <div class="rd-bento">
            <div class="rd-tile rd-tile--wide rd-tile--row">
                <div>
                    <h3>Devices find each other</h3>
                    <p>On the same Wi‑Fi, your open AirToShare tabs sync automatically — save on one device, it's there on the other. Like AirDrop, without the Apple-only wall.</p>
                </div>
                <svg class="rd-radar" viewBox="0 0 104 104" fill="none" aria-hidden="true">
                    <circle class="ring-1" cx="52" cy="52" r="20" stroke-width="2"></circle>
                    <circle class="ring-2" cx="52" cy="52" r="34" stroke-width="2"></circle>
                    <circle class="ring-3" cx="52" cy="52" r="48" stroke-width="2"></circle>
                    <circle cx="52" cy="52" r="6" fill="#0B6FCC"></circle>
                    <circle cx="78" cy="34" r="5" fill="#0891B2"></circle>
                    <circle cx="26" cy="68" r="5" fill="#0E9F6E"></circle>
                </svg>
            </div>
            <div class="rd-tile rd-tile--navy">
                <h3>Big files, no email walls</h3>
                <div>
                    <div class="rd-stat">500 MB</div>
                    <div class="rd-stat-sub">per file · resumable upload</div>
                </div>
            </div>
            <div class="rd-tile">
                <svg class="rd-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"></circle><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"></path></svg>
                <h3>No account needed</h3>
                <p>Guests share instantly. Sign up only for higher limits and a history of your shares.</p>
            </div>
            <div class="rd-tile">
                <svg class="rd-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M12 7v5l3 2"></path></svg>
                <h3>Auto-delete</h3>
                <p>Guest shares expire after <span class="rd-mono">24 h</span> by default — up to 30 days with a free account.</p>
            </div>
            <div class="rd-tile rd-tile--wide">
                <svg class="rd-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"></path><path d="M9 12l2 2 4-4"></path></svg>
                <h3>Private by design — and works across networks</h3>
                <p>Not on the same Wi‑Fi? Share by link, QR code or a 6-character Room. Lock it with a password, a one-time download or end-to-end encryption for text.</p>
                <div class="rd-tags">
                    <span class="rd-tag">LINK</span>
                    <span class="rd-tag">QR</span>
                    <span class="rd-tag">ROOMS</span>
                    <span class="rd-tag rd-tag--green">E2EE</span>
                </div>
            </div>
        </div>
    </section>

    <!-- How it works -->
    <section class="rd-section" aria-labelledby="rdHowTitle">
        <div class="rd-section-head">
            <div>
                <span class="rd-eyebrow">02 · How it works</span>
                <h2 class="rd-section-title" id="rdHowTitle">Three steps, whichever devices you hold</h2>
            </div>
            <a href="{{ url('/how-it-works') }}">Full walkthrough →</a>
        </div>
        <ol class="rd-steps">
            <li class="rd-step">
                <span class="rd-step-num" data-n="01" aria-hidden="true"></span>
                <div>
                    <h3>Open it on both devices</h3>
                    <p>airtoshare.app in any browser — phone, laptop or tablet. Nothing to install.</p>
                </div>
            </li>
            <li class="rd-step">
                <span class="rd-step-num" data-n="02" aria-hidden="true"></span>
                <div>
                    <h3>Drop files or paste text</h3>
                    <p>Add a password, expiry or one-time download when it matters.</p>
                </div>
            </li>
            <li class="rd-step">
                <span class="rd-step-num" data-n="03" aria-hidden="true"></span>
                <div>
                    <h3>Receive anywhere</h3>
                    <p>Open it on the same Wi‑Fi, scan the QR code, or use the share link on any network.</p>
                </div>
            </li>
        </ol>
    </section>

    <!-- Guides -->
    <section class="rd-section" aria-labelledby="rdGuidesTitle">
        <div class="rd-section-head">
            <div>
                <span class="rd-eyebrow">03 · Guides</span>
                <h2 class="rd-section-title" id="rdGuidesTitle">Guides for your devices</h2>
            </div>
            <a href="{{ url('/send-files-between-devices') }}">All guides →</a>
        </div>
        @php($rdGuides = [
            '/airdrop-for-pc' => 'AirDrop for Windows PC',
            '/airdrop-for-android' => 'AirDrop for Android',
            '/transfer-files-android-to-pc' => 'Transfer Android to PC',
            '/transfer-files-android-to-iphone' => 'Android to iPhone',
            '/online-clipboard' => 'Online clipboard',
            '/wetransfer-alternative' => 'Free WeTransfer alternatives',
        ])
        <div class="rd-guides">
            @foreach ($rdGuides as $rdPath => $rdLabel)
                <a class="rd-guide" href="{{ url($rdPath) }}">
                    {{ $rdLabel }}
                    <span class="rd-guide-arrow" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17L17 7"></path><path d="M9 7h8v8"></path></svg></span>
                </a>
            @endforeach
        </div>
    </section>

    <!-- CTA -->
    <section class="rd-cta" aria-labelledby="rdCtaTitle">
        <svg class="rd-cta-rings" viewBox="0 0 320 320" fill="none" aria-hidden="true">
            <circle cx="160" cy="160" r="70" stroke="#24405E" stroke-width="2"></circle>
            <circle cx="160" cy="160" r="110" stroke="#1C3350" stroke-width="2"></circle>
            <circle cx="160" cy="160" r="150" stroke="#152941" stroke-width="2"></circle>
            <circle cx="208" cy="124" r="6" fill="#4DD6EE"></circle>
            <circle cx="118" cy="204" r="5" fill="#0B6FCC"></circle>
        </svg>
        <div class="rd-cta-inner">
            <div>
                <h2 id="rdCtaTitle">Open it on your other device — that's the whole setup</h2>
                <p>Type <span class="rd-cta-url">airtoshare.app</span> in any browser. Free, no app, no signup.</p>
            </div>
            <a class="rd-cta-btn" href="#airtoshare-app">Start sharing free</a>
        </div>
    </section>

    <!-- SEO Content (collapsed by default — expand for details) -->
    <details class="home-learn-more">
        <summary class="home-learn-more-summary">
            <i class="fas fa-book-open" aria-hidden="true"></i>
            Learn more about AirToShare
        </summary>
    <div class="seo-content">
        
        <!-- What is AirToShare Section -->
        <section class="seo-section" id="what-is-airtoshare">
            <div class="seo-section-inner">
                <h2 class="seo-heading">
                    <i class="fas fa-info-circle"></i>
                    What is AirToShare?
                </h2>
                <div class="seo-text">
                    <p>
                        <strong>AirToShare</strong> is a free, instant file and text sharing platform designed to make transferring content between your devices effortless. If you want to <strong>share text online free</strong> or need a quick <strong>online text share</strong> tool, we've got you covered. Whether you're moving photos from your phone to your laptop, sharing documents with a colleague, or looking to <strong>share text file online</strong> securely, AirToShare provides the fastest and simplest solution. Learn <strong>how to share large text files online</strong>, understand how to <strong>text share online</strong> seamlessly, or simply <strong>share text online</strong> between devices without requiring any account registration, app installation, or cloud uploads.
                    </p>
                    <p>
                        Built with privacy at its core, AirToShare operates on your local network, meaning your files never leave your Wi-Fi environment. This approach ensures lightning-fast transfers while keeping your sensitive data secure. Simply open AirToShare on any device with a web browser, and you're ready to share instantly. No complicated setup, no waiting for uploads to complete – just seamless, peer-to-peer sharing that works the way it should.
                    </p>
                </div>
            </div>
        </section>

        <!-- Features Highlight Section (SaaS features) -->
        <section class="seo-section" id="features-section">
            <div class="seo-section-inner">
                <h2 class="seo-heading">
                    <i class="fas fa-wand-magic-sparkles"></i>
                    Share instantly — unlock more free
                </h2>
                <p class="seo-subheading" style="text-align:center;max-width:720px;margin:0 auto 1rem;opacity:.8;">
                    Guest sharing works with no signup. Create a free account for analytics, revoke, file requests, branding, and higher limits.
                </p>
                @guest('account')
                    <p class="features-account-cta">
                        <a href="{{ route('auth.register') }}" class="modern-btn">
                            <i class="fas fa-user-plus" aria-hidden="true"></i>
                            Free account — unlock pro tools
                        </a>
                        <a href="{{ route('auth.login') }}" class="modern-btn secondary">
                            Log in
                        </a>
                    </p>
                @endguest
                <div class="security-features">
                    <div class="security-feature-card">
                        <i class="fas fa-chart-line" aria-hidden="true"></i>
                        <h3>Link analytics</h3>
                        <p>See views, downloads, unique visitors, countries, and devices for every link — with a full activity log. No raw IPs stored.</p>
                        <span class="feature-pill">Free with account</span>
                    </div>
                    <div class="security-feature-card">
                        <i class="fas fa-ban" aria-hidden="true"></i>
                        <h3>Revoke &amp; limits</h3>
                        <p>Kill a link instantly, cap total downloads, or enable burn-after-reading so a file self-destructs after the first download.</p>
                        <span class="feature-pill">Free with account</span>
                    </div>
                    <div class="security-feature-card">
                        <i class="fas fa-inbox" aria-hidden="true"></i>
                        <h3>File requests</h3>
                        <p>Create a collect link and let anyone upload files to you — no account needed on their side. Perfect for client deliverables.</p>
                        <span class="feature-pill">Free with account</span>
                    </div>
                    <div class="security-feature-card">
                        <i class="fas fa-palette" aria-hidden="true"></i>
                        <h3>Your branding</h3>
                        <p>Add your logo, accent colour, and message to your public share and upload pages for a professional, branded experience.</p>
                        <span class="feature-pill">Free with account</span>
                    </div>
                    <div class="security-feature-card">
                        <i class="fas fa-lock" aria-hidden="true"></i>
                        <h3>Password &amp; E2EE</h3>
                        <p>Protect shares with a password or end-to-end encryption, with custom expiry from one hour up to 30 days.</p>
                        <span class="feature-pill feature-pill--open">Works for guests too</span>
                    </div>
                    <div class="security-feature-card">
                        <i class="fas fa-bolt" aria-hidden="true"></i>
                        <h3>Fast &amp; resumable</h3>
                        <p>Drag-and-drop, chunked resumable uploads, QR codes, real-time updates, and an installable PWA — all included.</p>
                        <span class="feature-pill feature-pill--open">No account needed</span>
                    </div>
                </div>
            </div>
        </section>

        <!-- How It Works Section -->
        <section class="seo-section" id="how-it-works-section">
            <div class="seo-section-inner">
                <h2 class="seo-heading">
                    <i class="fas fa-cogs"></i>
                    How AirToShare Works
                </h2>
                <div class="seo-steps">
                    <div class="seo-step">
                        <div class="step-number">1</div>
                        <div class="step-content">
                            <h3>Open on Any Device</h3>
                            <p>Visit AirToShare on your phone, tablet, laptop, or desktop. No downloads or installations required – it works directly in your web browser on any platform including Windows, macOS, Linux, iOS, and Android.</p>
                        </div>
                    </div>
                    <div class="seo-step">
                        <div class="step-number">2</div>
                        <div class="step-content">
                            <h3>Connect via Same Network</h3>
                            <p>Devices on the same Wi-Fi network are automatically connected using your IP address. Use the QR code feature to quickly open AirToShare on your mobile device without typing any URL.</p>
                        </div>
                    </div>
                    <div class="seo-step">
                        <div class="step-number">3</div>
                        <div class="step-content">
                            <h3>Share Instantly</h3>
                            <p>Drag and drop files or paste text, and your content is immediately available on all connected devices. Download files individually or as a ZIP archive. It's that simple – no accounts, no cloud uploads, no waiting.</p>
                        </div>
                    </div>
                </div>
            </div>
        </section>

        <!-- Use Cases Section -->
        <section class="seo-section" id="use-cases">
            <div class="seo-section-inner">
                <h2 class="seo-heading">
                    <i class="fas fa-users"></i>
                    Who Uses AirToShare?
                </h2>
                <div class="use-cases-grid">
                    <div class="use-case-card">
                        <div class="use-case-icon">
                            <i class="fas fa-code"></i>
                        </div>
                        <h3>Developers & Designers</h3>
                        <p>Quickly share code snippets, design files, screenshots, and assets between your development machine and testing devices. Perfect for responsive testing and rapid prototyping workflows.</p>
                    </div>
                    <div class="use-case-card">
                        <div class="use-case-icon">
                            <i class="fas fa-building"></i>
                        </div>
                        <h3>Office Teams</h3>
                        <p>Share documents, presentations, and meeting notes with colleagues instantly during meetings. No need to email files or use complicated file sharing systems – just share and go.</p>
                    </div>
                    <div class="use-case-card">
                        <div class="use-case-icon">
                            <i class="fas fa-home"></i>
                        </div>
                        <h3>Home Users</h3>
                        <p>Transfer photos from your phone to your computer, share recipes with family members, or move files between your personal devices without any cables or Bluetooth pairing hassles.</p>
                    </div>
                    <div class="use-case-card">
                        <div class="use-case-icon">
                            <i class="fas fa-graduation-cap"></i>
                        </div>
                        <h3>Students & Educators</h3>
                        <p>Share study materials, assignments, research papers, and lecture notes between devices during study sessions or classroom activities. Perfect for collaborative learning environments.</p>
                    </div>
                </div>
            </div>
        </section>

        <!-- Security & Privacy Section -->
        <section class="seo-section" id="security-privacy">
            <div class="seo-section-inner">
                <h2 class="seo-heading">
                    <i class="fas fa-shield-alt"></i>
                    Security & Privacy
                </h2>
                <div class="security-features">
                    <div class="security-item">
                        <i class="fas fa-network-wired"></i>
                        <div>
                            <h3>Local Network Only</h3>
                            <p>Your files stay within your local Wi-Fi network and are never uploaded to external cloud servers. This provides both faster transfer speeds and enhanced privacy protection.</p>
                        </div>
                    </div>
                    <div class="security-item">
                        <i class="fas fa-clock"></i>
                        <div>
                            <h3>Automatic Expiration</h3>
                            <p>All shared files are automatically deleted after a set period, ensuring your data doesn't linger on servers. You're always in control of your content lifecycle.</p>
                        </div>
                    </div>
                    <div class="security-item">
                        <i class="fas fa-lock"></i>
                        <div>
                            <h3>One-Time Downloads</h3>
                            <p>Enable one-time download links for sensitive files. Once downloaded, the link becomes invalid, providing an extra layer of security for confidential documents.</p>
                        </div>
                    </div>
                    <div class="security-item">
                        <i class="fas fa-user-shield"></i>
                        <div>
                            <h3>No Account Required</h3>
                            <p>We don't collect personal information or require account registration. Your privacy is protected by design – no tracking, no data harvesting, no strings attached.</p>
                        </div>
                    </div>
                </div>
            </div>
        </section>

    </div>{{-- .seo-content --}}
    </details>{{-- .home-learn-more --}}
    </div>{{-- #airtoshare-app --}}

    {{-- Server values for public/assets/js/home.js (the share tool). --}}
    <script>
        window.ATS_HOME = {
            shareHasPassword: @json(isset($share) && $share && $share->hasPassword()),
            qrBaseUrl: @json(url('/qr')),
            routes: {
                roomStore: @json(route('room.store')),
                sharePasswordUpdate: @json(route('share.password.update')),
                shareGetText: @json(route('share.get.text')),
                limitsIndex: @json(route('limits.index')),
                mediaIndex: @json(route('media.index')),
                shareStoreText: @json(route('share.store.text')),
                mediaStore: @json(route('media.store')),
                mediaDestroyAll: @json(route('media.destroy.all')),
            },
            boundMedia: @json(isset($shareMedia) ? $shareMedia : []),
            boundText: @json(isset($share) && $share ? (is_string($share->markdown_source) && $share->markdown_source !== '' ? $share->markdown_source : strip_tags((string) ($share->text_content ?? ''))) : ''),
            viewing: @json(isset($viewingShare) && $viewingShare && isset($share) && $share),
        };
    </script>
    <script src="{{ \App\Support\Asset::url('assets/js/home.min.js') }}" defer></script>
@endsection
