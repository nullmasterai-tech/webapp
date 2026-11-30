
// HTML 요소 가져오기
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

// 카테고리와 이모지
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

// 거래 내역 저장 배열
let transactions = [];

// 오늘 날짜 설정
function setTodayDate() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    dateInput.value = `${year}-${month}-${day}`;
}

// 구분에 따라 카테고리 변경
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

// 금액 표시 형식
function formatMoney(amount) {
    return Number(amount).toLocaleString("ko-KR") + "원";
}

// 수입, 지출, 잔액 계산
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

    // 잔액이 마이너스일 때 경고 표시
    balanceWarning.style.display = balance < 0 ? "block" : "none";
}

// 내역 건수 계산 및 표시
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

// 내역 목록 화면 업데이트
function renderTransactions() {
    // 기존 목록 비우기
    transactionList.innerHTML = "";

    // 날짜가 최신인 순서로 정렬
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

    // 목록을 다시 그릴 때마다 요약과 건수를 반드시 갱신
    updateSummary();
    updateTransactionCount();
}

// 개별 내역 삭제
function deleteTransaction(id) {
    transactions = transactions.filter(function(transaction) {
        return transaction.id !== id;
    });

    renderTransactions();
}

// 구분 변경 시 카테고리 변경
typeInput.addEventListener("change", updateCategories);

// 추가 버튼 클릭
addButton.addEventListener("click", function() {
    const date = dateInput.value;
    const type = typeInput.value;
    const category = categoryInput.value;
    const content = contentInput.value.trim();
    const amount = Number(amountInput.value);

    // 필수 항목 확인
    if (!date || !type || !category || !content || !amountInput.value || amount <= 0) {
        alert("모든 항목을 입력해주세요.");
        return;
    }

    // 새로운 내역 생성
    const newTransaction = {
        id: Date.now() + Math.random(),
        date: date,
        type: type,
        category: category,
        content: content,
        amount: amount
    };

    // 배열에 내역 추가
    transactions.push(newTransaction);

    // 화면 갱신
    renderTransactions();

    // 내용과 금액 입력칸 초기화
    contentInput.value = "";
    amountInput.value = "";

    // 내용 입력칸에 커서 이동
    contentInput.focus();
});

// 전체 내역 삭제
deleteAllButton.addEventListener("click", function() {
    if (transactions.length === 0) {
        alert("삭제할 내역이 없습니다.");
        return;
    }

    const isConfirmed = confirm("모든 내역을 삭제하시겠습니까?");

    if (isConfirmed) {
        transactions = [];

        // 빈 목록, 요약, 건수를 모두 다시 표시
        renderTransactions();

        alert("모든 내역이 삭제되었습니다.");
    }
});

// 처음 화면 설정
setTodayDate();
updateCategories();
renderTransactions();
