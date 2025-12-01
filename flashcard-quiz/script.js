// DOM 요소 선택
const container = document.querySelector('.container');
const flashcardContainer = document.getElementById('flashcard-container');
const cardStatus = document.getElementById('card-status');
const nextBtn = document.getElementById('next-btn');
const feedbackButtons = document.getElementById('feedback-buttons');
const correctBtn = document.getElementById('correct-btn');
const wrongBtn = document.getElementById('wrong-btn');
const resultsScreen = document.getElementById('results-screen');
const finalScore = document.getElementById('final-score');
const startWrongBtn = document.getElementById('start-wrong-btn');
const resetBtn = document.getElementById('reset-btn');

let allQuestions = []; // 전체 퀴즈 데이터
let currentQuestions = []; // 현재 세션에서 사용되는 퀴즈 데이터 (오답 노트 시 변경됨)
let currentCardIndex = 0; // 현재 표시 중인 카드의 인덱스
let score = 0; // 맞춘 문제 수
let wrongAnswers = []; // 오답으로 기록된 문제 객체 배열

// 카드의 상태를 추적하기 위한 플래그
let isFlipped = false;
let isAnswered = false;

/**
 * 퀴즈 데이터를 JSON 파일에서 불러오는 비동기 함수
 */
async function fetchQuestions() {
    try {
        const response = await fetch('questions.json');
        if (!response.ok) {
            throw new Error(`HTTP 오류! 상태: ${response.status}`);
        }
        allQuestions = await response.json();
        
        // 초기에는 전체 문제를 현재 문제로 설정하고 퀴즈를 시작합니다.
        currentQuestions = [...allQuestions]; 
        startQuiz();

    } catch (error) {
        console.error("퀴즈 데이터를 불러오는 중 오류 발생:", error);
        flashcardContainer.innerHTML = '<p>⚠️ 퀴즈 데이터를 불러올 수 없습니다.</p>';
        nextBtn.disabled = true;
    }
}

/**
 * 퀴즈 세션을 초기화하고 첫 카드를 표시합니다.
 */
function startQuiz() {
    currentCardIndex = 0;
    score = 0;
    wrongAnswers = [];
    isFlipped = false;
    isAnswered = false;
    
    // 화면 요소 초기화 및 표시/숨김 처리
    resultsScreen.classList.add('hidden');
    feedbackButtons.classList.add('hidden');
    flashcardContainer.classList.remove('hidden');
    nextBtn.classList.remove('hidden');
    
    if (currentQuestions.length > 0) {
        displayCard(currentCardIndex);
        updateNextButtonState();
    } else {
        // 오답 노트 시작 시 오답이 없는 경우 처리
        flashcardContainer.innerHTML = '<p>🎉 모든 문제를 다 맞추셨습니다!</p>';
        nextBtn.classList.add('hidden');
    }
}

/**
 * 특정 인덱스의 카드를 화면에 표시하는 함수
 * @param {number} index - 표시할 퀴즈의 인덱스
 */
function displayCard(index) {
    if (index >= 0 && index < currentQuestions.length) {
        const cardData = currentQuestions[index];
        
        // 상태 플래그 초기화
        isFlipped = false;
        isAnswered = false;
        
        flashcardContainer.innerHTML = ''; // 이전 카드 및 피드백 아이콘 제거
        
        const flashcard = document.createElement('div');
        flashcard.classList.add('flashcard');
        
        const front = document.createElement('div');
        front.classList.add('face', 'front');
        front.textContent = cardData.question;
        
        const back = document.createElement('div');
        back.classList.add('face', 'back');
        back.textContent = cardData.answer;
        
        flashcard.appendChild(front);
        flashcard.appendChild(back);
        
        // 카드 클릭 이벤트 리스너
        flashcard.addEventListener('click', () => {
            if (!isFlipped) {
                flashcard.classList.add('flipped');
                isFlipped = true;
                feedbackButtons.classList.remove('hidden');
                updateNextButtonState();
            }
        });

        flashcardContainer.appendChild(flashcard);
        
        // 상태 표시 업데이트
        cardStatus.textContent = `${index + 1} / ${currentQuestions.length}`;
        
        feedbackButtons.classList.add('hidden');
        updateNextButtonState();
    }
}

/**
 * '정답' 또는 '오답' 선택 시 호출되는 함수
 * @param {boolean} isCorrect - true면 정답, false면 오답
 */
function recordAnswer(isCorrect) {
    if (isAnswered) return;
    
    isAnswered = true;
    
    if (isCorrect) {
        score++;
        showFeedbackIcon(true); // 정답 피드백 표시
    } else {
        wrongAnswers.push(currentQuestions[currentCardIndex]);
        showFeedbackIcon(false); // 오답 피드백 표시
    }
    
    // 피드백 버튼 숨기기
    feedbackButtons.classList.add('hidden');
    
    // '다음' 버튼 활성화 (사용자가 직접 다음으로 넘어가도록 유도)
    updateNextButtonState();
}

/**
 * 정답/오답 피드백 아이콘을 화면에 표시하는 함수
 * @param {boolean} isCorrect - true면 초록색 O, false면 빨간색 X
 */
function showFeedbackIcon(isCorrect) {
    // 기존 아이콘이 있다면 제거합니다. (단일 피드백 보장)
    const existingIcon = flashcardContainer.querySelector('.feedback-icon');
    if (existingIcon) {
        existingIcon.remove();
    }
    
    const icon = document.createElement('div');
    icon.classList.add('feedback-icon');
    
    if (isCorrect) {
        icon.classList.add('correct');
        icon.textContent = 'O'; // 초록색 동그라미
    } else {
        icon.classList.add('wrong');
        icon.textContent = 'X'; // 빨간색 X
    }
    
    // 카드 컨테이너에 아이콘 추가 (카드 위에 겹쳐서 보이게 됨)
    flashcardContainer.appendChild(icon);
}

/**
 * '다음 문제' 버튼의 활성화 상태를 업데이트합니다. (이전과 동일)
 */
function updateNextButtonState() {
    if (currentCardIndex < currentQuestions.length) {
        nextBtn.disabled = !(isFlipped && isAnswered);
    } else {
        nextBtn.disabled = true;
    }
}

/**
 * '다음 문제' 버튼 클릭 핸들러
 */
function nextCard() {
    if (isFlipped && isAnswered) {
        // 기존에 표시된 피드백 아이콘을 제거합니다.
        const existingIcon = flashcardContainer.querySelector('.feedback-icon');
        if (existingIcon) {
            existingIcon.remove();
        }
        
        currentCardIndex++;
        
        if (currentCardIndex < currentQuestions.length) {
            displayCard(currentCardIndex);
        } else {
            showResults();
        }
    }
}

/**
 * 최종 결과 화면을 표시하는 함수
 */
function showResults() {
    flashcardContainer.classList.add('hidden');
    nextBtn.classList.add('hidden');
    feedbackButtons.classList.add('hidden');
    
    resultsScreen.classList.remove('hidden');
    
    const total = currentQuestions.length;
    finalScore.innerHTML = `총 ${total}문제 중 **${score}개** 정답! (${total - score}개 오답)`;
    
    // 오답이 없으면 '오답 노트 시작' 버튼을 비활성화
    startWrongBtn.disabled = wrongAnswers.length === 0;
    
    // 오답 노트 시작 버튼의 텍스트 업데이트
    startWrongBtn.textContent = wrongAnswers.length > 0 
        ? `오답 노트 시작 (${wrongAnswers.length}문제)`
        : `오답이 없습니다!`;
}

/**
 * '오답 노트 시작' 버튼 클릭 핸들러
 */
function startWrongQuiz() {
    if (wrongAnswers.length > 0) {
        currentQuestions = [...wrongAnswers]; // 현재 문제를 오답 목록으로 교체
        startQuiz(); // 퀴즈 재시작
    }
}

/**
 * '처음부터 리셋' 버튼 클릭 핸들러
 */
function resetQuiz() {
    currentQuestions = [...allQuestions]; // 전체 문제로 복원
    startQuiz(); // 퀴즈 재시작
}


// --- 이벤트 리스너 연결 (이전과 동일) ---
nextBtn.addEventListener('click', nextCard);
correctBtn.addEventListener('click', () => recordAnswer(true));
wrongBtn.addEventListener('click', () => recordAnswer(false));

startWrongBtn.addEventListener('click', startWrongQuiz);
resetBtn.addEventListener('click', resetQuiz);

// 웹사이트 로드 시 퀴즈 데이터 로드 시작
fetchQuestions();