import React, { useState, useEffect } from 'react';
import {
    BarChart, Bar, PieChart, Pie, Cell,
    XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import * as LucideIcons from 'lucide-react';

const App = () => {
    const [currentPage, setCurrentPage] = useState('login');
    const [user, setUser] = useState(null);
    const [loginData, setLoginData] = useState({ email: '', password: '' });
    const [formData, setFormData] = useState({
        month: '', year: '', electricity: '', water: '', waste: '',
        employees: '', men: '', women: '', programs: ''
    });

    // --- NEW STATE FOR OCR & FILE ---
    const [selectedFile, setSelectedFile] = useState(null);
    const [ocrResult, setOcrResult] = useState({ status: 'None', electricity: null, message: '' });
    // --------------------------------

    // MODIFIED: Initial data removed so that the dashboard only shows newly entered data.
    const [entries, setEntries] = useState([]);

    // MODIFIED: Default alerts removed, now starts empty to only show submitted alerts.
    const [alerts, setAlerts] = useState([]);

    // NEW STATE: To manage the visibility and content of the custom modal
    const [modalMessage, setModalMessage] = useState(null);

    // 🌟 CORRECTED PATH: Use the exact filename from your public folder screenshot
    const LOGIN_BACKGROUND_IMAGE_URL = '/publicpost-office-bg.jpg'; 

    // useEffect to set the background image CSS variable
    useEffect(() => {
        if (currentPage === 'login') {
            // This sets the CSS variable used by the .login-custom-background class in index.css
            document.documentElement.style.setProperty('--login-bg-url', `url(${LOGIN_BACKGROUND_IMAGE_URL})`);
        } else {
            document.documentElement.style.removeProperty('--login-bg-url');
        }
        return () => {
            document.documentElement.style.removeProperty('--login-bg-url');
        };
    }, [currentPage]); // Re-run effect when currentPage changes

    // --- Custom Alert/Message Box Component ---
    const MessageModal = ({ message, onClose }) => {
        if (!message) return null;

        return (
            <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 p-4">
                <div className="bg-white rounded-xl shadow-2xl p-6 max-w-sm w-full border-t-4 border-orange-500">
                    <p className="font-semibold text-lg mb-4">{message.startsWith("✅") ? "Success" : "Notification"}</p>
                    <p className="text-gray-700 mb-6">{message}</p>
                    <button onClick={onClose} className="w-full bg-orange-600 text-white py-2 rounded-lg font-semibold hover:bg-orange-700 transition">
                        Close
                    </button>
                </div>
            </div>
        );
    };

    // MODIFIED: showMessage now sets the state for the modal
    const showMessage = (message) => {
        console.log(message);
        setModalMessage(message);
    };

    // --- PDF DOWNLOAD FUNCTION ---
    // NOTE: Function retained but button removed from UI as requested
    const handleDownloadPdf = () => {
        // Access window.jsPDF and window.html2canvas directly
        const jsPDF = window.jspdf && window.jspdf.jsPDF;
        const html2canvas = window.html2canvas;

        if (!jsPDF || !html2canvas) {
             showMessage("❌ PDF libraries are still loading or failed to load. Please wait a moment and try again.");
             return;
        }

        const reportElement = document.getElementById('report-table');

        if (reportElement) {
            // FIX: Introduce a small delay to ensure rendering is complete before capture
            setTimeout(() => {
                const doc = new jsPDF();
                
                // Use html2canvas to capture the table content as an image
                html2canvas(reportElement, { scale: 2 }).then((canvas) => {
                    const imgData = canvas.toDataURL('image/png');
                    const imgWidth = 210; // A4 width in mm
                    const pageHeight = 295; // A4 height in mm
                    const imgHeight = canvas.height * imgWidth / canvas.width;
                    let heightLeft = imgHeight;
                    let position = 0;

                    doc.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
                    heightLeft -= pageHeight;

                    while (heightLeft >= 0) {
                        position = heightLeft - imgHeight;
                        doc.addPage();
                        doc.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
                        heightLeft -= pageHeight;
                    }
                    
                    doc.save(`BRSR_Report_${user?.office || 'All'}_${new Date().toLocaleDateString()}.pdf`);
                    showMessage("✅ Report PDF generated successfully! Check your downloads folder.");
                }).catch(error => {
                    showMessage(`❌ An error occurred during image capture: ${error.message}`);
                    console.error("html2canvas error:", error);
                });
            }, 100); // 100ms delay to let libraries and DOM settle
        } else {
            showMessage("❌ Report table not found for PDF generation.");
        }
    };
    // -----------------------------


    // ---------------------- LOGIN -----------------------
    const handleLogin = () => {
        if (loginData.email && loginData.password) {
            const role = loginData.email.includes('admin') ? 'admin' : 'postoffice';

            // Map email IDs to their respective post offices
            const officeMap = {
                'mumbai@indiapost.gov.in': 'Mumbai Central PO',
                'delhi@indiapost.gov.in': 'Delhi Main PO',
                'bangalore@indiapost.gov.in': 'Bangalore PO',
                'chennai@indiapost.gov.in': 'Chennai PO'
            };

            // Default to Mumbai if not found
            const office = role === 'admin' ? 'Admin' : (officeMap[loginData.email.toLowerCase()] || 'Mumbai Central PO');

            setUser({ email: loginData.email, role, office });
            setCurrentPage('dashboard');
            setLoginData({ email: '', password: '' });
        }
    };


    // ---------------------- FILE & OCR HANDLERS -----------------------
    const handleFileChange = (e) => {
        setSelectedFile(e.target.files[0]);
        // Reset OCR result on new file selection
        setOcrResult({ status: 'None', electricity: null, message: '' });
    };

    const handleOcrCheck = () => {
        if (!selectedFile) {
            showMessage("Please select a file first.");
            return;
        }
        if (!formData.electricity) {
            showMessage("Please enter the Electricity reading for comparison.");
            return;
        }
        if (!formData.month || !formData.year) {
            showMessage("Please select the Month and Year for the bill.");
            return;
        }
        if (!user || user.role === 'admin') {
            showMessage("This check is only for Post Office users submitting new data.");
            return;
        }

        // --- SIMULATED OCR PROCESS ---
        setOcrResult({ status: 'Loading', electricity: null, message: 'Running OCR on bill...' });

        setTimeout(() => {
            const formValue = Number(formData.electricity);
            const selectedMonth = formData.month;
            const selectedYear = Number(formData.year);
            const postOffice = user.office;
            const tolerance = 0; // Set tolerance to 0 to enforce exact match

            // 1. Define the hardcoded correct electricity values for simulation
            // FIX: Ensured Mumbai and Bangalore in Jan 2025 require 271 kWh to pass OCR
            const correctElectricityMap = {
                // Values that will result in PASS if the user enters these in the form:
                'Mumbai Central PO-Oct-2025': 271, 
                'Delhi Main PO-Oct-2025': 271, 
                'Bangalore PO-Oct-2025': 271, 
                
                'Chennai PO-Oct-2025': 271,
                'Mumbai Central PO-Feb-2025': 1300, 
                'Delhi Main PO-Oct-2025': 271, 
                'Bangalore PO-Feb-2025': 950,
            };
            
            // 2. Look up the expected "correct" value based on the form's context
            const key = `${postOffice}-${selectedMonth}-${selectedYear}`;
            const correctOcrReading = correctElectricityMap[key];

            let ocrValue;
            
            if (correctOcrReading !== undefined) {
                // If a known correct value exists for this context, use it for the OCR result
                ocrValue = correctOcrReading;
            } else {
                // If the context is new or unknown, generate a clearly incorrect number to ensure failure.
                // This ensures the verification fails unless the user hits one of the pre-defined success keys.
                ocrValue = Math.floor(Math.random() * 500) + 2000; 
            }

            // 3. Compare the user's input (formValue) against the simulated bill reading (ocrValue)
            const difference = Math.abs(formValue - ocrValue);

            if (difference === tolerance) { 
                setOcrResult({
                    status: 'Passed',
                    electricity: ocrValue,
                    message: `✅ OCR matched! Bill reading: ${ocrValue} kWh. Exact match required.`
                });
            } else {
                setOcrResult({
                    status: 'Failed',
                    electricity: ocrValue, 
                    message: `❌ Verification Failed. Form reading: ${formValue} kWh, Bill reading: ${ocrValue} kWh. Must be an exact match for correct submission.`
                });
            }
        }, 1500); // Simulate network delay for 1.5s
    };
    // ------------------------------------------------------------------

    // ---------------------- DATA ENTRY WITH VALIDATION -----------------------
    const handleDataEntry = () => {
        const { month, year, electricity, water, waste, employees, men, women, programs } = formData;

        if (!month || !year || !electricity || !water || !waste || !employees || !men || !women || !programs) {
            showMessage("⚠️ Please fill all fields before submitting.");
            return;
        }

        if (Number(men) + Number(women) !== Number(employees)) {
            showMessage("👥 Men + Women must equal Total Employees.");
            return;
        }

        if ([electricity, water, waste, employees, men, women, programs].some(v => isNaN(v) || Number(v) < 0)) {
            showMessage("🚫 Please enter valid positive numbers.");
            return;
        }

        if (Number(electricity) > 1000000 || Number(water) > 10000000 || Number(waste) > 10000) {
            showMessage("⚠️ Value seems too high. Please verify before submitting.");
            return;
        }

        // --- OCR VERIFICATION CHECK ---
        if (ocrResult.status !== 'Passed') {
            showMessage("🔒 Please upload the Electricity bill and successfully pass the OCR verification check before submission.");
            return;
        }
        // ----------------------------

        const newEntry = {
            id: entries.length + 1,
            office: user.office,
            month,
            year: Number(year),
            electricity: Number(electricity),
            water: Number(water),
            waste: Number(waste),
            employees: Number(employees),
            men: Number(men),
            women: Number(women),
            programs: Number(programs),
            status: "Pending"
        };

        // --- NEW ALERT GENERATION LOGIC ---
        const generatedAlerts = [];
        const monthYear = `${month} ${year}`;
        const office = user.office;

        // 1. Check Electricity usage > 500 kWh
        if (newEntry.electricity > 500) {
            generatedAlerts.push({
                type: 'warning',
                office: office,
                message: `HIGH USAGE: ${office} reported high Electricity usage (${newEntry.electricity} kWh) for ${monthYear}. Please investigate conservation measures.`
            });
        }

        // 2. Check Water usage > 200 Liters
        if (newEntry.water > 200) {
            generatedAlerts.push({
                type: 'warning',
                office: office,
                message: `HIGH USAGE: ${office} reported high Water usage (${newEntry.water} L) for ${monthYear}. Please investigate leaks or excessive consumption.`
            });
        }
        
        // Update alerts state if new alerts were generated
        if (generatedAlerts.length > 0) {
             setAlerts(prevAlerts => [...generatedAlerts, ...prevAlerts]);
        }
        // ------------------------------------

        setEntries([...entries, newEntry]);
        setFormData({ month: '', year: '', electricity: '', water: '', waste: '', employees: '', men: '', women: '', programs: '' });
        setSelectedFile(null); // Clear file
        setOcrResult({ status: 'None', electricity: null, message: '' }); // Clear OCR result
        setCurrentPage('dashboard');
        showMessage("✅ Data submitted successfully! Waiting for admin verification.");
    };

    // ---------------------- ADMIN VERIFICATION -----------------------
    const handleStatusChange = (id, newStatus) => {
        setEntries(entries.map(e => e.id === id ? { ...e, status: newStatus } : e));
    };

    // ---------------------- FILTER DATA (SAFE: user may be null) -----------------------
    // The entries used for the main metric cards (total Electricity, Water, etc.)
    const dashboardEntries = user
        ? (user.role === 'admin'
            // Admin sees all pending and approved data
            ? entries.filter(e => e.status === "Approved" || e.status === "Pending")
            // Post Office user sees their own pending and approved data
            : entries.filter(e => (e.status === "Approved" || e.status === "Pending") && e.office === user.office)
        )
        : [];
        
    // The entries used for the Charts (pending/approved status visible immediately)
    const approvedOrPendingEntries = dashboardEntries;


    const totalElectricity = dashboardEntries.reduce((s, e) => s + (Number(e.electricity) || 0), 0);
    const totalWater = dashboardEntries.reduce((s, e) => s + (Number(e.water) || 0), 0);
    const totalWaste = dashboardEntries.reduce((s, e) => s + (Number(e.waste) || 0), 0);
    const totalPrograms = dashboardEntries.reduce((s, e) => s + (Number(e.programs) || 0), 0);

    // FIX: chartData uses approvedOrPendingEntries to show data immediately
    const chartData = approvedOrPendingEntries
        .map(e => ({
            name: e.office.split(' ')[0],
            Electricity: e.electricity,
            Water: e.water,
            Waste: e.waste
        }));

    // FIX: pieData uses approvedOrPendingEntries to show data immediately
    const pieData = [
        { name: 'Men', value: approvedOrPendingEntries.reduce((s, e) => s + (Number(e.men) || 0), 0) },
        { name: 'Women', value: approvedOrPendingEntries.reduce((s, e) => s + (Number(e.women) || 0), 0) }
    ];

    const COLORS = ['#3b82f6', '#ec4899'];
    
    // ---------------------- LOGIN PAGE -----------------------
    if (currentPage === 'login') {
        return (
            // The `login-custom-background` class now pulls the image from the CSS variable set in useEffect.
            <div className="login-custom-background flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md border border-orange-100">
                    <div className="text-center mb-8">
                        <div className="bg-gradient-to-r from-orange-500 to-red-600 w-20 h-20 rounded-2xl mx-auto mb-4 flex items-center justify-center">
                            <LucideIcons.Home className="text-white" size={40} />
                        </div>
                        <h1 className="text-3xl font-bold text-gray-800 mb-2">India Post BRSR</h1>
                        <p className="text-gray-600">Sustainability Reporting Platform</p>
                    </div>
                    <div className="space-y-6">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Email Address</label>
                            <input type="email" value={loginData.email} onChange={(e) => setLoginData({ ...loginData, email: e.target.value })} placeholder="postoffice@indiapost.gov.in" className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Password</label>
                            <input type="password" value={loginData.password} onChange={(e) => setLoginData({ ...loginData, password: e.target.value })} placeholder="••••••••" className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500" />
                        </div>
                        <button onClick={handleLogin} className="w-full bg-gradient-to-r from-orange-500 to-red-600 text-white py-3 rounded-lg font-semibold hover:from-orange-600 hover:to-red-700 transition-all shadow-lg">Login to Portal</button>
                    </div>
                    {/* The demo login section has been removed as requested. 
                    <p className="text-center text-sm text-gray-500 mt-6">
                        Demo logins:<br />
                        admin@indiapost.gov.in (Admin)<br />
                        mumbai@indiapost.gov.in<br />
                        delhi@indiapost.gov.in<br />
                        bangalore@indiapost.gov.in<br />
                        chennai@indiapost.gov.in
                    </p> */}
                </div>
            </div>
        );
    }

    // ---------------------- MAIN LAYOUT -----------------------
    return (
        <div className="min-h-screen bg-gray-50">
            {/* FIX: Ensure external scripts are included. They remain outside the React DOM tree for loading. */}
            <script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"></script>
            <script src="https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js"></script>

            <nav className="bg-gradient-to-r from-orange-600 to-red-700 text-white shadow-lg">
                <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
                    <div className="flex items-center gap-3">
                        <LucideIcons.Home size={28} />
                        <div>
                            <h1 className="text-xl font-bold">India Post BRSR Portal</h1>
                            <p className="text-sm text-orange-100">{user?.office || 'Portal'}</p>
                        </div>
                    </div>
                    <button onClick={() => { setUser(null); setCurrentPage('login'); }} className="flex items-center gap-2 bg-white bg-opacity-20 px-4 py-2 rounded-lg hover:bg-opacity-30 transition">
                        <LucideIcons.LogOut size={18} />
                        Logout
                    </button>
                </div>
            </nav>

            <div className="flex">
                {/* Sidebar */}
                <div className="w-64 bg-white min-h-screen shadow-lg">
                    <div className="p-4 space-y-2">
                        <button onClick={() => setCurrentPage('dashboard')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition ${currentPage === 'dashboard' ? 'bg-orange-100 text-orange-700' : 'hover:bg-gray-100 text-gray-700'}`}><LucideIcons.BarChart3 size={20} /> Dashboard</button>
                        {user?.role !== 'admin' && (
                            <button onClick={() => setCurrentPage('entry')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition ${currentPage === 'entry' ? 'bg-orange-100 text-orange-700' : 'hover:bg-gray-100 text-gray-700'}`}><LucideIcons.PlusCircle size={20} /> Data Entry</button>
                        )}
                        <button onClick={() => setCurrentPage('reports')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition ${currentPage === 'reports' ? 'bg-orange-100 text-orange-700' : 'hover:bg-gray-100 text-gray-700'}`}><LucideIcons.FileText size={20} /> Reports</button>
                        <button onClick={() => setCurrentPage('alerts')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition ${currentPage === 'alerts' ? 'bg-orange-100 text-orange-700' : 'hover:bg-gray-100 text-gray-700'}`}><LucideIcons.Bell size={20} /> Alerts <span className="ml-auto bg-red-500 text-white text-xs px-2 py-1 rounded-full">{alerts.length}</span></button>
                    </div>
                </div>

                {/* MAIN CONTENT */}
                <div className="flex-1 p-8 overflow-auto max-h-screen">
                    {currentPage === 'dashboard' && (
                        <div>
                            <h2 className="text-2xl font-bold mb-6">Dashboard Overview</h2>
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                                <div className="bg-white shadow rounded-xl p-5 text-center"><LucideIcons.Zap size={32} className="mx-auto text-orange-500" /><h3 className="text-sm text-gray-500 mt-2">Electricity Used</h3><p className="text-2xl font-bold">{totalElectricity} kWh</p></div>
                                <div className="bg-white shadow rounded-xl p-5 text-center"><LucideIcons.Droplet size={32} className="mx-auto text-blue-500" /><h3 className="text-sm text-gray-500 mt-2">Water Used</h3><p className="text-2xl font-bold">{totalWater} L</p></div>
                                <div className="bg-white shadow rounded-xl p-5 text-center"><LucideIcons.Trash2 size={32} className="mx-auto text-green-500" /><h3 className="text-sm text-gray-500 mt-2">Waste Generated</h3><p className="text-2xl font-bold">{totalWaste} kg</p></div>
                                <div className="bg-white shadow rounded-xl p-5 text-center"><LucideIcons.Users size={32} className="mx-auto text-purple-500" /><h3 className="text-sm text-gray-500 mt-2">Post Offices Reporting</h3><p className="text-2xl font-bold">{dashboardEntries.length}</p></div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="bg-white shadow rounded-xl p-5">
                                    {/* FIX 1: Title updated to reflect combined status */}
                                    <h3 className="text-lg font-semibold mb-4">Resource Consumption (Pending & Approved)</h3>
                                    <ResponsiveContainer width="100%" height={300}>
                                        {/* FIX 1: Data source is now 'chartData' which includes Pending/Approved entries */}
                                        <BarChart data={chartData}>
                                            <CartesianGrid strokeDasharray="3 3" />
                                            <XAxis dataKey="name" /><YAxis /><Tooltip /><Legend />
                                            <Bar dataKey="Electricity" fill="#f97316" />
                                            <Bar dataKey="Water" fill="#3b82f6" />
                                            <Bar dataKey="Waste" fill="#22c55e" />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                                <div className="bg-white shadow rounded-xl p-5">
                                    {/* FIX 1: Title updated to reflect combined status */}
                                    <h3 className="text-lg font-semibold mb-4">Gender Distribution (Pending & Approved)</h3>
                                    <ResponsiveContainer width="100%" height={300}>
                                        <PieChart>
                                            {/* FIX 1: Data source is now 'pieData' which includes Pending/Approved entries */}
                                            <Pie data={pieData} cx="50%" cy="50%" labelLine={false} outerRadius={100} dataKey="value">
                                                {pieData.map((_, i) => <Cell key={i} fill={['#3b82f6', '#ec4899'][i % 2]} />)}
                                            </Pie>
                                            <Legend /><Tooltip />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        </div>
                    )}

                    {currentPage === 'entry' && (
                        <div>
                            <h2 className="text-2xl font-bold mb-6">Data Entry</h2>
                            <div className="bg-white p-6 rounded-xl shadow-lg">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Month</label>
                                        <select value={formData.month} onChange={(e) => setFormData({ ...formData, month: e.target.value })} className="w-full border rounded-lg px-3 py-2">
                                            <option value="">Select Month</option>
                                            {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map(m => <option key={m} value={m}>{m}</option>)}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Year</label>
                                        <select value={formData.year} onChange={(e) => setFormData({ ...formData, year: e.target.value })} className="w-full border rounded-lg px-3 py-2">
                                            <option value="">Select Year</option>
                                            {Array.from({ length: 11 }, (_, i) => 2020 + i).map(y => <option key={y} value={y}>{y}</option>)}
                                        </select>
                                    </div>
                                    {['electricity', 'water', 'waste', 'programs'].map(key => (
                                        <div key={key}>
                                            <label className="block text-sm font-medium text-gray-700 mb-1 capitalize">{key}</label>
                                            <input type="number" value={formData[key]} onChange={(e) => {
                                                setFormData({ ...formData, [key]: e.target.value });
                                                if (key === 'electricity') { // Reset OCR if electricity value changes
                                                    setOcrResult({ status: 'None', electricity: null, message: '' });
                                                }
                                            }} className="w-full border rounded-lg px-3 py-2" placeholder={`Enter ${key}`} />
                                        </div>
                                    ))}
                                    {['employees', 'men', 'women'].map(key => (
                                        <div key={key}>
                                            <label className="block text-sm font-medium text-gray-700 mb-1 capitalize">{key}</label>
                                            <select value={formData[key]} onChange={(e) => setFormData({ ...formData, [key]: e.target.value })} className="w-full border rounded-lg px-3 py-2">
                                                <option value="">Select {key}</option>
                                                {Array.from({ length: 100 }, (_, i) => i + 1).map(n => <option key={n} value={n}>{n}</option>)}
                                            </select>
                                        </div>
                                    ))}
                                </div>

                                {/* --- FILE UPLOAD AND OCR SECTION --- */}
                                <div className="mt-6 border-t pt-6">
                                    <h3 className="text-lg font-semibold mb-3 flex items-center gap-2"><LucideIcons.FileText size={20} className="text-orange-600" /> Electricity Bill Verification (Mandatory)</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Upload Electricity Bill (PDF/Image)</label>
                                            <input type="file" onChange={handleFileChange} className="w-full border rounded-lg px-3 py-2 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-orange-50 file:text-orange-700 hover:file:bg-orange-100" />
                                            {selectedFile && <p className="text-xs text-gray-500 mt-1">File: {selectedFile.name}</p>}
                                        </div>
                                        <div className="flex items-end">
                                            <button onClick={handleOcrCheck} disabled={!selectedFile || !formData.electricity || ocrResult.status === 'Loading'} className={`w-full flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-semibold transition ${selectedFile && formData.electricity ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-gray-400 text-gray-700 cursor-not-allowed'}`}>
                                                {ocrResult.status === 'Loading' ? <LucideIcons.Loader2 size={20} className="animate-spin" /> : <LucideIcons.CheckCircle size={20} />}
                                                {ocrResult.status === 'Loading' ? 'Running OCR...' : 'Run OCR Verification'}
                                            </button>
                                        </div>
                                    </div>
                                    {/* OCR Result Display */}
                                    {ocrResult.status !== 'None' && (
                                        <div className={`mt-4 p-3 rounded-lg ${ocrResult.status === 'Passed' ? 'bg-green-100 text-green-700 border-l-4 border-green-500' : ocrResult.status === 'Failed' ? 'bg-red-100 text-red-700 border-l-4 border-red-500' : 'bg-blue-100 text-blue-700 border-l-4 border-blue-500'}`}>
                                            <p className="font-semibold">{ocrResult.status === 'Passed' ? 'Verification Successful' : 'Verification Required'}</p>
                                            <p>{ocrResult.message}</p>
                                        </div>
                                    )}
                                </div>
                                {/* ------------------------------------------- */}

                                <button onClick={handleDataEntry} className={`mt-6 ${ocrResult.status === 'Passed' ? 'bg-orange-600 hover:bg-orange-700' : 'bg-gray-400 cursor-not-allowed'} text-white px-6 py-3 rounded-lg font-semibold transition`}>
                                    Submit Data
                                </button>
                                {ocrResult.status !== 'Passed' && <p className="text-sm text-red-500 mt-2">Submission is locked until OCR verification passes.</p>}
                            </div>
                        </div>
                    )}

                    {currentPage === 'alerts' && (
                        <div>
                            <h2 className="text-2xl font-bold mb-6">Alerts & Notifications</h2>
                            <div className="space-y-4">
                                {alerts.map((alert, i) => (
                                    <div key={i} className={`p-4 rounded-xl shadow bg-white border-l-4 ${alert.type === 'error' ? 'border-red-500' : alert.type === 'warning' ? 'border-yellow-500' : 'border-blue-500'}`}>
                                        <p className="font-semibold">{alert.office}</p>
                                        <p className="text-gray-700">{alert.message}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {currentPage === 'reports' && (
                        <div>
                            <h2 className="text-2xl font-bold mb-6">Reports</h2>
                            {/* FIX: Removed Download Report Button as requested */}
                            {/* <button 
                                onClick={handleDownloadPdf}
                                className="mb-4 flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-blue-700 transition shadow-md"
                            >
                                <LucideIcons.Download size={20} /> Download Report (PDF)
                            </button> */}

                            {/* Added ID to the table container for PDF generation */}
                            <div id="report-table" className="bg-white rounded-xl shadow overflow-x-auto">
                                <table className="min-w-full">
                                    <thead className="bg-orange-600 text-white">
                                        <tr>
                                            <th className="px-4 py-2 text-left">Office</th>
                                            <th className="px-4 py-2 text-center">Month</th>
                                            <th className="px-4 py-2 text-center">Year</th>
                                            <th className="px-4 py-2 text-center">Electricity</th>
                                            <th className="px-4 py-2 text-center">Water</th>
                                            <th className="px-4 py-2 text-center">Waste</th>
                                            <th className="px-4 py-2 text-center">Employees</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {entries.map(entry => (
                                            <tr key={entry.id} className="border-b hover:bg-gray-50">
                                                <td className="px-4 py-2 text-left">{entry.office}</td>
                                                <td className="px-4 py-2 text-center">{entry.month}</td>
                                                <td className="px-4 py-2 text-center">{entry.year}</td>
                                                <td className="px-4 py-2 text-center">{entry.electricity}</td>
                                                <td className="px-4 py-2 text-center">{entry.water}</td>
                                                <td className="px-4 py-2 text-center">{entry.waste}</td>
                                                <td className="px-4 py-2 text-center">{entry.employees}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>
            </div>
            {/* Added Modal Component to the main layout for global access */}
            <MessageModal 
                message={modalMessage} 
                onClose={() => setModalMessage(null)} 
            />
        </div>
    );
};

export default App;
