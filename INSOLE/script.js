// Global Variables
let currentPersonType = 'normal';
let realTimeChart = null;
let statusChart = null;
let isMonitoring = true;
let monitoringInterval = null;

// Data ranges for different person types
const personTypeRanges = {
    normal: {
        temperature: {
            normal: { min: 30, max: 34 },
            mediate: { min: 35, max: 36 },
            unit: '°C',
            description: 'Average walking pressure; mild variation due to shoe type or gait.'
        },
        pressure: {
            normal: { min: 60, max: 100 },
            mediate: { min: 101, max: 130 },
            unit: 'kPa',
            description: 'Average walking pressure; mild variation due to shoe type or gait.'
        },
        motion: {
            normal: { min: 60, max: 100 },
            mediate: { min: 101, max: 120 },
            unit: 'steps/min',
            description: 'Normal daily walking pace; below 60 means low activity, above 120 means overexertion.'
        }
    },
    pregnant: {
        temperature: {
            normal: { min: 31, max: 35 },
            mediate: { min: 36, max: 37 },
            unit: '°C',
            description: 'Specialized monitoring for maternal health.'
        },
        pressure: {
            normal: { min: 70, max: 110 },
            mediate: { min: 111, max: 140 },
            unit: 'kPa',
            description: 'Higher pressure due to body weight and center-of-gravity shift.'
        },
        motion: {
            normal: { min: 40, max: 80 },
            mediate: { min: 81, max: 100 },
            unit: 'steps/min',
            description: 'Reduced motion is normal; excessive steps may cause fatigue or imbalance.'
        }
    },
    sports: {
        temperature: {
            normal: { min: 33, max: 36 },
            mediate: { min: 37, max: 38 },
            unit: '°C',
            description: 'Athletic performance monitoring.'
        },
        pressure: {
            normal: { min: 90, max: 140 },
            mediate: { min: 141, max: 180 },
            unit: 'kPa',
            description: 'High pressure during running or jumping; above 180 kPa may risk injury.'
        },
        motion: {
            normal: { min: 100, max: 160 },
            mediate: { min: 161, max: 200 },
            unit: 'steps/min',
            description: 'High motion during training; beyond 200 indicates overexertion or potential strain.'
        }
    }
};

// Demo data arrays for random generation
const demoData = {
    temperature: [28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40],
    pressure: [50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160, 170, 180, 190],
    motion: [30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160, 170, 180, 190, 200, 210]
};

// Current readings
let currentReadings = {
    temperature: 0,
    pressure: 0,
    motion: 0
};

// Chart data storage
let chartData = {
    labels: [],
    temperature: [],
    pressure: [],
    motion: []
};

// DOM Elements
const refreshBtn = document.getElementById('refreshBtn');
const personTypeCards = document.querySelectorAll('.person-type-card');
const loadingOverlay = document.getElementById('loadingOverlay');

// Initialize application
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 DOM Content Loaded - Initializing application...');
    
    // Wait a bit for all elements to be ready
    setTimeout(() => {
        // Check if required elements exist
        const requiredElements = [
            'temperatureValue', 'pressureValue', 'motionValue',
            'temperatureStatus', 'pressureStatus', 'motionStatus',
            'realTimeChart', 'statusChart'
        ];
        
        let missingElements = [];
        requiredElements.forEach(id => {
            if (!document.getElementById(id)) {
                missingElements.push(id);
            }
        });
        
        if (missingElements.length > 0) {
            console.error('❌ Missing elements:', missingElements);
            showErrorToast('Some UI elements are missing. Please refresh the page.');
            return;
        }
        
        console.log('✅ All required elements found');
        
        // Initialize everything
        try {
            setupEventListeners();
            selectPersonType('normal');
            
            // Initialize charts
            setTimeout(() => {
                initializeCharts();
                
                // Generate initial data after charts are ready
                setTimeout(() => {
                    generateRandomData();
                    startMonitoring();
                    console.log('🎉 Application fully initialized');
                }, 500);
            }, 100);
            
            // Setup connection monitoring
            setupConnectionMonitoring();
            
            // Show welcome message
            Swal.fire({
                title: 'Smart Insole Monitor',
                text: 'Welcome! System is loading...',
                icon: 'success',
                timer: 2000,
                showConfirmButton: false,
                toast: true,
                position: 'top-end'
            });
            
        } catch (error) {
            console.error('❌ Initialization error:', error);
            showErrorToast('Initialization failed: ' + error.message);
        }
    }, 100);
});

// Event Listeners
function setupEventListeners() {
    // Refresh button
    refreshBtn.addEventListener('click', function() {
        showLoading();
        setTimeout(() => {
            generateRandomData();
            hideLoading();
            showSuccessToast('Data refreshed successfully!');
        }, 1500);
    });

    // Person type selection
    personTypeCards.forEach(card => {
        card.addEventListener('click', function() {
            const type = this.dataset.type;
            selectPersonType(type);
        });
    });


    // Auto-refresh disabled - only manual refresh via button
}

// Person type selection
function selectPersonType(type) {
    console.log(`🔄 Selecting person type: ${type}`);
    currentPersonType = type;
    
    // Update UI
    personTypeCards.forEach(card => {
        card.classList.remove('selected', 'bounce-in');
        
        if (card.dataset.type === type) {
            card.classList.add('selected');
            
            // Add animation after a small delay
            setTimeout(() => {
                card.classList.add('bounce-in');
            }, 50);
            
            console.log(`✅ Selected ${type} person card`);
        }
    });
    
    // Update ranges table for the selected type
    updateRangesTable();
    
    // Generate new realistic data for selected type
    generateRandomData();
    
    // Show success notification
    const personName = type.charAt(0).toUpperCase() + type.slice(1);
    showSuccessToast(`Switched to ${personName} Person monitoring`);
    
    console.log(`🎯 Successfully switched to ${personName} monitoring mode`);
}

// Generate random sensor data based on selected person type
function generateRandomData() {
    const timestamp = new Date().toLocaleTimeString();
    const ranges = personTypeRanges[currentPersonType];
    
    // Generate data with 1 out of 5 refresh data must be abnormal (20% abnormal, 80% normal)
    const rand = Math.random();
    
    if (rand < 0.8) {
        // 80% chance - Normal range
        currentReadings.temperature = Math.floor(Math.random() * (ranges.temperature.normal.max - ranges.temperature.normal.min + 1)) + ranges.temperature.normal.min;
        currentReadings.pressure = Math.floor(Math.random() * (ranges.pressure.normal.max - ranges.pressure.normal.min + 1)) + ranges.pressure.normal.min;
        currentReadings.motion = Math.floor(Math.random() * (ranges.motion.normal.max - ranges.motion.normal.min + 1)) + ranges.motion.normal.min;
    } else {
        // 20% chance - Abnormal data (only ONE parameter abnormal at a time)
        const abnormalParameter = Math.floor(Math.random() * 3); // 0=temperature, 1=pressure, 2=motion
        
        if (abnormalParameter === 0) {
            // Temperature abnormal
            if (Math.random() < 0.5) {
                // Below normal range
                currentReadings.temperature = Math.floor(Math.random() * (ranges.temperature.normal.min - 25 + 1)) + 25;
            } else {
                // Above mediate range
                currentReadings.temperature = Math.floor(Math.random() * (45 - ranges.temperature.mediate.max + 1)) + ranges.temperature.mediate.max + 1;
            }
            // Keep pressure and motion normal
            currentReadings.pressure = Math.floor(Math.random() * (ranges.pressure.normal.max - ranges.pressure.normal.min + 1)) + ranges.pressure.normal.min;
            currentReadings.motion = Math.floor(Math.random() * (ranges.motion.normal.max - ranges.motion.normal.min + 1)) + ranges.motion.normal.min;
        } else if (abnormalParameter === 1) {
            // Pressure abnormal
            if (Math.random() < 0.5) {
                // Below normal range
                currentReadings.pressure = Math.floor(Math.random() * (ranges.pressure.normal.min - 40 + 1)) + 40;
            } else {
                // Above mediate range
                currentReadings.pressure = Math.floor(Math.random() * (200 - ranges.pressure.mediate.max + 1)) + ranges.pressure.mediate.max + 1;
            }
            // Keep temperature and motion normal
            currentReadings.temperature = Math.floor(Math.random() * (ranges.temperature.normal.max - ranges.temperature.normal.min + 1)) + ranges.temperature.normal.min;
            currentReadings.motion = Math.floor(Math.random() * (ranges.motion.normal.max - ranges.motion.normal.min + 1)) + ranges.motion.normal.min;
        } else {
            // Motion abnormal
            if (Math.random() < 0.5) {
                // Below normal range
                currentReadings.motion = Math.floor(Math.random() * (ranges.motion.normal.min - 20 + 1)) + 20;
            } else {
                // Above mediate range
                currentReadings.motion = Math.floor(Math.random() * (250 - ranges.motion.mediate.max + 1)) + ranges.motion.mediate.max + 1;
            }
            // Keep temperature and pressure normal
            currentReadings.temperature = Math.floor(Math.random() * (ranges.temperature.normal.max - ranges.temperature.normal.min + 1)) + ranges.temperature.normal.min;
            currentReadings.pressure = Math.floor(Math.random() * (ranges.pressure.normal.max - ranges.pressure.normal.min + 1)) + ranges.pressure.normal.min;
        }
    }
    
    console.log(`🔄 Generated new readings for ${currentPersonType} person:`, currentReadings);
    
    // Force update UI elements
    try {
        // Update displays
        updateStatusCards();
        updateRangesTable();
        
        // Update charts only if they exist
        if (realTimeChart && statusChart) {
            updateCharts(timestamp);
        } else {
            console.warn('⚠️ Charts not initialized yet');
        }
        
        // Check for abnormal readings and send SMS
        checkForAbnormalReadings();
        
    } catch (error) {
        console.error('❌ Error updating displays:', error);
    }
}

// Update status cards
function updateStatusCards() {
    const ranges = personTypeRanges[currentPersonType];
    
    try {
        // Temperature
        const tempElement = document.getElementById('temperatureValue');
        if (tempElement) {
            tempElement.textContent = `${currentReadings.temperature}°C`;
            updateStatusBadge('temperature', currentReadings.temperature, ranges.temperature);
            console.log(`📊 Updated temperature: ${currentReadings.temperature}°C`);
        } else {
            console.error('❌ temperatureValue element not found');
        }
        
        // Pressure
        const pressureElement = document.getElementById('pressureValue');
        if (pressureElement) {
            pressureElement.textContent = `${currentReadings.pressure} kPa`;
            updateStatusBadge('pressure', currentReadings.pressure, ranges.pressure);
            console.log(`📊 Updated pressure: ${currentReadings.pressure} kPa`);
        } else {
            console.error('❌ pressureValue element not found');
        }
        
        // Motion
        const motionElement = document.getElementById('motionValue');
        if (motionElement) {
            motionElement.textContent = `${currentReadings.motion} steps/min`;
            updateStatusBadge('motion', currentReadings.motion, ranges.motion);
            console.log(`📊 Updated motion: ${currentReadings.motion} steps/min`);
        } else {
            console.error('❌ motionValue element not found');
        }
        
    } catch (error) {
        console.error('❌ Error in updateStatusCards:', error);
    }
}

// Update status badge
function updateStatusBadge(type, value, ranges) {
    const badge = document.getElementById(`${type}Status`);
    badge.className = 'status-badge';
    
    if (value >= ranges.normal.min && value <= ranges.normal.max) {
        badge.classList.add('normal');
        badge.textContent = 'Normal';
    } else if (value >= ranges.mediate.min && value <= ranges.mediate.max) {
        badge.classList.add('mediate');
        badge.textContent = 'Mediate';
    } else {
        badge.classList.add('abnormal');
        badge.textContent = 'Abnormal';
        badge.classList.add('pulse-danger');
    }
}

// Check for abnormal readings and trigger SMS alerts
function checkForAbnormalReadings() {
    const ranges = personTypeRanges[currentPersonType];
    let abnormalDetected = false;
    let abnormalType = '';
    
    // Check which parameter is abnormal (only one at a time)
    const isTempAbnormal = currentReadings.temperature < ranges.temperature.normal.min || 
                          currentReadings.temperature > ranges.temperature.mediate.max;
    
    const isPressureAbnormal = currentReadings.pressure < ranges.pressure.normal.min || 
                              currentReadings.pressure > ranges.pressure.mediate.max;
    
    const isMotionAbnormal = currentReadings.motion < ranges.motion.normal.min || 
                            currentReadings.motion > ranges.motion.mediate.max;
    
    // Only send alert for the first abnormal parameter detected
    if (isTempAbnormal) {
        abnormalDetected = true;
        abnormalType = 'Abnormal Temperature';
    } else if (isPressureAbnormal) {
        abnormalDetected = true;
        abnormalType = 'Abnormal Pressure';
    } else if (isMotionAbnormal) {
        abnormalDetected = true;
        abnormalType = 'Abnormal Motion';
    }
    
    if (abnormalDetected) {
        triggerEmergencyAlert([abnormalType]);
    }
}

// Trigger emergency SMS alert with short message
async function triggerEmergencyAlert(abnormalTypes) {
    // Use the full abnormal parameter name without truncation
    const alertMessage = abnormalTypes[0]; // Get the first (and only) abnormal type
    
    console.log('🚨 Abnormal readings detected:', abnormalTypes);
    console.log('📱 Sending SMS:', alertMessage);
    
    // Send SMS asynchronously to 8248119413
    try {
        const smsResult = await sendSMS('8248119413', alertMessage);
        
        if (smsResult.success) {
            console.log('✅ Emergency SMS sent successfully');
            showSuccessToast('Emergency SMS sent!');
        } else {
            console.warn('⚠️ Emergency SMS failed, but fallback shown');
        }
    } catch (error) {
        console.error('❌ Failed to send emergency SMS:', error);
    }
    
    // Show visual alert
    showAbnormalAlert(alertMessage, abnormalTypes);
}

// Show abnormal readings alert
function showAbnormalAlert(message, details) {
    Swal.fire({
        title: '🚨 Abnormal Reading',
        text: `SMS sent: ${message}`,
        icon: 'warning',
        confirmButtonText: 'OK',
        timer: 5000,
        timerProgressBar: true,
        toast: true,
        position: 'top-end'
    });
}

// Create simple SMS message for abnormal readings (max 25 characters)
function createSimpleMessage(message) {
    // Convert to simple format for abnormal alerts
    const simpleMessage = message.substring(0, 25);
    
    console.log(`Simple SMS created (${simpleMessage.length} chars):`, simpleMessage);
    
    return simpleMessage;
}

// Create short SMS message (max 28 words) - Legacy function
function createShortMessage(message) {
    // Simple word mapping for health alerts
    const shortWords = {
        'Temperature': 'Temp',
        'Pressure': 'Press',
        'Motion': 'Move',
        'Abnormal readings detected': 'Alert',
        'steps/min': 'spm',
        'Emergency': 'Urgent',
        'detected': 'found',
        'readings': 'data',
        'Smart Insole Monitor': 'Health Alert',
        'System is working correctly': 'Test OK'
    };
    
    let shortMsg = message;
    
    // Replace long words with short ones
    Object.keys(shortWords).forEach(long => {
        shortMsg = shortMsg.replace(new RegExp(long, 'gi'), shortWords[long]);
    });
    
    // Split into words and limit to 25 words (save 3 for sender info)
    const words = shortMsg.split(' ');
    if (words.length > 25) {
        shortMsg = words.slice(0, 25).join(' ') + '...';
    }
    
    const finalMsg = `${shortMsg} -HealthApp`;
    const wordCount = finalMsg.split(' ').length;
    
    console.log(`SMS created: ${wordCount} words (limit: 28)`, finalMsg);
    
    return finalMsg;
}

// Simple SMS sending function using PHP handler only
async function sendSMS(mobile, message) {
    // Validate inputs
    if (!mobile || !message) {
        console.error('Mobile number or message is empty');
        showErrorToast('SMS sending failed: Missing mobile or message');
        return {
            success: false,
            error: 'Mobile number or message is empty'
        };
    }
    
    console.log('Sending SMS via PHP...', { mobile, message });
    
    try {
        // Show loading indication
        showLoadingSMS();
        
        // Send via PHP handler only
        const phpResult = await tryPHPSMS(mobile, message);
        return phpResult;
        
    } catch (error) {
        console.error('SMS sending failed:', error);
        return {
            success: false,
            error: error.message
        };
    } finally {
        hideLoadingSMS();
    }
}

// Try PHP SMS handler
async function tryPHPSMS(mobile, message) {
    try {
        const response = await fetch('sms_handler.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                message: message
            })
        });
        
        if (!response.ok) throw new Error('PHP handler not available');
        
        const result = await response.json();
        
        const logEntry = {
            timestamp: new Date().toLocaleString(),
            mobile: mobile,
            message: result.message_sent || message,
            success: result.success,
            method: 'PHP',
            http_code: result.http_code,
            error: result.error
        };
        
        storeSMSLog(logEntry);
        
        if (result.success) {
            console.log('✅ SMS sent via PHP to:', mobile);
            showSuccessToast(`SMS sent via server to ${mobile}`);
            return { success: true, method: 'PHP', response: result };
        } else {
            throw new Error(result.error || 'PHP SMS failed');
        }
        
    } catch (error) {
        console.log('❌ PHP SMS failed:', error.message);
        return { success: false, error: error.message, method: 'PHP' };
    }
}


// PHP SMS status checker
async function checkSMSStatus() {
    try {
        const response = await fetch('sms_handler.php?action=status');
        const result = await response.json();
        console.log('PHP SMS Handler Status:', result);
        return result;
    } catch (error) {
        console.error('Failed to check SMS status:', error);
        return { status: 'error', error: error.message };
    }
}

// Store SMS logs in localStorage
function storeSMSLog(logEntry) {
    try {
        let smsLogs = JSON.parse(localStorage.getItem('smsLogs') || '[]');
        smsLogs.unshift(logEntry); // Add to beginning
        
        // Keep only last 100 entries
        if (smsLogs.length > 100) {
            smsLogs = smsLogs.slice(0, 100);
        }
        
        localStorage.setItem('smsLogs', JSON.stringify(smsLogs));
        console.log('SMS log stored:', logEntry);
    } catch (e) {
        console.error('Failed to store SMS log:', e);
    }
}

// Show SMS loading indication
function showLoadingSMS() {
    Swal.fire({
        title: 'Sending Emergency SMS',
        text: 'Please wait...',
        icon: 'info',
        allowOutsideClick: false,
        showConfirmButton: false,
        timer: 5000,
        didOpen: () => {
            Swal.showLoading();
        }
    });
}

// Hide SMS loading
function hideLoadingSMS() {
    Swal.close();
}

// Play alert sound
function playAlertSound() {
    // Create audio context for alert sound
    if (typeof(Audio) !== "undefined") {
        try {
            // Create a simple beep sound using Web Audio API
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.value = 800;
            oscillator.type = 'sine';
            
            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.5);
        } catch (e) {
            console.log('Audio not supported');
        }
    }
}

// Initialize Charts
function initializeCharts() {
    initializeRealTimeChart();
    initializeStatusChart();
}

// Initialize real-time chart
function initializeRealTimeChart() {
    const ctx = document.getElementById('realTimeChart').getContext('2d');
    
    realTimeChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [
                {
                    label: 'Temperature (°C)',
                    data: [],
                    borderColor: 'rgb(255, 99, 132)',
                    backgroundColor: 'rgba(255, 99, 132, 0.1)',
                    tension: 0.4,
                    fill: false
                },
                {
                    label: 'Pressure (kPa)',
                    data: [],
                    borderColor: 'rgb(54, 162, 235)',
                    backgroundColor: 'rgba(54, 162, 235, 0.1)',
                    tension: 0.4,
                    fill: false
                },
                {
                    label: 'Motion (steps/min)',
                    data: [],
                    borderColor: 'rgb(75, 192, 192)',
                    backgroundColor: 'rgba(75, 192, 192, 0.1)',
                    tension: 0.4,
                    fill: false
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: 'Real-Time Sensor Data'
                },
                legend: {
                    position: 'top'
                }
            },
            scales: {
                x: {
                    display: true,
                    title: {
                        display: true,
                        text: 'Time'
                    }
                },
                y: {
                    display: true,
                    title: {
                        display: true,
                        text: 'Values'
                    }
                }
            },
            animation: {
                duration: 750
            }
        }
    });
}

// Initialize status chart
function initializeStatusChart() {
    const ctx = document.getElementById('statusChart').getContext('2d');
    
    statusChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Normal', 'Mediate', 'Abnormal'],
            datasets: [{
                data: [85, 10, 5],
                backgroundColor: [
                    'rgba(39, 174, 96, 0.8)',
                    'rgba(243, 156, 18, 0.8)',
                    'rgba(231, 76, 60, 0.8)'
                ],
                borderColor: [
                    'rgba(39, 174, 96, 1)',
                    'rgba(243, 156, 18, 1)',
                    'rgba(231, 76, 60, 1)'
                ],
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: 'Health Status Distribution'
                },
                legend: {
                    position: 'bottom'
                }
            },
            animation: {
                animateRotate: true,
                duration: 1000
            }
        }
    });
}

// Update charts with new data
function updateCharts(timestamp) {
    // Update real-time chart
    if (chartData.labels.length >= 10) {
        chartData.labels.shift();
        chartData.temperature.shift();
        chartData.pressure.shift();
        chartData.motion.shift();
    }
    
    chartData.labels.push(timestamp);
    chartData.temperature.push(currentReadings.temperature);
    chartData.pressure.push(currentReadings.pressure);
    chartData.motion.push(currentReadings.motion);
    
    realTimeChart.data.labels = chartData.labels;
    realTimeChart.data.datasets[0].data = chartData.temperature;
    realTimeChart.data.datasets[1].data = chartData.pressure;
    realTimeChart.data.datasets[2].data = chartData.motion;
    realTimeChart.update('none');
    
    // Update status chart (simulate distribution)
    const normalCount = chartData.temperature.filter((temp, index) => {
        const ranges = personTypeRanges[currentPersonType];
        return (temp >= ranges.temperature.normal.min && temp <= ranges.temperature.normal.max) &&
               (chartData.pressure[index] >= ranges.pressure.normal.min && chartData.pressure[index] <= ranges.pressure.normal.max) &&
               (chartData.motion[index] >= ranges.motion.normal.min && chartData.motion[index] <= ranges.motion.normal.max);
    }).length;
    
    const totalReadings = chartData.labels.length;
    const abnormalCount = 0; // No alert tracking
    const mediateCount = totalReadings - normalCount;
    
    statusChart.data.datasets[0].data = [
        Math.max(normalCount, 1),
        Math.max(mediateCount, 0),
        Math.max(abnormalCount, 0)
    ];
    statusChart.update('none');
}

// Update ranges table
function updateRangesTable() {
    const tableBody = document.querySelector('#rangesTable tbody');
    const ranges = personTypeRanges[currentPersonType];
    
    const metrics = ['temperature', 'pressure', 'motion'];
    
    tableBody.innerHTML = metrics.map(metric => {
        const range = ranges[metric];
        const currentValue = currentReadings[metric];
        let status = 'Normal';
        let statusClass = 'text-success';
        
        if (currentValue < range.normal.min || currentValue > range.mediate.max) {
            status = 'Abnormal';
            statusClass = 'text-danger fw-bold';
        } else if (currentValue > range.normal.max && currentValue <= range.mediate.max) {
            status = 'Mediate';
            statusClass = 'text-warning';
        }
        
        return `
            <tr>
                <td class="fw-bold">
                    <i class="fas fa-${metric === 'temperature' ? 'thermometer-half' : metric === 'pressure' ? 'tachometer-alt' : 'shoe-prints'} me-2"></i>
                    ${metric.charAt(0).toUpperCase() + metric.slice(1)}
                </td>
                <td class="text-success">${range.normal.min} - ${range.normal.max} ${range.unit}</td>
                <td class="text-warning">${range.mediate.min} - ${range.mediate.max} ${range.unit}</td>
                <td class="text-danger">&lt;${range.normal.min} or &gt;${range.mediate.max} ${range.unit}</td>
                <td class="${statusClass}">
                    <span class="badge bg-${status === 'Normal' ? 'success' : status === 'Mediate' ? 'warning' : 'danger'}">
                        ${status} (${currentValue} ${range.unit})
                    </span>
                </td>
            </tr>
        `;
    }).join('');
}

// Start monitoring
function startMonitoring() {
    isMonitoring = true;
    console.log('Health monitoring started');
}

// Utility functions
function showLoading() {
    loadingOverlay.classList.add('show');
}

function hideLoading() {
    loadingOverlay.classList.remove('show');
}

function showSuccessToast(message) {
    Swal.fire({
        icon: 'success',
        title: message,
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
        timerProgressBar: true
    });
}

function showErrorToast(message) {
    Swal.fire({
        icon: 'error',
        title: message,
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 5000,
        timerProgressBar: true
    });
}

// Get SMS logs from localStorage
function getSMSLogs() {
    try {
        return JSON.parse(localStorage.getItem('smsLogs') || '[]');
    } catch (e) {
        console.error('Failed to retrieve SMS logs:', e);
        return [];
    }
}

// Display SMS logs
function displaySMSLogs() {
    const logs = getSMSLogs();
    
    if (logs.length === 0) {
        Swal.fire({
            title: 'SMS Logs',
            text: 'No SMS logs found.',
            icon: 'info'
        });
        return;
    }
    
    const logsHtml = logs.slice(0, 10).map(log => `
        <div class="sms-log-item mb-2 p-2 border rounded ${log.success ? 'border-success' : 'border-danger'}">
            <div class="d-flex justify-content-between align-items-start">
                <div>
                    <strong>${log.mobile}</strong>
                    <span class="badge ${log.success ? 'bg-success' : 'bg-danger'} ms-2">
                        ${log.success ? 'Success' : 'Failed'}
                    </span>
                </div>
                <small class="text-muted">${log.timestamp}</small>
            </div>
            <div class="mt-1 text-sm">${log.message}</div>
            ${log.error ? `<div class="text-danger text-sm mt-1">Error: ${log.error}</div>` : ''}
        </div>
    `).join('');
    
    Swal.fire({
        title: 'SMS Logs (Last 10)',
        html: `<div style="max-height: 400px; overflow-y: auto;">${logsHtml}</div>`,
        width: 600,
        showConfirmButton: true,
        confirmButtonText: 'Close'
    });
}

// Clear SMS logs
function clearSMSLogs() {
    Swal.fire({
        title: 'Clear SMS Logs?',
        text: 'This will remove all SMS history.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Yes, clear all!'
    }).then((result) => {
        if (result.isConfirmed) {
            localStorage.removeItem('smsLogs');
            showSuccessToast('SMS logs cleared!');
        }
    });
}

// Test SMS functionality
async function testSMS() {
    const result = await Swal.fire({
        title: 'Test SMS',
        input: 'text',
        inputLabel: 'Enter mobile number',
        inputValue: '8248119413',
        showCancelButton: true,
        inputValidator: (value) => {
            if (!value) {
                return 'Please enter a mobile number!';
            }
            if (!/^\d{10}$/.test(value)) {
                return 'Please enter a valid 10-digit mobile number!';
            }
        }
    });
    
    if (result.isConfirmed) {
        const mobile = result.value;
        const testMessage = 'Test from Health App - All OK';
        
        try {
            const smsResult = await sendSMS(mobile, testMessage);
            
            if (smsResult.success) {
                showSuccessToast('Test SMS sent via PHP!');
            }
        } catch (error) {
            showErrorToast('Test failed: ' + error.message);
        }
    }
}

// View PHP SMS logs
async function viewPHPLogs() {
    try {
        const response = await fetch('sms_handler.php?action=logs');
        const logs = await response.text();
        
        if (logs && logs.trim() !== 'No logs found') {
            Swal.fire({
                title: 'PHP SMS Logs',
                html: `<div style="text-align: left; max-height: 400px; overflow-y: auto; font-family: monospace; font-size: 12px; white-space: pre-line;">${logs}</div>`,
                width: 800,
                confirmButtonText: 'Close'
            });
        } else {
            Swal.fire({
                title: 'PHP SMS Logs',
                text: 'No logs found yet.',
                icon: 'info'
            });
        }
    } catch (error) {
        showErrorToast('Failed to load PHP logs: ' + error.message);
    }
}

// Setup connection monitoring
function setupConnectionMonitoring() {
    // Monitor online/offline status
    window.addEventListener('online', () => {
        console.log('🌐 Connection restored');
        showSuccessToast('Internet connection restored - SMS service available');
        updateConnectionStatus(true);
    });
    
    window.addEventListener('offline', () => {
        console.log('📡 Connection lost');
        showErrorToast('Internet connection lost - SMS service unavailable');
        updateConnectionStatus(false);
    });
    
    // Initial status
    updateConnectionStatus(navigator.onLine);
}

// Update connection status indicator
function updateConnectionStatus(isOnline) {
    // Add connection indicator to navbar if not exists
    let indicator = document.getElementById('connectionStatus');
    if (!indicator) {
        indicator = document.createElement('span');
        indicator.id = 'connectionStatus';
        indicator.className = 'badge ms-2';
        
        const navbar = document.querySelector('.navbar-brand');
        if (navbar) {
            navbar.appendChild(indicator);
        }
    }
    
    if (isOnline) {
        indicator.className = 'badge bg-success ms-2';
        indicator.innerHTML = '<i class="fas fa-wifi me-1"></i>Online';
    } else {
        indicator.className = 'badge bg-warning text-dark ms-2';
        indicator.innerHTML = '<i class="fas fa-exclamation-triangle me-1"></i>Offline Mode';
    }
}

// Handle visibility change to pause/resume monitoring
document.addEventListener('visibilitychange', function() {
    if (document.visibilityState === 'visible') {
        startMonitoring();
    } else {
        isMonitoring = false;
    }
});
