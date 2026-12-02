
/* =====================================
   1. Supabase 연결 설정
===================================== */

const SUPABASE_URL = "https://cgelaqyuqdbgvpgunaui.supabase.co";
const SUPABASE_KEY = "sb_publishable_CgAFEWAgD7kTVDKazFBjqQ_H9QTwyzq";

const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);


/* =====================================
   2. HTML 요소 가져오기
===================================== */

const authSection = document.getElementById("auth-section");
const appSection = document.getElementById("app-section");

const authTitle = document.getElementById("auth-title");
const authEmail = document.getElementById("auth-email");
const authPassword = document.getElementById("auth-password");

const authButton = document.getElementById("auth-button");
const authSwitchButton = document.getElementById("auth-switch-button");
const authSwitchText = document.getElementById("auth-switch-text");
const authMessage = document.getElementById("auth-message");

const logoutButton = document.getElementById("logout-button");
const userEmail = document.getElementById("user-email");

const dateInput = document.getElementById("date");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const contentInput = document.getElementById("content");
const amountInput = document.getElementById("amount");
const addButton = document.getElementById("add-button");

const transactionList = document.getElementById("transaction-list");
const transactionCount = document.getElementById("transaction-count");
const deleteAllButton = document.getElementById("delete-all-button");

const totalIncome = document.getElementById("total-income");
const totalExpense = document.getElementById("total-expense");
const totalBalance = document.getElementById("total-balance");
const balanceWarning = document.getElementById("balance-warning");


/* =====================================
   3. 회원가입 / 로그인 상태
===================================== */

let isSignUpMode = false;
let currentUser = null;


/* =====================================
   4. 카테고리 설정
===================================== */

const categoryData = {
    "수입": [
        { name: "월급", emoji: "💼" },
        { name: "용돈", emoji: "💰" },
        { name: "기타", emoji: "📌" }
    ],
    "지출": [
        { name: "식비", emoji: "🍚" },
        { name: "교통", emoji: "🚌" },
        { name: "쇼핑", emoji: "🛍️" },
        { name: "생활", emoji: "🏠" },
        { name: "기타", emoji: "📌" }
    ]
};


/* =====================================
   5. 거래 내역 저장 배열
===================================== */

let transactions = [];


/* =====================================
   6. 로그인 / 회원가입 화면 전환
===================================== */

authSwitchButton.addEventListener("click", function() {

    isSignUpMode = !isSignUpMode;

    authMessage.textContent = "";
    authPassword.value = "";

    if (isSignUpMode) {
        authTitle.textContent = "회원가입";
        authButton.textContent = "회원가입";
        authSwitchText.textContent = "이미 회원이신가요?";
        authSwitchButton.textContent = "로그인";
    } else {
        authTitle.textContent = "로그인";
        authButton.textContent = "로그인";
        authSwitchText.textContent = "아직 회원이 아니신가요?";
        authSwitchButton.textContent = "회원가입";
    }

});


/* =====================================
   7. 회원가입 / 로그인 실행
===================================== */

authButton.addEventListener("click", async function() {

    const email = authEmail.value.trim();
    const password = authPassword.value;

    if (!email || !password) {
        authMessage.textContent = "이메일과 비밀번호를 입력해주세요.";
        return;
    }

    authButton.disabled = true;
    authButton.textContent = "처리 중...";

    authMessage.textContent = "";

    try {

        if (isSignUpMode) {

            const { data, error } = await db.auth.signUp({
                email: email,
                password: password
            });

            if (error) {
                throw error;
            }

            if (!data.session) {
                authMessage.style.color = "#2563eb";
                authMessage.textContent =
                    "회원가입이 완료되었습니다. 이메일 인증을 완료한 후 로그인해주세요.";
            } else {
                authMessage.style.color = "#2563eb";
                authMessage.textContent = "회원가입이 완료되었습니다.";
            }

        } else {

            const { error } = await db.auth.signInWithPassword({
                email: email,
                password: password
            });

            if (error) {
                throw error;
            }

        }

    } catch (error) {

        authMessage.style.color = "#dc2626";
        authMessage.textContent = error.message;

    } finally {

        authButton.disabled = false;
        authButton.textContent = isSignUpMode ? "회원가입" : "로그인";

    }

});


/* =====================================
   8. 로그아웃
===================================== */

logoutButton.addEventListener("click", async function() {

    const isConfirmed = confirm("로그아웃하시겠습니까?");

    if (!isConfirmed) {
        return;
    }

    const { error } = await db.auth.signOut();

    if (error) {
        alert("로그아웃에 실패했습니다: " + error.message);
        return;
    }

});


/* =====================================
   9. 로그인 상태 확인 및 화면 전환
===================================== */

// 로그인 전 화면 표시
function showLoginScreen() {

    authSection.style.display = "block";
    appSection.style.display = "none";

    currentUser = null;

    // 로그아웃하면 거래 내역과 요약 초기화
    transactions = [];
    renderTransactions();

    authMessage.textContent = "";

}


// 로그인 후 가계부 화면 표시
async function showAppScreen(user) {

    currentUser = user;

    authSection.style.display = "none";
    appSection.style.display = "block";

    userEmail.textContent = user.email || "";

    setTodayDate();
    updateCategories();

    // 로그인한 사용자의 내역 불러오기
    await loadTransactions();

}


// 로그인 상태가 변경될 때 실행
db.auth.onAuthStateChange(function(event, session) {

    Promise.resolve().then(function() {

        if (session && session.user) {

            showAppScreen(session.user);

        } else {

            showLoginScreen();

        }

    });

});


/* =====================================
   10. 로딩 화면 표시
===================================== */

function showLoadingMessage() {

    transactionList.innerHTML = "";

    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = 6;
    cell.className = "empty-message";
    cell.textContent = "⏳ 불러오는 중...";

    row.appendChild(cell);
    transactionList.appendChild(row);

}


/* =====================================
   11. Supabase 거래 내역 조회
===================================== */

async function loadTransactions() {

    if (!currentUser) {
        transactions = [];
        renderTransactions();
        return;
    }

    // 조회를 시작하면 로딩 문구 표시
    showLoadingMessage();

    const { data, error } = await db
        .from("transactions")
        .select("id, user_id, date, type, category, description, amount")
        .eq("user_id", currentUser.id)
        .order("date", { ascending: false });

    if (error) {

        // 오류가 발생해도 로딩 문구는 제거
        renderTransactions();

        alert("내역을 불러오지 못했습니다: " + error.message);
        return;

    }

    // DB의 description을 화면에서 사용하는 content로 변환
    transactions = data.map(function(row) {

        return {
            id: row.id,
            user_id: row.user_id,
            date: row.date,
            type: row.type,
            category: row.category,
            content: row.description,
            amount: Number(row.amount)
        };

    });

    // 조회 완료 후 목록 표시
    // 내역이 없으면 renderTransactions()에서 빈 목록 문구 표시
    renderTransactions();

}


/* =====================================
   12. 날짜 설정
===================================== */

function setTodayDate() {

    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    dateInput.value = `${year}-${month}-${day}`;

}


/* =====================================
   13. 카테고리 변경
===================================== */

function updateCategories() {

    const selectedType = typeInput.value;
    const categories = categoryData[selectedType];

    categoryInput.innerHTML = "";

    categories.forEach(function(category) {

        const option = document.createElement("option");

        option.value = category.name;
        option.textContent = `${category.emoji} ${category.name}`;

        categoryInput.appendChild(option);

    });

}

typeInput.addEventListener("change", updateCategories);


/* =====================================
   14. 금액 표시 형식
===================================== */

function formatMoney(amount) {

    return Number(amount).toLocaleString("ko-KR") + "원";

}


/* =====================================
   15. 수입 / 지출 / 잔액 계산
===================================== */

function updateSummary() {

    let income = 0;
    let expense = 0;

    transactions.forEach(function(transaction) {

        if (transaction.type === "수입") {
            income += transaction.amount;
        } else if (transaction.type === "지출") {
            expense += transaction.amount;
        }

    });

    const balance = income - expense;

    totalIncome.textContent = formatMoney(income);
    totalExpense.textContent = formatMoney(expense);
    totalBalance.textContent = formatMoney(balance);

    balanceWarning.style.display = balance < 0 ? "block" : "none";

}


/* =====================================
   16. 내역 건수 계산
===================================== */

function updateTransactionCount() {

    const totalCount = transactions.length;

    const incomeCount = transactions.filter(function(transaction) {
        return transaction.type === "수입";
    }).length;

    const expenseCount = transactions.filter(function(transaction) {
        return transaction.type === "지출";
    }).length;

    transactionCount.textContent =
        `내역 총 ${totalCount}건 - 수입 ${incomeCount}건, 지출 ${expenseCount}건`;

}


/* =====================================
   17. 내역 목록 화면 업데이트
===================================== */

function renderTransactions() {

    transactionList.innerHTML = "";

    const sortedTransactions = [...transactions].sort(function(a, b) {
        return b.date.localeCompare(a.date);
    });

    // 내역이 없는 경우
    if (sortedTransactions.length === 0) {

        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 6;
        cell.className = "empty-message";
        cell.textContent = "아직 내역이 없어요";

        row.appendChild(cell);
        transactionList.appendChild(row);

    } else {

        // 내역이 있는 경우
        sortedTransactions.forEach(function(transaction) {

            const row = document.createElement("tr");

            const dateCell = document.createElement("td");
            dateCell.textContent = transaction.date;

            const typeCell = document.createElement("td");
            typeCell.textContent = transaction.type;

            const categoryCell = document.createElement("td");

            const category = categoryData[transaction.type].find(function(item) {
                return item.name === transaction.category;
            });

            categoryCell.textContent = category
                ? `${category.emoji} ${category.name}`
                : transaction.category;

            const contentCell = document.createElement("td");
            contentCell.textContent = transaction.content;

            const amountCell = document.createElement("td");

            if (transaction.type === "수입") {

                amountCell.textContent = `+${formatMoney(transaction.amount)}`;
                amountCell.className = "income";

            } else {

                amountCell.textContent = `-${formatMoney(transaction.amount)}`;
                amountCell.className = "expense";

            }

            const deleteCell = document.createElement("td");
            const deleteButton = document.createElement("button");

            deleteButton.textContent = "삭제";
            deleteButton.className = "delete-button";

            deleteButton.addEventListener("click", function() {
                deleteTransaction(transaction.id);
            });

            deleteCell.appendChild(deleteButton);

            row.appendChild(dateCell);
            row.appendChild(typeCell);
            row.appendChild(categoryCell);
            row.appendChild(contentCell);
            row.appendChild(amountCell);
            row.appendChild(deleteCell);

            transactionList.appendChild(row);

        });

    }

    updateSummary();
    updateTransactionCount();

}


/* =====================================
   18. 개별 내역 삭제
===================================== */

async function deleteTransaction(id) {

    if (!currentUser) {
        alert("로그인이 필요합니다.");
        return;
    }

    const isConfirmed = confirm("이 내역을 삭제하시겠습니까?");

    if (!isConfirmed) {
        return;
    }

    try {

        const { error } = await db
            .from("transactions")
            .delete()
            .eq("id", id)
            .eq("user_id", currentUser.id);

        if (error) {
            throw error;
        }

        // 삭제 후 목록 다시 불러오기
        await loadTransactions();

    } catch (error) {

        alert("내역 삭제에 실패했습니다: " + error.message);

    }

}


/* =====================================
   19. 내역 추가
===================================== */

addButton.addEventListener("click", async function() {

    const date = dateInput.value;
    const type = typeInput.value;
    const category = categoryInput.value;
    const content = contentInput.value.trim();
    const amount = Number(amountInput.value);

    if (!date || !type || !category || !content || !amountInput.value || amount <= 0) {

        alert("모든 항목을 입력해주세요.");
        return;

    }

    if (!currentUser) {
        alert("로그인이 필요합니다.");
        return;
    }

    addButton.disabled = true;

    try {

        const { error } = await db
            .from("transactions")
            .insert({
                user_id: currentUser.id,
                date: date,
                type: type,
                category: category,
                description: content,
                amount: amount
            });

        if (error) {
            throw error;
        }

        // 저장 후 목록 다시 불러오기
        await loadTransactions();

        contentInput.value = "";
        amountInput.value = "";

        contentInput.focus();

    } catch (error) {

        alert("내역 저장에 실패했습니다: " + error.message);

    } finally {

        addButton.disabled = false;

    }

});


/* =====================================
   20. 전체 내역 삭제
===================================== */

deleteAllButton.addEventListener("click", async function() {

    if (!currentUser) {
        alert("로그인이 필요합니다.");
        return;
    }

    if (transactions.length === 0) {

        alert("삭제할 내역이 없습니다.");
        return;

    }

    const isConfirmed = confirm("모든 내역을 삭제하시겠습니까?");

    if (!isConfirmed) {
        return;
    }

    deleteAllButton.disabled = true;

    try {

        const { error } = await db
            .from("transactions")
            .delete()
            .eq("user_id", currentUser.id);

        if (error) {
            throw error;
        }

        // 삭제 후 목록 다시 불러오기
        await loadTransactions();

        alert("모든 내역이 삭제되었습니다.");

    } catch (error) {

        alert("전체 내역 삭제에 실패했습니다: " + error.message);

    } finally {

        deleteAllButton.disabled = false;

    }

});


/* =====================================
   21. 초기 로그인 상태 확인
===================================== */

async function checkLoginSession() {

    const { data, error } = await db.auth.getSession();

    if (error) {

        console.error("로그인 상태 확인 오류:", error.message);
        showLoginScreen();
        return;

    }

    if (data.session) {

        showAppScreen(data.session.user);

    } else {

        showLoginScreen();

    }

}

checkLoginSession();
