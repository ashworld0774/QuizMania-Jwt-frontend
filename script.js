// ===== CONFIG & GLOBAL STATE =====
const API_BASE = 'https://quizmania-jwt-b.onrender.com';

let quizzes = [];
let currentUser = null;
let authToken = null;
let currentQuiz = null;
let currentQuestionIndex = 0;
let userAnswers = [];


// ===== NAVBAR UPDATE (USERNAME + LOGIN / LOGOUT) =====
function updateNavbar() {
  const loginLink = document.getElementById('navLogin');
  const logoutItem = document.getElementById('navLogoutItem');
  const greeting = document.getElementById('navUserGreeting');

  if (!loginLink || !logoutItem || !greeting) return;

  if (currentUser && authToken) {
    // Brand ke bagal greeting
    greeting.textContent = `Hi, ${currentUser.name}`;
    greeting.classList.remove('d-none');

    // Right side: Login link se bas home pe le jao
    loginLink.onclick = (e) => {
      e.preventDefault();
      showScreen('home', loginLink);
    };
    logoutItem.classList.remove('d-none');
  } else {
    greeting.textContent = '';
    greeting.classList.add('d-none');

    loginLink.textContent = 'Login';
    loginLink.onclick = (e) => {
      e.preventDefault();
      showScreen('auth', loginLink);
    };
    logoutItem.classList.add('d-none');
  }
}


// ===== SCREEN SWITCHING (NAV + SECTIONS) =====
function showScreen(screenId, el) {
  document.querySelectorAll('.screen').forEach(screen => screen.classList.add('d-none'));
  document.getElementById(screenId).classList.remove('d-none');

  // Show heroLottie only when home is active
  if (screenId === 'home') {
    document.getElementById('heroLottie')?.classList.remove('d-none');
  }

  document.querySelectorAll('.nav-link').forEach(link => link.classList.remove('active'));
  if (el) el.classList.add('active');

  if (screenId === 'quizList') loadQuizList();
  if (screenId === 'createQuiz') initQuizForm();
}

// ===== QUIZ LIST (GET /api/quizzes) =====
async function loadQuizList() {
  try {
    const res = await fetch(`${API_BASE}/api/quizzes`);
    if (!res.ok) {
      console.error('QUIZ LIST ERROR', res.status);
      alert('Failed to load quizzes');
      return;
    }

    const data = await res.json(); // [{id,title,description,questions,creatorId}]
    quizzes = data;

    const container = document.getElementById('quizListContainer');
    container.innerHTML = '';

    if (quizzes.length === 0) {
      container.innerHTML = '<p class="text-muted">No quizzes available yet.</p>';
      return;
    }

    quizzes.forEach(quiz => {
      const col = document.createElement('div');
      col.className = 'col-md-6 col-lg-4 mb-4';
      col.innerHTML = `
        <div class="card h-100 shadow-sm">
          <div class="card-body">
            <h5 class="card-title fw-bold">${quiz.title}</h5>
            <p class="card-text text-muted">${quiz.description || ''}</p>
            <p class="small text-muted">${quiz.questions} questions</p>
          </div>
          <div class="card-footer bg-transparent">
            <button class="btn btn-primary w-100" onclick="startQuiz(${quiz.id})">
              Take Quiz
            </button>
          </div>
        </div>
      `;
      container.appendChild(col);
    });
  } catch (err) {
    console.error('QUIZ LIST FETCH ERROR', err);
    alert('Network error loading quizzes');
  }
}


// ===== QUIZ CREATION FORM (UI ONLY) =====
function initQuizForm() {
  const container = document.getElementById('questionsContainer');
  if (container.children.length === 0) addQuestion();
}

function addQuestion() {
  const container = document.getElementById('questionsContainer');
  const questionNum = container.children.length + 1;

  const questionDiv = document.createElement('div');
  questionDiv.className = 'question-block mb-4 p-4 border rounded bg-light';
  questionDiv.innerHTML = `
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h5>Question ${questionNum}</h5>
      <button type="button" class="btn btn-sm btn-outline-danger"
              onclick="this.parentElement.parentElement.remove()">Remove</button>
    </div>
    <div class="mb-3">
      <label class="form-label">Question Text *</label>
      <textarea class="form-control" rows="2" required></textarea>
    </div>
    <div class="row">
      <div class="col-md-3 mb-2">
        <label class="form-label small">Option A *</label>
        <input type="text" class="form-control option-input" required>
      </div>
      <div class="col-md-3 mb-2">
        <label class="form-label small">Option B *</label>
        <input type="text" class="form-control option-input" required>
      </div>
      <div class="col-md-3 mb-2">
        <label class="form-label small">Option C *</label>
        <input type="text" class="form-control option-input" required>
      </div>
      <div class="col-md-3 mb-2">
        <label class="form-label small">Option D *</label>
        <input type="text" class="form-control option-input" required>
      </div>
    </div>
    <div class="mt-3">
      <label class="form-label">Correct Answer:</label>
      <div class="btn-group w-100" role="group">
        <input type="radio" class="btn-check" name="correct-${questionNum}" id="correctA-${questionNum}" value="0" required>
        <label class="btn btn-outline-success" for="correctA-${questionNum}">A</label>
        <input type="radio" class="btn-check" name="correct-${questionNum}" id="correctB-${questionNum}" value="1" required>
        <label class="btn btn-outline-success" for="correctB-${questionNum}">B</label>
        <input type="radio" class="btn-check" name="correct-${questionNum}" id="correctC-${questionNum}" value="2" required>
        <label class="btn btn-outline-success" for="correctC-${questionNum}">C</label>
        <input type="radio" class="btn-check" name="correct-${questionNum}" id="correctD-${questionNum}" value="3" required>
        <label class="btn btn-outline-success" for="correctD-${questionNum}">D</label>
      </div>
    </div>
  `;
  container.appendChild(questionDiv);
}


// ===== QUIZ CREATION (POST /api/quizzes with JWT) =====
document.getElementById('quizForm')?.addEventListener('submit', async function (e) {
  e.preventDefault();

  if (!authToken || !currentUser) {
    alert('Please login to create quizzes');
    showScreen('auth');
    return;
  }

  const title = document.getElementById('quizTitle').value;
  const description = document.getElementById('quizDesc').value;

  const questionsData = [];
  document.querySelectorAll('.question-block').forEach(block => {
    const text = block.querySelector('textarea').value;
    const options = Array.from(block.querySelectorAll('.option-input')).map(i => i.value);
    const correctRadio = block.querySelector('input[type="radio"]:checked');
    const correct = parseInt(correctRadio?.value || -1);

    if (text && options.every(o => o) && correct >= 0) {
      questionsData.push({ text, options, correct });
    }
  });

  if (questionsData.length === 0) {
    alert('Please add at least one valid question');
    return;
  }

  try {
    const res = await fetch(`${API_BASE}/api/quizzes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify({ title, description, questionsData })
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      alert(data.message || 'Failed to create quiz');
      return;
    }

    alert('Quiz created successfully!');
    showScreen('quizList');
    loadQuizList();
  } catch (err) {
    console.error('CREATE QUIZ ERROR', err);
    alert('Network error creating quiz');
  }
});


// ===== QUIZ PLAY (GET /api/quizzes/:id) =====
async function startQuiz(quizId) {
  try {
    const res = await fetch(`${API_BASE}/api/quizzes/${quizId}`);
    if (!res.ok) {
      alert('Failed to load quiz');
      return;
    }
    currentQuiz = await res.json();
    currentQuestionIndex = 0;
    userAnswers = new Array(currentQuiz.questionsData.length).fill(-1);
    showScreen('quizPlay');
    loadQuestion();
  } catch (err) {
    console.error('START QUIZ ERROR', err);
    alert('Network error starting quiz');
  }
}

function loadQuestion() {
  const question = currentQuiz.questionsData[currentQuestionIndex];
  document.getElementById('questionText').textContent = question.text;

  const container = document.getElementById('optionsContainer');
  container.innerHTML = '';

  question.options.forEach((option, index) => {
    const div = document.createElement('div');
    div.className = 'form-check mb-3';
    div.innerHTML = `
      <input class="form-check-input" type="radio" name="option" id="opt${index}" value="${index}"
             ${userAnswers[currentQuestionIndex] === index ? 'checked' : ''}>
      <label class="form-check-label fs-5" for="opt${index}">${option}</label>
    `;
    container.appendChild(div);
  });

  const progress = ((currentQuestionIndex + 1) / currentQuiz.questionsData.length) * 100;
  document.getElementById('progressBar').style.width = `${progress}%`;
  document.getElementById('progressText').textContent =
    `Question ${currentQuestionIndex + 1} of ${currentQuiz.questionsData.length}`;

  document.getElementById('prevBtn').classList.toggle('d-none', currentQuestionIndex === 0);
  document.getElementById('nextBtn').textContent =
    currentQuestionIndex === currentQuiz.questionsData.length - 1 ? 'Finish Quiz' : 'Next';
}

function saveAnswer() {
  const selected = document.querySelector('input[name="option"]:checked');
  if (selected) {
    userAnswers[currentQuestionIndex] = parseInt(selected.value);
  }
}

function nextQuestion() {
  saveAnswer();
  if (currentQuestionIndex < currentQuiz.questionsData.length - 1) {
    currentQuestionIndex++;
    loadQuestion();
  } else {
    showResults();
  }
}

function previousQuestion() {
  saveAnswer();
  currentQuestionIndex--;
  loadQuestion();
}


// ===== RESULTS SCREEN =====
function showResults() {
  let score = 0;
  currentQuiz.questionsData.forEach((q, i) => {
    if (userAnswers[i] === q.correct) score++;
  });
  const percentage = Math.round((score / currentQuiz.questionsData.length) * 100);

  document.getElementById('finalScore').textContent =
    `${score}/${currentQuiz.questionsData.length}`;
  document.getElementById('scoreText').textContent =
    `${percentage}% - ${percentage >= 70 ? 'Excellent!' : percentage >= 50 ? 'Good job!' : 'Keep practicing!'}`;

  const detailsContainer = document.getElementById('resultsDetails');
  detailsContainer.innerHTML = '';

  currentQuiz.questionsData.forEach((question, index) => {
    const isCorrect = userAnswers[index] === question.correct;
    const div = document.createElement('div');
    div.className =
      `mb-4 p-3 border rounded ` +
      (isCorrect ? 'border-success bg-success-subtle' : 'border-danger bg-danger-subtle');
    div.innerHTML = `
      <div class="d-flex justify-content-between align-items-start mb-2">
        <strong>Q${index + 1}:</strong>
        <span class="badge ${isCorrect ? 'bg-success' : 'bg-danger'}">
          ${isCorrect ? '✅ Correct' : '❌ Wrong'}
        </span>
      </div>
      <p class="mb-2">${question.text}</p>
      <div><strong>Your answer:</strong> ${question.options[userAnswers[index]] || 'No answer'}</div>
      <div class="mt-2"><strong>Correct:</strong> ${question.options[question.correct]}</div>
    `;
    detailsContainer.appendChild(div);
  });

  showScreen('quizResults');
}


// ===== AUTH: LOGIN & REGISTER (JWT) =====
document.getElementById('loginForm')?.addEventListener('submit', async function (e) {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPassword').value;

  try {
    const res = await fetch(`${API_BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      alert(data.message || 'Login failed');
      return;
    }

const data = await res.json();
authToken = data.token;
currentUser = data.user;

// save to localStorage
localStorage.setItem('authToken', authToken);
localStorage.setItem('currentUser', JSON.stringify(currentUser));

alert('Login successful!');
updateNavbar();
showScreen('home');

  } catch (err) {
    console.error('LOGIN ERROR', err);
    alert('Network error');
  }
});

document.getElementById('registerForm')?.addEventListener('submit', async function (e) {
  e.preventDefault();
  const name = document.getElementById('regName').value;
  const email = document.getElementById('regEmail').value;
  const password = document.getElementById('regPassword').value;

  try {
    const res = await fetch(`${API_BASE}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password })
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      alert(data.message || 'Registration failed');
      return;
    }

const data = await res.json();
authToken = data.token;
currentUser = data.user;

localStorage.setItem('authToken', authToken);
localStorage.setItem('currentUser', JSON.stringify(currentUser));

alert('Registration successful!');
updateNavbar();
showScreen('home');
  } catch (err) {
    console.error('REGISTER ERROR', err);
    alert('Network error');
  }
});


// ===== LOGOUT =====
function logout() {
  authToken = null;
  currentUser = null;
  localStorage.removeItem('authToken');
  localStorage.removeItem('currentUser');
  alert('Logged out');
  updateNavbar();
  showScreen('home');
}

// ===== INIT ON PAGE LOAD =====
document.addEventListener('DOMContentLoaded', function () {
  const savedToken = localStorage.getItem('authToken');
  const savedUser = localStorage.getItem('currentUser');

  if (savedToken && savedUser) {
    authToken = savedToken;
    try {
      currentUser = JSON.parse(savedUser);
    } catch {
      currentUser = null;
    }
  }

  updateNavbar();
  showScreen('home');
});

