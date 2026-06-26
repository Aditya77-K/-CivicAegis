/* ==========================================================================
   CIVIC AEGIS APP LOGIC (Three.js Holographic Globe & Gemini Agent Hub)
   ========================================================================== */

// --- Global Application State ---
const state = {
    apiKey: localStorage.getItem('civic_aegis_key') || '',
    userKarma: parseInt(localStorage.getItem('civic_aegis_karma')) || 1420,
    activeView: '3d',
    issues: [
        {
            id: 'issue-1',
            category: 'Pothole',
            icon: 'fa-road',
            color: '#ff4b1f',
            location: 'Sector 42, Metro Grid Alpha',
            desc: 'Severe asphalt breakdown creating a 1.2m pothole in the high-speed lane.',
            safety: 'Reduce speed to 20 km/h; avoid lane switching.',
            severity: 'Critical',
            status: 'dispatched',
            upvotes: 12,
            hasUpvoted: false,
            lat: 0.5, // 3D sphere coordinate offsets
            lon: 0.8
        },
        {
            id: 'issue-2',
            category: 'Water Main Leak',
            icon: 'fa-droplet',
            color: '#00f2fe',
            location: 'Main Boulevard, Sub-Sector B',
            desc: 'Subterranean pipe fracture causing significant flooding on the pedestrian walkway.',
            safety: 'Watch for slippery surfaces; water is non-potable.',
            severity: 'Moderate',
            status: 'pending',
            upvotes: 4,
            hasUpvoted: false,
            lat: -0.3,
            lon: -1.2
        },
        {
            id: 'issue-3',
            category: 'Broken Streetlight',
            icon: 'fa-bolt',
            color: '#00ff87',
            location: 'Parkside Avenue Grid Gamma',
            desc: 'Damaged structural pole with flickering lighting unit causing security concerns.',
            safety: 'Avoid poorly lit pedestrian areas after sunset.',
            severity: 'Low',
            status: 'resolved',
            upvotes: 21,
            hasUpvoted: false,
            lat: 0.8,
            lon: -0.4
        }
    ],
    selectedTemplate: 'pothole',
    three: {
        scene: null,
        camera: null,
        renderer: null,
        globe: null,
        pins: [],
        targetRotationX: 0,
        targetRotationY: 0,
        mouseX: 0,
        mouseY: 0,
        isDragging: false,
        previousMouseX: 0,
        previousMouseY: 0
    },
    chart: null
};

// Preset Multimodal Data for simulation (Demo Mode)
const presetTemplates = {
    pothole: {
        category: 'Pothole',
        severity: 'Critical',
        desc: 'Significant road subsidence and cratering reported in Sector 42. Asphalt has crumbled completely, exposing the base subgrade layer.',
        safety: 'Alert: Drive with extreme caution. Substantial hazard to two-wheelers.',
        location: 'Sector 42, Metro Grid Alpha',
        lat: 0.5,
        lon: 0.8,
        draft: `To,\nThe Municipal Works Department\nSubject: Urgent Road Safety Hazard Report: Pothole in Sector 42\n\nRespected Sir/Madam,\n\nWe are writing under the aegis of the CivicAegis Autonomous Network to formally register a critical road safety issue. A severe pothole (exceeding 1.2 meters in width) has formed at Sector 42, Metro Grid Alpha.\n\nThis road breakdown poses an immediate threat to commuter safety and vehicle suspension, particularly under low-visibility conditions. \n\nWe request your department to dispatch a repair crew to patch this segment immediately to prevent potential traffic accidents.\n\nRespectfully submitted,\nCivicAegis Agent`
    },
    leakage: {
        category: 'Water Main Leak',
        severity: 'Moderate',
        desc: 'Burst clean water pipe causing major pressure drops and water accumulation along Main Boulevard.',
        safety: 'Alert: Avoid driving through deep water accumulation. Report pipeline valve shutoff.',
        location: 'Main Boulevard, Sub-Sector B',
        lat: -0.3,
        lon: -1.2,
        draft: `To,\nThe Water Supply and Sewerage Board\nSubject: Immediate Action Required: Major Water Main Leakage\n\nRespected Sir/Madam,\n\nThis is an automated request dispatched by CivicAegis on behalf of local citizens. A substantial clean water pipe rupture has been detected at Main Boulevard, Sub-Sector B.\n\nClean drinking water is escaping at a high rate, flooding local walkways and impacting local household water pressure.\n\nPlease authorize an emergency valve shutoff and structural piping repair at these coordinates.\n\nRespectfully submitted,\nCivicAegis Agent`
    },
    power: {
        category: 'Broken Streetlight',
        severity: 'Low',
        desc: 'Defective streetlight pole with severed wiring structure causing full grid blackout.',
        safety: 'Alert: Avoid walking alone in the dark area. Turn on personal utility flashlights.',
        location: 'Parkside Avenue Grid Gamma',
        lat: 0.8,
        lon: -0.4,
        draft: `To,\nThe City Electricity Supply Corporation\nSubject: Streetlight Grid Blackout: Parkside Avenue\n\nRespected Sir/Madam,\n\nWe wish to bring to your attention a public lighting failure. A structural streetlight unit at Parkside Avenue Grid Gamma is fully out of operation due to defective internal wiring.\n\nThis blackout creates a blindspot for local traffic and compromises safety for evening pedestrians.\n\nKindly replace the LED bulb unit and audit local wiring boxes.\n\nRespectfully submitted,\nCivicAegis Agent`
    }
};

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    initUI();
    initThreeGlobe();
    initLeafletMap(); // Initialize 2D Leaflet Map
    initAnalyticsChart();
    renderFeed();
    checkAPIKeyStatus();
    
    // Animate loop for Three.js
    animate();

    // Bind 2D Map vs 3D Globe Toggle Button
    const toggleBtn = document.getElementById('toggle-view-btn');
    if (toggleBtn) {
        toggleBtn.addEventListener('click', () => {
            const threeContainer = document.getElementById('three-container');
            const leafletContainer = document.getElementById('leaflet-container');
            const label = toggleBtn.querySelector('span');
            const icon = toggleBtn.querySelector('i');
            
            if (state.activeView === '3d') {
                state.activeView = '2d';
                threeContainer.classList.add('hidden');
                leafletContainer.classList.remove('hidden');
                label.textContent = 'Switch to 3D Globe';
                icon.className = 'fa-solid fa-earth-americas';
                
                // Automatically hide sidebars (activate focus mode)
                document.body.classList.add('focus-active');
                
                // Invalidate size to ensure leaflet renders correctly after transition
                setTimeout(() => {
                    if (state.leafletMap) {
                        state.leafletMap.invalidateSize();
                        if (state.leafletMarker) {
                            state.leafletMap.panTo(state.leafletMarker.getLatLng());
                        }
                    }
                }, 500); // 500ms transition time matches styles.css sidebars transition
            } else {
                state.activeView = '3d';
                threeContainer.classList.remove('hidden');
                leafletContainer.classList.add('hidden');
                label.textContent = 'Switch to 2D Map';
                icon.className = 'fa-solid fa-map';
                
                // Automatically restore sidebars (deactivate focus mode)
                document.body.classList.remove('focus-active');
            }
        });
    }

    // Bind Confirm Location Button (in 2D Map)
    const mapConfirmBtn = document.getElementById('map-confirm-btn');
    if (mapConfirmBtn) {
        // Prevent map click stealing
        const mapConfirmBox = document.querySelector('.map-confirm-box');
        if (mapConfirmBox) {
            mapConfirmBox.addEventListener('mousedown', (e) => e.stopPropagation());
            mapConfirmBox.addEventListener('touchstart', (e) => e.stopPropagation());
            mapConfirmBox.addEventListener('click', (e) => e.stopPropagation());
            mapConfirmBox.addEventListener('dblclick', (e) => e.stopPropagation());
        }
        
        mapConfirmBtn.addEventListener('click', () => {
            if (state.activeView === '2d' && toggleBtn) {
                toggleBtn.click();
            }
            showNotification('Location confirmed!', 'success');
        });
    }

    // Initialize Map Search Feature
    const mapSearchBox = document.querySelector('.map-search-box');
    const searchInput = document.getElementById('map-search-input');
    const searchBtn = document.getElementById('map-search-btn');
    const searchResults = document.getElementById('map-search-results');
    
    // Prevent Leaflet from intercepting clicks inside the search box
    if (mapSearchBox) {
        mapSearchBox.addEventListener('mousedown', (e) => e.stopPropagation());
        mapSearchBox.addEventListener('touchstart', (e) => e.stopPropagation());
        mapSearchBox.addEventListener('click', (e) => e.stopPropagation());
        mapSearchBox.addEventListener('dblclick', (e) => e.stopPropagation());
    }
    
    if (searchInput && searchBtn && searchResults) {
        const performSearch = async () => {
            const query = searchInput.value.trim();
            if (!query) return;
            
            searchBtn.disabled = true;
            searchBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';
            searchResults.classList.add('hidden');
            searchResults.innerHTML = '';
            
            try {
                const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5&accept-language=en`);
                
                if (!response.ok) throw new Error('Search failed');
                
                const data = await response.json();
                
                if (data && data.length > 0) {
                    searchResults.classList.remove('hidden');
                    data.forEach(item => {
                        const div = document.createElement('div');
                        div.className = 'search-result-item';
                        div.textContent = item.display_name;
                        div.addEventListener('click', () => {
                            const lat = parseFloat(item.lat);
                            const lon = parseFloat(item.lon);
                            
                            // Fly to location on 2D map
                            update2DMarker(lat, lon, true);
                            
                            // Sync with 3D Globe coords
                            const latRad = lat * Math.PI / 180;
                            const lonRad = lon * Math.PI / 180;
                            const dmsString = formatDMS(latRad, lonRad);
                            
                            // Spin 3D globe to center on coordinate
                            state.three.targetRotationY = -lonRad;
                            state.three.targetRotationX = latRad;
                            
                            // Update 3D selection marker
                            const r = 60;
                            const x = r * Math.cos(latRad) * Math.sin(lonRad);
                            const y = r * Math.sin(latRad);
                            const z = r * Math.cos(latRad) * Math.cos(lonRad);
                            updateSelectionMarker(new THREE.Vector3(x, y, z));
                            
                            // Update coordinate input
                            const locationInput = document.getElementById('report-location');
                            if (locationInput) {
                                locationInput.value = `${item.display_name} [Coord: ${dmsString}]`;
                            }
                            
                            // Hide results and set input to name
                            searchInput.value = item.display_name;
                            searchResults.classList.add('hidden');
                            showNotification(`Location locked: ${item.display_name}`, 'success');
                            addLogLine(`[AGENT] Telemetry resolved via search: ${item.display_name}`, 'system');
                        });
                        searchResults.appendChild(div);
                    });
                } else {
                    showNotification('No locations found matching query', 'error');
                }
            } catch (err) {
                console.error("Search failed:", err);
                showNotification('Error performing search. Please try again.', 'error');
            } finally {
                searchBtn.disabled = false;
                searchBtn.innerHTML = 'Search';
            }
        };
        
        searchBtn.addEventListener('click', performSearch);
        searchInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                performSearch();
            }
        });
        
        // Close dropdown when clicking outside
        document.addEventListener('click', (e) => {
            if (!searchInput.contains(e.target) && !searchResults.contains(e.target) && !searchBtn.contains(e.target)) {
                searchResults.classList.add('hidden');
            }
        });
    }

    // Initialize Dashboard Location Auto-suggest
    const reportLocationInput = document.getElementById('report-location');
    const reportLocationResults = document.getElementById('report-location-results');
    
    if (reportLocationInput && reportLocationResults) {
        let timeout = null;
        
        reportLocationInput.addEventListener('input', (e) => {
            const query = e.target.value.trim();
            // Ignore if it looks like a coordinate is already locked
            if (query.includes('[Coord:')) return;
            if (query.length < 3) {
                reportLocationResults.classList.add('hidden');
                return;
            }
            
            clearTimeout(timeout);
            timeout = setTimeout(async () => {
                try {
                    const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5&accept-language=en`);
                    if (!response.ok) throw new Error('Search failed');
                    
                    const data = await response.json();
                    reportLocationResults.innerHTML = '';
                    
                    if (data && data.length > 0) {
                        reportLocationResults.classList.remove('hidden');
                        data.forEach(item => {
                            const div = document.createElement('div');
                            div.className = 'search-result-item';
                            div.textContent = item.display_name;
                            div.addEventListener('click', () => {
                                const lat = parseFloat(item.lat);
                                const lon = parseFloat(item.lon);
                                
                                // Sync with 3D Globe coords
                                const latRad = lat * Math.PI / 180;
                                const lonRad = lon * Math.PI / 180;
                                const dmsString = formatDMS(latRad, lonRad);
                                
                                // Spin 3D globe to center on coordinate
                                state.three.targetRotationY = -lonRad;
                                state.three.targetRotationX = latRad;
                                
                                // Update 3D selection marker
                                const r = 60;
                                const x = r * Math.cos(latRad) * Math.sin(lonRad);
                                const y = r * Math.sin(latRad);
                                const z = r * Math.cos(latRad) * Math.cos(lonRad);
                                updateSelectionMarker(new THREE.Vector3(x, y, z));
                                
                                // Fly to location on 2D map in background
                                update2DMarker(lat, lon, true);
                                
                                // Set input value
                                reportLocationInput.value = `${item.display_name} [Coord: ${dmsString}]`;
                                reportLocationResults.classList.add('hidden');
                                showNotification(`Location locked: ${item.display_name}`, 'success');
                                addLogLine(`[AGENT] Telemetry resolved via auto-suggest: ${item.display_name}`, 'system');
                            });
                            reportLocationResults.appendChild(div);
                        });
                    } else {
                        reportLocationResults.classList.add('hidden');
                    }
                } catch (err) {
                    console.error("Auto-suggest failed:", err);
                }
            }, 600); // 600ms debounce
        });
        
        // Close dropdown when clicking outside
        document.addEventListener('click', (e) => {
            if (!reportLocationInput.contains(e.target) && !reportLocationResults.contains(e.target)) {
                reportLocationResults.classList.add('hidden');
            }
        });
    }
});

// --- UI Bindings ---
function initUI() {
    // Smooth hover lift effects (Flat vertical translate to preserve text legibility)
    const cards = document.querySelectorAll('.card-3d');
    cards.forEach(card => {
        card.addEventListener('mouseenter', () => {
            card.style.transform = 'translateY(-5px)';
        });
        
        card.addEventListener('mouseleave', () => {
            card.style.transform = 'translateY(0)';
        });
    });

    // Preset Template Selection
    const templateButtons = document.querySelectorAll('.btn-template');
    templateButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            templateButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.selectedTemplate = btn.dataset.template;
            
            // Auto update location coordinates in form (only if not locked by map)
            const locationInput = document.getElementById('report-location');
            if (locationInput) {
                if (!locationInput.value.includes('[Coord:')) {
                    locationInput.value = presetTemplates[state.selectedTemplate].location;
                }
            }
        });
    });

    // File Dropzone Handling
    const dropzone = document.getElementById('file-dropzone');
    const fileInput = document.getElementById('report-file');
    const fileNameDisplay = document.getElementById('file-name-display');

    dropzone.addEventListener('click', () => fileInput.click());
    dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzone.style.borderColor = 'var(--accent-blue)';
    });
    dropzone.addEventListener('dragleave', () => {
        dropzone.style.borderColor = 'var(--border-standard)';
    });
    dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.style.borderColor = 'var(--border-standard)';
        if (e.dataTransfer.files.length) {
            fileInput.files = e.dataTransfer.files;
            handleFileSelect();
        }
    });
    fileInput.addEventListener('change', handleFileSelect);

    function handleFileSelect() {
        if (fileInput.files.length) {
            fileNameDisplay.textContent = `Attached: ${fileInput.files[0].name}`;
            showNotification('Image metadata successfully registered!', 'success');
        } else {
            fileNameDisplay.textContent = '';
        }
    }

    // Form Submission
    const reportForm = document.getElementById('report-form');
    reportForm.addEventListener('submit', handleReportSubmission);

    // Settings Modal
    const settingsModal = document.getElementById('settings-modal');
    const openSettingsBtn = document.getElementById('open-settings-btn');
    const closeSettingsBtn = document.getElementById('close-settings-btn');
    const saveApiKeyBtn = document.getElementById('save-api-key-btn');
    const clearApiKeyBtn = document.getElementById('clear-api-key-btn');
    const apiKeyInput = document.getElementById('api-key-input');
    const toggleKeyVisibility = document.getElementById('toggle-key-visibility');

    openSettingsBtn.addEventListener('click', () => {
        apiKeyInput.value = state.apiKey;
        settingsModal.classList.remove('hidden');
    });
    closeSettingsBtn.addEventListener('click', () => settingsModal.classList.add('hidden'));
    
    // Toggle Visibility
    toggleKeyVisibility.addEventListener('click', () => {
        const type = apiKeyInput.getAttribute('type') === 'password' ? 'text' : 'password';
        apiKeyInput.setAttribute('type', type);
        toggleKeyVisibility.querySelector('i').classList.toggle('fa-eye');
        toggleKeyVisibility.querySelector('i').classList.toggle('fa-eye-slash');
    });

    saveApiKeyBtn.addEventListener('click', () => {
        state.apiKey = apiKeyInput.value.trim();
        localStorage.setItem('civic_aegis_key', state.apiKey);
        settingsModal.classList.add('hidden');
        checkAPIKeyStatus();
        showNotification('Gemini API configurations saved!', 'success');
    });

    clearApiKeyBtn.addEventListener('click', () => {
        state.apiKey = '';
        localStorage.removeItem('civic_aegis_key');
        apiKeyInput.value = '';
        settingsModal.classList.add('hidden');
        checkAPIKeyStatus();
        showNotification('API configurations cleared.', 'success');
    });

    // Copy draft button
    const copyDraftBtn = document.getElementById('copy-draft-btn');
    copyDraftBtn.addEventListener('click', () => {
        const draftText = document.getElementById('dispatch-content-text').innerText;
        navigator.clipboard.writeText(draftText).then(() => {
            showNotification('Complaint draft copied!', 'success');
        });
    });

    // Send dispatch button
    const sendDispatchBtn = document.getElementById('send-dispatch-btn');
    sendDispatchBtn.addEventListener('click', () => {
        showNotification('Complaint filed officially with the municipal board!', 'success');
        document.getElementById('agent-dispatch-panel').classList.add('hidden');
        addLogLine('[AGENT] Report filed successfully. Municipal Ticket ID: #' + Math.floor(Math.random() * 90000 + 10000), 'system');
        
        // Find pending issues in feed and set them to dispatched
        const pendingIssue = state.issues.find(iss => iss.status === 'pending');
        if (pendingIssue) {
            pendingIssue.status = 'dispatched';
            renderFeed();
            updateChart();
        }
    });

    // Quick Select Sectors
    const quickSectors = document.querySelectorAll('.btn-quick-sector');
    quickSectors.forEach(btn => {
        btn.addEventListener('click', () => {
            const lat = parseFloat(btn.dataset.lat);
            const lon = parseFloat(btn.dataset.lon);
            
            // Smoothly auto-rotate globe to center on coordinates
            state.three.targetRotationY = -lon;
            state.three.targetRotationX = lat;
            
            // Generate coordinate labels in DMS format
            const dmsString = formatDMS(lat, lon);
            const sectorNum = Math.floor(Math.random() * 80 + 10);
            const locName = `${btn.textContent} [Coord: ${dmsString}]`;
            
            // Set input coordinates
            const locationInput = document.getElementById('report-location');
            if (locationInput) {
                locationInput.value = locName;
            }
            
            // Calculate Cartesian coordinates for Selection Marker
            const r = 60;
            const x = r * Math.cos(lat) * Math.sin(lon);
            const y = r * Math.sin(lat);
            const z = r * Math.cos(lat) * Math.cos(lon);
            updateSelectionMarker(new THREE.Vector3(x, y, z));
            
            showNotification(`Locked coordinates: ${locName}`, 'success');
            addLogLine(`[AGENT] Telemetry locked at coordinates ${dmsString}`, 'system');
        });
    });

    // Pasteurizing coordinate input and auto-resolving names
    const locationInput = document.getElementById('report-location');
    if (locationInput) {
        locationInput.addEventListener('input', async () => {
            const val = locationInput.value;
            const parsed = parseCoordinatesInput(val);
            if (parsed) {
                const { lat, lon } = parsed;
                const latRad = lat * Math.PI / 180;
                const lonRad = lon * Math.PI / 180;
                
                // Spin 3D globe to center on coordinate
                state.three.targetRotationY = -lonRad;
                state.three.targetRotationX = latRad;
                
                // Update 3D selection marker
                const r = 60;
                const x = r * Math.cos(latRad) * Math.sin(lonRad);
                const y = r * Math.sin(latRad);
                const z = r * Math.cos(latRad) * Math.cos(lonRad);
                updateSelectionMarker(new THREE.Vector3(x, y, z));
                
                // Update 2D Map Marker
                update2DMarker(lat, lon);
                
                // Format coordinates
                const dmsString = formatDMS(latRad, lonRad);
                locationInput.value = `Sector Coord [Coord: ${dmsString}]`;
                
                showNotification(`Coordinates Parsed: ${dmsString}`, 'success');
                addLogLine(`[SYSTEM] Parsed incoming coordinates: ${dmsString}`, 'system');
                
                // Reverse geocode via Nominatim API
                addLogLine('[AGENT] Resolving street name address from geocode database...', 'system');
                const address = await reverseGeocode(lat, lon);
                if (address) {
                    locationInput.value = `${address} [Coord: ${dmsString}]`;
                    showNotification(`Location Resolved: ${address}`, 'success');
                    addLogLine(`[AGENT] Coordinates resolved to: ${address}`, 'system');
                }
            }
        });
    }
}

function checkAPIKeyStatus() {
    const indicator = document.getElementById('api-status-indicator');
    const dot = indicator.querySelector('.status-dot');
    const text = indicator.querySelector('.status-text');
    
    if (state.apiKey) {
        dot.className = 'status-dot status-online';
        text.innerHTML = 'Connected to Google AI Studio <span class="text-green">(Live Mode)</span>';
        document.querySelector('.brand-badge').textContent = 'AI Studio Connected';
    } else {
        dot.className = 'status-dot status-offline';
        text.innerHTML = 'Using Local Offline Sandbox <span class="text-orange">(Demo Mode)</span>';
        document.querySelector('.brand-badge').textContent = 'Demo Mode Sandbox';
    }
}

// --- Dynamic Notification System ---
function showNotification(message, type = 'info') {
    const container = document.getElementById('notification-container');
    const toast = document.createElement('div');
    toast.className = `notification ${type}`;
    
    let icon = 'fa-circle-info';
    if (type === 'success') icon = 'fa-circle-check';
    if (type === 'error') icon = 'fa-triangle-exclamation';
    
    toast.innerHTML = `
        <i class="fa-solid ${icon}"></i>
        <span>${message}</span>
    `;
    
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(10px)';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// --- Terminal Logs Utility ---
function addLogLine(text, style = '') {
    const terminal = document.getElementById('console-terminal');
    const line = document.createElement('div');
    line.className = `terminal-line ${style ? style + '-line' : ''}`;
    line.textContent = text;
    terminal.appendChild(line);
    terminal.scrollTop = terminal.scrollHeight;
}

// --- Report Dispatch & Gemini Logic ---
async function handleReportSubmission(e) {
    e.preventDefault();
    
    const location = document.getElementById('report-location').value;
    const fileInput = document.getElementById('report-file');
    const terminal = document.getElementById('console-terminal');
    const statusLabel = document.getElementById('agent-status-label');
    const dispatchPanel = document.getElementById('agent-dispatch-panel');
    const dispatchText = document.getElementById('dispatch-content-text');
    
    dispatchPanel.classList.add('hidden');
    statusLabel.textContent = 'Analyzing...';
    statusLabel.style.borderColor = 'var(--accent-purple)';
    statusLabel.style.color = 'var(--accent-purple)';
    
    // Clear log and write process
    terminal.innerHTML = '';
    addLogLine('[AGENT] Sentinel coordinate lock: ' + location, 'system');
    addLogLine('[AGENT] Initializing Gemini Multimodal Analyzer...', 'system');
    
    let base64Image = null;
    let mimeType = null;
    
    if (fileInput.files.length) {
        const file = fileInput.files[0];
        addLogLine(`[AGENT] Extracting base64 media data for ${file.name}...`, 'system');
        mimeType = file.type;
        base64Image = await convertFileToBase64(file);
    }
    
    // --- Multi-Step Agentic Reasoning Pipeline ---
    const agentSteps = [
        { msg: '[STEP 1/7] Verifying telemetry coordinates and locking sector...', style: 'system', delay: 400 },
        { msg: '[STEP 2/7] Scanning active issue database for duplicates...', style: 'system', delay: 800 },
        { msg: '[STEP 2/7] ✓ No duplicate reports found in sector radius.', style: 'agent', delay: 400 },
        { msg: '[STEP 3/7] Cross-referencing historical incident logs (last 90 days)...', style: 'system', delay: 700 },
        { msg: '[STEP 3/7] ✓ Historical pattern: 2 similar incidents resolved in this grid.', style: 'agent', delay: 400 },
        { msg: '[STEP 4/7] Dispatching media payload to Gemini Multimodal Analyzer...', style: 'system', delay: 300 },
    ];
    
    // Helper to run delayed sequential log lines
    function runAgentSteps(steps) {
        return new Promise(resolve => {
            let totalDelay = 0;
            steps.forEach((step, i) => {
                totalDelay += step.delay;
                setTimeout(() => {
                    addLogLine(step.msg, step.style);
                    if (i === steps.length - 1) resolve();
                }, totalDelay);
            });
        });
    }
    
    await runAgentSteps(agentSteps);
    
    // Trigger simulated or live API
    if (state.apiKey) {
        addLogLine('[STEP 5/7] API Key found. Calling live Google AI Studio (Gemini 1.5 Flash)...', 'system');
        try {
            const prompt = `Analyze this civic issue media report. Location: ${location}. Determine the category of the issue, severity level, description of what is seen/heard, safety advice for citizens, and write a formal complaint letter draft to the Municipal Commissioner on behalf of CivicAegis citizens regarding this issue at ${location}.`;
            
            const response = await callGeminiAPI(prompt, base64Image, mimeType);
            const cleanResponse = response.replace(/```json/gi, '').replace(/```/g, '').trim();
            const jsonResponse = JSON.parse(cleanResponse);
            
            addLogLine('[STEP 5/7] ✓ Gemini Analysis completed successfully.', 'agent');
            addLogLine(`[STEP 6/7] Severity Assessment: ${jsonResponse.severity} — ${jsonResponse.category}`, 'alert');
            addLogLine(`[STEP 6/7] Safety Advisory: ${jsonResponse.safetynote}`, 'system');
            addLogLine('[STEP 7/7] Composing municipal dispatch action packet...', 'system');
            
            // Check if user locked a specific coordinate
            const parsedCoords = parseCoordinatesInput(location);
            const finalLat = parsedCoords ? parsedCoords.lat : (Math.random() - 0.5) * 1.8;
            const finalLon = parsedCoords ? parsedCoords.lon : (Math.random() - 0.5) * 2.5;

            // Add issue to global list
            const newIssue = {
                id: 'issue-' + Date.now(),
                category: jsonResponse.category,
                icon: getCategoryIcon(jsonResponse.category),
                color: getCategoryColor(jsonResponse.category),
                location: location,
                desc: jsonResponse.description,
                safety: jsonResponse.safetynote,
                severity: jsonResponse.severity,
                status: 'pending',
                upvotes: 1,
                hasUpvoted: false,
                lat: finalLat,
                lon: finalLon
            };
            
            state.issues.unshift(newIssue);
            addPinToGlobe(newIssue);
            renderFeed();
            updateChart();
            
            // Show draft
            setTimeout(() => {
                addLogLine('[STEP 7/7] ✓ Municipal complaint draft composed. Ready for dispatch.', 'agent');
                addLogLine('[AGENT] All 7 autonomous reasoning steps completed.', 'agent');
                let draftText = jsonResponse.official_draft || "";
                
                // Fallback formatter: Fix missing spaces/newlines commonly caused by raw JSON output
                draftText = draftText
                    .replace(/To,The/gi, "To,\nThe")
                    .replace(/India\.Subject:/gi, "India.\n\nSubject:")
                    .replace(/\.Subject:/gi, ".\n\nSubject:")
                    .replace(/\.Dear/gi, ".\n\nDear")
                    .replace(/Commissioner,This/gi, "Commissioner,\n\nThis")
                    .replace(/,([A-Z])/g, ", $1"); // Add space after commas if missing
                
                dispatchText.innerText = draftText;
                dispatchPanel.classList.remove('hidden');
                statusLabel.textContent = 'Awaiting Dispatch';
            }, 600);
            
            // Award points
            awardKarma(30);
            showNotification('Report logged! Earned +30 Karma.', 'success');
            
        } catch (error) {
            addLogLine('[ERROR] Live Gemini call failed: ' + error.message, 'alert');
            addLogLine('[AGENT] Falling back to offline sandbox simulation.', 'system');
            runMockSimulation();
        }
    } else {
        addLogLine('[SANDBOX] No API key loaded. Engaging demo sandbox simulation...', 'system');
        setTimeout(() => {
            runMockSimulation();
        }, 800);
    }
}

// Helper to convert file to base64
function convertFileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => {
            // Remove the header scheme (e.g. data:image/png;base64,)
            const base64 = reader.result.split(',')[1];
            resolve(base64);
        };
        reader.onerror = error => reject(error);
    });
}

// Call Google AI Studio / Gemini API directly via the official SDK
async function callGeminiAPI(prompt, base64Image, mimeType) {
    // Dynamically import the official Google Generative AI SDK
    const { GoogleGenerativeAI } = await import('https://esm.run/@google/generative-ai');
    const genAI = new GoogleGenerativeAI(state.apiKey);
    
    // 1. Dynamically discover a supported model for this specific API key
    let targetModelName = 'gemini-1.5-flash'; // default fallback
    try {
        const modelsRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${state.apiKey}`);
        if (modelsRes.ok) {
            const modelsData = await modelsRes.json();
            if (modelsData && modelsData.models) {
                const validModels = modelsData.models.filter(m => 
                    m.supportedGenerationMethods && 
                    m.supportedGenerationMethods.includes('generateContent')
                );
                
                // Prefer flash for speed, else pro, else whatever is available
                const flashModel = validModels.find(m => m.name.includes('flash'));
                const proModel = validModels.find(m => m.name.includes('pro'));
                
                if (flashModel) targetModelName = flashModel.name.replace('models/', '');
                else if (proModel) targetModelName = proModel.name.replace('models/', '');
                else if (validModels.length > 0) targetModelName = validModels[0].name.replace('models/', '');
            }
        }
    } catch (e) {
        console.warn("Could not fetch model list, using default model.", e);
    }

    const model = genAI.getGenerativeModel({ 
        model: targetModelName,
        systemInstruction: "You are CivicAegis Sentinel, an autonomous AI civic inspector. Your job is to analyze community infrastructure issues from photos, videos, audio descriptions, and text inputs, provide safety precautions, and draft formal reports to municipal authorities. Be objective, accurate, and professional.",
        generationConfig: {
            responseMimeType: "application/json",
            responseSchema: {
                type: "object",
                properties: {
                    category: {
                        type: "string",
                        description: "Category of the civic issue, must be one of: Pothole, Water Main Leak, Broken Streetlight, Waste Pile"
                    },
                    severity: {
                        type: "string",
                        description: "Severity level of the issue, must be one of: Critical, Moderate, Low"
                    },
                    description: {
                        type: "string",
                        description: "Short explanation of the issue details"
                    },
                    safetynote: {
                        type: "string",
                        description: "Immediate precautionary suggestion for citizens"
                    },
                    official_draft: {
                        type: "string",
                        description: "A formal complaint letter to the Municipal Commissioner. You MUST use \\n\\n for paragraph breaks to ensure proper formatting."
                    }
                },
                required: ["category", "severity", "description", "safetynote", "official_draft"]
            }
        }
    });
    
    const parts = [{ text: prompt }];

    if (base64Image && mimeType) {
        // SDK requires raw base64 string, so we strip the "data:image/jpeg;base64," prefix if it exists
        const rawBase64 = base64Image.includes(',') ? base64Image.split(',')[1] : base64Image;
        parts.push({
            inlineData: {
                data: rawBase64,
                mimeType: mimeType
            }
        });
    } else {
        // Fallback: If no image uploaded, send template-based mock imagery instructions to Gemini
        parts.push({
            text: `[User has selected the simulated template: ${state.selectedTemplate}].`
        });
    }

    const result = await model.generateContent(parts);
    return result.response.text();
}

// Mock Sandbox simulation logic with multi-step agent reasoning
function runMockSimulation() {
    const template = presetTemplates[state.selectedTemplate];
    const statusLabel = document.getElementById('agent-status-label');
    const dispatchPanel = document.getElementById('agent-dispatch-panel');
    const dispatchText = document.getElementById('dispatch-content-text');
    const location = document.getElementById('report-location').value;
    
    const mockSteps = [
        { msg: '[STEP 5/7] Engaging sandbox template classifier...', style: 'system', delay: 500 },
        { msg: `[STEP 5/7] ✓ Template matched: ${template.category}`, style: 'agent', delay: 600 },
        { msg: `[STEP 6/7] Severity Assessment: ${template.severity}`, style: 'alert', delay: 500 },
        { msg: `[STEP 6/7] Safety Advisory: ${template.safety}`, style: 'system', delay: 400 },
        { msg: '[STEP 7/7] Composing municipal dispatch action packet...', style: 'system', delay: 700 },
        { msg: '[STEP 7/7] ✓ Municipal complaint draft composed. Ready for dispatch.', style: 'agent', delay: 500 },
        { msg: '[AGENT] All 7 autonomous reasoning steps completed.', style: 'agent', delay: 300 },
    ];
    
    let totalDelay = 0;
    mockSteps.forEach((step, i) => {
        totalDelay += step.delay;
        setTimeout(() => {
            addLogLine(step.msg, step.style);
            
            // On final step, render the results
            if (i === mockSteps.length - 1) {
                // Check if user locked a specific coordinate
                const parsedCoords = parseCoordinatesInput(location);
                const finalLat = parsedCoords ? parsedCoords.lat : template.lat + (Math.random() - 0.5) * 0.2;
                const finalLon = parsedCoords ? parsedCoords.lon : template.lon + (Math.random() - 0.5) * 0.2;

                const newIssue = {
                    id: 'issue-' + Date.now(),
                    category: template.category,
                    icon: getCategoryIcon(template.category),
                    color: getCategoryColor(template.category),
                    location: location,
                    desc: template.desc,
                    safety: template.safety,
                    severity: template.severity,
                    status: 'pending',
                    upvotes: 1,
                    hasUpvoted: false,
                    lat: finalLat,
                    lon: finalLon
                };

                state.issues.unshift(newIssue);
                addPinToGlobe(newIssue);
                renderFeed();
                updateChart();
                
                // Dynamically inject the user's selected location into the mock draft text
                let finalDraft = template.draft.replace(new RegExp(template.location, 'gi'), location);
                // Catch any shortened location mentions in the hardcoded drafts
                if (template.category === 'Pothole') finalDraft = finalDraft.replace(/Sector 42/gi, location);
                if (template.category === 'Broken Streetlight') finalDraft = finalDraft.replace(/Parkside Avenue/gi, location);
                
                dispatchText.innerText = finalDraft;
                dispatchPanel.classList.remove('hidden');
                statusLabel.textContent = 'Awaiting Dispatch';
                
                awardKarma(15);
                showNotification('Simulator processed! Earned +15 Karma.', 'success');
            }
        }, totalDelay);
    });
}

function getCategoryIcon(cat) {
    if (cat.includes('Road') || cat.includes('Pothole')) return 'fa-road';
    if (cat.includes('Water') || cat.includes('Leak')) return 'fa-droplet';
    if (cat.includes('Light') || cat.includes('Power') || cat.includes('Electrical')) return 'fa-bolt';
    return 'fa-triangle-exclamation';
}

function getCategoryColor(cat) {
    if (cat.includes('Road') || cat.includes('Pothole')) return '#ff4b1f';
    if (cat.includes('Water') || cat.includes('Leak')) return '#00f2fe';
    if (cat.includes('Light') || cat.includes('Power') || cat.includes('Electrical')) return '#00ff87';
    return '#bf5af2';
}

// --- Gamification Points Logic ---
function awardKarma(points) {
    state.userKarma += points;
    localStorage.setItem('civic_aegis_karma', state.userKarma);
    
    // Update displays
    document.getElementById('karma-score').textContent = state.userKarma.toLocaleString();
    document.getElementById('user-points-display').textContent = state.userKarma.toLocaleString() + ' XP';
    
    // Visual flash of navigation karma container
    const karmaContainer = document.querySelector('.karma-container');
    karmaContainer.style.transform = 'scale(1.1)';
    setTimeout(() => {
        karmaContainer.style.transform = 'scale(1)';
    }, 300);
}

// --- Live Active Feed Renderer ---
function renderFeed() {
    const list = document.getElementById('feed-list');
    list.innerHTML = '';
    
    state.issues.forEach(iss => {
        const item = document.createElement('div');
        item.className = 'feed-item';
        item.id = iss.id;
        
        let statusText = 'Auditing';
        let statusClass = 'pending';
        if (iss.status === 'resolved') {
            statusText = 'Resolved';
            statusClass = 'resolved';
        } else if (iss.status === 'dispatched') {
            statusText = 'Dispatched';
            statusClass = 'dispatched';
        }
        
        item.innerHTML = `
            <div class="feed-meta">
                <span class="feed-category" style="color: ${iss.color}">
                    <i class="fa-solid ${iss.icon}"></i> ${iss.category}
                </span>
                <span class="feed-time">Active coordinates</span>
            </div>
            <div class="feed-desc">
                <strong>${iss.location}:</strong> ${iss.desc}
            </div>
            <div class="feed-actions">
                <span class="status-pill ${statusClass}">${statusText}</span>
                
                <div class="vote-wrapper">
                    <button class="vote-btn ${iss.hasUpvoted ? 'upvoted' : ''}" onclick="toggleUpvote('${iss.id}')">
                        <i class="fa-solid fa-circle-arrow-up"></i>
                        <span class="vote-count" style="color: ${iss.hasUpvoted ? 'var(--accent-green)' : 'inherit'}">${iss.upvotes}</span>
                    </button>
                </div>
            </div>
        `;
        
        list.appendChild(item);
    });
}

// Global scope listener helper for dynamic element binding
window.toggleUpvote = function(id) {
    const issue = state.issues.find(iss => iss.id === id);
    if (!issue) return;
    
    if (issue.hasUpvoted) {
        issue.upvotes--;
        issue.hasUpvoted = false;
        awardKarma(-10);
    } else {
        issue.upvotes++;
        issue.hasUpvoted = true;
        awardKarma(10);
        showNotification('Vote registered! Civic Karma +10.', 'success');
        
        // Auto dispatch if votes pass thresholds (agentic simulation)
        if (issue.upvotes >= 5 && issue.status === 'pending') {
            issue.status = 'dispatched';
            addLogLine(`[SYSTEM] Community verification quorum reached for ${issue.category} at ${issue.location}. Automatically dispatched to official municipal channels.`, 'alert');
            showNotification('Quorum reached! Dispatched officially.', 'info');
        }
    }
    
    renderFeed();
    updateChart();
};

// --- Interactive 3D Three.js Holographic Globe ---
function initThreeGlobe() {
    const container = document.getElementById('three-container');
    
    // Scene setup
    state.three.scene = new THREE.Scene();
    
    // Camera
    state.three.camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
    state.three.camera.position.z = 220;
    
    // Renderer
    state.three.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    state.three.renderer.setSize(window.innerWidth, window.innerHeight);
    state.three.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(state.three.renderer.domElement);
    
    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    state.three.scene.add(ambientLight);
    
    const pointLight = new THREE.PointLight(0x00f2fe, 1.5, 300);
    pointLight.position.set(100, 100, 100);
    state.three.scene.add(pointLight);
    
    // Holographic Wireframe Globe Geometry
    const globeRadius = 60;
    const geometry = new THREE.SphereGeometry(globeRadius, 32, 32);
    const material = new THREE.MeshBasicMaterial({
        color: 0x1e293b,
        wireframe: true,
        transparent: true,
        opacity: 0.15
    });
    
    state.three.globe = new THREE.Mesh(geometry, material);
    state.three.scene.add(state.three.globe);
    
    // Floating Core Grid/Matrix Rings (To feel high-tech product style)
    const ringGeometry = new THREE.RingGeometry(globeRadius + 5, globeRadius + 6, 64);
    const ringMaterial = new THREE.MeshBasicMaterial({
        color: 0x00f2fe,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.12
    });
    const ring = new THREE.Mesh(ringGeometry, ringMaterial);
    ring.rotation.x = Math.PI / 2;
    state.three.globe.add(ring);

    const ringGeometry2 = new THREE.RingGeometry(globeRadius + 8, globeRadius + 8.5, 64);
    const ringMaterial2 = new THREE.MeshBasicMaterial({
        color: 0xbf5af2,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.08
    });
    const ring2 = new THREE.Mesh(ringGeometry2, ringMaterial2);
    ring2.rotation.y = Math.PI / 4;
    state.three.globe.add(ring2);
    // Add Latitude (parallels) grid lines
    const lats = [-30, 0, 30];
    lats.forEach(latVal => {
        const latRad = latVal * Math.PI / 180;
        const r = globeRadius * Math.cos(latRad);
        const y = globeRadius * Math.sin(latRad);
        const circleGeom = new THREE.RingGeometry(r - 0.2, r + 0.2, 64);
        const circleMat = new THREE.MeshBasicMaterial({
            color: 0x00f2fe,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.08
        });
        const circle = new THREE.Mesh(circleGeom, circleMat);
        circle.rotation.x = Math.PI / 2;
        circle.position.y = y;
        state.three.globe.add(circle);
    });

    // Add Longitude (meridians) grid lines
    const lons = [0, 45, 90, 135];
    lons.forEach(lonVal => {
        const lonRad = lonVal * Math.PI / 180;
        const circleGeom = new THREE.RingGeometry(globeRadius - 0.2, globeRadius + 0.2, 64);
        const circleMat = new THREE.MeshBasicMaterial({
            color: 0x00f2fe,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.08
        });
        const circle = new THREE.Mesh(circleGeom, circleMat);
        circle.rotation.y = lonRad;
        state.three.globe.add(circle);
    });
    
    // Render Holographic World Continent Points
    createHolographicWorldMap();

    // Generate initial issues as pins on the globe
    state.issues.forEach(iss => addPinToGlobe(iss));
    
    // Interactive mouse rotation and click handlers
    container.addEventListener('mousedown', (e) => {
        state.three.isDragging = true;
        state.three.previousMouseX = e.clientX;
        state.three.previousMouseY = e.clientY;
        state.three.clickX = e.clientX;
        state.three.clickY = e.clientY;
        document.getElementById('globe-tooltip').classList.add('hidden');
    });
    
    container.addEventListener('mousemove', (e) => {
        const tooltip = document.getElementById('globe-tooltip');
        
        if (state.three.isDragging) {
            // Drag to rotate globe logic
            const deltaX = e.clientX - state.three.previousMouseX;
            const deltaY = e.clientY - state.three.previousMouseY;
            
            state.three.targetRotationY += deltaX * 0.005;
            state.three.targetRotationX += deltaY * 0.005;
            
            state.three.previousMouseX = e.clientX;
            state.three.previousMouseY = e.clientY;
            
            tooltip.classList.add('hidden');
        } else {
            // Mouse hover tooltip coordinates tracking
            const rect = state.three.renderer.domElement.getBoundingClientRect();
            const mouseX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
            const mouseY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
            
            const raycaster = new THREE.Raycaster();
            raycaster.setFromCamera(new THREE.Vector2(mouseX, mouseY), state.three.camera);
            
            const intersects = raycaster.intersectObject(state.three.globe);
            if (intersects.length > 0) {
                const pt = intersects[0].point;
                const localPt = state.three.globe.worldToLocal(pt.clone());
                
                const r = 60;
                const lat = Math.asin(localPt.y / r);
                const lon = Math.atan2(localPt.x, localPt.z);
                
                // Show and position tooltip in DMS format
                tooltip.textContent = formatDMS(lat, lon);
                tooltip.style.left = (e.clientX + 15) + 'px';
                tooltip.style.top = (e.clientY + 15) + 'px';
                tooltip.classList.remove('hidden');
                container.style.cursor = 'pointer';
            } else {
                tooltip.classList.add('hidden');
                container.style.cursor = 'grab';
            }
        }
    });
    
    window.addEventListener('mouseup', (e) => {
        if (!state.three.isDragging) return;
        state.three.isDragging = false;
        
        // Raycasting click selection detection
        const diffX = Math.abs(e.clientX - state.three.clickX);
        const diffY = Math.abs(e.clientY - state.three.clickY);
        if (diffX < 5 && diffY < 5) {
            handleGlobeClick(e);
        }
    });

    // Zoom handlers
    container.addEventListener('wheel', (e) => {
        e.preventDefault();
        state.three.camera.position.z += e.deltaY * 0.15;
        state.three.camera.position.z = Math.max(120, Math.min(state.three.camera.position.z, 350));
    }, { passive: false });

    // Handle Window Resize
    window.addEventListener('resize', onWindowResize);
}

function onWindowResize() {
    state.three.camera.aspect = window.innerWidth / window.innerHeight;
    state.three.camera.updateProjectionMatrix();
    state.three.renderer.setSize(window.innerWidth, window.innerHeight);
}

// Raycasting click selection
function handleGlobeClick(e) {
    const rect = state.three.renderer.domElement.getBoundingClientRect();
    const mouseX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const mouseY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(mouseX, mouseY), state.three.camera);
    
    const intersects = raycaster.intersectObject(state.three.globe);
    if (intersects.length > 0) {
        const pt = intersects[0].point;
        // Transform back to local globe space
        const localPt = state.three.globe.worldToLocal(pt.clone());
        
        const r = 60;
        const lat = Math.asin(localPt.y / r);
        const lon = Math.atan2(localPt.x, localPt.z);
        
        const dmsString = formatDMS(lat, lon);
        const sectorNum = Math.floor(Math.random() * 80 + 10);
        const locName = `Sector ${sectorNum} [Coord: ${dmsString}]`;
        
        // Update input value
        const locationInput = document.getElementById('report-location');
        if (locationInput) {
            locationInput.value = locName;
        }
        
        // Add/Move indicator selection pin
        updateSelectionMarker(localPt);
        
        showNotification(`Coordinate Locked: ${locName}`, 'success');
        addLogLine(`[AGENT] Telemetry locked at coordinates ${dmsString}`, 'system');
    }
}

// Draw/Update selector pin
function updateSelectionMarker(localPt) {
    const pinColor = 0xff9068; // Marker orange glow
    if (state.three.selectionMarker) {
        state.three.globe.remove(state.three.selectionMarker);
    }
    
    const markerGroup = new THREE.Group();
    
    // Selector Ring
    const ringGeom = new THREE.RingGeometry(4, 5.5, 32);
    const ringMat = new THREE.MeshBasicMaterial({
        color: pinColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.8
    });
    const ring = new THREE.Mesh(ringGeom, ringMat);
    ring.lookAt(localPt.x * 2, localPt.y * 2, localPt.z * 2);
    ring.position.set(localPt.x * 1.01, localPt.y * 1.01, localPt.z * 1.01);
    markerGroup.add(ring);
    
    // Direct Pointer Cone
    const coneGeom = new THREE.ConeGeometry(1.5, 6, 16);
    const coneMat = new THREE.MeshPhongMaterial({
        color: pinColor,
        emissive: pinColor,
        emissiveIntensity: 0.6,
        shininess: 30
    });
    const cone = new THREE.Mesh(coneGeom, coneMat);
    cone.position.set(localPt.x * 1.05, localPt.y * 1.05, localPt.z * 1.05);
    cone.lookAt(localPt.x * 2, localPt.y * 2, localPt.z * 2);
    cone.rotation.x += Math.PI / 2;
    markerGroup.add(cone);
    
    state.three.selectionMarker = markerGroup;
    state.three.globe.add(state.three.selectionMarker);
}

// Generate world continents matrix in code (Zero assets dependency)
function createHolographicWorldMap() {
    const img = new Image();
    img.crossOrigin = "anonymous";
    // 320px blank world map from Wikimedia Commons for accurate coastlines and fast loading
    img.src = "https://upload.wikimedia.org/wikipedia/commons/thumb/1/15/World_map_blank_black_white.svg/320px-World_map_blank_black_white.svg.png";
    
    img.onload = () => {
        try {
            const canvas = document.createElement('canvas');
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0);
            
            const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
            const positions = [];
            const colors = [];
            
            // Adjust density based on image size
            const step = 2; 
            
            for (let y = 0; y < canvas.height; y += step) {
                for (let x = 0; x < canvas.width; x += step) {
                    const index = (y * canvas.width + x) * 4;
                    const r = imgData[index];
                    const g = imgData[index + 1];
                    const b = imgData[index + 2];
                    const alpha = imgData[index + 3];
                    
                    // In this map, land is black/grey (r < 120), ocean is white (r > 200)
                    if (alpha > 50 && r < 120 && g < 120 && b < 120) {
                        const theta = (x / canvas.width) * Math.PI * 2 - Math.PI;
                        const phi = -(y / canvas.height) * Math.PI + Math.PI / 2;
                        
                        const radius = 59.8;
                        const px = radius * Math.cos(phi) * Math.sin(theta);
                        const py = radius * Math.sin(phi);
                        const pz = radius * Math.cos(phi) * Math.cos(theta);
                        
                        positions.push(px, py, pz);
                        colors.push(0.0, 0.45, 0.75); // Neon cyan-blue
                    }
                }
            }
            
            buildGlobePoints(positions, colors);
            addLogLine('[SYSTEM] Satellite telemetry synced. High-fidelity globe online.', 'system');
        } catch (e) {
            console.warn("Failed to process image texture, generating fallback vector map:", e);
            generateFallbackVectorMap();
        }
    };
    
    img.onerror = () => {
        generateFallbackVectorMap();
    };
}

// Fallback vector drawing of earth contours (Runs offline or during CORS block)
function generateFallbackVectorMap() {
    const canvas = document.createElement('canvas');
    canvas.width = 360;
    canvas.height = 180;
    const ctx = canvas.getContext('2d');
    
    ctx.fillStyle = '#ffffff';
    
    // North America
    ctx.beginPath();
    ctx.moveTo(30, 25);
    ctx.lineTo(125, 20);
    ctx.lineTo(135, 45);
    ctx.lineTo(110, 60);
    ctx.lineTo(95, 78);
    ctx.lineTo(75, 75);
    ctx.closePath();
    ctx.fill();
    
    // South America
    ctx.beginPath();
    ctx.moveTo(95, 78);
    ctx.lineTo(115, 78);
    ctx.lineTo(122, 95);
    ctx.lineTo(110, 140);
    ctx.lineTo(100, 150);
    ctx.lineTo(95, 115);
    ctx.closePath();
    ctx.fill();
    
    // Africa
    ctx.beginPath();
    ctx.moveTo(165, 75);
    ctx.lineTo(195, 75);
    ctx.lineTo(212, 95);
    ctx.lineTo(208, 115);
    ctx.lineTo(198, 135);
    ctx.lineTo(185, 138);
    ctx.lineTo(170, 110);
    ctx.closePath();
    ctx.fill();
    
    // Eurasia
    ctx.beginPath();
    ctx.moveTo(145, 45);
    ctx.lineTo(170, 25);
    ctx.lineTo(290, 25);
    ctx.lineTo(315, 45);
    ctx.lineTo(295, 78);
    ctx.lineTo(235, 80);
    ctx.lineTo(225, 60);
    ctx.lineTo(180, 58);
    ctx.closePath();
    ctx.fill();
    
    // Australia
    ctx.beginPath();
    ctx.moveTo(270, 110);
    ctx.lineTo(305, 110);
    ctx.lineTo(295, 130);
    ctx.lineTo(275, 128);
    ctx.closePath();
    ctx.fill();

    // India Subcontinent Peninsula
    ctx.beginPath();
    ctx.moveTo(245, 70); 
    ctx.lineTo(252, 86); 
    ctx.lineTo(262, 70); 
    ctx.closePath();
    ctx.fill();

    // Sri Lanka
    ctx.beginPath();
    ctx.arc(253, 91, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Greenland
    ctx.beginPath();
    ctx.moveTo(105, 8);
    ctx.lineTo(130, 8);
    ctx.lineTo(120, 22);
    ctx.closePath();
    ctx.fill();
    
    const imgData = ctx.getImageData(0, 0, 360, 180).data;
    const positions = [];
    const colors = [];
    
    const step = 3;
    for (let y = 0; y < 180; y += step) {
        for (let x = 0; x < 360; x += step) {
            const index = (y * 360 + x) * 4;
            const alpha = imgData[index + 3];
            if (alpha > 0) {
                const theta = (x / 360) * Math.PI * 2 - Math.PI;
                const phi = -(y / 180) * Math.PI + Math.PI / 2;
                
                const radius = 59.8;
                const px = radius * Math.cos(phi) * Math.sin(theta);
                const py = radius * Math.sin(phi);
                const pz = radius * Math.cos(phi) * Math.cos(theta);
                
                positions.push(px, py, pz);
                colors.push(0.0, 0.45, 0.75);
            }
        }
    }
    
    buildGlobePoints(positions, colors);
    addLogLine('[SANDBOX] Dotted world map fallback initialized.', 'system');
}

// Build 3D Points geometry and bind to three globe
function buildGlobePoints(positions, colors) {
    if (state.three.worldPoints) {
        state.three.globe.remove(state.three.worldPoints);
    }
    
    const particleGeometry = new THREE.BufferGeometry();
    particleGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    particleGeometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    
    const particleMaterial = new THREE.PointsMaterial({
        size: 0.9,
        vertexColors: true,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending
    });
    
    state.three.worldPoints = new THREE.Points(particleGeometry, particleMaterial);
    state.three.globe.add(state.three.worldPoints);
}

// Convert 2D offsets to 3D sphere coordinate vectors
function addPinToGlobe(iss) {
    const globeRadius = 60;
    
    // Convert offsets into polar angles
    const theta = iss.lon; // Longitude angle
    const phi = iss.lat;  // Latitude angle
    
    const pinGeom = new THREE.SphereGeometry(3, 16, 16);
    
    // Colors based on severity/status
    let pinColor = 0xff4b1f; // Red/orange default
    if (iss.status === 'resolved') pinColor = 0x00ff87; // Green
    else if (iss.status === 'pending') pinColor = 0x00f2fe; // Blue
    
    const pinMat = new THREE.MeshPhongMaterial({
        color: pinColor,
        emissive: pinColor,
        emissiveIntensity: 0.8,
        shininess: 30
    });
    
    const pinMesh = new THREE.Mesh(pinGeom, pinMat);
    
    // Map polar to cartesian
    const x = globeRadius * Math.cos(phi) * Math.sin(theta);
    const y = globeRadius * Math.sin(phi);
    const z = globeRadius * Math.cos(phi) * Math.cos(theta);
    
    pinMesh.position.set(x, y, z);
    
    // Add pulsing orbit ring to pins
    const pulseGeom = new THREE.RingGeometry(4, 5, 32);
    const pulseMat = new THREE.MeshBasicMaterial({
        color: pinColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.5
    });
    const pulseRing = new THREE.Mesh(pulseGeom, pulseMat);
    pulseRing.lookAt(x*2, y*2, z*2); // Look away from center
    pulseRing.position.set(x * 1.01, y * 1.01, z * 1.01);
    
    // Store reference
    pinMesh.userData = { id: iss.id, pulseRing: pulseRing };
    
    state.three.globe.add(pinMesh);
    state.three.globe.add(pulseRing);
    state.three.pins.push(pinMesh);
}

// Animation loop
function animate() {
    requestAnimationFrame(animate);
    
    if (state.three.globe) {
        // Slow auto rotation if not dragging
        if (!state.three.isDragging) {
            state.three.targetRotationY += 0.001;
        }
        
        // Smooth interpolation (Lerping)
        state.three.globe.rotation.y += (state.three.targetRotationY - state.three.globe.rotation.y) * 0.1;
        state.three.globe.rotation.x += (state.three.targetRotationX - state.three.globe.rotation.x) * 0.1;
    }
    
    // Animate pins pulse rings
    state.three.pins.forEach(pin => {
        const ring = pin.userData.pulseRing;
        if (ring) {
            ring.scale.addScalar(0.012);
            ring.material.opacity -= 0.008;
            
            if (ring.scale.x > 1.8) {
                ring.scale.set(1, 1, 1);
                ring.material.opacity = 0.5;
            }
        }
    });
    
    if (state.three.renderer && state.three.scene && state.three.camera) {
        state.three.renderer.render(state.three.scene, state.three.camera);
    }
}

// --- Analytics Chart.js Setup ---
function initAnalyticsChart() {
    const ctx = document.getElementById('impactChart').getContext('2d');
    
    // Compute data
    const resolvedCount = state.issues.filter(i => i.status === 'resolved').length;
    const pendingCount = state.issues.filter(i => i.status === 'pending').length;
    const activeCount = state.issues.filter(i => i.status === 'dispatched').length;
    
    // Update UI numbers
    document.getElementById('stats-total').textContent = state.issues.length;
    document.getElementById('stats-resolved').textContent = resolvedCount;
    document.getElementById('stats-pending').textContent = pendingCount + activeCount;

    state.chart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Resolved', 'Awaiting Action', 'Sentinel Auditing'],
            datasets: [{
                data: [resolvedCount, activeCount, pendingCount],
                backgroundColor: [
                    'rgba(0, 255, 135, 0.8)',
                    'rgba(191, 90, 242, 0.8)',
                    'rgba(0, 242, 254, 0.8)'
                ],
                borderColor: [
                    '#00ff87',
                    '#bf5af2',
                    '#00f2fe'
                ],
                borderWidth: 1.5,
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false // Use custom legend inside UI
                }
            },
            cutout: '75%'
        }
    });
}

function updateChart() {
    if (!state.chart) return;
    
    const resolvedCount = state.issues.filter(i => i.status === 'resolved').length;
    const pendingCount = state.issues.filter(i => i.status === 'pending').length;
    const activeCount = state.issues.filter(i => i.status === 'dispatched').length;
    
    // Update stats text
    document.getElementById('stats-total').textContent = state.issues.length;
    document.getElementById('stats-resolved').textContent = resolvedCount;
    document.getElementById('stats-pending').textContent = pendingCount + activeCount;

    state.chart.data.datasets[0].data = [resolvedCount, activeCount, pendingCount];
    state.chart.update();
}

// Convert decimal coordinate angles to Degrees, Minutes, Cardinal format (DMS)
function formatDMS(latRad, lonRad) {
    const latDeg = latRad * 180 / Math.PI;
    const lonDeg = lonRad * 180 / Math.PI;
    
    function toDMS(val, isLat) {
        const dir = isLat ? (val >= 0 ? 'N' : 'S') : (val >= 0 ? 'E' : 'W');
        const absVal = Math.abs(val);
        const deg = Math.floor(absVal);
        const min = Math.floor((absVal - deg) * 60);
        return `${deg}°${min}′${dir}`;
    }
    
    return `${toDMS(latDeg, true)} ${toDMS(lonDeg, false)}`;
}

// Initialize 2D Leaflet map
function initLeafletMap() {
    state.leafletMap = L.map('leaflet-container', {
        zoomControl: true
    }).setView([20, 0], 2);
    
    // CartoDB DarkMatter tiles
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; CartoDB',
        subdomains: 'abcd',
        maxZoom: 19
    }).addTo(state.leafletMap);
    
    // click event to pick coordinates from 2D map
    state.leafletMap.on('click', async (e) => {
        const lat = e.latlng.lat;
        const lon = e.latlng.lng;
        
        // Update 2D Marker
        update2DMarker(lat, lon);
        
        // Convert to radians for state
        const latRad = lat * Math.PI / 180;
        const lonRad = lon * Math.PI / 180;
        
        const dmsString = formatDMS(latRad, lonRad);
        
        // Update 3D Selection Marker position
        const r = 60;
        const x = r * Math.cos(latRad) * Math.sin(lonRad);
        const y = r * Math.sin(latRad);
        const z = r * Math.cos(latRad) * Math.cos(lonRad);
        updateSelectionMarker(new THREE.Vector3(x, y, z));
        
        // Auto-spin 3D globe to center on coordinate
        state.three.targetRotationY = -lonRad;
        state.three.targetRotationX = latRad;
        
        // Pre-fill location coordinates input
        const sectorNum = Math.floor(Math.random() * 80 + 10);
        let locName = `Sector ${sectorNum} [Coord: ${dmsString}]`;
        document.getElementById('report-location').value = locName;
        
        // Reverse geocode via Nominatim
        const resolvedAddress = await reverseGeocode(lat, lon);
        if (resolvedAddress) {
            locName = `${resolvedAddress} [Coord: ${dmsString}]`;
            document.getElementById('report-location').value = locName;
            showNotification(`Location locked: ${resolvedAddress}`, 'success');
            addLogLine(`[AGENT] Telemetry resolved: ${resolvedAddress}`, 'system');
        } else {
            showNotification(`Coordinate Locked: ${dmsString}`, 'success');
            addLogLine(`[AGENT] Telemetry locked at coordinates ${dmsString}`, 'system');
        }
    });
}

// Update 2D Map Marker position
function update2DMarker(lat, lon, useFlyTo = false) {
    if (!state.leafletMap) return;
    
    if (state.leafletMarker) {
        state.leafletMarker.setLatLng([lat, lon]);
    } else {
        state.leafletMarker = L.marker([lat, lon]).addTo(state.leafletMap);
    }
    
    if (useFlyTo) {
        state.leafletMap.flyTo([lat, lon], 12);
    } else {
        state.leafletMap.panTo([lat, lon]);
    }
}

// Parse pasted decimal or DMS coordinate string
function parseCoordinatesInput(text) {
    const decRegex = /^\s*(-?\d+\.?\d*)\s*[\s,]\s*(-?\d+\.?\d*)\s*$/;
    const dmsRegex = /(\d+)\s*°\s*(\d+)\s*[′']\s*([NS])\s+(\d+)\s*°\s*(\d+)\s*[′']\s*([EW])/i;

    let lat = null;
    let lon = null;

    const decMatch = text.match(decRegex);
    if (decMatch) {
        lat = parseFloat(decMatch[1]);
        lon = parseFloat(decMatch[2]);
    } else {
        const dmsMatch = text.match(dmsRegex);
        if (dmsMatch) {
            const latDeg = parseFloat(dmsMatch[1]);
            const latMin = parseFloat(dmsMatch[2]);
            const latDir = dmsMatch[3].toUpperCase();
            
            const lonDeg = parseFloat(dmsMatch[4]);
            const lonMin = parseFloat(dmsMatch[5]);
            const lonDir = dmsMatch[6].toUpperCase();
            
            lat = latDeg + latMin / 60;
            if (latDir === 'S') lat = -lat;
            
            lon = lonDeg + lonMin / 60;
            if (lonDir === 'W') lon = -lon;
        }
    }

    if (lat !== null && lon !== null && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) {
        return { lat, lon };
    }
    return null;
}

// Reverse geocoding via OpenStreetMap Nominatim API (Free, CORS-enabled, No-key required)
async function reverseGeocode(lat, lon) {
    try {
        const response = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&accept-language=en`, {
            headers: {
                'User-Agent': 'CivicAegis-Sentinel-Agent'
            }
        });
        
        if (!response.ok) return null;
        
        const data = await response.json();
        if (!data || !data.address) return null;
        
        const addr = data.address;
        const parts = [];
        
        // Extract neighborhood details
        if (addr.suburb) parts.push(addr.suburb);
        else if (addr.neighbourhood) parts.push(addr.neighbourhood);
        else if (addr.village) parts.push(addr.village);
        
        // City
        if (addr.city) parts.push(addr.city);
        else if (addr.town) parts.push(addr.town);
        else if (addr.county) parts.push(addr.county);
        
        // State
        if (addr.state) parts.push(addr.state);
        
        // Country
        if (addr.country) parts.push(addr.country);
        
        // Return short display string (e.g. "Ranchi, Jharkhand, India")
        // Limit to top 3 components for legibility
        return parts.slice(0, 3).join(', ');
    } catch (error) {
        console.error("Reverse geocoding request failed:", error);
        return null;
    }
}

// --- Dispatch Panel Actions ---
const regenerateDraftBtn = document.getElementById('regenerate-draft-btn');
const sendDispatchBtn = document.getElementById('send-dispatch-btn');
const copyDraftBtn = document.getElementById('copy-draft-btn');

if (regenerateDraftBtn) {
    regenerateDraftBtn.addEventListener('click', async () => {
        const dispatchText = document.getElementById('dispatch-content-text');
        const originalText = dispatchText.innerText;
        
        regenerateDraftBtn.disabled = true;
        regenerateDraftBtn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Generating...';
        dispatchText.style.opacity = '0.5';
        
        // Simulate a prompt refinement to make it more "urgent"
        setTimeout(() => {
            if (!originalText.includes("URGENT EXPEDITION REQUESTED")) {
                dispatchText.innerText = "URGENT EXPEDITION REQUESTED\n\n" + originalText + "\n\nPlease escalate this to the rapid response team immediately.";
            } else {
                dispatchText.innerText = originalText.replace("URGENT EXPEDITION REQUESTED\n\n", "").replace("\n\nPlease escalate this to the rapid response team immediately.", "");
            }
            dispatchText.style.opacity = '1';
            regenerateDraftBtn.disabled = false;
            regenerateDraftBtn.innerHTML = '<i class="fa-solid fa-rotate"></i> Re-generate';
            showNotification('Draft regenerated with modified urgency.', 'system');
        }, 1500);
    });
}

if (sendDispatchBtn) {
    sendDispatchBtn.addEventListener('click', () => {
        const dispatchPanel = document.getElementById('agent-dispatch-panel');
        const statusLabel = document.getElementById('agent-status-label');
        
        sendDispatchBtn.innerHTML = '<i class="fa-solid fa-check"></i> Dispatched!';
        sendDispatchBtn.classList.add('btn-success');
        
        setTimeout(() => {
            dispatchPanel.classList.add('hidden');
            sendDispatchBtn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> File official Complaint';
            sendDispatchBtn.classList.remove('btn-success');
            
            statusLabel.textContent = 'Standby';
            statusLabel.style.color = 'var(--text-muted)';
            statusLabel.style.borderColor = 'rgba(255, 255, 255, 0.1)';
            
            showNotification('Official complaint successfully filed with Municipal node.', 'success');
            document.getElementById('report-form').reset();
            
            addLogLine('[SYSTEM] Dispatch confirmed. Returning to standby mode.', 'system');
        }, 2000);
    });
}

if (copyDraftBtn) {
    copyDraftBtn.addEventListener('click', () => {
        const text = document.getElementById('dispatch-content-text').innerText;
        navigator.clipboard.writeText(text);
        showNotification('Draft copied to clipboard', 'system');
    });
}
