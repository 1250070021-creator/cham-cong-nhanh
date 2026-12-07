"use strict";

// =========================================
// CHẤM CÔNG NHANH
// DESIGN BY THĂNG QUANG
// VERSION 2.1
// =========================================

const $ = id => document.getElementById(id);

// Giữ nguyên khóa dữ liệu cũ

const STORAGE_KEY = "pinkSalary_v2";

const DEFAULT_RATE = 21000;

// =========================================
// DANH SÁCH CA LÀM
// =========================================

const SHIFTS = [

    {
        id: "A",
        name: "Ca A",
        start: "08:00",
        end: "12:00"
    },

    {
        id: "B",
        name: "Ca B",
        start: "12:00",
        end: "18:00"
    },

    {
        id: "C_TQ",
        name: "C (TQ)",
        start: "18:00",
        end: "23:00"
    },

    {
        id: "C_TL",
        name: "C (TL)",
        start: "18:00",
        end: "22:00"
    },

    {
        id: "FA_TQ",
        name: "FA (TQ)",
        start: "12:00",
        end: "23:30"
    },

    {
        id: "FA_TL",
        name: "FA (TL)",
        start: "12:00",
        end: "22:00"
    },

    {
        id: "CUSTOM",
        name: "Tùy chọn",
        start: "08:00",
        end: "17:00"
    },

    {
        id: "OFF",
        name: "Nghỉ",
        start: "00:00",
        end: "00:00"
    }

];

// =========================================
// HÀM TIỆN ÍCH
// =========================================

function formatMoney(value) {

    return new Intl.NumberFormat("vi-VN", {

        style: "currency",

        currency: "VND"

    }).format(Math.round(value));

}

function formatHours(value) {

    return Number(value.toFixed(2))
        .toLocaleString("vi-VN");

}

function safeNumber(value, max = 1000000000000) {

    const number = Number(value);

    if (!Number.isFinite(number)) {
        return 0;
    }

    return Math.min(
        max,
        Math.max(0, number)
    );

}

function getMonthKey(date) {

    const year = date.getFullYear();

    const month = String(
        date.getMonth() + 1
    ).padStart(2, "0");

    return `${year}-${month}`;

}

function validMonth(value) {

    return /^[1-9]\d{3}-(0[1-9]|1[0-2])$/
        .test(value);

}

function validTime(value) {

    return typeof value === "string" &&

        /^([01]\d|2[0-3]):[0-5]\d$/
            .test(value);

}

function timeToMinutes(time) {

    if (!validTime(time)) {
        return 0;
    }

    const [hour, minute] =
        time.split(":").map(Number);

    return hour * 60 + minute;

}

// Tính thời gian ca làm

function getDuration(start, end) {

    if (!validTime(start) || !validTime(end)) {
        return 0;
    }

    let duration =

        timeToMinutes(end) -

        timeToMinutes(start);

    // Hỗ trợ làm qua đêm

    if (duration < 0) {
        duration += 1440;
    }

    return duration;

}

function getWorkMinutes(day) {

    if (!day || day.shift === "OFF") {
        return 0;
    }

    const duration = getDuration(
        day.start,
        day.end
    );

    return Math.max(

        0,

        duration - safeNumber(
            day.breakTime,
            1439
        )

    );

}

function getWorkHours(day) {

    return getWorkMinutes(day) / 60;

}

function getShiftName(id) {

    const shift = SHIFTS.find(
        item => item.id === id
    );

    return shift ? shift.name : "Tùy chọn";

}

// =========================================
// DỮ LIỆU
// =========================================

let data = {

    months: {},

    dark: false

};

let currentMonth = getMonthKey(new Date());

let currentPage = "home";

let selectedDay = 1;

let selectedShift = "A";

let toastTimer;

let storageError = false;

// =========================================
// KIỂM TRA DỮ LIỆU
// =========================================

function normalizeData(raw) {

    if (

        !raw ||

        typeof raw !== "object" ||

        !raw.months ||

        typeof raw.months !== "object" ||

        Array.isArray(raw.months)

    ) {

        throw new Error("Dữ liệu không hợp lệ");

    }

    const result = {

        months: {},

        dark: raw.dark === true

    };

    for (const [key, value] of
        Object.entries(raw.months)) {

        if (

            !validMonth(key) ||

            !value ||

            typeof value !== "object"

        ) {

            continue;

        }

        const [year, month] =
            key.split("-").map(Number);

        const maxDays = new Date(

            year,

            month,

            0

        ).getDate();

        const monthData = {

            rate: safeNumber(
                value.rate ?? DEFAULT_RATE
            ),

            bonus: safeNumber(value.bonus),

            allowance: safeNumber(value.allowance),

            deduct: safeNumber(value.deduct),

            days: {}

        };

        for (const [day, item] of
            Object.entries(value.days || {})) {

            const dayNumber = Number(day);

            if (

                !Number.isInteger(dayNumber) ||

                dayNumber < 1 ||

                dayNumber > maxDays ||

                !item ||

                !SHIFTS.some(
                    shift => shift.id === item.shift
                ) ||

                !validTime(item.start) ||

                !validTime(item.end)

            ) {

                continue;

            }

            monthData.days[dayNumber] = {

                shift: item.shift,

                start: item.start,

                end: item.end,

                breakTime: Math.min(

                    Math.floor(
                        safeNumber(item.breakTime, 1439)
                    ),

                    getDuration(item.start, item.end)

                ),

                note:

                    typeof item.note === "string"

                        ? item.note.slice(0, 300)

                        : ""

            };

        }

        result.months[key] = monthData;

    }

    return result;

}

// =========================================
// ĐỌC DỮ LIỆU ĐÃ LƯU
// =========================================

function loadData() {

    try {

        const saved =
            localStorage.getItem(STORAGE_KEY);

        if (saved) {

            data = normalizeData(

                JSON.parse(saved)

            );

        }

    } catch (error) {

        storageError = true;

        console.error(error);

    }

}

// =========================================
// TỰ ĐỘNG LƯU DỮ LIỆU
// =========================================

function saveData() {

    try {

        localStorage.setItem(

            STORAGE_KEY,

            JSON.stringify(data)

        );

        return true;

    } catch (error) {

        showToast(
            "Không thể lưu dữ liệu. Hãy sao lưu!"
        );

        return false;

    }

}

// Dữ liệu tháng đang chọn

function getMonthData() {

    if (!data.months[currentMonth]) {

        const previousMonths = Object.keys(

            data.months

        ).filter(

            month => month < currentMonth

        ).sort();

        const lastMonth = previousMonths[

            previousMonths.length - 1

        ];

        const rate = lastMonth

            ? data.months[lastMonth].rate

            : DEFAULT_RATE;

        data.months[currentMonth] = {

            rate: rate,

            bonus: 0,

            allowance: 0,

            deduct: 0,

            days: {}

        };

    }

    return data.months[currentMonth];

}

// =========================================
// THÔNG BÁO
// =========================================

function showToast(message) {

    const toast = $("toast");

    toast.textContent = message;

    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {

        toast.classList.remove("show");

    }, 2800);

}

// =========================================
// CHUYỂN TRANG
// =========================================

function showPage(page) {

    if (

        !$(page) ||

        !$(page).classList.contains("page")

    ) {

        return;

    }

    currentPage = page;

    document.querySelectorAll(".page")

        .forEach(section => {

            section.classList.toggle(

                "active",

                section.id === page

            );

        });

    document.querySelectorAll(".nav-item")

        .forEach(button => {

            button.classList.toggle(

                "active",

                button.dataset.page === page

            );

        });

    renderAll();

    window.scrollTo(0, 0);

}

document.querySelectorAll(".nav-item")

    .forEach(button => {

        button.addEventListener("click", () => {

            showPage(button.dataset.page);

        });

    });

// =========================================
// CHUYỂN THÁNG
// =========================================

function changeMonth(amount) {

    const [year, month] =

        currentMonth.split("-").map(Number);

    const date = new Date(

        year,

        month - 1 + amount,

        1

    );

    const key = getMonthKey(date);

    if (!validMonth(key)) {
        return;
    }

    currentMonth = key;

    renderAll();

}

$("monthInput").addEventListener(

    "change",

    () => {

        const value = $("monthInput").value;

        if (validMonth(value)) {

            currentMonth = value;

        }

        renderAll();

    }

);

// =========================================
// TÍNH TOÁN TIỀN LƯƠNG
// =========================================

function calculate() {

    const month = getMonthData();

    let minutes = 0;

    let workDays = 0;

    let restDays = 0;

    let totalShifts = 0;

    const shiftCounts = {};

    SHIFTS.forEach(shift => {

        shiftCounts[shift.id] = 0;

    });

    Object.values(month.days).forEach(day => {

        if (day.shift === "OFF") {

            restDays++;

            return;

        }

        const workMinutes = getWorkMinutes(day);

        if (workMinutes > 0) {

            minutes += workMinutes;

            workDays++;

            totalShifts++;

            shiftCounts[day.shift]++;

        }

    });

    const hours = minutes / 60;

    // Lương = tổng giờ x mức lương mỗi giờ

    const baseSalary = Math.round(

        hours * month.rate

    );

    const totalSalary =

        baseSalary +

        month.bonus +

        month.allowance -

        month.deduct;

    return {

        hours,

        workDays,

        restDays,

        totalShifts,

        baseSalary,

        totalSalary,

        shiftCounts

    };

}

// =========================================
// TỔNG QUAN
// =========================================

function renderSummary() {

    const month = getMonthData();

    const result = calculate();

    const [year, monthNumber] =

        currentMonth.split("-");

    $("totalSalary").textContent =

        formatMoney(result.totalSalary);

    $("totalDays").textContent =

        result.workDays;

    $("totalHours").textContent =

        formatHours(result.hours) + "h";

    $("currentRate").textContent =

        formatMoney(month.rate);

    $("homeRate").textContent =

        formatMoney(month.rate) + "/giờ";

    $("salaryMonth").textContent =

        `Tháng ${monthNumber}, ${year}`;

    $("homeMonth").textContent =

        `${monthNumber}/${year}`;

}

// =========================================
// TẠO LỊCH
// =========================================

function renderCalendar(containerId) {

    const container = $(containerId);

    const month = getMonthData();

    container.replaceChildren();

    const weekdays = [

        "T2", "T3", "T4",

        "T5", "T6", "T7", "CN"

    ];

    weekdays.forEach(name => {

        const item =
            document.createElement("div");

        item.className = "weekday";

        item.textContent = name;

        container.append(item);

    });

    const [year, monthNumber] =

        currentMonth.split("-").map(Number);

    const firstDay = (

        new Date(

            year,

            monthNumber - 1,

            1

        ).getDay() + 6

    ) % 7;

    const daysInMonth = new Date(

        year,

        monthNumber,

        0

    ).getDate();

    // Tạo các ô trống đầu tháng

    for (let i = 0; i < firstDay; i++) {

        container.append(

            document.createElement("div")

        );

    }

    const today = new Date();

    for (let day = 1; day <= daysInMonth; day++) {

        const record = month.days[day];

        const button =
            document.createElement("button");

        button.type = "button";

        button.className = "day";

        const number =
            document.createElement("span");

        number.className = "day-number";

        number.textContent = day;

        button.append(number);

        const label =
            document.createElement("small");

        label.className = "day-shift";

        label.textContent = record

            ? getShiftName(record.shift)

                .replace("Ca ", "")

                .replaceAll(" ", "")

            : "\u00A0";

        button.append(label);

        if (record) {

            button.classList.add(

                record.shift === "OFF"

                    ? "off"

                    : "worked"

            );

        }

        if (

            currentMonth === getMonthKey(today) &&

            day === today.getDate()

        ) {

            button.classList.add("today");

        }

        button.setAttribute(

            "aria-label",

            `Ngày ${day}, ${record

                ? getShiftName(record.shift)

                : "Chưa chấm công"}`

        );

        button.onclick = () => {

            openEditor(day);

        };

        container.append(button);

    }

}

// =========================================
// DANH SÁCH CA LÀM
// =========================================

function renderShiftList(containerId, limit) {

    const container = $(containerId);

    const month = getMonthData();

    container.replaceChildren();

    const days = Object.entries(month.days)

        .sort(

            (a, b) => Number(b[0]) - Number(a[0])

        );

    if (days.length === 0) {

        const empty =
            document.createElement("div");

        empty.className = "empty-state";

        empty.innerHTML =

            "<span>🌷</span>" +

            "Chưa có ca làm nào.<br>" +

            "Hãy bắt đầu chấm công nhé!";

        container.append(empty);

        return;

    }

    const displayDays = limit

        ? days.slice(0, limit)

        : days;

    displayDays.forEach(([day, record]) => {

        const item =
            document.createElement("button");

        item.type = "button";

        item.className = "shift-item";

        const hours = getWorkHours(record);

        const income = hours * month.rate;

        // Ô ngày

        const dateBox =
            document.createElement("div");

        dateBox.className = "date-box";

        const number =
            document.createElement("strong");

        number.textContent = String(day)

            .padStart(2, "0");

        const monthText =
            document.createElement("small");

        monthText.textContent =

            "Tháng " + currentMonth.slice(5);

        dateBox.append(number, monthText);

        // Thông tin ca

        const info =
            document.createElement("div");

        info.className = "shift-info";

        const name =
            document.createElement("strong");

        name.textContent =

            getShiftName(record.shift);

        const time =
            document.createElement("p");

        time.textContent =

            record.shift === "OFF"

                ? "Ngày nghỉ"

                : `${record.start} - ${record.end}`;

        info.append(name, time);

        // Hiện ghi chú nếu có

        if (record.note) {

            const note =
                document.createElement("p");

            note.textContent = record.note;

            info.append(note);

        }

        // Tiền lương

        const incomeBox =
            document.createElement("div");

        incomeBox.className = "shift-income";

        const money =
            document.createElement("strong");

        money.textContent = formatMoney(income);

        const hourText =
            document.createElement("small");

        hourText.textContent =

            formatHours(hours) + " giờ";

        incomeBox.append(money, hourText);

        item.append(dateBox, info, incomeBox);

        item.onclick = () => {

            openEditor(Number(day));

        };

        container.append(item);

    });

}

// =========================================
// CHẤM CÔNG HÔM NAY
// =========================================

function openToday() {

    const today = new Date();

    currentMonth = getMonthKey(today);

    renderAll();

    openEditor(today.getDate());

}

// =========================================
// MỞ HỘP THOẠI CHẤM CÔNG
// =========================================

function openEditor(day) {

    selectedDay = day;

    const month = getMonthData();

    const record = month.days[day];

    const [year, monthNumber] =

        currentMonth.split("-");

    $("selectedDate").textContent =

        `Ngày ${day}/${monthNumber}/${year}`;

    if (record) {

        selectedShift = record.shift;

        $("startTime").value = record.start;

        $("endTime").value = record.end;

        $("breakTime").value = record.breakTime;

        $("note").value = record.note || "";

    } else {

        selectedShift = "A";

        $("startTime").value = "08:00";

        $("endTime").value = "12:00";

        $("breakTime").value = 0;

        $("note").value = "";

    }

    $("deleteDayButton").hidden = !record;

    renderShiftOptions();

    updatePreview();

    if (!$("shiftDialog").open) {

        $("shiftDialog").showModal();

    }

}

function closeEditor() {

    $("shiftDialog").close();

}

// =========================================
// CHỌN CA NHANH
// =========================================

function renderShiftOptions() {

    const container = $("shiftOptions");

    container.replaceChildren();

    SHIFTS.forEach(shift => {

        const button =
            document.createElement("button");

        button.type = "button";

        button.className = "shift-option";

        button.classList.toggle(

            "selected",

            selectedShift === shift.id

        );

        const title =
            document.createElement("strong");

        title.textContent = shift.name;

        const description =
            document.createElement("small");

        if (shift.id === "CUSTOM") {

            description.textContent =

                "Tự chọn giờ làm";

        } else if (shift.id === "OFF") {

            description.textContent =

                "Không đi làm";

        } else {

            description.textContent =

                shift.start + " - " + shift.end;

        }

        button.append(title, description);

        button.onclick = () => {

            selectShift(shift.id);

        };

        container.append(button);

    });

}

function selectShift(id) {

    const shift = SHIFTS.find(

        item => item.id === id

    );

    if (!shift) {
        return;
    }

    const previousShift = selectedShift;

    selectedShift = id;

    // Ca tùy chọn giữ giờ đang nhập
    // trừ khi chuyển từ trạng thái nghỉ

    if (id !== "CUSTOM" || previousShift === "OFF") {

        $("startTime").value = shift.start;

        $("endTime").value = shift.end;

        $("breakTime").value = 0;

    }

    renderShiftOptions();

    updatePreview();

}

// =========================================
// TÍNH LƯƠNG NGAY KHI CHỌN CA
// =========================================

function updatePreview() {

    const isOff = selectedShift === "OFF";

    $("timeFields").hidden = isOff;

    $("startTime").disabled = isOff;

    $("endTime").disabled = isOff;

    $("breakTime").disabled = isOff;

    const record = {

        shift: selectedShift,

        start: $("startTime").value,

        end: $("endTime").value,

        breakTime: safeNumber(

            $("breakTime").value,

            1439

        )

    };

    const hours = getWorkHours(record);

    const month = getMonthData();

    const income = hours * month.rate;

    $("previewHours").textContent =

        formatHours(hours) + " giờ";

    $("previewMoney").textContent =

        formatMoney(income);

    $("previewRate").textContent =

        formatMoney(month.rate) + "/giờ";

}

// Khi sửa giờ sẽ chuyển sang ca tùy chọn

function manualTimeChange() {

    const original = SHIFTS.find(

        shift => shift.id === selectedShift

    );

    if (

        original &&

        selectedShift !== "CUSTOM" &&

        selectedShift !== "OFF" &&

        (

            $("startTime").value !== original.start ||

            $("endTime").value !== original.end

        )

    ) {

        selectedShift = "CUSTOM";

        renderShiftOptions();

    }

    updatePreview();

}

$("startTime").addEventListener(

    "input",

    manualTimeChange

);

$("endTime").addEventListener(

    "input",

    manualTimeChange

);

$("breakTime").addEventListener(

    "input",

    updatePreview

);

// =========================================
// LƯU CHẤM CÔNG
// =========================================

$("shiftForm").addEventListener(

    "submit",

    event => {

        event.preventDefault();

        const isOff = selectedShift === "OFF";

        const start = isOff

            ? "00:00"

            : $("startTime").value;

        const end = isOff

            ? "00:00"

            : $("endTime").value;

        const breakTime = isOff

            ? 0

            : Math.floor(

                safeNumber($("breakTime").value, 1439)

            );

        if (!isOff) {

            if (!validTime(start) || !validTime(end)) {

                alert("Vui lòng nhập giờ hợp lệ.");

                return;

            }

            const duration = getDuration(start, end);

            if (duration === 0) {

                alert(

                    "Giờ bắt đầu và kết thúc không được giống nhau."

                );

                return;

            }

            if (breakTime >= duration) {

                alert(

                    "Thời gian nghỉ phải nhỏ hơn thời gian ca làm."

                );

                return;

            }

        }

        const month = getMonthData();

        const oldRecord = month.days[selectedDay];

        month.days[selectedDay] = {

            shift: selectedShift,

            start: start,

            end: end,

            breakTime: breakTime,

            note: $("note").value.trim().slice(0, 300)

        };

        const saved = saveData();

        if (!saved) {

            // Khôi phục dữ liệu trước khi lưu thất bại

            if (oldRecord) {

                month.days[selectedDay] = oldRecord;

            } else {

                delete month.days[selectedDay];

            }

            alert("Không lưu được. Vui lòng kiểm tra bộ nhớ trình duyệt.");

            return;

        }

        closeEditor();

        renderAll();

        showToast("✓ Đã lưu chấm công thành công");

    }

);

// =========================================
// XÓA CA LÀM
// =========================================

function deleteDay() {

    if (!confirm("Bạn muốn xóa ca làm ngày này?")) {

        return;

    }

    const month = getMonthData();

    const oldRecord = month.days[selectedDay];

    delete month.days[selectedDay];

    if (!saveData()) {

        if (oldRecord) {

            month.days[selectedDay] = oldRecord;

        }

        return;

    }

    closeEditor();

    renderAll();

    showToast("Đã xóa chấm công");

}

// =========================================
// THỐNG KÊ
// =========================================

function renderStatistics() {

    const result = calculate();

    const month = getMonthData();

    $("statDays").textContent =

        result.workDays;

    $("statHours").textContent =

        formatHours(result.hours);

    $("statRest").textContent =

        result.restDays;

    $("statShifts").textContent =

        result.totalShifts;

    $("baseSalary").textContent =

        formatMoney(result.baseSalary);

    $("statBonus").textContent =

        formatMoney(month.bonus);

    $("statAllowance").textContent =

        formatMoney(month.allowance);

    $("statDeduct").textContent =

        formatMoney(-month.deduct);

    $("statTotal").textContent =

        formatMoney(result.totalSalary);

    renderChart(result);

}

// =========================================
// BIỂU ĐỒ CA LÀM
// =========================================

function renderChart(result) {

    const container = $("shiftChart");

    container.replaceChildren();

    const maxCount = Math.max(

        1,

        ...Object.values(result.shiftCounts)

    );

    SHIFTS.filter(

        shift => shift.id !== "OFF"

    ).forEach(shift => {

        const count =

            result.shiftCounts[shift.id] || 0;

        const percent = count / maxCount * 100;

        const row =
            document.createElement("div");

        row.className = "chart-row";

        const name =
            document.createElement("span");

        name.textContent = shift.name;

        const track =
            document.createElement("div");

        track.className = "chart-track";

        const fill =
            document.createElement("div");

        fill.className = "chart-fill";

        fill.style.width = percent + "%";

        track.append(fill);

        const value =
            document.createElement("span");

        value.textContent = count + " ca";

        row.append(name, track, value);

        container.append(row);

    });

}

// =========================================
// CÀI ĐẶT MỨC LƯƠNG
// =========================================

function renderSettings() {

    const month = getMonthData();

    $("hourlyRate").value = month.rate;

    $("bonus").value = month.bonus;

    $("allowance").value = month.allowance;

    $("deduct").value = month.deduct;

    $("darkMode").checked = data.dark;

    renderRateButtons();

}

function renderRateButtons() {

    document.querySelectorAll("[data-rate]")

        .forEach(button => {

            button.classList.toggle(

                "selected",

                Number(button.dataset.rate) ===

                    getMonthData().rate

            );

        });

}

// Chọn mức lương nhanh

document.querySelectorAll("[data-rate]")

    .forEach(button => {

        button.onclick = () => {

            const rate = Number(button.dataset.rate);

            const month = getMonthData();

            const previousRate = month.rate;

            month.rate = rate;

            if (!saveData()) {

                month.rate = previousRate;

                renderAll();

                return;

            }

            renderAll();

            showToast(

                "Mức lương: " +

                formatMoney(rate) +

                "/giờ"

            );

        };

    });

// Nhập thông tin thủ công

const settingFields = {

    hourlyRate: "rate",

    bonus: "bonus",

    allowance: "allowance",

    deduct: "deduct"

};

Object.entries(settingFields)

    .forEach(([inputId, property]) => {

        $(inputId).addEventListener(

            "input",

            () => {

                const input = $(inputId);

                if (

                    input.value === "" ||

                    !input.validity.valid

                ) {

                    return;

                }

                const month = getMonthData();

                const oldValue = month[property];

                month[property] = Math.round(

                    safeNumber(input.value)

                );

                if (!saveData()) {

                    month[property] = oldValue;

                    return;

                }

                renderSummary();

                renderStatistics();

                renderShiftList("recentList", 3);

                renderShiftList("workList");

                renderRateButtons();

            }

        );

        $(inputId).addEventListener(

            "change",

            () => {

                $(inputId).value =

                    getMonthData()[property];

            }

        );

    });

// =========================================
// CHẾ ĐỘ TỐI
// =========================================

$("darkMode").addEventListener(

    "change",

    () => {

        const previous = data.dark;

        data.dark = $("darkMode").checked;

        if (!saveData()) {

            data.dark = previous;

        }

        $("darkMode").checked = data.dark;

        document.body.classList.toggle(

            "dark",

            data.dark

        );

    }

);

// =========================================
// SAO LƯU DỮ LIỆU
// =========================================

function exportData() {

    const content = JSON.stringify(

        data,

        null,

        2

    );

    const blob = new Blob(

        [content],

        {

            type: "application/json"

        }

    );

    const url = URL.createObjectURL(blob);

    const link =
        document.createElement("a");

    link.href = url;

    link.download =

        `cham-cong-nhanh-${currentMonth}.json`;

    document.body.append(link);

    link.click();

    link.remove();

    setTimeout(() => {

        URL.revokeObjectURL(url);

    }, 1000);

    showToast("Đã tạo file sao lưu");

}

// =========================================
// KHÔI PHỤC DỮ LIỆU
// =========================================

$("importFile").addEventListener(

    "change",

    async event => {

        const file = event.target.files[0];

        if (!file) {
            return;
        }

        try {

            const content = await file.text();

            const incoming = normalizeData(

                JSON.parse(content)

            );

            const accepted = confirm(

                "Khôi phục sẽ thay thế toàn bộ dữ liệu hiện tại. Bạn có muốn tiếp tục?"

            );

            if (accepted) {

                const previous = data;

                data = incoming;

                if (!saveData()) {

                    data = previous;

                    return;

                }

                renderAll();

                showToast("Khôi phục thành công");

            }

        } catch (error) {

            alert("File sao lưu không hợp lệ.");

        } finally {

            event.target.value = "";

        }

    }

);

// =========================================
// XÓA DỮ LIỆU THÁNG
// =========================================

function clearMonth() {

    const accepted = confirm(

        `Bạn muốn xóa toàn bộ chấm công, thưởng, phụ cấp và khấu trừ của tháng ${currentMonth}?`

    );

    if (!accepted) {
        return;
    }

    const previous = getMonthData();

    data.months[currentMonth] = {

        rate: previous.rate,

        bonus: 0,

        allowance: 0,

        deduct: 0,

        days: {}

    };

    if (!saveData()) {

        data.months[currentMonth] = previous;

        return;

    }

    renderAll();

    showToast("Đã xóa dữ liệu tháng");

}

// =========================================
// CẬP NHẬT GIAO DIỆN
// =========================================

function renderAll() {

    $("monthInput").value = currentMonth;

    document.body.classList.toggle(

        "dark",

        data.dark

    );

    renderSummary();

    renderCalendar("homeCalendar");

    renderCalendar("workCalendar");

    renderShiftList("recentList", 3);

    renderShiftList("workList");

    renderStatistics();

    renderSettings();

}

// =========================================
// CÀI ĐẶT APP PWA
// =========================================

let installPrompt = null;

window.addEventListener(

    "beforeinstallprompt",

    event => {

        event.preventDefault();

        installPrompt = event;

        $("installButton").hidden = false;

    }

);

$("installButton").addEventListener(

    "click",

    async () => {

        if (!installPrompt) {
            return;
        }

        try {

            await installPrompt.prompt();

            await installPrompt.userChoice;

        } catch (error) {

            console.warn(error);

        } finally {

            installPrompt = null;

            $("installButton").hidden = true;

        }

    }

);

window.addEventListener(

    "appinstalled",

    () => {

        $("installButton").hidden = true;

        showToast("Ứng dụng đã được cài đặt");

    }

);

// =========================================
// KHỞI ĐỘNG
// =========================================

loadData();

renderAll();

if (storageError) {

    showToast(

        "Không đọc được dữ liệu cũ. Hãy kiểm tra bản sao lưu."

    );

}

// Đăng ký Service Worker

if (

    "serviceWorker" in navigator &&

    location.protocol !== "file:"

) {

    navigator.serviceWorker

        .register("./sw.js")

        .catch(error => {

            console.warn(

                "Service Worker:",

                error

            );

        });

}

console.log(

    "Chấm Công Nhanh - Design By Thăng Quang"

);