// Firebase Configuration
const firebaseConfig = {
    apiKey: "AIzaSyCWD1-tv761peRrM2HPuVejqXv2VZql3gI",
    authDomain: "sharda-engineering-a023f.firebaseapp.com",
    projectId: "sharda-engineering-a023f",
    storageBucket: "sharda-engineering-a023f.firebasestorage.app",
    messagingSenderId: "258124175522",
    appId: "1:258124175522:web:38058b81ad5f7ad9785ffb"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

db.enablePersistence().catch((err) => {
    if (err.code == 'failed-precondition') console.log('Multiple tabs open');
});

// DOM Elements
const dashboard = document.getElementById('dashboard');
const jobFormView = document.getElementById('job-form-view');
const settingsView = document.getElementById('settings-view');
const jobForm = document.getElementById('job-form');
const jobsList = document.getElementById('jobs-list');
const partsContainer = document.getElementById('parts-container');
const addJobBtn = document.getElementById('add-job-btn');
const settingsBtn = document.getElementById('header-logo-settings');
const backBtn = document.getElementById('back-btn');
const addPartBtn = document.getElementById('add-part-btn');
const toastEl = document.getElementById('toast');
let pinBuffer = '';
let isCreatingPin = false;
let pinCallback = null;
const searchInput = document.getElementById('job-search');
const downloadPdfBtn = document.getElementById('download-pdf-btn');
const reportsView = document.getElementById('reports-view');
const reportMonthSelect = document.getElementById('report-month');
const downloadPLBtn = document.getElementById('download-pl-btn');

// Form Inputs
const customerNameInput = document.getElementById('customerName');
const mobileNoInput = document.getElementById('mobileNo');
const vehicleNoInput = document.getElementById('vehicleNo');
const vehicleTypeSelect = document.getElementById('vehicleTypeSelect');
const deliveryDateInput = document.getElementById('deliveryDate');
const serviceChargeInput = document.getElementById('serviceCharge');
const labourChargeInput = document.getElementById('labourCharge');
const gstToggle = document.getElementById('gstToggle');
const gstRateInput = document.getElementById('gstRate');
const jobNotes = document.getElementById('jobNotes');
const jobStatusSelect = document.getElementById('jobStatus');
const paymentStatusSelect = document.getElementById('paymentStatus');
const paymentMethodSelect = document.getElementById('paymentMethod');
const technicianInput = document.getElementById('technicianName');

// Settings Inputs
const settingsGarageName = document.getElementById('settings-garage-name');
const settingsDefaultGst = document.getElementById('settings-default-gst');
const settingsMobileNo = document.getElementById('settings-mobile');
const saveSettingsBtn = document.getElementById('save-settings-btn');

// UI Pill Elements
const heroTitle = document.getElementById('form-hero-title');
const vehicleNoPill = document.getElementById('vehicle-no-pill');
const vehicleIconPill = document.getElementById('vehicle-icon-pill');
const gstPill = document.getElementById('gst-pill');
const pillTotal = document.getElementById('pill-total');

// State
let jobs = [];
let inventory = [];
let expenses = [];
let currentJobId = null;
let searchQuery = "";
let deferredPrompt;
let charts = {}; // Store chart instances
let recognition;
let isListening = false;
let listeningFor = null; // 'chat' or 'notes'
let settings = {
    garageName: localStorage.getItem('garageName') || 'SHARDA ENGINEERING WORKSHOP',
    defaultGst: localStorage.getItem('defaultGst') || 12,
    mobile: localStorage.getItem('garageMobile') || '+91 98765 43210',
    upi: localStorage.getItem('garageUpi') || '',
    darkMode: localStorage.getItem('darkMode') === 'true',
    lang: localStorage.getItem('lang') || 'en',
    // Default to Staff Mode ON for security
    staffMode: true
};

const translations = {
    en: {
        dashboard: "Jobs", recentJobs: "Recent Jobs", inventory: "Inventory", expenses: "Expenses", newJob: "New Job",
        revenue: "Revenue", totalJobs: "Total Jobs", profit: "Net Profit", shopExpenses: "Shop Expenses", more: "More",
        reports: "Reports"
    },
    hi: {
        dashboard: "काम", recentJobs: "हाल के काम", inventory: "इन्वेंट्री", expenses: "खर्चे", newJob: "नया काम",
        revenue: "कुल कमाई", totalJobs: "कुल काम", profit: "शुद्ध लाभ", shopExpenses: "दुकान के खर्चे", more: "अधिक",
        reports: "रिपोर्ट्स"
    },
    mr: {
        dashboard: "कामे", recentJobs: "अलीकडील कामे", inventory: "इन्व्हेंटरी", expenses: "खर्च", newJob: "नवीन काम",
        revenue: "एकूण उत्पन्न", totalJobs: "एकूण कामे", profit: "निव्वळ नफा", shopExpenses: "दुकानाचे खर्च",
        customers: "ग्राहक", more: "आणखी", reports: "अहवाल"
    }
};

// Summary Sidebar Elements
const sumPartsTotal = document.getElementById('summary-parts-total');
const sumServiceCharge = document.getElementById('summary-service-charge');
const sumLabourCharge = document.getElementById('summary-labour-charge');
const sumSubtotal = document.getElementById('summary-subtotal');
const sumGstLabel = document.getElementById('summary-gst-label');
const sumGst = document.getElementById('summary-gst');
const sumTotal = document.getElementById('summary-total');

function init() {
    window.addEventListener('load', () => {
        setTimeout(() => {
            const splash = document.getElementById('splash-screen');
            if (splash) splash.classList.add('fade-out');
        }, 3500);
    });

    // PWA Install
    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPrompt = e;
        const btn = document.getElementById('install-app-btn');
        if (btn) {
            btn.classList.remove('hidden');
            btn.addEventListener('click', async () => {
                deferredPrompt.prompt();
                const { outcome } = await deferredPrompt.userChoice;
                if (outcome === 'accepted') btn.classList.add('hidden');
                deferredPrompt = null;
            });
        }
    });

    // Apply basic settings to UI if needed
    document.querySelector('.logo-text h1').textContent = settings.garageName;
    const headerMobileEl = document.getElementById('header-mobile');
    if (headerMobileEl) headerMobileEl.textContent = `Contact: ${settings.mobile}`;

    if (settings.darkMode) document.body.classList.add('dark-mode');
    applyLanguage(settings.lang);
    applyStaffMode();

    document.getElementById('dark-mode-toggle').addEventListener('click', () => {
        settings.darkMode = !settings.darkMode;
        document.body.classList.toggle('dark-mode');
        localStorage.setItem('darkMode', settings.darkMode);
        renderCharts();
    });

    initEliteFeatures();

    document.getElementById('settings-lang').addEventListener('change', (e) => {
        applyLanguage(e.target.value);
    });

    // More Dropdown logic
    const moreBtn = document.getElementById('more-btn');
    const moreMenu = document.getElementById('more-menu');

    if (moreBtn && moreMenu) {
        moreBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            moreMenu.classList.toggle('hidden');
        });

        document.addEventListener('click', () => moreMenu.classList.add('hidden'));
        moreMenu.addEventListener('click', (e) => e.stopPropagation());
    }

    db.collection("jobs").orderBy("date", "desc").onSnapshot((snapshot) => {
        // Show skeleton loaders on first load
        if (jobs.length === 0) {
            showSkeletonLoaders();
        }

        jobs = [];
        snapshot.forEach((doc) => jobs.push({ id: doc.id, ...doc.data() }));

        // Hide skeletons and show content with fade-in
        hideSkeletonLoaders();
        renderJobs();
        updateStats();
        renderCharts();
    });

    // Inventory Listener
    db.collection("inventory").onSnapshot((snapshot) => {
        inventory = [];
        snapshot.forEach((doc) => inventory.push({ id: doc.id, ...doc.data() }));
        renderInventory();
    });

    // Expense Listener
    db.collection("expenses").orderBy("date", "desc").onSnapshot((snapshot) => {
        expenses = [];
        snapshot.forEach((doc) => expenses.push({ id: doc.id, ...doc.data() }));
        renderExpenses();
        updateStats();
    });

    addJobBtn.addEventListener('click', () => {
        currentJobId = null;
        showView('form');
    });
    settingsBtn.addEventListener('click', () => protectAction(() => showView('settings')));
    backBtn.addEventListener('click', () => showView('dashboard'));
    addPartBtn.addEventListener('click', () => addPartRow());
    jobForm.addEventListener('submit', handleFormSubmit);

    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase();
        renderJobs();
    });

    gstToggle.addEventListener('change', calculateTotals);
    [serviceChargeInput, labourChargeInput, gstRateInput, vehicleNoInput, vehicleTypeSelect, customerNameInput, mobileNoInput, deliveryDateInput].forEach(el => {
        el.addEventListener('input', calculateTotals);
    });

    downloadPdfBtn.addEventListener('click', generatePDF);
    document.getElementById('refresh-data-btn').addEventListener('click', () => location.reload());
    document.getElementById('delete-job-btn').addEventListener('click', deleteJob);

    if (reportMonthSelect) {
        reportMonthSelect.addEventListener('change', renderReports);
    }
    if (downloadPLBtn) {
        downloadPLBtn.addEventListener('click', generatePLReport);
    }

    saveSettingsBtn.addEventListener('click', () => {
        const name = settingsGarageName.value.trim() || 'SHARDA ENGINEERING WORKSHOP';
        const gst = parseFloat(settingsDefaultGst.value) || 0;
        const mobile = settingsMobileNo.value.trim() || '+91 98765 43210';
        const upi = document.getElementById('settings-upi').value.trim();
        const lang = document.getElementById('settings-lang').value;

        localStorage.setItem('garageName', name);
        localStorage.setItem('defaultGst', gst);
        localStorage.setItem('garageMobile', mobile);
        localStorage.setItem('garageUpi', upi);
        localStorage.setItem('lang', lang);

        settings = { ...settings, garageName: name, defaultGst: gst, mobile: mobile, upi: upi, lang: lang };
        document.querySelector('.logo-text h1').textContent = name;
        const headerMobileEl = document.getElementById('header-mobile');
        if (headerMobileEl) headerMobileEl.textContent = `Contact: ${mobile}`;

        applyLanguage(lang);
        calculateTotals(); // Refresh QR if in form
        showToast('⚙️ Settings Saved!');
        logSecurityEvent('SETTINGS_UPDATE', `Updated garage details`);
        showView('dashboard');
    });



    // Inventory Logic
    document.getElementById('add-inv-btn').addEventListener('click', async () => {
        const name = document.getElementById('inv-name').value;
        const price = parseFloat(document.getElementById('inv-price').value) || 0;
        if (!name) return showToast('Enter item name', true);

        await db.collection('inventory').add({ name, price });
        document.getElementById('inv-name').value = '';
        document.getElementById('inv-price').value = '';
        showToast('Item Added');
    });

    // Add Expense Button
    document.getElementById('add-exp-btn').addEventListener('click', async () => {
        const name = document.getElementById('exp-name').value;
        const amount = parseFloat(document.getElementById('exp-amount').value) || 0;
        const category = document.getElementById('exp-category').value;
        if (!name || amount <= 0) return showToast('Enter valid expense details', true);

        await db.collection('expenses').add({ name, amount, category, date: new Date().toISOString() });
        document.getElementById('exp-name').value = '';
        document.getElementById('exp-amount').value = '';
        showToast('Expense Recorded');
    });

    // Payment Status Toggle
    let paymentReceived = false;
    let paymentTimestamp = null;

    window.togglePaymentStatus = function () {
        paymentReceived = !paymentReceived;
        const toggle = document.getElementById('payment-status-toggle');
        const timestampDiv = document.getElementById('payment-timestamp');
        const timeSpan = document.getElementById('payment-time');

        if (paymentReceived) {
            paymentTimestamp = new Date();
            toggle.style.background = '#10b981';
            toggle.innerHTML = '<i class="fas fa-check-circle"></i> Received';
            toggle.classList.add('success-pop');

            // Show timestamp
            timestampDiv.style.display = 'block';
            timeSpan.textContent = `Received at ${paymentTimestamp.toLocaleString('en-IN', {
                dateStyle: 'short',
                timeStyle: 'short'
            })}`;

            showToast('Payment marked as received ✓');
        } else {
            paymentTimestamp = null;
            toggle.style.background = '#f43f5e';
            toggle.innerHTML = '<i class="fas fa-times-circle"></i> Not Received';
            timestampDiv.style.display = 'none';

            showToast('Payment status reset');
        }

        setTimeout(() => toggle.classList.remove('success-pop'), 500);
    };

    // WhatsApp Button
    document.getElementById('whatsapp-btn').addEventListener('click', shareOnWhatsApp);

    // Global Keyboard Listener for PIN
    document.addEventListener('keydown', (e) => {
        const modal = document.getElementById('security-modal');
        if (!modal || modal.classList.contains('hidden')) return;

        if (e.key >= '0' && e.key <= '9') {
            enterPin(parseInt(e.key));
        } else if (e.key === 'Backspace' || e.key === 'Delete') {
            clearPin();
        } else if (e.key === 'Escape') {
            closePinModal();
        }
    });

    // Smart Customer Recognition
    vehicleNoInput.addEventListener('blur', () => {
        const vNo = vehicleNoInput.value.trim();
        if (!vNo) return;

        // Find latest job with this vehicle
        const previousJob = jobs.find(j => j.vehicleNo.toLowerCase() === vNo.toLowerCase());
        if (previousJob) {
            if (!customerNameInput.value) customerNameInput.value = previousJob.customerName || '';
            if (!mobileNoInput.value) mobileNoInput.value = previousJob.mobileNo || '';
            if (!vehicleTypeSelect.value) vehicleTypeSelect.value = previousJob.vehicleType || 'Car';
            showToast('⚡ Customer details auto-filled!');
        }
    });

    // Set initial settings values in inputs
    settingsGarageName.value = settings.garageName;
    settingsDefaultGst.value = settings.defaultGst;
    settingsMobileNo.value = settings.mobile;
    document.getElementById('settings-upi').value = settings.upi;
    document.getElementById('settings-lang').value = settings.lang;

    // --- History Management for Mobile Back Button ---
    window.addEventListener('popstate', (e) => {
        if (e.state && e.state.view) {
            showView(e.state.view, false);
        } else {
            showView('dashboard', false);
        }
    });

    // Handle initial hash or default to dashboard
    const initialView = window.location.hash.replace('#', '') || 'dashboard';
    const validViews = ['dashboard', 'inventory', 'expenses', 'customers', 'form', 'settings'];
    const confirmedView = validViews.includes(initialView) ? initialView : 'dashboard';

    // Seed initial state
    history.replaceState({ view: confirmedView }, '', '#' + confirmedView);
    if (confirmedView !== 'dashboard') {
        showView(confirmedView, false);
    }
}

function applyLanguage(lang) {
    const t = translations[lang] || translations.en;

    // Header & Navigation
    document.getElementById('dashboard-nav-btn').innerHTML = `<i class="fas fa-tools"></i> ${t.dashboard}`;
    document.getElementById('more-btn').innerHTML = `<i class="fas fa-ellipsis-v"></i> ${t.more || 'More'}`;

    document.getElementById('ai-nav-btn').innerHTML = `<i class="fas fa-robot"></i> AI`;
    document.getElementById('reports-nav-btn').innerHTML = `<i class="fas fa-chart-line"></i> ${t.reports || 'Reports'}`;
    document.getElementById('inv-nav-btn').innerHTML = `<i class="fas fa-boxes"></i> ${t.inventory}`;
    document.getElementById('exp-nav-btn').innerHTML = `<i class="fas fa-receipt"></i> ${t.expenses}`;
    document.getElementById('cust-nav-btn').innerHTML = `<i class="fas fa-users"></i> ${t.customers || 'Customers'}`;

    document.getElementById('add-job-btn').innerHTML = `<i class="fas fa-plus"></i> ${t.newJob}`;

    // Dashboard
    const dashboardHeader = dashboard.querySelector('.view-header');
    if (dashboardHeader) {
        dashboardHeader.querySelector('.view-label').textContent = t.dashboard;
        dashboardHeader.querySelector('.view-title').textContent = t.recentJobs;
    }

    // Dashboard Stats
    const statsViews = document.querySelectorAll('.stats-grid .view-label');
    if (statsViews.length >= 4) {
        statsViews[0].textContent = t.totalJobs;
        statsViews[1].textContent = t.revenue;
        statsViews[2].textContent = t.shopExpenses;
        statsViews[3].textContent = t.profit;
    }

    // Save choice
    localStorage.setItem('lang', lang);
}

function showView(view, pushState = true) {
    const invView = document.getElementById('inventory-view');
    const expView = document.getElementById('expenses-view');
    const custView = document.getElementById('customers-view');
    const reportsViewEl = document.getElementById('reports-view');

    // Hide all views
    [dashboard, jobFormView, settingsView, invView, expView, custView, reportsViewEl].forEach(v => {
        if (v) v.classList.add('hidden');
    });

    // Handle History
    if (pushState) {
        history.pushState({ view }, '', '#' + view);
    }

    // Update Bottom Nav Active State
    document.querySelectorAll('.mobile-nav .nav-item').forEach(el => el.classList.remove('active'));
    if (view === 'dashboard') document.querySelector('.mobile-nav .nav-item:nth-child(1)')?.classList.add('active');
    if (view === 'form') document.querySelector('.mobile-nav .nav-item:nth-child(2)')?.classList.add('active');

    if (view === 'dashboard') {
        dashboard.classList.remove('hidden');
        resetForm();
    } else if (view === 'inventory') {
        if (invView) invView.classList.remove('hidden');
    } else if (view === 'expenses') {
        if (expView) expView.classList.remove('hidden');
    } else if (view === 'customers') {
        if (custView) {
            custView.classList.remove('hidden');
            renderCustomers();
        }
    } else if (view === 'form') {
        jobFormView.classList.remove('hidden');
        if (partsContainer.children.length === 0) addPartRow();
        if (!currentJobId) {
            heroTitle.textContent = "New Job Entry";
            vehicleNoPill.textContent = "Enter Vehicle Number";
            gstRateInput.value = settings.defaultGst;
            deliveryDateInput.value = new Date().toISOString().split('T')[0];
        }
    } else if (view === 'settings') {
        settingsView.classList.remove('hidden');
    } else if (view === 'reports') {
        if (settings.staffMode) {
            showToast('🔒 Access Denied in Staff Mode', true);
            showView('dashboard');
            return;
        }
        if (reportsView) {
            reportsView.classList.remove('hidden');
            populateReportFilters();
            renderReports();
        }
    }
}

const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
};

function addPartRow(name = '', qty = 1, unitPrice = '') {
    const rowId = 'part-' + Date.now();
    const div = document.createElement('div');
    div.className = 'part-row-v2';
    div.id = rowId;
    div.style.marginBottom = '2rem';
    div.style.paddingBottom = '2rem';
    div.style.borderBottom = '1px solid #f3f4f6';

    div.innerHTML = `
        <div style="display: grid; grid-template-columns: 1fr 120px 180px 40px; gap: 1.5rem; align-items: end;">
            <div class="form-group" style="margin:0;">
                <label style="font-size: 0.8125rem; font-weight: 600; color: #64748b;">Work / Part Name</label>
                <input type="text" placeholder="e.g. Piston Boring / Head Facing" class="part-name" value="${name}" list="inv-list-${rowId}" required>
                <datalist id="inv-list-${rowId}">
                    ${inventory.map(i => `<option value="${i.name}">${i.name} (₹${i.price})</option>`).join('')}
                </datalist>
            </div>
            <div class="form-group" style="margin:0;">
                <label style="font-size: 0.8125rem; font-weight: 600; color: #64748b;">Qty</label>
                <input type="number" class="part-qty" value="${qty}" min="1" required>
            </div>
            <div class="form-group" style="margin:0;">
                <label style="font-size: 0.8125rem; font-weight: 600; color: #64748b;">Unit price (₹)</label>
                <input type="number" placeholder="0" class="part-unit-price" value="${unitPrice}" min="0" required>
            </div>
            <button type="button" class="btn-ghost-red" onclick="removePartRow('${rowId}')" style="margin-bottom: 0.5rem;"><i class="fas fa-trash-alt"></i></button>
        </div>
        <div style="text-align: right; margin-top: 0.75rem; font-size: 0.875rem; color: #64748b;">
            Line total: <span class="line-total-val" style="font-weight: 700; color: var(--text-primary);">₹0.00</span>
        </div>
    `;
    partsContainer.appendChild(div);

    // Auto-fill price logic
    const nameInput = div.querySelector('.part-name');
    nameInput.addEventListener('change', (e) => {
        const item = inventory.find(i => i.name === e.target.value);
        if (item) {
            div.querySelector('.part-unit-price').value = item.price;
            calculateTotals();
        }
    });

    div.querySelectorAll('input').forEach(input => input.addEventListener('input', calculateTotals));
    calculateTotals();
}

window.removePartRow = function (id) {
    const row = document.getElementById(id);
    if (row) { row.remove(); calculateTotals(); }
};

function calculateTotals() {
    let partsSum = 0;
    document.querySelectorAll('.part-row-v2').forEach(row => {
        const qty = parseFloat(row.querySelector('.part-qty').value) || 0;
        const unitPrice = parseFloat(row.querySelector('.part-unit-price').value) || 0;
        const lineTotal = qty * unitPrice;
        partsSum += lineTotal;
        row.querySelector('.line-total-val').textContent = `₹${lineTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
    });

    document.getElementById('current-parts-subtotal').textContent = `₹${partsSum.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;

    const sc = parseFloat(serviceChargeInput.value) || 0;
    const lc = parseFloat(labourChargeInput.value) || 0;
    const subtotal = partsSum + sc + lc;

    const rate = parseFloat(gstRateInput.value) || 0;
    let gst = 0;
    if (gstToggle.checked) {
        gst = subtotal * (rate / 100);
        gstPill.classList.remove('hidden');
        gstPill.textContent = `GST ${rate}% enabled`;
    } else {
        gstPill.classList.add('hidden');
    }

    const total = subtotal + gst;

    // Update Pills
    vehicleNoPill.textContent = `${vehicleNoInput.value || '...'} | ${customerNameInput.value || 'New Customer'}`;
    vehicleIconPill.textContent = getVehicleIcon(vehicleTypeSelect.value);
    pillTotal.textContent = `₹${total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
    if (currentJobId) heroTitle.textContent = `Vehicle ${vehicleNoInput.value || '...'}`;
    else if (customerNameInput.value) heroTitle.textContent = customerNameInput.value;

    // Update Sidebar Summary
    sumPartsTotal.textContent = `₹${partsSum.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
    sumServiceCharge.textContent = `₹${sc.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
    sumLabourCharge.textContent = `₹${lc.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
    sumSubtotal.textContent = `₹${subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
    sumGstLabel.textContent = `GST (${rate.toFixed(2)}%)`;
    sumGst.textContent = `₹${gst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
    sumTotal.textContent = `₹${total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;

    updateUPIQR(total);

    return { subtotal, gst, total, rate, partsSum };
}

function updateUPIQR(amount) {
    const qrSection = document.getElementById('job-qr-section');
    const qrImg = document.getElementById('upi-qr-img');
    const display = document.getElementById('upi-id-display');

    if (!settings.upi) {
        qrSection.classList.add('hidden');
        return;
    }

    // Show section if UPI exists, even if amount is 0 (shows placeholder QR or just ID)
    qrSection.classList.remove('hidden');
    display.textContent = settings.upi;

    const displayAmount = amount > 0 ? amount : 0;

    // UPI URI format: upi://pay?pa=address&pn=name&am=amount&cu=INR
    const upiUri = `upi://pay?pa=${settings.upi}&pn=${encodeURIComponent(settings.garageName)}&am=${displayAmount.toFixed(2)}&cu=INR`;
    qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiUri)}`;
}

async function handleFormSubmit(e) {
    e.preventDefault();
    const { subtotal, gst, total, rate, partsSum } = calculateTotals();

    const parts = [];
    document.querySelectorAll('.part-row-v2').forEach(row => {
        parts.push({
            name: row.querySelector('.part-name').value,
            qty: parseFloat(row.querySelector('.part-qty').value) || 0,
            unitPrice: parseFloat(row.querySelector('.part-unit-price').value) || 0
        });
    });

    const jobData = {
        date: currentJobId ? jobs.find(j => j.id === currentJobId).date : new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        customerName: customerNameInput.value,
        mobileNo: mobileNoInput.value,
        deliveryDate: deliveryDateInput.value,
        vehicleType: vehicleTypeSelect.value,
        vehicleNo: vehicleNoInput.value,
        notes: jobNotes.value,
        parts,
        partsSum,
        serviceCharge: parseFloat(serviceChargeInput.value) || 0,
        labourCharge: parseFloat(labourChargeInput.value) || 0,
        includeGst: gstToggle.checked,
        gstRate: rate,
        subtotal,
        gst,
        total,
        status: jobStatusSelect.value,
        paymentStatus: paymentStatusSelect ? paymentStatusSelect.value : 'Pending',
        paymentMethod: paymentMethodSelect.value,
        technician: technicianInput.value,
        onlinePaymentReceived: paymentReceived,
        onlinePaymentTimestamp: paymentTimestamp ? paymentTimestamp.toISOString() : null
    };

    try {
        if (currentJobId) {
            await db.collection("jobs").doc(currentJobId).set(jobData);
            showToast('✅ Job Updated Successfully');
        } else {
            const docRef = await db.collection("jobs").add(jobData);
            currentJobId = docRef.id;
            showToast('✅ Job Saved Successfully');
        }
    } catch (error) {
        showToast("❌ Error saving to cloud", true);
    }
}

async function deleteJob() {
    if (!currentJobId) return;

    // First confirm intention
    if (confirm("Are you sure you want to delete this job card?")) {
        // Then require PIN
        protectAction(async () => {
            try {
                await db.collection("jobs").doc(currentJobId).delete();
                logSecurityEvent('JOB_DELETE', `Deleted job ${currentJobId}`);
                showToast("🗑️ Job Deleted");
                showView('dashboard');
            } catch (e) {
                showToast("Error deleting", true);
            }
        });
    }
}

function resetForm() {
    jobForm.reset();
    partsContainer.innerHTML = '';
    currentJobId = null;
    calculateTotals();
}

function renderJobs() {
    const filtered = jobs.filter(j => j.vehicleNo.toLowerCase().includes(searchQuery));

    if (filtered.length === 0) {
        jobsList.innerHTML = `<div style="text-align: center; color: var(--text-secondary); padding: 5rem 0; grid-column: 1/-1;">No jobs found</div>`;
        return;
    }

    jobsList.innerHTML = filtered.map(job => {
        const statusColor = {
            'Received': '#3b82f6',
            'Machining': '#f59e0b',
            'Ready': '#10b981',
            'Delivered': '#64748b'
        }[job.status] || '#64748b';

        return `
        <div class="job-card" onclick="editJob('${job.id}')" style="border-left: 4px solid ${statusColor};">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem;">
                <h4 style="font-size: 1.1rem; letter-spacing: 0.5px;">${job.vehicleNo || 'Unknown'}</h4>
                <div class="logo-circle" style="width: 28px; height: 28px; font-size: 0.9rem; background: ${statusColor}15; color: ${statusColor}; border:none;">
                    ${getVehicleIcon(job.vehicleType)}
                </div>
            </div>
            
            <div style="margin-bottom: 1.25rem;">
                <div style="font-size: 0.9375rem; font-weight: 600; color: var(--text-primary);">${job.customerName || 'No Name'}</div>
                <div style="font-size: 0.75rem; color: var(--text-secondary);">${job.mobileNo || ''}</div>
            </div>

            <div style="display: flex; justify-content: space-between; align-items: center; padding-top: 0.75rem; border-top: 1px solid var(--border);">
                <div style="font-size: 0.8125rem; font-weight: 700; color: ${statusColor}; text-transform: uppercase; letter-spacing: 1px;">
                    ${job.status || 'Received'}
                </div>
                <div style="font-size: 1.125rem; font-weight: 900; color: var(--accent-teal);">₹${job.total.toLocaleString()}</div>
            </div>
        </div>
        `;
    }).join('');
}

function getVehicleIcon(type) {
    const icons = { 'Bike': '<i class="fas fa-motorcycle"></i>', 'Car': '<i class="fas fa-car"></i>', 'Truck': '<i class="fas fa-truck-moving"></i>' };
    return icons[type] || '<i class="fas fa-tools"></i>';
}

function updateStats() {
    const totalJobsEl = document.getElementById('total-jobs-count');
    const revenueEl = document.getElementById('total-revenue');
    const expensesEl = document.getElementById('total-expenses');
    const profitEl = document.getElementById('net-profit');

    const totalJobs = jobs.length;
    const revenue = jobs.reduce((sum, job) => sum + job.total, 0);
    const totalExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0);
    const profit = revenue - totalExpenses;

    animateValue(totalJobsEl, 0, totalJobs, 1000);
    animateValue(revenueEl, 0, revenue, 1000, '₹');
    animateValue(expensesEl, 0, totalExpenses, 1000, '₹');
    animateValue(profitEl, 0, profit, 1000, '₹');

    profitEl.style.color = profit >= 0 ? 'var(--accent-teal)' : 'var(--accent-red)';

    // Add sparklines to stat cards
    addSparklines();

    // Add success animation to stats
    document.querySelectorAll('.stats-grid .card').forEach(card => {
        card.classList.add('success-pop');
        setTimeout(() => card.classList.remove('success-pop'), 500);
    });
}

function animateValue(obj, start, end, duration, prefix = '') {
    if (!obj) return;
    let startTimestamp = null;
    const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
        const val = Math.floor(progress * (end - start) + start);
        obj.innerHTML = prefix + val.toLocaleString('en-IN');
        if (progress < 1) {
            window.requestAnimationFrame(step);
        } else {
            obj.innerHTML = prefix + end.toLocaleString('en-IN');
        }
    };
    window.requestAnimationFrame(step);
}

// Skeleton Loaders
function showSkeletonLoaders() {
    const jobsList = document.getElementById('jobs-list');

    // Jobs skeletons only - don't touch stats grid as it's static HTML
    if (jobsList) {
        jobsList.innerHTML = `
            <div class="card skeleton skeleton-card"></div>
            <div class="card skeleton skeleton-card"></div>
            <div class="card skeleton skeleton-card"></div>
            <div class="card skeleton skeleton-card"></div>
        `;
    }
}

function hideSkeletonLoaders() {
    // Add fade-in class to stats and jobs when they render
    setTimeout(() => {
        document.querySelectorAll('.stats-grid .card, .job-card').forEach(el => {
            el.classList.add('fade-in');
        });
    }, 100);
}

// Add sparklines to stat cards
function addSparklines() {
    const statsCards = document.querySelectorAll('.stats-grid .card-body');

    if (statsCards.length < 4 || jobs.length === 0) return;

    // Get last 7 days of data
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        last7Days.push(date.toISOString().split('T')[0]);
    }

    // Calculate daily totals
    const dailyJobs = last7Days.map(date =>
        jobs.filter(j => j.date && j.date.startsWith(date)).length
    );

    const dailyRevenue = last7Days.map(date =>
        jobs.filter(j => j.date && j.date.startsWith(date))
            .reduce((sum, j) => sum + j.total, 0)
    );

    const dailyExpenses = last7Days.map(date =>
        expenses.filter(e => e.date && e.date.startsWith(date))
            .reduce((sum, e) => sum + e.amount, 0)
    );

    const dailyProfit = dailyRevenue.map((rev, i) => rev - dailyExpenses[i]);

    // Create sparklines
    createSparkline(statsCards[0], dailyJobs, '#3b82f6');
    createSparkline(statsCards[1], dailyRevenue, '#06b6d4');
    createSparkline(statsCards[2], dailyExpenses, '#f43f5e');
    createSparkline(statsCards[3], dailyProfit, '#a855f7');
}

function createSparkline(container, data, color) {
    // Remove existing sparkline
    const existing = container.querySelector('.sparkline');
    if (existing) existing.remove();

    if (data.length === 0 || data.every(v => v === 0)) return;

    const canvas = document.createElement('canvas');
    canvas.className = 'sparkline';
    canvas.width = 200;
    canvas.height = 40;
    container.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    const max = Math.max(...data, 1);
    const min = Math.min(...data, 0);
    const range = max - min || 1;

    // Draw line
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    data.forEach((value, index) => {
        const x = (index / (data.length - 1)) * canvas.width;
        const y = canvas.height - ((value - min) / range) * canvas.height;
        if (index === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Draw gradient fill
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, color + '40');
    gradient.addColorStop(1, color + '00');

    ctx.lineTo(canvas.width, canvas.height);
    ctx.lineTo(0, canvas.height);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();
}

window.editJob = function (id) {
    const job = jobs.find(j => j.id === id);
    if (!job) return;

    currentJobId = job.id;
    customerNameInput.value = job.customerName || '';
    mobileNoInput.value = job.mobileNo || '';
    deliveryDateInput.value = job.deliveryDate || (job.date ? job.date.split('T')[0] : '');
    vehicleTypeSelect.value = job.vehicleType;
    vehicleNoInput.value = job.vehicleNo;
    jobNotes.value = job.notes || '';
    serviceChargeInput.value = job.serviceCharge;
    labourChargeInput.value = job.labourCharge;
    gstToggle.checked = job.includeGst;
    gstRateInput.value = job.gstRate || 12;
    jobStatusSelect.value = job.status || 'Received';
    if (paymentStatusSelect) paymentStatusSelect.value = job.paymentStatus || 'Pending';
    paymentMethodSelect.value = job.paymentMethod || 'Cash';
    technicianInput.value = job.technician || '';



    partsContainer.innerHTML = '';
    job.parts.forEach(part => addPartRow(part.name, part.qty || 1, part.unitPrice || part.price || 0));

    showView('form');
    calculateTotals();

    // Restore payment status
    paymentReceived = job.onlinePaymentReceived || false;
    paymentTimestamp = job.onlinePaymentTimestamp ? new Date(job.onlinePaymentTimestamp) : null;

    const toggle = document.getElementById('payment-status-toggle');
    const timestampDiv = document.getElementById('payment-timestamp');
    const timeSpan = document.getElementById('payment-time');

    if (paymentReceived) {
        toggle.style.background = '#10b981';
        toggle.innerHTML = '<i class="fas fa-check-circle"></i> Received';
        timestampDiv.style.display = 'block';
        timeSpan.textContent = `Received at ${paymentTimestamp.toLocaleString('en-IN', {
            dateStyle: 'short',
            timeStyle: 'short'
        })}`;
    } else {
        toggle.style.background = '#f43f5e';
        toggle.innerHTML = '<i class="fas fa-times-circle"></i> Not Received';
        timestampDiv.style.display = 'none';
    }
};

function generatePDF() {
    const job = jobs.find(j => j.id === currentJobId);
    if (!job) return;
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    // Header - Use Settings
    doc.setFontSize(22);
    doc.text(settings.garageName.toUpperCase(), 105, 20, { align: "center" });
    doc.setFontSize(10);
    doc.text(`Contact: ${settings.mobile}`, 105, 26, { align: "center" });
    doc.line(20, 30, 190, 30);

    // Job Info
    doc.setFontSize(11);
    doc.text(`Customer: ${job.customerName || 'N/A'}`, 20, 40);
    doc.text(`Mobile: ${job.mobileNo || 'N/A'}`, 20, 46);
    doc.text(`Vehicle No: ${job.vehicleNo || 'N/A'}`, 140, 40);
    doc.text(`In Date: ${formatDate(job.date)}`, 140, 46);
    doc.text(`Delivery Date: ${formatDate(job.deliveryDate)}`, 140, 52);

    const tableData = job.parts.map(p => [p.name, p.qty || 1, `Rs. ${(p.unitPrice || p.price || 0).toFixed(2)}`, `Rs. ${((p.qty || 1) * (p.unitPrice || p.price || 0)).toFixed(2)}`]);
    tableData.push(['Service Charge', '-', '-', `Rs. ${job.serviceCharge.toFixed(2)}`]);
    tableData.push(['Labour Charge', '-', '-', `Rs. ${job.labourCharge.toFixed(2)}`]);

    doc.autoTable({
        startY: 60,
        head: [['Description', 'Qty', 'Unit Price', 'Total']],
        body: tableData,
        theme: 'striped',
        headStyles: { fillColor: [13, 148, 136] }
    });

    const finalY = doc.lastAutoTable.finalY + 10;
    doc.setFontSize(10);
    doc.text(`Subtotal: Rs. ${job.subtotal.toFixed(2)}`, 140, finalY);
    doc.text(`GST (${job.gstRate}%): Rs. ${job.gst.toFixed(2)}`, 140, finalY + 7);
    doc.setFontSize(14);
    doc.text(`TOTAL: Rs. ${job.total.toFixed(2)}`, 140, finalY + 16);

    doc.save(`Invoice_${job.vehicleNo || 'Job'}.pdf`);
}

function showToast(message, isError = false) {
    toastEl.textContent = message;
    toastEl.classList.remove('hidden', 'error', 'success-pop');
    if (isError) toastEl.classList.add('error');

    // Add success animation
    setTimeout(() => toastEl.classList.add('success-pop'), 10);

    setTimeout(() => toastEl.classList.add('hidden'), 3000);
}

init();

function renderInventory() {
    const list = document.getElementById('inventory-list');
    list.innerHTML = inventory.map(item => `
        <div class="inv-item">
            <div>
                <div style="font-weight:600;">${item.name}</div>
                <div style="color:var(--text-secondary); font-size:0.875rem;">₹${item.price.toFixed(2)}</div>
            </div>
            <button class="btn-ghost-red" onclick="deleteInventoryItem('${item.id}')"><i class="fas fa-trash-alt"></i></button>
        </div>
    `).join('');
}

async function deleteInventoryItem(id) {
    if (confirm('Delete this item?')) {
        await db.collection('inventory').doc(id).delete();
    }
}

function renderCharts() {
    const ctx1 = document.getElementById('revenueChart');
    const ctx2 = document.getElementById('vehicleChart');

    if (charts.revenue) charts.revenue.destroy();
    if (charts.vehicle) charts.vehicle.destroy();

    // Premium Industrial Gradients
    const gradient = ctx1.getContext('2d').createLinearGradient(0, 0, 0, 400);
    gradient.addColorStop(0, 'rgba(20, 184, 166, 0.4)');
    gradient.addColorStop(1, 'rgba(20, 184, 166, 0.02)');

    const months = {};
    jobs.forEach(j => {
        const d = new Date(j.date);
        const key = `${d.toLocaleString('default', { month: 'short' })} ${d.getFullYear()}`;
        months[key] = (months[key] || 0) + j.total;
    });

    charts.revenue = new Chart(ctx1, {
        type: 'line', // Changed to Line for Elite "Pulse" look
        data: {
            labels: Object.keys(months),
            datasets: [{
                label: 'Revenue (₹)',
                data: Object.values(months),
                backgroundColor: gradient,
                borderColor: '#14b8a6',
                borderWidth: 4,
                fill: true,
                tension: 0.4,
                pointBackgroundColor: '#14b8a6',
                pointBorderColor: '#fff',
                pointHoverRadius: 8
            }]
        },
        options: {
            responsive: true,
            plugins: { legend: { display: false } },
            scales: {
                y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.05)' } },
                x: { grid: { display: false } }
            }
        }
    });

    const types = {};
    jobs.forEach(j => {
        types[j.vehicleType] = (types[j.vehicleType] || 0) + 1;
    });

    charts.vehicle = new Chart(ctx2, {
        type: 'doughnut',
        data: {
            labels: Object.keys(types),
            datasets: [{
                data: Object.values(types),
                backgroundColor: ['#14b8a6', '#0f766e', '#0d9488', '#0f172a'],
                borderWidth: 0,
                hoverOffset: 15
            }]
        },
        options: {
            plugins: {
                legend: { position: 'bottom', labels: { color: '#64748b', usePointStyle: true } }
            },
            cutout: '75%'
        }
    });
}

function renderExpenses() {
    const list = document.getElementById('expenses-list');
    list.innerHTML = expenses.map(exp => `
        <div class="inv-item">
            <div>
                <div style="font-weight:600;">${exp.name} <span class="badge" style="background:#f3f4f6; font-size: 0.65rem;">${exp.category}</span></div>
                <div style="color:var(--text-secondary); font-size:0.875rem;">₹${exp.amount.toLocaleString()} - ${formatDate(exp.date)}</div>
            </div>
            <button class="btn-ghost-red" onclick="deleteExpense('${exp.id}')"><i class="fas fa-trash-alt"></i></button>
        </div>
    `).join('');
}

async function deleteExpense(id) {
    if (confirm('Delete this expense?')) {
        await db.collection('expenses').doc(id).delete();
    }
}

function renderCustomers() {
    const list = document.getElementById('customers-list');
    const customerMap = {};

    jobs.forEach(j => {
        const key = j.mobileNo || j.customerName;
        if (!key) return;
        if (!customerMap[key]) {
            customerMap[key] = {
                name: j.customerName,
                mobile: j.mobileNo,
                totalSpent: 0,
                lastJobDate: j.date,
                vehicleNo: j.vehicleNo
            };
        }
        customerMap[key].totalSpent += j.total;
        if (new Date(j.date) > new Date(customerMap[key].lastJobDate)) {
            customerMap[key].lastJobDate = j.date;
            customerMap[key].vehicleNo = j.vehicleNo;
        }
    });

    const uniqueCustomers = Object.values(customerMap).sort((a, b) => b.totalSpent - a.totalSpent);

    list.innerHTML = uniqueCustomers.map(c => `
        <div class="inv-item">
            <div>
                <div style="font-weight:700; font-size: 1.1rem;">${c.name || 'Unknown'}</div>
                <div style="color:var(--text-soft); font-size:0.875rem;">
                   <i class="fas fa-phone"></i> ${c.mobile || 'N/A'} | Last: ${c.vehicleNo} (${formatDate(c.lastJobDate)})
                </div>
                <div style="color:var(--accent-teal); font-weight: 800; margin-top: 0.25rem;">Total Spent: ₹${c.totalSpent.toLocaleString()}</div>
            </div>
            <button class="btn btn-outline-primary" style="border-radius: 0.5rem;" onclick="sendServiceReminder('${c.mobile}', '${c.name}', '${c.vehicleNo}')">
                <i class="fab fa-whatsapp"></i> Reminder
            </button>
        </div>
    `).join('');
}

window.sendServiceReminder = function (mobile, name, vehicle) {
    if (!mobile) return showToast("No mobile number for this customer", true);
    const text = `*Service Reminder from ${settings.garageName}*%0A%0A` +
        `Hi ${name},%0A%0A` +
        `It has been some time since your vehicle *${vehicle}* was last serviced. %0A%0A` +
        `Regular maintenance ensures safety and performance. Shall we book a slot for you this week?`;

    window.open(`https://wa.me/${mobile.replace(/\s+/g, '')}?text=${text}`, '_blank');
};

function shareOnWhatsApp() {
    if (!currentJobId) return;
    const job = jobs.find(j => j.id === currentJobId);
    if (!job) return;

    // 1. Generate PDF first so the user has it
    generatePDF();
    showToast('📄 Invoice downloaded! Please attach it to the WhatsApp message.');

    // 2. Wait a moment for download to start, then open WhatsApp
    setTimeout(() => {
        const text = `*Invoice from ${settings.garageName}*%0A%0A` +
            `Hello ${job.customerName},%0A%0A` +
            `Here is the invoice for your vehicle ${job.vehicleNo} (${job.vehicleType}).%0A%0A` +
            `Total Amount: *₹${job.total.toFixed(2)}*%0A%0A` +
            `Please find the attached invoice PDF.`;

        window.open(`https://wa.me/${job.mobileNo.replace(/\s+/g, '')}?text=${text}`, '_blank');
    }, 1000);
}

// --- AI & Voice Assistance Features ---

// 1. Initialize Voice
function initVoice() {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        recognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = 'en-IN'; // Indian English for better recognition

        recognition.onstart = () => {
            isListening = true;
            updateMicUI(true);
        };

        recognition.onend = () => {
            isListening = false;
            updateMicUI(false);
        };

        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            handleVoiceResult(transcript);
        };

        console.log("Voice Engine Ready");
    } else {
        console.log("Voice not supported");
        document.getElementById('ai-mic-btn').style.display = 'none';
        document.getElementById('notes-mic-btn').style.display = 'none';
    }
}

function toggleVoice(target) {
    if (!recognition) return showToast('Voice not supported in this browser', true);

    if (isListening) {
        recognition.stop();
        return;
    }

    listeningFor = target; // 'chat' or 'notes'

    // Set Language
    let lang = 'en-IN';
    const aiSel = document.getElementById('ai-lang');
    const noteSel = document.getElementById('notes-lang');

    if (target === 'chat' && aiSel) lang = aiSel.value;
    if (target === 'notes' && noteSel) lang = noteSel.value;

    recognition.lang = lang;
    recognition.start();
}

function updateMicUI(active) {
    const aiMic = document.getElementById('ai-mic-btn');
    const notesMic = document.getElementById('notes-mic-btn');

    // Reset classes
    aiMic.classList.remove('listening');
    notesMic.classList.remove('listening');

    if (active) {
        if (listeningFor === 'chat') aiMic.classList.add('listening');
        if (listeningFor === 'notes') notesMic.classList.add('listening');
    }
}

async function handleVoiceResult(text) {
    // Check if we need to translate
    let finalText = text;
    let isTranslated = false;

    // If language was not English, translate it
    if (recognition.lang !== 'en-IN') {
        showToast('Translating: ' + text + '...');
        finalText = await translateToEnglish(text, recognition.lang.split('-')[0]);
        isTranslated = true;
    }

    if (listeningFor === 'chat') {
        document.getElementById('ai-input').value = finalText;
        handleAIChat(); // Auto-send
    } else if (listeningFor === 'notes') {
        const notes = document.getElementById('jobNotes');
        const current = notes.value;
        notes.value = current ? current + '. ' + finalText : finalText;
        showToast(isTranslated ? 'Translated & Added!' : 'Typed: ' + finalText);
    }
}

async function translateToEnglish(text, sourceLang) {
    try {
        const res = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${sourceLang}|en`);
        const data = await res.json();
        if (data && data.responseData) {
            return data.responseData.translatedText;
        }
    } catch (e) {
        console.error("Translation fail", e);
    }
    return text; // Fallback to original
}

// 2. AI Assistant Logic
window.toggleAssistant = function () {
    const modal = document.getElementById('ai-modal');
    modal.classList.toggle('hidden');
    if (!modal.classList.contains('hidden')) {
        document.getElementById('ai-input').focus();
    }
};

document.getElementById('ai-send-btn').addEventListener('click', handleAIChat);
document.getElementById('ai-input').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleAIChat();
});

document.getElementById('ai-mic-btn').addEventListener('click', () => toggleVoice('chat'));
document.getElementById('notes-mic-btn').addEventListener('click', () => toggleVoice('notes'));

function handleAIChat() {
    const input = document.getElementById('ai-input');
    const text = input.value.trim();
    if (!text) return;

    addChatMessage(text, 'user');
    input.value = '';

    // Simulate thinking delay
    setTimeout(() => {
        const response = generateAIResponse(text.toLowerCase());
        addChatMessage(response, 'bot');
    }, 600);
}

function addChatMessage(text, type) {
    const area = document.getElementById('ai-chat-area');
    const div = document.createElement('div');
    div.className = `message ${type}-message`;
    div.innerHTML = text.replace(/\n/g, '<br>'); // Simple formatting
    area.appendChild(div);
    area.scrollTop = area.scrollHeight;
}

function generateAIResponse(query) {
    // 1. Revenue Queries
    if (query.includes('revenue') || query.includes('earn') || query.includes('total') || query.includes('money')) {
        if (settings.staffMode) {
            return "🔒 <b>Access Denied:</b> Financial data is hidden in Staff Mode.";
        }
        const total = jobs.reduce((sum, j) => sum + j.total, 0);
        const thisMonth = jobs.filter(j => {
            const d = new Date(j.date);
            const now = new Date();
            return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
        }).reduce((sum, j) => sum + j.total, 0);

        return `<i class="fas fa-money-bill-wave"></i> <b>Total Revenue:</b> ₹${total.toLocaleString()}<br><i class="fas fa-calendar-alt"></i> <b>This Month:</b> ₹${thisMonth.toLocaleString()}`;
    }

    // 2. Job Counts
    if (query.includes('how many') || query.includes('count') || query.includes('jobs')) {
        const pending = jobs.filter(j => new Date(j.deliveryDate) > new Date()).length;
        return `<i class="fas fa-chart-bar"></i> You have <b>${jobs.length}</b> total jobs.<br><i class="fas fa-clock"></i> <b>${pending}</b> are currently pending delivery.`;
    }

    // 3. Search Specific Vehicle
    if (query.includes('mh') || query.includes('vehicle')) {
        // Extract plausible vehicle number?
        const match = jobs.find(j => query.includes(j.vehicleNo.toLowerCase()));
        if (match) {
            return `Found Vehicle <b>${match.vehicleNo}</b> (${match.vehicleType})<br>Owner: ${match.customerName}<br>Last Bill: ₹${match.total}`;
        }
        return "I couldn't find a specific vehicle matching that description in recent jobs.";
    }

    // 4. Inventory
    if (query.includes('stock') || query.includes('part') || query.includes('inventory')) {
        const lowStock = inventory.slice(0, 5).map(i => `• ${i.name} (₹${i.price})`).join('<br>');
        return `<i class="fas fa-boxes"></i> <b>Inventory Snapshot:</b><br>${lowStock}<br>...and ${Math.max(0, inventory.length - 5)} more items.`;
    }

    if (settings.staffMode) {
        return "🔒 Access Denied in Staff Mode. Please ask the owner.";
    }

    // 5. Unpaid / Pending Payments
    if (query.includes('unpaid') || query.includes('pending payment') || query.includes('due')) {
        const unpaid = jobs.filter(j => j.paymentStatus !== 'Paid');
        const list = unpaid.slice(0, 3).map(j => `• ${j.vehicleNo} (₹${j.total})`).join('<br>');
        return `<i class="fas fa-exclamation-circle"></i> Found <b>${unpaid.length}</b> unpaid jobs.<br>${list}${unpaid.length > 3 ? '<br>...and more.' : ''}`;
    }

    // 6. Profit Analysis
    if (query.includes('profit')) {
        const rev = jobs.reduce((s, j) => s + j.total, 0);
        const exp = expenses.reduce((s, e) => s + e.amount, 0);
        return `<i class="fas fa-seedling"></i> Your net profit is <b>₹${(rev - exp).toLocaleString()}</b>.<br>Revenue: ₹${rev.toLocaleString()}<br>Expenses: ₹${exp.toLocaleString()}`;
    }

    // 7. Best Customer
    if (query.includes('best customer') || query.includes('highest')) {
        const map = {};
        jobs.forEach(j => { map[j.customerName] = (map[j.customerName] || 0) + j.total; });
        const best = Object.entries(map).sort((a, b) => b[1] - a[1])[0];
        if (best) return `<i class="fas fa-crown"></i> Your top customer is <b>${best[0]}</b> with a total spend of ₹${best[1].toLocaleString()}.`;
    }

    // 8. Help / Greetings
    if (query.includes('hi') || query.includes('hello') || query.includes('help')) {
        return "Hello! <i class='fas fa-hand-paper'></i> I can help you check <b>Revenue</b>, calculate <b>Profit</b>, find <b>Unpaid Jobs</b>, or look up <b>Inventory</b>.";
    }

    return "I'm not sure about that yet. Try asking about <b>Revenue</b>, <b>Jobs</b>, or <b>Inventory</b>.";
}

// --- Staff Mode Logic ---
function applyStaffMode() {
    const revenueCard = document.getElementById('total-revenue')?.parentElement;
    const expensesCard = document.getElementById('total-expenses')?.parentElement;
    const profitCard = document.getElementById('net-profit')?.parentElement;
    const chartsContainer = document.querySelector('.charts-container');
    const expensesBtn = document.getElementById('exp-nav-btn');
    const reportsBtn = document.getElementById('reports-nav-btn');
    const staffBtn = document.getElementById('staff-mode-btn');

    const els = [revenueCard, expensesCard, profitCard, chartsContainer, expensesBtn, reportsBtn];

    if (settings.staffMode) {
        els.forEach(el => { if (el) el.classList.add('hidden'); });
        if (staffBtn) staffBtn.innerHTML = '<i class="fas fa-user-lock"></i> Disable Staff Mode';
        showToast('🔒 Staff Mode Active');
    } else {
        els.forEach(el => { if (el) el.classList.remove('hidden'); });
        if (staffBtn) staffBtn.innerHTML = '<i class="fas fa-user-shield"></i> Enable Staff Mode';
    }
}

window.toggleStaffMode = function () {
    if (settings.staffMode) {
        // Disabling requires PIN
        protectAction(() => {
            settings.staffMode = false;
            // Removed persistence: always default to true on reload
            applyStaffMode();
            logSecurityEvent('STAFF_MODE', 'Disabled');
            showToast('🔓 Staff Mode Disabled');
        });
    } else {
        // Enabling is instant
        settings.staffMode = true;
        applyStaffMode();
        logSecurityEvent('STAFF_MODE', 'Enabled');
    }
}

// --- Security Logging ---
// --- Security Logging ---
function logSecurityEvent(action, details) {
    const logs = JSON.parse(localStorage.getItem('securityLogs') || '[]');
    const event = {
        timestamp: new Date().toISOString(),
        action: action,
        details: details
    };
    logs.unshift(event); // Add to beginning
    // Keep only last 50 logs
    if (logs.length > 50) logs.pop();
    localStorage.setItem('securityLogs', JSON.stringify(logs));
    console.log('🔒 Security Event:', action, details);
}

window.viewSecurityLogs = function () {
    const logs = JSON.parse(localStorage.getItem('securityLogs') || '[]');
    const list = document.getElementById('security-logs-list');

    if (logs.length === 0) {
        list.innerHTML = '<div style="text-align: center; color: var(--text-secondary); padding: 2rem;">No security events recorded yet.</div>';
    } else {
        list.innerHTML = logs.map(log => {
            const date = new Date(log.timestamp).toLocaleString();
            let color = 'var(--text-primary)';
            let icon = 'fas fa-info-circle';

            if (log.action.includes('FAILURE')) { color = 'var(--accent-red)'; icon = 'fas fa-exclamation-triangle'; }
            if (log.action.includes('DELETE')) { color = 'var(--accent-red)'; icon = 'fas fa-trash'; }
            if (log.action.includes('STAFF')) { color = 'var(--accent-teal)'; icon = 'fas fa-user-shield'; }
            if (log.action.includes('SETTINGS')) { color = '#3b82f6'; icon = 'fas fa-cog'; }

            return `
            <div style="border-bottom: 1px solid var(--border); padding: 0.75rem 0;">
                <div style="display: flex; justify-content: space-between; margin-bottom: 0.25rem;">
                    <span style="font-weight: 600; color: ${color}; font-size: 0.9rem;">
                        <i class="${icon}" style="margin-right: 0.5rem;"></i>${log.action}
                    </span>
                    <span style="font-size: 0.75rem; color: var(--text-secondary);">${date}</span>
                </div>
                <div style="font-size: 0.85rem; color: var(--text-soft); padding-left: 1.5rem;">
                    ${log.details}
                </div>
            </div>`;
        }).join('');
    }

    document.getElementById('security-logs-modal').classList.remove('hidden');
}

// --- Security PIN Logic ---
window.protectAction = function (callback) {
    const savedPin = localStorage.getItem('securityPin');
    const modal = document.getElementById('security-modal');

    if (!savedPin) {
        // First time setup - Create PIN
        isCreatingPin = true;
        document.getElementById('pin-title').textContent = "Create Security PIN";
        document.getElementById('pin-desc').textContent = "Set a 4-digit PIN to protect your settings.";
    } else {
        // Verify PIN
        isCreatingPin = false;
        document.getElementById('pin-title').textContent = "Security Check";
        document.getElementById('pin-desc').textContent = "Enter your PIN to continue.";
    }

    openPinModal(callback);
}

function openPinModal(callback) {
    pinBuffer = '';
    pinCallback = callback;
    updatePinDots();
    document.getElementById('security-modal').classList.remove('hidden');
}

window.closePinModal = function () {
    document.getElementById('security-modal').classList.add('hidden');
    pinBuffer = '';
}


window.enterPin = function (digit) {
    if (pinBuffer.length < 4) {
        pinBuffer += String(digit);
        updatePinDots();

        if (pinBuffer.length === 4) {
            setTimeout(validatePin, 100);
        }
    }
}

window.clearPin = function () {
    pinBuffer = '';
    updatePinDots();
}

function updatePinDots() {
    const dots = document.querySelectorAll('.pin-dot');
    dots.forEach((dot, index) => {
        if (index < pinBuffer.length) {
            dot.classList.add('filled');
        } else {
            dot.classList.remove('filled', 'error');
        }
    });
}

function validatePin() {
    const savedPin = localStorage.getItem('securityPin');

    if (isCreatingPin) {
        localStorage.setItem('securityPin', pinBuffer);
        showToast('🔐 PIN Created Successfully!');
        logSecurityEvent('PIN_CREATED', 'New security PIN set');
        completePinSuccess();
    } else {
        if (pinBuffer === savedPin) {
            completePinSuccess();
        } else {
            // Error shake
            const dots = document.querySelectorAll('.pin-dot');
            dots.forEach(dot => dot.classList.add('error'));
            showToast('❌ Incorrect PIN', true);
            logSecurityEvent('PIN_FAILURE', 'Incorrect PIN attempt');
            setTimeout(() => {
                window.clearPin();
            }, 500);
        }
    }
}

function completePinSuccess() {
    // Store callback locally before closing modal (which clears global)
    const action = pinCallback;
    closePinModal();

    // Execute callback if valid
    if (typeof action === 'function') {
        action();
    }

    // Reset global
    pinCallback = null;
    isCreatingPin = false; // Reset creation mode
}

// Initialize Voice on Load
// --- Advanced Reports Logic ---

function populateReportFilters() {
    const months = new Set();
    jobs.forEach(j => {
        const d = new Date(j.date);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        months.add(key);
    });

    const sortedMonths = Array.from(months).sort().reverse();
    const currentVal = reportMonthSelect.value;

    // Keep "All Time"
    reportMonthSelect.innerHTML = '<option value="all">All Time</option>';

    sortedMonths.forEach(m => {
        const [year, month] = m.split('-');
        const date = new Date(year, month - 1);
        const name = date.toLocaleString('default', { month: 'long', year: 'numeric' });
        const option = document.createElement('option');
        option.value = m;
        option.textContent = name;
        reportMonthSelect.appendChild(option);
    });

    if (currentVal && Array.from(reportMonthSelect.options).some(o => o.value === currentVal)) {
        reportMonthSelect.value = currentVal;
    }
}

function renderReports() {
    const selectedMonth = reportMonthSelect.value; // e.g. "2024-05" or "all"

    let filteredJobs = jobs;
    let filteredExpenses = expenses;

    if (selectedMonth !== 'all') {
        filteredJobs = jobs.filter(j => j.date.startsWith(selectedMonth));
        filteredExpenses = expenses.filter(e => e.date.startsWith(selectedMonth));
    }

    const revenue = filteredJobs.reduce((sum, j) => sum + j.total, 0);
    const expenseTotal = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);
    const profit = revenue - expenseTotal;

    // Update Stats
    document.getElementById('report-revenue').textContent = `₹${revenue.toLocaleString('en-IN')}`;
    document.getElementById('report-expenses').textContent = `₹${expenseTotal.toLocaleString('en-IN')}`;
    const profitEl = document.getElementById('report-profit');
    profitEl.textContent = `₹${profit.toLocaleString('en-IN')}`;
    profitEl.style.color = profit >= 0 ? '#16a34a' : 'var(--accent-red)';

    // Forecast Logic (Simple Linear Projection based on last 3 months)
    calculateForecast();

    // Technician Performance
    renderTechPerformance(filteredJobs);

    // Comparison Chart
    renderComparisonChart(filteredJobs, filteredExpenses);
}

function calculateForecast() {
    // Get last 3 months revenue
    const monthlyGroups = {};
    jobs.forEach(j => {
        const d = new Date(j.date);
        const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
        monthlyGroups[key] = (monthlyGroups[key] || 0) + j.total;
    });

    const keys = Object.keys(monthlyGroups).sort().reverse().slice(0, 3);
    const values = keys.map(k => monthlyGroups[k]);

    let forecast = 0;
    if (values.length > 0) {
        const avg = values.reduce((a, b) => a + b, 0) / values.length;
        // Simple 5% artificial growth factor combined with average
        forecast = avg * 1.05;
    }

    document.getElementById('report-forecast').textContent = `₹${Math.round(forecast).toLocaleString('en-IN')}`;
}

function renderTechPerformance(filteredJobs) {
    const techData = {};
    filteredJobs.forEach(j => {
        const tech = j.technician || 'Unassigned';
        if (!techData[tech]) techData[tech] = { revenue: 0, jobs: 0 };
        techData[tech].revenue += j.total;
        techData[tech].jobs += 1;
    });

    const ctx = document.getElementById('techPerformanceChart');
    if (charts.techPerf) charts.techPerf.destroy();

    const sortedTechs = Object.entries(techData).sort((a, b) => b[1].revenue - a[1].revenue);

    charts.techPerf = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: sortedTechs.map(t => t[0]),
            datasets: [{
                label: 'Revenue (₹)',
                data: sortedTechs.map(t => t[1].revenue),
                backgroundColor: '#0d9488',
                borderRadius: 8
            }]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            plugins: { legend: { display: false } }
        }
    });

    // Render Summary Table
    const totalRev = filteredJobs.reduce((sum, j) => sum + j.total, 0) || 1;
    const tableBody = document.getElementById('tech-summary-list');
    tableBody.innerHTML = sortedTechs.map(([name, data]) => `
        <tr>
            <td style="font-weight: 600;">${name}</td>
            <td>${data.jobs}</td>
            <td style="color: var(--accent-teal); font-weight: 700;">₹${data.revenue.toLocaleString()}</td>
            <td>₹${Math.round(data.revenue / data.jobs).toLocaleString()}</td>
            <td>
                <div style="display:flex; align-items:center; gap:0.5rem;">
                    <div style="flex-grow:1; height:8px; background:#f1f5f9; border-radius:4px; overflow:hidden;">
                        <div style="width:${(data.revenue / totalRev * 100)}%; height:100%; background:var(--accent-teal);"></div>
                    </div>
                    <span style="font-size:0.75rem; font-weight:700;">${Math.round(data.revenue / totalRev * 100)}%</span>
                </div>
            </td>
        </tr>
    `).join('');
}

function renderComparisonChart(filteredJobs, filteredExpenses) {
    const ctx = document.getElementById('comparisonChart');
    if (charts.compChart) charts.compChart.destroy();

    // We'll show day-wise breakdown for the selected month or month-wise for "All time"
    const isAllTime = reportMonthSelect.value === 'all';
    const labels = [];
    const revData = [];
    const expData = [];

    if (isAllTime) {
        const months = {};
        jobs.forEach(j => {
            const d = new Date(j.date);
            const k = d.toLocaleString('default', { month: 'short' });
            months[k] = (months[k] || 0) + j.total;
        });
        const expMonths = {};
        expenses.forEach(e => {
            const d = new Date(e.date);
            const k = d.toLocaleString('default', { month: 'short' });
            expMonths[k] = (expMonths[k] || 0) + e.amount;
        });

        Object.keys(months).forEach(m => {
            labels.push(m);
            revData.push(months[m]);
            expData.push(expMonths[m] || 0);
        });
    } else {
        // Daily for month
        const daysInMonth = new Date(reportMonthSelect.value.split('-')[0], reportMonthSelect.value.split('-')[1], 0).getDate();
        for (let i = 1; i <= daysInMonth; i++) {
            const dayStr = `${reportMonthSelect.value}-${String(i).padStart(2, '0')}`;
            labels.push(i);
            revData.push(filteredJobs.filter(j => j.date.startsWith(dayStr)).reduce((s, j) => s + j.total, 0));
            expData.push(filteredExpenses.filter(e => e.date.startsWith(dayStr)).reduce((s, e) => s + e.amount, 0));
        }
    }

    charts.compChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels,
            datasets: [
                { label: 'Revenue', data: revData, borderColor: '#0d9488', tension: 0.3, fill: true, backgroundColor: 'rgba(13, 148, 136, 0.1)' },
                { label: 'Expenses', data: expData, borderColor: '#ef4444', tension: 0.3, fill: true, backgroundColor: 'rgba(239, 68, 68, 0.1)' }
            ]
        },
        options: { responsive: true, plugins: { legend: { position: 'bottom' } } }
    });
}

function generatePLReport() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    const selectedMonth = reportMonthSelect.value;
    const monthName = selectedMonth === 'all' ? 'All Time' : new Date(selectedMonth).toLocaleString('default', { month: 'long', year: 'numeric' });

    doc.setFontSize(22);
    doc.setTextColor(13, 148, 136);
    doc.text("P&L Performance Report", 105, 20, { align: "center" });

    doc.setFontSize(12);
    doc.setTextColor(100, 100, 100);
    doc.text(`Workshop: ${settings.garageName}`, 105, 28, { align: "center" });
    doc.text(`Period: ${monthName}`, 105, 34, { align: "center" });
    doc.line(20, 40, 190, 40);

    // Overview Table
    let filteredJobs = jobs;
    let filteredExpenses = expenses;
    if (selectedMonth !== 'all') {
        filteredJobs = jobs.filter(j => j.date.startsWith(selectedMonth));
        filteredExpenses = expenses.filter(e => e.date.startsWith(selectedMonth));
    }

    const rev = filteredJobs.reduce((s, j) => s + j.total, 0);
    const exp = filteredExpenses.reduce((s, e) => s + e.amount, 0);

    doc.autoTable({
        startY: 50,
        head: [['Metric', 'Value']],
        body: [
            ['Total Sales / Revenue', `Rs. ${rev.toLocaleString()}`],
            ['Total Expenses', `Rs. ${exp.toLocaleString()}`],
            ['Net Profit/Loss', `Rs. ${(rev - exp).toLocaleString()}`]
        ],
        theme: 'grid',
        headStyles: { fillColor: [13, 148, 136] }
    });

    // Technician Performance Table
    doc.text("Technician Contribution", 20, doc.lastAutoTable.finalY + 15);
    const techData = {};
    filteredJobs.forEach(j => {
        const t = j.technician || 'Unassigned';
        techData[t] = (techData[t] || 0) + j.total;
    });

    doc.autoTable({
        startY: doc.lastAutoTable.finalY + 20,
        head: [['Technician', 'Revenue Generated']],
        body: Object.entries(techData).map(([name, val]) => [name, `Rs. ${val.toLocaleString()}`]),
        theme: 'striped'
    });

    doc.save(`PL_Report_${monthName.replace(' ', '_')}.pdf`);
    showToast("Report Exported!");
}

initVoice();


// --- Elite Feature Initializer ---
function initEliteFeatures() {
    initCommandPalette();
}

// --- Radial Menu Toggle ---
window.toggleRadialMenu = function () {
    const container = document.querySelector('.radial-nav-container');
    container.classList.toggle('active');
};

// --- Command Palette Logic ---
function initCommandPalette() {
    const palette = document.getElementById('command-palette');
    const input = document.getElementById('palette-input');
    const results = document.getElementById('palette-results');
    if (!palette || !input || !results) return;

    window.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
            e.preventDefault();
            palette.classList.remove('hidden');
            input.focus();
        }
        if (e.key === 'Escape') {
            palette.classList.add('hidden');
        }
    });

    input.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase();
        renderPaletteResults(query);
    });

    palette.addEventListener('click', (e) => {
        if (e.target === palette) palette.classList.add('hidden');
    });
}

function renderPaletteResults(query) {
    const resultsContainer = document.getElementById('palette-results');
    if (!resultsContainer) return;
    resultsContainer.innerHTML = '';

    if (!query) return;

    const commands = [
        { title: 'New Job Entry', action: () => showView('form'), icon: 'fa-plus' },
        { title: 'View Inventory', action: () => showView('inventory'), icon: 'fa-boxes' },
        { title: 'Monthly Reports', action: () => showView('reports'), icon: 'fa-chart-line' },
        { title: 'Expenses Manager', action: () => showView('expenses'), icon: 'fa-wallet' },
        { title: 'Customer Database', action: () => showView('customers'), icon: 'fa-users' },
        { title: 'Toggle Dark Mode', action: () => document.getElementById('dark-mode-toggle').click(), icon: 'fa-moon' }
    ];

    const filtered = commands.filter(c => c.title.toLowerCase().includes(query));

    // Also search jobs by vehicle no
    if (typeof jobs !== 'undefined') {
        jobs.forEach(j => {
            if (j.vehicleNo && j.vehicleNo.toLowerCase().includes(query)) {
                filtered.push({
                    title: `Vehicle: ${j.vehicleNo} (${j.customerName})`,
                    action: () => editJob(j.id),
                    icon: 'fa-motorcycle'
                });
            }
        });
    }

    filtered.forEach(cmd => {
        const div = document.createElement('div');
        div.className = 'palette-item';
        div.innerHTML = `<div><i class="fas ${cmd.icon}" style="margin-right:1rem;"></i>${cmd.title}</div><kbd>Enter</kbd>`;
        div.onclick = () => {
            cmd.action();
            document.getElementById('command-palette').classList.add('hidden');
            document.getElementById('palette-input').value = '';
        };
        resultsContainer.appendChild(div);
    });
}
