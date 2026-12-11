let questions = [];
let answers = {};
let currentQuestionIndex = 0;
let timeLeft = CONFIG.DURATION_MINUTES * 60;
let timerInterval;
let violations = 0;
let startTime;
let studentData = {};

// Load Questions
fetch('questions.json')
    .then(res => res.json())
    .then(data => {
        questions = data;
        document.getElementById('total-q').textContent = questions.length;
        document.getElementById('exam-title-display').textContent = CONFIG.EXAM_TITLE;
        renderIndicators();
    });

// Identity Form
document.getElementById('identity-form').addEventListener('submit', (e) => {
    e.preventDefault();
    studentData = {
        nama: document.getElementById('nama').value,
        kelas: document.getElementById('kelas').value,
        nomorAbsen: document.getElementById('nomorAbsen').value
    };
    
    document.getElementById('identity-screen').classList.remove('active');
    document.getElementById('exam-screen').classList.add('active');
    
    // Request Fullscreen
    if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(err => console.log("Fullscreen gagal:", err));
    }

    startTimer();
    renderQuestion();
    startAntiCheat();
    startTime = new Date().toISOString();
});

// Timer
function startTimer() {
    updateTimerDisplay();
    timerInterval = setInterval(() => {
        timeLeft--;
        updateTimerDisplay();
        if (timeLeft <= 0) {
            clearInterval(timerInterval);
            alert("Waktu habis! Jawaban akan dikumpulkan otomatis.");
            submitExam();
        }
    }, 1000);
}

function updateTimerDisplay() {
    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;
    document.getElementById('timer').textContent = 
        `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

// Render Question
function renderQuestion() {
    const q = questions[currentQuestionIndex];
    document.getElementById('question-text').textContent = `${currentQuestionIndex + 1}. ${q.question}`;
    document.getElementById('current-q').textContent = currentQuestionIndex + 1;
    
    const optionsContainer = document.getElementById('options-container');
    optionsContainer.innerHTML = '';
    
    q.options.forEach(opt => {
        const btn = document.createElement('button');
        btn.className = 'option-btn';
        btn.textContent = opt;
        if (answers[q.id] === opt) btn.classList.add('selected');
        
        btn.addEventListener('click', () => {
            answers[q.id] = opt;
            document.querySelectorAll('.option-btn').forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
            updateIndicators();
        });
        optionsContainer.appendChild(btn);
    });

    document.getElementById('prev-btn').disabled = currentQuestionIndex === 0;
    document.getElementById('next-btn').style.display = currentQuestionIndex === questions.length - 1 ? 'none' : 'inline-block';
    
    updateProgress();
    updateIndicators();
}

function updateProgress() {
    const answered = Object.keys(answers).length;
    const percent = (answered / questions.length) * 100;
    document.getElementById('progress-bar').style.width = `${percent}%`;
}

function renderIndicators() {
    const container = document.getElementById('indicators');
    container.innerHTML = '';
    questions.forEach((q, i) => {
        const div = document.createElement('div');
        div.className = 'indicator';
        div.textContent = i + 1;
        div.addEventListener('click', () => {
            currentQuestionIndex = i;
            renderQuestion();
        });
        container.appendChild(div);
    });
}

function updateIndicators() {
    const indicators = document.querySelectorAll('.indicator');
    indicators.forEach((ind, i) => {
        ind.classList.toggle('answered', !!answers[questions[i].id]);
        ind.classList.toggle('current', i === currentQuestionIndex);
    });
}

// Navigation
document.getElementById('prev-btn').addEventListener('click', () => {
    if (currentQuestionIndex > 0) {
        currentQuestionIndex--;
        renderQuestion();
    }
});

document.getElementById('next-btn').addEventListener('click', () => {
    if (currentQuestionIndex < questions.length - 1) {
        currentQuestionIndex++;
        renderQuestion();
    }
});

// Submit
document.getElementById('submit-btn').addEventListener('click', () => {
    const unanswered = questions.length - Object.keys(answers).length;
    let msg = "Apakah Anda yakin ingin mengumpulkan jawaban?";
    if (unanswered > 0) msg += `\n\nAnda belum menjawab ${unanswered} soal.`;
    
    if (confirm(msg)) {
        submitExam();
    }
});

function submitExam() {
    clearInterval(timerInterval);
    const endTime = new Date().toISOString();

    const payload = {
        examId: CONFIG.EXAM_ID,
        nama: studentData.nama,
        kelas: studentData.kelas,
        nomorAbsen: studentData.nomorAbsen,
        jawaban: answers, // Data mentah, penilaian dilakukan di backend
        // Field berikut dikirim sebagai placeholder, backend akan override dengan nilai asli
        skor: 0, 
        jumlahBenar: 0,
        totalSoal: questions.length,
        pelanggaran: violations,
        waktuMulai: startTime,
        waktuSelesai: endTime,
        userAgent: navigator.userAgent
    };

    document.getElementById('exam-screen').classList.remove('active');
    document.getElementById('result-screen').classList.add('active');
    document.getElementById('result-title').textContent = "Mengirim Jawaban...";
    document.getElementById('result-message').textContent = "Mohon tunggu, jangan tutup halaman ini.";

    // Exit fullscreen if possible
    if (document.exitFullscreen && document.fullscreenElement) {
        document.exitFullscreen();
    }

    // Fetch ke Apps Script
    fetch(CONFIG.APPS_SCRIPT_URL, {
        method: 'POST',
        body: JSON.stringify(payload),
        headers: {
            'Content-Type': 'text/plain;charset=utf-8' // Mencegah CORS preflight
        }
    })
    .then(response => response.json())
    .then(data => {
        handleResult(data);
    })
    .catch(error => {
        handleResult({
            success: false,
            message: "Koneksi gagal: " + error.message,
            emailSent: false,
            savedToDrive: false,
            csvContent: generateFallbackCSV(payload)
        });
    });
}

function handleResult(data) {
    const resultTitle = document.getElementById('result-title');
    const resultMsg = document.getElementById('result-message');
    const scoreDisplay = document.getElementById('score-display');
    const fallbackDiv = document.getElementById('fallback-download');

    if (data.success) {
        resultTitle.textContent = "Berhasil Dikumpulkan!";
        resultTitle.style.color = "var(--success)";
        resultMsg.textContent = data.message;
        
        scoreDisplay.style.display = 'block';
        document.getElementById('final-score').textContent = data.skor;
        document.getElementById('correct-ans').textContent = data.jumlahBenar;
        document.getElementById('total-ans').textContent = data.totalSoal;
    } else {
        resultTitle.textContent = "Gagal Mengirim";
        resultTitle.style.color = "var(--danger)";
        resultMsg.textContent = data.message;
    }

    if (!data.emailSent && !data.savedToDrive && data.csvContent) {
        fallbackDiv.style.display = 'block';
        const blob = new Blob([data.csvContent], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        document.getElementById('download-csv').href = url;
        document.getElementById('download-csv').download = `Hasil_${studentData.nama}.csv`;
    }

    if (violations > 0) {
        document.getElementById('violations-display').style.display = 'block';
        document.getElementById('violation-count').textContent = violations;
    }
}

function generateFallbackCSV(data) {
    let csv = "Timestamp,Exam ID,Nama,Kelas,Nomor Absen,Skor,Benar,Total Soal,Pelanggaran,Waktu Mulai,Waktu Selesai\n";
    csv += `${new Date().toISOString()},${data.examId},${data.nama},${data.kelas},${data.nomorAbsen},0,0,${data.totalSoal},${data.pelanggaran},${data.waktuMulai},${data.waktuSelesai}\n`;
    return csv;
}

// Anti-Cheat
function startAntiCheat() {
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            violations++;
            document.getElementById('warning-modal').classList.add('active');
        }
    });

    document.getElementById('close-warning').addEventListener('click', () => {
        document.getElementById('warning-modal').classList.remove('active');
    });

    document.addEventListener('contextmenu', e => e.preventDefault());
    document.addEventListener('copy', e => e.preventDefault());
    document.addEventListener('paste', e => e.preventDefault());
    document.addEventListener('cut', e => e.preventDefault());
}