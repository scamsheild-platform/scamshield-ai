
/* =========================================================
   SCAMSHIELD AI
   ADVANCED QUIZ + MESSAGE SCANNER + STUDENT PROGRESS
   Question bank: questions.js
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
    console.log("SCAMSHIELD AI is running successfully!");

    /* CONFIGURATION */
    const QUESTIONS_PER_ATTEMPT = 10;
    const QUIZ_DURATION_SECONDS = 10 * 60;
    const PASS_MARK = 60;
    const PROGRESS_KEY = "scamshieldQuizProgress";
    const HISTORY_KEY = "scamshieldQuizHistory";

    /* SAFE HELPERS */
    const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[char]));

    const safeText = (value) => String(value ?? "").trim();

    /* =====================================================
       1. MESSAGE SCANNER
       Keyword-based prototype, not a real AI model.
       ===================================================== */

    const scanButton = document.getElementById("scanButton");
    const messageInput = document.getElementById("messageInput");
    const scanResult = document.getElementById("scanResult");

    if (scanButton && messageInput && scanResult) {
        scanButton.addEventListener("click", () => {
            const message = messageInput.value.trim();

            if (!message) {
                scanResult.textContent = "Please enter a message first.";
                return;
            }

            const scamWords = [
                "urgent", "free prize", "winner", "otp", "password",
                "bank account", "click here", "verify now", "send money",
                "lottery", "claim your reward", "limited time",
                "account blocked", "upi pin"
            ];

            const lowerMessage = message.toLowerCase();
            const foundWords = scamWords.filter(word =>
                lowerMessage.includes(word)
            );

            scanResult.textContent = foundWords.length
                ? "Warning: Suspicious warning signs detected: " +
                  foundWords.join(", ") +
                  ". Verify the message independently before taking action."
                : "No obvious suspicious keywords found. This does not guarantee that the message is safe.";
        });
    }

    /* =====================================================
       2. QUIZ ELEMENTS
       ===================================================== */

    const quizButton = document.getElementById("startQuizButton");
    const quizQuestion = document.querySelector(".quiz-question");
    const quizResult = document.getElementById("quizResult");
    const progressFill = document.querySelector(".quiz-progress-fill");
    const progressInfo = document.querySelector(".quiz-progress-info");
    const quizHint = document.querySelector(".quiz-hint");

    /* =====================================================
       3. QUESTION BANK
       ===================================================== */

    const questionBank = Array.isArray(window.SCAMSHIELD_QUESTION_BANK)
        ? window.SCAMSHIELD_QUESTION_BANK
        : [];

    let questions = [];
    let currentQuestion = 0;
    let score = 0;
    let answered = false;
    let finished = false;
    let timeLeft = QUIZ_DURATION_SECONDS;
    let timerInterval = null;
    let attemptAnswers = [];
    let attemptStartedAt = null;

    /* =====================================================
       4. LOCAL STORAGE
       ===================================================== */

    function readJSON(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : fallback;
        } catch (error) {
            console.warn("Could not read saved data:", error);
            return fallback;
        }
    }

    function getProgress() {
        const data = readJSON(PROGRESS_KEY, {});

        return {
            attempts: Number.isInteger(data.attempts) ? data.attempts : 0,
            bestScore: typeof data.bestScore === "number" ? data.bestScore : 0,
            latestScore: typeof data.latestScore === "number"
                ? data.latestScore
                : null
        };
    }

    function getHistory() {
        const history = readJSON(HISTORY_KEY, []);
        return Array.isArray(history) ? history : [];
    }

    function saveAttempt(percentage, passed, durationUsed) {
        const progress = getProgress();

        progress.attempts += 1;
        progress.latestScore = percentage;
        progress.bestScore = Math.max(progress.bestScore, percentage);

        const history = getHistory();

        history.unshift({
            date: new Date().toISOString(),
            score,
            total: questions.length,
            percentage,
            passed,
            durationSeconds: durationUsed
        });

        try {
            localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
            localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 10)));
        } catch (error) {
            console.error("Could not save quiz progress:", error);
        }

        updateQuizDashboard();
    }

    /* =====================================================
       5. STUDENT DASHBOARD
       ===================================================== */

    function updateQuizDashboard() {
        const attemptsElement = document.getElementById("quizAttempts");
        const bestElement = document.getElementById("quizBestScore");
        const latestElement = document.getElementById("quizLatestScore");
        const messageElement = document.getElementById("quizProgressMessage");

        const progress = getProgress();

        if (attemptsElement) {
            attemptsElement.textContent = progress.attempts;
        }

        if (bestElement) {
            bestElement.textContent = progress.bestScore + "%";
        }

        if (latestElement) {
            latestElement.textContent = progress.latestScore === null
                ? "Not attempted"
                : progress.latestScore + "%";
        }

        if (messageElement) {
            messageElement.textContent = progress.attempts === 0
                ? "Complete your first assessment to track your performance."
                : `You have completed ${progress.attempts} assessment(s). Keep learning and improving!`;
        }

        renderAttemptHistory();
    }

    function renderAttemptHistory() {
        const performanceCard = document.querySelector(".quiz-performance");

        if (!performanceCard) return;

        let historyPanel = document.getElementById("quizHistoryPanel");

        if (!historyPanel) {
            historyPanel = document.createElement("div");
            historyPanel.id = "quizHistoryPanel";
            historyPanel.className = "quiz-history-panel";
            performanceCard.appendChild(historyPanel);
        }

        const history = getHistory().slice(0, 5);

        historyPanel.innerHTML = `
            <h4>Recent Assessment Attempts</h4>

            ${history.length ? `
                <div class="quiz-history-list">
                    ${history.map(item => `
                        <div class="quiz-history-item">
                            <span>${escapeHTML(new Date(item.date).toLocaleDateString())}</span>
                            <strong>${Number(item.percentage) || 0}%</strong>
                            <span>${item.passed ? "Passed" : "Keep practising"}</span>
                        </div>
                    `).join("")}
                </div>
            ` : `
                <p>Your completed attempts will appear here.</p>
            `}
        `;
    }

    /* =====================================================
       6. RANDOM QUESTION SELECTION
       ===================================================== */

    function selectRandomQuestions() {
        if (questionBank.length < QUESTIONS_PER_ATTEMPT) {
            return false;
        }

        const shuffled = [...questionBank];

        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));

            [shuffled[i], shuffled[j]] =
                [shuffled[j], shuffled[i]];
        }

        questions = shuffled.slice(0, QUESTIONS_PER_ATTEMPT);

        currentQuestion = 0;
        score = 0;
        answered = false;
        finished = false;
        timeLeft = QUIZ_DURATION_SECONDS;
        attemptAnswers = [];
        attemptStartedAt = Date.now();

        return true;
    }

    /* =====================================================
       7. QUIZ TIMER
       ===================================================== */

    let timerElement = document.getElementById("quizTimer");

    if (!timerElement) {
        timerElement = document.createElement("strong");
        timerElement.id = "quizTimer";
        timerElement.className = "quiz-timer";
        timerElement.setAttribute("aria-live", "polite");

        const timerRow = document.createElement("div");
        timerRow.className = "quiz-timer-row";

        const timerLabel = document.createElement("span");
        timerLabel.textContent = "TIME REMAINING";

        timerRow.append(timerLabel, timerElement);

        const progress = document.querySelector(".quiz-progress");

        if (progress) {
            progress.appendChild(timerRow);
        }
    }

    function formatTime(seconds) {
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;

        return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
    }

    function updateTimerDisplay() {
        timerElement.textContent = formatTime(timeLeft);
        timerElement.classList.toggle("is-low", timeLeft <= 60);
    }

    function stopTimer() {
        if (timerInterval) {
            clearInterval(timerInterval);
            timerInterval = null;
        }
    }

    function startTimer() {
        stopTimer();
        updateTimerDisplay();

        timerInterval = setInterval(() => {
            if (finished) {
                stopTimer();
                return;
            }

            timeLeft -= 1;
            updateTimerDisplay();

            if (timeLeft <= 0) {
                timeLeft = 0;
                updateTimerDisplay();
                stopTimer();
                finishAssessment(true);
            }
        }, 1000);
    }

    /* =====================================================
       8. QUIZ PROGRESS
       ===================================================== */

    function updateProgress() {
        const current = currentQuestion + 1;

        if (progressInfo.children.length >= 2) {
            progressInfo.children[0].textContent = "Assessment Questions";

            progressInfo.children[1].textContent =
                `${String(current).padStart(2, "0")} / ${String(questions.length).padStart(2, "0")}`;
        }

        progressFill.style.width =
            `${(current / questions.length) * 100}%`;
    }

    /* =====================================================
       9. DISPLAY QUESTION
       ===================================================== */

    function showQuestion() {
        if (!questions.length || finished) return;

        answered = false;
        quizResult.textContent = "";

        const question = questions[currentQuestion];

        updateProgress();

        quizQuestion.innerHTML = `
            <span class="question-number">
                QUESTION ${String(currentQuestion + 1).padStart(2, "0")}
            </span>

            <h3>${escapeHTML(question.question)}</h3>

            <div class="quiz-options">
                ${question.options.map((option, index) => `
                    <label class="quiz-option">
                        <input
                            type="radio"
                            name="activeQuizAnswer"
                            value="${index}"
                        >
                        <span>${escapeHTML(option)}</span>
                    </label>
                `).join("")}
            </div>
        `;

        quizHint.textContent = "Select one answer, then submit.";
        quizButton.textContent = "Submit Answer";
        quizButton.disabled = false;
    }

    /* =====================================================
       10. ANSWER FEEDBACK
       ===================================================== */

    function submitCurrentAnswer() {
        const selected = document.querySelector(
            'input[name="activeQuizAnswer"]:checked'
        );

        if (!selected) {
            quizHint.textContent = "Please select an answer first.";
            return;
        }

        const question = questions[currentQuestion];
        const selectedAnswer = Number(selected.value);
        const correctAnswer = Number(question.answer);

        const isCorrect = selectedAnswer === correctAnswer;

        answered = true;

        if (isCorrect) {
            score += 1;
        }

        attemptAnswers[currentQuestion] = {
            question,
            selectedAnswer,
            correctAnswer,
            isCorrect
        };

        quizResult.innerHTML = isCorrect
            ? `
                <p class="quiz-feedback correct">
                    ✓ Correct answer!
                </p>
                <p>${escapeHTML(question.explanation)}</p>
            `
            : `
                <p class="quiz-feedback incorrect">
                    ✕ Not quite. Keep learning.
                </p>
                <p>
                    <strong>Correct answer:</strong>
                    ${escapeHTML(question.options[correctAnswer])}
                </p>
                <p>${escapeHTML(question.explanation)}</p>
            `;

        quizHint.textContent =
            "Review the explanation before continuing.";

        quizButton.textContent =
            currentQuestion === questions.length - 1
                ? "View Final Results"
                : "Next Question →";
    }

    /* =====================================================
       11. CATEGORY-WISE PERFORMANCE
       ===================================================== */

    function buildCategoryReport() {
        const categories = {};

        attemptAnswers.forEach(answer => {
            if (!answer) return;

            const category =
                safeText(answer.question.category) || "General";

            if (!categories[category]) {
                categories[category] = {
                    correct: 0,
                    total: 0
                };
            }

            categories[category].total += 1;

            if (answer.isCorrect) {
                categories[category].correct += 1;
            }
        });

        return Object.entries(categories).map(([name, result]) => ({
            name,
            correct: result.correct,
            total: result.total,
            percentage: Math.round(
                (result.correct / result.total) * 100
            )
        }));
    }

    /* =====================================================
       12. ANSWER REVIEW
       ===================================================== */

    function renderFinalReview() {
        return attemptAnswers.map((answer, index) => {
            if (!answer) return "";

            const question = answer.question;

            const yourAnswer = answer.selectedAnswer === null
                ? "Not answered"
                : question.options[answer.selectedAnswer];

            return `
                <article class="quiz-review-item ${answer.isCorrect ? "review-correct" : "review-incorrect"}">

                    <h4>
                        ${index + 1}. ${escapeHTML(question.question)}
                    </h4>

                    <p>
                        <strong>Your answer:</strong>
                        ${escapeHTML(yourAnswer)}
                    </p>

                    <p>
                        <strong>Correct answer:</strong>
                        ${escapeHTML(question.options[answer.correctAnswer])}
                    </p>

                    <p>${escapeHTML(question.explanation)}</p>

                </article>
            `;
        }).join("");
    }

    /* =====================================================
       13. FINAL RESULTS
       ===================================================== */

    function finishAssessment(timeExpired = false) {
        if (finished) return;

        if (timeExpired) {
            for (let i = 0; i < questions.length; i++) {
                if (!attemptAnswers[i]) {
                    attemptAnswers[i] = {
                        question: questions[i],
                        selectedAnswer: null,
                        correctAnswer: Number(questions[i].answer),
                        isCorrect: false
                    };
                }
            }
        }

        finished = true;
        stopTimer();

        const percentage = Math.round(
            (score / questions.length) * 100
        );

        const passed = percentage >= PASS_MARK;

        const durationUsed = Math.max(
            0,
            Math.floor((Date.now() - attemptStartedAt) / 1000)
        );

        saveAttempt(percentage, passed, durationUsed);

        const categoryReport = buildCategoryReport();

        const performance = percentage === 100
            ? "Outstanding Performance"
            : percentage >= 80
                ? "Excellent Work"
                : percentage >= PASS_MARK
                    ? "Assessment Passed"
                    : "Keep Practising";

        progressFill.style.width = "100%";

        if (progressInfo.children.length >= 2) {
            progressInfo.children[1].textContent =
                `${questions.length} / ${questions.length}`;
        }

        quizQuestion.innerHTML = `
            <div class="quiz-final-result">

                <span class="question-number">
                    ASSESSMENT ${timeExpired ? "TIME EXPIRED" : "COMPLETED"}
                </span>

                <h2>${performance}</h2>

                <p>Your cybersecurity knowledge assessment is complete.</p>

                <div class="quiz-score-number">
                    ${percentage}%
                </div>

                <p>
                    <strong>${score} out of ${questions.length}</strong>
                    correct answers
                </p>

                <p class="${passed ? "quiz-pass-status" : "quiz-fail-status"}">
                    ${passed
                        ? "PASS — You achieved the 60% pass mark."
                        : "NOT PASSED — Review the lessons and try again."
                    }
                </p>

                ${timeExpired
                    ? "<p>The timer reached zero, so the assessment was submitted automatically.</p>"
                    : ""
                }

            </div>

            <section class="quiz-category-report">

                <h3>Category-wise Performance</h3>

                ${categoryReport.map(item => `
                    <div class="category-result">

                        <div class="category-result-heading">
                            <span>${escapeHTML(item.name)}</span>

                            <strong>
                                ${item.correct}/${item.total} · ${item.percentage}%
                            </strong>
                        </div>

                        <div class="category-track">
                            <div
                                class="category-fill"
                                style="width:${item.percentage}%"
                            ></div>
                        </div>

                    </div>
                `).join("")}

            </section>

            <section class="quiz-answer-review">

                <h3>Answer Review</h3>

                ${renderFinalReview()}

            </section>
        `;

        quizResult.textContent = "";

        quizHint.textContent =
            "Your result has been saved on this device.";

        quizButton.textContent = "Retake Assessment";
        quizButton.disabled = false;

        timerElement.textContent =
            timeExpired ? "00:00" : formatTime(timeLeft);
    }

    /* =====================================================
       14. START NEW ATTEMPT
       ===================================================== */

    function startNewAttempt() {
        if (!selectRandomQuestions()) {
            quizQuestion.textContent =
                "The question bank is unavailable. Please check questions.js.";

            quizButton.disabled = true;
            return;
        }

        quizResult.textContent = "";

        startTimer();
        showQuestion();
    }

    /* =====================================================
       15. BUTTON CONTROLS
       ===================================================== */

    if (!quizButton || !quizQuestion || !quizResult ||
        !progressFill || !progressInfo || !quizHint) {

        updateQuizDashboard();
        return;
    }

    quizButton.addEventListener("click", () => {

        if (finished) {
            startNewAttempt();
            return;
        }

        if (!answered) {
            submitCurrentAnswer();
            return;
        }

        if (currentQuestion < questions.length - 1) {
            currentQuestion += 1;
            showQuestion();
        } else {
            finishAssessment(false);
        }
    });

    /* =====================================================
       16. INITIALISE
       ===================================================== */

    updateQuizDashboard();

    if (questionBank.length < QUESTIONS_PER_ATTEMPT) {
        quizQuestion.textContent =
            "The question bank is unavailable or contains fewer than 10 questions. Please check questions.js.";

        quizButton.disabled = true;
        timerElement.textContent = "--:--";

        console.error("SCAMSHIELD question bank missing or too small.");
        return;
    }

    startNewAttempt();

    console.log("Scanner, Advanced Quiz and Student Dashboard initialised.");

});
