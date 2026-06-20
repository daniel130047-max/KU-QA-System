// ==========================================
// 1. Storage Utilities (LocalStorage)
// ==========================================
const db = {
  getUsers: () => JSON.parse(localStorage.getItem('users')) || [],
  saveUser: (user) => {
    const users = db.getUsers();
    user.id = Date.now().toString();
    users.push(user);
    localStorage.setItem('users', JSON.stringify(users));
  },
  findUser: (username, password) => db.getUsers().find(u => u.username === username && u.password === password),
  
  getQuestions: () => JSON.parse(localStorage.getItem('questions')) || [],
  saveQuestion: (q) => {
    const questions = db.getQuestions();
    q.id = Date.now().toString();
    q.createdAt = new Date().toISOString();
    q.status = 'WAITING';
    questions.push(q);
    localStorage.setItem('questions', JSON.stringify(questions));
  },
  updateQuestion: (updatedQ) => {
    const questions = db.getQuestions();
    const idx = questions.findIndex(q => q.id === updatedQ.id);
    if(idx !== -1) {
      questions[idx] = updatedQ;
      localStorage.setItem('questions', JSON.stringify(questions));
    }
  },

  getCurrentUser: () => JSON.parse(localStorage.getItem('currentUser')) || null,
  setCurrentUser: (user) => localStorage.setItem('currentUser', JSON.stringify(user)),
  logout: () => localStorage.removeItem('currentUser')
};

// ==========================================
// 2. State & Router
// ==========================================
const appContent = document.getElementById('app-content');
const navbar = document.getElementById('navbar');
const SUBJECTS = ['국어', '영어', '수학', '사회', '과학'];

let state = {
  view: 'login', // login, signup, student, teacher, answered
  user: db.getCurrentUser(),
  questions: db.getQuestions()
};

function render() {
  state.user = db.getCurrentUser();
  state.questions = db.getQuestions();

  // Route Guard
  if (!state.user && state.view !== 'signup' && state.view !== 'login') {
    state.view = 'login';
  } else if (state.user && (state.view === 'login' || state.view === 'signup')) {
    state.view = state.user.role === 'STUDENT' ? 'student' : 'teacher';
  }

  // Update Navbar
  if (state.user) {
    navbar.style.display = 'block';
    document.getElementById('nav-user-info').innerHTML = `<strong>${state.user.username}</strong>님 (${state.user.role === 'STUDENT' ? '학생' : '선생님'})`;
    document.getElementById('nav-dashboard').className = `nav-link ${state.view === 'student' || state.view === 'teacher' ? 'active' : ''}`;
    document.getElementById('nav-answered').className = `nav-link ${state.view === 'answered' ? 'active' : ''}`;
  } else {
    navbar.style.display = 'none';
  }

  // Render View
  appContent.innerHTML = '';
  switch(state.view) {
    case 'login': appContent.appendChild(views.login()); break;
    case 'signup': appContent.appendChild(views.signup()); break;
    case 'student': appContent.appendChild(views.studentDashboard()); break;
    case 'teacher': appContent.appendChild(views.teacherDashboard()); break;
    case 'answered': appContent.appendChild(views.answeredQuestions()); break;
  }
}

// ==========================================
// 3. Views
// ==========================================
const createElement = (html) => {
  const div = document.createElement('div');
  div.innerHTML = html.trim();
  return div.firstChild;
};

const views = {
  login: () => {
    const el = createElement(`
      <div class="auth-container">
        <div class="card auth-card glass">
          <h2 class="auth-title">로그인</h2>
          <form id="login-form">
            <div class="input-group">
              <label class="input-label">아이디</label>
              <input type="text" id="l-username" class="input-field" required placeholder="아이디">
            </div>
            <div class="input-group">
              <label class="input-label">비밀번호</label>
              <input type="password" id="l-password" class="input-field" required placeholder="비밀번호">
            </div>
            <div id="login-error" class="error-msg"></div>
            <button type="submit" class="btn btn-primary" style="width: 100%; margin-top: 1rem;">로그인</button>
          </form>
          <div class="auth-toggle">계정이 없으신가요? <a id="go-signup">회원가입</a></div>
        </div>
      </div>
    `);

    el.querySelector('#go-signup').onclick = () => { state.view = 'signup'; render(); };
    el.querySelector('#login-form').onsubmit = (e) => {
      e.preventDefault();
      const user = db.findUser(e.target['l-username'].value, e.target['l-password'].value);
      if (user) {
        db.setCurrentUser(user);
        render();
      } else {
        el.querySelector('#login-error').innerText = '아이디 또는 비밀번호가 틀렸습니다.';
      }
    };
    return el;
  },

  signup: () => {
    const el = createElement(`
      <div class="auth-container" style="padding-bottom: 50px;">
        <div class="card auth-card glass">
          <h2 class="auth-title">회원가입</h2>
          <form id="signup-form">
            <div class="input-group">
              <label class="input-label">유저 역할</label>
              <div style="display: flex; gap: 1rem;">
                <label class="checkbox-label"><input type="radio" name="role" value="STUDENT" checked> 학생</label>
                <label class="checkbox-label"><input type="radio" name="role" value="TEACHER"> 선생</label>
              </div>
            </div>
            <div class="input-group">
              <label class="input-label">아이디</label>
              <input type="text" id="s-username" class="input-field" required>
            </div>
            <div class="input-group">
              <label class="input-label">비밀번호</label>
              <input type="password" id="s-password" class="input-field" required>
            </div>
            <div class="input-group" id="subject-group" style="display: none;">
              <label class="input-label">답변 가능한 과목 (복수 선택)</label>
              <div class="checkbox-group">
                ${SUBJECTS.map(s => `<label class="checkbox-label"><input type="checkbox" value="${s}"> ${s}</label>`).join('')}
              </div>
            </div>
            <div id="signup-error" class="error-msg"></div>
            <button type="submit" class="btn btn-primary" style="width: 100%; margin-top: 1rem;">가입하기</button>
          </form>
          <div class="auth-toggle">이미 계정이 있으신가요? <a id="go-login">로그인</a></div>
        </div>
      </div>
    `);

    const roleRadios = el.querySelectorAll('input[name="role"]');
    const subjectGroup = el.querySelector('#subject-group');
    
    roleRadios.forEach(r => r.onchange = () => {
      subjectGroup.style.display = r.value === 'TEACHER' ? 'block' : 'none';
    });

    el.querySelector('#go-login').onclick = () => { state.view = 'login'; render(); };
    el.querySelector('#signup-form').onsubmit = (e) => {
      e.preventDefault();
      const role = el.querySelector('input[name="role"]:checked').value;
      const username = e.target['s-username'].value;
      const password = e.target['s-password'].value;
      
      if(db.getUsers().find(u => u.username === username)) {
        el.querySelector('#signup-error').innerText = '이미 존재하는 아이디입니다.'; return;
      }

      let subjects = [];
      if(role === 'TEACHER') {
        el.querySelectorAll('#subject-group input:checked').forEach(cb => subjects.push(cb.value));
        if(subjects.length === 0) { el.querySelector('#signup-error').innerText = '과목을 1개 이상 선택하세요.'; return; }
      }

      db.saveUser({ username, password, role, subjects });
      alert('가입 성공! 로그인해주세요.');
      state.view = 'login';
      render();
    };
    return el;
  },

  studentDashboard: () => {
    const myQuestions = state.questions.filter(q => q.studentId === state.user.id).reverse();
    
    const el = createElement(`
      <div>
        <div class="dashboard-header">
          <h1 class="dashboard-title">내 질문 목록</h1>
          <button id="btn-new-q" class="btn btn-primary">+ 새 질문 작성</button>
        </div>

        <div id="q-modal" class="card glass" style="display: none; margin-bottom: 2rem;">
          <h2 style="margin-bottom: 1.5rem;">새 질문 작성</h2>
          <form id="q-form">
            <div class="input-group">
              <label class="input-label">과목</label>
              <select id="q-sub" class="input-field">${SUBJECTS.map(s => `<option value="${s}">${s}</option>`).join('')}</select>
            </div>
            <div class="input-group">
              <label class="input-label">제목</label>
              <input id="q-title" class="input-field" required>
            </div>
            <div class="input-group">
              <label class="input-label">내용</label>
              <textarea id="q-content" class="input-field" required></textarea>
            </div>
            <div style="display:flex; gap:1rem; justify-content:flex-end;">
              <button type="button" id="btn-cancel-q" class="btn btn-outline">취소</button>
              <button type="submit" class="btn btn-primary">등록</button>
            </div>
          </form>
        </div>

        <div class="card">
          ${myQuestions.length === 0 ? '<div class="empty-state">질문이 없습니다.</div>' : `
            <div class="question-list">
              ${myQuestions.map(q => `
                <div class="question-item card hover-scale" style="border:1px solid var(--border-color); box-shadow:var(--shadow-sm);">
                  <div class="question-subject">${q.subject}</div>
                  <div class="question-title">${q.title}</div>
                  <div class="question-meta" style="margin-bottom: 1rem;">${q.content}</div>
                  <div><span class="badge ${q.status==='WAITING'?'badge-waiting':'badge-answered'}">${q.status==='WAITING'?'답변 기다림':'답변 완료'}</span></div>
                </div>
              `).join('')}
            </div>
          `}
        </div>
      </div>
    `);

    const qModal = el.querySelector('#q-modal');
    el.querySelector('#btn-new-q').onclick = () => qModal.style.display = 'block';
    el.querySelector('#btn-cancel-q').onclick = () => qModal.style.display = 'none';
    
    el.querySelector('#q-form').onsubmit = (e) => {
      e.preventDefault();
      db.saveQuestion({
        studentId: state.user.id,
        studentName: state.user.username,
        subject: el.querySelector('#q-sub').value,
        title: el.querySelector('#q-title').value,
        content: el.querySelector('#q-content').value,
        answerContent: '', teacherId: null, teacherName: null
      });
      render();
    };

    return el;
  },

  teacherDashboard: () => {
    const waiting = state.questions.filter(q => q.status === 'WAITING' && state.user.subjects.includes(q.subject));
    
    const el = createElement(`
      <div>
        <div class="dashboard-header"><h1 class="dashboard-title">답변 대기 중인 질문</h1></div>
        <div class="card">
          ${waiting.length === 0 ? `<div class="empty-state">답변할 질문이 없습니다.<br>(설정 과목: ${state.user.subjects.join(', ')})</div>` : `
            <div class="question-list">
              ${waiting.map(q => `
                <div class="card hover-scale" style="border:1px solid var(--border-color);">
                  <div class="question-subject">${q.subject}</div>
                  <div class="question-title">${q.title}</div>
                  <div class="question-meta" style="margin-bottom:1rem;">작성자: ${q.studentName}</div>
                  <div style="background:var(--bg-color); padding:1rem; border-radius:var(--radius); margin-bottom:1rem;">${q.content}</div>
                  
                  <div id="ans-area-${q.id}" style="display:none; border-top:1px solid var(--border-color); padding-top:1rem;">
                    <textarea id="ans-text-${q.id}" class="input-field" style="width:100%; margin-bottom:1rem;" placeholder="답변을 작성하세요..."></textarea>
                    <div style="display:flex; justify-content:flex-end; gap:1rem;">
                      <button class="btn btn-outline cancel-ans" data-id="${q.id}">취소</button>
                      <button class="btn btn-primary submit-ans" data-id="${q.id}">완료</button>
                    </div>
                  </div>
                  <button class="btn btn-primary open-ans" id="btn-open-${q.id}" data-id="${q.id}">답변하기</button>
                </div>
              `).join('')}
            </div>
          `}
        </div>
      </div>
    `);

    el.querySelectorAll('.open-ans').forEach(btn => btn.onclick = (e) => {
      const id = e.target.dataset.id;
      el.querySelector(`#ans-area-${id}`).style.display = 'block';
      e.target.style.display = 'none';
    });

    el.querySelectorAll('.cancel-ans').forEach(btn => btn.onclick = (e) => {
      const id = e.target.dataset.id;
      el.querySelector(`#ans-area-${id}`).style.display = 'none';
      el.querySelector(`#btn-open-${id}`).style.display = 'inline-flex';
    });

    el.querySelectorAll('.submit-ans').forEach(btn => btn.onclick = (e) => {
      const id = e.target.dataset.id;
      const text = el.querySelector(`#ans-text-${id}`).value;
      if(!text) return;

      const q = state.questions.find(qx => qx.id === id);
      q.status = 'ANSWERED';
      q.answerContent = text;
      q.teacherId = state.user.id;
      q.teacherName = state.user.username;
      db.updateQuestion(q);
      
      alert('답변이 등록되었습니다!');
      render();
    });

    return el;
  },

  answeredQuestions: () => {
    const answered = state.questions.filter(q => q.status === 'ANSWERED').reverse();
    
    return createElement(`
      <div>
        <div class="dashboard-header"><h1 class="dashboard-title">답변 완료된 질문들</h1></div>
        <div class="card">
          ${answered.length === 0 ? '<div class="empty-state">아직 완료된 답변이 없습니다.</div>' : `
            <div class="question-list">
              ${answered.map(q => `
                <div class="card" style="border:1px solid var(--border-color); margin-bottom:1rem;">
                  <div style="border-bottom:1px solid var(--border-color); padding-bottom:1rem; margin-bottom:1rem;">
                    <div class="question-subject">${q.subject}</div>
                    <div class="question-title">${q.title}</div>
                    <div class="question-meta">질문자: ${q.studentName}</div>
                    <div style="margin-top:0.5rem;">${q.content}</div>
                  </div>
                  <div style="background:#f0f9ff; padding:1rem; border-radius:var(--radius);">
                    <div style="font-weight:600; color:var(--secondary); margin-bottom:0.5rem;">✓ ${q.teacherName} 선생님의 답변</div>
                    <div>${q.answerContent}</div>
                  </div>
                </div>
              `).join('')}
            </div>
          `}
        </div>
      </div>
    `);
  }
};

// ==========================================
// 4. Navbar Listeners
// ==========================================
document.getElementById('nav-dashboard').onclick = (e) => {
  e.preventDefault();
  state.view = state.user.role === 'STUDENT' ? 'student' : 'teacher';
  render();
};
document.getElementById('nav-answered').onclick = (e) => {
  e.preventDefault();
  state.view = 'answered';
  render();
};
document.getElementById('nav-brand').onclick = (e) => {
  e.preventDefault();
  if(state.user) { state.view = state.user.role === 'STUDENT' ? 'student' : 'teacher'; render(); }
};
document.getElementById('btn-logout').onclick = () => {
  db.logout();
  state.view = 'login';
  render();
};

// Start
render();
