// ==================== 全局变量 ====================
let currentVocabulary = null; // 当前选择的词库
let currentTestMode = null; // 当前测试模式
let testType = null; // 当前测试类型
let testWords = []; // 当前测试的单词列表
let originalTestWords = []; // 原始的完整单词列表（用于切换模式时保持一致）
let currentWordIndex = 0; // 当前单词索引
let testResults = {
    mastered: 0,
    notMastered: 0,
    total: 0
}; // 测试结果
let dictationAnswers = {}; // 听写测试的答案记录 {题号: {userAnswer: string, isCorrect: boolean}}
let currentSortType = 'alphabetical'; // 当前排序方式

// ==================== 打卡图相关变量 ====================
let checkInCanvas = null;
let checkInCtx = null;
let debounceTimer = null;
let isBackgroundLoading = false; // 背景图片加载状态

// ==================== 日期模拟器（测试工具） ====================
let simulatedDateOffset = 0; // 模拟日期偏移天数（0表示使用真实日期）
let isDateSimulatorEnabled = false; // 日期模拟器是否开启
let realDateWhenSimulated = null; // 记录开始模拟时的真实日期

/**
 * 获取当前日期（优先使用模拟日期）
 * @returns {Date} 当前日期（或模拟日期）
 */
function getCurrentDate() {
    const realDate = new Date();
    if (simulatedDateOffset !== 0) {
        const simulatedDate = new Date(realDate);
        simulatedDate.setDate(simulatedDate.getDate() + simulatedDateOffset);
        return simulatedDate;
    }
    return realDate;
}

/**
 * 获取模拟的历史日期（用于计算Day完成时间）
 * 注意：为了真实模拟时间推进，历史日期不偏移，只有当前日期偏移
 * @param {string} originalDateStr - 原始日期字符串（YYYY-MM-DD）
 * @returns {string} 原始日期字符串（不偏移）
 */
function getSimulatedHistoryDate(originalDateStr) {
    // 历史完成日期保持不变，只有当前日期在推进
    // 这样可以真实模拟"距今天数"的变化
    return originalDateStr;
}

/**
 * 获取当前日期字符串（格式：YYYY-MM-DD，优先使用模拟日期）
 * @returns {string} 日期字符串
 */
function getLocalDateStringWithSimulation() {
    return getLocalDateString(getCurrentDate());
}

/**
 * 切换日期模拟器显示/隐藏
 */
function toggleDateSimulator() {
    const simulator = document.getElementById('dateSimulator');
    if (simulator.style.display === 'none' || !simulator.style.display) {
        simulator.style.display = 'block';
        isDateSimulatorEnabled = true;
        updateDateSimulatorDisplay();
    } else {
        simulator.style.display = 'none';
        isDateSimulatorEnabled = false;
    }
}

/**
 * 设置模拟日期偏移
 * @param {number} days - 偏移天数（正数表示未来，负数表示过去）
 */
function setSimulatedDate(days) {
    // 清除每日任务缓存，强制重新生成
    if (currentVocabulary) {
        const progress = Storage.getVocabularyProgress(currentVocabulary);
        if (progress && progress.dailyTask) {
            progress.dailyTask = null; // 清除缓存
            Storage.saveVocabularyProgress(currentVocabulary, progress);
            console.log('🔄 已清除每日任务缓存');
        }
    }

    simulatedDateOffset = days;
    updateDateSimulatorDisplay();

    // 刷新学习路径显示
    if (currentVocabulary) {
        showLearningPathPage();
    }
}

/**
 * 重置模拟日期（恢复真实日期）
 */
function resetSimulatedDate() {
    // 清除每日任务缓存，强制重新生成
    if (currentVocabulary) {
        const progress = Storage.getVocabularyProgress(currentVocabulary);
        if (progress && progress.dailyTask) {
            progress.dailyTask = null; // 清除缓存
            Storage.saveVocabularyProgress(currentVocabulary, progress);
            console.log('🔄 已清除每日任务缓存');
        }
    }

    simulatedDateOffset = 0;
    updateDateSimulatorDisplay();

    // 刷新学习路径显示
    if (currentVocabulary) {
        showLearningPathPage();
    }
}

/**
 * 前进一天（用于逐步测试）
 */
function advanceOneDay() {
    // 清除每日任务缓存，强制重新生成
    if (currentVocabulary) {
        const progress = Storage.getVocabularyProgress(currentVocabulary);
        if (progress && progress.dailyTask) {
            progress.dailyTask = null; // 清除缓存
            Storage.saveVocabularyProgress(currentVocabulary, progress);
            console.log('🔄 已清除每日任务缓存');
        }
    }

    simulatedDateOffset++;
    updateDateSimulatorDisplay();

    // 刷新学习路径显示
    if (currentVocabulary) {
        showLearningPathPage();
    }
}

/**
 * 更新日期模拟器显示
 */
function updateDateSimulatorDisplay() {
    const realDate = new Date();
    const simulated = getCurrentDate();

    document.getElementById('realDate').textContent = formatDate(realDate);
    document.getElementById('simulatedDate').textContent = formatDate(simulated) +
        (simulatedDateOffset === 0 ? ' (真实日期)' : ` (${simulatedDateOffset > 0 ? '+' : ''}${simulatedDateOffset}天)`);
}

/**
 * 格式化日期为友好字符串
 * @param {Date} date - 日期对象
 * @returns {string} 格式化后的日期字符串
 */
function formatDate(date) {
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    const weekday = weekdays[date.getDay()];

    return `${year}年${month}月${day}日 ${weekday}`;
}

// ==================== 工具函数 ====================

// 获取本地日期字符串（格式：YYYY-MM-DD）
// 使用本地时区而不是UTC，避免时区问题
function getLocalDateString(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// 扩展 Date 对象，添加 toLocalISOString 方法
// 返回本地时区的日期字符串，而不是UTC
Date.prototype.toLocalISOString = function() {
    const year = this.getFullYear();
    const month = String(this.getMonth() + 1).padStart(2, '0');
    const day = String(this.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

// 调试函数
function debugLog(message) {
    const debugPanel = document.getElementById('debugContent');
    if (debugPanel) {
        const timestamp = new Date().toLocaleTimeString();
        debugPanel.innerHTML = `[${timestamp}] ${message}<br>` + debugPanel.innerHTML;
        console.log(message); // 同时输出到控制台
    }
}

// 今日学习统计
let todayLearningStats = {
    reviewCount: 0,
    newCount: 0,
    total: 0
};

// Day版块学习
let currentLearningDay = null;  // 当前学习的Day编号
let defaultTestMode = 'choice'; // 默认测试模式：选择题

// ==================== 学习模式配置 ====================

// 学习模式定义
const LEARNING_MODES = {
    // 500词库模式
    sprint_500: {
        name: '🔥 极速冲刺',
        vocabSize: 500,
        dailyNewWords: 72,
        reviewIntervals: [1, 3],  // 1天、3天
        rounds: 2,
        totalDays: 7,
        description: '7天背完500词，适合考试<1月'
    },
    standard_500: {
        name: '⚡ 速成突击',  // 500词默认
        vocabSize: 500,
        dailyNewWords: 50,
        reviewIntervals: [1, 3, 7],  // 1天、3天、7天
        rounds: 3,
        totalDays: 10,
        description: '10天背完500词，适合1-2月考试（推荐）'
    },
    steady_500: {
        name: '📖 稳扎稳打',
        vocabSize: 500,
        dailyNewWords: 20,
        reviewIntervals: [2, 4, 7, 15],
        rounds: 3,
        totalDays: 25,
        description: '25天背完500词，适合时间充裕'
    },

    // 1500词库模式
    sprint_1500: {
        name: '🚀 速成版',
        vocabSize: 1500,
        dailyNewWords: 50,
        reviewIntervals: [1, 3, 7],
        rounds: 2,
        totalDays: 30,
        description: '30天背完1500词，适合2月左右考试'
    },
    standard_1500: {
        name: '⭐ 标准版',  // 1500词默认
        vocabSize: 1500,
        dailyNewWords: 30,
        reviewIntervals: [2, 4, 7, 15],
        rounds: 2,
        totalDays: 50,
        description: '50天背完1500词，适合3-4月备考（推荐）'
    },
    steady_1500: {
        name: '📖 轻松版',
        vocabSize: 1500,
        dailyNewWords: 20,
        reviewIntervals: [2, 4, 7, 15, 30],
        rounds: 2,
        totalDays: 75,
        description: '75天背完1500词，适合长期备考'
    }
};

// 默认模式映射
const DEFAULT_MODES = {
    cet4_essential_500: 'standard_500',
    cet6_essential_500: 'standard_500',
    cet4_core_1500: 'standard_1500',
    cet6_core_1500: 'standard_1500'
};

// 当前学习模式
let currentLearningMode = null;

// ==================== 词库数据（预设词库） ====================
const vocabularies = {
    cet4_essential_500: {
        name: "四级必备500词",
        category: "cet4",
        words: generateCET4Essential500()
    },
    cet4_core_1500: {
        name: "四级核心1500词",
        category: "cet4",
        words: generateCET4Core1500()
    },
    cet6_essential_500: {
        name: "六级必备500词",
        category: "cet6",
        words: generateCET6Essential500()
    },
    cet6_core_1500: {
        name: "六级核心1500词",
        category: "cet6",
        words: generateCET6Core1500()
    }
};

// ==================== 生成预设词库数据（示例） ====================
function generateCET4Essential500() {
    return [
    {
        "word": "mature",
        "phonetic": "/məˈtʃuər/",
        "definition": "成熟的；深思熟虑的",
        "partOfSpeech": "a.",
        "example": "Example sentence for mature."
    },
    {
        "word": "supreme",
        "phonetic": "/suːˈpriːm/",
        "definition": "至高无上的",
        "partOfSpeech": "a.",
        "example": "Example sentence for supreme."
    },
    {
        "word": "likely",
        "phonetic": "/ˈlaɪkli/",
        "definition": "可能的",
        "partOfSpeech": "a.",
        "example": "Example sentence for likely."
    },
    {
        "word": "interaction",
        "phonetic": "/ˌɪntərˈækʃən/",
        "definition": "互动；交互",
        "partOfSpeech": "n.",
        "example": "Example sentence for interaction."
    },
    {
        "word": "construction",
        "phonetic": "/kənˈstrʌkʃən/",
        "definition": "建设；建造",
        "partOfSpeech": "n.",
        "example": "Example sentence for construction."
    },
    {
        "word": "previous",
        "phonetic": "/ˈpriːviəs/",
        "definition": "以前的；先前的",
        "partOfSpeech": "a.",
        "example": "Example sentence for previous."
    },
    {
        "word": "material",
        "phonetic": "/məˈtɪriəl/",
        "definition": "材料；物质",
        "partOfSpeech": "n.",
        "example": "Example sentence for material."
    },
    {
        "word": "gym",
        "phonetic": "/dʒɪm/",
        "definition": "健身房",
        "partOfSpeech": "n.",
        "example": "Example sentence for gym."
    },
    {
        "word": "responsible",
        "phonetic": "/rɪˈspɑːnsəbl/",
        "definition": "负责的",
        "partOfSpeech": "a.",
        "example": "Example sentence for responsible."
    },
    {
        "word": "rare",
        "phonetic": "/rer/",
        "definition": "稀有的；罕见的",
        "partOfSpeech": "a.",
        "example": "Example sentence for rare."
    },
    {
        "word": "contact",
        "phonetic": "/ˈkɑːntækt/",
        "definition": "接触；联系",
        "partOfSpeech": "n.",
        "example": "Example sentence for contact."
    },
    {
        "word": "tend",
        "phonetic": "/tend/",
        "definition": "倾向于；易于",
        "partOfSpeech": "v.",
        "example": "Example sentence for tend."
    },
    {
        "word": "current",
        "phonetic": "/ˈkɜːrənt/",
        "definition": "当前的；流行的",
        "partOfSpeech": "a.",
        "example": "Example sentence for current."
    },
    {
        "word": "individual",
        "phonetic": "/ˌɪndɪˈvɪdʒuəl/",
        "definition": "个人；个体",
        "partOfSpeech": "n.",
        "example": "Example sentence for individual."
    },
    {
        "word": "factor",
        "phonetic": "/ˈfæktər/",
        "definition": "因素",
        "partOfSpeech": "n.",
        "example": "Example sentence for factor."
    },
    {
        "word": "action",
        "phonetic": "/ˈækʃən/",
        "definition": "行动；行为",
        "partOfSpeech": "n.",
        "example": "Example sentence for action."
    },
    {
        "word": "access",
        "phonetic": "/ˈækses/",
        "definition": "访问；通道",
        "partOfSpeech": "n.",
        "example": "Example sentence for access."
    },
    {
        "word": "career",
        "phonetic": "/kəˈrɪər/",
        "definition": "职业；生涯",
        "partOfSpeech": "n.",
        "example": "Example sentence for career."
    },
    {
        "word": "offer",
        "phonetic": "/ˈɔːfər/",
        "definition": "提供；提议",
        "partOfSpeech": "v.",
        "example": "Example sentence for offer."
    },
    {
        "word": "budget",
        "phonetic": "/ˈbʌdʒɪt/",
        "definition": "预算",
        "partOfSpeech": "n.",
        "example": "Example sentence for budget."
    },
    {
        "word": "whether",
        "phonetic": "/ˈweðər/",
        "definition": "是否",
        "partOfSpeech": "conj.",
        "example": "Example sentence for whether."
    },
    {
        "word": "challenge",
        "phonetic": "/ˈtʃælɪndʒ/",
        "definition": "挑战；质疑",
        "partOfSpeech": "n.",
        "example": "Example sentence for challenge."
    },
    {
        "word": "employer",
        "phonetic": "/ɪmˈplɔɪər/",
        "definition": "雇主",
        "partOfSpeech": "n.",
        "example": "Example sentence for employer."
    },
    {
        "word": "register",
        "phonetic": "/ˈredʒɪstər/",
        "definition": "注册；登记",
        "partOfSpeech": "v.",
        "example": "Example sentence for register."
    },
    {
        "word": "benefit",
        "phonetic": "/ˈbenɪfɪt/",
        "definition": "利益；好处",
        "partOfSpeech": "n.",
        "example": "Example sentence for benefit."
    },
    {
        "word": "rather",
        "phonetic": "/ˈræðər/",
        "definition": "相当；宁可",
        "partOfSpeech": "adv.",
        "example": "Example sentence for rather."
    },
    {
        "word": "expand",
        "phonetic": "/ɪkˈspænd/",
        "definition": "扩展；扩大",
        "partOfSpeech": "v.",
        "example": "Example sentence for expand."
    },
    {
        "word": "prime",
        "phonetic": "/praɪm/",
        "definition": "主要的；首要的",
        "partOfSpeech": "a.",
        "example": "Example sentence for prime."
    },
    {
        "word": "interview",
        "phonetic": "/ˈɪntərvjuː/",
        "definition": "面试；访谈",
        "partOfSpeech": "n.",
        "example": "Example sentence for interview."
    },
    {
        "word": "policy",
        "phonetic": "/ˈpɑːləsi/",
        "definition": "政策；方针",
        "partOfSpeech": "n.",
        "example": "Example sentence for policy."
    },
    {
        "word": "rate",
        "phonetic": "/reɪt/",
        "definition": "比率；速率",
        "partOfSpeech": "n.",
        "example": "Example sentence for rate."
    },
    {
        "word": "imply",
        "phonetic": "/ɪmˈplaɪ/",
        "definition": "暗示；意味",
        "partOfSpeech": "v.",
        "example": "Example sentence for imply."
    },
    {
        "word": "inevitable",
        "phonetic": "/ɪnˈevɪtəbl/",
        "definition": "不可避免的",
        "partOfSpeech": "a.",
        "example": "Example sentence for inevitable."
    },
    {
        "word": "saving",
        "phonetic": "/ˈseɪvɪŋ/",
        "definition": "储蓄；节省",
        "partOfSpeech": "n.",
        "example": "Example sentence for saving."
    },
    {
        "word": "yield",
        "phonetic": "/jiːld/",
        "definition": "产生；屈服",
        "partOfSpeech": "v.",
        "example": "Example sentence for yield."
    },
    {
        "word": "connect",
        "phonetic": "/kəˈnekt/",
        "definition": "连接；联系",
        "partOfSpeech": "v.",
        "example": "Example sentence for connect."
    },
    {
        "word": "exceptional",
        "phonetic": "/ɪkˈsepʃənəl/",
        "definition": "杰出的",
        "partOfSpeech": "a.",
        "example": "Example sentence for exceptional."
    },
    {
        "word": "coach",
        "phonetic": "/koʊtʃ/",
        "definition": "教练；辅导员",
        "partOfSpeech": "n.",
        "example": "Example sentence for coach."
    },
    {
        "word": "scholarship",
        "phonetic": "/ˈskɑːlərʃɪp/",
        "definition": "奖学金",
        "partOfSpeech": "n.",
        "example": "Example sentence for scholarship."
    },
    {
        "word": "campus",
        "phonetic": "/ˈkæmpəs/",
        "definition": "校园",
        "partOfSpeech": "n.",
        "example": "Example sentence for campus."
    },
    {
        "word": "superficial",
        "phonetic": "/ˌsuːpərˈfɪʃl/",
        "definition": "表面的",
        "partOfSpeech": "a.",
        "example": "Example sentence for superficial."
    },
    {
        "word": "feasible",
        "phonetic": "/ˈfiːzəbl/",
        "definition": "可行的；可能的",
        "partOfSpeech": "a.",
        "example": "Example sentence for feasible."
    },
    {
        "word": "acknowledge",
        "phonetic": "/əkˈnɑːlɪdʒ/",
        "definition": "承认；认可",
        "partOfSpeech": "v.",
        "example": "Example sentence for acknowledge."
    },
    {
        "word": "vote",
        "phonetic": "/voʊt/",
        "definition": "投票；表决",
        "partOfSpeech": "v.",
        "example": "Example sentence for vote."
    },
    {
        "word": "cash",
        "phonetic": "/kæʃ/",
        "definition": "现金",
        "partOfSpeech": "n.",
        "example": "Example sentence for cash."
    },
    {
        "word": "outer",
        "phonetic": "/ˈaʊtər/",
        "definition": "外部的；外面的",
        "partOfSpeech": "a.",
        "example": "Example sentence for outer."
    },
    {
        "word": "admission",
        "phonetic": "/ədˈmɪʃən/",
        "definition": "录取；准许进入",
        "partOfSpeech": "n.",
        "example": "Example sentence for admission."
    },
    {
        "word": "natural",
        "phonetic": "/ˈnætʃərəl/",
        "definition": "自然的；天然的",
        "partOfSpeech": "a.",
        "example": "Example sentence for natural."
    },
    {
        "word": "simply",
        "phonetic": "/ˈsɪmpli/",
        "definition": "简单地；仅仅",
        "partOfSpeech": "adv.",
        "example": "Example sentence for simply."
    },
    {
        "word": "patience",
        "phonetic": "/ˈpeɪʃns/",
        "definition": "耐心；忍耐",
        "partOfSpeech": "n.",
        "example": "Example sentence for patience."
    },
    {
        "word": "essential",
        "phonetic": "/ɪˈsenʃl/",
        "definition": "必要的；基本的",
        "partOfSpeech": "a.",
        "example": "Example sentence for essential."
    },
    {
        "word": "oxygen",
        "phonetic": "/ˈɑːksɪdʒən/",
        "definition": "氧气",
        "partOfSpeech": "n.",
        "example": "Example sentence for oxygen."
    },
    {
        "word": "lunar",
        "phonetic": "/ˈluːnər/",
        "definition": "阴历的，月球的",
        "partOfSpeech": "a.",
        "example": "Example sentence for lunar."
    },
    {
        "word": "underline",
        "phonetic": "/ˌʌndərˈlaɪn/",
        "definition": "强调",
        "partOfSpeech": "v.",
        "example": "Example sentence for underline."
    },
    {
        "word": "intelligence",
        "phonetic": "/ɪnˈtelɪdʒəns/",
        "definition": "智力；智慧",
        "partOfSpeech": "n.",
        "example": "Example sentence for intelligence."
    },
    {
        "word": "impose",
        "phonetic": "/ɪmˈpoʊz/",
        "definition": "强加；施加",
        "partOfSpeech": "v.",
        "example": "Example sentence for impose."
    },
    {
        "word": "performance",
        "phonetic": "/pərˈfɔːrməns/",
        "definition": "表现",
        "partOfSpeech": "n.",
        "example": "Example sentence for performance."
    },
    {
        "word": "internal",
        "phonetic": "/ɪnˈtɜːrnl/",
        "definition": "内部的；国内的",
        "partOfSpeech": "a.",
        "example": "Example sentence for internal."
    },
    {
        "word": "semester",
        "phonetic": "/sɪˈmestər/",
        "definition": "学期",
        "partOfSpeech": "n.",
        "example": "Example sentence for semester."
    },
    {
        "word": "pose",
        "phonetic": "/poʊz/",
        "definition": "摆姿势；提出",
        "partOfSpeech": "v.",
        "example": "Example sentence for pose."
    },
    {
        "word": "frustrate",
        "phonetic": "/ˈfrʌstreɪt/",
        "definition": "挫败；使沮丧",
        "partOfSpeech": "v.",
        "example": "Example sentence for frustrate."
    },
    {
        "word": "principal",
        "phonetic": "/ˈprɪnsəpl/",
        "definition": "主要的；校长",
        "partOfSpeech": "a.",
        "example": "Example sentence for principal."
    },
    {
        "word": "volcano",
        "phonetic": "/vɑːlˈkeɪnoʊ/",
        "definition": "火山",
        "partOfSpeech": "n.",
        "example": "Example sentence for volcano."
    },
    {
        "word": "diverse",
        "phonetic": "/daɪˈvɜːrs/",
        "definition": "多样的；不同的",
        "partOfSpeech": "a.",
        "example": "Example sentence for diverse."
    },
    {
        "word": "typical",
        "phonetic": "/ˈtɪpɪkl/",
        "definition": "典型的；通常的",
        "partOfSpeech": "a.",
        "example": "Example sentence for typical."
    },
    {
        "word": "initiative",
        "phonetic": "/ɪˈnɪʃətɪv/",
        "definition": "主动性；倡议",
        "partOfSpeech": "n.",
        "example": "Example sentence for initiative."
    },
    {
        "word": "assumption",
        "phonetic": "/əˈsʌmpʃən/",
        "definition": "假设；设想",
        "partOfSpeech": "n.",
        "example": "Example sentence for assumption."
    },
    {
        "word": "effective",
        "phonetic": "/ɪˈfektɪv/",
        "definition": "有效的",
        "partOfSpeech": "a.",
        "example": "Example sentence for effective."
    },
    {
        "word": "tuition",
        "phonetic": "/tuˈɪʃn/",
        "definition": "学费；教学",
        "partOfSpeech": "n.",
        "example": "Example sentence for tuition."
    },
    {
        "word": "revenue",
        "phonetic": "/ˈrevənuː/",
        "definition": "收入；税收",
        "partOfSpeech": "n.",
        "example": "Example sentence for revenue."
    },
    {
        "word": "risk",
        "phonetic": "/rɪsk/",
        "definition": "风险；危险",
        "partOfSpeech": "n.",
        "example": "Example sentence for risk."
    },
    {
        "word": "bias",
        "phonetic": "/ˈbaɪəs/",
        "definition": "偏见；偏向",
        "partOfSpeech": "n.",
        "example": "Example sentence for bias."
    },
    {
        "word": "supervise",
        "phonetic": "/ˈsuːpərvaɪz/",
        "definition": "监督；管理",
        "partOfSpeech": "v.",
        "example": "Example sentence for supervise."
    },
    {
        "word": "employee",
        "phonetic": "/ɪmˈplɔɪiː/",
        "definition": "雇员；员工",
        "partOfSpeech": "n.",
        "example": "Example sentence for employee."
    },
    {
        "word": "potential",
        "phonetic": "/pəˈtenʃl/",
        "definition": "潜在的；可能的",
        "partOfSpeech": "a.",
        "example": "Example sentence for potential."
    },
    {
        "word": "principle",
        "phonetic": "/ˈprɪnsəpl/",
        "definition": "原则；原理",
        "partOfSpeech": "n.",
        "example": "Example sentence for principle."
    },
    {
        "word": "anyway",
        "phonetic": "/ˈeniweɪ/",
        "definition": "无论如何；总之",
        "partOfSpeech": "adv.",
        "example": "Example sentence for anyway."
    },
    {
        "word": "decline",
        "phonetic": "/dɪˈklaɪn/",
        "definition": "下降；拒绝",
        "partOfSpeech": "v.",
        "example": "Example sentence for decline."
    },
    {
        "word": "privacy",
        "phonetic": "/ˈpraɪvəsi/",
        "definition": "隐私",
        "partOfSpeech": "n.",
        "example": "Example sentence for privacy."
    },
    {
        "word": "brand",
        "phonetic": "/brænd/",
        "definition": "品牌",
        "partOfSpeech": "n.",
        "example": "Example sentence for brand."
    },
    {
        "word": "truly",
        "phonetic": "/ˈtruːli/",
        "definition": "真正地；忠实地",
        "partOfSpeech": "adv.",
        "example": "Example sentence for truly."
    },
    {
        "word": "combine",
        "phonetic": "/kəmˈbaɪn/",
        "definition": "结合",
        "partOfSpeech": "v.",
        "example": "Example sentence for combine."
    },
    {
        "word": "ignorance",
        "phonetic": "/ˈɪɡnərəns/",
        "definition": "无知",
        "partOfSpeech": "n.",
        "example": "Example sentence for ignorance."
    },
    {
        "word": "package",
        "phonetic": "/ˈpækɪdʒ/",
        "definition": "包裹；包装",
        "partOfSpeech": "n.",
        "example": "Example sentence for package."
    },
    {
        "word": "private",
        "phonetic": "/ˈpraɪvət/",
        "definition": "私人的；秘密的",
        "partOfSpeech": "a.",
        "example": "Example sentence for private."
    },
    {
        "word": "overwhelm",
        "phonetic": "/ˌoʊvərˈwelm/",
        "definition": "制服；压倒",
        "partOfSpeech": "v.",
        "example": "Example sentence for overwhelm."
    },
    {
        "word": "growth",
        "phonetic": "/ɡroʊθ/",
        "definition": "增长；发展",
        "partOfSpeech": "n.",
        "example": "Example sentence for growth."
    },
    {
        "word": "comprehension",
        "phonetic": "/ˌkɒmprɪˈhenʃn/",
        "definition": "理解（力）",
        "partOfSpeech": "n.",
        "example": "Example sentence for comprehension."
    },
    {
        "word": "sympathy",
        "phonetic": "/ˈsɪmpəθi/",
        "definition": "同情；共鸣",
        "partOfSpeech": "n.",
        "example": "Example sentence for sympathy."
    },
    {
        "word": "delicate",
        "phonetic": "/ˈdelɪkət/",
        "definition": "精致的；微妙的",
        "partOfSpeech": "a.",
        "example": "Example sentence for delicate."
    },
    {
        "word": "calendar",
        "phonetic": "/ˈkælɪndər/",
        "definition": "日历；日程",
        "partOfSpeech": "n.",
        "example": "Example sentence for calendar."
    },
    {
        "word": "vanish",
        "phonetic": "/ˈvænɪʃ/",
        "definition": "消失；灭绝",
        "partOfSpeech": "v.",
        "example": "Example sentence for vanish."
    },
    {
        "word": "select",
        "phonetic": "/sɪˈlekt/",
        "definition": "选择；挑选",
        "partOfSpeech": "v.",
        "example": "Example sentence for select."
    },
    {
        "word": "specific",
        "phonetic": "/spəˈsɪfɪk/",
        "definition": "特定的；具体的",
        "partOfSpeech": "a.",
        "example": "Example sentence for specific."
    },
    {
        "word": "realistic",
        "phonetic": "/ˌriːəˈlɪstɪk/",
        "definition": "现实的；实际的",
        "partOfSpeech": "a.",
        "example": "Example sentence for realistic."
    },
    {
        "word": "candidate",
        "phonetic": "/ˈkændɪdeɪt/",
        "definition": "候选人；申请人",
        "partOfSpeech": "n.",
        "example": "Example sentence for candidate."
    },
    {
        "word": "perceive",
        "phonetic": "/pərˈsiːv/",
        "definition": "感知；察觉",
        "partOfSpeech": "v.",
        "example": "Example sentence for perceive."
    },
    {
        "word": "embarrass",
        "phonetic": "/ɪmˈbærəs/",
        "definition": "使尴尬；困窘",
        "partOfSpeech": "v.",
        "example": "Example sentence for embarrass."
    },
    {
        "word": "council",
        "phonetic": "/ˈkaʊnsəl/",
        "definition": "委员会；理事会",
        "partOfSpeech": "n.",
        "example": "Example sentence for council."
    },
    {
        "word": "loan",
        "phonetic": "/loʊn/",
        "definition": "贷款；借款",
        "partOfSpeech": "n.",
        "example": "Example sentence for loan."
    },
    {
        "word": "value",
        "phonetic": "/ˈvæljuː/",
        "definition": "价值；重要性",
        "partOfSpeech": "n.",
        "example": "Example sentence for value."
    },
    {
        "word": "effort",
        "phonetic": "/ˈefərt/",
        "definition": "努力；尽力",
        "partOfSpeech": "n.",
        "example": "Example sentence for effort."
    },
    {
        "word": "consider",
        "phonetic": "/kənˈsɪdər/",
        "definition": "考虑；认为",
        "partOfSpeech": "v.",
        "example": "Example sentence for consider."
    },
    {
        "word": "response",
        "phonetic": "/rɪˈspɑːns/",
        "definition": "回应；答复",
        "partOfSpeech": "n.",
        "example": "Example sentence for response."
    },
    {
        "word": "experience",
        "phonetic": "/ɪkˈspɪriəns/",
        "definition": "经验；经历",
        "partOfSpeech": "n.",
        "example": "Example sentence for experience."
    },
    {
        "word": "helpful",
        "phonetic": "/ˈhelpfl/",
        "definition": "有帮助的；有益的",
        "partOfSpeech": "a.",
        "example": "Example sentence for helpful."
    },
    {
        "word": "community",
        "phonetic": "/kəˈmjuːnəti/",
        "definition": "社区；团体",
        "partOfSpeech": "n.",
        "example": "Example sentence for community."
    },
    {
        "word": "professional",
        "phonetic": "/prəˈfeʃənl/",
        "definition": "专业的",
        "partOfSpeech": "a.",
        "example": "Example sentence for professional."
    },
    {
        "word": "concern",
        "phonetic": "/kənˈsɜːrn/",
        "definition": "关心；担忧",
        "partOfSpeech": "n.",
        "example": "Example sentence for concern."
    },
    {
        "word": "achievement",
        "phonetic": "/əˈtʃiːvmənt/",
        "definition": "成就；完成",
        "partOfSpeech": "n.",
        "example": "Example sentence for achievement."
    },
    {
        "word": "increase",
        "phonetic": "/ɪnˈkriːs/",
        "definition": "增加；提高",
        "partOfSpeech": "v.",
        "example": "Example sentence for increase."
    },
    {
        "word": "stress",
        "phonetic": "/stres/",
        "definition": "压力；紧张",
        "partOfSpeech": "n.",
        "example": "Example sentence for stress."
    },
    {
        "word": "whatever",
        "phonetic": "/wətˈevər/",
        "definition": "无论什么",
        "partOfSpeech": "pron.",
        "example": "Example sentence for whatever."
    },
    {
        "word": "current",
        "phonetic": "/ˈkɜːrənt/",
        "definition": "当前的；流行的",
        "partOfSpeech": "a.",
        "example": "Example sentence for current."
    },
    {
        "word": "shift",
        "phonetic": "/ʃɪft/",
        "definition": "转变；改变",
        "partOfSpeech": "v.",
        "example": "Example sentence for shift."
    },
    {
        "word": "encourage",
        "phonetic": "/ɪnˈkɜːrɪdʒ/",
        "definition": "鼓励；激励",
        "partOfSpeech": "v.",
        "example": "Example sentence for encourage."
    },
    {
        "word": "associate",
        "phonetic": "/əˈsoʊsieɪt/",
        "definition": "关联；联合",
        "partOfSpeech": "v.",
        "example": "Example sentence for associate."
    },
    {
        "word": "unfortunately",
        "phonetic": "/ʌnˈfɔːtʃənətli/",
        "definition": "不幸地；遗憾地",
        "partOfSpeech": "adv.",
        "example": "Example sentence for unfortunately."
    },
    {
        "word": "participant",
        "phonetic": "/pɑːrˈtɪsɪpənt/",
        "definition": "参与者",
        "partOfSpeech": "n.",
        "example": "Example sentence for participant."
    },
    {
        "word": "rid",
        "phonetic": "/rɪd/",
        "definition": "摆脱；去除",
        "partOfSpeech": "v.",
        "example": "Example sentence for rid."
    },
    {
        "word": "invest",
        "phonetic": "/ɪnˈvest/",
        "definition": "投资；投入",
        "partOfSpeech": "v.",
        "example": "Example sentence for invest."
    },
    {
        "word": "puzzle",
        "phonetic": "/ˈpʌzl/",
        "definition": "难题；谜题",
        "partOfSpeech": "n.",
        "example": "Example sentence for puzzle."
    },
    {
        "word": "spot",
        "phonetic": "/spɑːt/",
        "definition": "发现；认出",
        "partOfSpeech": "v.",
        "example": "Example sentence for spot."
    },
    {
        "word": "fundamental",
        "phonetic": "/ˌfʌndəˈmentl/",
        "definition": "基本的；根本的",
        "partOfSpeech": "a.",
        "example": "Example sentence for fundamental."
    },
    {
        "word": "impatient",
        "phonetic": "/ɪmˈpeɪʃnt/",
        "definition": "不耐烦的",
        "partOfSpeech": "a.",
        "example": "Example sentence for impatient."
    },
    {
        "word": "deal",
        "phonetic": "/diːl/",
        "definition": "处理；交易",
        "partOfSpeech": "v.",
        "example": "Example sentence for deal."
    },
    {
        "word": "ensure",
        "phonetic": "/ɪnˈʃʊr/",
        "definition": "确保；保证",
        "partOfSpeech": "v.",
        "example": "Example sentence for ensure."
    },
    {
        "word": "expert",
        "phonetic": "/ˈekspɜːrt/",
        "definition": "专家；行家",
        "partOfSpeech": "n.",
        "example": "Example sentence for expert."
    },
    {
        "word": "financial",
        "phonetic": "/faɪˈnænʃl/",
        "definition": "财务的；金融的",
        "partOfSpeech": "a.",
        "example": "Example sentence for financial."
    },
    {
        "word": "difference",
        "phonetic": "/ˈdɪfrəns/",
        "definition": "差异；不同",
        "partOfSpeech": "n.",
        "example": "Example sentence for difference."
    },
    {
        "word": "exist",
        "phonetic": "/ɪɡˈzɪst/",
        "definition": "存在；生存",
        "partOfSpeech": "v.",
        "example": "Example sentence for exist."
    },
    {
        "word": "approve",
        "phonetic": "/əˈpruːv/",
        "definition": "批准；同意",
        "partOfSpeech": "v.",
        "example": "Example sentence for approve."
    },
    {
        "word": "supplement",
        "phonetic": "/ˈsʌplɪmənt/",
        "definition": "补充；增补",
        "partOfSpeech": "n.",
        "example": "Example sentence for supplement."
    },
    {
        "word": "distinct",
        "phonetic": "/dɪˈstɪŋkt/",
        "definition": "明显的；不同的",
        "partOfSpeech": "a.",
        "example": "Example sentence for distinct."
    },
    {
        "word": "merchant",
        "phonetic": "/ˈmɜːrtʃənt/",
        "definition": "商人；商贩",
        "partOfSpeech": "n.",
        "example": "Example sentence for merchant."
    },
    {
        "word": "amateur",
        "phonetic": "/ˈæmətər/",
        "definition": "业余爱好者；外行",
        "partOfSpeech": "n.",
        "example": "Example sentence for amateur."
    },
    {
        "word": "greedy",
        "phonetic": "/ˈɡriːdi/",
        "definition": "贪婪的；贪吃的",
        "partOfSpeech": "a.",
        "example": "Example sentence for greedy."
    },
    {
        "word": "authority",
        "phonetic": "/əˈθɔːrəti/",
        "definition": "权威；当局",
        "partOfSpeech": "n.",
        "example": "Example sentence for authority."
    },
    {
        "word": "acquaintance",
        "phonetic": "/əˈkweɪntəns/",
        "definition": "熟人",
        "partOfSpeech": "n.",
        "example": "Example sentence for acquaintance."
    },
    {
        "word": "personnel",
        "phonetic": "/ˌpɜːrsəˈnel/",
        "definition": "人员；职员",
        "partOfSpeech": "n.",
        "example": "Example sentence for personnel."
    },
    {
        "word": "retire",
        "phonetic": "/rɪˈtaɪər/",
        "definition": "退休；撤退",
        "partOfSpeech": "v.",
        "example": "Example sentence for retire."
    },
    {
        "word": "worthy",
        "phonetic": "/ˈwɜːrði/",
        "definition": "值得的；有价值的",
        "partOfSpeech": "a.",
        "example": "Example sentence for worthy."
    },
    {
        "word": "fame",
        "phonetic": "/feɪm/",
        "definition": "名声；声誉",
        "partOfSpeech": "n.",
        "example": "Example sentence for fame."
    },
    {
        "word": "educational",
        "phonetic": "/ˌedʒuˈkeɪʃənl/",
        "definition": "教育的",
        "partOfSpeech": "a.",
        "example": "Example sentence for educational."
    },
    {
        "word": "difficulty",
        "phonetic": "/ˈdɪfɪkəlti/",
        "definition": "困难；难题",
        "partOfSpeech": "n.",
        "example": "Example sentence for difficulty."
    },
    {
        "word": "qualify",
        "phonetic": "/ˈkwɑːlɪfaɪ/",
        "definition": "胜任；合格",
        "partOfSpeech": "v.",
        "example": "Example sentence for qualify."
    },
    {
        "word": "publish",
        "phonetic": "/ˈpʌblɪʃ/",
        "definition": "发布；出版",
        "partOfSpeech": "v.",
        "example": "Example sentence for publish."
    },
    {
        "word": "relationship",
        "phonetic": "/rɪˈleɪʃnʃɪp/",
        "definition": "关系；联系",
        "partOfSpeech": "n.",
        "example": "Example sentence for relationship."
    },
    {
        "word": "elegant",
        "phonetic": "/ˈelɪɡənt/",
        "definition": "优美的；高雅的",
        "partOfSpeech": "a.",
        "example": "Example sentence for elegant."
    },
    {
        "word": "confirm",
        "phonetic": "/kənˈfɜːrm/",
        "definition": "证实；确认",
        "partOfSpeech": "v.",
        "example": "Example sentence for confirm."
    },
    {
        "word": "website",
        "phonetic": "/ˈwebsaɪt/",
        "definition": "网站",
        "partOfSpeech": "n.",
        "example": "Example sentence for website."
    },
    {
        "word": "presumably",
        "phonetic": "/prɪˈzuːməbli/",
        "definition": "大概",
        "partOfSpeech": "adv.",
        "example": "Example sentence for presumably."
    },
    {
        "word": "melt",
        "phonetic": "/melt/",
        "definition": "（使）融化",
        "partOfSpeech": "v.",
        "example": "Example sentence for melt."
    },
    {
        "word": "tackle",
        "phonetic": "/ˈtækl/",
        "definition": "处理；用具",
        "partOfSpeech": "v.",
        "example": "Example sentence for tackle."
    },
    {
        "word": "rational",
        "phonetic": "/ˈræʃənl/",
        "definition": "理性的；合理的",
        "partOfSpeech": "a.",
        "example": "Example sentence for rational."
    },
    {
        "word": "concentrate",
        "phonetic": "/ˈkɑːnsntreɪt/",
        "definition": "集中",
        "partOfSpeech": "v.",
        "example": "Example sentence for concentrate."
    },
    {
        "word": "trap",
        "phonetic": "/træp/",
        "definition": "陷阱；捕捉",
        "partOfSpeech": "v.",
        "example": "Example sentence for trap."
    },
    {
        "word": "accuse",
        "phonetic": "/əˈkjuːz/",
        "definition": "指控；指责",
        "partOfSpeech": "v.",
        "example": "Example sentence for accuse."
    },
    {
        "word": "formal",
        "phonetic": "/ˈfɔːrməl/",
        "definition": "正式的；正规的",
        "partOfSpeech": "a.",
        "example": "Example sentence for formal."
    },
    {
        "word": "protective",
        "phonetic": "/prəˈtektɪv/",
        "definition": "保护的；防护的",
        "partOfSpeech": "a.",
        "example": "Example sentence for protective."
    },
    {
        "word": "crude",
        "phonetic": "/kruːd/",
        "definition": "粗糙的；未加工的",
        "partOfSpeech": "a.",
        "example": "Example sentence for crude."
    },
    {
        "word": "scenery",
        "phonetic": "/ˈsiːnəri/",
        "definition": "风景；景色",
        "partOfSpeech": "n.",
        "example": "Example sentence for scenery."
    },
    {
        "word": "vivid",
        "phonetic": "/ˈvɪvɪd/",
        "definition": "生动的；鲜艳的",
        "partOfSpeech": "a.",
        "example": "Example sentence for vivid."
    },
    {
        "word": "genius",
        "phonetic": "/ˈdʒiːniəs/",
        "definition": "天才；才智",
        "partOfSpeech": "n.",
        "example": "Example sentence for genius."
    },
    {
        "word": "neglect",
        "phonetic": "/nɪˈɡlekt/",
        "definition": "忽视；忽略",
        "partOfSpeech": "v.",
        "example": "Example sentence for neglect."
    },
    {
        "word": "temporary",
        "phonetic": "/ˈtempəreri/",
        "definition": "临时的",
        "partOfSpeech": "a.",
        "example": "Example sentence for temporary."
    },
    {
        "word": "withdraw",
        "phonetic": "/wɪðˈdrɔː/",
        "definition": "撤回；退回",
        "partOfSpeech": "v.",
        "example": "Example sentence for withdraw."
    },
    {
        "word": "extension",
        "phonetic": "/ɪkˈstenʃən/",
        "definition": "延长；扩展",
        "partOfSpeech": "n.",
        "example": "Example sentence for extension."
    },
    {
        "word": "property",
        "phonetic": "/ˈprɑːpəti/",
        "definition": "财产；属性",
        "partOfSpeech": "n.",
        "example": "Example sentence for property."
    },
    {
        "word": "aggressive",
        "phonetic": "/əˈɡresɪv/",
        "definition": "侵略的；好斗的",
        "partOfSpeech": "a.",
        "example": "Example sentence for aggressive."
    },
    {
        "word": "mild",
        "phonetic": "/maɪld/",
        "definition": "温和的；轻微的",
        "partOfSpeech": "a.",
        "example": "Example sentence for mild."
    },
    {
        "word": "accord",
        "phonetic": "/əˈkɔːrd/",
        "definition": "使一致；符合",
        "partOfSpeech": "v.",
        "example": "Example sentence for accord."
    },
    {
        "word": "shrink",
        "phonetic": "/ʃrɪŋk/",
        "definition": "收缩；缩水",
        "partOfSpeech": "v.",
        "example": "Example sentence for shrink."
    },
    {
        "word": "grief",
        "phonetic": "/ɡriːf/",
        "definition": "悲伤；痛苦",
        "partOfSpeech": "n.",
        "example": "Example sentence for grief."
    },
    {
        "word": "export",
        "phonetic": "/ɪkˈspɔːrt/",
        "definition": "出口；输出",
        "partOfSpeech": "v.",
        "example": "Example sentence for export."
    },
    {
        "word": "controversial",
        "phonetic": "/ˌkɑːntrəˈvɜːrʃl/",
        "definition": "争论的",
        "partOfSpeech": "a.",
        "example": "Example sentence for controversial."
    },
    {
        "word": "appearance",
        "phonetic": "/əˈpɪrəns/",
        "definition": "外貌；出现",
        "partOfSpeech": "n.",
        "example": "Example sentence for appearance."
    },
    {
        "word": "assure",
        "phonetic": "/əˈʃʊr/",
        "definition": "保证；使确信",
        "partOfSpeech": "v.",
        "example": "Example sentence for assure."
    },
    {
        "word": "stem",
        "phonetic": "/stem/",
        "definition": "阻止；源于",
        "partOfSpeech": "v.",
        "example": "Example sentence for stem."
    },
    {
        "word": "commitment",
        "phonetic": "/kəˈmɪtmənt/",
        "definition": "承诺",
        "partOfSpeech": "n.",
        "example": "Example sentence for commitment."
    },
    {
        "word": "scheme",
        "phonetic": "/skiːm/",
        "definition": "计划；方案",
        "partOfSpeech": "n.",
        "example": "Example sentence for scheme."
    },
    {
        "word": "global",
        "phonetic": "/ˈɡloʊbl/",
        "definition": "全球的；全世界的",
        "partOfSpeech": "a.",
        "example": "Example sentence for global."
    },
    {
        "word": "expense",
        "phonetic": "/ɪkˈspens/",
        "definition": "花费；开支",
        "partOfSpeech": "n.",
        "example": "Example sentence for expense."
    },
    {
        "word": "regardless",
        "phonetic": "/rɪˈɡɑːrdləs/",
        "definition": "不管怎样",
        "partOfSpeech": "adv.",
        "example": "Example sentence for regardless."
    },
    {
        "word": "interference",
        "phonetic": "/ˌɪntərˈfɪrəns/",
        "definition": "干涉；干扰",
        "partOfSpeech": "n.",
        "example": "Example sentence for interference."
    },
    {
        "word": "plague",
        "phonetic": "/pleɪɡ/",
        "definition": "瘟疫；灾难",
        "partOfSpeech": "n.",
        "example": "Example sentence for plague."
    },
    {
        "word": "rescue",
        "phonetic": "/ˈreskjuː/",
        "definition": "救援；解救",
        "partOfSpeech": "v.",
        "example": "Example sentence for rescue."
    },
    {
        "word": "executive",
        "phonetic": "/ɪɡˈzekjutɪv/",
        "definition": "执行的；行政的",
        "partOfSpeech": "a.",
        "example": "Example sentence for executive."
    },
    {
        "word": "negotiate",
        "phonetic": "/nɪˈɡoʊʃieɪt/",
        "definition": "协商；谈判",
        "partOfSpeech": "v.",
        "example": "Example sentence for negotiate."
    },
    {
        "word": "commodity",
        "phonetic": "/kəˈmɑːdəti/",
        "definition": "商品",
        "partOfSpeech": "n.",
        "example": "Example sentence for commodity."
    },
    {
        "word": "straightforward",
        "phonetic": "/ˌstreɪtˈfɔːrwərd/",
        "definition": "直率的；简单的",
        "partOfSpeech": "a.",
        "example": "Example sentence for straightforward."
    },
    {
        "word": "abrupt",
        "phonetic": "/əˈbrʌpt/",
        "definition": "突然的；急剧的",
        "partOfSpeech": "a.",
        "example": "Example sentence for abrupt."
    },
    {
        "word": "odd",
        "phonetic": "/ɑːd/",
        "definition": "奇怪的；单数的",
        "partOfSpeech": "a.",
        "example": "Example sentence for odd."
    },
    {
        "word": "recruit",
        "phonetic": "/rɪˈkruːt/",
        "definition": "招募；吸收",
        "partOfSpeech": "v.",
        "example": "Example sentence for recruit."
    },
    {
        "word": "illustrate",
        "phonetic": "/ˈɪləstreɪt/",
        "definition": "说明；阐明",
        "partOfSpeech": "v.",
        "example": "Example sentence for illustrate."
    },
    {
        "word": "readily",
        "phonetic": "/ˈredɪli/",
        "definition": "容易地；乐意地",
        "partOfSpeech": "adv.",
        "example": "Example sentence for readily."
    },
    {
        "word": "virtue",
        "phonetic": "/ˈvɜːrtʃuː/",
        "definition": "美德；优点",
        "partOfSpeech": "n.",
        "example": "Example sentence for virtue."
    },
    {
        "word": "resume",
        "phonetic": "/rɪˈzuːm/",
        "definition": "重新开始；简历",
        "partOfSpeech": "v.",
        "example": "Example sentence for resume."
    },
    {
        "word": "summarize",
        "phonetic": "/ˈsʌməraɪz/",
        "definition": "总结；概括",
        "partOfSpeech": "v.",
        "example": "Example sentence for summarize."
    },
    {
        "word": "workshop",
        "phonetic": "/ˈwɜːrkʃɑːp/",
        "definition": "车间；研讨会",
        "partOfSpeech": "n.",
        "example": "Example sentence for workshop."
    },
    {
        "word": "welfare",
        "phonetic": "/ˈwelfer/",
        "definition": "福利",
        "partOfSpeech": "n.",
        "example": "Example sentence for welfare."
    },
    {
        "word": "plot",
        "phonetic": "/plɑːt/",
        "definition": "情节；阴谋",
        "partOfSpeech": "n.",
        "example": "Example sentence for plot."
    },
    {
        "word": "agency",
        "phonetic": "/ˈeɪdʒənsi/",
        "definition": "代理机构",
        "partOfSpeech": "n.",
        "example": "Example sentence for agency."
    },
    {
        "word": "decrease",
        "phonetic": "/dɪˈkriːs/",
        "definition": "减少",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for decrease."
    },
    {
        "word": "expose",
        "phonetic": "/ɪkˈspoʊz/",
        "definition": "暴露；揭露",
        "partOfSpeech": "vt.",
        "example": "Example sentence for expose."
    },
    {
        "word": "device",
        "phonetic": "/dɪˈvaɪs/",
        "definition": "装置；策略",
        "partOfSpeech": "n.",
        "example": "Example sentence for device."
    },
    {
        "word": "survival",
        "phonetic": "/sərˈvaɪvl/",
        "definition": "幸存（者）",
        "partOfSpeech": "n.",
        "example": "Example sentence for survival."
    },
    {
        "word": "witness",
        "phonetic": "/ˈwɪtnəs/",
        "definition": "目击者；目击",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for witness."
    },
    {
        "word": "commercial",
        "phonetic": "/kəˈmɜːrʃl/",
        "definition": "商业的",
        "partOfSpeech": "a.",
        "example": "Example sentence for commercial."
    },
    {
        "word": "selection",
        "phonetic": "/sɪˈlekʃən/",
        "definition": "选择；挑选",
        "partOfSpeech": "n.",
        "example": "Example sentence for selection."
    },
    {
        "word": "appliance",
        "phonetic": "/əˈplaɪəns/",
        "definition": "应用",
        "partOfSpeech": "n.",
        "example": "Example sentence for appliance."
    },
    {
        "word": "target",
        "phonetic": "/ˈtɑːrɡɪt/",
        "definition": "目标；靶子",
        "partOfSpeech": "n.",
        "example": "Example sentence for target."
    },
    {
        "word": "appropriate",
        "phonetic": "/əˈproʊpriət/",
        "definition": "合适的",
        "partOfSpeech": "a.",
        "example": "Example sentence for appropriate."
    },
    {
        "word": "sheer",
        "phonetic": "/ʃɪr/",
        "definition": "纯粹的",
        "partOfSpeech": "a.",
        "example": "Example sentence for sheer."
    },
    {
        "word": "network",
        "phonetic": "/ˈnetwɜːrk/",
        "definition": "网络；联络网",
        "partOfSpeech": "n.",
        "example": "Example sentence for network."
    },
    {
        "word": "persuasion",
        "phonetic": "/pərˈsweɪʒən/",
        "definition": "说服",
        "partOfSpeech": "n.",
        "example": "Example sentence for persuasion."
    },
    {
        "word": "revolutionary",
        "phonetic": "/ˌrevəˈluːʃəneri/",
        "definition": "革命的",
        "partOfSpeech": "a.",
        "example": "Example sentence for revolutionary."
    },
    {
        "word": "replace",
        "phonetic": "/rɪˈpleɪs/",
        "definition": "替换；取代",
        "partOfSpeech": "v.",
        "example": "Example sentence for replace."
    },
    {
        "word": "pace",
        "phonetic": "/peɪs/",
        "definition": "步伐；速度",
        "partOfSpeech": "n.",
        "example": "Example sentence for pace."
    },
    {
        "word": "update",
        "phonetic": "/ˌʌpˈdeɪt/",
        "definition": "更新",
        "partOfSpeech": "v.",
        "example": "Example sentence for update."
    },
    {
        "word": "complicated",
        "phonetic": "/ˈkɑːmplɪkeɪtɪd/",
        "definition": "复杂的",
        "partOfSpeech": "a.",
        "example": "Example sentence for complicated."
    },
    {
        "word": "extensive",
        "phonetic": "/ɪkˈstensɪv/",
        "definition": "广泛的；大量的",
        "partOfSpeech": "a.",
        "example": "Example sentence for extensive."
    },
    {
        "word": "disguise",
        "phonetic": "/dɪsˈɡaɪz/",
        "definition": "假扮；掩饰",
        "partOfSpeech": "v.",
        "example": "Example sentence for disguise."
    },
    {
        "word": "accent",
        "phonetic": "/ˈæksent/",
        "definition": "口音；重音",
        "partOfSpeech": "n.",
        "example": "Example sentence for accent."
    },
    {
        "word": "senior",
        "phonetic": "/ˈsiːniər/",
        "definition": "高级的；年长的",
        "partOfSpeech": "a.",
        "example": "Example sentence for senior."
    },
    {
        "word": "consultant",
        "phonetic": "/kənˈsʌltənt/",
        "definition": "顾问",
        "partOfSpeech": "n.",
        "example": "Example sentence for consultant."
    },
    {
        "word": "cruise",
        "phonetic": "/kruːz/",
        "definition": "游船；巡航",
        "partOfSpeech": "n.",
        "example": "Example sentence for cruise."
    },
    {
        "word": "collective",
        "phonetic": "/kəˈlektɪv/",
        "definition": "集体的",
        "partOfSpeech": "a.",
        "example": "Example sentence for collective."
    },
    {
        "word": "profit",
        "phonetic": "/ˈprɑːfɪt/",
        "definition": "利润；收益",
        "partOfSpeech": "n.",
        "example": "Example sentence for profit."
    },
    {
        "word": "financial",
        "phonetic": "/faɪˈnænʃl/",
        "definition": "财务的；金融的",
        "partOfSpeech": "a.",
        "example": "Example sentence for financial."
    },
    {
        "word": "breed",
        "phonetic": "/briːd/",
        "definition": "繁殖；培养",
        "partOfSpeech": "v.",
        "example": "Example sentence for breed."
    },
    {
        "word": "prominent",
        "phonetic": "/ˈprɑːmɪnənt/",
        "definition": "突出的",
        "partOfSpeech": "a.",
        "example": "Example sentence for prominent."
    },
    {
        "word": "shelter",
        "phonetic": "/ˈʃeltər/",
        "definition": "庇护所；避难所",
        "partOfSpeech": "n.",
        "example": "Example sentence for shelter."
    },
    {
        "word": "divorce",
        "phonetic": "/dɪˈvɔːrs/",
        "definition": "离婚",
        "partOfSpeech": "n.",
        "example": "Example sentence for divorce."
    },
    {
        "word": "violence",
        "phonetic": "/ˈvaɪələns/",
        "definition": "暴力；猛烈",
        "partOfSpeech": "n.",
        "example": "Example sentence for violence."
    },
    {
        "word": "depression",
        "phonetic": "/dɪˈpreʃən/",
        "definition": "抑郁",
        "partOfSpeech": "n.",
        "example": "Example sentence for depression."
    },
    {
        "word": "violate",
        "phonetic": "/ˈvaɪəleɪt/",
        "definition": "违反；侵犯",
        "partOfSpeech": "v.",
        "example": "Example sentence for violate."
    },
    {
        "word": "annual",
        "phonetic": "/ˈænjuəl/",
        "definition": "每年的",
        "partOfSpeech": "a.",
        "example": "Example sentence for annual."
    },
    {
        "word": "delivery",
        "phonetic": "/dɪˈlɪvəri/",
        "definition": "交付；传递",
        "partOfSpeech": "n.",
        "example": "Example sentence for delivery."
    },
    {
        "word": "entertain",
        "phonetic": "/ˌentərˈteɪn/",
        "definition": "娱乐；款待",
        "partOfSpeech": "v.",
        "example": "Example sentence for entertain."
    },
    {
        "word": "urgent",
        "phonetic": "/ˈɜːrdʒənt/",
        "definition": "紧急的；急迫的",
        "partOfSpeech": "a.",
        "example": "Example sentence for urgent."
    },
    {
        "word": "logic",
        "phonetic": "/ˈlɑːdʒɪk/",
        "definition": "逻辑",
        "partOfSpeech": "n.",
        "example": "Example sentence for logic."
    },
    {
        "word": "flash",
        "phonetic": "/flæʃ/",
        "definition": "闪光；闪现",
        "partOfSpeech": "n.",
        "example": "Example sentence for flash."
    },
    {
        "word": "blend",
        "phonetic": "/blend/",
        "definition": "混合；融合",
        "partOfSpeech": "v.",
        "example": "Example sentence for blend."
    },
    {
        "word": "circular",
        "phonetic": "/ˈsɜːrkjələr/",
        "definition": "圆形的；循环的",
        "partOfSpeech": "a.",
        "example": "Example sentence for circular."
    },
    {
        "word": "gloomy",
        "phonetic": "/ˈɡluːmi/",
        "definition": "阴暗的；沮丧的",
        "partOfSpeech": "a.",
        "example": "Example sentence for gloomy."
    },
    {
        "word": "emerge",
        "phonetic": "/iˈmɜːrdʒ/",
        "definition": "出现；浮现",
        "partOfSpeech": "v.",
        "example": "Example sentence for emerge."
    },
    {
        "word": "advanced",
        "phonetic": "/ədˈvænst/",
        "definition": "高级的；先进的",
        "partOfSpeech": "a.",
        "example": "Example sentence for advanced."
    },
    {
        "word": "civil",
        "phonetic": "/ˈsɪvl/",
        "definition": "民事的；文明的",
        "partOfSpeech": "a.",
        "example": "Example sentence for civil."
    },
    {
        "word": "recreation",
        "phonetic": "/ˌriːkriˈeɪʃən/",
        "definition": "娱乐；消遣",
        "partOfSpeech": "n.",
        "example": "Example sentence for recreation."
    },
    {
        "word": "luxury",
        "phonetic": "/ˈlʌkʃəri/",
        "definition": "奢侈；奢华",
        "partOfSpeech": "n.",
        "example": "Example sentence for luxury."
    },
    {
        "word": "image",
        "phonetic": "/ˈɪmɪdʒ/",
        "definition": "形象；影像",
        "partOfSpeech": "n.",
        "example": "Example sentence for image."
    },
    {
        "word": "medium",
        "phonetic": "/ˈmiːdiəm/",
        "definition": "媒介；工具",
        "partOfSpeech": "n.",
        "example": "Example sentence for medium."
    },
    {
        "word": "abuse",
        "phonetic": "/əˈbjuːs/",
        "definition": "滥用；虐待",
        "partOfSpeech": "vt.",
        "example": "Example sentence for abuse."
    },
    {
        "word": "justice",
        "phonetic": "/ˈdʒʌstɪs/",
        "definition": "公正；司法",
        "partOfSpeech": "n.",
        "example": "Example sentence for justice."
    },
    {
        "word": "competent",
        "phonetic": "/ˈkɑːmpɪtənt/",
        "definition": "有能力的",
        "partOfSpeech": "a.",
        "example": "Example sentence for competent."
    },
    {
        "word": "inner",
        "phonetic": "/ˈɪnər/",
        "definition": "内部的；内心的",
        "partOfSpeech": "a.",
        "example": "Example sentence for inner."
    },
    {
        "word": "injury",
        "phonetic": "/ˈɪndʒəri/",
        "definition": "伤害；损伤",
        "partOfSpeech": "n.",
        "example": "Example sentence for injury."
    },
    {
        "word": "impress",
        "phonetic": "/ɪmˈpres/",
        "definition": "给…留下深刻印象",
        "partOfSpeech": "v.",
        "example": "Example sentence for impress."
    },
    {
        "word": "vehicle",
        "phonetic": "/ˈviːəkl/",
        "definition": "车辆；工具",
        "partOfSpeech": "n.",
        "example": "Example sentence for vehicle."
    },
    {
        "word": "channel",
        "phonetic": "/ˈtʃænl/",
        "definition": "渠道；频道",
        "partOfSpeech": "n.",
        "example": "Example sentence for channel."
    },
    {
        "word": "cultivate",
        "phonetic": "/ˈkʌltɪveɪt/",
        "definition": "培养；耕作",
        "partOfSpeech": "v.",
        "example": "Example sentence for cultivate."
    },
    {
        "word": "rob",
        "phonetic": "/rɑːb/",
        "definition": "抢劫；盗取",
        "partOfSpeech": "v.",
        "example": "Example sentence for rob."
    },
    {
        "word": "pension",
        "phonetic": "/ˈpenʃn/",
        "definition": "养老金；退休金",
        "partOfSpeech": "n.",
        "example": "Example sentence for pension."
    },
    {
        "word": "explicit",
        "phonetic": "/ɪkˈsplɪsɪt/",
        "definition": "明确的；直言的",
        "partOfSpeech": "a.",
        "example": "Example sentence for explicit."
    },
    {
        "word": "wander",
        "phonetic": "/ˈwɑːndər/",
        "definition": "漫游；徘徊",
        "partOfSpeech": "v.",
        "example": "Example sentence for wander."
    },
    {
        "word": "enable",
        "phonetic": "/ɪˈneɪbl/",
        "definition": "使能够；授权",
        "partOfSpeech": "v.",
        "example": "Example sentence for enable."
    },
    {
        "word": "strip",
        "phonetic": "/strɪp/",
        "definition": "脱去；剥夺",
        "partOfSpeech": "v.",
        "example": "Example sentence for strip."
    },
    {
        "word": "married",
        "phonetic": "/ˈmærɪd/",
        "definition": "已婚的",
        "partOfSpeech": "a.",
        "example": "Example sentence for married."
    },
    {
        "word": "locate",
        "phonetic": "/ˈloʊkeɪt/",
        "definition": "定位；找到",
        "partOfSpeech": "v.",
        "example": "Example sentence for locate."
    },
    {
        "word": "bankrupt",
        "phonetic": "/ˈbæŋkrʌpt/",
        "definition": "破产的；倒闭的",
        "partOfSpeech": "a.",
        "example": "Example sentence for bankrupt."
    },
    {
        "word": "lease",
        "phonetic": "/liːs/",
        "definition": "租赁；租约",
        "partOfSpeech": "n.",
        "example": "Example sentence for lease."
    },
    {
        "word": "greenhouse",
        "phonetic": "/ˈɡriːnhaʊs/",
        "definition": "温室",
        "partOfSpeech": "n.",
        "example": "Example sentence for greenhouse."
    },
    {
        "word": "secure",
        "phonetic": "/sɪˈkjʊr/",
        "definition": "安全的；得到",
        "partOfSpeech": "a./vt.",
        "example": "Example sentence for secure."
    },
    {
        "word": "historic",
        "phonetic": "/hɪˈstɔːrɪk/",
        "definition": "历史上著名的",
        "partOfSpeech": "a.",
        "example": "Example sentence for historic."
    },
    {
        "word": "twist",
        "phonetic": "/twɪst/",
        "definition": "使缠绕",
        "partOfSpeech": "v.",
        "example": "Example sentence for twist."
    },
    {
        "word": "balcony",
        "phonetic": "/ˈbælkəni/",
        "definition": "阳台；楼厅",
        "partOfSpeech": "n.",
        "example": "Example sentence for balcony."
    },
    {
        "word": "tragic",
        "phonetic": "/ˈtrædʒɪk/",
        "definition": "悲惨的",
        "partOfSpeech": "a.",
        "example": "Example sentence for tragic."
    },
    {
        "word": "occasion",
        "phonetic": "/əˈkeɪʒn/",
        "definition": "时刻；引起",
        "partOfSpeech": "n./vt.",
        "example": "Example sentence for occasion."
    },
    {
        "word": "tedious",
        "phonetic": "/ˈtiːdiəs/",
        "definition": "乏味的",
        "partOfSpeech": "a.",
        "example": "Example sentence for tedious."
    },
    {
        "word": "cling",
        "phonetic": "/klɪŋ/",
        "definition": "黏着；坚持",
        "partOfSpeech": "v.",
        "example": "Example sentence for cling."
    },
    {
        "word": "similar",
        "phonetic": "/ˈsɪmələr/",
        "definition": "类似的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for similar."
    },
    {
        "word": "debate",
        "phonetic": "/dɪˈbeɪt/",
        "definition": "争论；辩论",
        "partOfSpeech": "n.",
        "example": "Example sentence for debate."
    },
    {
        "word": "state",
        "phonetic": "/steɪt/",
        "definition": "州；国家",
        "partOfSpeech": "n.",
        "example": "Example sentence for state."
    },
    {
        "word": "tradition",
        "phonetic": "/trəˈdɪʃn/",
        "definition": "传统",
        "partOfSpeech": "n.",
        "example": "Example sentence for tradition."
    },
    {
        "word": "wonder",
        "phonetic": "/ˈwʌndər/",
        "definition": "想知道",
        "partOfSpeech": "v.",
        "example": "Example sentence for wonder."
    },
    {
        "word": "mostly",
        "phonetic": "/ˈmoʊstli/",
        "definition": "大部分；通常",
        "partOfSpeech": "adv.",
        "example": "Example sentence for mostly."
    },
    {
        "word": "suggest",
        "phonetic": "/səˈdʒest/",
        "definition": "表明；建议；暗示",
        "partOfSpeech": "v.",
        "example": "Example sentence for suggest."
    },
    {
        "word": "derive",
        "phonetic": "/dɪˈraɪv/",
        "definition": "来自；起源于",
        "partOfSpeech": "v.",
        "example": "Example sentence for derive."
    },
    {
        "word": "average",
        "phonetic": "/ˈævərɪdʒ/",
        "definition": "普通的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for average."
    },
    {
        "word": "personality",
        "phonetic": "/ˌpɜːrsəˈnæləti/",
        "definition": "性格",
        "partOfSpeech": "n.",
        "example": "Example sentence for personality."
    },
    {
        "word": "item",
        "phonetic": "/ˈaɪtəm/",
        "definition": "条款；项目",
        "partOfSpeech": "n.",
        "example": "Example sentence for item."
    },
    {
        "word": "trade",
        "phonetic": "/treɪd/",
        "definition": "贸易；生意",
        "partOfSpeech": "n.",
        "example": "Example sentence for trade."
    },
    {
        "word": "achieve",
        "phonetic": "/əˈtʃiːv/",
        "definition": "达到；成功",
        "partOfSpeech": "v.",
        "example": "Example sentence for achieve."
    },
    {
        "word": "cause",
        "phonetic": "/kɔːz/",
        "definition": "原因；导致",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for cause."
    },
    {
        "word": "opportunity",
        "phonetic": "/ˌɑːpərˈtuːnəti/",
        "definition": "机会；时机",
        "partOfSpeech": "n.",
        "example": "Example sentence for opportunity."
    },
    {
        "word": "attach",
        "phonetic": "/əˈtætʃ/",
        "definition": "附上；重视",
        "partOfSpeech": "v.",
        "example": "Example sentence for attach."
    },
    {
        "word": "ability",
        "phonetic": "/əˈbɪləti/",
        "definition": "能力；才能",
        "partOfSpeech": "n.",
        "example": "Example sentence for ability."
    },
    {
        "word": "impact",
        "phonetic": "/ˈɪmpækt/",
        "definition": "影响；作用",
        "partOfSpeech": "n.",
        "example": "Example sentence for impact."
    },
    {
        "word": "environment",
        "phonetic": "/ɪnˈvaɪrənmənt/",
        "definition": "自然环境",
        "partOfSpeech": "n.",
        "example": "Example sentence for environment."
    },
    {
        "word": "facility",
        "phonetic": "/fəˈsɪləti/",
        "definition": "设施；才能；便利",
        "partOfSpeech": "n.",
        "example": "Example sentence for facility."
    },
    {
        "word": "powerful",
        "phonetic": "/ˈpaʊərfl/",
        "definition": "有权力的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for powerful."
    },
    {
        "word": "disorder",
        "phonetic": "/dɪsˈɔːrdər/",
        "definition": "混乱；失调",
        "partOfSpeech": "n.",
        "example": "Example sentence for disorder."
    },
    {
        "word": "edit",
        "phonetic": "/ˈedɪt/",
        "definition": "编辑，校订；剪辑",
        "partOfSpeech": "vt.",
        "example": "Example sentence for edit."
    },
    {
        "word": "participate",
        "phonetic": "/pɑːrˈtɪsɪpeɪt/",
        "definition": "参加",
        "partOfSpeech": "vi.",
        "example": "Example sentence for participate."
    },
    {
        "word": "shortly",
        "phonetic": "/ˈʃɔːrtli/",
        "definition": "立刻；不耐烦地",
        "partOfSpeech": "adv.",
        "example": "Example sentence for shortly."
    },
    {
        "word": "graduate",
        "phonetic": "/ˈɡrædʒuət/",
        "definition": "毕业生；研究生",
        "partOfSpeech": "n.",
        "example": "Example sentence for graduate."
    },
    {
        "word": "grasp",
        "phonetic": "/ɡræsp/",
        "definition": "抓紧；理解",
        "partOfSpeech": "vt./n.",
        "example": "Example sentence for grasp."
    },
    {
        "word": "stain",
        "phonetic": "/steɪn/",
        "definition": "沾污，染色；污点",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for stain."
    },
    {
        "word": "privacy",
        "phonetic": "/ˈpraɪvəsi/",
        "definition": "隐私",
        "partOfSpeech": "n.",
        "example": "Example sentence for privacy."
    },
    {
        "word": "account",
        "phonetic": "/əˈkaʊnt/",
        "definition": "账户",
        "partOfSpeech": "n.",
        "example": "Example sentence for account."
    },
    {
        "word": "damage",
        "phonetic": "/ˈdæmɪdʒ/",
        "definition": "损害，损坏",
        "partOfSpeech": "v.",
        "example": "Example sentence for damage."
    },
    {
        "word": "avoid",
        "phonetic": "/əˈvɔɪd/",
        "definition": "避免；回避",
        "partOfSpeech": "v.",
        "example": "Example sentence for avoid."
    },
    {
        "word": "engage",
        "phonetic": "/ɪnˈɡeɪdʒ/",
        "definition": "吸引；雇用",
        "partOfSpeech": "v.",
        "example": "Example sentence for engage."
    },
    {
        "word": "require",
        "phonetic": "/rɪˈkwaɪər/",
        "definition": "需要；要求",
        "partOfSpeech": "v.",
        "example": "Example sentence for require."
    },
    {
        "word": "resource",
        "phonetic": "/rɪˈsɔːrs/",
        "definition": "资源，财力",
        "partOfSpeech": "n.",
        "example": "Example sentence for resource."
    },
    {
        "word": "contract",
        "phonetic": "/ˈkɑːntrækt/",
        "definition": "合同，契约",
        "partOfSpeech": "n.",
        "example": "Example sentence for contract."
    },
    {
        "word": "stability",
        "phonetic": "/stəˈbɪləti/",
        "definition": "稳定性",
        "partOfSpeech": "n.",
        "example": "Example sentence for stability."
    },
    {
        "word": "confuse",
        "phonetic": "/kənˈfjuːz/",
        "definition": "使困惑；混乱",
        "partOfSpeech": "vt.",
        "example": "Example sentence for confuse."
    },
    {
        "word": "overlook",
        "phonetic": "/ˌoʊvərˈlʊk/",
        "definition": "忽略；宽恕",
        "partOfSpeech": "vt.",
        "example": "Example sentence for overlook."
    },
    {
        "word": "weird",
        "phonetic": "/wɪrd/",
        "definition": "古怪的；怪诞的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for weird."
    },
    {
        "word": "trail",
        "phonetic": "/treɪl/",
        "definition": "踪迹；磨蹭",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for trail."
    },
    {
        "word": "injure",
        "phonetic": "/ˈɪndʒər/",
        "definition": "伤害",
        "partOfSpeech": "vt.",
        "example": "Example sentence for injure."
    },
    {
        "word": "elect",
        "phonetic": "/ɪˈlekt/",
        "definition": "选举；选择",
        "partOfSpeech": "v.",
        "example": "Example sentence for elect."
    },
    {
        "word": "talent",
        "phonetic": "/ˈtælənt/",
        "definition": "才能，天资；人才",
        "partOfSpeech": "n.",
        "example": "Example sentence for talent."
    },
    {
        "word": "reap",
        "phonetic": "/riːp/",
        "definition": "收割；获得",
        "partOfSpeech": "vt.",
        "example": "Example sentence for reap."
    },
    {
        "word": "laboratory",
        "phonetic": "/ˈlæbrətɔːri/",
        "definition": "实验室",
        "partOfSpeech": "n.",
        "example": "Example sentence for laboratory."
    },
    {
        "word": "recycle",
        "phonetic": "/ˌriːˈsaɪkl/",
        "definition": "回收利用；再循环",
        "partOfSpeech": "v.",
        "example": "Example sentence for recycle."
    },
    {
        "word": "conscious",
        "phonetic": "/ˈkɑːnʃəs/",
        "definition": "意识到的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for conscious."
    },
    {
        "word": "represent",
        "phonetic": "/ˌreprɪˈzent/",
        "definition": "象征；描绘",
        "partOfSpeech": "vt.",
        "example": "Example sentence for represent."
    },
    {
        "word": "suggestion",
        "phonetic": "/səˈdʒestʃən/",
        "definition": "建议；暗示",
        "partOfSpeech": "n.",
        "example": "Example sentence for suggestion."
    },
    {
        "word": "suicide",
        "phonetic": "/ˈsuːɪsaɪd/",
        "definition": "自取灭亡",
        "partOfSpeech": "n.",
        "example": "Example sentence for suicide."
    },
    {
        "word": "strengthen",
        "phonetic": "/ˈstreŋθən/",
        "definition": "加强，巩固",
        "partOfSpeech": "vt.",
        "example": "Example sentence for strengthen."
    },
    {
        "word": "ambassador",
        "phonetic": "/æmˈbæsədər/",
        "definition": "大使",
        "partOfSpeech": "n.",
        "example": "Example sentence for ambassador."
    },
    {
        "word": "arrange",
        "phonetic": "/əˈreɪndʒ/",
        "definition": "安排；布置",
        "partOfSpeech": "v.",
        "example": "Example sentence for arrange."
    },
    {
        "word": "classic",
        "phonetic": "/ˈklæsɪk/",
        "definition": "经典作品",
        "partOfSpeech": "n.",
        "example": "Example sentence for classic."
    },
    {
        "word": "imaginary",
        "phonetic": "/ɪˈmædʒɪneri/",
        "definition": "想象中的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for imaginary."
    },
    {
        "word": "inflation",
        "phonetic": "/ɪnˈfleɪʃn/",
        "definition": "通货膨胀",
        "partOfSpeech": "n.",
        "example": "Example sentence for inflation."
    },
    {
        "word": "useless",
        "phonetic": "/ˈjuːsləs/",
        "definition": "无用的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for useless."
    },
    {
        "word": "athlete",
        "phonetic": "/ˈæθliːt/",
        "definition": "运动员",
        "partOfSpeech": "n.",
        "example": "Example sentence for athlete."
    },
    {
        "word": "instinct",
        "phonetic": "/ˈɪnstɪŋkt/",
        "definition": "本能；直觉",
        "partOfSpeech": "n.",
        "example": "Example sentence for instinct."
    },
    {
        "word": "passport",
        "phonetic": "/ˈpæspɔːrt/",
        "definition": "护照",
        "partOfSpeech": "n.",
        "example": "Example sentence for passport."
    },
    {
        "word": "instruct",
        "phonetic": "/ɪnˈstrʌkt/",
        "definition": "指示；教育",
        "partOfSpeech": "vt.",
        "example": "Example sentence for instruct."
    },
    {
        "word": "arrangement",
        "phonetic": "/əˈreɪndʒmənt/",
        "definition": "安排",
        "partOfSpeech": "n.",
        "example": "Example sentence for arrangement."
    },
    {
        "word": "circuit",
        "phonetic": "/ˈsɜːrkɪt/",
        "definition": "电路；环行",
        "partOfSpeech": "n.",
        "example": "Example sentence for circuit."
    },
    {
        "word": "industrial",
        "phonetic": "/ɪnˈdʌstriəl/",
        "definition": "工业的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for industrial."
    },
    {
        "word": "transport",
        "phonetic": "/ˈtrænspɔːrt/",
        "definition": "运输",
        "partOfSpeech": "vt./n.",
        "example": "Example sentence for transport."
    },
    {
        "word": "dilemma",
        "phonetic": "/dɪˈlemə/",
        "definition": "困境",
        "partOfSpeech": "n.",
        "example": "Example sentence for dilemma."
    },
    {
        "word": "intensive",
        "phonetic": "/ɪnˈtensɪv/",
        "definition": "加强的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for intensive."
    },
    {
        "word": "affection",
        "phonetic": "/əˈfekʃən/",
        "definition": "喜爱，钟爱",
        "partOfSpeech": "n.",
        "example": "Example sentence for affection."
    },
    {
        "word": "steady",
        "phonetic": "/ˈstedi/",
        "definition": "平稳的；稳固的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for steady."
    },
    {
        "word": "dramatic",
        "phonetic": "/drəˈmætɪk/",
        "definition": "激动人心的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for dramatic."
    },
    {
        "word": "being",
        "phonetic": "/ˈbiːɪŋ/",
        "definition": "人；存在",
        "partOfSpeech": "n.",
        "example": "Example sentence for being."
    },
    {
        "word": "award",
        "phonetic": "/əˈwɔːrd/",
        "definition": "授予；奖",
        "partOfSpeech": "vt./n.",
        "example": "Example sentence for award."
    },
    {
        "word": "obtain",
        "phonetic": "/əbˈteɪn/",
        "definition": "获得",
        "partOfSpeech": "vt.",
        "example": "Example sentence for obtain."
    },
    {
        "word": "commence",
        "phonetic": "/kəˈmens/",
        "definition": "开始",
        "partOfSpeech": "v.",
        "example": "Example sentence for commence."
    },
    {
        "word": "commerce",
        "phonetic": "/ˈkɑːmɜːrs/",
        "definition": "商业",
        "partOfSpeech": "n.",
        "example": "Example sentence for commerce."
    },
    {
        "word": "instrument",
        "phonetic": "/ˈɪnstrəmənt/",
        "definition": "工具；乐器",
        "partOfSpeech": "n.",
        "example": "Example sentence for instrument."
    },
    {
        "word": "sufficient",
        "phonetic": "/səˈfɪʃnt/",
        "definition": "足够的，充分的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for sufficient."
    },
    {
        "word": "generally",
        "phonetic": "/ˈdʒenrəli/",
        "definition": "通常；普遍地",
        "partOfSpeech": "adv.",
        "example": "Example sentence for generally."
    },
    {
        "word": "comparative",
        "phonetic": "/kəmˈpærətɪv/",
        "definition": "比较的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for comparative."
    },
    {
        "word": "accompany",
        "phonetic": "/əˈkʌmpəni/",
        "definition": "陪伴；伴随",
        "partOfSpeech": "vt.",
        "example": "Example sentence for accompany."
    },
    {
        "word": "seal",
        "phonetic": "/siːl/",
        "definition": "封条；图章",
        "partOfSpeech": "n.",
        "example": "Example sentence for seal."
    },
    {
        "word": "aware",
        "phonetic": "/əˈwer/",
        "definition": "意识到的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for aware."
    },
    {
        "word": "thirst",
        "phonetic": "/θɜːrst/",
        "definition": "渴；渴望",
        "partOfSpeech": "n./vi.",
        "example": "Example sentence for thirst."
    },
    {
        "word": "salary",
        "phonetic": "/ˈsæləri/",
        "definition": "薪金，工资",
        "partOfSpeech": "n.",
        "example": "Example sentence for salary."
    },
    {
        "word": "fund",
        "phonetic": "/fʌnd/",
        "definition": "基金；存款",
        "partOfSpeech": "n.",
        "example": "Example sentence for fund."
    },
    {
        "word": "politician",
        "phonetic": "/ˌpɑːləˈtɪʃən/",
        "definition": "政治家，政客",
        "partOfSpeech": "n.",
        "example": "Example sentence for politician."
    },
    {
        "word": "border",
        "phonetic": "/ˈbɔːrdər/",
        "definition": "边缘；近似",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for border."
    },
    {
        "word": "trend",
        "phonetic": "/trend/",
        "definition": "趋势，倾向",
        "partOfSpeech": "n.",
        "example": "Example sentence for trend."
    },
    {
        "word": "bind",
        "phonetic": "/baɪnd/",
        "definition": "捆绑；使结合；约束",
        "partOfSpeech": "vt.",
        "example": "Example sentence for bind."
    },
    {
        "word": "compensate",
        "phonetic": "/ˈkɑːmpenseɪt/",
        "definition": "补偿",
        "partOfSpeech": "vt.",
        "example": "Example sentence for compensate."
    },
    {
        "word": "sustain",
        "phonetic": "/səˈsteɪn/",
        "definition": "保持；供养；支撑",
        "partOfSpeech": "vt.",
        "example": "Example sentence for sustain."
    },
    {
        "word": "output",
        "phonetic": "/ˈaʊtpʊt/",
        "definition": "产量；输出",
        "partOfSpeech": "n./vt.",
        "example": "Example sentence for output."
    },
    {
        "word": "polish",
        "phonetic": "/ˈpɑːlɪʃ/",
        "definition": "磨光；润色；擦光剂",
        "partOfSpeech": "vt./n.",
        "example": "Example sentence for polish."
    },
    {
        "word": "medical",
        "phonetic": "/ˈmedɪkl/",
        "definition": "医疗的；医学的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for medical."
    },
    {
        "word": "manage",
        "phonetic": "/ˈmænɪdʒ/",
        "definition": "管理；设法做到",
        "partOfSpeech": "v.",
        "example": "Example sentence for manage."
    },
    {
        "word": "apply",
        "phonetic": "/əˈplaɪ/",
        "definition": "应用；申请，请求",
        "partOfSpeech": "v.",
        "example": "Example sentence for apply."
    },
    {
        "word": "highlight",
        "phonetic": "/ˈhaɪlaɪt/",
        "definition": "突出",
        "partOfSpeech": "vt.",
        "example": "Example sentence for highlight."
    },
    {
        "word": "faculty",
        "phonetic": "/ˈfæklti/",
        "definition": "能力；学院",
        "partOfSpeech": "n.",
        "example": "Example sentence for faculty."
    },
    {
        "word": "symbol",
        "phonetic": "/ˈsɪmbl/",
        "definition": "符号，标志；象征",
        "partOfSpeech": "n.",
        "example": "Example sentence for symbol."
    },
    {
        "word": "reception",
        "phonetic": "/rɪˈsepʃən/",
        "definition": "招待会；接受",
        "partOfSpeech": "n.",
        "example": "Example sentence for reception."
    },
    {
        "word": "vain",
        "phonetic": "/veɪn/",
        "definition": "徒劳的；自负的，虚荣的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for vain."
    },
    {
        "word": "competition",
        "phonetic": "/ˌkɑːmpəˈtɪʃn/",
        "definition": "竞争",
        "partOfSpeech": "n.",
        "example": "Example sentence for competition."
    },
    {
        "word": "passion",
        "phonetic": "/ˈpæʃn/",
        "definition": "激情；酷爱",
        "partOfSpeech": "n.",
        "example": "Example sentence for passion."
    },
    {
        "word": "structure",
        "phonetic": "/ˈstrʌktʃər/",
        "definition": "结构；建造",
        "partOfSpeech": "n./vt.",
        "example": "Example sentence for structure."
    },
    {
        "word": "consistent",
        "phonetic": "/kənˈsɪstənt/",
        "definition": "坚持的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for consistent."
    },
    {
        "word": "addition",
        "phonetic": "/əˈdɪʃn/",
        "definition": "加法；增加的人或物",
        "partOfSpeech": "n.",
        "example": "Example sentence for addition."
    },
    {
        "word": "enrich",
        "phonetic": "/ɪnˈrɪtʃ/",
        "definition": "充实，使丰富；使富裕",
        "partOfSpeech": "vt.",
        "example": "Example sentence for enrich."
    },
    {
        "word": "institute",
        "phonetic": "/ˈɪnstɪtuːt/",
        "definition": "机构；建立",
        "partOfSpeech": "n./vt.",
        "example": "Example sentence for institute."
    },
    {
        "word": "shield",
        "phonetic": "/ʃiːld/",
        "definition": "防护物，盾；保护",
        "partOfSpeech": "n./vt.",
        "example": "Example sentence for shield."
    },
    {
        "word": "primary",
        "phonetic": "/ˈpraɪmeri/",
        "definition": "首要的；最初的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for primary."
    },
    {
        "word": "reverse",
        "phonetic": "/rɪˈvɜːrs/",
        "definition": "倒转；相反的",
        "partOfSpeech": "v./adj.",
        "example": "Example sentence for reverse."
    },
    {
        "word": "means",
        "phonetic": "/miːnz/",
        "definition": "方法；金钱",
        "partOfSpeech": "n.",
        "example": "Example sentence for means."
    },
    {
        "word": "invent",
        "phonetic": "/ɪnˈvent/",
        "definition": "发明；捏造",
        "partOfSpeech": "vt.",
        "example": "Example sentence for invent."
    },
    {
        "word": "expense",
        "phonetic": "/ɪkˈspens/",
        "definition": "花费",
        "partOfSpeech": "n.",
        "example": "Example sentence for expense."
    },
    {
        "word": "accumulate",
        "phonetic": "/əˈkjuːmjəleɪt/",
        "definition": "积累",
        "partOfSpeech": "v.",
        "example": "Example sentence for accumulate."
    },
    {
        "word": "corresponding",
        "phonetic": "/ˌkɒrəˈspɒndɪŋ/",
        "definition": "相应的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for corresponding."
    },
    {
        "word": "development",
        "phonetic": "/dɪˈveləpmənt/",
        "definition": "发展",
        "partOfSpeech": "n.",
        "example": "Example sentence for development."
    },
    {
        "word": "engineering",
        "phonetic": "/ˌendʒɪˈnɪərɪŋ/",
        "definition": "工程",
        "partOfSpeech": "n.",
        "example": "Example sentence for engineering."
    },
    {
        "word": "various",
        "phonetic": "/ˈveriəs/",
        "definition": "各种各样的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for various."
    },
    {
        "word": "indeed",
        "phonetic": "/ɪnˈdiːd/",
        "definition": "真正地",
        "partOfSpeech": "adv.",
        "example": "Example sentence for indeed."
    },
    {
        "word": "controversy",
        "phonetic": "/ˈkɑːntrəvɜːrsi/",
        "definition": "争论",
        "partOfSpeech": "n.",
        "example": "Example sentence for controversy."
    },
    {
        "word": "estimate",
        "phonetic": "/ˈestɪmeɪt/",
        "definition": "估计",
        "partOfSpeech": "v.",
        "example": "Example sentence for estimate."
    },
    {
        "word": "latter",
        "phonetic": "/ˈlætər/",
        "definition": "后者的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for latter."
    },
    {
        "word": "election",
        "phonetic": "/ɪˈlekʃn/",
        "definition": "选举",
        "partOfSpeech": "n.",
        "example": "Example sentence for election."
    },
    {
        "word": "concrete",
        "phonetic": "/ˈkɑːŋkriːt/",
        "definition": "具体的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for concrete."
    },
    {
        "word": "release",
        "phonetic": "/rɪˈliːs/",
        "definition": "释放",
        "partOfSpeech": "v.",
        "example": "Example sentence for release."
    },
    {
        "word": "series",
        "phonetic": "/ˈsɪriːz/",
        "definition": "系列",
        "partOfSpeech": "n.",
        "example": "Example sentence for series."
    },
    {
        "word": "crisis",
        "phonetic": "/ˈkraɪsɪs/",
        "definition": "危机",
        "partOfSpeech": "n.",
        "example": "Example sentence for crisis."
    },
    {
        "word": "determine",
        "phonetic": "/dɪˈtɜːrmɪn/",
        "definition": "确定，决定",
        "partOfSpeech": "v.",
        "example": "Example sentence for determine."
    },
    {
        "word": "anxiety",
        "phonetic": "/æŋˈzaɪəti/",
        "definition": "焦虑",
        "partOfSpeech": "n.",
        "example": "Example sentence for anxiety."
    },
    {
        "word": "positive",
        "phonetic": "/ˈpɑːzətɪv/",
        "definition": "积极的，正面的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for positive."
    },
    {
        "word": "measure",
        "phonetic": "/ˈmeʒər/",
        "definition": "措施",
        "partOfSpeech": "n.",
        "example": "Example sentence for measure."
    },
    {
        "word": "efficient",
        "phonetic": "/ɪˈfɪʃnt/",
        "definition": "高效的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for efficient."
    },
    {
        "word": "encounter",
        "phonetic": "/ɪnˈkaʊntər/",
        "definition": "遇到",
        "partOfSpeech": "v.",
        "example": "Example sentence for encounter."
    },
    {
        "word": "display",
        "phonetic": "/dɪˈspleɪ/",
        "definition": "展示",
        "partOfSpeech": "v.",
        "example": "Example sentence for display."
    },
    {
        "word": "ancient",
        "phonetic": "/ˈeɪnʃənt/",
        "definition": "古老的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for ancient."
    },
    {
        "word": "practically",
        "phonetic": "/ˈpræktɪkli/",
        "definition": "实际上",
        "partOfSpeech": "adv.",
        "example": "Example sentence for practically."
    },
    {
        "word": "alter",
        "phonetic": "/ˈɔːltər/",
        "definition": "改变",
        "partOfSpeech": "v.",
        "example": "Example sentence for alter."
    },
    {
        "word": "include",
        "phonetic": "/ɪnˈkluːd/",
        "definition": "包括",
        "partOfSpeech": "v.",
        "example": "Example sentence for include."
    },
    {
        "word": "beyond",
        "phonetic": "/bɪˈjɑːnd/",
        "definition": "超出；晚于",
        "partOfSpeech": "prep.",
        "example": "Example sentence for beyond."
    },
    {
        "word": "reveal",
        "phonetic": "/rɪˈviːl/",
        "definition": "揭示，显示",
        "partOfSpeech": "v.",
        "example": "Example sentence for reveal."
    },
    {
        "word": "decorate",
        "phonetic": "/ˈdekəreɪt/",
        "definition": "装饰；装修",
        "partOfSpeech": "v.",
        "example": "Example sentence for decorate."
    },
    {
        "word": "permanent",
        "phonetic": "/ˈpɜːrmənənt/",
        "definition": "永久的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for permanent."
    },
    {
        "word": "bet",
        "phonetic": "/bet/",
        "definition": "打赌；确信",
        "partOfSpeech": "v.",
        "example": "Example sentence for bet."
    },
    {
        "word": "association",
        "phonetic": "/əˌsoʊsiˈeɪʃn/",
        "definition": "协会，联盟",
        "partOfSpeech": "n.",
        "example": "Example sentence for association."
    },
    {
        "word": "guarantee",
        "phonetic": "/ˌɡærənˈtiː/",
        "definition": "保修单",
        "partOfSpeech": "n.",
        "example": "Example sentence for guarantee."
    },
    {
        "word": "contain",
        "phonetic": "/kənˈteɪn/",
        "definition": "包含",
        "partOfSpeech": "v.",
        "example": "Example sentence for contain."
    },
    {
        "word": "cite",
        "phonetic": "/saɪt/",
        "definition": "引用；传唤",
        "partOfSpeech": "v.",
        "example": "Example sentence for cite."
    },
    {
        "word": "victim",
        "phonetic": "/ˈvɪktɪm/",
        "definition": "牺牲品，受害者",
        "partOfSpeech": "n.",
        "example": "Example sentence for victim."
    },
    {
        "word": "background",
        "phonetic": "/ˈbækɡraʊnd/",
        "definition": "背景",
        "partOfSpeech": "n.",
        "example": "Example sentence for background."
    },
    {
        "word": "submit",
        "phonetic": "/səbˈmɪt/",
        "definition": "屈服；提交",
        "partOfSpeech": "v.",
        "example": "Example sentence for submit."
    },
    {
        "word": "cultural",
        "phonetic": "/ˈkʌltʃərəl/",
        "definition": "文化的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for cultural."
    },
    {
        "word": "personally",
        "phonetic": "/ˈpɜːrsənəli/",
        "definition": "亲自",
        "partOfSpeech": "adv.",
        "example": "Example sentence for personally."
    },
    {
        "word": "appoint",
        "phonetic": "/əˈpɔɪnt/",
        "definition": "任命；约定",
        "partOfSpeech": "vt.",
        "example": "Example sentence for appoint."
    },
    {
        "word": "sorrow",
        "phonetic": "/ˈsɑːroʊ/",
        "definition": "悲伤，惋惜",
        "partOfSpeech": "n.",
        "example": "Example sentence for sorrow."
    },
    {
        "word": "anonymous",
        "phonetic": "/əˈnɑːnɪməs/",
        "definition": "匿名的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for anonymous."
    },
    {
        "word": "routine",
        "phonetic": "/ruːˈtiːn/",
        "definition": "例行公事",
        "partOfSpeech": "n.",
        "example": "Example sentence for routine."
    },
    {
        "word": "process",
        "phonetic": "/ˈprɑːses/",
        "definition": "过程；加工",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for process."
    },
    {
        "word": "suite",
        "phonetic": "/swiːt/",
        "definition": "套间；套，系列",
        "partOfSpeech": "n.",
        "example": "Example sentence for suite."
    },
    {
        "word": "rude",
        "phonetic": "/ruːd/",
        "definition": "粗鲁的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for rude."
    },
    {
        "word": "former",
        "phonetic": "/ˈfɔːrmər/",
        "definition": "以前的，前任的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for former."
    },
    {
        "word": "thrive",
        "phonetic": "/θraɪv/",
        "definition": "兴旺，繁荣",
        "partOfSpeech": "v.",
        "example": "Example sentence for thrive."
    },
    {
        "word": "annoy",
        "phonetic": "/əˈnɔɪ/",
        "definition": "使烦恼，困扰",
        "partOfSpeech": "v.",
        "example": "Example sentence for annoy."
    },
    {
        "word": "assume",
        "phonetic": "/əˈsuːm/",
        "definition": "假定；承担",
        "partOfSpeech": "vt.",
        "example": "Example sentence for assume."
    },
    {
        "word": "assist",
        "phonetic": "/əˈsɪst/",
        "definition": "帮助",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for assist."
    },
    {
        "word": "acute",
        "phonetic": "/əˈkjuːt/",
        "definition": "敏锐的；严重的",
        "partOfSpeech": "a.",
        "example": "Example sentence for acute."
    },
    {
        "word": "curb",
        "phonetic": "/kɜːrb/",
        "definition": "控制，约束",
        "partOfSpeech": "vt.",
        "example": "Example sentence for curb."
    },
    {
        "word": "substantial",
        "phonetic": "/səbˈstænʃl/",
        "definition": "大量的",
        "partOfSpeech": "a.",
        "example": "Example sentence for substantial."
    },
    {
        "word": "fantastic",
        "phonetic": "/fænˈtæstɪk/",
        "definition": "极好的",
        "partOfSpeech": "a.",
        "example": "Example sentence for fantastic."
    },
    {
        "word": "theft",
        "phonetic": "/θeft/",
        "definition": "偷窃",
        "partOfSpeech": "n.",
        "example": "Example sentence for theft."
    },
    {
        "word": "collapse",
        "phonetic": "/kəˈlæps/",
        "definition": "倒塌；崩溃",
        "partOfSpeech": "vi/n.",
        "example": "Example sentence for collapse."
    },
    {
        "word": "desirable",
        "phonetic": "/dɪˈzaɪərəbl/",
        "definition": "称心如意的",
        "partOfSpeech": "a.",
        "example": "Example sentence for desirable."
    },
    {
        "word": "minor",
        "phonetic": "/ˈmaɪnər/",
        "definition": "次要的",
        "partOfSpeech": "a.",
        "example": "Example sentence for minor."
    },
    {
        "word": "diet",
        "phonetic": "/ˈdaɪət/",
        "definition": "饮食",
        "partOfSpeech": "n.",
        "example": "Example sentence for diet."
    },
    {
        "word": "additional",
        "phonetic": "/əˈdɪʃənl/",
        "definition": "额外的",
        "partOfSpeech": "a.",
        "example": "Example sentence for additional."
    },
    {
        "word": "hunt",
        "phonetic": "/hʌnt/",
        "definition": "追踪；打猎",
        "partOfSpeech": "n.",
        "example": "Example sentence for hunt."
    },
    {
        "word": "tender",
        "phonetic": "/ˈtendər/",
        "definition": "柔弱的；疼痛的",
        "partOfSpeech": "a.",
        "example": "Example sentence for tender."
    },
    {
        "word": "alike",
        "phonetic": "/əˈlaɪk/",
        "definition": "同样的",
        "partOfSpeech": "a/adv.",
        "example": "Example sentence for alike."
    },
    {
        "word": "magic",
        "phonetic": "/ˈmædʒɪk/",
        "definition": "魔术；魔力",
        "partOfSpeech": "n.",
        "example": "Example sentence for magic."
    },
    {
        "word": "objective",
        "phonetic": "/əbˈdʒektɪv/",
        "definition": "目标",
        "partOfSpeech": "n.",
        "example": "Example sentence for objective."
    },
    {
        "word": "debt",
        "phonetic": "/det/",
        "definition": "负债",
        "partOfSpeech": "n.",
        "example": "Example sentence for debt."
    },
    {
        "word": "restore",
        "phonetic": "/rɪˈstɔːr/",
        "definition": "恢复；修复",
        "partOfSpeech": "vt.",
        "example": "Example sentence for restore."
    },
    {
        "word": "extra",
        "phonetic": "/ˈekstrə/",
        "definition": "额外的",
        "partOfSpeech": "a.",
        "example": "Example sentence for extra."
    },
    {
        "word": "prohibit",
        "phonetic": "/prəˈhɪbɪt/",
        "definition": "禁止",
        "partOfSpeech": "vt.",
        "example": "Example sentence for prohibit."
    },
    {
        "word": "subtle",
        "phonetic": "/ˈsʌtl/",
        "definition": "微妙的；狡猾的",
        "partOfSpeech": "a.",
        "example": "Example sentence for subtle."
    },
    {
        "word": "client",
        "phonetic": "/ˈklaɪənt/",
        "definition": "委托人，顾客",
        "partOfSpeech": "n.",
        "example": "Example sentence for client."
    },
    {
        "word": "commit",
        "phonetic": "/kəˈmɪt/",
        "definition": "犯，做；忠于",
        "partOfSpeech": "v.",
        "example": "Example sentence for commit."
    },
    {
        "word": "offence",
        "phonetic": "/əˈfens/",
        "definition": "犯规；冒犯",
        "partOfSpeech": "n.",
        "example": "Example sentence for offence."
    },
    {
        "word": "advisable",
        "phonetic": "/ədˈvaɪzəbl/",
        "definition": "可取的",
        "partOfSpeech": "a.",
        "example": "Example sentence for advisable."
    },
    {
        "word": "gradual",
        "phonetic": "/ˈɡrædʒuəl/",
        "definition": "逐渐的；不陡的",
        "partOfSpeech": "a.",
        "example": "Example sentence for gradual."
    },
    {
        "word": "occupation",
        "phonetic": "/ˌɑːkjuˈpeɪʃn/",
        "definition": "职业",
        "partOfSpeech": "n.",
        "example": "Example sentence for occupation."
    },
    {
        "word": "apparent",
        "phonetic": "/əˈpærənt/",
        "definition": "显然的",
        "partOfSpeech": "a.",
        "example": "Example sentence for apparent."
    },
    {
        "word": "attain",
        "phonetic": "/əˈteɪn/",
        "definition": "达到；获得",
        "partOfSpeech": "vt.",
        "example": "Example sentence for attain."
    },
    {
        "word": "safeguard",
        "phonetic": "/ˈseɪfɡɑːrd/",
        "definition": "保护",
        "partOfSpeech": "vt.",
        "example": "Example sentence for safeguard."
    },
    {
        "word": "category",
        "phonetic": "/ˈkætəɡɔːri/",
        "definition": "种类，类别",
        "partOfSpeech": "n.",
        "example": "Example sentence for category."
    },
    {
        "word": "publicity",
        "phonetic": "/pʌbˈlɪsəti/",
        "definition": "宣传",
        "partOfSpeech": "n.",
        "example": "Example sentence for publicity."
    },
    {
        "word": "optimistic",
        "phonetic": "/ˌɑːptɪˈmɪstɪk/",
        "definition": "乐观的",
        "partOfSpeech": "a.",
        "example": "Example sentence for optimistic."
    },
    {
        "word": "fry",
        "phonetic": "/fraɪ/",
        "definition": "油炸",
        "partOfSpeech": "vt.",
        "example": "Example sentence for fry."
    },
    {
        "word": "festival",
        "phonetic": "/ˈfestɪvl/",
        "definition": "节日",
        "partOfSpeech": "n.",
        "example": "Example sentence for festival."
    },
    {
        "word": "option",
        "phonetic": "/ˈɑːpʃn/",
        "definition": "选择权",
        "partOfSpeech": "n.",
        "example": "Example sentence for option."
    },
    {
        "word": "overtake",
        "phonetic": "/ˌoʊvərˈteɪk/",
        "definition": "超过；突然发生",
        "partOfSpeech": "vt.",
        "example": "Example sentence for overtake."
    },
    {
        "word": "convention",
        "phonetic": "/kənˈvenʃn/",
        "definition": "习俗；公约",
        "partOfSpeech": "n.",
        "example": "Example sentence for convention."
    },
    {
        "word": "colleague",
        "phonetic": "/ˈkɑːliːɡ/",
        "definition": "同事，同僚",
        "partOfSpeech": "n.",
        "example": "Example sentence for colleague."
    },
    {
        "word": "compare",
        "phonetic": "/kəmˈper/",
        "definition": "比较",
        "partOfSpeech": "v.",
        "example": "Example sentence for compare."
    },
    {
        "word": "parade",
        "phonetic": "/pəˈreɪd/",
        "definition": "游行，检阅",
        "partOfSpeech": "n.",
        "example": "Example sentence for parade."
    },
    {
        "word": "struggle",
        "phonetic": "/ˈstrʌɡl/",
        "definition": "奋斗，努力争取",
        "partOfSpeech": "v.",
        "example": "Example sentence for struggle."
    },
    {
        "word": "smartphone",
        "phonetic": "/ˈsmɑːrtfoʊn/",
        "definition": "智能手机",
        "partOfSpeech": "n.",
        "example": "Example sentence for smartphone."
    },
    {
        "word": "offend",
        "phonetic": "/əˈfend/",
        "definition": "冒犯；违反",
        "partOfSpeech": "vt.",
        "example": "Example sentence for offend."
    },
    {
        "word": "confidential",
        "phonetic": "/ˌkɑːnfɪˈdenʃl/",
        "definition": "秘密的",
        "partOfSpeech": "a.",
        "example": "Example sentence for confidential."
    },
    {
        "word": "leak",
        "phonetic": "/liːk/",
        "definition": "泄露；漏洞",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for leak."
    },
    {
        "word": "fraud",
        "phonetic": "/frɔːd/",
        "definition": "欺诈；骗子",
        "partOfSpeech": "n.",
        "example": "Example sentence for fraud."
    },
    {
        "word": "define",
        "phonetic": "/dɪˈfaɪn/",
        "definition": "限定；阐明",
        "partOfSpeech": "vt.",
        "example": "Example sentence for define."
    },
    {
        "word": "bid",
        "phonetic": "/bɪd/",
        "definition": "努力；投标",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for bid."
    },
    {
        "word": "haste",
        "phonetic": "/heɪst/",
        "definition": "急速，急忙",
        "partOfSpeech": "n.",
        "example": "Example sentence for haste."
    },
    {
        "word": "minority",
        "phonetic": "/maɪˈnɔːrəti/",
        "definition": "少数；少数民族",
        "partOfSpeech": "n.",
        "example": "Example sentence for minority."
    },
    {
        "word": "nevertheless",
        "phonetic": "/ˌnevərðəˈles/",
        "definition": "尽管",
        "partOfSpeech": "ad.",
        "example": "Example sentence for nevertheless."
    },
    {
        "word": "sightseeing",
        "phonetic": "/ˈsaɪtsiːɪŋ/",
        "definition": "观光，游览",
        "partOfSpeech": "n.",
        "example": "Example sentence for sightseeing."
    },
    {
        "word": "originate",
        "phonetic": "/əˈrɪdʒɪneɪt/",
        "definition": "起源于",
        "partOfSpeech": "vi.",
        "example": "Example sentence for originate."
    }
];
}


function generateCET4Core1500() {
    return [
    {
        "word": "peril",
        "phonetic": "/ˈperəl/",
        "definition": "危险",
        "partOfSpeech": "n.",
        "example": "Example sentence for peril."
    },
    {
        "word": "experienced",
        "phonetic": "/ɪkˈspɪəriənst/",
        "definition": "有经验的；熟练的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for experienced."
    },
    {
        "word": "confess",
        "phonetic": "/kənˈfes/",
        "definition": "承认；坦白",
        "partOfSpeech": "v.",
        "example": "Example sentence for confess."
    },
    {
        "word": "murder",
        "phonetic": "/ˈmɜːdə(r)/",
        "definition": "谋杀",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for murder."
    },
    {
        "word": "mortgage",
        "phonetic": "/ˈmɔːgɪdʒ/",
        "definition": "按揭贷款",
        "partOfSpeech": "n.",
        "example": "Example sentence for mortgage."
    },
    {
        "word": "cite",
        "phonetic": "/saɪt/",
        "definition": "引用；列举",
        "partOfSpeech": "v.",
        "example": "Example sentence for cite."
    },
    {
        "word": "account",
        "phonetic": "/əˈkaʊnt/",
        "definition": "账户；描述；认为是",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for account."
    },
    {
        "word": "accountable",
        "phonetic": "/əˈkaʊntəbl/",
        "definition": "负责任的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for accountable."
    },
    {
        "word": "discount",
        "phonetic": "/ˈdɪskaʊnt/",
        "definition": "折扣",
        "partOfSpeech": "n.",
        "example": "Example sentence for discount."
    },
    {
        "word": "charge",
        "phonetic": "/tʃɑːdʒ/",
        "definition": "收费；控告；掌管；电荷；充电；控诉",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for charge."
    },
    {
        "word": "organism",
        "phonetic": "/ˈɔːgənɪzəm/",
        "definition": "有机体；生物体",
        "partOfSpeech": "n.",
        "example": "Example sentence for organism."
    },
    {
        "word": "journalism",
        "phonetic": "/ˈdʒɜːnəlɪzəm/",
        "definition": "新闻业",
        "partOfSpeech": "n.",
        "example": "Example sentence for journalism."
    },
    {
        "word": "journal",
        "phonetic": "/ˈdʒɜːnl/",
        "definition": "杂志；期刊；日记",
        "partOfSpeech": "n.",
        "example": "Example sentence for journal."
    },
    {
        "word": "capital",
        "phonetic": "/ˈkæpɪtl/",
        "definition": "资本；首都；大写字母",
        "partOfSpeech": "n.",
        "example": "Example sentence for capital."
    },
    {
        "word": "credit",
        "phonetic": "/ˈkredɪt/",
        "definition": "信用；信用贷款",
        "partOfSpeech": "n.",
        "example": "Example sentence for credit."
    },
    {
        "word": "incredible",
        "phonetic": "/ɪnˈkredəbl/",
        "definition": "难以置信的；极好的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for incredible."
    },
    {
        "word": "civil",
        "phonetic": "/ˈsɪvl/",
        "definition": "公民的；民事的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for civil."
    },
    {
        "word": "citizen",
        "phonetic": "/ˈsɪtɪzn/",
        "definition": "市民",
        "partOfSpeech": "n.",
        "example": "Example sentence for citizen."
    },
    {
        "word": "civilization",
        "phonetic": "/ˌsɪvəlaɪˈzeɪʃn/",
        "definition": "文明；开化",
        "partOfSpeech": "n.",
        "example": "Example sentence for civilization."
    },
    {
        "word": "campaign",
        "phonetic": "/kæmˈpeɪn/",
        "definition": "活动；战役",
        "partOfSpeech": "n.",
        "example": "Example sentence for campaign."
    },
    {
        "word": "campus",
        "phonetic": "/ˈkæmpəs/",
        "definition": "校园",
        "partOfSpeech": "n.",
        "example": "Example sentence for campus."
    },
    {
        "word": "barrier",
        "phonetic": "/ˈbæriə(r)/",
        "definition": "屏障；障碍",
        "partOfSpeech": "n.",
        "example": "Example sentence for barrier."
    },
    {
        "word": "squeeze",
        "phonetic": "/skwiːz/",
        "definition": "挤；压",
        "partOfSpeech": "v.",
        "example": "Example sentence for squeeze."
    },
    {
        "word": "aptitude",
        "phonetic": "/ˈæptɪtjuːd/",
        "definition": "能力；天赋",
        "partOfSpeech": "n.",
        "example": "Example sentence for aptitude."
    },
    {
        "word": "adapt",
        "phonetic": "/əˈdæpt/",
        "definition": "改编；适应",
        "partOfSpeech": "v.",
        "example": "Example sentence for adapt."
    },
    {
        "word": "phase",
        "phonetic": "/feɪz/",
        "definition": "阶段；时期",
        "partOfSpeech": "n.",
        "example": "Example sentence for phase."
    },
    {
        "word": "cabinet",
        "phonetic": "/ˈkæbɪnət/",
        "definition": "储藏柜；内阁",
        "partOfSpeech": "n.",
        "example": "Example sentence for cabinet."
    },
    {
        "word": "blanket",
        "phonetic": "/ˈblæŋkɪt/",
        "definition": "毛毯；总结的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for blanket."
    },
    {
        "word": "bundle",
        "phonetic": "/ˈbʌndl/",
        "definition": "捆；一批",
        "partOfSpeech": "n.",
        "example": "Example sentence for bundle."
    },
    {
        "word": "sparkle",
        "phonetic": "/ˈspaːkl/",
        "definition": "闪烁；活力；闪耀",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for sparkle."
    },
    {
        "word": "startle",
        "phonetic": "/ˈstaːtl/",
        "definition": "使惊吓",
        "partOfSpeech": "v.",
        "example": "Example sentence for startle."
    },
    {
        "word": "packet",
        "phonetic": "/ˈpækɪt/",
        "definition": "小包裹",
        "partOfSpeech": "n.",
        "example": "Example sentence for packet."
    },
    {
        "word": "scenery",
        "phonetic": "/ˈsiːnəri/",
        "definition": "风景；舞台布景",
        "partOfSpeech": "n.",
        "example": "Example sentence for scenery."
    },
    {
        "word": "anchor",
        "phonetic": "/ˈæŋkə(r)/",
        "definition": "锚；抛锚",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for anchor."
    },
    {
        "word": "custom",
        "phonetic": "/ˈkʌstəm/",
        "definition": "风俗；习惯",
        "partOfSpeech": "n.",
        "example": "Example sentence for custom."
    },
    {
        "word": "counter",
        "phonetic": "/ˈkaʊntə(r)/",
        "definition": "柜台；对立面；反面的；反驳",
        "partOfSpeech": "n./adj./v.",
        "example": "Example sentence for counter."
    },
    {
        "word": "shelter",
        "phonetic": "/ˈʃeltə(r)/",
        "definition": "庇护处；躲避；保护",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for shelter."
    },
    {
        "word": "hinder",
        "phonetic": "/ˈhɪndə(r)/",
        "definition": "妨碍；阻碍",
        "partOfSpeech": "v.",
        "example": "Example sentence for hinder."
    },
    {
        "word": "contend",
        "phonetic": "/kənˈtend/",
        "definition": "声称；主张；竞争",
        "partOfSpeech": "v.",
        "example": "Example sentence for contend."
    },
    {
        "word": "content",
        "phonetic": "/ˈkɒntent/",
        "definition": "内容；目录；满意的；使满意",
        "partOfSpeech": "n./adj./v.",
        "example": "Example sentence for content."
    },
    {
        "word": "imply",
        "phonetic": "/ɪmˈplaɪ/",
        "definition": "暗示；说明",
        "partOfSpeech": "v.",
        "example": "Example sentence for imply."
    },
    {
        "word": "implicit",
        "phonetic": "/ɪmˈplɪsɪt/",
        "definition": "含蓄的；内含的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for implicit."
    },
    {
        "word": "implication",
        "phonetic": "/ˌɪmplɪˈkeɪʃn/",
        "definition": "可能的影响；暗指；牵涉",
        "partOfSpeech": "n.",
        "example": "Example sentence for implication."
    },
    {
        "word": "flexible",
        "phonetic": "/ˈfleksəbl/",
        "definition": "灵活的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for flexible."
    },
    {
        "word": "debate",
        "phonetic": "/dɪˈbeɪt/",
        "definition": "讨论；辩论",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for debate."
    },
    {
        "word": "declare",
        "phonetic": "/dɪˈkleə(r)/",
        "definition": "声明；宣告",
        "partOfSpeech": "v.",
        "example": "Example sentence for declare."
    },
    {
        "word": "detail",
        "phonetic": "/ˈdiːteɪl/",
        "definition": "细节；详情",
        "partOfSpeech": "n.",
        "example": "Example sentence for detail."
    },
    {
        "word": "determine",
        "phonetic": "/dɪˈtɜːmɪn/",
        "definition": "决定；决心",
        "partOfSpeech": "v.",
        "example": "Example sentence for determine."
    },
    {
        "word": "devote",
        "phonetic": "/dɪˈvəʊt/",
        "definition": "奉献；专用于",
        "partOfSpeech": "v.",
        "example": "Example sentence for devote."
    },
    {
        "word": "devotion",
        "phonetic": "/dɪˈvəʊʃn/",
        "definition": "奉献；忠诚",
        "partOfSpeech": "n.",
        "example": "Example sentence for devotion."
    },
    {
        "word": "decline",
        "phonetic": "/dɪˈklaɪn/",
        "definition": "减少；下降",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for decline."
    },
    {
        "word": "medium",
        "phonetic": "/ˈmiːdiəm/",
        "definition": "中等的；媒介",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for medium."
    },
    {
        "word": "immediate",
        "phonetic": "/ɪˈmiːdiət/",
        "definition": "立即的；目前的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for immediate."
    },
    {
        "word": "intermediate",
        "phonetic": "/ˌɪntəˈmiːdiət/",
        "definition": "中间的；中级的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for intermediate."
    },
    {
        "word": "command",
        "phonetic": "/kəˈmaːnd/",
        "definition": "命令；指示",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for command."
    },
    {
        "word": "recommend",
        "phonetic": "/ˌrekəˈmend/",
        "definition": "推荐；劝告",
        "partOfSpeech": "v.",
        "example": "Example sentence for recommend."
    },
    {
        "word": "minister",
        "phonetic": "/ˈmɪnɪstə(r)/",
        "definition": "部长；大臣",
        "partOfSpeech": "n.",
        "example": "Example sentence for minister."
    },
    {
        "word": "minor",
        "phonetic": "/ˈmaɪnə(r)/",
        "definition": "少数的；次要的；较小的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for minor."
    },
    {
        "word": "complex",
        "phonetic": "/ˈkɒmpleks/",
        "definition": "复杂的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for complex."
    },
    {
        "word": "prominent",
        "phonetic": "/ˈprɒmɪnənt/",
        "definition": "突出的；杰出的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for prominent."
    },
    {
        "word": "edition",
        "phonetic": "/ɪˈdɪʃn/",
        "definition": "版本",
        "partOfSpeech": "n.",
        "example": "Example sentence for edition."
    },
    {
        "word": "editor",
        "phonetic": "/ˈedɪtə(r)/",
        "definition": "编辑；编者",
        "partOfSpeech": "n.",
        "example": "Example sentence for editor."
    },
    {
        "word": "radical",
        "phonetic": "/ˈrædɪkl/",
        "definition": "激进的；根本的；激进分子",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for radical."
    },
    {
        "word": "ample",
        "phonetic": "/ˈæmpl/",
        "definition": "充足的；足够的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for ample."
    },
    {
        "word": "voyage",
        "phonetic": "/ˈvɔɪɪdʒ/",
        "definition": "航行；航海",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for voyage."
    },
    {
        "word": "bonus",
        "phonetic": "/ˈbəʊnəs/",
        "definition": "奖金；红利",
        "partOfSpeech": "n.",
        "example": "Example sentence for bonus."
    },
    {
        "word": "migrate",
        "phonetic": "/maɪˈgreɪt/",
        "definition": "迁徙；迁移",
        "partOfSpeech": "v.",
        "example": "Example sentence for migrate."
    },
    {
        "word": "migrant",
        "phonetic": "/ˈmaɪgrənt/",
        "definition": "移民；候鸟",
        "partOfSpeech": "n.",
        "example": "Example sentence for migrant."
    },
    {
        "word": "obese",
        "phonetic": "/əʊˈbiːs/",
        "definition": "肥胖的；病态肥胖的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for obese."
    },
    {
        "word": "bid",
        "phonetic": "/bɪd/",
        "definition": "出价；投标；努力争取",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for bid."
    },
    {
        "word": "glory",
        "phonetic": "/ˈglɔːri/",
        "definition": "荣誉；光荣",
        "partOfSpeech": "n.",
        "example": "Example sentence for glory."
    },
    {
        "word": "judgement",
        "phonetic": "/ˈdʒʌdʒmənt/",
        "definition": "判断；判决；意见",
        "partOfSpeech": "n.",
        "example": "Example sentence for judgement."
    },
    {
        "word": "liquid",
        "phonetic": "/ˈlɪkwɪd/",
        "definition": "液体；液体的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for liquid."
    },
    {
        "word": "diminish",
        "phonetic": "/dɪˈmɪnɪʃ/",
        "definition": "减少；降低",
        "partOfSpeech": "v.",
        "example": "Example sentence for diminish."
    },
    {
        "word": "delete",
        "phonetic": "/dɪˈliːt/",
        "definition": "删除",
        "partOfSpeech": "v.",
        "example": "Example sentence for delete."
    },
    {
        "word": "delighted",
        "phonetic": "/dɪˈlaɪtɪd/",
        "definition": "高兴的；快乐的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for delighted."
    },
    {
        "word": "deny",
        "phonetic": "/dɪˈnaɪ/",
        "definition": "否定；否认；拒绝",
        "partOfSpeech": "v.",
        "example": "Example sentence for deny."
    },
    {
        "word": "department",
        "phonetic": "/dɪˈpaːtmənt/",
        "definition": "部门；部；司",
        "partOfSpeech": "n.",
        "example": "Example sentence for department."
    },
    {
        "word": "deposit",
        "phonetic": "/dɪˈpɒzɪt/",
        "definition": "储存；放置；订金；存款",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for deposit."
    },
    {
        "word": "despite",
        "phonetic": "/dɪˈspaɪt/",
        "definition": "尽管；不管",
        "partOfSpeech": "prep.",
        "example": "Example sentence for despite."
    },
    {
        "word": "domestic",
        "phonetic": "/dəˈmestɪk/",
        "definition": "国内的；家庭的；驯养的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for domestic."
    },
    {
        "word": "partial",
        "phonetic": "/ˈpaːʃl/",
        "definition": "部分的；偏袒的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for partial."
    },
    {
        "word": "depart",
        "phonetic": "/dɪˈpaːt/",
        "definition": "离开；出发；启程；离职",
        "partOfSpeech": "v.",
        "example": "Example sentence for depart."
    },
    {
        "word": "departure",
        "phonetic": "/dɪˈpaːtʃə(r)/",
        "definition": "离开；启程",
        "partOfSpeech": "n.",
        "example": "Example sentence for departure."
    },
    {
        "word": "derive",
        "phonetic": "/dɪˈraɪv/",
        "definition": "（使）起源；获得",
        "partOfSpeech": "v.",
        "example": "Example sentence for derive."
    },
    {
        "word": "deprive",
        "phonetic": "/dɪˈpraɪv/",
        "definition": "剥夺；使丧失",
        "partOfSpeech": "v.",
        "example": "Example sentence for deprive."
    },
    {
        "word": "particle",
        "phonetic": "/ˈpaːtɪkl/",
        "definition": "粒子；微粒",
        "partOfSpeech": "n.",
        "example": "Example sentence for particle."
    },
    {
        "word": "particularly",
        "phonetic": "/pəˈtɪkjələli/",
        "definition": "尤其；特别",
        "partOfSpeech": "adv.",
        "example": "Example sentence for particularly."
    },
    {
        "word": "circuit",
        "phonetic": "/ˈsɜːkɪt/",
        "definition": "环行；巡回；电路",
        "partOfSpeech": "n.",
        "example": "Example sentence for circuit."
    },
    {
        "word": "circular",
        "phonetic": "/ˈsɜːkjələ(r)/",
        "definition": "圆的；环形的；循环的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for circular."
    },
    {
        "word": "circulate",
        "phonetic": "/ˈsɜːkjəleɪt/",
        "definition": "循环；流传",
        "partOfSpeech": "v.",
        "example": "Example sentence for circulate."
    },
    {
        "word": "extend",
        "phonetic": "/ɪkˈstend/",
        "definition": "延伸；扩展",
        "partOfSpeech": "v.",
        "example": "Example sentence for extend."
    },
    {
        "word": "extension",
        "phonetic": "/ɪkˈstenʃn/",
        "definition": "延伸；延长",
        "partOfSpeech": "n.",
        "example": "Example sentence for extension."
    },
    {
        "word": "extensive",
        "phonetic": "/ɪkˈstensɪv/",
        "definition": "广阔的；广泛的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for extensive."
    },
    {
        "word": "comparative",
        "phonetic": "/kəmˈpærətɪv/",
        "definition": "比较的；相比的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for comparative."
    },
    {
        "word": "appear",
        "phonetic": "/əˈpɪə(r)/",
        "definition": "出现",
        "partOfSpeech": "v.",
        "example": "Example sentence for appear."
    },
    {
        "word": "appearance",
        "phonetic": "/əˈpɪərəns/",
        "definition": "外貌；出现",
        "partOfSpeech": "n.",
        "example": "Example sentence for appearance."
    },
    {
        "word": "parade",
        "phonetic": "/pəˈreɪd/",
        "definition": "游行；检阅；游行",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for parade."
    },
    {
        "word": "separate",
        "phonetic": "/ˈseprət/",
        "definition": "单独的；分开的；（使）分开；分离",
        "partOfSpeech": "adj./v.",
        "example": "Example sentence for separate."
    },
    {
        "word": "parallel",
        "phonetic": "/ˈpærəlel/",
        "definition": "平行的；相似的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for parallel."
    },
    {
        "word": "rhythm",
        "phonetic": "/ˈrɪðəm/",
        "definition": "节奏；韵律",
        "partOfSpeech": "n.",
        "example": "Example sentence for rhythm."
    },
    {
        "word": "drawback",
        "phonetic": "/ˈdrɔːbæk/",
        "definition": "缺点；缺陷；不利条件",
        "partOfSpeech": "n.",
        "example": "Example sentence for drawback."
    },
    {
        "word": "graceful",
        "phonetic": "/ˈgreɪsfl/",
        "definition": "优美的；优雅的；得体的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for graceful."
    },
    {
        "word": "gratitude",
        "phonetic": "/ˈgrætɪtjuːd/",
        "definition": "感谢；感激",
        "partOfSpeech": "n.",
        "example": "Example sentence for gratitude."
    },
    {
        "word": "peculiar",
        "phonetic": "/pɪˈkjuːliə(r)/",
        "definition": "奇怪的；特殊的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for peculiar."
    },
    {
        "word": "guidance",
        "phonetic": "/ˈgaɪdns/",
        "definition": "指导；指引",
        "partOfSpeech": "n.",
        "example": "Example sentence for guidance."
    },
    {
        "word": "significance",
        "phonetic": "/sɪgˈnɪfɪkəns/",
        "definition": "意义；重要性",
        "partOfSpeech": "n.",
        "example": "Example sentence for significance."
    },
    {
        "word": "significant",
        "phonetic": "/sɪgˈnɪfɪkənt/",
        "definition": "显著的；重要的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for significant."
    },
    {
        "word": "tolerate",
        "phonetic": "/ˈtɒləreɪt/",
        "definition": "容许；容忍；允许",
        "partOfSpeech": "v.",
        "example": "Example sentence for tolerate."
    },
    {
        "word": "tolerance",
        "phonetic": "/ˈtɒlərəns/",
        "definition": "忍受；宽容；忍受",
        "partOfSpeech": "n.",
        "example": "Example sentence for tolerance."
    },
    {
        "word": "tolerant",
        "phonetic": "/ˈtɒlərənt/",
        "definition": "容忍的；宽容的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for tolerant."
    },
    {
        "word": "assistance",
        "phonetic": "/əˈsɪstəns/",
        "definition": "帮助；援助",
        "partOfSpeech": "n.",
        "example": "Example sentence for assistance."
    },
    {
        "word": "prohibit",
        "phonetic": "/prəˈhɪbɪt/",
        "definition": "禁止；阻止",
        "partOfSpeech": "v.",
        "example": "Example sentence for prohibit."
    },
    {
        "word": "prompt",
        "phonetic": "/prɒmpt/",
        "definition": "迅速的；立刻的；促使；导致",
        "partOfSpeech": "adj./v.",
        "example": "Example sentence for prompt."
    },
    {
        "word": "propose",
        "phonetic": "/prəˈpəʊz/",
        "definition": "提议；求婚",
        "partOfSpeech": "v.",
        "example": "Example sentence for propose."
    },
    {
        "word": "protest",
        "phonetic": "/ˈprəʊtest/",
        "definition": "抗议；反对",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for protest."
    },
    {
        "word": "provided",
        "phonetic": "/prəˈvaɪdɪd/",
        "definition": "在...条件下；假如",
        "partOfSpeech": "conj.",
        "example": "Example sentence for provided."
    },
    {
        "word": "provision",
        "phonetic": "/prəˈvɪʒn/",
        "definition": "预备；供应；规定；条款",
        "partOfSpeech": "n.",
        "example": "Example sentence for provision."
    },
    {
        "word": "proclaim",
        "phonetic": "/prəˈkleɪm/",
        "definition": "宣布；表明",
        "partOfSpeech": "v.",
        "example": "Example sentence for proclaim."
    },
    {
        "word": "provoke",
        "phonetic": "/prəˈvəʊk/",
        "definition": "激怒；引起",
        "partOfSpeech": "v.",
        "example": "Example sentence for provoke."
    },
    {
        "word": "purchase",
        "phonetic": "/ˈpɜːtʃəs/",
        "definition": "购买",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for purchase."
    },
    {
        "word": "pursue",
        "phonetic": "/pəˈsjuː/",
        "definition": "追求；追赶",
        "partOfSpeech": "v.",
        "example": "Example sentence for pursue."
    },
    {
        "word": "pursuit",
        "phonetic": "/pəˈsjuːt/",
        "definition": "追赶；追求；爱好",
        "partOfSpeech": "n.",
        "example": "Example sentence for pursuit."
    },
    {
        "word": "defeat",
        "phonetic": "/dɪˈfiːt/",
        "definition": "战胜；击败；失败",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for defeat."
    },
    {
        "word": "deceive",
        "phonetic": "/dɪˈsiːv/",
        "definition": "欺骗；蒙骗",
        "partOfSpeech": "v.",
        "example": "Example sentence for deceive."
    },
    {
        "word": "defy",
        "phonetic": "/dɪˈfaɪ/",
        "definition": "反抗；不服从",
        "partOfSpeech": "v.",
        "example": "Example sentence for defy."
    },
    {
        "word": "anxious",
        "phonetic": "/ˈæŋkʃəs/",
        "definition": "焦虑的；急切的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for anxious."
    },
    {
        "word": "harmony",
        "phonetic": "/ˈhaːməni/",
        "definition": "融洽；和谐",
        "partOfSpeech": "n.",
        "example": "Example sentence for harmony."
    },
    {
        "word": "harmonious",
        "phonetic": "/haːˈməʊniəs/",
        "definition": "和谐的；协调的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for harmonious."
    },
    {
        "word": "infect",
        "phonetic": "/ɪnˈfekt/",
        "definition": "传染；感染",
        "partOfSpeech": "v.",
        "example": "Example sentence for infect."
    },
    {
        "word": "infectious",
        "phonetic": "/ɪnˈfekʃəs/",
        "definition": "传染的；有感染力的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for infectious."
    },
    {
        "word": "spacious",
        "phonetic": "/ˈspeɪʃəs/",
        "definition": "宽敞的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for spacious."
    },
    {
        "word": "conscientious",
        "phonetic": "/ˌkɒnʃiˈenʃəs/",
        "definition": "勤勉认真的；一丝不苟的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for conscientious."
    },
    {
        "word": "prosperous",
        "phonetic": "/ˈprɒspərəs/",
        "definition": "繁荣的；兴旺的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for prosperous."
    },
    {
        "word": "prosperity",
        "phonetic": "/prɒˈsperəti/",
        "definition": "繁荣；昌盛；兴旺",
        "partOfSpeech": "n.",
        "example": "Example sentence for prosperity."
    },
    {
        "word": "ambitious",
        "phonetic": "/æmˈbɪʃəs/",
        "definition": "有抱负的；野心勃勃的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for ambitious."
    },
    {
        "word": "obvious",
        "phonetic": "/ˈɒbviəs/",
        "definition": "明显的；显然的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for obvious."
    },
    {
        "word": "tedious",
        "phonetic": "/ˈtiːdiəs/",
        "definition": "冗长的；单调乏味的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for tedious."
    },
    {
        "word": "conscious",
        "phonetic": "/ˈkɒnʃəs/",
        "definition": "意识到的；有知觉的；刻意的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for conscious."
    },
    {
        "word": "consciousness",
        "phonetic": "/ˈkɒnʃəsnəs/",
        "definition": "意识；知觉；观念",
        "partOfSpeech": "n.",
        "example": "Example sentence for consciousness."
    },
    {
        "word": "despair",
        "phonetic": "/dɪˈspeə(r)/",
        "definition": "绝望",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for despair."
    },
    {
        "word": "detective",
        "phonetic": "/dɪˈtektɪv/",
        "definition": "侦探；刑侦的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for detective."
    },
    {
        "word": "detect",
        "phonetic": "/dɪˈtekt/",
        "definition": "查明；检测",
        "partOfSpeech": "v.",
        "example": "Example sentence for detect."
    },
    {
        "word": "decay",
        "phonetic": "/dɪˈkeɪ/",
        "definition": "衰退；腐烂；腐朽",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for decay."
    },
    {
        "word": "tremendous",
        "phonetic": "/trəˈmendəs/",
        "definition": "巨大的；极大的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for tremendous."
    },
    {
        "word": "marvelous",
        "phonetic": "/ˈmaːvələs/",
        "definition": "令人惊异的；了不起的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for marvelous."
    },
    {
        "word": "jealous",
        "phonetic": "/ˈdʒeləs/",
        "definition": "妒忌的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for jealous."
    },
    {
        "word": "numerous",
        "phonetic": "/ˈnjuːmərəs/",
        "definition": "众多的；许多的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for numerous."
    },
    {
        "word": "poison",
        "phonetic": "/ˈpɔɪzn/",
        "definition": "毒药",
        "partOfSpeech": "n.",
        "example": "Example sentence for poison."
    },
    {
        "word": "poisonous",
        "phonetic": "/ˈpɔɪzənəs/",
        "definition": "有毒的；引起中毒的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for poisonous."
    },
    {
        "word": "demonstrate",
        "phonetic": "/ˈdemənstreɪt/",
        "definition": "证明；证实",
        "partOfSpeech": "v.",
        "example": "Example sentence for demonstrate."
    },
    {
        "word": "deputy",
        "phonetic": "/ˈdepjuti/",
        "definition": "副手；代理",
        "partOfSpeech": "n.",
        "example": "Example sentence for deputy."
    },
    {
        "word": "continuous",
        "phonetic": "/kənˈtɪnjuəs/",
        "definition": "连续不断的；持续的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for continuous."
    },
    {
        "word": "enormous",
        "phonetic": "/ɪˈnɔːməs/",
        "definition": "巨大的；庞大的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for enormous."
    },
    {
        "word": "authority",
        "phonetic": "/ɔːˈθɒrəti/",
        "definition": "权力；权威",
        "partOfSpeech": "n.",
        "example": "Example sentence for authority."
    },
    {
        "word": "aware",
        "phonetic": "/əˈweə(r)/",
        "definition": "意识到的；知道的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for aware."
    },
    {
        "word": "ashamed",
        "phonetic": "/əˈʃeɪmd/",
        "definition": "羞愧的；惭愧的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for ashamed."
    },
    {
        "word": "amuse",
        "phonetic": "/əˈmjuːz/",
        "definition": "逗乐；（使）娱乐",
        "partOfSpeech": "v.",
        "example": "Example sentence for amuse."
    },
    {
        "word": "deliberate",
        "phonetic": "/dɪˈlɪbərət/",
        "definition": "故意的；不慌不忙的；仔细考虑",
        "partOfSpeech": "adj./v.",
        "example": "Example sentence for deliberate."
    },
    {
        "word": "deliberately",
        "phonetic": "/dɪˈlɪbərətli/",
        "definition": "故意；不慌不忙地",
        "partOfSpeech": "adv.",
        "example": "Example sentence for deliberately."
    },
    {
        "word": "award",
        "phonetic": "/əˈwɔːd/",
        "definition": "奖品；奖金",
        "partOfSpeech": "n.",
        "example": "Example sentence for award."
    },
    {
        "word": "deteriorate",
        "phonetic": "/dɪˈtɪəriəreɪt/",
        "definition": "恶化",
        "partOfSpeech": "v.",
        "example": "Example sentence for deteriorate."
    },
    {
        "word": "arise",
        "phonetic": "/əˈraɪz/",
        "definition": "出现；由...引起；上升",
        "partOfSpeech": "v.",
        "example": "Example sentence for arise."
    },
    {
        "word": "arouse",
        "phonetic": "/əˈraʊz/",
        "definition": "唤醒；引起；激起",
        "partOfSpeech": "v.",
        "example": "Example sentence for arouse."
    },
    {
        "word": "concept",
        "phonetic": "/ˈkɒnsept/",
        "definition": "概念；观念",
        "partOfSpeech": "n.",
        "example": "Example sentence for concept."
    },
    {
        "word": "avenue",
        "phonetic": "/ˈævənjuː/",
        "definition": "大街；林荫道；途径",
        "partOfSpeech": "n.",
        "example": "Example sentence for avenue."
    },
    {
        "word": "capable",
        "phonetic": "/ˈkeɪpəbl/",
        "definition": "有能力的；能干的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for capable."
    },
    {
        "word": "occupy",
        "phonetic": "/ˈɒkjupaɪ/",
        "definition": "占领；占用",
        "partOfSpeech": "v.",
        "example": "Example sentence for occupy."
    },
    {
        "word": "occupation",
        "phonetic": "/ˌɒkjuˈpeɪʃn/",
        "definition": "占领；职业",
        "partOfSpeech": "n.",
        "example": "Example sentence for occupation."
    },
    {
        "word": "perceive",
        "phonetic": "/pəˈsiːv/",
        "definition": "认为；理解；察觉",
        "partOfSpeech": "v.",
        "example": "Example sentence for perceive."
    },
    {
        "word": "reception",
        "phonetic": "/rɪˈsepʃn/",
        "definition": "接待处；招待会；接收",
        "partOfSpeech": "n.",
        "example": "Example sentence for reception."
    },
    {
        "word": "defense",
        "phonetic": "/dɪ'fens/",
        "definition": "防卫；保护；辩护",
        "partOfSpeech": "n.",
        "example": "Example sentence for defense."
    },
    {
        "word": "occasion",
        "phonetic": "/əˈkeɪʒn/",
        "definition": "时机；场合",
        "partOfSpeech": "n.",
        "example": "Example sentence for occasion."
    },
    {
        "word": "occasional",
        "phonetic": "/əˈkeɪʒənl/",
        "definition": "偶然的；临时的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for occasional."
    },
    {
        "word": "cable",
        "phonetic": "/ˈkeɪbl/",
        "definition": "电缆；缆绳；电报",
        "partOfSpeech": "n.",
        "example": "Example sentence for cable."
    },
    {
        "word": "region",
        "phonetic": "/ˈriːdʒən/",
        "definition": "区域；地区；领域",
        "partOfSpeech": "n.",
        "example": "Example sentence for region."
    },
    {
        "word": "regulate",
        "phonetic": "/ˈregjuleɪt/",
        "definition": "管理；控制；调整；调节",
        "partOfSpeech": "v.",
        "example": "Example sentence for regulate."
    },
    {
        "word": "royal",
        "phonetic": "/ˈrɔɪəl/",
        "definition": "王室的；皇家的；盛大的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for royal."
    },
    {
        "word": "bankrupt",
        "phonetic": "/ˈbæŋkrʌpt/",
        "definition": "破产的；使破产；破产者",
        "partOfSpeech": "adj./v./n.",
        "example": "Example sentence for bankrupt."
    },
    {
        "word": "corrupt",
        "phonetic": "/kəˈrʌpt/",
        "definition": "贪污的；使腐化；使堕落",
        "partOfSpeech": "adj./v.",
        "example": "Example sentence for corrupt."
    },
    {
        "word": "disrupt",
        "phonetic": "/dɪsˈrʌpt/",
        "definition": "扰乱；使中断",
        "partOfSpeech": "v.",
        "example": "Example sentence for disrupt."
    },
    {
        "word": "interrupt",
        "phonetic": "/ˌɪntəˈrʌpt/",
        "definition": "打断；打扰",
        "partOfSpeech": "v.",
        "example": "Example sentence for interrupt."
    },
    {
        "word": "moral",
        "phonetic": "/ˈmɒrəl/",
        "definition": "道德的；道义上的；道德；寓意",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for moral."
    },
    {
        "word": "orbit",
        "phonetic": "/ˈɔːbɪt/",
        "definition": "环绕...运行；轨道",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for orbit."
    },
    {
        "word": "optimism",
        "phonetic": "/ˈɒptɪmɪzəm/",
        "definition": "乐观；乐观主义",
        "partOfSpeech": "n.",
        "example": "Example sentence for optimism."
    },
    {
        "word": "antique",
        "phonetic": "/ænˈtiːk/",
        "definition": "古董；文物；古老的；古董的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for antique."
    },
    {
        "word": "nourish",
        "phonetic": "/ˈnʌrɪʃ/",
        "definition": "滋养；养育",
        "partOfSpeech": "v.",
        "example": "Example sentence for nourish."
    },
    {
        "word": "inferior",
        "phonetic": "/ɪnˈfɪəriə(r)/",
        "definition": "较差的；低等的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for inferior."
    },
    {
        "word": "optional",
        "phonetic": "/ˈɒpʃənl/",
        "definition": "可选择的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for optional."
    },
    {
        "word": "adoption",
        "phonetic": "/əˈdɒpʃn/",
        "definition": "采用；收养",
        "partOfSpeech": "n.",
        "example": "Example sentence for adoption."
    },
    {
        "word": "geology",
        "phonetic": "/dʒiˈɒlədʒi/",
        "definition": "地质学；低质",
        "partOfSpeech": "n.",
        "example": "Example sentence for geology."
    },
    {
        "word": "sensible",
        "phonetic": "/ˈsensəbl/",
        "definition": "明智的；意识到的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for sensible."
    },
    {
        "word": "sensitive",
        "phonetic": "/ˈsensətɪv/",
        "definition": "敏感的；灵敏的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for sensitive."
    },
    {
        "word": "consent",
        "phonetic": "/kənˈsent/",
        "definition": "同意；赞成",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for consent."
    },
    {
        "word": "resent",
        "phonetic": "/rɪˈzent/",
        "definition": "愤恨；怨恨",
        "partOfSpeech": "v.",
        "example": "Example sentence for resent."
    },
    {
        "word": "represent",
        "phonetic": "/ˌreprɪˈzent/",
        "definition": "代表；陈述",
        "partOfSpeech": "v.",
        "example": "Example sentence for represent."
    },
    {
        "word": "representative",
        "phonetic": "/ˌreprɪˈzentətɪv/",
        "definition": "典型的；有代表性的；代表",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for representative."
    },
    {
        "word": "fraction",
        "phonetic": "/ˈfrækʃn/",
        "definition": "小部分；分数",
        "partOfSpeech": "n.",
        "example": "Example sentence for fraction."
    },
    {
        "word": "fragment",
        "phonetic": "/ˈfrægmənt/",
        "definition": "碎片；片段",
        "partOfSpeech": "n.",
        "example": "Example sentence for fragment."
    },
    {
        "word": "principal",
        "phonetic": "/ˈprɪnsəpl/",
        "definition": "主要的；校长",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for principal."
    },
    {
        "word": "principle",
        "phonetic": "/ˈprɪnsəpl/",
        "definition": "原则",
        "partOfSpeech": "n.",
        "example": "Example sentence for principle."
    },
    {
        "word": "premier",
        "phonetic": "/ˈpremiə(r)/",
        "definition": "总理；首相；首要的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for premier."
    },
    {
        "word": "preferable",
        "phonetic": "/ˈprefrəbl/",
        "definition": "更好的；更合适的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for preferable."
    },
    {
        "word": "preference",
        "phonetic": "/ˈprefrəns/",
        "definition": "偏爱；喜爱",
        "partOfSpeech": "n.",
        "example": "Example sentence for preference."
    },
    {
        "word": "preliminary",
        "phonetic": "/prɪˈlɪmɪnəri/",
        "definition": "预备的；初步的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for preliminary."
    },
    {
        "word": "prejudice",
        "phonetic": "/ˈpredʒudɪs/",
        "definition": "偏见；成见",
        "partOfSpeech": "n.",
        "example": "Example sentence for prejudice."
    },
    {
        "word": "pretend",
        "phonetic": "/prɪˈtend/",
        "definition": "假装；装作",
        "partOfSpeech": "v.",
        "example": "Example sentence for pretend."
    },
    {
        "word": "prevent",
        "phonetic": "/prɪˈvent/",
        "definition": "预防；防止",
        "partOfSpeech": "v.",
        "example": "Example sentence for prevent."
    },
    {
        "word": "prevail",
        "phonetic": "/prɪˈveɪl/",
        "definition": "盛行；流行",
        "partOfSpeech": "v.",
        "example": "Example sentence for prevail."
    },
    {
        "word": "precise",
        "phonetic": "/prɪˈsaɪs/",
        "definition": "精确的；准确的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for precise."
    },
    {
        "word": "invade",
        "phonetic": "/ɪnˈveɪd/",
        "definition": "入侵；侵略；干扰",
        "partOfSpeech": "v.",
        "example": "Example sentence for invade."
    },
    {
        "word": "index",
        "phonetic": "/ˈɪndeks/",
        "definition": "索引；指标",
        "partOfSpeech": "n.",
        "example": "Example sentence for index."
    },
    {
        "word": "indicate",
        "phonetic": "/ˈɪndɪkeɪt/",
        "definition": "表明；暗示",
        "partOfSpeech": "v.",
        "example": "Example sentence for indicate."
    },
    {
        "word": "thoughtful",
        "phonetic": "/ˈθɔːtfl/",
        "definition": "沉思的；周到的；体贴的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for thoughtful."
    },
    {
        "word": "considerate",
        "phonetic": "/kənˈsɪdərət/",
        "definition": "体贴的；体谅的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for considerate."
    },
    {
        "word": "faithful",
        "phonetic": "/ˈfeɪθfl/",
        "definition": "忠诚的；如实的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for faithful."
    },
    {
        "word": "fruitful",
        "phonetic": "/ˈfruːtfl/",
        "definition": "成果丰硕的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for fruitful."
    },
    {
        "word": "calendar",
        "phonetic": "/ˈkælɪndə(r)/",
        "definition": "日历；日程表",
        "partOfSpeech": "n.",
        "example": "Example sentence for calendar."
    },
    {
        "word": "scholar",
        "phonetic": "/ˈskɒlə(r)/",
        "definition": "学者",
        "partOfSpeech": "n.",
        "example": "Example sentence for scholar."
    },
    {
        "word": "lunar",
        "phonetic": "/ˈluːnə(r)/",
        "definition": "月亮的；阴历的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for lunar."
    },
    {
        "word": "plentiful",
        "phonetic": "/ˈplentɪfl/",
        "definition": "丰富的；众多的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for plentiful."
    },
    {
        "word": "skillful",
        "phonetic": "/ˈskɪlfl/",
        "definition": "熟练的；巧妙的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for skillful."
    },
    {
        "word": "dynamic",
        "phonetic": "/daɪˈnæmɪk/",
        "definition": "动力；活力；充满活力的；动力的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for dynamic."
    },
    {
        "word": "dramatic",
        "phonetic": "/drəˈmætɪk/",
        "definition": "戏剧的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for dramatic."
    },
    {
        "word": "magnetic",
        "phonetic": "/mægˈnetɪk/",
        "definition": "磁性的；有吸引力的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for magnetic."
    },
    {
        "word": "alcohol",
        "phonetic": "/ˈælkəhɒl/",
        "definition": "酒精",
        "partOfSpeech": "n.",
        "example": "Example sentence for alcohol."
    },
    {
        "word": "diplomatic",
        "phonetic": "/ˌdɪpləˈmætɪk/",
        "definition": "外交的；灵活变通的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for diplomatic."
    },
    {
        "word": "idealistic",
        "phonetic": "/ˌaɪdiəˈlɪstɪk/",
        "definition": "理想主义的；空想的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for idealistic."
    },
    {
        "word": "strategic",
        "phonetic": "/strəˈtiːdʒɪk/",
        "definition": "战略的；策略的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for strategic."
    },
    {
        "word": "ethic",
        "phonetic": "/ˈeθɪk/",
        "definition": "道德规范；伦理",
        "partOfSpeech": "n.",
        "example": "Example sentence for ethic."
    },
    {
        "word": "pessimistic",
        "phonetic": "/ˌpesɪˈmɪstɪk/",
        "definition": "悲观的；悲观主义的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for pessimistic."
    },
    {
        "word": "romantic",
        "phonetic": "/rəʊˈmæntɪk/",
        "definition": "浪漫的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for romantic."
    },
    {
        "word": "academic",
        "phonetic": "/ˌækəˈdemɪk/",
        "definition": "学术的；学院的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for academic."
    },
    {
        "word": "characteristic",
        "phonetic": "/ˌkærəktəˈrɪstɪk/",
        "definition": "特征；典型的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for characteristic."
    },
    {
        "word": "cubic",
        "phonetic": "/ˈkjuːbɪk/",
        "definition": "立方的；立方体的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for cubic."
    },
    {
        "word": "brochure",
        "phonetic": "/ˈbrəʊʃə(r)/",
        "definition": "手册；小册子",
        "partOfSpeech": "n.",
        "example": "Example sentence for brochure."
    },
    {
        "word": "assure",
        "phonetic": "/əˈʃʊə(r)/",
        "definition": "使确信；确保",
        "partOfSpeech": "v.",
        "example": "Example sentence for assure."
    },
    {
        "word": "ensure",
        "phonetic": "/ɪnˈʃʊə(r)/",
        "definition": "保证",
        "partOfSpeech": "v.",
        "example": "Example sentence for ensure."
    },
    {
        "word": "insure",
        "phonetic": "/ɪnˈʃʊə(r)/",
        "definition": "投保；承保",
        "partOfSpeech": "v.",
        "example": "Example sentence for insure."
    },
    {
        "word": "insurance",
        "phonetic": "/ɪnˈʃʊərəns/",
        "definition": "保险；保险费",
        "partOfSpeech": "n.",
        "example": "Example sentence for insurance."
    },
    {
        "word": "panel",
        "phonetic": "/ˈpænl/",
        "definition": "嵌板；镶板；专家咨询组",
        "partOfSpeech": "n.",
        "example": "Example sentence for panel."
    },
    {
        "word": "punctual",
        "phonetic": "/ˈpʌŋktʃuəl/",
        "definition": "按时的；准时的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for punctual."
    },
    {
        "word": "input",
        "phonetic": "/ˈɪnpʊt/",
        "definition": "输入；投入",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for input."
    },
    {
        "word": "install",
        "phonetic": "/ɪnˈstɔːl/",
        "definition": "安装；任命",
        "partOfSpeech": "v.",
        "example": "Example sentence for install."
    },
    {
        "word": "inclusive",
        "phonetic": "/ɪnˈkluːsɪv/",
        "definition": "包括的；包容广阔的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for inclusive."
    },
    {
        "word": "instant",
        "phonetic": "/ˈɪnstənt/",
        "definition": "立即的；瞬间",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for instant."
    },
    {
        "word": "instinct",
        "phonetic": "/ˈɪnstɪŋkt/",
        "definition": "本能；天性",
        "partOfSpeech": "n.",
        "example": "Example sentence for instinct."
    },
    {
        "word": "institute",
        "phonetic": "/ˈɪnstɪtjuːt/",
        "definition": "机构；研究院",
        "partOfSpeech": "n.",
        "example": "Example sentence for institute."
    },
    {
        "word": "insult",
        "phonetic": "/ɪnˈsʌlt/",
        "definition": "侮辱；冒犯",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for insult."
    },
    {
        "word": "investigate",
        "phonetic": "/ɪnˈvestɪgeɪt/",
        "definition": "调查",
        "partOfSpeech": "v.",
        "example": "Example sentence for investigate."
    },
    {
        "word": "insane",
        "phonetic": "/ɪnˈseɪn/",
        "definition": "精神失常的；疯狂的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for insane."
    },
    {
        "word": "implement",
        "phonetic": "/ˈɪmplɪment/",
        "definition": "执行；贯彻；工具",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for implement."
    },
    {
        "word": "impulse",
        "phonetic": "/ˈɪmpʌls/",
        "definition": "冲动；推动力；推动；一时兴起的",
        "partOfSpeech": "n./v./adj.",
        "example": "Example sentence for impulse."
    },
    {
        "word": "inflate",
        "phonetic": "/ɪnˈfleɪt/",
        "definition": "（使）充气；（使）膨胀",
        "partOfSpeech": "v.",
        "example": "Example sentence for inflate."
    },
    {
        "word": "inflation",
        "phonetic": "/ɪnˈfleɪʃn/",
        "definition": "通货膨胀",
        "partOfSpeech": "n.",
        "example": "Example sentence for inflation."
    },
    {
        "word": "insight",
        "phonetic": "/ˈɪnsaɪt/",
        "definition": "洞悉；洞察力",
        "partOfSpeech": "n.",
        "example": "Example sentence for insight."
    },
    {
        "word": "intact",
        "phonetic": "/ɪnˈtækt/",
        "definition": "完整的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for intact."
    },
    {
        "word": "intake",
        "phonetic": "/ˈɪnteɪk/",
        "definition": "摄取量；摄入",
        "partOfSpeech": "n.",
        "example": "Example sentence for intake."
    },
    {
        "word": "intrude",
        "phonetic": "/ɪnˈtruːd/",
        "definition": "闯入；侵入",
        "partOfSpeech": "v.",
        "example": "Example sentence for intrude."
    },
    {
        "word": "irregular",
        "phonetic": "/ɪˈregjələ(r)/",
        "definition": "不规则的；无规律的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for irregular."
    },
    {
        "word": "irrigate",
        "phonetic": "/ˈɪrɪgeɪt/",
        "definition": "灌溉；冲洗",
        "partOfSpeech": "v.",
        "example": "Example sentence for irrigate."
    },
    {
        "word": "object",
        "phonetic": "/ˈɒbdʒɪkt/",
        "definition": "物体；目标；反对",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for object."
    },
    {
        "word": "oblige",
        "phonetic": "/əˈblaɪdʒ/",
        "definition": "迫使；帮忙",
        "partOfSpeech": "v.",
        "example": "Example sentence for oblige."
    },
    {
        "word": "obstacle",
        "phonetic": "/ˈɒbstəkl/",
        "definition": "障碍；障碍物",
        "partOfSpeech": "n.",
        "example": "Example sentence for obstacle."
    },
    {
        "word": "vague",
        "phonetic": "/veɪg/",
        "definition": "模糊的；不明确的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for vague."
    },
    {
        "word": "error",
        "phonetic": "/ˈerə(r)/",
        "definition": "错误；差错",
        "partOfSpeech": "n.",
        "example": "Example sentence for error."
    },
    {
        "word": "miserable",
        "phonetic": "/ˈmɪzrəbl/",
        "definition": "痛苦的；悲惨的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for miserable."
    },
    {
        "word": "construct",
        "phonetic": "/kənˈstrʌkt/",
        "definition": "建造；修建",
        "partOfSpeech": "v.",
        "example": "Example sentence for construct."
    },
    {
        "word": "structure",
        "phonetic": "/ˈstrʌktʃə(r)/",
        "definition": "结构；构造；建筑物",
        "partOfSpeech": "n.",
        "example": "Example sentence for structure."
    },
    {
        "word": "destruction",
        "phonetic": "/dɪˈstrʌkʃn/",
        "definition": "破坏；毁灭",
        "partOfSpeech": "n.",
        "example": "Example sentence for destruction."
    },
    {
        "word": "instruction",
        "phonetic": "/ɪnˈstrʌkʃn/",
        "definition": "教授；指示；命令",
        "partOfSpeech": "n.",
        "example": "Example sentence for instruction."
    },
    {
        "word": "instrument",
        "phonetic": "/ˈɪnstrəmənt/",
        "definition": "仪器；工具；乐器；手段",
        "partOfSpeech": "n.",
        "example": "Example sentence for instrument."
    },
    {
        "word": "navy",
        "phonetic": "/ˈneɪvi/",
        "definition": "海军",
        "partOfSpeech": "n.",
        "example": "Example sentence for navy."
    },
    {
        "word": "navigate",
        "phonetic": "/ˈnævɪgeɪt/",
        "definition": "导航；航行",
        "partOfSpeech": "v.",
        "example": "Example sentence for navigate."
    },
    {
        "word": "pump",
        "phonetic": "/pʌmp/",
        "definition": "泵；用泵输送",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for pump."
    },
    {
        "word": "prescribe",
        "phonetic": "/prɪˈskraɪb/",
        "definition": "开处方",
        "partOfSpeech": "v.",
        "example": "Example sentence for prescribe."
    },
    {
        "word": "artificial",
        "phonetic": "/ˌaːtɪˈfɪʃl/",
        "definition": "人造的；人工的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for artificial."
    },
    {
        "word": "privilege",
        "phonetic": "/ˈprɪvəlɪdʒ/",
        "definition": "特权；优惠",
        "partOfSpeech": "n.",
        "example": "Example sentence for privilege."
    },
    {
        "word": "infer",
        "phonetic": "/ɪnˈfɜː(r)/",
        "definition": "推断；推论",
        "partOfSpeech": "v.",
        "example": "Example sentence for infer."
    },
    {
        "word": "vital",
        "phonetic": "/ˈvaɪtl/",
        "definition": "至关重要的；生命的；充满生机的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for vital."
    },
    {
        "word": "vigor",
        "phonetic": "/ˈvɪgə/",
        "definition": "活力；精力；热情",
        "partOfSpeech": "n.",
        "example": "Example sentence for vigor."
    },
    {
        "word": "vigorous",
        "phonetic": "/ˈvɪgərəs/",
        "definition": "充满活力的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for vigorous."
    },
    {
        "word": "vivid",
        "phonetic": "/ˈvɪvɪd/",
        "definition": "生动的；清晰的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for vivid."
    },
    {
        "word": "enclose",
        "phonetic": "/ɪnˈkləʊz/",
        "definition": "围住",
        "partOfSpeech": "v.",
        "example": "Example sentence for enclose."
    },
    {
        "word": "exclusively",
        "phonetic": "/ɪkˈskluːsɪvli/",
        "definition": "仅仅；专门地",
        "partOfSpeech": "adv.",
        "example": "Example sentence for exclusively."
    },
    {
        "word": "mutual",
        "phonetic": "/ˈmjuːtʃuəl/",
        "definition": "相互的；共同的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for mutual."
    },
    {
        "word": "moisture",
        "phonetic": "/ˈmɔɪstʃə(r)/",
        "definition": "潮气；水分",
        "partOfSpeech": "n.",
        "example": "Example sentence for moisture."
    },
    {
        "word": "moist",
        "phonetic": "/mɔɪst/",
        "definition": "潮湿的；湿润的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for moist."
    },
    {
        "word": "feature",
        "phonetic": "/ˈfiːtʃə(r)/",
        "definition": "特征；特色",
        "partOfSpeech": "n.",
        "example": "Example sentence for feature."
    },
    {
        "word": "procedure",
        "phonetic": "/prəˈsiːdʒə(r)/",
        "definition": "程序；步骤",
        "partOfSpeech": "n.",
        "example": "Example sentence for procedure."
    },
    {
        "word": "manufacture",
        "phonetic": "/ˌmænjuˈfæktʃə(r)/",
        "definition": "（用机器大量）生产；制造；批量生产",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for manufacture."
    },
    {
        "word": "restrict",
        "phonetic": "/rɪˈstrɪkt/",
        "definition": "限制；限定；约束",
        "partOfSpeech": "v.",
        "example": "Example sentence for restrict."
    },
    {
        "word": "stimulate",
        "phonetic": "/ˈstɪmjuleɪt/",
        "definition": "刺激；激励；激发",
        "partOfSpeech": "v.",
        "example": "Example sentence for stimulate."
    },
    {
        "word": "venture",
        "phonetic": "/ˈventʃə(r)/",
        "definition": "（风险的）企业；冒险行动；敢于去",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for venture."
    },
    {
        "word": "innovate",
        "phonetic": "/ˈɪnəveɪt/",
        "definition": "创新；改革",
        "partOfSpeech": "v.",
        "example": "Example sentence for innovate."
    },
    {
        "word": "innovation",
        "phonetic": "/ˌɪnəˈveɪʃn/",
        "definition": "创新；革新",
        "partOfSpeech": "n.",
        "example": "Example sentence for innovation."
    },
    {
        "word": "innovative",
        "phonetic": "/ˈɪnəveɪtɪv/",
        "definition": "革新的；创新的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for innovative."
    },
    {
        "word": "violate",
        "phonetic": "/ˈvaɪəleɪt/",
        "definition": "侵犯；违反；违背",
        "partOfSpeech": "v.",
        "example": "Example sentence for violate."
    },
    {
        "word": "delicate",
        "phonetic": "/ˈdelɪkət/",
        "definition": "精致的；脆弱的；微妙的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for delicate."
    },
    {
        "word": "estimate",
        "phonetic": "/ˈestɪmət/",
        "definition": "估计；估算",
        "partOfSpeech": "v.",
        "example": "Example sentence for estimate."
    },
    {
        "word": "evaluate",
        "phonetic": "/ɪˈvæljueɪt/",
        "definition": "评估；估价",
        "partOfSpeech": "v.",
        "example": "Example sentence for evaluate."
    },
    {
        "word": "imitate",
        "phonetic": "/ˈɪmɪteɪt/",
        "definition": "模仿；仿效",
        "partOfSpeech": "v.",
        "example": "Example sentence for imitate."
    },
    {
        "word": "penetrate",
        "phonetic": "/ˈpenətreɪt/",
        "definition": "穿过；渗透",
        "partOfSpeech": "v.",
        "example": "Example sentence for penetrate."
    },
    {
        "word": "adequate",
        "phonetic": "/ˈædɪkwət/",
        "definition": "足够的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for adequate."
    },
    {
        "word": "anticipate",
        "phonetic": "/ænˈtɪsɪpeɪt/",
        "definition": "预料；预期；期望",
        "partOfSpeech": "v.",
        "example": "Example sentence for anticipate."
    },
    {
        "word": "candidate",
        "phonetic": "/ˈkændɪdət/",
        "definition": "候选人；应试者",
        "partOfSpeech": "n.",
        "example": "Example sentence for candidate."
    },
    {
        "word": "furnish",
        "phonetic": "/ˈfɜːnɪʃ/",
        "definition": "布置家具；提供",
        "partOfSpeech": "v.",
        "example": "Example sentence for furnish."
    },
    {
        "word": "furniture",
        "phonetic": "/ˈfɜːnɪtʃə(r)/",
        "definition": "家具",
        "partOfSpeech": "n.",
        "example": "Example sentence for furniture."
    },
    {
        "word": "pirate",
        "phonetic": "/ˈpaɪrət/",
        "definition": "海盗；盗版者；窃用；盗版的",
        "partOfSpeech": "n./v./adj.",
        "example": "Example sentence for pirate."
    },
    {
        "word": "vibrate",
        "phonetic": "/ˈvaɪbreɪt/",
        "definition": "（使）颤动",
        "partOfSpeech": "v.",
        "example": "Example sentence for vibrate."
    },
    {
        "word": "coordinate",
        "phonetic": "/kəʊˈɔːdɪneɪt/",
        "definition": "（使）协调；搭配；坐标",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for coordinate."
    },
    {
        "word": "isolate",
        "phonetic": "/ˈaɪsəleɪt/",
        "definition": "使隔离；使分离",
        "partOfSpeech": "v.",
        "example": "Example sentence for isolate."
    },
    {
        "word": "accelerate",
        "phonetic": "/əkˈseləreɪt/",
        "definition": "（使）加速",
        "partOfSpeech": "v.",
        "example": "Example sentence for accelerate."
    },
    {
        "word": "justice",
        "phonetic": "/ˈdʒʌstɪs/",
        "definition": "公正；正义；司法",
        "partOfSpeech": "n.",
        "example": "Example sentence for justice."
    },
    {
        "word": "adjust",
        "phonetic": "/əˈdʒʌst/",
        "definition": "调整；调节；适应",
        "partOfSpeech": "v.",
        "example": "Example sentence for adjust."
    },
    {
        "word": "portion",
        "phonetic": "/ˈpɔːʃn/",
        "definition": "部分；一份",
        "partOfSpeech": "n.",
        "example": "Example sentence for portion."
    },
    {
        "word": "petrol",
        "phonetic": "/ˈpetrəl/",
        "definition": "汽油",
        "partOfSpeech": "n.",
        "example": "Example sentence for petrol."
    },
    {
        "word": "velocity",
        "phonetic": "/vəˈlɒsəti/",
        "definition": "速度；高速",
        "partOfSpeech": "n.",
        "example": "Example sentence for velocity."
    },
    {
        "word": "integrity",
        "phonetic": "/ɪnˈtegrəti/",
        "definition": "完整；诚实；正直",
        "partOfSpeech": "n.",
        "example": "Example sentence for integrity."
    },
    {
        "word": "density",
        "phonetic": "/ˈdensəti/",
        "definition": "密度",
        "partOfSpeech": "n.",
        "example": "Example sentence for density."
    },
    {
        "word": "dense",
        "phonetic": "/dens/",
        "definition": "密集的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for dense."
    },
    {
        "word": "elastic",
        "phonetic": "/ɪˈlæstɪk/",
        "definition": "有弹性的；灵活的；松紧带",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for elastic."
    },
    {
        "word": "dignity",
        "phonetic": "/ˈdɪgnəti/",
        "definition": "尊严；尊贵；高尚",
        "partOfSpeech": "n.",
        "example": "Example sentence for dignity."
    },
    {
        "word": "forbid",
        "phonetic": "/fəˈbɪd/",
        "definition": "禁止；不许；阻止",
        "partOfSpeech": "v.",
        "example": "Example sentence for forbid."
    },
    {
        "word": "minority",
        "phonetic": "/maɪˈnɒrəti/",
        "definition": "少数；少数民族",
        "partOfSpeech": "n.",
        "example": "Example sentence for minority."
    },
    {
        "word": "nationality",
        "phonetic": "/ˌnæʃəˈnæləti/",
        "definition": "国籍；民族",
        "partOfSpeech": "n.",
        "example": "Example sentence for nationality."
    },
    {
        "word": "arrange",
        "phonetic": "/əˈreɪndʒ/",
        "definition": "整理；排列；安排",
        "partOfSpeech": "v.",
        "example": "Example sentence for arrange."
    },
    {
        "word": "register",
        "phonetic": "/ˈredʒɪstə(r)/",
        "definition": "登记；注册；登记簿",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for register."
    },
    {
        "word": "joint",
        "phonetic": "/dʒɔɪnt/",
        "definition": "联合的；共同的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for joint."
    },
    {
        "word": "incline",
        "phonetic": "/ɪnˈklaɪn/",
        "definition": "倾向于；斜坡",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for incline."
    },
    {
        "word": "facility",
        "phonetic": "/fəˈsɪləti/",
        "definition": "设备；设施",
        "partOfSpeech": "n.",
        "example": "Example sentence for facility."
    },
    {
        "word": "penalty",
        "phonetic": "/ˈpenəlti/",
        "definition": "惩罚；处罚；刑罚",
        "partOfSpeech": "n.",
        "example": "Example sentence for penalty."
    },
    {
        "word": "collaborate",
        "phonetic": "/kəˈlæbəreɪt/",
        "definition": "合作",
        "partOfSpeech": "v.",
        "example": "Example sentence for collaborate."
    },
    {
        "word": "collaboration",
        "phonetic": "/kəˌlæbəˈreɪʃn/",
        "definition": "合作",
        "partOfSpeech": "n.",
        "example": "Example sentence for collaboration."
    },
    {
        "word": "elaborate",
        "phonetic": "/ɪˈlæbərət/",
        "definition": "精心制作的；复杂的；详尽的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for elaborate."
    },
    {
        "word": "multiply",
        "phonetic": "/ˈmʌltɪplaɪ/",
        "definition": "乘；倍增",
        "partOfSpeech": "v.",
        "example": "Example sentence for multiply."
    },
    {
        "word": "forecast",
        "phonetic": "/ˈfɔːkaːst/",
        "definition": "预测；预报",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for forecast."
    },
    {
        "word": "foremost",
        "phonetic": "/ˈfɔːməʊst/",
        "definition": "最重要的；最前的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for foremost."
    },
    {
        "word": "legislate",
        "phonetic": "/ˈledʒɪsleɪt/",
        "definition": "立法；制定法律",
        "partOfSpeech": "v.",
        "example": "Example sentence for legislate."
    },
    {
        "word": "refrigerator",
        "phonetic": "/rɪˈfrɪdʒəreɪtə(r)/",
        "definition": "冰箱；冷藏库",
        "partOfSpeech": "n.",
        "example": "Example sentence for refrigerator."
    },
    {
        "word": "ballot",
        "phonetic": "/ˈbælət/",
        "definition": "投票；投票选举；投票",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for ballot."
    },
    {
        "word": "gravity",
        "phonetic": "/ˈgrævəti/",
        "definition": "重力；地心引力；严重性",
        "partOfSpeech": "n.",
        "example": "Example sentence for gravity."
    },
    {
        "word": "discard",
        "phonetic": "/dɪˈskaːd/",
        "definition": "丢弃；抛弃",
        "partOfSpeech": "v.",
        "example": "Example sentence for discard."
    },
    {
        "word": "distribute",
        "phonetic": "/dɪˈstrɪbjuːt/",
        "definition": "分配",
        "partOfSpeech": "v.",
        "example": "Example sentence for distribute."
    },
    {
        "word": "discharge",
        "phonetic": "/dɪsˈtʃaːdʒ/",
        "definition": "释放；解雇；排放；排出（物）",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for discharge."
    },
    {
        "word": "discriminate",
        "phonetic": "/dɪˈskrɪmɪneɪt/",
        "definition": "辨别；歧视",
        "partOfSpeech": "v.",
        "example": "Example sentence for discriminate."
    },
    {
        "word": "disguise",
        "phonetic": "/dɪsˈgaɪz/",
        "definition": "伪装；假扮",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for disguise."
    },
    {
        "word": "disgust",
        "phonetic": "/dɪsˈgʌst/",
        "definition": "厌恶；反感；使厌恶；使反感",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for disgust."
    },
    {
        "word": "integrate",
        "phonetic": "/ˈɪntɪgreɪt/",
        "definition": "（使）合并；融入群体",
        "partOfSpeech": "v.",
        "example": "Example sentence for integrate."
    },
    {
        "word": "disintegrate",
        "phonetic": "/dɪsˈɪntɪgreɪt/",
        "definition": "瓦解；解体",
        "partOfSpeech": "v.",
        "example": "Example sentence for disintegrate."
    },
    {
        "word": "distress",
        "phonetic": "/dɪˈstres/",
        "definition": "痛苦；悲伤；贫困；使悲伤",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for distress."
    },
    {
        "word": "dispute",
        "phonetic": "/dɪˈspjuːt/",
        "definition": "争论；辩论",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for dispute."
    },
    {
        "word": "dilemma",
        "phonetic": "/dɪˈlemə/",
        "definition": "（进退两难的）窘境；困境",
        "partOfSpeech": "n.",
        "example": "Example sentence for dilemma."
    },
    {
        "word": "dioxide",
        "phonetic": "/daɪˈɒksaɪd/",
        "definition": "二氧化物",
        "partOfSpeech": "n.",
        "example": "Example sentence for dioxide."
    },
    {
        "word": "disobey",
        "phonetic": "/ˌdɪsəˈbeɪ/",
        "definition": "不服从；违反",
        "partOfSpeech": "v.",
        "example": "Example sentence for disobey."
    },
    {
        "word": "distinct",
        "phonetic": "/dɪˈstɪŋkt/",
        "definition": "明显的；清楚的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for distinct."
    },
    {
        "word": "distinction",
        "phonetic": "/dɪˈstɪŋkʃn/",
        "definition": "差别；优秀；荣誉",
        "partOfSpeech": "n.",
        "example": "Example sentence for distinction."
    },
    {
        "word": "distinguished",
        "phonetic": "/dɪˈstɪŋgwɪʃt/",
        "definition": "卓越的；杰出的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for distinguished."
    },
    {
        "word": "genius",
        "phonetic": "/ˈdʒiːniəs/",
        "definition": "天才；天赋；天资",
        "partOfSpeech": "n.",
        "example": "Example sentence for genius."
    },
    {
        "word": "genuine",
        "phonetic": "/ˈdʒenjuɪn/",
        "definition": "真的；真诚的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for genuine."
    },
    {
        "word": "gene",
        "phonetic": "/dʒiːn/",
        "definition": "基因",
        "partOfSpeech": "n.",
        "example": "Example sentence for gene."
    },
    {
        "word": "abolish",
        "phonetic": "/əˈbɒlɪʃ/",
        "definition": "废除；废止",
        "partOfSpeech": "v.",
        "example": "Example sentence for abolish."
    },
    {
        "word": "dispatch",
        "phonetic": "/dɪˈspætʃ/",
        "definition": "派遣",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for dispatch."
    },
    {
        "word": "absent",
        "phonetic": "/æbˈsent/",
        "definition": "缺少的；缺席的；心不在焉的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for absent."
    },
    {
        "word": "cease",
        "phonetic": "/siːs/",
        "definition": "终止；结束；停止",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for cease."
    },
    {
        "word": "proceed",
        "phonetic": "/prəˈsiːd/",
        "definition": "继续做；前往；行进",
        "partOfSpeech": "v.",
        "example": "Example sentence for proceed."
    },
    {
        "word": "procession",
        "phonetic": "/prəˈseʃn/",
        "definition": "队伍；（人或车辆的）行列",
        "partOfSpeech": "n.",
        "example": "Example sentence for procession."
    },
    {
        "word": "exceed",
        "phonetic": "/ɪkˈsiːd/",
        "definition": "超出；超过；超越",
        "partOfSpeech": "v.",
        "example": "Example sentence for exceed."
    },
    {
        "word": "excess",
        "phonetic": "/ɪkˈses/",
        "definition": "过量；过度；超额的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for excess."
    },
    {
        "word": "excessive",
        "phonetic": "/ɪkˈsesɪv/",
        "definition": "过分的；过度的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for excessive."
    },
    {
        "word": "abuse",
        "phonetic": "/əˈbjuːs/",
        "definition": "滥用；虐待",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for abuse."
    },
    {
        "word": "absorb",
        "phonetic": "/əbˈzɔːb/",
        "definition": "吸收；吸引；使专心",
        "partOfSpeech": "v.",
        "example": "Example sentence for absorb."
    },
    {
        "word": "abstract",
        "phonetic": "/ˈæbstrækt/",
        "definition": "摘要；抽象的；提取",
        "partOfSpeech": "n./adj./v.",
        "example": "Example sentence for abstract."
    },
    {
        "word": "solemn",
        "phonetic": "/ˈsɒləm/",
        "definition": "庄严的；严肃的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for solemn."
    },
    {
        "word": "practically",
        "phonetic": "/ˈpræktɪkli/",
        "definition": "实际地；几乎",
        "partOfSpeech": "adv.",
        "example": "Example sentence for practically."
    },
    {
        "word": "pioneer",
        "phonetic": "/ˌpaɪəˈnɪə(r)/",
        "definition": "先锋；先驱",
        "partOfSpeech": "n.",
        "example": "Example sentence for pioneer."
    },
    {
        "word": "routine",
        "phonetic": "/ruːˈtiːn/",
        "definition": "常规；常规的；日常的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for routine."
    },
    {
        "word": "marine",
        "phonetic": "/məˈriːn/",
        "definition": "海洋的；海运的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for marine."
    },
    {
        "word": "ideal",
        "phonetic": "/aɪˈdiːəl/",
        "definition": "理想的；想象的；理想；典范",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for ideal."
    },
    {
        "word": "vehicle",
        "phonetic": "/ˈviːəkl/",
        "definition": "车辆；工具；手段",
        "partOfSpeech": "n.",
        "example": "Example sentence for vehicle."
    },
    {
        "word": "intimate",
        "phonetic": "/ˈɪntɪmət/",
        "definition": "亲密的；透露；密友",
        "partOfSpeech": "adj./v./n.",
        "example": "Example sentence for intimate."
    },
    {
        "word": "realistic",
        "phonetic": "/ˌriːəˈlɪstɪk/",
        "definition": "现实的；实际的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for realistic."
    },
    {
        "word": "surge",
        "phonetic": "/sɜːdʒ/",
        "definition": "激增；涌动",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for surge."
    },
    {
        "word": "reckon",
        "phonetic": "/ˈrekən/",
        "definition": "认为；预计；估计",
        "partOfSpeech": "v.",
        "example": "Example sentence for reckon."
    },
    {
        "word": "ozone",
        "phonetic": "/ˈəʊzəʊn/",
        "definition": "臭氧",
        "partOfSpeech": "n.",
        "example": "Example sentence for ozone."
    },
    {
        "word": "display",
        "phonetic": "/dɪˈspleɪ/",
        "definition": "展示；陈列",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for display."
    },
    {
        "word": "habitat",
        "phonetic": "/ˈhæbɪtæt/",
        "definition": "栖息地",
        "partOfSpeech": "n.",
        "example": "Example sentence for habitat."
    },
    {
        "word": "inhabit",
        "phonetic": "/ɪnˈhæbɪt/",
        "definition": "居住于；栖息在",
        "partOfSpeech": "v.",
        "example": "Example sentence for inhabit."
    },
    {
        "word": "inhabitant",
        "phonetic": "/ɪnˈhæbɪtənt/",
        "definition": "居民；栖息动物",
        "partOfSpeech": "n.",
        "example": "Example sentence for inhabitant."
    },
    {
        "word": "vertical",
        "phonetic": "/ˈvɜːtɪkl/",
        "definition": "垂直的；直立的；纵向的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for vertical."
    },
    {
        "word": "convert",
        "phonetic": "/kənˈvɜːt/",
        "definition": "（使）转变；（使）皈依",
        "partOfSpeech": "v.",
        "example": "Example sentence for convert."
    },
    {
        "word": "converse",
        "phonetic": "/kənˈvɜːs/",
        "definition": "交谈；谈话；相反的事物",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for converse."
    },
    {
        "word": "conversation",
        "phonetic": "/ˌkɒnvəˈseɪʃn/",
        "definition": "（非正式的）谈话；交谈",
        "partOfSpeech": "n.",
        "example": "Example sentence for conversation."
    },
    {
        "word": "version",
        "phonetic": "/ˈvɜːʃn/",
        "definition": "版本；样式；说法",
        "partOfSpeech": "n.",
        "example": "Example sentence for version."
    },
    {
        "word": "confine",
        "phonetic": "/kənˈfaɪn/",
        "definition": "限制；禁闭",
        "partOfSpeech": "v.",
        "example": "Example sentence for confine."
    },
    {
        "word": "finite",
        "phonetic": "/ˈfaɪnaɪt/",
        "definition": "有限的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for finite."
    },
    {
        "word": "infinite",
        "phonetic": "/ˈɪnfɪnət/",
        "definition": "无限的；极大的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for infinite."
    },
    {
        "word": "define",
        "phonetic": "/dɪˈfaɪn/",
        "definition": "阐明；给...下定义；界定",
        "partOfSpeech": "v.",
        "example": "Example sentence for define."
    },
    {
        "word": "definition",
        "phonetic": "/ˌdefɪˈnɪʃn/",
        "definition": "定义",
        "partOfSpeech": "n.",
        "example": "Example sentence for definition."
    },
    {
        "word": "definite",
        "phonetic": "/ˈdefɪnət/",
        "definition": "确定的；肯定的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for definite."
    },
    {
        "word": "reverse",
        "phonetic": "/rɪˈvɜːs/",
        "definition": "颠倒；反转；相反的",
        "partOfSpeech": "v./adj.",
        "example": "Example sentence for reverse."
    },
    {
        "word": "diverse",
        "phonetic": "/daɪˈvɜːs/",
        "definition": "不同的；多种多样的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for diverse."
    },
    {
        "word": "successive",
        "phonetic": "/səkˈsesɪv/",
        "definition": "连续的；相继的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for successive."
    },
    {
        "word": "refine",
        "phonetic": "/rɪˈfaɪn/",
        "definition": "精炼；提纯；改善",
        "partOfSpeech": "v.",
        "example": "Example sentence for refine."
    },
    {
        "word": "refined",
        "phonetic": "/rɪˈfaɪnd/",
        "definition": "精炼的；有教养的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for refined."
    },
    {
        "word": "municipal",
        "phonetic": "/mjuːˈnɪsɪpl/",
        "definition": "市政的；城市的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for municipal."
    },
    {
        "word": "unique",
        "phonetic": "/juˈniːk/",
        "definition": "独特的；独一无二的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for unique."
    },
    {
        "word": "community",
        "phonetic": "/kəˈmjuːnəti/",
        "definition": "社区；社会；社团",
        "partOfSpeech": "n.",
        "example": "Example sentence for community."
    },
    {
        "word": "commune",
        "phonetic": "/ˈkɒmjuːn/",
        "definition": "公社",
        "partOfSpeech": "n.",
        "example": "Example sentence for commune."
    },
    {
        "word": "interval",
        "phonetic": "/ˈɪntəvl/",
        "definition": "间隔；休息时间",
        "partOfSpeech": "n.",
        "example": "Example sentence for interval."
    },
    {
        "word": "universal",
        "phonetic": "/ˌjuːnɪˈvɜːsl/",
        "definition": "普遍的；通用的；全体的；共同的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for universal."
    },
    {
        "word": "nuclear",
        "phonetic": "/ˈnjuːkliə(r)/",
        "definition": "原子核的；核能的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for nuclear."
    },
    {
        "word": "superficial",
        "phonetic": "/ˌsuːpəˈfɪʃl/",
        "definition": "表面的；肤浅的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for superficial."
    },
    {
        "word": "supreme",
        "phonetic": "/suːˈpriːm/",
        "definition": "最高的；至高无上的；最重要的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for supreme."
    },
    {
        "word": "superior",
        "phonetic": "/suːˈpɪəriə(r)/",
        "definition": "更高的；更好的；有优越感的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for superior."
    },
    {
        "word": "explode",
        "phonetic": "/ɪkˈspləʊd/",
        "definition": "（使）爆炸；爆发",
        "partOfSpeech": "v.",
        "example": "Example sentence for explode."
    },
    {
        "word": "explosion",
        "phonetic": "/ɪkˈspləʊʒn/",
        "definition": "爆炸；激增",
        "partOfSpeech": "n.",
        "example": "Example sentence for explosion."
    },
    {
        "word": "intelligent",
        "phonetic": "/ɪnˈtelɪdʒənt/",
        "definition": "聪明的；有才智的；智能的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for intelligent."
    },
    {
        "word": "intelligence",
        "phonetic": "/ɪnˈtelɪdʒəns/",
        "definition": "智力；才智；情报",
        "partOfSpeech": "n.",
        "example": "Example sentence for intelligence."
    },
    {
        "word": "interfere",
        "phonetic": "/ˌɪntəˈfɪə(r)/",
        "definition": "干涉；干扰；妨碍",
        "partOfSpeech": "v.",
        "example": "Example sentence for interfere."
    },
    {
        "word": "interior",
        "phonetic": "/ɪnˈtɪəriə(r)/",
        "definition": "内部的；内部；内地",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for interior."
    },
    {
        "word": "interpret",
        "phonetic": "/ɪnˈtɜːprət/",
        "definition": "解释；说明；口译",
        "partOfSpeech": "v.",
        "example": "Example sentence for interpret."
    },
    {
        "word": "enterprise",
        "phonetic": "/ˈentəpraɪz/",
        "definition": "企业；事业心",
        "partOfSpeech": "n.",
        "example": "Example sentence for enterprise."
    },
    {
        "word": "entrepreneur",
        "phonetic": "/ˌɒntrəprəˈnɜː(r)/",
        "definition": "企业家",
        "partOfSpeech": "n.",
        "example": "Example sentence for entrepreneur."
    },
    {
        "word": "exhaust",
        "phonetic": "/ɪgˈzɔːst/",
        "definition": "使筋疲力尽；耗尽",
        "partOfSpeech": "v.",
        "example": "Example sentence for exhaust."
    },
    {
        "word": "exhausted",
        "phonetic": "/ɪgˈzɔːstɪd/",
        "definition": "筋疲力尽的；耗尽的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for exhausted."
    },
    {
        "word": "exaggerate",
        "phonetic": "/ɪgˈzædʒəreɪt/",
        "definition": "夸大；夸张",
        "partOfSpeech": "v.",
        "example": "Example sentence for exaggerate."
    },
    {
        "word": "exclaim",
        "phonetic": "/ɪkˈskleɪm/",
        "definition": "呼喊；惊叫",
        "partOfSpeech": "v.",
        "example": "Example sentence for exclaim."
    },
    {
        "word": "execute",
        "phonetic": "/ˈeksɪkjuːt/",
        "definition": "实施；执行；处死",
        "partOfSpeech": "v.",
        "example": "Example sentence for execute."
    },
    {
        "word": "executive",
        "phonetic": "/ɪgˈzekjətɪv/",
        "definition": "主管领导；管理人员；行政的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for executive."
    },
    {
        "word": "explicit",
        "phonetic": "/ɪkˈsplɪsɪt/",
        "definition": "明确的；详述的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for explicit."
    },
    {
        "word": "extinguish",
        "phonetic": "/ɪkˈstɪŋgwɪʃ/",
        "definition": "熄灭；消灭；使破灭",
        "partOfSpeech": "v.",
        "example": "Example sentence for extinguish."
    },
    {
        "word": "exploit",
        "phonetic": "/ɪkˈsplɔɪt/",
        "definition": "利用；开采；剥削",
        "partOfSpeech": "v.",
        "example": "Example sentence for exploit."
    },
    {
        "word": "exert",
        "phonetic": "/ɪgˈzɜːt/",
        "definition": "运用；发挥；尽力；施加",
        "partOfSpeech": "v.",
        "example": "Example sentence for exert."
    },
    {
        "word": "exhibit",
        "phonetic": "/ɪgˈzɪbɪt/",
        "definition": "展览；展出；表现；显出",
        "partOfSpeech": "v.",
        "example": "Example sentence for exhibit."
    },
    {
        "word": "reliability",
        "phonetic": "/rɪˌlaɪə'bɪlɪti/",
        "definition": "可靠性",
        "partOfSpeech": "n.",
        "example": "Example sentence for reliability."
    },
    {
        "word": "reliable",
        "phonetic": "/rɪˈlaɪəbl/",
        "definition": "可靠的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for reliable."
    },
    {
        "word": "stability",
        "phonetic": "/stəˈbɪləti/",
        "definition": "稳定（性）；稳固（性）",
        "partOfSpeech": "n.",
        "example": "Example sentence for stability."
    },
    {
        "word": "stable",
        "phonetic": "/ˈsteɪbl/",
        "definition": "稳定的；牢固的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for stable."
    },
    {
        "word": "fertile",
        "phonetic": "/ˈfɜːtaɪl/",
        "definition": "肥沃的；富饶的；可繁殖的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for fertile."
    },
    {
        "word": "fertilizer",
        "phonetic": "/ˈfɜːtəlaɪzə(r)/",
        "definition": "肥料",
        "partOfSpeech": "n.",
        "example": "Example sentence for fertilizer."
    },
    {
        "word": "hostile",
        "phonetic": "/ˈhɒstaɪl/",
        "definition": "敌对的；怀敌意的；敌方的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for hostile."
    },
    {
        "word": "restrain",
        "phonetic": "/rɪˈstreɪn/",
        "definition": "约束；管制；抑制",
        "partOfSpeech": "v.",
        "example": "Example sentence for restrain."
    },
    {
        "word": "expert",
        "phonetic": "/ˈekspɜːt/",
        "definition": "专家；行家；专业的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for expert."
    },
    {
        "word": "expertise",
        "phonetic": "/ˌekspɜːˈtiːz/",
        "definition": "专长；专门技能",
        "partOfSpeech": "n.",
        "example": "Example sentence for expertise."
    },
    {
        "word": "prior",
        "phonetic": "/ˈpraɪə(r)/",
        "definition": "先前的；优先的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for prior."
    },
    {
        "word": "priority",
        "phonetic": "/praɪˈɒrəti/",
        "definition": "优先；优先权",
        "partOfSpeech": "n.",
        "example": "Example sentence for priority."
    },
    {
        "word": "retail",
        "phonetic": "/ˈriːteɪl/",
        "definition": "零售",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for retail."
    },
    {
        "word": "recruit",
        "phonetic": "/rɪˈkruːt/",
        "definition": "招募；招聘",
        "partOfSpeech": "v.",
        "example": "Example sentence for recruit."
    },
    {
        "word": "refrain",
        "phonetic": "/rɪˈfreɪn/",
        "definition": "克制",
        "partOfSpeech": "v.",
        "example": "Example sentence for refrain."
    },
    {
        "word": "renovate",
        "phonetic": "/ˈrenəveɪt/",
        "definition": "翻新；修复",
        "partOfSpeech": "v.",
        "example": "Example sentence for renovate."
    },
    {
        "word": "revenue",
        "phonetic": "/ˈrevənjuː/",
        "definition": "财政收入；税收",
        "partOfSpeech": "n.",
        "example": "Example sentence for revenue."
    },
    {
        "word": "remedy",
        "phonetic": "/ˈremədi/",
        "definition": "改正；治疗方法；补救措施",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for remedy."
    },
    {
        "word": "rescue",
        "phonetic": "/ˈreskjuː/",
        "definition": "援救；营救",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for rescue."
    },
    {
        "word": "resort",
        "phonetic": "/rɪˈzɔːt/",
        "definition": "求助；诉诸于；度假胜地",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for resort."
    },
    {
        "word": "reveal",
        "phonetic": "/rɪˈviːl/",
        "definition": "揭示；暴露",
        "partOfSpeech": "v.",
        "example": "Example sentence for reveal."
    },
    {
        "word": "precaution",
        "phonetic": "/prɪˈkɔːʃn/",
        "definition": "预防措施",
        "partOfSpeech": "n.",
        "example": "Example sentence for precaution."
    },
    {
        "word": "reinforce",
        "phonetic": "/ˌriːɪnˈfɔːs/",
        "definition": "增援；加强；巩固",
        "partOfSpeech": "v.",
        "example": "Example sentence for reinforce."
    },
    {
        "word": "refresh",
        "phonetic": "/rɪˈfreʃ/",
        "definition": "使恢复；更新；使想起",
        "partOfSpeech": "v.",
        "example": "Example sentence for refresh."
    },
    {
        "word": "restore",
        "phonetic": "/rɪˈstɔː(r)/",
        "definition": "恢复；归还；修复",
        "partOfSpeech": "v.",
        "example": "Example sentence for restore."
    },
    {
        "word": "retreat",
        "phonetic": "/rɪˈtriːt/",
        "definition": "后退；撤退；躲避",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for retreat."
    },
    {
        "word": "revolt",
        "phonetic": "/rɪˈvəʊlt/",
        "definition": "反抗；反叛",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for revolt."
    },
    {
        "word": "speculate",
        "phonetic": "/ˈspekjuleɪt/",
        "definition": "推测；推断；猜测；投机",
        "partOfSpeech": "v.",
        "example": "Example sentence for speculate."
    },
    {
        "word": "respective",
        "phonetic": "/rɪˈspektɪv/",
        "definition": "各自的；各个的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for respective."
    },
    {
        "word": "rebel",
        "phonetic": "/ˈrebl/",
        "definition": "反抗；造反；反叛；反叛者",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for rebel."
    },
    {
        "word": "corporation",
        "phonetic": "/ˌkɔːpəˈreɪʃn/",
        "definition": "公司；企业；法人",
        "partOfSpeech": "n.",
        "example": "Example sentence for corporation."
    },
    {
        "word": "inspect",
        "phonetic": "/ɪnˈspekt/",
        "definition": "检查；视察；检阅",
        "partOfSpeech": "v.",
        "example": "Example sentence for inspect."
    },
    {
        "word": "perspective",
        "phonetic": "/pəˈspektɪv/",
        "definition": "观点；看法；透视；视角",
        "partOfSpeech": "n.",
        "example": "Example sentence for perspective."
    },
    {
        "word": "prospect",
        "phonetic": "/ˈprɒspekt/",
        "definition": "展望；前景；景色",
        "partOfSpeech": "n.",
        "example": "Example sentence for prospect."
    },
    {
        "word": "specific",
        "phonetic": "/spəˈsɪfɪk/",
        "definition": "明确的；具体的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for specific."
    },
    {
        "word": "specialize",
        "phonetic": "/ˈspeʃəlaɪz/",
        "definition": "专攻；专门从事",
        "partOfSpeech": "v.",
        "example": "Example sentence for specialize."
    },
    {
        "word": "recreation",
        "phonetic": "/ˌriːkriˈeɪʃn/",
        "definition": "娱乐；娱乐活动",
        "partOfSpeech": "n.",
        "example": "Example sentence for recreation."
    },
    {
        "word": "increasingly",
        "phonetic": "/ɪnˈkriːsɪŋli/",
        "definition": "日益增长地；越来越多地",
        "partOfSpeech": "adv.",
        "example": "Example sentence for increasingly."
    },
    {
        "word": "vacant",
        "phonetic": "/ˈveɪkənt/",
        "definition": "空的；空缺的；呆滞的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for vacant."
    },
    {
        "word": "vacuum",
        "phonetic": "/ˈvækjuːm/",
        "definition": "真空；真空吸尘器；用真空吸尘器打扫；真空的",
        "partOfSpeech": "n./v./adj.",
        "example": "Example sentence for vacuum."
    },
    {
        "word": "vanish",
        "phonetic": "/ˈvænɪʃ/",
        "definition": "突然不见；消失",
        "partOfSpeech": "v.",
        "example": "Example sentence for vanish."
    },
    {
        "word": "literal",
        "phonetic": "/ˈlɪtərəl/",
        "definition": "字面意义的；文字的；完全按原文的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for literal."
    },
    {
        "word": "decent",
        "phonetic": "/ˈdiːsnt/",
        "definition": "体面的；得体的；像样的；高雅的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for decent."
    },
    {
        "word": "inherit",
        "phonetic": "/ɪnˈherɪt/",
        "definition": "继承（遗产）；遗传",
        "partOfSpeech": "v.",
        "example": "Example sentence for inherit."
    },
    {
        "word": "dimension",
        "phonetic": "/dɪˈmenʃn/",
        "definition": "维度；方面",
        "partOfSpeech": "n.",
        "example": "Example sentence for dimension."
    },
    {
        "word": "immense",
        "phonetic": "/ɪˈmens/",
        "definition": "巨大的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for immense."
    },
    {
        "word": "utilize",
        "phonetic": "/ˈjuːtəlaɪz/",
        "definition": "利用；使用",
        "partOfSpeech": "v.",
        "example": "Example sentence for utilize."
    },
    {
        "word": "utility",
        "phonetic": "/juːˈtɪləti/",
        "definition": "实用；效用；公共事业",
        "partOfSpeech": "n.",
        "example": "Example sentence for utility."
    },
    {
        "word": "species",
        "phonetic": "/ˈspiːʃiːz/",
        "definition": "物种",
        "partOfSpeech": "n.",
        "example": "Example sentence for species."
    },
    {
        "word": "decorate",
        "phonetic": "/ˈdekəreɪt/",
        "definition": "装饰；装潢",
        "partOfSpeech": "v.",
        "example": "Example sentence for decorate."
    },
    {
        "word": "humble",
        "phonetic": "/ˈhʌmbl/",
        "definition": "谦逊的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for humble."
    },
    {
        "word": "equality",
        "phonetic": "/iˈkwɒləti/",
        "definition": "相等；等同；平等",
        "partOfSpeech": "n.",
        "example": "Example sentence for equality."
    },
    {
        "word": "equivalent",
        "phonetic": "/ɪˈkwɪvələnt/",
        "definition": "等价的；相等的；等价物；等量",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for equivalent."
    },
    {
        "word": "sequence",
        "phonetic": "/ˈsiːkwəns/",
        "definition": "顺序；次序",
        "partOfSpeech": "n.",
        "example": "Example sentence for sequence."
    },
    {
        "word": "consequence",
        "phonetic": "/ˈkɒnsɪkwəns/",
        "definition": "结果；后果",
        "partOfSpeech": "n.",
        "example": "Example sentence for consequence."
    },
    {
        "word": "consequently",
        "phonetic": "/ˈkɒnsɪkwəntli/",
        "definition": "因此；所以",
        "partOfSpeech": "adv.",
        "example": "Example sentence for consequently."
    },
    {
        "word": "subsequent",
        "phonetic": "/ˈsʌbsɪkwənt/",
        "definition": "随后的；后来的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for subsequent."
    },
    {
        "word": "sympathize",
        "phonetic": "/ˈsɪmpəθaɪz/",
        "definition": "同情；支持",
        "partOfSpeech": "v.",
        "example": "Example sentence for sympathize."
    },
    {
        "word": "sympathetic",
        "phonetic": "/ˌsɪmpəˈθetɪk/",
        "definition": "同情的；赞同的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for sympathetic."
    },
    {
        "word": "passion",
        "phonetic": "/ˈpæʃn/",
        "definition": "激情；热情；爱好",
        "partOfSpeech": "n.",
        "example": "Example sentence for passion."
    },
    {
        "word": "passionate",
        "phonetic": "/ˈpæʃənət/",
        "definition": "狂热的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for passionate."
    },
    {
        "word": "passive",
        "phonetic": "/ˈpæsɪv/",
        "definition": "被动的；消极的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for passive."
    },
    {
        "word": "format",
        "phonetic": "/ˈfɔːmæt/",
        "definition": "形式；版式；格式",
        "partOfSpeech": "n.",
        "example": "Example sentence for format."
    },
    {
        "word": "inform",
        "phonetic": "/ɪnˈfɔːm/",
        "definition": "通知；了解",
        "partOfSpeech": "v.",
        "example": "Example sentence for inform."
    },
    {
        "word": "reform",
        "phonetic": "/rɪˈfɔːrm/",
        "definition": "改良；改革",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for reform."
    },
    {
        "word": "formulate",
        "phonetic": "/ˈfɔːmjuleɪt/",
        "definition": "规划；制定；确切表达",
        "partOfSpeech": "v.",
        "example": "Example sentence for formulate."
    },
    {
        "word": "federal",
        "phonetic": "/ˈfedərəl/",
        "definition": "联邦的；联盟的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for federal."
    },
    {
        "word": "extraordinary",
        "phonetic": "/ɪkˈstrɔːdnri/",
        "definition": "非同寻常的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for extraordinary."
    },
    {
        "word": "margin",
        "phonetic": "/ˈmaːdʒɪn/",
        "definition": "边缘；页边的空白",
        "partOfSpeech": "n.",
        "example": "Example sentence for margin."
    },
    {
        "word": "fluctuate",
        "phonetic": "/ˈflʌktʃueɪt/",
        "definition": "波动；起伏",
        "partOfSpeech": "v.",
        "example": "Example sentence for fluctuate."
    },
    {
        "word": "fluid",
        "phonetic": "/ˈfluːɪd/",
        "definition": "液体；流动的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for fluid."
    },
    {
        "word": "fluent",
        "phonetic": "/ˈfluːənt/",
        "definition": "流利的；流畅的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for fluent."
    },
    {
        "word": "suspend",
        "phonetic": "/səˈspend/",
        "definition": "推迟；使暂停；吊；悬",
        "partOfSpeech": "v.",
        "example": "Example sentence for suspend."
    },
    {
        "word": "suspect",
        "phonetic": "/səˈspekt/",
        "definition": "怀疑；嫌疑犯",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for suspect."
    },
    {
        "word": "temporary",
        "phonetic": "/ˈtemprəri/",
        "definition": "暂时的；临时的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for temporary."
    },
    {
        "word": "contemporary",
        "phonetic": "/kənˈtemprəri/",
        "definition": "当代的；现代的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for contemporary."
    },
    {
        "word": "tremble",
        "phonetic": "/ˈtrembl/",
        "definition": "颤抖；战栗；焦虑；颤抖",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for tremble."
    },
    {
        "word": "terminal",
        "phonetic": "/ˈtɜːmɪnl/",
        "definition": "末端的；终点的；晚期的；末端",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for terminal."
    },
    {
        "word": "majority",
        "phonetic": "/məˈdʒɒrəti/",
        "definition": "多数；大多数",
        "partOfSpeech": "n.",
        "example": "Example sentence for majority."
    },
    {
        "word": "collapse",
        "phonetic": "/kəˈlæps/",
        "definition": "倒塌；崩溃",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for collapse."
    },
    {
        "word": "colleague",
        "phonetic": "/ˈkɒliːg/",
        "definition": "同事；同僚",
        "partOfSpeech": "n.",
        "example": "Example sentence for colleague."
    },
    {
        "word": "collision",
        "phonetic": "/kəˈlɪʒn/",
        "definition": "碰撞；冲突；抵触",
        "partOfSpeech": "n.",
        "example": "Example sentence for collision."
    },
    {
        "word": "comprise",
        "phonetic": "/kəmˈpraɪz/",
        "definition": "包含；包括；抵触",
        "partOfSpeech": "v.",
        "example": "Example sentence for comprise."
    },
    {
        "word": "compromise",
        "phonetic": "/ˈkɒmprəmaɪz/",
        "definition": "妥协；和解",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for compromise."
    },
    {
        "word": "compact",
        "phonetic": "/kəmˈpækt/",
        "definition": "紧凑的；体积小的；协议",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for compact."
    },
    {
        "word": "commence",
        "phonetic": "/kəˈmens/",
        "definition": "开始；着手",
        "partOfSpeech": "v.",
        "example": "Example sentence for commence."
    },
    {
        "word": "comply",
        "phonetic": "/kəmˈplaɪ/",
        "definition": "服从；顺从；遵从；遵守",
        "partOfSpeech": "v.",
        "example": "Example sentence for comply."
    },
    {
        "word": "concrete",
        "phonetic": "/ˈkɒŋkriːt/",
        "definition": "实在的；具体的；混凝土",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for concrete."
    },
    {
        "word": "condemn",
        "phonetic": "/kənˈdem/",
        "definition": "谴责；指责；判刑",
        "partOfSpeech": "v.",
        "example": "Example sentence for condemn."
    },
    {
        "word": "contest",
        "phonetic": "/ˈkɒntest/",
        "definition": "竞赛；争取赢得",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for contest."
    },
    {
        "word": "contract",
        "phonetic": "/ˈkɒntrækt/",
        "definition": "合同；契约；缩小；感染",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for contract."
    },
    {
        "word": "context",
        "phonetic": "/ˈkɒntekst/",
        "definition": "上下文；背景；环境",
        "partOfSpeech": "n.",
        "example": "Example sentence for context."
    },
    {
        "word": "conceal",
        "phonetic": "/kənˈsiːl/",
        "definition": "隐藏；隐瞒",
        "partOfSpeech": "v.",
        "example": "Example sentence for conceal."
    },
    {
        "word": "condense",
        "phonetic": "/kənˈdens/",
        "definition": "使浓缩；简缩",
        "partOfSpeech": "v.",
        "example": "Example sentence for condense."
    },
    {
        "word": "confirm",
        "phonetic": "/kənˈfɜːm/",
        "definition": "确认；确定；批准",
        "partOfSpeech": "v.",
        "example": "Example sentence for confirm."
    },
    {
        "word": "constitute",
        "phonetic": "/ˈkɒnstɪtjuːt/",
        "definition": "组成；构成；建立；制定",
        "partOfSpeech": "v.",
        "example": "Example sentence for constitute."
    },
    {
        "word": "contact",
        "phonetic": "/ˈkɒntækt/",
        "definition": "接触；联系",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for contact."
    },
    {
        "word": "convey",
        "phonetic": "/kənˈveɪ/",
        "definition": "表达；传送",
        "partOfSpeech": "v.",
        "example": "Example sentence for convey."
    },
    {
        "word": "convince",
        "phonetic": "/kənˈvɪns/",
        "definition": "使确信；使信服",
        "partOfSpeech": "v.",
        "example": "Example sentence for convince."
    },
    {
        "word": "conflict",
        "phonetic": "/ˈkɒnflɪkt/",
        "definition": "冲突；斗争",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for conflict."
    },
    {
        "word": "consolidate",
        "phonetic": "/kənˈsɒlɪdeɪt/",
        "definition": "（使）巩固；（使）强化；（使）合并",
        "partOfSpeech": "v.",
        "example": "Example sentence for consolidate."
    },
    {
        "word": "contaminate",
        "phonetic": "/kənˈtæmɪneɪt/",
        "definition": "污染；弄脏；腐蚀",
        "partOfSpeech": "v.",
        "example": "Example sentence for contaminate."
    },
    {
        "word": "council",
        "phonetic": "/ˈkaʊnsl/",
        "definition": "理事会；委员会",
        "partOfSpeech": "n.",
        "example": "Example sentence for council."
    },
    {
        "word": "coherence",
        "phonetic": "/kəʊˈhɪərəns/",
        "definition": "一致；连贯性",
        "partOfSpeech": "n.",
        "example": "Example sentence for coherence."
    },
    {
        "word": "coherent",
        "phonetic": "/kəʊˈhɪərənt/",
        "definition": "合乎逻辑的；有条理的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for coherent."
    },
    {
        "word": "conference",
        "phonetic": "/ˈkɒnfərəns/",
        "definition": "会议；讨论会",
        "partOfSpeech": "n.",
        "example": "Example sentence for conference."
    },
    {
        "word": "conscience",
        "phonetic": "/ˈkɒnʃəns/",
        "definition": "良心；道德心",
        "partOfSpeech": "n.",
        "example": "Example sentence for conscience."
    },
    {
        "word": "existence",
        "phonetic": "/ɪgˈzɪstəns/",
        "definition": "存在；生活（方式）",
        "partOfSpeech": "n.",
        "example": "Example sentence for existence."
    },
    {
        "word": "compel",
        "phonetic": "/kəmˈpel/",
        "definition": "强迫；引起",
        "partOfSpeech": "v.",
        "example": "Example sentence for compel."
    },
    {
        "word": "compulsory",
        "phonetic": "/kəmˈpʌlsəri/",
        "definition": "强制性的；必修的；义务的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for compulsory."
    },
    {
        "word": "expel",
        "phonetic": "/ɪkˈspel/",
        "definition": "开除；驱逐出境",
        "partOfSpeech": "v.",
        "example": "Example sentence for expel."
    },
    {
        "word": "appeal",
        "phonetic": "/əˈpiːl/",
        "definition": "呼吁；上诉；吸引力",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for appeal."
    },
    {
        "word": "counsel",
        "phonetic": "/ˈkaʊnsl/",
        "definition": "建议；劝告；法律顾问；劝告；建议",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for counsel."
    },
    {
        "word": "consult",
        "phonetic": "/kənˈsʌlt/",
        "definition": "咨询；请教；协商；查阅",
        "partOfSpeech": "v.",
        "example": "Example sentence for consult."
    },
    {
        "word": "consultant",
        "phonetic": "/kənˈsʌltənt/",
        "definition": "顾问",
        "partOfSpeech": "n.",
        "example": "Example sentence for consultant."
    },
    {
        "word": "category",
        "phonetic": "/ˈkætəgəri/",
        "definition": "种类；类别；范畴",
        "partOfSpeech": "n.",
        "example": "Example sentence for category."
    },
    {
        "word": "combat",
        "phonetic": "/ˈkɒmbæt/",
        "definition": "搏斗；战斗",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for combat."
    },
    {
        "word": "compress",
        "phonetic": "/kəmˈpres/",
        "definition": "压缩；精简",
        "partOfSpeech": "v.",
        "example": "Example sentence for compress."
    },
    {
        "word": "depress",
        "phonetic": "/dɪˈpres/",
        "definition": "使沮丧；使萧条",
        "partOfSpeech": "v.",
        "example": "Example sentence for depress."
    },
    {
        "word": "depression",
        "phonetic": "/dɪˈpreʃn/",
        "definition": "抑郁；萧条期",
        "partOfSpeech": "n.",
        "example": "Example sentence for depression."
    },
    {
        "word": "annual",
        "phonetic": "/ˈænjuəl/",
        "definition": "每年的；年度的；年刊",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for annual."
    },
    {
        "word": "section",
        "phonetic": "/ˈsekʃn/",
        "definition": "部门；部分；一段",
        "partOfSpeech": "n.",
        "example": "Example sentence for section."
    },
    {
        "word": "segment",
        "phonetic": "/ˈsegmənt/",
        "definition": "部分；段；分割",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for segment."
    },
    {
        "word": "liberate",
        "phonetic": "/ˈlɪbəreɪt/",
        "definition": "解放；释放",
        "partOfSpeech": "v.",
        "example": "Example sentence for liberate."
    },
    {
        "word": "liberty",
        "phonetic": "/ˈlɪbəti/",
        "definition": "自由",
        "partOfSpeech": "n.",
        "example": "Example sentence for liberty."
    },
    {
        "word": "deliver",
        "phonetic": "/dɪˈlɪvə(r)/",
        "definition": "递送；发表；分娩；接生",
        "partOfSpeech": "v.",
        "example": "Example sentence for deliver."
    },
    {
        "word": "contradict",
        "phonetic": "/ˌkɒntrəˈdɪkt/",
        "definition": "反驳；与...矛盾",
        "partOfSpeech": "v.",
        "example": "Example sentence for contradict."
    },
    {
        "word": "contrary",
        "phonetic": "/ˈkɒntrəri/",
        "definition": "相反的；对立的；相反",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for contrary."
    },
    {
        "word": "contrast",
        "phonetic": "/ˈkɒntraːst/",
        "definition": "对比；对照",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for contrast."
    },
    {
        "word": "controversy",
        "phonetic": "/ˈkɒntrəvɜːsi/",
        "definition": "争论；辩论",
        "partOfSpeech": "n.",
        "example": "Example sentence for controversy."
    },
    {
        "word": "reproduce",
        "phonetic": "/ˌriːprəˈdjuːs/",
        "definition": "繁殖；生殖；复制；使再生",
        "partOfSpeech": "v.",
        "example": "Example sentence for reproduce."
    },
    {
        "word": "transmission",
        "phonetic": "/trænzˈmɪʃn/",
        "definition": "传递；传播",
        "partOfSpeech": "n.",
        "example": "Example sentence for transmission."
    },
    {
        "word": "mission",
        "phonetic": "/ˈmɪʃn/",
        "definition": "任务；使命；使团",
        "partOfSpeech": "n.",
        "example": "Example sentence for mission."
    },
    {
        "word": "commission",
        "phonetic": "/kəˈmɪʃn/",
        "definition": "委员会；佣金",
        "partOfSpeech": "n.",
        "example": "Example sentence for commission."
    },
    {
        "word": "omit",
        "phonetic": "/əˈmɪt/",
        "definition": "省略；删掉；遗漏",
        "partOfSpeech": "v.",
        "example": "Example sentence for omit."
    },
    {
        "word": "dismiss",
        "phonetic": "/dɪsˈmɪs/",
        "definition": "解雇；遣散；解散；驳回",
        "partOfSpeech": "v.",
        "example": "Example sentence for dismiss."
    },
    {
        "word": "commit",
        "phonetic": "/kəˈmɪt/",
        "definition": "犯罪；承诺",
        "partOfSpeech": "v.",
        "example": "Example sentence for commit."
    },
    {
        "word": "committee",
        "phonetic": "/kəˈmɪti/",
        "definition": "委员会；全体委员",
        "partOfSpeech": "n.",
        "example": "Example sentence for committee."
    },
    {
        "word": "settlement",
        "phonetic": "/ˈsetlmənt/",
        "definition": "定居点；解决；结算；移民",
        "partOfSpeech": "n.",
        "example": "Example sentence for settlement."
    },
    {
        "word": "supplement",
        "phonetic": "/ˈsʌplɪmənt/",
        "definition": "补充；增补",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for supplement."
    },
    {
        "word": "installment",
        "phonetic": "/ɪnˈstɔːlmənt/",
        "definition": "分期付款",
        "partOfSpeech": "n.",
        "example": "Example sentence for installment."
    },
    {
        "word": "conduct",
        "phonetic": "/kənˈdʌkt/",
        "definition": "组织；指挥；引导；行为举止",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for conduct."
    },
    {
        "word": "shortage",
        "phonetic": "/ˈʃɔːtɪdʒ/",
        "definition": "不足；缺少；短缺",
        "partOfSpeech": "n.",
        "example": "Example sentence for shortage."
    },
    {
        "word": "drain",
        "phonetic": "/dreɪn/",
        "definition": "排空；流出；下水道；排水管",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for drain."
    },
    {
        "word": "drainage",
        "phonetic": "/ˈdreɪnɪdʒ/",
        "definition": "排水；排水系统",
        "partOfSpeech": "n.",
        "example": "Example sentence for drainage."
    },
    {
        "word": "beverage",
        "phonetic": "/ˈbevərɪdʒ/",
        "definition": "饮料",
        "partOfSpeech": "n.",
        "example": "Example sentence for beverage."
    },
    {
        "word": "arbitrary",
        "phonetic": "/ˈaːbɪtrəri/",
        "definition": "随意的；专横的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for arbitrary."
    },
    {
        "word": "boundary",
        "phonetic": "/ˈbaʊndri/",
        "definition": "分界线；边界",
        "partOfSpeech": "n.",
        "example": "Example sentence for boundary."
    },
    {
        "word": "elementary",
        "phonetic": "/ˌelɪˈmentri/",
        "definition": "基本的；初级的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for elementary."
    },
    {
        "word": "monetary",
        "phonetic": "/ˈmʌnɪtri/",
        "definition": "货币的；金融的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for monetary."
    },
    {
        "word": "voluntary",
        "phonetic": "/ˈvɒləntri/",
        "definition": "自愿的；志愿的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for voluntary."
    },
    {
        "word": "acute",
        "phonetic": "/əˈkjuːt/",
        "definition": "十分严重的；急性的；灵敏的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for acute."
    },
    {
        "word": "hospitable",
        "phonetic": "/hɒˈspɪtəbl/",
        "definition": "好客的；适宜的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for hospitable."
    },
    {
        "word": "injection",
        "phonetic": "/ɪnˈdʒekʃn/",
        "definition": "注射；注入",
        "partOfSpeech": "n.",
        "example": "Example sentence for injection."
    },
    {
        "word": "reject",
        "phonetic": "/rɪˈdʒekt/",
        "definition": "拒绝",
        "partOfSpeech": "v.",
        "example": "Example sentence for reject."
    },
    {
        "word": "catalogue",
        "phonetic": "/ˈkætəlɒg/",
        "definition": "目录；目录册",
        "partOfSpeech": "n.",
        "example": "Example sentence for catalogue."
    },
    {
        "word": "sponsor",
        "phonetic": "/ˈspɒnsə(r)/",
        "definition": "赞助商；赞助",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for sponsor."
    },
    {
        "word": "correspond",
        "phonetic": "/ˌkɒrəˈspɒnd/",
        "definition": "相符合；一致；通信",
        "partOfSpeech": "v.",
        "example": "Example sentence for correspond."
    },
    {
        "word": "corresponding",
        "phonetic": "/ˌkɒrəˈspɒndɪŋ/",
        "definition": "符合的；相应的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for corresponding."
    },
    {
        "word": "decade",
        "phonetic": "/ˈdekeɪd/",
        "definition": "十年",
        "partOfSpeech": "n.",
        "example": "Example sentence for decade."
    },
    {
        "word": "aggressive",
        "phonetic": "/əˈgresɪv/",
        "definition": "有进取心的；挑衅的；侵略的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for aggressive."
    },
    {
        "word": "congress",
        "phonetic": "/ˈkɒŋgres/",
        "definition": "代表大会；国会；议会",
        "partOfSpeech": "n.",
        "example": "Example sentence for congress."
    },
    {
        "word": "resign",
        "phonetic": "/rɪˈzaɪn/",
        "definition": "辞职",
        "partOfSpeech": "v.",
        "example": "Example sentence for resign."
    },
    {
        "word": "mount",
        "phonetic": "/maʊnt/",
        "definition": "登上；增加",
        "partOfSpeech": "v.",
        "example": "Example sentence for mount."
    },
    {
        "word": "capital",
        "phonetic": "/ˈkæpɪtl/",
        "definition": "首都；资金；大写字母；资本的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for capital."
    },
    {
        "word": "sacrifice",
        "phonetic": "/ˈsækrɪfaɪs/",
        "definition": "牺牲；祭献；祭品",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for sacrifice."
    },
    {
        "word": "accord",
        "phonetic": "/əˈkɔːd/",
        "definition": "符合；给予；协议；条约",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for accord."
    },
    {
        "word": "accordance",
        "phonetic": "/əˈkɔːdns/",
        "definition": "符合；一致",
        "partOfSpeech": "n.",
        "example": "Example sentence for accordance."
    },
    {
        "word": "accordingly",
        "phonetic": "/əˈkɔːdɪŋli/",
        "definition": "相应地；照着；因此",
        "partOfSpeech": "adv.",
        "example": "Example sentence for accordingly."
    },
    {
        "word": "enthusiasm",
        "phonetic": "/ɪnˈθjuːziæzəm/",
        "definition": "热情",
        "partOfSpeech": "n.",
        "example": "Example sentence for enthusiasm."
    },
    {
        "word": "enthusiastic",
        "phonetic": "/ɪnˌθjuːziˈæstɪk/",
        "definition": "热情的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for enthusiastic."
    },
    {
        "word": "logic",
        "phonetic": "/ˈlɒdʒɪk/",
        "definition": "逻辑",
        "partOfSpeech": "n.",
        "example": "Example sentence for logic."
    },
    {
        "word": "logical",
        "phonetic": "/ˈlɒdʒɪkl/",
        "definition": "符合逻辑的；合乎情理的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for logical."
    },
    {
        "word": "embrace",
        "phonetic": "/ɪmˈbreɪs/",
        "definition": "拥抱；包括",
        "partOfSpeech": "v.",
        "example": "Example sentence for embrace."
    },
    {
        "word": "emphasize",
        "phonetic": "/ˈemfəsaɪz/",
        "definition": "强调；重读；重视",
        "partOfSpeech": "v.",
        "example": "Example sentence for emphasize."
    },
    {
        "word": "encounter",
        "phonetic": "/ɪnˈkaʊntə(r)/",
        "definition": "遭遇；遇到",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for encounter."
    },
    {
        "word": "endure",
        "phonetic": "/ɪnˈdjʊə(r)/",
        "definition": "忍受；容忍",
        "partOfSpeech": "v.",
        "example": "Example sentence for endure."
    },
    {
        "word": "enforce",
        "phonetic": "/ɪnˈfɔːs/",
        "definition": "强制实施；强制执行；强迫",
        "partOfSpeech": "v.",
        "example": "Example sentence for enforce."
    },
    {
        "word": "engage",
        "phonetic": "/ɪnˈgeɪdʒ/",
        "definition": "从事；吸引；聘用；交战",
        "partOfSpeech": "v.",
        "example": "Example sentence for engage."
    },
    {
        "word": "entitle",
        "phonetic": "/ɪnˈtaɪtl/",
        "definition": "给予（某人）权利；给...题名",
        "partOfSpeech": "v.",
        "example": "Example sentence for entitle."
    },
    {
        "word": "envy",
        "phonetic": "/ˈenvi/",
        "definition": "忌妒；羡慕",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for envy."
    },
    {
        "word": "entry",
        "phonetic": "/ˈentri/",
        "definition": "入口；进入；登记；条目",
        "partOfSpeech": "n.",
        "example": "Example sentence for entry."
    },
    {
        "word": "enlighten",
        "phonetic": "/ɪnˈlaɪtn/",
        "definition": "启发；开导；阐明",
        "partOfSpeech": "v.",
        "example": "Example sentence for enlighten."
    },
    {
        "word": "enroll",
        "phonetic": "/ɪnˈrəʊl/",
        "definition": "注册；登记；加入",
        "partOfSpeech": "v.",
        "example": "Example sentence for enroll."
    },
    {
        "word": "property",
        "phonetic": "/ˈprɒpəti/",
        "definition": "财产；资产；性质",
        "partOfSpeech": "n.",
        "example": "Example sentence for property."
    },
    {
        "word": "feasible",
        "phonetic": "/ˈfiːzəbl/",
        "definition": "可行的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for feasible."
    },
    {
        "word": "tangible",
        "phonetic": "/ˈtændʒəbl/",
        "definition": "有形的；实际的；可触摸的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for tangible."
    },
    {
        "word": "intangible",
        "phonetic": "/ɪnˈtændʒəbl/",
        "definition": "无形的；难以形容的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for intangible."
    },
    {
        "word": "administer",
        "phonetic": "/ədˈmɪnɪstə(r)/",
        "definition": "管理；执行",
        "partOfSpeech": "v.",
        "example": "Example sentence for administer."
    },
    {
        "word": "advocate",
        "phonetic": "/ˈædvəkeɪt/",
        "definition": "提倡；支持；支持者；拥护者",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for advocate."
    },
    {
        "word": "accumulate",
        "phonetic": "/əˈkjuːmjəleɪt/",
        "definition": "积累",
        "partOfSpeech": "v.",
        "example": "Example sentence for accumulate."
    },
    {
        "word": "acquaint",
        "phonetic": "/əˈkweɪnt/",
        "definition": "使熟悉；使了解",
        "partOfSpeech": "v.",
        "example": "Example sentence for acquaint."
    },
    {
        "word": "acquaintance",
        "phonetic": "/əˈkweɪntəns/",
        "definition": "熟人",
        "partOfSpeech": "n.",
        "example": "Example sentence for acquaintance."
    },
    {
        "word": "accuse",
        "phonetic": "/əˈkjuːz/",
        "definition": "控告；指控；谴责",
        "partOfSpeech": "v.",
        "example": "Example sentence for accuse."
    },
    {
        "word": "appetite",
        "phonetic": "/ˈæpɪtaɪt/",
        "definition": "食欲；胃口；欲望",
        "partOfSpeech": "n.",
        "example": "Example sentence for appetite."
    },
    {
        "word": "approximate",
        "phonetic": "/əˈprɒksɪmət/",
        "definition": "近似的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for approximate."
    },
    {
        "word": "acknowledge",
        "phonetic": "/əkˈnɒlɪdʒ/",
        "definition": "承认；感谢",
        "partOfSpeech": "v.",
        "example": "Example sentence for acknowledge."
    },
    {
        "word": "approach",
        "phonetic": "/əˈprəʊtʃ/",
        "definition": "接近；方法",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for approach."
    },
    {
        "word": "attribute",
        "phonetic": "/əˈtrɪbjuːt/",
        "definition": "把...归因于；属性",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for attribute."
    },
    {
        "word": "arrest",
        "phonetic": "/əˈrest/",
        "definition": "逮捕",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for arrest."
    },
    {
        "word": "annoy",
        "phonetic": "/əˈnɔɪ/",
        "definition": "使恼怒；使生气",
        "partOfSpeech": "v.",
        "example": "Example sentence for annoy."
    },
    {
        "word": "asset",
        "phonetic": "/ˈæset/",
        "definition": "资产；有用的人或物",
        "partOfSpeech": "n.",
        "example": "Example sentence for asset."
    },
    {
        "word": "evident",
        "phonetic": "/ˈevɪdənt/",
        "definition": "明显的；显然的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for evident."
    },
    {
        "word": "evidence",
        "phonetic": "/ˈevɪdəns/",
        "definition": "证据；证明",
        "partOfSpeech": "n.",
        "example": "Example sentence for evidence."
    },
    {
        "word": "visible",
        "phonetic": "/ˈvɪzəbl/",
        "definition": "可见的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for visible."
    },
    {
        "word": "invisible",
        "phonetic": "/ɪnˈvɪzəbl/",
        "definition": "看不见的；无形的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for invisible."
    },
    {
        "word": "vision",
        "phonetic": "/ˈvɪʒn/",
        "definition": "视力；视野",
        "partOfSpeech": "n.",
        "example": "Example sentence for vision."
    },
    {
        "word": "devise",
        "phonetic": "/dɪˈvaɪz/",
        "definition": "发明；设计；想出",
        "partOfSpeech": "v.",
        "example": "Example sentence for devise."
    },
    {
        "word": "revise",
        "phonetic": "/rɪˈvaɪz/",
        "definition": "修订；修改；复习；校订",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for revise."
    },
    {
        "word": "witness",
        "phonetic": "/ˈwɪtnəs/",
        "definition": "目击者；证人；目击",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for witness."
    },
    {
        "word": "summit",
        "phonetic": "/ˈsʌmɪt/",
        "definition": "最高点；首脑会议；峰会；顶峰",
        "partOfSpeech": "n.",
        "example": "Example sentence for summit."
    },
    {
        "word": "assume",
        "phonetic": "/əˈsjuːm/",
        "definition": "假定；承担；呈现",
        "partOfSpeech": "v.",
        "example": "Example sentence for assume."
    },
    {
        "word": "democracy",
        "phonetic": "/dɪˈmɒkrəsi/",
        "definition": "民主；民主政体",
        "partOfSpeech": "n.",
        "example": "Example sentence for democracy."
    },
    {
        "word": "democratic",
        "phonetic": "/ˌdeməˈkrætɪk/",
        "definition": "民主的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for democratic."
    },
    {
        "word": "ultimate",
        "phonetic": "/ˈʌltɪmət/",
        "definition": "最后的；最终的；终极的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for ultimate."
    },
    {
        "word": "disturb",
        "phonetic": "/dɪˈstɜːb/",
        "definition": "扰乱；打扰；妨碍；使不安",
        "partOfSpeech": "v.",
        "example": "Example sentence for disturb."
    },
    {
        "word": "frontier",
        "phonetic": "/ˈfrʌntɪə(r)/",
        "definition": "边境；边疆；边界",
        "partOfSpeech": "n.",
        "example": "Example sentence for frontier."
    },
    {
        "word": "confront",
        "phonetic": "/kənˈfrʌnt/",
        "definition": "面对；对抗",
        "partOfSpeech": "v.",
        "example": "Example sentence for confront."
    },
    {
        "word": "withdraw",
        "phonetic": "/wɪðˈdrɔː/",
        "definition": "撤回；退出；收回；提；取",
        "partOfSpeech": "v.",
        "example": "Example sentence for withdraw."
    },
    {
        "word": "withstand",
        "phonetic": "/wɪðˈstænd/",
        "definition": "承受；经受住",
        "partOfSpeech": "v.",
        "example": "Example sentence for withstand."
    },
    {
        "word": "evolution",
        "phonetic": "/ˌiːvəˈluːʃn/",
        "definition": "进化；演化；发展",
        "partOfSpeech": "n.",
        "example": "Example sentence for evolution."
    },
    {
        "word": "volume",
        "phonetic": "/ˈvɒljuːm/",
        "definition": "卷；册；量；体积；音量",
        "partOfSpeech": "n.",
        "example": "Example sentence for volume."
    },
    {
        "word": "revolution",
        "phonetic": "/ˌrevəˈluːʃn/",
        "definition": "革命；旋转",
        "partOfSpeech": "n.",
        "example": "Example sentence for revolution."
    },
    {
        "word": "circumstance",
        "phonetic": "/ˈsɜːkəmstæns/",
        "definition": "条件；环境；状况",
        "partOfSpeech": "n.",
        "example": "Example sentence for circumstance."
    },
    {
        "word": "opponent",
        "phonetic": "/əˈpəʊnənt/",
        "definition": "对手；反对者；竞争者",
        "partOfSpeech": "n.",
        "example": "Example sentence for opponent."
    },
    {
        "word": "oppose",
        "phonetic": "/əˈpəʊz/",
        "definition": "反对；反抗",
        "partOfSpeech": "v.",
        "example": "Example sentence for oppose."
    },
    {
        "word": "synthetic",
        "phonetic": "/sɪnˈθetɪk/",
        "definition": "综合的；合成的；人造的；合成物",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for synthetic."
    },
    {
        "word": "symptom",
        "phonetic": "/ˈsɪmptəm/",
        "definition": "症状；征兆",
        "partOfSpeech": "n.",
        "example": "Example sentence for symptom."
    },
    {
        "word": "resemble",
        "phonetic": "/rɪˈzembl/",
        "definition": "像；与...相似",
        "partOfSpeech": "v.",
        "example": "Example sentence for resemble."
    },
    {
        "word": "assemble",
        "phonetic": "/əˈsembl/",
        "definition": "集合；装配",
        "partOfSpeech": "v.",
        "example": "Example sentence for assemble."
    },
    {
        "word": "capacity",
        "phonetic": "/kəˈpæsəti/",
        "definition": "容量；能力",
        "partOfSpeech": "n.",
        "example": "Example sentence for capacity."
    },
    {
        "word": "static",
        "phonetic": "/ˈstætɪk/",
        "definition": "静止的；静态的；静电",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for static."
    },
    {
        "word": "status",
        "phonetic": "/ˈsteɪtəs/",
        "definition": "地位；身份；状况",
        "partOfSpeech": "n.",
        "example": "Example sentence for status."
    },
    {
        "word": "stadium",
        "phonetic": "/ˈsteɪdiəm/",
        "definition": "体育场；运动场",
        "partOfSpeech": "n.",
        "example": "Example sentence for stadium."
    },
    {
        "word": "statistic",
        "phonetic": "/stəˈtɪstɪk/",
        "definition": "统计数据；统计学（statistics）",
        "partOfSpeech": "n.",
        "example": "Example sentence for statistic."
    },
    {
        "word": "estate",
        "phonetic": "/ɪˈsteɪt/",
        "definition": "庄园；地产；财产；遗产",
        "partOfSpeech": "n.",
        "example": "Example sentence for estate."
    },
    {
        "word": "instance",
        "phonetic": "/ˈɪnstəns/",
        "definition": "例子；实例；事例",
        "partOfSpeech": "n.",
        "example": "Example sentence for instance."
    },
    {
        "word": "insist",
        "phonetic": "/ɪnˈsɪst/",
        "definition": "坚持；坚持要求",
        "partOfSpeech": "v.",
        "example": "Example sentence for insist."
    },
    {
        "word": "consist",
        "phonetic": "/kənˈsɪst/",
        "definition": "由...组成",
        "partOfSpeech": "v.",
        "example": "Example sentence for consist."
    },
    {
        "word": "resist",
        "phonetic": "/rɪˈzɪst/",
        "definition": "抵抗；反抗",
        "partOfSpeech": "v.",
        "example": "Example sentence for resist."
    },
    {
        "word": "resistance",
        "phonetic": "/rɪˈzɪstəns/",
        "definition": "反对；抵抗",
        "partOfSpeech": "n.",
        "example": "Example sentence for resistance."
    },
    {
        "word": "resistant",
        "phonetic": "/rɪˈzɪstənt/",
        "definition": "抵抗的；抗...的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for resistant."
    },
    {
        "word": "sightseeing",
        "phonetic": "/ˈsaɪtsiːɪŋ/",
        "definition": "观光；游览",
        "partOfSpeech": "n.",
        "example": "Example sentence for sightseeing."
    },
    {
        "word": "surrounding",
        "phonetic": "/səˈraʊndɪŋ/",
        "definition": "周围的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for surrounding."
    },
    {
        "word": "calculating",
        "phonetic": "/ˈkælkjuleɪtɪŋ/",
        "definition": "精明的；有心计的；精于计算的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for calculating."
    },
    {
        "word": "imposing",
        "phonetic": "/ɪmˈpəʊzɪŋ/",
        "definition": "令人印象深刻的；壮观的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for imposing."
    },
    {
        "word": "regarding",
        "phonetic": "/rɪˈgaːdɪŋ/",
        "definition": "关于",
        "partOfSpeech": "prep.",
        "example": "Example sentence for regarding."
    },
    {
        "word": "concerning",
        "phonetic": "/kənˈsɜːnɪŋ/",
        "definition": "关于；涉及",
        "partOfSpeech": "prep.",
        "example": "Example sentence for concerning."
    },
    {
        "word": "sophisticated",
        "phonetic": "/səˈfɪstɪkeɪtɪd/",
        "definition": "见多识广的；老练的；复杂巧妙的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for sophisticated."
    },
    {
        "word": "advanced",
        "phonetic": "/ədˈvaːnst/",
        "definition": "先进的；高等的；高级的；年老的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for advanced."
    },
    {
        "word": "steady",
        "phonetic": "/ˈstedi/",
        "definition": "稳定的；稳固的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for steady."
    },
    {
        "word": "sticky",
        "phonetic": "/ˈstɪki/",
        "definition": "黏性的；棘手的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for sticky."
    },
    {
        "word": "guilty",
        "phonetic": "/ˈgɪlti/",
        "definition": "羞愧的；内疚的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for guilty."
    },
    {
        "word": "greedy",
        "phonetic": "/ˈgriːdi/",
        "definition": "贪婪的；贪吃的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for greedy."
    },
    {
        "word": "rational",
        "phonetic": "/ˈræʃnəl/",
        "definition": "合理的；理性的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for rational."
    },
    {
        "word": "irrational",
        "phonetic": "/ɪˈræʃnəl/",
        "definition": "不合理的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for irrational."
    },
    {
        "word": "faulty",
        "phonetic": "/ˈfɔːlti/",
        "definition": "有错误的；有缺陷的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for faulty."
    },
    {
        "word": "slippery",
        "phonetic": "/ˈslɪpəri/",
        "definition": "滑的；油滑的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for slippery."
    },
    {
        "word": "dictate",
        "phonetic": "/dɪkˈteɪt/",
        "definition": "口述；命令；使听写；命令；规定",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for dictate."
    },
    {
        "word": "dictation",
        "phonetic": "/dɪkˈteɪʃn/",
        "definition": "听写；口述",
        "partOfSpeech": "n.",
        "example": "Example sentence for dictation."
    },
    {
        "word": "predict",
        "phonetic": "/prɪˈdɪkt/",
        "definition": "预测；预言",
        "partOfSpeech": "v.",
        "example": "Example sentence for predict."
    },
    {
        "word": "initiate",
        "phonetic": "/ɪˈnɪʃiət/",
        "definition": "开始；发起",
        "partOfSpeech": "v.",
        "example": "Example sentence for initiate."
    },
    {
        "word": "initial",
        "phonetic": "/ɪˈnɪʃl/",
        "definition": "最初的；开始的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for initial."
    },
    {
        "word": "initiative",
        "phonetic": "/ɪˈnɪʃətɪv/",
        "definition": "倡议；自发性；主动性",
        "partOfSpeech": "n.",
        "example": "Example sentence for initiative."
    },
    {
        "word": "ambition",
        "phonetic": "/æmˈbɪʃn/",
        "definition": "雄心；抱负",
        "partOfSpeech": "n.",
        "example": "Example sentence for ambition."
    },
    {
        "word": "veteran",
        "phonetic": "/ˈvetərən/",
        "definition": "老兵；老手",
        "partOfSpeech": "n.",
        "example": "Example sentence for veteran."
    },
    {
        "word": "fate",
        "phonetic": "/feɪt/",
        "definition": "命运",
        "partOfSpeech": "n.",
        "example": "Example sentence for fate."
    },
    {
        "word": "fatal",
        "phonetic": "/ˈfeɪtl/",
        "definition": "致命的；灾难性的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for fatal."
    },
    {
        "word": "flame",
        "phonetic": "/fleɪm/",
        "definition": "火焰；热情；燃烧；发怒",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for flame."
    },
    {
        "word": "phenomenon",
        "phonetic": "/fəˈnɒmɪnən/",
        "definition": "（复数phenomena）现象",
        "partOfSpeech": "n.",
        "example": "Example sentence for phenomenon."
    },
    {
        "word": "foundation",
        "phonetic": "/faʊnˈdeɪʃn/",
        "definition": "基础；地基；基金会",
        "partOfSpeech": "n.",
        "example": "Example sentence for foundation."
    },
    {
        "word": "fund",
        "phonetic": "/fʌnd/",
        "definition": "基金；资金",
        "partOfSpeech": "n.",
        "example": "Example sentence for fund."
    },
    {
        "word": "fundamental",
        "phonetic": "/ˌfʌndəˈmentl/",
        "definition": "基础的；基本的；根本的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for fundamental."
    },
    {
        "word": "alternative",
        "phonetic": "/ɔːlˈtɜːnətɪv/",
        "definition": "供选择的；可替代的；可供选择的事物",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for alternative."
    },
    {
        "word": "underline",
        "phonetic": "/ˌʌndəˈlaɪn/",
        "definition": "强调；在...下划线",
        "partOfSpeech": "v.",
        "example": "Example sentence for underline."
    },
    {
        "word": "undergo",
        "phonetic": "/ˌʌndəˈgəʊ/",
        "definition": "经历；遭受",
        "partOfSpeech": "v.",
        "example": "Example sentence for undergo."
    },
    {
        "word": "undertake",
        "phonetic": "/ˌʌndəˈteɪk/",
        "definition": "承担；从事；承诺",
        "partOfSpeech": "v.",
        "example": "Example sentence for undertake."
    },
    {
        "word": "jury",
        "phonetic": "/ˈdʒʊəri/",
        "definition": "陪审团；评委会",
        "partOfSpeech": "n.",
        "example": "Example sentence for jury."
    },
    {
        "word": "injure",
        "phonetic": "/ˈɪndʒə(r)/",
        "definition": "伤害；损害；损伤",
        "partOfSpeech": "v.",
        "example": "Example sentence for injure."
    },
    {
        "word": "injury",
        "phonetic": "/ˈɪndʒəri/",
        "definition": "伤害；损伤",
        "partOfSpeech": "n.",
        "example": "Example sentence for injury."
    },
    {
        "word": "rigid",
        "phonetic": "/ˈrɪdʒɪd/",
        "definition": "严格的；僵硬的；刚硬的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for rigid."
    },
    {
        "word": "valid",
        "phonetic": "/ˈvælɪd/",
        "definition": "有效的；正当的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for valid."
    },
    {
        "word": "acid",
        "phonetic": "/ˈæsɪd/",
        "definition": "酸的；酸性的；酸",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for acid."
    },
    {
        "word": "splendid",
        "phonetic": "/ˈsplendɪd/",
        "definition": "辉煌的；极佳的；壮丽的；豪华的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for splendid."
    },
    {
        "word": "compatible",
        "phonetic": "/kəmˈpætəbl/",
        "definition": "兼容的；和睦共处的；志趣相投的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for compatible."
    },
    {
        "word": "neutral",
        "phonetic": "/ˈnjuːtrəl/",
        "definition": "中立的；中性的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for neutral."
    },
    {
        "word": "conventional",
        "phonetic": "/kənˈvenʃənl/",
        "definition": "传统的；依照惯例的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for conventional."
    },
    {
        "word": "typical",
        "phonetic": "/ˈtɪpɪkl/",
        "definition": "典型的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for typical."
    },
    {
        "word": "arrival",
        "phonetic": "/əˈraɪvl/",
        "definition": "抵达；到达",
        "partOfSpeech": "n.",
        "example": "Example sentence for arrival."
    },
    {
        "word": "proof",
        "phonetic": "/pruːf/",
        "definition": "证明；证据；防...的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for proof."
    },
    {
        "word": "waterproof",
        "phonetic": "/ˈwɔːtəpruːf/",
        "definition": "防水的；防水衣物；雨衣；使防水",
        "partOfSpeech": "adj./n./v.",
        "example": "Example sentence for waterproof."
    },
    {
        "word": "reputation",
        "phonetic": "/ˌrepjuˈteɪʃn/",
        "definition": "名誉；名声",
        "partOfSpeech": "n.",
        "example": "Example sentence for reputation."
    },
    {
        "word": "resolution",
        "phonetic": "/ˌrezəˈluːʃn/",
        "definition": "决议；决心；解决",
        "partOfSpeech": "n.",
        "example": "Example sentence for resolution."
    },
    {
        "word": "resolve",
        "phonetic": "/rɪˈzɒlv/",
        "definition": "解决；决心",
        "partOfSpeech": "v.",
        "example": "Example sentence for resolve."
    },
    {
        "word": "temptation",
        "phonetic": "/tempˈteɪʃn/",
        "definition": "诱惑；引诱",
        "partOfSpeech": "n.",
        "example": "Example sentence for temptation."
    },
    {
        "word": "vocation",
        "phonetic": "/vəʊˈkeɪʃn/",
        "definition": "职业；工作；使命感",
        "partOfSpeech": "n.",
        "example": "Example sentence for vocation."
    },
    {
        "word": "cooperation",
        "phonetic": "/kəʊˌɒpəˈreɪʃn/",
        "definition": "合作；协助",
        "partOfSpeech": "n.",
        "example": "Example sentence for cooperation."
    },
    {
        "word": "frustration",
        "phonetic": "/frʌˈstreɪʃn/",
        "definition": "挫败；沮丧",
        "partOfSpeech": "n.",
        "example": "Example sentence for frustration."
    },
    {
        "word": "pension",
        "phonetic": "/ˈpenʃn/",
        "definition": "养老金；退休金；补助金；发给...养老金",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for pension."
    },
    {
        "word": "invade",
        "phonetic": "/ɪnˈveɪd/",
        "definition": "入侵；侵略",
        "partOfSpeech": "v.",
        "example": "Example sentence for invade."
    },
    {
        "word": "invasion",
        "phonetic": "/ɪnˈveɪʒn/",
        "definition": "入侵；侵略",
        "partOfSpeech": "n.",
        "example": "Example sentence for invasion."
    },
    {
        "word": "institution",
        "phonetic": "/ˌɪnstɪˈtjuːʃn/",
        "definition": "机构；制度；习俗",
        "partOfSpeech": "n.",
        "example": "Example sentence for institution."
    },
    {
        "word": "cohesion",
        "phonetic": "/kəʊˈhiːʒn/",
        "definition": "结合；凝聚性；内聚力",
        "partOfSpeech": "n.",
        "example": "Example sentence for cohesion."
    },
    {
        "word": "conjunction",
        "phonetic": "/kənˈdʒʌŋkʃn/",
        "definition": "连词；结合",
        "partOfSpeech": "n.",
        "example": "Example sentence for conjunction."
    },
    {
        "word": "convention",
        "phonetic": "/kənˈvenʃn/",
        "definition": "习俗；惯例；大会；公约",
        "partOfSpeech": "n.",
        "example": "Example sentence for convention."
    },
    {
        "word": "constitution",
        "phonetic": "/ˌkɒnstɪˈtjuːʃn/",
        "definition": "宪法；章程；体质；构造",
        "partOfSpeech": "n.",
        "example": "Example sentence for constitution."
    },
    {
        "word": "consumption",
        "phonetic": "/kənˈsʌmpʃn/",
        "definition": "消耗；消费",
        "partOfSpeech": "n.",
        "example": "Example sentence for consumption."
    },
    {
        "word": "combination",
        "phonetic": "/ˌkɒmbɪˈneɪʃn/",
        "definition": "组合；联合",
        "partOfSpeech": "n.",
        "example": "Example sentence for combination."
    },
    {
        "word": "submit",
        "phonetic": "/səbˈmɪt/",
        "definition": "呈递；提交；服从",
        "partOfSpeech": "v.",
        "example": "Example sentence for submit."
    },
    {
        "word": "substantial",
        "phonetic": "/səbˈstænʃl/",
        "definition": "大量的；牢固的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for substantial."
    },
    {
        "word": "substitute",
        "phonetic": "/ˈsʌbstɪtjuːt/",
        "definition": "代替者；替代品；用...代替；替代性的",
        "partOfSpeech": "n./v./adj.",
        "example": "Example sentence for substitute."
    },
    {
        "word": "substance",
        "phonetic": "/ˈsʌbstəns/",
        "definition": "物质；实质",
        "partOfSpeech": "n.",
        "example": "Example sentence for substance."
    },
    {
        "word": "subject",
        "phonetic": "/səbˈdʒekt/",
        "definition": "主题；学科；实验对象；可能受...的影响；使臣服；使遭受",
        "partOfSpeech": "n./adj./v.",
        "example": "Example sentence for subject."
    },
    {
        "word": "lessen",
        "phonetic": "/ˈlesn/",
        "definition": "减少；减轻",
        "partOfSpeech": "v.",
        "example": "Example sentence for lessen."
    },
    {
        "word": "strengthen",
        "phonetic": "/ˈstreŋθn/",
        "definition": "加强；增强",
        "partOfSpeech": "v.",
        "example": "Example sentence for strengthen."
    },
    {
        "word": "broaden",
        "phonetic": "/ˈbrɔːdn/",
        "definition": "（使）变宽；（使）扩大",
        "partOfSpeech": "v.",
        "example": "Example sentence for broaden."
    },
    {
        "word": "maiden",
        "phonetic": "/ˈmeɪdn/",
        "definition": "少女；首次的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for maiden."
    },
    {
        "word": "submarine",
        "phonetic": "/ˌsʌbməˈriːn/",
        "definition": "水下的；海底的；潜水艇",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for submarine."
    },
    {
        "word": "submerge",
        "phonetic": "/səbˈmɜːdʒ/",
        "definition": "淹没；潜入水中",
        "partOfSpeech": "v.",
        "example": "Example sentence for submerge."
    },
    {
        "word": "conquer",
        "phonetic": "/ˈkɒŋkə(r)/",
        "definition": "征服；克服",
        "partOfSpeech": "v.",
        "example": "Example sentence for conquer."
    },
    {
        "word": "conquest",
        "phonetic": "/ˈkɒŋkwest/",
        "definition": "征服；克服",
        "partOfSpeech": "n.",
        "example": "Example sentence for conquest."
    },
    {
        "word": "threaten",
        "phonetic": "/ˈθretn/",
        "definition": "威胁；恐吓",
        "partOfSpeech": "v.",
        "example": "Example sentence for threaten."
    },
    {
        "word": "fasten",
        "phonetic": "/ˈfaːsn/",
        "definition": "系牢；扎牢",
        "partOfSpeech": "v.",
        "example": "Example sentence for fasten."
    },
    {
        "word": "enquire",
        "phonetic": "/ɪnˈkwaɪə(r)/",
        "definition": "（亦作inquire）询问；打听；调查",
        "partOfSpeech": "v.",
        "example": "Example sentence for enquire."
    },
    {
        "word": "enquiry",
        "phonetic": "/ɪnˈkwaɪəri/",
        "definition": "（亦作inquiry）询问；调查；探索",
        "partOfSpeech": "n.",
        "example": "Example sentence for enquiry."
    },
    {
        "word": "essence",
        "phonetic": "/ˈesns/",
        "definition": "本质；实质；精髓",
        "partOfSpeech": "n.",
        "example": "Example sentence for essence."
    },
    {
        "word": "essential",
        "phonetic": "/ɪˈsenʃl/",
        "definition": "基本的；必要的；极其重要的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for essential."
    },
    {
        "word": "permanent",
        "phonetic": "/ˈpɜːmənənt/",
        "definition": "永久的；长久的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for permanent."
    },
    {
        "word": "persist",
        "phonetic": "/pəˈsɪst/",
        "definition": "坚持；执意",
        "partOfSpeech": "v.",
        "example": "Example sentence for persist."
    },
    {
        "word": "persuade",
        "phonetic": "/pəˈsweɪd/",
        "definition": "劝说；说服",
        "partOfSpeech": "v.",
        "example": "Example sentence for persuade."
    },
    {
        "word": "persevere",
        "phonetic": "/ˌpɜːsəˈvɪə(r)/",
        "definition": "坚持",
        "partOfSpeech": "v.",
        "example": "Example sentence for persevere."
    },
    {
        "word": "perseverance",
        "phonetic": "/ˌpɜːsəˈvɪərəns/",
        "definition": "毅力；韧性",
        "partOfSpeech": "n.",
        "example": "Example sentence for perseverance."
    },
    {
        "word": "preserve",
        "phonetic": "/prɪˈzɜːv/",
        "definition": "保护；维持；保存",
        "partOfSpeech": "v.",
        "example": "Example sentence for preserve."
    },
    {
        "word": "reserve",
        "phonetic": "/rɪˈzɜːv/",
        "definition": "预定；保留",
        "partOfSpeech": "v.",
        "example": "Example sentence for reserve."
    },
    {
        "word": "deserve",
        "phonetic": "/dɪˈzɜːv/",
        "definition": "值得；应受",
        "partOfSpeech": "v.",
        "example": "Example sentence for deserve."
    },
    {
        "word": "observe",
        "phonetic": "/əbˈzɜːv/",
        "definition": "观察；看到",
        "partOfSpeech": "v.",
        "example": "Example sentence for observe."
    },
    {
        "word": "conserve",
        "phonetic": "/kənˈsɜːv/",
        "definition": "节约；保护",
        "partOfSpeech": "v.",
        "example": "Example sentence for conserve."
    },
    {
        "word": "conservative",
        "phonetic": "/kənˈsɜːvətɪv/",
        "definition": "保守的；保守的人；保守党",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for conservative."
    },
    {
        "word": "mislead",
        "phonetic": "/ˌmɪsˈliːd/",
        "definition": "误导",
        "partOfSpeech": "v.",
        "example": "Example sentence for mislead."
    },
    {
        "word": "criticize",
        "phonetic": "/ˈkrɪtɪsaɪz/",
        "definition": "批评；指责；评论",
        "partOfSpeech": "v.",
        "example": "Example sentence for criticize."
    },
    {
        "word": "criticism",
        "phonetic": "/ˈkrɪtɪsɪzəm/",
        "definition": "批评；评论",
        "partOfSpeech": "n.",
        "example": "Example sentence for criticism."
    },
    {
        "word": "critical",
        "phonetic": "/ˈkrɪtɪkl/",
        "definition": "批判的；极其重要的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for critical."
    },
    {
        "word": "crisis",
        "phonetic": "/ˈkraɪsɪs/",
        "definition": "（复数crises）危机；危难时刻",
        "partOfSpeech": "n.",
        "example": "Example sentence for crisis."
    },
    {
        "word": "criterion",
        "phonetic": "/kraɪˈtɪəriən/",
        "definition": "（复数criteria）标准",
        "partOfSpeech": "n.",
        "example": "Example sentence for criterion."
    },
    {
        "word": "casual",
        "phonetic": "/ˈkæʒuəl/",
        "definition": "漫不经心的；非正式的；偶然的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for casual."
    },
    {
        "word": "indifferent",
        "phonetic": "/ɪnˈdɪfrənt/",
        "definition": "漠不关心的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for indifferent."
    },
    {
        "word": "dissolve",
        "phonetic": "/dɪˈzɒlv/",
        "definition": "使溶解；解除；消除",
        "partOfSpeech": "v.",
        "example": "Example sentence for dissolve."
    },
    {
        "word": "awesome",
        "phonetic": "/ˈɔːsəm/",
        "definition": "令人惊叹的；很好的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for awesome."
    },
    {
        "word": "modest",
        "phonetic": "/ˈmɒdɪst/",
        "definition": "谦虚的；适中的；朴素的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for modest."
    },
    {
        "word": "moderate",
        "phonetic": "/ˈmɒdərət/",
        "definition": "适中的；温和的；缓和",
        "partOfSpeech": "adj./v.",
        "example": "Example sentence for moderate."
    },
    {
        "word": "commodity",
        "phonetic": "/kəˈmɒdəti/",
        "definition": "商品；有用之物",
        "partOfSpeech": "n.",
        "example": "Example sentence for commodity."
    },
    {
        "word": "accommodate",
        "phonetic": "/əˈkɒmədeɪt/",
        "definition": "提供住宿；容纳",
        "partOfSpeech": "v.",
        "example": "Example sentence for accommodate."
    },
    {
        "word": "accommodation",
        "phonetic": "/əˌkɒməˈdeɪʃn/",
        "definition": "住处；住宿",
        "partOfSpeech": "n.",
        "example": "Example sentence for accommodation."
    },
    {
        "word": "miracle",
        "phonetic": "/ˈmɪrəkl/",
        "definition": "奇迹",
        "partOfSpeech": "n.",
        "example": "Example sentence for miracle."
    },
    {
        "word": "marvel",
        "phonetic": "/ˈmaːvl/",
        "definition": "奇迹；感到惊奇",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for marvel."
    },
    {
        "word": "marvelous",
        "phonetic": "/ˈmaːvələs/",
        "definition": "不可思议的；令人惊异的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for marvelous."
    },
    {
        "word": "sew",
        "phonetic": "/səʊ/",
        "definition": "缝制；缝纫",
        "partOfSpeech": "v.",
        "example": "Example sentence for sew."
    },
    {
        "word": "pilot",
        "phonetic": "/ˈpaɪlət/",
        "definition": "飞行员；驾驶；试验性的；试点的",
        "partOfSpeech": "n./v./adj.",
        "example": "Example sentence for pilot."
    },
    {
        "word": "label",
        "phonetic": "/ˈleɪbl/",
        "definition": "标签；标记；贴标签于...",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for label."
    },
    {
        "word": "blend",
        "phonetic": "/blend/",
        "definition": "混合；融合；混合体",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for blend."
    },
    {
        "word": "pitch",
        "phonetic": "/pɪtʃ/",
        "definition": "球场；音调；投；掷",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for pitch."
    },
    {
        "word": "tame",
        "phonetic": "/teɪm/",
        "definition": "驯服的；温顺的；驯化；驯服",
        "partOfSpeech": "adj./v.",
        "example": "Example sentence for tame."
    },
    {
        "word": "pray",
        "phonetic": "/preɪ/",
        "definition": "祷告；祈祷",
        "partOfSpeech": "v.",
        "example": "Example sentence for pray."
    },
    {
        "word": "claim",
        "phonetic": "/kleɪm/",
        "definition": "宣称；声称；索取",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for claim."
    },
    {
        "word": "digest",
        "phonetic": "/daɪˈdʒest/",
        "definition": "消化；领会；摘要；文摘",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for digest."
    },
    {
        "word": "loan",
        "phonetic": "/ləʊn/",
        "definition": "贷款；借出；借出",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for loan."
    },
    {
        "word": "slender",
        "phonetic": "/ˈslendə(r)/",
        "definition": "纤细的；苗条的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for slender."
    },
    {
        "word": "grave",
        "phonetic": "/greɪv/",
        "definition": "坟墓；严重的；严肃的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for grave."
    },
    {
        "word": "grand",
        "phonetic": "/grænd/",
        "definition": "宏伟的；壮丽的；总结的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for grand."
    },
    {
        "word": "chief",
        "phonetic": "/tʃiːf/",
        "definition": "主要的；首席的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for chief."
    },
    {
        "word": "former",
        "phonetic": "/ˈfɔːmə(r)/",
        "definition": "以前的；模型",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for former."
    },
    {
        "word": "latter",
        "phonetic": "/ˈlætə(r)/",
        "definition": "后者的；后面的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for latter."
    },
    {
        "word": "shift",
        "phonetic": "/ʃɪft/",
        "definition": "移动；改变",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for shift."
    },
    {
        "word": "ceremony",
        "phonetic": "/ˈserəməni/",
        "definition": "典礼；仪式",
        "partOfSpeech": "n.",
        "example": "Example sentence for ceremony."
    },
    {
        "word": "patch",
        "phonetic": "/pætʃ/",
        "definition": "补丁；眼罩；小片；修补；缝补",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for patch."
    },
    {
        "word": "steer",
        "phonetic": "/stɪə(r)/",
        "definition": "驾驶；行驶；引导；控制",
        "partOfSpeech": "v.",
        "example": "Example sentence for steer."
    },
    {
        "word": "damp",
        "phonetic": "/dæmp/",
        "definition": "潮湿的；微湿的；潮湿；湿气",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for damp."
    },
    {
        "word": "creep",
        "phonetic": "/kriːp/",
        "definition": "爬行；匍匐；蔓延",
        "partOfSpeech": "v.",
        "example": "Example sentence for creep."
    },
    {
        "word": "scratch",
        "phonetic": "/skrætʃ/",
        "definition": "搔；抓；划伤",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for scratch."
    },
    {
        "word": "seal",
        "phonetic": "/siːl/",
        "definition": "密封；印章；海豹；密封",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for seal."
    },
    {
        "word": "rent",
        "phonetic": "/rent/",
        "definition": "租用；租金",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for rent."
    },
    {
        "word": "stir",
        "phonetic": "/stɜː(r)/",
        "definition": "搅拌；搅和；震动",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for stir."
    },
    {
        "word": "blank",
        "phonetic": "/blæŋk/",
        "definition": "空白的；空白",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for blank."
    },
    {
        "word": "whisper",
        "phonetic": "/ˈwɪspə(r)/",
        "definition": "耳语；谣传；耳语；低语",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for whisper."
    },
    {
        "word": "spill",
        "phonetic": "/spɪl/",
        "definition": "（使）溢出；蜂拥而出；溢出（量）",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for spill."
    },
    {
        "word": "float",
        "phonetic": "/fləʊt/",
        "definition": "浮动；漂浮",
        "partOfSpeech": "v.",
        "example": "Example sentence for float."
    },
    {
        "word": "plunge",
        "phonetic": "/plʌndʒ/",
        "definition": "暴跌；骤降；暴跌；猛降",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for plunge."
    },
    {
        "word": "glimpse",
        "phonetic": "/glɪmps/",
        "definition": "瞥见；一瞥",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for glimpse."
    },
    {
        "word": "pack",
        "phonetic": "/pæk/",
        "definition": "包装；（把...）打包；包裹；捆；小盒；一伙",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for pack."
    },
    {
        "word": "court",
        "phonetic": "/kɔːt/",
        "definition": "法院；法庭；球场；宫廷",
        "partOfSpeech": "n.",
        "example": "Example sentence for court."
    },
    {
        "word": "pierce",
        "phonetic": "/pɪəs/",
        "definition": "刺穿；穿透",
        "partOfSpeech": "v.",
        "example": "Example sentence for pierce."
    },
    {
        "word": "thorough",
        "phonetic": "/ˈθʌrə/",
        "definition": "彻底的；全面的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for thorough."
    },
    {
        "word": "trial",
        "phonetic": "/ˈtraɪəl/",
        "definition": "审讯；试验；考验",
        "partOfSpeech": "n.",
        "example": "Example sentence for trial."
    },
    {
        "word": "trail",
        "phonetic": "/treɪl/",
        "definition": "痕迹；小径；跟踪；拖；拉",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for trail."
    },
    {
        "word": "recognize",
        "phonetic": "/ˈrekəgnaɪz/",
        "definition": "识别出；承认",
        "partOfSpeech": "v.",
        "example": "Example sentence for recognize."
    },
    {
        "word": "recognition",
        "phonetic": "/ˌrekəgˈnɪʃn/",
        "definition": "认出；承认",
        "partOfSpeech": "n.",
        "example": "Example sentence for recognition."
    },
    {
        "word": "loyal",
        "phonetic": "/ˈlɔɪəl/",
        "definition": "忠诚的；忠贞的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for loyal."
    },
    {
        "word": "loyalty",
        "phonetic": "/ˈlɔɪəlti/",
        "definition": "忠诚；忠实",
        "partOfSpeech": "n.",
        "example": "Example sentence for loyalty."
    },
    {
        "word": "dizzy",
        "phonetic": "/ˈdɪzi/",
        "definition": "头晕目眩的；眩晕的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for dizzy."
    },
    {
        "word": "crash",
        "phonetic": "/kræʃ/",
        "definition": "碰撞；撞击",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for crash."
    },
    {
        "word": "sincere",
        "phonetic": "/sɪnˈsɪə(r)/",
        "definition": "真诚的；诚挚的；诚实的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for sincere."
    },
    {
        "word": "sincerely",
        "phonetic": "/sɪnˈsɪəli/",
        "definition": "真诚地；诚实地",
        "partOfSpeech": "adv.",
        "example": "Example sentence for sincerely."
    },
    {
        "word": "famine",
        "phonetic": "/ˈfæmɪn/",
        "definition": "饥荒",
        "partOfSpeech": "n.",
        "example": "Example sentence for famine."
    },
    {
        "word": "choke",
        "phonetic": "/tʃəʊk/",
        "definition": "窒息；阻塞",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for choke."
    },
    {
        "word": "mineral",
        "phonetic": "/ˈmɪnərəl/",
        "definition": "矿物；矿物质",
        "partOfSpeech": "n.",
        "example": "Example sentence for mineral."
    },
    {
        "word": "favor",
        "phonetic": "/ˈfeɪvə/",
        "definition": "赞同；喜爱；有利于",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for favor."
    },
    {
        "word": "echo",
        "phonetic": "/ˈekəʊ/",
        "definition": "回声；反响；发出回声",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for echo."
    },
    {
        "word": "stretch",
        "phonetic": "/stretʃ/",
        "definition": "伸展；张开；延伸",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for stretch."
    },
    {
        "word": "glance",
        "phonetic": "/glaːns/",
        "definition": "一瞥；瞥一眼；浏览",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for glance."
    },
    {
        "word": "grant",
        "phonetic": "/graːnt/",
        "definition": "授予；允许；承认；拨款；补助金",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for grant."
    },
    {
        "word": "pattern",
        "phonetic": "/ˈpætn/",
        "definition": "模式；方式；范例；图案",
        "partOfSpeech": "n.",
        "example": "Example sentence for pattern."
    },
    {
        "word": "poem",
        "phonetic": "/ˈpəʊɪm/",
        "definition": "诗",
        "partOfSpeech": "n.",
        "example": "Example sentence for poem."
    },
    {
        "word": "poetry",
        "phonetic": "/ˈpəʊətri/",
        "definition": "诗集；诗歌",
        "partOfSpeech": "n.",
        "example": "Example sentence for poetry."
    },
    {
        "word": "poet",
        "phonetic": "/ˈpəʊɪt/",
        "definition": "诗人",
        "partOfSpeech": "n.",
        "example": "Example sentence for poet."
    },
    {
        "word": "nuisance",
        "phonetic": "/ˈnjuːsns/",
        "definition": "讨厌的人或行为；麻烦事",
        "partOfSpeech": "n.",
        "example": "Example sentence for nuisance."
    },
    {
        "word": "fancy",
        "phonetic": "/ˈfænsi/",
        "definition": "幻想；想象力；喜欢；爱好；想要；认为",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for fancy."
    },
    {
        "word": "layout",
        "phonetic": "/ˈleɪaʊt/",
        "definition": "布局；安排",
        "partOfSpeech": "n.",
        "example": "Example sentence for layout."
    },
    {
        "word": "debt",
        "phonetic": "/det/",
        "definition": "债务；欠款",
        "partOfSpeech": "n.",
        "example": "Example sentence for debt."
    },
    {
        "word": "shiver",
        "phonetic": "/ˈʃɪvə(r)/",
        "definition": "颤抖；哆嗦",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for shiver."
    },
    {
        "word": "brief",
        "phonetic": "/briːf/",
        "definition": "简短的；简洁的；短暂的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for brief."
    },
    {
        "word": "entry",
        "phonetic": "/ˈentri/",
        "definition": "入口；登记；进入",
        "partOfSpeech": "n.",
        "example": "Example sentence for entry."
    },
    {
        "word": "organ",
        "phonetic": "/ˈɔːgən/",
        "definition": "器官；机构；管风琴",
        "partOfSpeech": "n.",
        "example": "Example sentence for organ."
    },
    {
        "word": "organic",
        "phonetic": "/ɔːˈgænɪk/",
        "definition": "有机的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for organic."
    },
    {
        "word": "board",
        "phonetic": "/bɔːd/",
        "definition": "板；董事会；伙食；膳食；登上（船、车、飞机）；寄宿",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for board."
    },
    {
        "word": "switch",
        "phonetic": "/swɪtʃ/",
        "definition": "开关；电闸；转变；转变；改变；转换",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for switch."
    },
    {
        "word": "formula",
        "phonetic": "/ˈfɔːmjələ/",
        "definition": "公式；方程式；配方",
        "partOfSpeech": "n.",
        "example": "Example sentence for formula."
    },
    {
        "word": "world-wide",
        "phonetic": "/wɜːld waɪd/",
        "definition": "遍及全世界的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for world-wide."
    },
    {
        "word": "queue",
        "phonetic": "/kjuː/",
        "definition": "队列；排队；排队等候",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for queue."
    },
    {
        "word": "neglect",
        "phonetic": "/nɪˈglekt/",
        "definition": "忽略；忽视",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for neglect."
    },
    {
        "word": "string",
        "phonetic": "/strɪŋ/",
        "definition": "线；绳；一串；系；悬挂",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for string."
    },
    {
        "word": "fuel",
        "phonetic": "/ˈfjuːəl/",
        "definition": "燃料；（给...）提供燃料；加油；加剧",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for fuel."
    },
    {
        "word": "steel",
        "phonetic": "/stiːl/",
        "definition": "钢铁；钢；钢制的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for steel."
    },
    {
        "word": "melt",
        "phonetic": "/melt/",
        "definition": "使融化；使熔化",
        "partOfSpeech": "v.",
        "example": "Example sentence for melt."
    },
    {
        "word": "cope",
        "phonetic": "/kəʊp/",
        "definition": "应付",
        "partOfSpeech": "v.",
        "example": "Example sentence for cope."
    },
    {
        "word": "keen",
        "phonetic": "/kiːn/",
        "definition": "热衷的；强烈的；敏锐的；锋利的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for keen."
    },
    {
        "word": "tidy",
        "phonetic": "/ˈtaɪdi/",
        "definition": "整洁的；整齐的；整理；使整齐",
        "partOfSpeech": "adj./v.",
        "example": "Example sentence for tidy."
    },
    {
        "word": "balance",
        "phonetic": "/ˈbæləns/",
        "definition": "平衡；余额；保持平衡",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for balance."
    },
    {
        "word": "utter",
        "phonetic": "/ˈʌtə(r)/",
        "definition": "完全的；彻底的；说出；讲",
        "partOfSpeech": "adj./v.",
        "example": "Example sentence for utter."
    },
    {
        "word": "vast",
        "phonetic": "/vaːst/",
        "definition": "巨大的；大量的；巨额的；广阔的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for vast."
    },
    {
        "word": "era",
        "phonetic": "/ˈɪərə/",
        "definition": "时代；年代；纪元",
        "partOfSpeech": "n.",
        "example": "Example sentence for era."
    },
    {
        "word": "scatter",
        "phonetic": "/ˈskætə(r)/",
        "definition": "撒播；撒；驱散；散落",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for scatter."
    },
    {
        "word": "tense",
        "phonetic": "/tens/",
        "definition": "紧张的；绷紧的；拉紧；时态",
        "partOfSpeech": "adj./v./n.",
        "example": "Example sentence for tense."
    },
    {
        "word": "tension",
        "phonetic": "/ˈtenʃn/",
        "definition": "紧张；拉紧；张力",
        "partOfSpeech": "n.",
        "example": "Example sentence for tension."
    },
    {
        "word": "intense",
        "phonetic": "/ɪnˈtens/",
        "definition": "强烈的；激烈的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for intense."
    },
    {
        "word": "intensive",
        "phonetic": "/ɪnˈtensɪv/",
        "definition": "加强的；集中的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for intensive."
    },
    {
        "word": "craft",
        "phonetic": "/kraːft/",
        "definition": "工艺；手艺；飞行器",
        "partOfSpeech": "n.",
        "example": "Example sentence for craft."
    },
    {
        "word": "spur",
        "phonetic": "/spɜː(r)/",
        "definition": "刺激；鼓舞",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for spur."
    },
    {
        "word": "swear",
        "phonetic": "/sweə(r)/",
        "definition": "发誓；宣誓；咒骂；说脏话",
        "partOfSpeech": "v.",
        "example": "Example sentence for swear."
    },
    {
        "word": "dash",
        "phonetic": "/dæʃ/",
        "definition": "猛冲；使...破灭；破折号；少量",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for dash."
    },
    {
        "word": "harsh",
        "phonetic": "/haːʃ/",
        "definition": "严厉的；恶劣的；粗糙的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for harsh."
    },
    {
        "word": "hollow",
        "phonetic": "/ˈhɒləʊ/",
        "definition": "空的；空心的；凹陷的；虚伪的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for hollow."
    },
    {
        "word": "raw",
        "phonetic": "/rɔː/",
        "definition": "生的；未加工的；原始的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for raw."
    },
    {
        "word": "strategy",
        "phonetic": "/ˈstrætədʒi/",
        "definition": "战略；策略",
        "partOfSpeech": "n.",
        "example": "Example sentence for strategy."
    },
    {
        "word": "coarse",
        "phonetic": "/kɔːs/",
        "definition": "粗的；粗糙的；粗俗的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for coarse."
    },
    {
        "word": "deficit",
        "phonetic": "/ˈdefɪsɪt/",
        "definition": "赤字",
        "partOfSpeech": "n.",
        "example": "Example sentence for deficit."
    },
    {
        "word": "soak",
        "phonetic": "/səʊk/",
        "definition": "浸泡",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for soak."
    },
    {
        "word": "dump",
        "phonetic": "/dʌmp/",
        "definition": "垃圾场；倾倒；倾销",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for dump."
    },
    {
        "word": "facilitate",
        "phonetic": "/fəˈsɪlɪteɪt/",
        "definition": "促进；促使",
        "partOfSpeech": "v.",
        "example": "Example sentence for facilitate."
    },
    {
        "word": "flesh",
        "phonetic": "/fleʃ/",
        "definition": "肉；皮肤；果肉",
        "partOfSpeech": "n.",
        "example": "Example sentence for flesh."
    },
    {
        "word": "bound",
        "phonetic": "/baʊnd/",
        "definition": "必然的；有义务的；受约束的；界限；跳跃；捆绑；跳跃",
        "partOfSpeech": "adj./n./v.",
        "example": "Example sentence for bound."
    },
    {
        "word": "elite",
        "phonetic": "/eɪˈliːt/",
        "definition": "精英；精英的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for elite."
    },
    {
        "word": "elect",
        "phonetic": "/ɪˈlekt/",
        "definition": "选举",
        "partOfSpeech": "v.",
        "example": "Example sentence for elect."
    },
    {
        "word": "welfare",
        "phonetic": "/ˈwelfeə(r)/",
        "definition": "福利；幸福",
        "partOfSpeech": "n.",
        "example": "Example sentence for welfare."
    },
    {
        "word": "sorrow",
        "phonetic": "/ˈsɒrəʊ/",
        "definition": "悲伤",
        "partOfSpeech": "n.",
        "example": "Example sentence for sorrow."
    },
    {
        "word": "sorrowful",
        "phonetic": "/ˈsɒrəʊfl/",
        "definition": "悲伤的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for sorrowful."
    },
    {
        "word": "drag",
        "phonetic": "/dræg/",
        "definition": "拖；拽",
        "partOfSpeech": "v.",
        "example": "Example sentence for drag."
    },
    {
        "word": "faculty",
        "phonetic": "/ˈfæklti/",
        "definition": "天赋；能力；系；院；全体教职人员",
        "partOfSpeech": "n.",
        "example": "Example sentence for faculty."
    },
    {
        "word": "nevertheless",
        "phonetic": "/ˌnevəðəˈles/",
        "definition": "然而；不过；尽管如此",
        "partOfSpeech": "adv./conj.",
        "example": "Example sentence for nevertheless."
    },
    {
        "word": "split",
        "phonetic": "/splɪt/",
        "definition": "分裂；分开；分手",
        "partOfSpeech": "v.",
        "example": "Example sentence for split."
    },
    {
        "word": "cultivate",
        "phonetic": "/ˈkʌltɪveɪt/",
        "definition": "耕作；培养",
        "partOfSpeech": "v.",
        "example": "Example sentence for cultivate."
    },
    {
        "word": "foster",
        "phonetic": "/ˈfɒstə(r)/",
        "definition": "促进；培养；领养；寄养的",
        "partOfSpeech": "v./adj.",
        "example": "Example sentence for foster."
    },
    {
        "word": "hazard",
        "phonetic": "/ˈhæzəd/",
        "definition": "危险；危害",
        "partOfSpeech": "n.",
        "example": "Example sentence for hazard."
    },
    {
        "word": "hazardous",
        "phonetic": "/ˈhæzədəs/",
        "definition": "危险的；有害的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for hazardous."
    },
    {
        "word": "severe",
        "phonetic": "/sɪˈvɪə(r)/",
        "definition": "严重的；严厉的；恶劣的；严峻的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for severe."
    },
    {
        "word": "trap",
        "phonetic": "/træp/",
        "definition": "陷阱；圈套；陷入困境；捕捉",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for trap."
    },
    {
        "word": "agriculture",
        "phonetic": "/ˈægrɪkʌltʃə(r)/",
        "definition": "农业",
        "partOfSpeech": "n.",
        "example": "Example sentence for agriculture."
    },
    {
        "word": "sway",
        "phonetic": "/sweɪ/",
        "definition": "摇动；摇摆；影响",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for sway."
    },
    {
        "word": "device",
        "phonetic": "/dɪˈvaɪs/",
        "definition": "装置；设备；方法；手段",
        "partOfSpeech": "n.",
        "example": "Example sentence for device."
    },
    {
        "word": "ripe",
        "phonetic": "/raɪp/",
        "definition": "成熟的；时机成熟的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for ripe."
    },
    {
        "word": "wander",
        "phonetic": "/ˈwɒndə(r)/",
        "definition": "徘徊；漫步；游荡",
        "partOfSpeech": "v.",
        "example": "Example sentence for wander."
    },
    {
        "word": "cast",
        "phonetic": "/kaːst/",
        "definition": "投；扔；抛",
        "partOfSpeech": "v.",
        "example": "Example sentence for cast."
    },
    {
        "word": "diagnose",
        "phonetic": "/ˈdaɪəgnəʊz/",
        "definition": "诊断",
        "partOfSpeech": "v.",
        "example": "Example sentence for diagnose."
    },
    {
        "word": "diagnosis",
        "phonetic": "/ˌdaɪəgˈnəʊsɪs/",
        "definition": "诊断；判断",
        "partOfSpeech": "n.",
        "example": "Example sentence for diagnosis."
    },
    {
        "word": "compose",
        "phonetic": "/kəmˈpəʊz/",
        "definition": "组成；创作；使镇静",
        "partOfSpeech": "v.",
        "example": "Example sentence for compose."
    },
    {
        "word": "composition",
        "phonetic": "/ˌkɒmpəˈzɪʃn/",
        "definition": "构成；作品；作文",
        "partOfSpeech": "n.",
        "example": "Example sentence for composition."
    },
    {
        "word": "component",
        "phonetic": "/kəmˈpəʊnənt/",
        "definition": "成分；部件",
        "partOfSpeech": "n.",
        "example": "Example sentence for component."
    },
    {
        "word": "compound",
        "phonetic": "/ˈkɒmpaʊnd/",
        "definition": "化合物；复合的；混合；恶化",
        "partOfSpeech": "n./adj./v.",
        "example": "Example sentence for compound."
    },
    {
        "word": "impose",
        "phonetic": "/ɪmˈpəʊz/",
        "definition": "把...强加于；强制实行",
        "partOfSpeech": "v.",
        "example": "Example sentence for impose."
    },
    {
        "word": "expose",
        "phonetic": "/ɪkˈspəʊz/",
        "definition": "暴露；揭露",
        "partOfSpeech": "v.",
        "example": "Example sentence for expose."
    },
    {
        "word": "exposure",
        "phonetic": "/ɪkˈspəʊʒə(r)/",
        "definition": "面临；暴露；揭发",
        "partOfSpeech": "n.",
        "example": "Example sentence for exposure."
    },
    {
        "word": "dispose",
        "phonetic": "/dɪˈspəʊz/",
        "definition": "布置；安排",
        "partOfSpeech": "v.",
        "example": "Example sentence for dispose."
    },
    {
        "word": "luxury",
        "phonetic": "/ˈlʌkʃəri/",
        "definition": "奢侈；奢华",
        "partOfSpeech": "n.",
        "example": "Example sentence for luxury."
    },
    {
        "word": "luxurious",
        "phonetic": "/lʌgˈʒʊəriəs/",
        "definition": "奢侈的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for luxurious."
    },
    {
        "word": "notion",
        "phonetic": "/ˈnəʊʃn/",
        "definition": "观念；概念；理解",
        "partOfSpeech": "n.",
        "example": "Example sentence for notion."
    },
    {
        "word": "discipline",
        "phonetic": "/ˈdɪsəplɪn/",
        "definition": "纪律；训练；科目；训练；惩罚",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for discipline."
    },
    {
        "word": "filter",
        "phonetic": "/ˈfɪltə(r)/",
        "definition": "过滤；过滤器",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for filter."
    },
    {
        "word": "blast",
        "phonetic": "/blaːst/",
        "definition": "爆炸；突如其来的强劲气流；炸毁；爆破",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for blast."
    },
    {
        "word": "postpone",
        "phonetic": "/pəˈspəʊn/",
        "definition": "推迟；延迟；延期",
        "partOfSpeech": "v.",
        "example": "Example sentence for postpone."
    },
    {
        "word": "delay",
        "phonetic": "/dɪˈleɪ/",
        "definition": "延迟；延期",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for delay."
    },
    {
        "word": "guarantee",
        "phonetic": "/ˌgærənˈtiː/",
        "definition": "保证；担保",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for guarantee."
    },
    {
        "word": "launch",
        "phonetic": "/lɔːntʃ/",
        "definition": "发射；发起；发行",
        "partOfSpeech": "v.",
        "example": "Example sentence for launch."
    },
    {
        "word": "identical",
        "phonetic": "/aɪˈdentɪkl/",
        "definition": "相同的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for identical."
    },
    {
        "word": "transfer",
        "phonetic": "/trænsˈfɜː(r)/",
        "definition": "转移；搬迁",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for transfer."
    },
    {
        "word": "transmit",
        "phonetic": "/trænzˈmɪt/",
        "definition": "传输；输送；传染",
        "partOfSpeech": "v.",
        "example": "Example sentence for transmit."
    },
    {
        "word": "transit",
        "phonetic": "/ˈtrænzɪt/",
        "definition": "运输；通过；交通运输体系",
        "partOfSpeech": "n.",
        "example": "Example sentence for transit."
    },
    {
        "word": "transition",
        "phonetic": "/trænˈzɪʃn/",
        "definition": "过渡；转变",
        "partOfSpeech": "n.",
        "example": "Example sentence for transition."
    },
    {
        "word": "transaction",
        "phonetic": "/trænˈzækʃn/",
        "definition": "交易；办理",
        "partOfSpeech": "n.",
        "example": "Example sentence for transaction."
    },
    {
        "word": "transparent",
        "phonetic": "/trænsˈpærənt/",
        "definition": "透明的；显而易见的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for transparent."
    },
    {
        "word": "clarify",
        "phonetic": "/ˈklærəfaɪ/",
        "definition": "阐明；澄清",
        "partOfSpeech": "v.",
        "example": "Example sentence for clarify."
    },
    {
        "word": "classify",
        "phonetic": "/ˈklæsɪfaɪ/",
        "definition": "把...分类",
        "partOfSpeech": "v.",
        "example": "Example sentence for classify."
    },
    {
        "word": "identify",
        "phonetic": "/aɪˈdentɪfaɪ/",
        "definition": "确认；认出；鉴定",
        "partOfSpeech": "v.",
        "example": "Example sentence for identify."
    },
    {
        "word": "modify",
        "phonetic": "/ˈmɒdɪfaɪ/",
        "definition": "修饰；修改；缓和",
        "partOfSpeech": "v.",
        "example": "Example sentence for modify."
    },
    {
        "word": "specify",
        "phonetic": "/ˈspesɪfaɪ/",
        "definition": "具体说明；明确指出",
        "partOfSpeech": "v.",
        "example": "Example sentence for specify."
    },
    {
        "word": "verify",
        "phonetic": "/ˈverɪfaɪ/",
        "definition": "核实；查证",
        "partOfSpeech": "v.",
        "example": "Example sentence for verify."
    },
    {
        "word": "crucial",
        "phonetic": "/ˈkruːʃl/",
        "definition": "关键性的；至关重要的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for crucial."
    },
    {
        "word": "cruise",
        "phonetic": "/kruːz/",
        "definition": "巡游；巡航；乘船游览",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for cruise."
    },
    {
        "word": "currency",
        "phonetic": "/ˈkʌrənsi/",
        "definition": "货币；通用",
        "partOfSpeech": "n.",
        "example": "Example sentence for currency."
    },
    {
        "word": "curriculum",
        "phonetic": "/kəˈrɪkjələm/",
        "definition": "课程",
        "partOfSpeech": "n.",
        "example": "Example sentence for curriculum."
    },
    {
        "word": "amateur",
        "phonetic": "/ˈæmətə(r)/",
        "definition": "业余爱好者；业余的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for amateur."
    },
    {
        "word": "technique",
        "phonetic": "/tekˈniːk/",
        "definition": "技巧；技能；技术",
        "partOfSpeech": "n.",
        "example": "Example sentence for technique."
    },
    {
        "word": "accurate",
        "phonetic": "/ˈækjərət/",
        "definition": "精确的；准确的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for accurate."
    },
    {
        "word": "overcome",
        "phonetic": "/ˌəʊvəˈkʌm/",
        "definition": "战胜；克服；解决",
        "partOfSpeech": "v.",
        "example": "Example sentence for overcome."
    },
    {
        "word": "overlook",
        "phonetic": "/ˌəʊvəˈlʊk/",
        "definition": "忽视；检查；俯瞰；从高处能看到的景色",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for overlook."
    },
    {
        "word": "incentive",
        "phonetic": "/ɪnˈsentɪv/",
        "definition": "激励；动机；刺激",
        "partOfSpeech": "n.",
        "example": "Example sentence for incentive."
    },
    {
        "word": "liable",
        "phonetic": "/ˈlaɪəbl/",
        "definition": "有责任的；很可能发生的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for liable."
    },
    {
        "word": "considerable",
        "phonetic": "/kənˈsɪdərəbl/",
        "definition": "相当大（或多）的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for considerable."
    },
    {
        "word": "applicable",
        "phonetic": "/ˈæplɪkəbl/",
        "definition": "适当的；可应用的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for applicable."
    },
    {
        "word": "application",
        "phonetic": "/ˌæplɪˈkeɪʃn/",
        "definition": "应用；申请；应用程序",
        "partOfSpeech": "n.",
        "example": "Example sentence for application."
    },
    {
        "word": "available",
        "phonetic": "/əˈveɪləbl/",
        "definition": "可获得的；有空的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for available."
    },
    {
        "word": "remarkable",
        "phonetic": "/rɪˈmaːkəbl/",
        "definition": "引人注目的；非凡的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for remarkable."
    },
    {
        "word": "remark",
        "phonetic": "/rɪˈmaːk/",
        "definition": "评论",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for remark."
    },
    {
        "word": "invaluable",
        "phonetic": "/ɪnˈvæljuəbl/",
        "definition": "非常宝贵的；无价的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for invaluable."
    },
    {
        "word": "inevitable",
        "phonetic": "/ɪnˈevɪtəbl/",
        "definition": "不可避免的；必然发生的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for inevitable."
    },
    {
        "word": "indispensable",
        "phonetic": "/ˌɪndɪˈspensəbl/",
        "definition": "不可缺少的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for indispensable."
    },
    {
        "word": "virtually",
        "phonetic": "/ˈvɜːtʃuəli/",
        "definition": "实质上；事实上；几乎",
        "partOfSpeech": "adv.",
        "example": "Example sentence for virtually."
    },
    {
        "word": "emerge",
        "phonetic": "/iˈmɜːdʒ/",
        "definition": "出现；浮现；暴露；摆脱",
        "partOfSpeech": "v.",
        "example": "Example sentence for emerge."
    },
    {
        "word": "emergence",
        "phonetic": "/iˈmɜːdʒəns/",
        "definition": "出现；发生；浮现",
        "partOfSpeech": "n.",
        "example": "Example sentence for emergence."
    },
    {
        "word": "emergency",
        "phonetic": "/iˈmɜːdʒənsi/",
        "definition": "紧急情况；突发事件；紧急的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for emergency."
    },
    {
        "word": "emit",
        "phonetic": "/iˈmɪt/",
        "definition": "发出；射出；散发（光、热、声音、气等）",
        "partOfSpeech": "v.",
        "example": "Example sentence for emit."
    },
    {
        "word": "emission",
        "phonetic": "/iˈmɪʃn/",
        "definition": "排放物；排放；（光、热、气等的）散发",
        "partOfSpeech": "n.",
        "example": "Example sentence for emission."
    },
    {
        "word": "eliminate",
        "phonetic": "/ɪˈlɪmɪneɪt/",
        "definition": "排除；消除；淘汰",
        "partOfSpeech": "v.",
        "example": "Example sentence for eliminate."
    },
    {
        "word": "effective",
        "phonetic": "/ɪˈfektɪv/",
        "definition": "有效的；起作用的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for effective."
    },
    {
        "word": "efficient",
        "phonetic": "/ɪˈfɪʃnt/",
        "definition": "有效率的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for efficient."
    },
    {
        "word": "evaporate",
        "phonetic": "/ɪˈvæpəreɪt/",
        "definition": "蒸发；挥发；消失",
        "partOfSpeech": "v.",
        "example": "Example sentence for evaporate."
    },
    {
        "word": "erect",
        "phonetic": "/ɪˈrekt/",
        "definition": "建立；竖立；创立；直立的；垂直的",
        "partOfSpeech": "v./adj.",
        "example": "Example sentence for erect."
    },
    {
        "word": "evolve",
        "phonetic": "/iˈvɒlv/",
        "definition": "发展；进化",
        "partOfSpeech": "v.",
        "example": "Example sentence for evolve."
    },
    {
        "word": "evolution",
        "phonetic": "/ˌiːvəˈluːʃn/",
        "definition": "演变；进化；发展",
        "partOfSpeech": "n.",
        "example": "Example sentence for evolution."
    },
    {
        "word": "ratio",
        "phonetic": "/ˈreɪʃiəʊ/",
        "definition": "比率；比例",
        "partOfSpeech": "n.",
        "example": "Example sentence for ratio."
    },
    {
        "word": "manner",
        "phonetic": "/ˈmænə(r)/",
        "definition": "方式；举止；礼貌",
        "partOfSpeech": "n.",
        "example": "Example sentence for manner."
    },
    {
        "word": "manipulate",
        "phonetic": "/məˈnɪpjuleɪt/",
        "definition": "操作；操纵",
        "partOfSpeech": "v.",
        "example": "Example sentence for manipulate."
    },
    {
        "word": "illustrate",
        "phonetic": "/ˈɪləstreɪt/",
        "definition": "阐明；说明",
        "partOfSpeech": "v.",
        "example": "Example sentence for illustrate."
    },
    {
        "word": "comprehend",
        "phonetic": "/ˌkɒmprɪˈhend/",
        "definition": "理解",
        "partOfSpeech": "v.",
        "example": "Example sentence for comprehend."
    },
    {
        "word": "comprehension",
        "phonetic": "/ˌkɒmprɪˈhenʃn/",
        "definition": "理解力",
        "partOfSpeech": "n.",
        "example": "Example sentence for comprehension."
    },
    {
        "word": "comprehensive",
        "phonetic": "/ˌkɒmprɪˈhensɪv/",
        "definition": "综合性的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for comprehensive."
    },
    {
        "word": "urban",
        "phonetic": "/ˈɜːbən/",
        "definition": "城市的；城镇的；都市的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for urban."
    },
    {
        "word": "rural",
        "phonetic": "/ˈrʊərəl/",
        "definition": "乡村的；农村的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for rural."
    },
    {
        "word": "awkward",
        "phonetic": "/ˈɔːkwəd/",
        "definition": "令人尴尬的；笨拙的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for awkward."
    },
    {
        "word": "commerce",
        "phonetic": "/ˈkɒmɜːs/",
        "definition": "商业；商务",
        "partOfSpeech": "n.",
        "example": "Example sentence for commerce."
    },
    {
        "word": "commercial",
        "phonetic": "/kəˈmɜːʃl/",
        "definition": "商业的；广告",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for commercial."
    },
    {
        "word": "merchant",
        "phonetic": "/ˈmɜːtʃənt/",
        "definition": "商人",
        "partOfSpeech": "n.",
        "example": "Example sentence for merchant."
    },
    {
        "word": "origin",
        "phonetic": "/ˈɒrɪdʒɪn/",
        "definition": "起源；开端",
        "partOfSpeech": "n.",
        "example": "Example sentence for origin."
    },
    {
        "word": "original",
        "phonetic": "/əˈrɪdʒənl/",
        "definition": "原来的；首创的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for original."
    },
    {
        "word": "orient",
        "phonetic": "/ˈɔːrient/",
        "definition": "朝向；面对；确定方向；适应",
        "partOfSpeech": "v.",
        "example": "Example sentence for orient."
    },
    {
        "word": "oriental",
        "phonetic": "/ˌɔːriˈentl/",
        "definition": "东方的；东方人的；东方人",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for oriental."
    },
    {
        "word": "dominate",
        "phonetic": "/ˈdɒmɪneɪt/",
        "definition": "支配；占有优势",
        "partOfSpeech": "v.",
        "example": "Example sentence for dominate."
    },
    {
        "word": "dominant",
        "phonetic": "/ˈdɒmɪnənt/",
        "definition": "占优势的；占支配地位的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for dominant."
    },
    {
        "word": "defect",
        "phonetic": "/ˈdiːfekt/",
        "definition": "缺陷；缺点",
        "partOfSpeech": "n.",
        "example": "Example sentence for defect."
    },
    {
        "word": "deficient",
        "phonetic": "/dɪˈfɪʃnt/",
        "definition": "不足的；有缺陷的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for deficient."
    },
    {
        "word": "sufficient",
        "phonetic": "/səˈfɪʃnt/",
        "definition": "足够的；充分的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for sufficient."
    },
    {
        "word": "possess",
        "phonetic": "/pəˈzes/",
        "definition": "拥有；具有（品质或能力）",
        "partOfSpeech": "v.",
        "example": "Example sentence for possess."
    },
    {
        "word": "possession",
        "phonetic": "/pəˈzeʃn/",
        "definition": "拥有；个人财产",
        "partOfSpeech": "n.",
        "example": "Example sentence for possession."
    },
    {
        "word": "settle",
        "phonetic": "/ˈsetl/",
        "definition": "解决；安排；定居",
        "partOfSpeech": "v.",
        "example": "Example sentence for settle."
    },
    {
        "word": "reside",
        "phonetic": "/rɪˈzaɪd/",
        "definition": "居住在",
        "partOfSpeech": "v.",
        "example": "Example sentence for reside."
    },
    {
        "word": "residence",
        "phonetic": "/ˈrezɪdəns/",
        "definition": "住处；住宅",
        "partOfSpeech": "n.",
        "example": "Example sentence for residence."
    },
    {
        "word": "resident",
        "phonetic": "/ˈrezɪdənt/",
        "definition": "居民；居住的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for resident."
    },
    {
        "word": "assess",
        "phonetic": "/əˈses/",
        "definition": "评定；估价",
        "partOfSpeech": "v.",
        "example": "Example sentence for assess."
    },
    {
        "word": "constant",
        "phonetic": "/ˈkɒnstənt/",
        "definition": "不断的；恒定的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for constant."
    },
    {
        "word": "consistent",
        "phonetic": "/kənˈsɪstənt/",
        "definition": "一致的；连续的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for consistent."
    },
    {
        "word": "violent",
        "phonetic": "/ˈvaɪələnt/",
        "definition": "暴力的；猛烈的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for violent."
    },
    {
        "word": "urgent",
        "phonetic": "/ˈɜːdʒənt/",
        "definition": "急迫的；紧急的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for urgent."
    },
    {
        "word": "innocent",
        "phonetic": "/ˈɪnəsnt/",
        "definition": "无辜的；清白的；无罪的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for innocent."
    },
    {
        "word": "ingredient",
        "phonetic": "/ɪnˈgriːdiənt/",
        "definition": "部分；原料",
        "partOfSpeech": "n.",
        "example": "Example sentence for ingredient."
    },
    {
        "word": "reluctant",
        "phonetic": "/rɪˈlʌktənt/",
        "definition": "不情愿的；勉强的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for reluctant."
    },
    {
        "word": "relevant",
        "phonetic": "/ˈreləvənt/",
        "definition": "相关的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for relevant."
    },
    {
        "word": "territory",
        "phonetic": "/ˈterətri/",
        "definition": "领土；领域",
        "partOfSpeech": "n.",
        "example": "Example sentence for territory."
    },
    {
        "word": "rotate",
        "phonetic": "/rəʊˈteɪt/",
        "definition": "旋转；轮流",
        "partOfSpeech": "v.",
        "example": "Example sentence for rotate."
    },
    {
        "word": "automatic",
        "phonetic": "/ˌɔːtəˈmætɪk/",
        "definition": "自动的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for automatic."
    },
    {
        "word": "automate",
        "phonetic": "/ˈɔːtəmeɪt/",
        "definition": "自动化",
        "partOfSpeech": "v.",
        "example": "Example sentence for automate."
    },
    {
        "word": "betray",
        "phonetic": "/bɪˈtreɪ/",
        "definition": "出卖；背叛；泄露；辜负",
        "partOfSpeech": "v.",
        "example": "Example sentence for betray."
    },
    {
        "word": "motivate",
        "phonetic": "/ˈməʊtɪveɪt/",
        "definition": "激励；激发；成为...的动机",
        "partOfSpeech": "v.",
        "example": "Example sentence for motivate."
    },
    {
        "word": "motivation",
        "phonetic": "/ˌməʊtɪˈveɪʃn/",
        "definition": "动机；动力",
        "partOfSpeech": "n.",
        "example": "Example sentence for motivation."
    },
    {
        "word": "merit",
        "phonetic": "/ˈmerɪt/",
        "definition": "优点；长处；功绩",
        "partOfSpeech": "n.",
        "example": "Example sentence for merit."
    },
    {
        "word": "remote",
        "phonetic": "/rɪˈməʊt/",
        "definition": "遥远的；偏僻的；远程的；远程",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for remote."
    },
    {
        "word": "accustom",
        "phonetic": "/əˈkʌstəm/",
        "definition": "使习惯于；使适应",
        "partOfSpeech": "v.",
        "example": "Example sentence for accustom."
    },
    {
        "word": "variable",
        "phonetic": "/ˈveəriəbl/",
        "definition": "变量；多变的；易变的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for variable."
    },
    {
        "word": "addition",
        "phonetic": "/əˈdɪʃn/",
        "definition": "增加；加法",
        "partOfSpeech": "n.",
        "example": "Example sentence for addition."
    },
    {
        "word": "additional",
        "phonetic": "/əˈdɪʃənl/",
        "definition": "额外的；附加的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for additional."
    },
    {
        "word": "maintain",
        "phonetic": "/meɪnˈteɪn/",
        "definition": "保持；维持；维修",
        "partOfSpeech": "v.",
        "example": "Example sentence for maintain."
    },
    {
        "word": "retain",
        "phonetic": "/rɪˈteɪn/",
        "definition": "保持；保留",
        "partOfSpeech": "v.",
        "example": "Example sentence for retain."
    },
    {
        "word": "attain",
        "phonetic": "/əˈteɪn/",
        "definition": "达到；获得",
        "partOfSpeech": "v.",
        "example": "Example sentence for attain."
    },
    {
        "word": "contain",
        "phonetic": "/kənˈteɪn/",
        "definition": "包含；容纳",
        "partOfSpeech": "v.",
        "example": "Example sentence for contain."
    },
    {
        "word": "entertain",
        "phonetic": "/ˌentəˈteɪn/",
        "definition": "娱乐；招待",
        "partOfSpeech": "v.",
        "example": "Example sentence for entertain."
    },
    {
        "word": "sustain",
        "phonetic": "/səˈsteɪn/",
        "definition": "保持；维持（生命、生存）",
        "partOfSpeech": "v.",
        "example": "Example sentence for sustain."
    },
    {
        "word": "obtain",
        "phonetic": "/əbˈteɪn/",
        "definition": "获得；得到",
        "partOfSpeech": "v.",
        "example": "Example sentence for obtain."
    },
    {
        "word": "continent",
        "phonetic": "/ˈkɒntɪnənt/",
        "definition": "大陆；洲",
        "partOfSpeech": "n.",
        "example": "Example sentence for continent."
    },
    {
        "word": "allege",
        "phonetic": "/əˈledʒ/",
        "definition": "断言；宣称",
        "partOfSpeech": "v.",
        "example": "Example sentence for allege."
    },
    {
        "word": "alleged",
        "phonetic": "/əˈledʒd/",
        "definition": "声称的；涉嫌的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for alleged."
    },
    {
        "word": "gradual",
        "phonetic": "/ˈgrædʒuəl/",
        "definition": "逐渐的；逐步的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for gradual."
    },
    {
        "word": "manual",
        "phonetic": "/ˈmænjuəl/",
        "definition": "手工的；手动的；说明书",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for manual."
    },
    {
        "word": "enhance",
        "phonetic": "/ɪnˈhaːns/",
        "definition": "提高；增强",
        "partOfSpeech": "v.",
        "example": "Example sentence for enhance."
    },
    {
        "word": "bacteria",
        "phonetic": "/bækˈtɪəriə/",
        "definition": "（bacterium的复数）细菌",
        "partOfSpeech": "n.",
        "example": "Example sentence for bacteria."
    },
    {
        "word": "virus",
        "phonetic": "/ˈvaɪrəs/",
        "definition": "病毒",
        "partOfSpeech": "n.",
        "example": "Example sentence for virus."
    },
    {
        "word": "trigger",
        "phonetic": "/ˈtrɪgə(r)/",
        "definition": "扳机；引发；触发",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for trigger."
    },
    {
        "word": "negotiate",
        "phonetic": "/nɪˈgəʊʃieɪt/",
        "definition": "谈判；协商",
        "partOfSpeech": "v.",
        "example": "Example sentence for negotiate."
    },
    {
        "word": "ban",
        "phonetic": "/bæn/",
        "definition": "禁止",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for ban."
    },
    {
        "word": "cater",
        "phonetic": "/ˈkeɪtə(r)/",
        "definition": "提供饮食服务；迎合",
        "partOfSpeech": "v.",
        "example": "Example sentence for cater."
    },
    {
        "word": "clash",
        "phonetic": "/klæʃ/",
        "definition": "冲突；争论",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for clash."
    },
    {
        "word": "curb",
        "phonetic": "/kɜːb/",
        "definition": "抑制；控制",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for curb."
    },
    {
        "word": "therapy",
        "phonetic": "/ˈθerəpi/",
        "definition": "治疗；疗法",
        "partOfSpeech": "n.",
        "example": "Example sentence for therapy."
    },
    {
        "word": "tough",
        "phonetic": "/tʌf/",
        "definition": "坚强的；艰难的；艰苦的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for tough."
    },
    {
        "word": "tackle",
        "phonetic": "/ˈtækl/",
        "definition": "处理；应付",
        "partOfSpeech": "v.",
        "example": "Example sentence for tackle."
    },
    {
        "word": "element",
        "phonetic": "/ˈelɪmənt/",
        "definition": "元素；要素",
        "partOfSpeech": "n.",
        "example": "Example sentence for element."
    },
    {
        "word": "mend",
        "phonetic": "/mend/",
        "definition": "修理；修补",
        "partOfSpeech": "v.",
        "example": "Example sentence for mend."
    },
    {
        "word": "coincidence",
        "phonetic": "/kəʊˈɪnsɪdəns/",
        "definition": "巧合",
        "partOfSpeech": "n.",
        "example": "Example sentence for coincidence."
    },
    {
        "word": "trace",
        "phonetic": "/treɪs/",
        "definition": "痕迹；追踪；追溯",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for trace."
    },
    {
        "word": "issue",
        "phonetic": "/ˈɪʃuː/",
        "definition": "争论的问题；公布；发行",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for issue."
    },
    {
        "word": "swallow",
        "phonetic": "/ˈswɒləʊ/",
        "definition": "燕子；公布；发行",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for swallow."
    },
    {
        "word": "leap",
        "phonetic": "/liːp/",
        "definition": "跳；跃；跳跃；敌意",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for leap."
    },
    {
        "word": "hatred",
        "phonetic": "/ˈheɪtrɪd/",
        "definition": "仇恨；憎恨；敌意",
        "partOfSpeech": "n.",
        "example": "Example sentence for hatred."
    },
    {
        "word": "evil",
        "phonetic": "/ˈiːvl/",
        "definition": "坏的；邪恶的；邪恶；祸害",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for evil."
    },
    {
        "word": "undermine",
        "phonetic": "/ˌʌndəˈmaɪn/",
        "definition": "逐渐削弱；破坏；暗中损害",
        "partOfSpeech": "v.",
        "example": "Example sentence for undermine."
    },
    {
        "word": "highlight",
        "phonetic": "/ˈhaɪlaɪt/",
        "definition": "强调；彰显；亮点；最精彩的部分",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for highlight."
    },
    {
        "word": "feedback",
        "phonetic": "/ˈfiːdbæk/",
        "definition": "反馈",
        "partOfSpeech": "n.",
        "example": "Example sentence for feedback."
    },
    {
        "word": "framework",
        "phonetic": "/ˈfreɪmwɜːk/",
        "definition": "框架；结构；体制",
        "partOfSpeech": "n.",
        "example": "Example sentence for framework."
    },
    {
        "word": "fulfill",
        "phonetic": "/fʊl'fɪl/",
        "definition": "履行；满足；完成；实现",
        "partOfSpeech": "v.",
        "example": "Example sentence for fulfill."
    },
    {
        "word": "headline",
        "phonetic": "/ˈhedlaɪn/",
        "definition": "标题；新闻提要；给...加标题",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for headline."
    },
    {
        "word": "farewell",
        "phonetic": "/ˌfeəˈwel/",
        "definition": "告别；欢送",
        "partOfSpeech": "n.",
        "example": "Example sentence for farewell."
    },
    {
        "word": "headquarters",
        "phonetic": "/ˈhedˈkwɔːtəz/",
        "definition": "司令部；总部",
        "partOfSpeech": "n.",
        "example": "Example sentence for headquarters."
    },
    {
        "word": "copyright",
        "phonetic": "/ˈkɒpiraɪt/",
        "definition": "版权；著作权",
        "partOfSpeech": "n.",
        "example": "Example sentence for copyright."
    },
    {
        "word": "counterpart",
        "phonetic": "/ˈkaʊntəpaːt/",
        "definition": "职位（或作用）相当的人；对应的事物",
        "partOfSpeech": "n.",
        "example": "Example sentence for counterpart."
    },
    {
        "word": "harness",
        "phonetic": "/ˈhaːnɪs/",
        "definition": "利用；控制；给...上挽具",
        "partOfSpeech": "v.",
        "example": "Example sentence for harness."
    },
    {
        "word": "tragedy",
        "phonetic": "/ˈtrædʒədi/",
        "definition": "悲剧；惨事；惨案",
        "partOfSpeech": "n.",
        "example": "Example sentence for tragedy."
    },
    {
        "word": "wreck",
        "phonetic": "/rek/",
        "definition": "失事；残骸；破坏；毁坏",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for wreck."
    },
    {
        "word": "equip",
        "phonetic": "/ɪˈkwɪp/",
        "definition": "装备；配备；使有能力",
        "partOfSpeech": "v.",
        "example": "Example sentence for equip."
    },
    {
        "word": "draft",
        "phonetic": "/draːft/",
        "definition": "草稿；草案；起草；草拟",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for draft."
    },
    {
        "word": "masterpiece",
        "phonetic": "/ˈmaːstəpiːs/",
        "definition": "杰作；代表作；名著",
        "partOfSpeech": "n.",
        "example": "Example sentence for masterpiece."
    },
    {
        "word": "haste",
        "phonetic": "/heɪst/",
        "definition": "急速；急忙；草率",
        "partOfSpeech": "n.",
        "example": "Example sentence for haste."
    },
    {
        "word": "mercy",
        "phonetic": "/ˈmɜːsi/",
        "definition": "仁慈；慈悲；恩惠",
        "partOfSpeech": "n.",
        "example": "Example sentence for mercy."
    },
    {
        "word": "mercifully",
        "phonetic": "/ˈmɜːsɪfəli/",
        "definition": "（不幸中）幸运地；仁慈地",
        "partOfSpeech": "adv.",
        "example": "Example sentence for mercifully."
    },
    {
        "word": "item",
        "phonetic": "/ˈaɪtəm/",
        "definition": "条款；一条；项目",
        "partOfSpeech": "n.",
        "example": "Example sentence for item."
    },
    {
        "word": "straightforward",
        "phonetic": "/ˌstreɪtˈfɔːwəd/",
        "definition": "简单的；易懂的；坦率的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for straightforward."
    },
    {
        "word": "guideline",
        "phonetic": "/ˈgaɪdlaɪn/",
        "definition": "指导方针；指南；准则",
        "partOfSpeech": "n.",
        "example": "Example sentence for guideline."
    },
    {
        "word": "boast",
        "phonetic": "/bəʊst/",
        "definition": "夸耀；吹嘘；自夸；夸耀",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for boast."
    },
    {
        "word": "strike",
        "phonetic": "/straɪk/",
        "definition": "撞击；罢工；突然想到",
        "partOfSpeech": "v.",
        "example": "Example sentence for strike."
    },
    {
        "word": "strive",
        "phonetic": "/straɪv/",
        "definition": "努力；奋斗",
        "partOfSpeech": "v.",
        "example": "Example sentence for strive."
    },
    {
        "word": "crude",
        "phonetic": "/kruːd/",
        "definition": "天然的；粗略的；粗鲁的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for crude."
    },
    {
        "word": "rouse",
        "phonetic": "/raʊz/",
        "definition": "激起；使振奋；唤醒",
        "partOfSpeech": "v.",
        "example": "Example sentence for rouse."
    },
    {
        "word": "chill",
        "phonetic": "/tʃɪl/",
        "definition": "（使）变冷；使感到害怕；寒冷；害怕；寒冷的",
        "partOfSpeech": "v./n./adj.",
        "example": "Example sentence for chill."
    },
    {
        "word": "rear",
        "phonetic": "/rɪə(r)/",
        "definition": "后部；背面；臀部；后面的；抚养；饲养",
        "partOfSpeech": "n./adj./v.",
        "example": "Example sentence for rear."
    },
    {
        "word": "worship",
        "phonetic": "/ˈwɜːʃɪp/",
        "definition": "礼拜；崇拜；崇拜；爱慕",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for worship."
    },
    {
        "word": "horizon",
        "phonetic": "/həˈraɪzn/",
        "definition": "地平线；眼界；视野",
        "partOfSpeech": "n.",
        "example": "Example sentence for horizon."
    },
    {
        "word": "horizontal",
        "phonetic": "/ˌhɒrɪˈzɒntl/",
        "definition": "水平的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for horizontal."
    },
    {
        "word": "twist",
        "phonetic": "/twɪst/",
        "definition": "扭曲；扭伤；拧；扭曲；转动",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for twist."
    },
    {
        "word": "sting",
        "phonetic": "/stɪŋ/",
        "definition": "刺；刺痛",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for sting."
    },
    {
        "word": "fade",
        "phonetic": "/feɪd/",
        "definition": "（使）褪色；淡出；逐渐消失",
        "partOfSpeech": "v.",
        "example": "Example sentence for fade."
    },
    {
        "word": "rival",
        "phonetic": "/ˈraɪvl/",
        "definition": "对手；竞争者；竞争",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for rival."
    },
    {
        "word": "fierce",
        "phonetic": "/fɪəs/",
        "definition": "凶猛的；猛烈的；激烈的；强烈的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for fierce."
    },
    {
        "word": "grasp",
        "phonetic": "/graːsp/",
        "definition": "抓紧；抓住；理解；掌握；理解（力）",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for grasp."
    },
    {
        "word": "dull",
        "phonetic": "/dʌl/",
        "definition": "呆滞的；迟钝的；无聊的；暗淡的；阴暗的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for dull."
    },
    {
        "word": "swell",
        "phonetic": "/swel/",
        "definition": "肿胀",
        "partOfSpeech": "v.",
        "example": "Example sentence for swell."
    },
    {
        "word": "weave",
        "phonetic": "/wiːv/",
        "definition": "编织",
        "partOfSpeech": "v.",
        "example": "Example sentence for weave."
    },
    {
        "word": "mature",
        "phonetic": "/məˈtʃʊə(r)/",
        "definition": "成熟的；成熟",
        "partOfSpeech": "adj./v.",
        "example": "Example sentence for mature."
    },
    {
        "word": "fatigue",
        "phonetic": "/fəˈtiːg/",
        "definition": "疲劳；劳累",
        "partOfSpeech": "n.",
        "example": "Example sentence for fatigue."
    },
    {
        "word": "bold",
        "phonetic": "/bəʊld/",
        "definition": "大胆的；英勇的；醒目的；粗体的；冒失的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for bold."
    },
    {
        "word": "slide",
        "phonetic": "/slaɪd/",
        "definition": "滑动；下滑；衰落；幻灯片；滑动；滑梯",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for slide."
    },
    {
        "word": "render",
        "phonetic": "/ˈrendə(r)/",
        "definition": "提供；翻译；表达；回报",
        "partOfSpeech": "v.",
        "example": "Example sentence for render."
    },
    {
        "word": "earnest",
        "phonetic": "/ˈɜːnɪst/",
        "definition": "认真的；真诚的；诚挚的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for earnest."
    },
    {
        "word": "ease",
        "phonetic": "/iːz/",
        "definition": "容易；安逸；缓和；减轻",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for ease."
    },
    {
        "word": "schema",
        "phonetic": "/ˈskiːmə/",
        "definition": "计划；阴谋；密谋",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for schema."
    },
    {
        "word": "somehow",
        "phonetic": "/ˈsʌmhaʊ/",
        "definition": "由于某种原因；不知怎么地",
        "partOfSpeech": "adv.",
        "example": "Example sentence for somehow."
    },
    {
        "word": "breed",
        "phonetic": "/briːd/",
        "definition": "品种；繁殖；养育；引起",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for breed."
    },
    {
        "word": "banknote",
        "phonetic": "/ˈbæŋknəʊt/",
        "definition": "钞票；纸币",
        "partOfSpeech": "n.",
        "example": "Example sentence for banknote."
    },
    {
        "word": "thrive",
        "phonetic": "/θraɪv/",
        "definition": "兴旺；繁荣；旺盛",
        "partOfSpeech": "v.",
        "example": "Example sentence for thrive."
    },
    {
        "word": "vain",
        "phonetic": "/veɪn/",
        "definition": "徒劳的；自负的；无结果的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for vain."
    },
    {
        "word": "well-off",
        "phonetic": "/ˌwel ˈɒf/",
        "definition": "富裕的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for well-off."
    },
    {
        "word": "spoil",
        "phonetic": "/spɔɪl/",
        "definition": "破坏；溺爱",
        "partOfSpeech": "v.",
        "example": "Example sentence for spoil."
    },
    {
        "word": "idle",
        "phonetic": "/ˈaɪdl/",
        "definition": "空闲的；闲散的；懒散的；无用的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for idle."
    },
    {
        "word": "realm",
        "phonetic": "/relm/",
        "definition": "领域；范围；王国",
        "partOfSpeech": "n.",
        "example": "Example sentence for realm."
    },
    {
        "word": "clue",
        "phonetic": "/kluː/",
        "definition": "线索；提示",
        "partOfSpeech": "n.",
        "example": "Example sentence for clue."
    },
    {
        "word": "stuff",
        "phonetic": "/stʌf/",
        "definition": "东西；材料；装；填；塞",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for stuff."
    },
    {
        "word": "swing",
        "phonetic": "/swɪŋ/",
        "definition": "摇摆；转向；转动；秋千；摇摆",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for swing."
    },
    {
        "word": "crack",
        "phonetic": "/kræk/",
        "definition": "裂缝；缝隙；（使）破裂",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for crack."
    },
    {
        "word": "virtue",
        "phonetic": "/ˈvɜːtʃuː/",
        "definition": "美德；德行；优点",
        "partOfSpeech": "n.",
        "example": "Example sentence for virtue."
    },
    {
        "word": "gap",
        "phonetic": "/gæp/",
        "definition": "缺口；差距；间隔",
        "partOfSpeech": "n.",
        "example": "Example sentence for gap."
    },
    {
        "word": "brilliant",
        "phonetic": "/ˈbrɪliənt/",
        "definition": "明亮的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for brilliant."
    },
    {
        "word": "gross",
        "phonetic": "/grəʊs/",
        "definition": "总的；粗鲁的；严重的；令人恶心的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for gross."
    },
    {
        "word": "crush",
        "phonetic": "/krʌʃ/",
        "definition": "压碎；压坏",
        "partOfSpeech": "v.",
        "example": "Example sentence for crush."
    },
    {
        "word": "forthcoming",
        "phonetic": "/ˌfɔːθˈkʌmɪŋ/",
        "definition": "即将发生的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for forthcoming."
    },
    {
        "word": "triumph",
        "phonetic": "/ˈtraɪʌmf/",
        "definition": "胜利；成功；战胜",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for triumph."
    },
    {
        "word": "old-fashioned",
        "phonetic": "/ˌəʊld ˈfæʃnd/",
        "definition": "陈旧的；过时的；守旧的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for old-fashioned."
    },
    {
        "word": "durable",
        "phonetic": "/ˈdjʊərəbl/",
        "definition": "耐用的；持久的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for durable."
    },
    {
        "word": "regret",
        "phonetic": "/rɪˈgret/",
        "definition": "后悔；对...感到遗憾；懊悔",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for regret."
    },
    {
        "word": "blind",
        "phonetic": "/blaɪnd/",
        "definition": "盲的；瞎的；盲目的；未察觉的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for blind."
    },
    {
        "word": "relation",
        "phonetic": "/rɪˈleɪʃn/",
        "definition": "关系；联系；亲戚",
        "partOfSpeech": "n.",
        "example": "Example sentence for relation."
    },
    {
        "word": "burst",
        "phonetic": "/bɜːst/",
        "definition": "（使）爆裂；猛冲；突然出现；突发；裂口",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for burst."
    },
    {
        "word": "scream",
        "phonetic": "/skriːm/",
        "definition": "尖叫；高声喊；呼啸而过；尖叫",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for scream."
    },
    {
        "word": "bright",
        "phonetic": "/braɪt/",
        "definition": "明亮的；聪明的；鲜艳的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for bright."
    },
    {
        "word": "rough",
        "phonetic": "/rʌf/",
        "definition": "粗糙的；粗略的；粗暴的；恶劣的；艰难的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for rough."
    },
    {
        "word": "drought",
        "phonetic": "/draʊt/",
        "definition": "干旱；旱灾",
        "partOfSpeech": "n.",
        "example": "Example sentence for drought."
    },
    {
        "word": "secretary",
        "phonetic": "/ˈsekrətri/",
        "definition": "秘书；干事；大臣",
        "partOfSpeech": "n.",
        "example": "Example sentence for secretary."
    },
    {
        "word": "edge",
        "phonetic": "/edʒ/",
        "definition": "边缘；优势",
        "partOfSpeech": "n.",
        "example": "Example sentence for edge."
    },
    {
        "word": "bench",
        "phonetic": "/bentʃ/",
        "definition": "长凳；条凳；工作台",
        "partOfSpeech": "n.",
        "example": "Example sentence for bench."
    },
    {
        "word": "wine",
        "phonetic": "/waɪn/",
        "definition": "酒；葡萄酒",
        "partOfSpeech": "n.",
        "example": "Example sentence for wine."
    },
    {
        "word": "basin",
        "phonetic": "/ˈbeɪsn/",
        "definition": "盆；洗脸盆；盆地；流域",
        "partOfSpeech": "n.",
        "example": "Example sentence for basin."
    },
    {
        "word": "wheel",
        "phonetic": "/wiːl/",
        "definition": "轮；车轮",
        "partOfSpeech": "n.",
        "example": "Example sentence for wheel."
    },
    {
        "word": "wound",
        "phonetic": "/waʊnd/",
        "definition": "（身体或心灵上的）伤；伤口",
        "partOfSpeech": "n.",
        "example": "Example sentence for wound."
    },
    {
        "word": "valley",
        "phonetic": "/ˈvæli/",
        "definition": "流域；山谷；溪谷",
        "partOfSpeech": "n.",
        "example": "Example sentence for valley."
    },
    {
        "word": "sink",
        "phonetic": "/sɪŋk/",
        "definition": "（使）下沉；水池；水槽",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for sink."
    },
    {
        "word": "area",
        "phonetic": "/ˈeəriə/",
        "definition": "区域；地区；范围；面积",
        "partOfSpeech": "n.",
        "example": "Example sentence for area."
    },
    {
        "word": "type",
        "phonetic": "/taɪp/",
        "definition": "类型；典型；打字",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for type."
    },
    {
        "word": "soil",
        "phonetic": "/sɔɪl/",
        "definition": "土壤；土地",
        "partOfSpeech": "n.",
        "example": "Example sentence for soil."
    },
    {
        "word": "south",
        "phonetic": "/saʊθ/",
        "definition": "南方；南部；南的；在南方；向南方",
        "partOfSpeech": "n./adj./adv.",
        "example": "Example sentence for south."
    },
    {
        "word": "southwest",
        "phonetic": "/ˌsaʊθˈwest/",
        "definition": "西南方；西南的；往西南；来自西南",
        "partOfSpeech": "n./adj./adv.",
        "example": "Example sentence for southwest."
    },
    {
        "word": "southern",
        "phonetic": "/ˈsʌðən/",
        "definition": "南的；南方的；南；南方；在南方",
        "partOfSpeech": "adj./n./adv.",
        "example": "Example sentence for southern."
    },
    {
        "word": "southeast",
        "phonetic": "/ˌsaʊˈθːist/",
        "definition": "东南；东南地区；东南的；来自东南",
        "partOfSpeech": "n./adj./adv.",
        "example": "Example sentence for southeast."
    },
    {
        "word": "prisoner",
        "phonetic": "/ˈprɪznə(r)/",
        "definition": "囚犯",
        "partOfSpeech": "n.",
        "example": "Example sentence for prisoner."
    },
    {
        "word": "wedding",
        "phonetic": "/ˈwedɪŋ/",
        "definition": "婚礼",
        "partOfSpeech": "n.",
        "example": "Example sentence for wedding."
    },
    {
        "word": "tip",
        "phonetic": "/tɪp/",
        "definition": "尖端；末端；建议；小费",
        "partOfSpeech": "n.",
        "example": "Example sentence for tip."
    },
    {
        "word": "ordinary",
        "phonetic": "/ˈɔːdnri/",
        "definition": "平常的；平凡的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for ordinary."
    },
    {
        "word": "coal",
        "phonetic": "/kəʊl/",
        "definition": "煤；煤块",
        "partOfSpeech": "n.",
        "example": "Example sentence for coal."
    },
    {
        "word": "period",
        "phonetic": "/ˈpɪəriəd/",
        "definition": "阶段；时期；经期",
        "partOfSpeech": "n.",
        "example": "Example sentence for period."
    },
    {
        "word": "wheat",
        "phonetic": "/wiːt/",
        "definition": "小麦",
        "partOfSpeech": "n.",
        "example": "Example sentence for wheat."
    },
    {
        "word": "century",
        "phonetic": "/ˈsentʃəri/",
        "definition": "世纪；百年",
        "partOfSpeech": "n.",
        "example": "Example sentence for century."
    },
    {
        "word": "dawn",
        "phonetic": "/dɔːn/",
        "definition": "黎明；拂晓；开端",
        "partOfSpeech": "n.",
        "example": "Example sentence for dawn."
    },
    {
        "word": "republic",
        "phonetic": "/rɪˈpʌblɪk/",
        "definition": "共和国；共和政体",
        "partOfSpeech": "n.",
        "example": "Example sentence for republic."
    },
    {
        "word": "bias",
        "phonetic": "/ˈbaɪəs/",
        "definition": "偏见；偏爱；使有偏见；使偏向",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for bias."
    },
    {
        "word": "dove",
        "phonetic": "/dəʊv/",
        "definition": "鸽子；温和派人物",
        "partOfSpeech": "n.",
        "example": "Example sentence for dove."
    },
    {
        "word": "gas",
        "phonetic": "/gæs/",
        "definition": "煤气；气体；汽油；天然气",
        "partOfSpeech": "n.",
        "example": "Example sentence for gas."
    },
    {
        "word": "dust",
        "phonetic": "/dʌst/",
        "definition": "灰尘；尘土；粉末",
        "partOfSpeech": "n.",
        "example": "Example sentence for dust."
    },
    {
        "word": "block",
        "phonetic": "/blɒk/",
        "definition": "大块；街区；大楼；障碍物；堵住；拦截",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for block."
    },
    {
        "word": "crop",
        "phonetic": "/krɒp/",
        "definition": "庄稼；作物；收成；剪裁；剪短",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for crop."
    },
    {
        "word": "downstairs",
        "phonetic": "/ˌdaʊnˈsteəz/",
        "definition": "在楼下；往楼下；楼下",
        "partOfSpeech": "adv./n.",
        "example": "Example sentence for downstairs."
    },
    {
        "word": "ahead",
        "phonetic": "/əˈhed/",
        "definition": "在前；向前；预先；领先",
        "partOfSpeech": "adv.",
        "example": "Example sentence for ahead."
    },
    {
        "word": "devil",
        "phonetic": "/ˈdevl/",
        "definition": "魔鬼；撒旦；淘气鬼",
        "partOfSpeech": "n.",
        "example": "Example sentence for devil."
    },
    {
        "word": "gossip",
        "phonetic": "/ˈgɒsɪp/",
        "definition": "流言蜚语；闲聊；说三道四",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for gossip."
    },
    {
        "word": "forest",
        "phonetic": "/ˈfɒrɪst/",
        "definition": "森林；森林地带",
        "partOfSpeech": "n.",
        "example": "Example sentence for forest."
    },
    {
        "word": "among",
        "phonetic": "/əˈmʌŋ/",
        "definition": "在...中间；...之一",
        "partOfSpeech": "prep.",
        "example": "Example sentence for among."
    },
    {
        "word": "fork",
        "phonetic": "/fɔːk/",
        "definition": "餐叉；叉；岔口",
        "partOfSpeech": "n.",
        "example": "Example sentence for fork."
    },
    {
        "word": "cave",
        "phonetic": "/keɪv/",
        "definition": "山洞；洞穴；窑洞",
        "partOfSpeech": "n.",
        "example": "Example sentence for cave."
    },
    {
        "word": "chimney",
        "phonetic": "/ˈtʃɪmni/",
        "definition": "烟囱；裂缝",
        "partOfSpeech": "n.",
        "example": "Example sentence for chimney."
    },
    {
        "word": "north",
        "phonetic": "/nɔːθ/",
        "definition": "北；北方；北方的；向北",
        "partOfSpeech": "n./adj./adv.",
        "example": "Example sentence for north."
    },
    {
        "word": "northern",
        "phonetic": "/ˈnɔːðən/",
        "definition": "北方的；北部的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for northern."
    },
    {
        "word": "northwest",
        "phonetic": "/ˌnɔːθˈwest/",
        "definition": "西北；位于西北的；向西北",
        "partOfSpeech": "n./adj./adv.",
        "example": "Example sentence for northwest."
    },
    {
        "word": "northeast",
        "phonetic": "/ˌnɔːθˈiːst/",
        "definition": "东北；位于东北的；向东北",
        "partOfSpeech": "n./adj./adv.",
        "example": "Example sentence for northeast."
    },
    {
        "word": "honest",
        "phonetic": "/ˈɒnɪst/",
        "definition": "诚实的；正直的；坦率的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for honest."
    },
    {
        "word": "equipment",
        "phonetic": "/ɪˈkwɪpmənt/",
        "definition": "装备；设备；配备",
        "partOfSpeech": "n.",
        "example": "Example sentence for equipment."
    },
    {
        "word": "scold",
        "phonetic": "/skəʊld/",
        "definition": "训斥；责骂",
        "partOfSpeech": "v.",
        "example": "Example sentence for scold."
    },
    {
        "word": "geography",
        "phonetic": "/dʒiˈɒgrəfi/",
        "definition": "地理；地理学；地形",
        "partOfSpeech": "n.",
        "example": "Example sentence for geography."
    },
    {
        "word": "further",
        "phonetic": "/ˈfɜːðə(r)/",
        "definition": "更远地；此外；更多的",
        "partOfSpeech": "adv./adj.",
        "example": "Example sentence for further."
    },
    {
        "word": "remove",
        "phonetic": "/rɪˈmuːv/",
        "definition": "以移开；搬走；脱掉",
        "partOfSpeech": "v.",
        "example": "Example sentence for remove."
    },
    {
        "word": "mouse",
        "phonetic": "/maʊs/",
        "definition": "老鼠；耗子",
        "partOfSpeech": "n.",
        "example": "Example sentence for mouse."
    },
    {
        "word": "pale",
        "phonetic": "/peɪl/",
        "definition": "苍白的；浅色的；微弱的；暗淡的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for pale."
    },
    {
        "word": "native",
        "phonetic": "/ˈneɪtɪv/",
        "definition": "本地的；土著的；本地人",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for native."
    },
    {
        "word": "cage",
        "phonetic": "/keɪdʒ/",
        "definition": "笼；鸟笼",
        "partOfSpeech": "n.",
        "example": "Example sentence for cage."
    },
    {
        "word": "peasant",
        "phonetic": "/ˈpeznt/",
        "definition": "农民",
        "partOfSpeech": "n.",
        "example": "Example sentence for peasant."
    },
    {
        "word": "theory",
        "phonetic": "/ˈθɪəri/",
        "definition": "理论；原理",
        "partOfSpeech": "n.",
        "example": "Example sentence for theory."
    },
    {
        "word": "medal",
        "phonetic": "/ˈmedl/",
        "definition": "奖章；勋章",
        "partOfSpeech": "n.",
        "example": "Example sentence for medal."
    },
    {
        "word": "tin",
        "phonetic": "/tɪn/",
        "definition": "锡；罐；罐头",
        "partOfSpeech": "n.",
        "example": "Example sentence for tin."
    },
    {
        "word": "shore",
        "phonetic": "/ʃɔː(r)/",
        "definition": "岸；滨",
        "partOfSpeech": "n.",
        "example": "Example sentence for shore."
    },
    {
        "word": "anyhow",
        "phonetic": "/ˈenihaʊ/",
        "definition": "尽管如此；随便地",
        "partOfSpeech": "adv.",
        "example": "Example sentence for anyhow."
    },
    {
        "word": "anyone",
        "phonetic": "/ˈeniwʌn/",
        "definition": "任何人",
        "partOfSpeech": "pron.",
        "example": "Example sentence for anyone."
    },
    {
        "word": "anybody",
        "phonetic": "/ˈenibɒdi/",
        "definition": "任何人",
        "partOfSpeech": "pron.",
        "example": "Example sentence for anybody."
    },
    {
        "word": "anything",
        "phonetic": "/ˈeniθɪŋ/",
        "definition": "任何事物",
        "partOfSpeech": "pron.",
        "example": "Example sentence for anything."
    },
    {
        "word": "anyway",
        "phonetic": "/ˈeniweɪ/",
        "definition": "无论如何；反正；尽管如此；至少",
        "partOfSpeech": "adv.",
        "example": "Example sentence for anyway."
    },
    {
        "word": "anywhere",
        "phonetic": "/ˈeniweə(r)/",
        "definition": "无论何处；在任何地方",
        "partOfSpeech": "adv.",
        "example": "Example sentence for anywhere."
    },
    {
        "word": "strength",
        "phonetic": "/streŋθ/",
        "definition": "力量；毅力实力；长处",
        "partOfSpeech": "n.",
        "example": "Example sentence for strength."
    },
    {
        "word": "wise",
        "phonetic": "/waɪz/",
        "definition": "明智的；充满智慧的；英明的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for wise."
    },
    {
        "word": "peer",
        "phonetic": "/pɪə(r)/",
        "definition": "同龄人；盯着看；端详",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for peer."
    },
    {
        "word": "enemy",
        "phonetic": "/ˈenəmi/",
        "definition": "敌人；仇敌",
        "partOfSpeech": "n.",
        "example": "Example sentence for enemy."
    },
    {
        "word": "below",
        "phonetic": "/bɪˈləʊ/",
        "definition": "在...下面；低于",
        "partOfSpeech": "prep.",
        "example": "Example sentence for below."
    },
    {
        "word": "collar",
        "phonetic": "/ˈkɒlə(r)/",
        "definition": "衣领；项圈；抓住",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for collar."
    },
    {
        "word": "political",
        "phonetic": "/pəˈlɪtɪkl/",
        "definition": "政治的；党派的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for political."
    },
    {
        "word": "cow",
        "phonetic": "/kaʊ/",
        "definition": "母牛；奶牛；恐吓；胁迫",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for cow."
    },
    {
        "word": "gather",
        "phonetic": "/ˈgæðə(r)/",
        "definition": "聚集；集合；收集",
        "partOfSpeech": "v.",
        "example": "Example sentence for gather."
    },
    {
        "word": "quarrel",
        "phonetic": "/ˈkwɒrəl/",
        "definition": "争吵",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for quarrel."
    },
    {
        "word": "cheque",
        "phonetic": "/tʃek/",
        "definition": "支票",
        "partOfSpeech": "n.",
        "example": "Example sentence for cheque."
    },
    {
        "word": "goose",
        "phonetic": "/guːs/",
        "definition": "鹅",
        "partOfSpeech": "n.",
        "example": "Example sentence for goose."
    },
    {
        "word": "ham",
        "phonetic": "/hæm/",
        "definition": "火腿",
        "partOfSpeech": "n.",
        "example": "Example sentence for ham."
    },
    {
        "word": "natural",
        "phonetic": "/ˈnætʃrəl/",
        "definition": "自然界的；天然的；天生的；正常的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for natural."
    },
    {
        "word": "pan",
        "phonetic": "/pæn/",
        "definition": "平底锅；秤盘",
        "partOfSpeech": "n.",
        "example": "Example sentence for pan."
    },
    {
        "word": "scent",
        "phonetic": "/sent/",
        "definition": "香味；气息；察觉；嗅出；察觉出",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for scent."
    },
    {
        "word": "noble",
        "phonetic": "/ˈnəʊbl/",
        "definition": "贵族的；高尚的；宏伟的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for noble."
    },
    {
        "word": "ought",
        "phonetic": "/ˈɔːt/",
        "definition": "应当；应该",
        "partOfSpeech": "aux./v.",
        "example": "Example sentence for ought."
    },
    {
        "word": "sheet",
        "phonetic": "/ʃiːt/",
        "definition": "被单；纸张；薄板；一张；一大片",
        "partOfSpeech": "n.",
        "example": "Example sentence for sheet."
    },
    {
        "word": "neat",
        "phonetic": "/niːt/",
        "definition": "整洁的；简洁的；纯的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for neat."
    },
    {
        "word": "pure",
        "phonetic": "/pjʊə(r)/",
        "definition": "纯粹的；纯的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for pure."
    },
    {
        "word": "melon",
        "phonetic": "/ˈmelən/",
        "definition": "瓜；甜瓜",
        "partOfSpeech": "n.",
        "example": "Example sentence for melon."
    },
    {
        "word": "heaven",
        "phonetic": "/ˈhevn/",
        "definition": "天堂；极乐世界；天空",
        "partOfSpeech": "n.",
        "example": "Example sentence for heaven."
    },
    {
        "word": "tailor",
        "phonetic": "/ˈteɪlə(r)/",
        "definition": "裁缝；订做",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for tailor."
    },
    {
        "word": "silver",
        "phonetic": "/ˈsɪlvə(r)/",
        "definition": "银；银币；银器；银色；银色的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for silver."
    },
    {
        "word": "tobacco",
        "phonetic": "/təˈbækəʊ/",
        "definition": "烟草；烟叶；烟草制品",
        "partOfSpeech": "n.",
        "example": "Example sentence for tobacco."
    },
    {
        "word": "spirit",
        "phonetic": "/ˈspɪrɪt/",
        "definition": "精神；心灵；灵魂；志气",
        "partOfSpeech": "n.",
        "example": "Example sentence for spirit."
    },
    {
        "word": "indeed",
        "phonetic": "/ɪnˈdiːd/",
        "definition": "真正地；的确；其实；实际上",
        "partOfSpeech": "adv.",
        "example": "Example sentence for indeed."
    },
    {
        "word": "shrink",
        "phonetic": "/ʃrɪŋk/",
        "definition": "（使）缩小；（使）收缩；缩水；退缩",
        "partOfSpeech": "v.",
        "example": "Example sentence for shrink."
    },
    {
        "word": "land",
        "phonetic": "/lænd/",
        "definition": "陆地；土地；地区；使降落；使着陆",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for land."
    },
    {
        "word": "willing",
        "phonetic": "/ˈwɪlɪŋ/",
        "definition": "乐意的；自愿的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for willing."
    },
    {
        "word": "steel",
        "phonetic": "/stiːl/",
        "definition": "钢铁；准备应付",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for steel."
    },
    {
        "word": "pile",
        "phonetic": "/paɪl/",
        "definition": "堆；堆叠",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for pile."
    },
    {
        "word": "thick",
        "phonetic": "/θɪk/",
        "definition": "厚的；粗的；浓密的；粘稠的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for thick."
    },
    {
        "word": "mode",
        "phonetic": "/məʊd/",
        "definition": "方式；模式；状态",
        "partOfSpeech": "n.",
        "example": "Example sentence for mode."
    },
    {
        "word": "pork",
        "phonetic": "/pɔːk/",
        "definition": "猪肉",
        "partOfSpeech": "n.",
        "example": "Example sentence for pork."
    },
    {
        "word": "cruel",
        "phonetic": "/ˈkruːəl/",
        "definition": "残忍的；残酷的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for cruel."
    },
    {
        "word": "root",
        "phonetic": "/ruːt/",
        "definition": "根；根源；根基；生根",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for root."
    },
    {
        "word": "escape",
        "phonetic": "/ɪˈskeɪp/",
        "definition": "逃跑；漏出",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for escape."
    },
    {
        "word": "fare",
        "phonetic": "/feə(r)/",
        "definition": "车费；船费；进展",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for fare."
    },
    {
        "word": "forge",
        "phonetic": "/fɔːdʒ/",
        "definition": "伪造；锻造；稳步前进",
        "partOfSpeech": "v.",
        "example": "Example sentence for forge."
    },
    {
        "word": "cheese",
        "phonetic": "/tʃiːz/",
        "definition": "乳酪；干酪",
        "partOfSpeech": "n.",
        "example": "Example sentence for cheese."
    },
    {
        "word": "percent",
        "phonetic": "/pəˈsent/",
        "definition": "百分比；百分之...",
        "partOfSpeech": "n.",
        "example": "Example sentence for percent."
    },
    {
        "word": "cotton",
        "phonetic": "/ˈkɒtn/",
        "definition": "棉；棉花；棉线；棉布",
        "partOfSpeech": "n.",
        "example": "Example sentence for cotton."
    },
    {
        "word": "depth",
        "phonetic": "/depθ/",
        "definition": "深；深度",
        "partOfSpeech": "n.",
        "example": "Example sentence for depth."
    },
    {
        "word": "fault",
        "phonetic": "/fɔːlt/",
        "definition": "缺点；过失；故障",
        "partOfSpeech": "n.",
        "example": "Example sentence for fault."
    },
    {
        "word": "pity",
        "phonetic": "/ˈpɪti/",
        "definition": "同情；怜悯；遗憾；同情",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for pity."
    },
    {
        "word": "communism",
        "phonetic": "/ˈkɒmjunɪzəm/",
        "definition": "共产主义",
        "partOfSpeech": "n.",
        "example": "Example sentence for communism."
    },
    {
        "word": "communist",
        "phonetic": "/ˈkɒmjənɪst/",
        "definition": "共产主义者；共产主义的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for communist."
    },
    {
        "word": "advance",
        "phonetic": "/ədˈvaːns/",
        "definition": "前进；（使）进展；事先的",
        "partOfSpeech": "n./v./adj.",
        "example": "Example sentence for advance."
    },
    {
        "word": "mad",
        "phonetic": "/mæd/",
        "definition": "疯的；气愤的；极愚蠢的；痴迷的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for mad."
    },
    {
        "word": "freeze",
        "phonetic": "/friːz/",
        "definition": "（使）冻结；冷藏；（使）结冰",
        "partOfSpeech": "v.",
        "example": "Example sentence for freeze."
    },
    {
        "word": "brush",
        "phonetic": "/brʌʃ/",
        "definition": "刷子；毛刷；画笔；灌木丛；刷；涂",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for brush."
    },
    {
        "word": "fridge",
        "phonetic": "/frɪdʒ/",
        "definition": "（亦作refrigerator）电冰箱",
        "partOfSpeech": "n.",
        "example": "Example sentence for fridge."
    },
    {
        "word": "quarter",
        "phonetic": "/ˈkwɔːtə(r)/",
        "definition": "四分之一；一刻钟；季度",
        "partOfSpeech": "n.",
        "example": "Example sentence for quarter."
    },
    {
        "word": "fellow",
        "phonetic": "/ˈfeləʊ/",
        "definition": "男人；家伙；伙伴；同事",
        "partOfSpeech": "n.",
        "example": "Example sentence for fellow."
    },
    {
        "word": "exhibition",
        "phonetic": "/ˌeksɪˈbɪʃn/",
        "definition": "展览；表现；展览会",
        "partOfSpeech": "n.",
        "example": "Example sentence for exhibition."
    },
    {
        "word": "headache",
        "phonetic": "/ˈhedeɪk/",
        "definition": "头痛；令人头痛的事",
        "partOfSpeech": "n.",
        "example": "Example sentence for headache."
    },
    {
        "word": "row",
        "phonetic": "/rəʊ/",
        "definition": "排；吵架；纠纷；大的噪音；吵架",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for row."
    },
    {
        "word": "scarce",
        "phonetic": "/skeəs/",
        "definition": "缺乏的；稀少的；几乎不；简直不",
        "partOfSpeech": "adj./adv.",
        "example": "Example sentence for scarce."
    },
    {
        "word": "harvest",
        "phonetic": "/ˈhaːvɪst/",
        "definition": "收获；收成；收割；捕猎",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for harvest."
    },
    {
        "word": "greeting",
        "phonetic": "/ˈgriːtɪŋ/",
        "definition": "问候；招呼；致敬；迎接",
        "partOfSpeech": "n.",
        "example": "Example sentence for greeting."
    },
    {
        "word": "greet",
        "phonetic": "/griːt/",
        "definition": "问候；招呼；迎接；对...作出反应",
        "partOfSpeech": "v.",
        "example": "Example sentence for greet."
    },
    {
        "word": "labour",
        "phonetic": "/ˈleɪbə(r)/",
        "definition": "（亦作labor）劳动；工作；劳工",
        "partOfSpeech": "n.",
        "example": "Example sentence for labour."
    },
    {
        "word": "mirror",
        "phonetic": "/mɪrə(r)/",
        "definition": "镜子；写照；反映",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for mirror."
    },
    {
        "word": "modern",
        "phonetic": "/ˈmɒdn/",
        "definition": "现代的；近代的；新式的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for modern."
    },
    {
        "word": "nut",
        "phonetic": "/nʌt/",
        "definition": "坚果；螺母",
        "partOfSpeech": "n.",
        "example": "Example sentence for nut."
    },
    {
        "word": "elegant",
        "phonetic": "/ˈelɪgənt/",
        "definition": "优雅的；文雅的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for elegant."
    },
    {
        "word": "square",
        "phonetic": "/skweə(r)/",
        "definition": "平方；广场；正方形；平方的；正方形的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for square."
    },
    {
        "word": "operate",
        "phonetic": "/ˈɒpəreɪt/",
        "definition": "操作；运营；运转；动手术",
        "partOfSpeech": "v.",
        "example": "Example sentence for operate."
    },
    {
        "word": "machine",
        "phonetic": "/məˈʃiːn/",
        "definition": "机器；机械装置",
        "partOfSpeech": "n.",
        "example": "Example sentence for machine."
    },
    {
        "word": "shallow",
        "phonetic": "/ˈʃæləʊ/",
        "definition": "浅的；肤浅的；弱的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for shallow."
    },
    {
        "word": "twin",
        "phonetic": "/twɪn/",
        "definition": "双胞胎中一人；双胞胎的；成双的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for twin."
    },
    {
        "word": "ladder",
        "phonetic": "/ˈlædə(r)/",
        "definition": "梯子；阶梯",
        "partOfSpeech": "n.",
        "example": "Example sentence for ladder."
    },
    {
        "word": "whereas",
        "phonetic": "/ˌweərˈæz/",
        "definition": "然而；但是；尽管",
        "partOfSpeech": "conj.",
        "example": "Example sentence for whereas."
    },
    {
        "word": "international",
        "phonetic": "/ˌɪntəˈnæʃnəl/",
        "definition": "国际的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for international."
    },
    {
        "word": "penny",
        "phonetic": "/ˈpeni/",
        "definition": "（英）便士；（美）分",
        "partOfSpeech": "n.",
        "example": "Example sentence for penny."
    },
    {
        "word": "scene",
        "phonetic": "/siːn/",
        "definition": "情景；景象；场面；片段",
        "partOfSpeech": "n.",
        "example": "Example sentence for scene."
    },
    {
        "word": "increase",
        "phonetic": "/ɪnˈkriːs/",
        "definition": "增加；（使）增加；（使）增长",
        "partOfSpeech": "v.",
        "example": "Example sentence for increase."
    },
    {
        "word": "hole",
        "phonetic": "/həʊl/",
        "definition": "洞；孔；眼；巢穴；漏洞",
        "partOfSpeech": "n.",
        "example": "Example sentence for hole."
    },
    {
        "word": "garage",
        "phonetic": "/ˈgæraːʒ/",
        "definition": "车库；汽车修理厂",
        "partOfSpeech": "n.",
        "example": "Example sentence for garage."
    },
    {
        "word": "fond",
        "phonetic": "/fɒnd/",
        "definition": "喜爱的；温情的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for fond."
    },
    {
        "word": "destroy",
        "phonetic": "/dɪˈstrɔɪ/",
        "definition": "破坏；毁坏",
        "partOfSpeech": "v.",
        "example": "Example sentence for destroy."
    },
    {
        "word": "energy",
        "phonetic": "/ˈenədʒi/",
        "definition": "活力；精力；能源；能量",
        "partOfSpeech": "n.",
        "example": "Example sentence for energy."
    },
    {
        "word": "bother",
        "phonetic": "/ˈbɒðə(r)/",
        "definition": "麻烦；打扰；麻烦；困难",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for bother."
    },
    {
        "word": "above",
        "phonetic": "/əˈbʌv/",
        "definition": "在...上面；超过；在...上面；上述的",
        "partOfSpeech": "prep./adv./adj.",
        "example": "Example sentence for above."
    },
    {
        "word": "honour",
        "phonetic": "/ˈɒnə(r)/",
        "definition": "（亦作honor）荣幸；尊敬；敬意；尊敬",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for honour."
    },
    {
        "word": "seek",
        "phonetic": "/siːk/",
        "definition": "寻找；谋求；试图",
        "partOfSpeech": "v.",
        "example": "Example sentence for seek."
    },
    {
        "word": "medical",
        "phonetic": "/ˈmedɪkl/",
        "definition": "医学的；医疗的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for medical."
    },
    {
        "word": "wipe",
        "phonetic": "/waɪp/",
        "definition": "擦；拭；抹；消除",
        "partOfSpeech": "v.",
        "example": "Example sentence for wipe."
    },
    {
        "word": "midday",
        "phonetic": "/ˌmɪdˈdeɪ/",
        "definition": "中午；正午",
        "partOfSpeech": "n.",
        "example": "Example sentence for midday."
    },
    {
        "word": "roof",
        "phonetic": "/ruːf/",
        "definition": "屋顶；顶部",
        "partOfSpeech": "n.",
        "example": "Example sentence for roof."
    },
    {
        "word": "quantity",
        "phonetic": "/ˈkwɒntəti/",
        "definition": "数量；大量",
        "partOfSpeech": "n.",
        "example": "Example sentence for quantity."
    },
    {
        "word": "exist",
        "phonetic": "/ɪgˈzɪst/",
        "definition": "存在；生存",
        "partOfSpeech": "v.",
        "example": "Example sentence for exist."
    },
    {
        "word": "generation",
        "phonetic": "/ˌdʒenəˈreɪʃn/",
        "definition": "一代；一代人；产生",
        "partOfSpeech": "n.",
        "example": "Example sentence for generation."
    },
    {
        "word": "refer",
        "phonetic": "/rɪˈfɜː(r)/",
        "definition": "谈及；查阅；参考；提交",
        "partOfSpeech": "v.",
        "example": "Example sentence for refer."
    },
    {
        "word": "dialogue",
        "phonetic": "/ˈdaɪəlɒg/",
        "definition": "对话；对白",
        "partOfSpeech": "n.",
        "example": "Example sentence for dialogue."
    },
    {
        "word": "cream",
        "phonetic": "/kriːm/",
        "definition": "奶油；乳脂；奶油色",
        "partOfSpeech": "n.",
        "example": "Example sentence for cream."
    },
    {
        "word": "bone",
        "phonetic": "/bəʊn/",
        "definition": "骨头；骨骼；骨质",
        "partOfSpeech": "n.",
        "example": "Example sentence for bone."
    },
    {
        "word": "deed",
        "phonetic": "/diːd/",
        "definition": "行为；行动；契约；证书",
        "partOfSpeech": "n.",
        "example": "Example sentence for deed."
    },
    {
        "word": "bury",
        "phonetic": "/ˈberi/",
        "definition": "埋葬；葬；埋葬",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for bury."
    },
    {
        "word": "cent",
        "phonetic": "/sent/",
        "definition": "分；分币",
        "partOfSpeech": "n.",
        "example": "Example sentence for cent."
    },
    {
        "word": "coast",
        "phonetic": "/kəʊst/",
        "definition": "海岸；海滨",
        "partOfSpeech": "n.",
        "example": "Example sentence for coast."
    },
    {
        "word": "inch",
        "phonetic": "/ɪntʃ/",
        "definition": "英寸；少量；短距离",
        "partOfSpeech": "n.",
        "example": "Example sentence for inch."
    },
    {
        "word": "envelope",
        "phonetic": "/ˈenvələʊp/",
        "definition": "信封",
        "partOfSpeech": "n.",
        "example": "Example sentence for envelope."
    },
    {
        "word": "handkerchief",
        "phonetic": "/ˈhæŋkətʃɪf/",
        "definition": "手帕；纸巾",
        "partOfSpeech": "n.",
        "example": "Example sentence for handkerchief."
    },
    {
        "word": "regular",
        "phonetic": "/ˈregjələ(r)/",
        "definition": "定期的；经常的；常客",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for regular."
    },
    {
        "word": "model",
        "phonetic": "/ˈmɒdl/",
        "definition": "模型；模范；模特儿；做模型；模范的",
        "partOfSpeech": "n./v./adj.",
        "example": "Example sentence for model."
    },
    {
        "word": "pleasure",
        "phonetic": "/ˈpleʒə(r)/",
        "definition": "愉快；快乐；乐事；满足；娱乐",
        "partOfSpeech": "n.",
        "example": "Example sentence for pleasure."
    },
    {
        "word": "pot",
        "phonetic": "/pɒt/",
        "definition": "锅；壶；罐",
        "partOfSpeech": "n.",
        "example": "Example sentence for pot."
    },
    {
        "word": "length",
        "phonetic": "/leŋθ/",
        "definition": "长；长度；一段；篇幅",
        "partOfSpeech": "n.",
        "example": "Example sentence for length."
    },
    {
        "word": "plain",
        "phonetic": "/pleɪn/",
        "definition": "清楚的；朴素的；平凡的；坦诚的；平原",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for plain."
    },
    {
        "word": "nail",
        "phonetic": "/neɪl/",
        "definition": "指甲；趾甲；钉；钉牢",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for nail."
    },
    {
        "word": "sweater",
        "phonetic": "/ˈswetə(r)/",
        "definition": "毛绒衣；针织衫",
        "partOfSpeech": "n.",
        "example": "Example sentence for sweater."
    },
    {
        "word": "patent",
        "phonetic": "/ˈpætnt/",
        "definition": "专利权；明显的；有专利的；获得专利权",
        "partOfSpeech": "n./adj./v.",
        "example": "Example sentence for patent."
    },
    {
        "word": "treasure",
        "phonetic": "/ˈtreʒə(r)/",
        "definition": "珠宝；财富；宝物；珍视；珍藏",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for treasure."
    },
    {
        "word": "shade",
        "phonetic": "/ʃeɪd/",
        "definition": "阴凉处；遮光物；暗部；为...遮阳",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for shade."
    },
    {
        "word": "tale",
        "phonetic": "/teɪl/",
        "definition": "故事；传说",
        "partOfSpeech": "n.",
        "example": "Example sentence for tale."
    },
    {
        "word": "branch",
        "phonetic": "/braːntʃ/",
        "definition": "树枝；分支；支路；分开；分岔",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for branch."
    },
    {
        "word": "bush",
        "phonetic": "/bʊʃ/",
        "definition": "灌木；灌木丛；荒野",
        "partOfSpeech": "n.",
        "example": "Example sentence for bush."
    },
    {
        "word": "laboratory",
        "phonetic": "/ləˈbɒrətri/",
        "definition": "（亦作lab）实验室；研究所",
        "partOfSpeech": "n.",
        "example": "Example sentence for laboratory."
    },
    {
        "word": "shelf",
        "phonetic": "/ʃelf/",
        "definition": "架子；搁板；大陆架",
        "partOfSpeech": "n.",
        "example": "Example sentence for shelf."
    },
    {
        "word": "Internet",
        "phonetic": "/ˈɪntənet/",
        "definition": "互联网；因特网",
        "partOfSpeech": "n.",
        "example": "Example sentence for Internet."
    },
    {
        "word": "within",
        "phonetic": "/wɪˈðɪn/",
        "definition": "在...之内；在内部",
        "partOfSpeech": "prep./adv.",
        "example": "Example sentence for within."
    },
    {
        "word": "temper",
        "phonetic": "/ˈtempə(r)/",
        "definition": "脾气；怒气；情绪；使缓和；使温和",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for temper."
    },
    {
        "word": "soldier",
        "phonetic": "/ˈsəʊldʒə(r)/",
        "definition": "军人；士兵；战士",
        "partOfSpeech": "n.",
        "example": "Example sentence for soldier."
    },
    {
        "word": "prison",
        "phonetic": "/ˈprɪzn/",
        "definition": "监狱；监禁",
        "partOfSpeech": "n.",
        "example": "Example sentence for prison."
    },
    {
        "word": "medicine",
        "phonetic": "/ˈmedɪsn/",
        "definition": "药；医学",
        "partOfSpeech": "n.",
        "example": "Example sentence for medicine."
    },
    {
        "word": "sort",
        "phonetic": "/sɔːt/",
        "definition": "种类；分类；整理；妥善处理",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for sort."
    },
    {
        "word": "throughout",
        "phonetic": "/θruːˈaʊt/",
        "definition": "贯穿；遍及；到处",
        "partOfSpeech": "prep./adv.",
        "example": "Example sentence for throughout."
    },
    {
        "word": "sweep",
        "phonetic": "/swiːp/",
        "definition": "扫；打扫；扫过",
        "partOfSpeech": "v.",
        "example": "Example sentence for sweep."
    },
    {
        "word": "seize",
        "phonetic": "/siːz/",
        "definition": "抓住；逮捕；夺取",
        "partOfSpeech": "v.",
        "example": "Example sentence for seize."
    },
    {
        "word": "otherwise",
        "phonetic": "/ˈʌðəwaɪz/",
        "definition": "否则；要不然；另外",
        "partOfSpeech": "adv.",
        "example": "Example sentence for otherwise."
    },
    {
        "word": "pleasant",
        "phonetic": "/ˈpleznt/",
        "definition": "令人愉快的；友好的；可喜的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for pleasant."
    },
    {
        "word": "needle",
        "phonetic": "/ˈniːdl/",
        "definition": "针；编制针；指针；松针；针头",
        "partOfSpeech": "n.",
        "example": "Example sentence for needle."
    },
    {
        "word": "proper",
        "phonetic": "/ˈprɒpə(r)/",
        "definition": "正确的；恰当的；合乎体统的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for proper."
    },
    {
        "word": "mouth",
        "phonetic": "/maʊθ/",
        "definition": "嘴；口；出入口",
        "partOfSpeech": "n.",
        "example": "Example sentence for mouth."
    },
    {
        "word": "sail",
        "phonetic": "/seɪl/",
        "definition": "帆；船；航行",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for sail."
    },
    {
        "word": "hatch",
        "phonetic": "/hætʃ/",
        "definition": "孵出；孵化；策划；舱口；舱门",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for hatch."
    },
    {
        "word": "flow",
        "phonetic": "/fləʊ/",
        "definition": "流动；流通；流动；流畅",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for flow."
    },
    {
        "word": "peach",
        "phonetic": "/piːtʃ/",
        "definition": "桃子；桃红色；桃红色的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for peach."
    },
    {
        "word": "fist",
        "phonetic": "/fɪst/",
        "definition": "拳头",
        "partOfSpeech": "n.",
        "example": "Example sentence for fist."
    },
    {
        "word": "lip",
        "phonetic": "/lɪp/",
        "definition": "嘴唇；边沿",
        "partOfSpeech": "n.",
        "example": "Example sentence for lip."
    },
    {
        "word": "seed",
        "phonetic": "/siːd/",
        "definition": "种子；籽；萌芽；起源",
        "partOfSpeech": "n.",
        "example": "Example sentence for seed."
    },
    {
        "word": "particular",
        "phonetic": "/pəˈtɪkjələr/",
        "definition": "特殊的；特定的；挑剔的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for particular."
    },
    {
        "word": "mailbox",
        "phonetic": "/ˈmeɪlbɒks/",
        "definition": "邮筒；信箱；电子邮箱",
        "partOfSpeech": "n.",
        "example": "Example sentence for mailbox."
    },
    {
        "word": "code",
        "phonetic": "/kəʊd/",
        "definition": "密码；道德准则；法典；为...编码",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for code."
    },
    {
        "word": "boil",
        "phonetic": "/bɔɪl/",
        "definition": "（使）沸腾；煮沸；烧开",
        "partOfSpeech": "v.",
        "example": "Example sentence for boil."
    },
    {
        "word": "district",
        "phonetic": "/ˈdɪstrɪkt/",
        "definition": "区；地区；区域",
        "partOfSpeech": "n.",
        "example": "Example sentence for district."
    },
    {
        "word": "cottage",
        "phonetic": "/ˈkɒtɪdʒ/",
        "definition": "村舍；小屋",
        "partOfSpeech": "n.",
        "example": "Example sentence for cottage."
    },
    {
        "word": "hereby",
        "phonetic": "/ˌhɪəˈbaɪ/",
        "definition": "特此；以此",
        "partOfSpeech": "adv.",
        "example": "Example sentence for hereby."
    },
    {
        "word": "jail",
        "phonetic": "/dʒeɪl/",
        "definition": "监狱；监禁",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for jail."
    },
    {
        "word": "sketch",
        "phonetic": "/sketʃ/",
        "definition": "画素描；概述；素描；小品；概述",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for sketch."
    },
    {
        "word": "thought",
        "phonetic": "/θɔːt/",
        "definition": "思想；思考；想法；关心",
        "partOfSpeech": "n.",
        "example": "Example sentence for thought."
    },
    {
        "word": "stair",
        "phonetic": "/steə(r)/",
        "definition": "楼梯",
        "partOfSpeech": "n.",
        "example": "Example sentence for stair."
    },
    {
        "word": "iron",
        "phonetic": "/ˈaɪən/",
        "definition": "铁；熨斗；熨；烫平；坚强的",
        "partOfSpeech": "n./v./adj.",
        "example": "Example sentence for iron."
    },
    {
        "word": "tap",
        "phonetic": "/tæp/",
        "definition": "水龙头；轻敲；轻拍；轻叩；开发",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for tap."
    },
    {
        "word": "upward",
        "phonetic": "/ˈʌpwəd/",
        "definition": "向上的；上升的；向上",
        "partOfSpeech": "adj./adv.",
        "example": "Example sentence for upward."
    },
    {
        "word": "tight",
        "phonetic": "/taɪt/",
        "definition": "紧的；牢固的；绷紧的；严厉的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for tight."
    },
    {
        "word": "surface",
        "phonetic": "/ˈsɜːfɪs/",
        "definition": "表面；表层；外观",
        "partOfSpeech": "n.",
        "example": "Example sentence for surface."
    },
    {
        "word": "physics",
        "phonetic": "/ˈfɪzɪks/",
        "definition": "物理学",
        "partOfSpeech": "n.",
        "example": "Example sentence for physics."
    },
    {
        "word": "sight",
        "phonetic": "/saɪt/",
        "definition": "视力；视觉；情景；景点",
        "partOfSpeech": "n.",
        "example": "Example sentence for sight."
    },
    {
        "word": "path",
        "phonetic": "/paːθ/",
        "definition": "路径；小道；道路",
        "partOfSpeech": "n.",
        "example": "Example sentence for path."
    },
    {
        "word": "narrow",
        "phonetic": "/ˈnærəʊ/",
        "definition": "狭窄的；狭隘的；勉强的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for narrow."
    },
    {
        "word": "ceiling",
        "phonetic": "/ˈsiːlɪŋ/",
        "definition": "天花板；顶棚；上限",
        "partOfSpeech": "n.",
        "example": "Example sentence for ceiling."
    },
    {
        "word": "accept",
        "phonetic": "/əkˈsept/",
        "definition": "接受；忍受；同意",
        "partOfSpeech": "v.",
        "example": "Example sentence for accept."
    },
    {
        "word": "diet",
        "phonetic": "/ˈdaɪət/",
        "definition": "饮食；节食",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for diet."
    },
    {
        "word": "pledge",
        "phonetic": "/pledʒ/",
        "definition": "正式承诺；使保证；保证；誓言",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for pledge."
    },
    {
        "word": "servant",
        "phonetic": "/ˈsɜːvənt/",
        "definition": "仆人；佣人；职员",
        "partOfSpeech": "n.",
        "example": "Example sentence for servant."
    },
    {
        "word": "metal",
        "phonetic": "/ˈmetl/",
        "definition": "金属",
        "partOfSpeech": "n.",
        "example": "Example sentence for metal."
    },
    {
        "word": "phrase",
        "phonetic": "/freɪz/",
        "definition": "短语；词组；成语；惯用语",
        "partOfSpeech": "n.",
        "example": "Example sentence for phrase."
    },
    {
        "word": "telegram",
        "phonetic": "/ˈtelɪgræm/",
        "definition": "电报",
        "partOfSpeech": "n.",
        "example": "Example sentence for telegram."
    },
    {
        "word": "steak",
        "phonetic": "/steɪk/",
        "definition": "牛排；肉排；鱼排",
        "partOfSpeech": "n.",
        "example": "Example sentence for steak."
    },
    {
        "word": "ski",
        "phonetic": "/skiː/",
        "definition": "滑雪",
        "partOfSpeech": "v.",
        "example": "Example sentence for ski."
    },
    {
        "word": "technical",
        "phonetic": "/ˈteknɪkl/",
        "definition": "技术的；工艺的；专业的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for technical."
    },
    {
        "word": "puzzle",
        "phonetic": "/ˈpʌzl/",
        "definition": "谜；智力游戏；难题；迷惑；使困惑",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for puzzle."
    },
    {
        "word": "spoon",
        "phonetic": "/spuːn/",
        "definition": "匙；勺子；一匙的量",
        "partOfSpeech": "n.",
        "example": "Example sentence for spoon."
    },
    {
        "word": "pearl",
        "phonetic": "/pɜːl/",
        "definition": "珍珠",
        "partOfSpeech": "n.",
        "example": "Example sentence for pearl."
    },
    {
        "word": "upstairs",
        "phonetic": "/ˌʌpˈsteəz/",
        "definition": "在楼上；往楼上；楼上的；楼上",
        "partOfSpeech": "adv./adj./n.",
        "example": "Example sentence for upstairs."
    },
    {
        "word": "thief",
        "phonetic": "/θiːf/",
        "definition": "小偷；贼",
        "partOfSpeech": "n.",
        "example": "Example sentence for thief."
    },
    {
        "word": "pipe",
        "phonetic": "/paɪp/",
        "definition": "管子；管道；烟斗；管乐",
        "partOfSpeech": "n.",
        "example": "Example sentence for pipe."
    },
    {
        "word": "broad",
        "phonetic": "/brɔːd/",
        "definition": "宽阔的；广泛的；概括的；辽阔的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for broad."
    },
    {
        "word": "port",
        "phonetic": "/pɔːt/",
        "definition": "港；港口；港口城市",
        "partOfSpeech": "n.",
        "example": "Example sentence for port."
    },
    {
        "word": "opposite",
        "phonetic": "/ˈɒpəzɪt/",
        "definition": "对面的；队里的人（物）；在...对面",
        "partOfSpeech": "adj./n./prep.",
        "example": "Example sentence for opposite."
    },
    {
        "word": "heat",
        "phonetic": "/hiːt/",
        "definition": "热；温度；变热；加热",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for heat."
    },
    {
        "word": "pupil",
        "phonetic": "/ˈpjuːpl/",
        "definition": "学生；小学生；门徒；瞳孔",
        "partOfSpeech": "n.",
        "example": "Example sentence for pupil."
    },
    {
        "word": "saw",
        "phonetic": "/sɔː/",
        "definition": "锯",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for saw."
    },
    {
        "word": "fair",
        "phonetic": "/feə(r)/",
        "definition": "公平的；公正的；适当的；集市",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for fair."
    },
    {
        "word": "click",
        "phonetic": "/klɪk/",
        "definition": "点击；（使发出）咔嗒声",
        "partOfSpeech": "v.",
        "example": "Example sentence for click."
    },
    {
        "word": "goat",
        "phonetic": "/gəʊt/",
        "definition": "山羊",
        "partOfSpeech": "n.",
        "example": "Example sentence for goat."
    },
    {
        "word": "dozen",
        "phonetic": "/ˈdʌzn/",
        "definition": "十几个；一打；许多",
        "partOfSpeech": "n.",
        "example": "Example sentence for dozen."
    },
    {
        "word": "castle",
        "phonetic": "/ˈkaːsl/",
        "definition": "城堡",
        "partOfSpeech": "n.",
        "example": "Example sentence for castle."
    },
    {
        "word": "camp",
        "phonetic": "/kæmp/",
        "definition": "营地；兵营；宿营",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for camp."
    },
    {
        "word": "equal",
        "phonetic": "/ˈiːkwəl/",
        "definition": "相等的；平等的；能胜任的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for equal."
    },
    {
        "word": "cock",
        "phonetic": "/kɒk/",
        "definition": "公鸡；雄禽",
        "partOfSpeech": "n.",
        "example": "Example sentence for cock."
    },
    {
        "word": "blame",
        "phonetic": "/bleɪm/",
        "definition": "责怪；把...归咎于；责任",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for blame."
    },
    {
        "word": "dial",
        "phonetic": "/ˈdaɪəl/",
        "definition": "拨号；拨（电话号码）；表盘；刻度盘",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for dial."
    },
    {
        "word": "chaos",
        "phonetic": "/ˈkeɪɒs/",
        "definition": "混乱；杂乱；紊乱",
        "partOfSpeech": "n.",
        "example": "Example sentence for chaos."
    },
    {
        "word": "hack",
        "phonetic": "/hæk/",
        "definition": "砍；劈；非法侵入；砍；雇佣文人",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for hack."
    },
    {
        "word": "slave",
        "phonetic": "/sleɪv/",
        "definition": "奴隶；苦干",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for slave."
    },
    {
        "word": "tongue",
        "phonetic": "/tʌŋ/",
        "definition": "舌头；语言；说话方式",
        "partOfSpeech": "n.",
        "example": "Example sentence for tongue."
    },
    {
        "word": "tire",
        "phonetic": "/ˈtaɪə(r)/",
        "definition": "（使）疲劳；疲倦；轮胎",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for tire."
    },
    {
        "word": "bitter",
        "phonetic": "/ˈbɪtə(r)/",
        "definition": "苦的；痛苦的；怨恨的；严寒的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for bitter."
    },
    {
        "word": "button",
        "phonetic": "/ˈbʌtn/",
        "definition": "纽扣；按钮；徽章；用纽扣扣上",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for button."
    },
    {
        "word": "hall",
        "phonetic": "/hɔːl/",
        "definition": "门厅；过道；走廊",
        "partOfSpeech": "n.",
        "example": "Example sentence for hall."
    },
    {
        "word": "drown",
        "phonetic": "/draʊn/",
        "definition": "淹死；溺死；淹没",
        "partOfSpeech": "v.",
        "example": "Example sentence for drown."
    },
    {
        "word": "cell",
        "phonetic": "/sel/",
        "definition": "细胞；小房间；牢房",
        "partOfSpeech": "n.",
        "example": "Example sentence for cell."
    },
    {
        "word": "party",
        "phonetic": "/ˈpaːti/",
        "definition": "聚会；党；党派",
        "partOfSpeech": "n.",
        "example": "Example sentence for party."
    },
    {
        "word": "wage",
        "phonetic": "/weɪdʒ/",
        "definition": "工资；工钱",
        "partOfSpeech": "n.",
        "example": "Example sentence for wage."
    },
    {
        "word": "flight",
        "phonetic": "/flaɪt/",
        "definition": "航班；飞行；逃避",
        "partOfSpeech": "n.",
        "example": "Example sentence for flight."
    },
    {
        "word": "fence",
        "phonetic": "/fens/",
        "definition": "栅栏；障碍物",
        "partOfSpeech": "n.",
        "example": "Example sentence for fence."
    },
    {
        "word": "affair",
        "phonetic": "/əˈfeə(r)/",
        "definition": "事情；事件；暧昧关系",
        "partOfSpeech": "n.",
        "example": "Example sentence for affair."
    },
    {
        "word": "chalk",
        "phonetic": "/tʃɔːk/",
        "definition": "粉笔",
        "partOfSpeech": "n.",
        "example": "Example sentence for chalk."
    },
    {
        "word": "bend",
        "phonetic": "/bend/",
        "definition": "（使）倾斜；弯曲；弯腰",
        "partOfSpeech": "v.",
        "example": "Example sentence for bend."
    },
    {
        "word": "cough",
        "phonetic": "/kɒf/",
        "definition": "咳嗽",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for cough."
    },
    {
        "word": "chain",
        "phonetic": "/tʃeɪn/",
        "definition": "链；链条；一连串；用锁链拴",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for chain."
    },
    {
        "word": "operation",
        "phonetic": "/ˌɒpəˈreɪʃn/",
        "definition": "操作；手术；运算；行动；运转",
        "partOfSpeech": "n.",
        "example": "Example sentence for operation."
    },
    {
        "word": "throw",
        "phonetic": "/θrəʊ/",
        "definition": "投；抛；掷；扔",
        "partOfSpeech": "v.",
        "example": "Example sentence for throw."
    },
    {
        "word": "slip",
        "phonetic": "/slɪp/",
        "definition": "滑倒；脱落；下降；溜走；陷入",
        "partOfSpeech": "v.",
        "example": "Example sentence for slip."
    },
    {
        "word": "disk",
        "phonetic": "/dɪsk/",
        "definition": "（亦作disc）磁盘",
        "partOfSpeech": "n.",
        "example": "Example sentence for disk."
    },
    {
        "word": "league",
        "phonetic": "/liːg/",
        "definition": "同盟；联盟；联合会；级别；水平",
        "partOfSpeech": "n.",
        "example": "Example sentence for league."
    },
    {
        "word": "corn",
        "phonetic": "/kɔːn/",
        "definition": "（英）谷物；（美）玉米",
        "partOfSpeech": "n.",
        "example": "Example sentence for corn."
    },
    {
        "word": "fetch",
        "phonetic": "/fetʃ/",
        "definition": "拿来；请来；接来；卖得",
        "partOfSpeech": "v.",
        "example": "Example sentence for fetch."
    },
    {
        "word": "haul",
        "phonetic": "/hɔːl/",
        "definition": "拖；拉；用力缓慢挪动到；大批赃物",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for haul."
    },
    {
        "word": "situation",
        "phonetic": "/ˌsɪtʃuˈeɪʃn/",
        "definition": "形势；情况；位置",
        "partOfSpeech": "n.",
        "example": "Example sentence for situation."
    },
    {
        "word": "Olympic",
        "phonetic": "/əˈlɪmpɪk/",
        "definition": "奥林匹克运动会的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for Olympic."
    },
    {
        "word": "poll",
        "phonetic": "/pəʊl/",
        "definition": "民意测验；计票；投票数；获得（票数）",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for poll."
    },
    {
        "word": "haunt",
        "phonetic": "/hɔːnt/",
        "definition": "出没；难以忘却；常去的场所",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for haunt."
    },
    {
        "word": "church",
        "phonetic": "/tʃɜːtʃ/",
        "definition": "教堂；礼拜堂；礼拜；教派",
        "partOfSpeech": "n.",
        "example": "Example sentence for church."
    },
    {
        "word": "dare",
        "phonetic": "/deə(r)/",
        "definition": "敢；胆敢；挑战；激将",
        "partOfSpeech": "v./aux./n.",
        "example": "Example sentence for dare."
    },
    {
        "word": "broadcast",
        "phonetic": "/ˈbrɔːdkaːst/",
        "definition": "广播；播送；散布",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for broadcast."
    },
    {
        "word": "solid",
        "phonetic": "/ˈsɒlɪd/",
        "definition": "固体的；结实的；可靠的；固体",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for solid."
    },
    {
        "word": "altogether",
        "phonetic": "/ˌɔːltəˈgeðə(r)/",
        "definition": "全部地；完全地；总共；总而言之",
        "partOfSpeech": "adv.",
        "example": "Example sentence for altogether."
    },
    {
        "word": "bite",
        "phonetic": "/baɪt/",
        "definition": "咬；叮；咬饵；上钩",
        "partOfSpeech": "v.",
        "example": "Example sentence for bite."
    },
    {
        "word": "obey",
        "phonetic": "/əˈbeɪ/",
        "definition": "服从；遵守",
        "partOfSpeech": "v.",
        "example": "Example sentence for obey."
    },
    {
        "word": "plough",
        "phonetic": "/plaʊ/",
        "definition": "犁；犁；耕",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for plough."
    },
    {
        "word": "edit",
        "phonetic": "/ˈedɪt/",
        "definition": "编辑；校订；剪辑；主编；编辑",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for edit."
    },
    {
        "word": "quality",
        "phonetic": "/ˈkwɒləti/",
        "definition": "质量；品质；特性",
        "partOfSpeech": "n.",
        "example": "Example sentence for quality."
    },
    {
        "word": "fever",
        "phonetic": "/ˈfiːvə(r)/",
        "definition": "发烧；发热；激动不安",
        "partOfSpeech": "n.",
        "example": "Example sentence for fever."
    },
    {
        "word": "presently",
        "phonetic": "/ˈprezntli/",
        "definition": "不久；目前",
        "partOfSpeech": "adv.",
        "example": "Example sentence for presently."
    },
    {
        "word": "plantation",
        "phonetic": "/plaːnˈteɪʃn/",
        "definition": "种植园；人造林",
        "partOfSpeech": "n.",
        "example": "Example sentence for plantation."
    },
    {
        "word": "attic",
        "phonetic": "/ˈætɪk/",
        "definition": "阁楼；顶楼",
        "partOfSpeech": "n.",
        "example": "Example sentence for attic."
    },
    {
        "word": "bulletin",
        "phonetic": "/ˈbʊlətɪn/",
        "definition": "新闻简报；公告",
        "partOfSpeech": "n.",
        "example": "Example sentence for bulletin."
    },
    {
        "word": "discrimination",
        "phonetic": "/dɪˌskrɪmɪˈneɪʃn/",
        "definition": "歧视；辨别；区别；识别",
        "partOfSpeech": "n.",
        "example": "Example sentence for discrimination."
    },
    {
        "word": "marsh",
        "phonetic": "/maːʃ/",
        "definition": "沼泽；湿地",
        "partOfSpeech": "n.",
        "example": "Example sentence for marsh."
    },
    {
        "word": "pine",
        "phonetic": "/paɪn/",
        "definition": "松树；松木；悲伤；难过",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for pine."
    },
    {
        "word": "breadth",
        "phonetic": "/bredθ/",
        "definition": "宽度；阔度；广泛",
        "partOfSpeech": "n.",
        "example": "Example sentence for breadth."
    },
    {
        "word": "route",
        "phonetic": "/ruːt/",
        "definition": "路线；途径",
        "partOfSpeech": "n.",
        "example": "Example sentence for route."
    },
    {
        "word": "marathon",
        "phonetic": "/ˈmærəθən/",
        "definition": "马拉松赛跑；马拉松式的活动",
        "partOfSpeech": "n.",
        "example": "Example sentence for marathon."
    },
    {
        "word": "ash",
        "phonetic": "/æʃ/",
        "definition": "灰；灰烬；骨灰",
        "partOfSpeech": "n.",
        "example": "Example sentence for ash."
    },
    {
        "word": "brandy",
        "phonetic": "/ˈbrændi/",
        "definition": "白兰地（酒）",
        "partOfSpeech": "n.",
        "example": "Example sentence for brandy."
    },
    {
        "word": "lid",
        "phonetic": "/lɪd/",
        "definition": "盖子",
        "partOfSpeech": "n.",
        "example": "Example sentence for lid."
    },
    {
        "word": "brag",
        "phonetic": "/bræg/",
        "definition": "吹嘘；夸耀",
        "partOfSpeech": "v.",
        "example": "Example sentence for brag."
    },
    {
        "word": "column",
        "phonetic": "/ˈkɒləm/",
        "definition": "柱；支柱；圆柱；栏；专栏",
        "partOfSpeech": "n.",
        "example": "Example sentence for column."
    },
    {
        "word": "boom",
        "phonetic": "/buːm/",
        "definition": "繁荣；激增；繁荣昌盛；轰鸣",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for boom."
    },
    {
        "word": "rumour",
        "phonetic": "/ˈruːmə(r)/",
        "definition": "（亦作rumor）谣言",
        "partOfSpeech": "n.",
        "example": "Example sentence for rumour."
    },
    {
        "word": "tube",
        "phonetic": "/tjuːb/",
        "definition": "管；管状物；软管",
        "partOfSpeech": "n.",
        "example": "Example sentence for tube."
    },
    {
        "word": "colony",
        "phonetic": "/ˈkɒləni/",
        "definition": "殖民地；群；群体",
        "partOfSpeech": "n.",
        "example": "Example sentence for colony."
    },
    {
        "word": "blur",
        "phonetic": "/blɜː(r)/",
        "definition": "（使）模糊不清；模糊形状",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for blur."
    },
    {
        "word": "physicist",
        "phonetic": "/ˈfɪzɪsɪst/",
        "definition": "物理学家",
        "partOfSpeech": "n.",
        "example": "Example sentence for physicist."
    },
    {
        "word": "arrow",
        "phonetic": "/ˈærəʊ/",
        "definition": "箭；箭头",
        "partOfSpeech": "n.",
        "example": "Example sentence for arrow."
    },
    {
        "word": "terror",
        "phonetic": "/ˈterə(r)/",
        "definition": "恐怖；惊骇；小捣蛋",
        "partOfSpeech": "n.",
        "example": "Example sentence for terror."
    },
    {
        "word": "approval",
        "phonetic": "/əˈpruːvl/",
        "definition": "赞成；同意；批准",
        "partOfSpeech": "n.",
        "example": "Example sentence for approval."
    },
    {
        "word": "portable",
        "phonetic": "/ˈpɔːtəbl/",
        "definition": "轻便的；手提的；便携式的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for portable."
    },
    {
        "word": "trunk",
        "phonetic": "/trʌŋk/",
        "definition": "树干；大衣箱；象鼻；躯干",
        "partOfSpeech": "n.",
        "example": "Example sentence for trunk."
    },
    {
        "word": "ancestor",
        "phonetic": "/ˈænsestə(r)/",
        "definition": "祖宗；祖先",
        "partOfSpeech": "n.",
        "example": "Example sentence for ancestor."
    },
    {
        "word": "horizontal",
        "phonetic": "/ˌhɒrɪˈzɒntl/",
        "definition": "水平的；横的；水平位置；水平线",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for horizontal."
    },
    {
        "word": "thunder",
        "phonetic": "/ˈθʌndə(r)/",
        "definition": "雷（声）；打雷；怒吼",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for thunder."
    },
    {
        "word": "imperial",
        "phonetic": "/ɪmˈpɪriəl/",
        "definition": "帝国的；（度量衡）英制的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for imperial."
    },
    {
        "word": "jewel",
        "phonetic": "/ˈdʒuːəl/",
        "definition": "宝石；珠宝首饰；宝贝",
        "partOfSpeech": "n.",
        "example": "Example sentence for jewel."
    },
    {
        "word": "insect",
        "phonetic": "/ˈɪnsekt/",
        "definition": "昆虫",
        "partOfSpeech": "n.",
        "example": "Example sentence for insect."
    },
    {
        "word": "knit",
        "phonetic": "/nɪt/",
        "definition": "编织；（使）紧凑",
        "partOfSpeech": "v.",
        "example": "Example sentence for knit."
    },
    {
        "word": "incidence",
        "phonetic": "/ˈɪnsɪdəns/",
        "definition": "发生率；发生范围",
        "partOfSpeech": "n.",
        "example": "Example sentence for incidence."
    },
    {
        "word": "Christ",
        "phonetic": "/kraɪst/",
        "definition": "基督；耶稣基督",
        "partOfSpeech": "n.",
        "example": "Example sentence for Christ."
    },
    {
        "word": "Christian",
        "phonetic": "/ˈkrɪstʃən/",
        "definition": "基督教徒；基督教的；基督教徒的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for Christian."
    },
    {
        "word": "infant",
        "phonetic": "/ˈɪnfənt/",
        "definition": "婴儿；幼儿；供婴幼儿用的；初期的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for infant."
    },
    {
        "word": "troublesome",
        "phonetic": "/ˈtrʌblsəm/",
        "definition": "令人烦恼的；引起麻烦的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for troublesome."
    },
    {
        "word": "indication",
        "phonetic": "/ˌɪndɪˈkeɪʃn/",
        "definition": "迹象；表示；表明",
        "partOfSpeech": "n.",
        "example": "Example sentence for indication."
    },
    {
        "word": "pillar",
        "phonetic": "/ˈpɪlə(r)/",
        "definition": "柱子；核心；支柱",
        "partOfSpeech": "n.",
        "example": "Example sentence for pillar."
    },
    {
        "word": "industrialize",
        "phonetic": "/ɪnˈdʌstriəlaɪz/",
        "definition": "（使）工业化",
        "partOfSpeech": "v.",
        "example": "Example sentence for industrialize."
    },
    {
        "word": "indirect",
        "phonetic": "/ˌɪndəˈrekt/",
        "definition": "间接的；迂回的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for indirect."
    },
    {
        "word": "gang",
        "phonetic": "/gæŋ/",
        "definition": "帮；一伙；一群",
        "partOfSpeech": "n.",
        "example": "Example sentence for gang."
    },
    {
        "word": "thumb",
        "phonetic": "/θʌm/",
        "definition": "拇指；示意要求搭车",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for thumb."
    },
    {
        "word": "decoration",
        "phonetic": "/ˌdekəˈreɪʃn/",
        "definition": "装饰；装饰品",
        "partOfSpeech": "n.",
        "example": "Example sentence for decoration."
    },
    {
        "word": "fuss",
        "phonetic": "/fʌs/",
        "definition": "大惊小怪；大发牢骚；过分关心；瞎忙活",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for fuss."
    },
    {
        "word": "deck",
        "phonetic": "/dek/",
        "definition": "甲板；舱面；层面；装饰",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for deck."
    },
    {
        "word": "portrait",
        "phonetic": "/ˈpɔːtreɪt/",
        "definition": "肖像；描绘",
        "partOfSpeech": "n.",
        "example": "Example sentence for portrait."
    },
    {
        "word": "funeral",
        "phonetic": "/ˈfjuːnərəl/",
        "definition": "葬礼；丧礼",
        "partOfSpeech": "n.",
        "example": "Example sentence for funeral."
    },
    {
        "word": "theoretical",
        "phonetic": "/ˌθɪəˈretɪkl/",
        "definition": "理论（上）的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for theoretical."
    },
    {
        "word": "customs",
        "phonetic": "/ˈkʌstəmz/",
        "definition": "海关；关税",
        "partOfSpeech": "n.",
        "example": "Example sentence for customs."
    },
    {
        "word": "operational",
        "phonetic": "/ˌɒpəˈreɪʃənl/",
        "definition": "操作上的；可使用的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for operational."
    },
    {
        "word": "operator",
        "phonetic": "/ˈɒpəreɪtə(r)/",
        "definition": "操作人员；接线员；经营者",
        "partOfSpeech": "n.",
        "example": "Example sentence for operator."
    },
    {
        "word": "frost",
        "phonetic": "/frɒst/",
        "definition": "霜；严寒天气；冰冻（期）；（使）结霜",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for frost."
    },
    {
        "word": "database",
        "phonetic": "/ˈdeɪtəbeɪs/",
        "definition": "资料库；数据库",
        "partOfSpeech": "n.",
        "example": "Example sentence for database."
    },
    {
        "word": "rope",
        "phonetic": "/rəʊp/",
        "definition": "粗绳；绳索；用绳捆",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for rope."
    },
    {
        "word": "trim",
        "phonetic": "/trɪm/",
        "definition": "整齐的；苗条的；修剪；装饰（物）",
        "partOfSpeech": "adj./v./n.",
        "example": "Example sentence for trim."
    },
    {
        "word": "freight",
        "phonetic": "/freɪt/",
        "definition": "货运；货物；货运",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for freight."
    },
    {
        "word": "crown",
        "phonetic": "/kraʊn/",
        "definition": "王冠；冕；花冠；桂冠；冠军",
        "partOfSpeech": "n.",
        "example": "Example sentence for crown."
    },
    {
        "word": "ministry",
        "phonetic": "/ˈmɪnɪstri/",
        "definition": "（政府的）部；神职；牧师职位",
        "partOfSpeech": "n.",
        "example": "Example sentence for ministry."
    },
    {
        "word": "clay",
        "phonetic": "/kleɪ/",
        "definition": "粘土；泥土",
        "partOfSpeech": "n.",
        "example": "Example sentence for clay."
    },
    {
        "word": "fortunately",
        "phonetic": "/ˈfɔːtʃənətli/",
        "definition": "幸运地",
        "partOfSpeech": "adv.",
        "example": "Example sentence for fortunately."
    },
    {
        "word": "thrust",
        "phonetic": "/θrʌst/",
        "definition": "插；刺；猛推；插；戳；推力；要点",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for thrust."
    },
    {
        "word": "claw",
        "phonetic": "/klɔː/",
        "definition": "爪；脚爪；蝥",
        "partOfSpeech": "n.",
        "example": "Example sentence for claw."
    },
    {
        "word": "flock",
        "phonetic": "/flɒk/",
        "definition": "群；一大群；群集；聚集；蜂拥",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for flock."
    },
    {
        "word": "basically",
        "phonetic": "/ˈbeɪsɪkli/",
        "definition": "基本上；从根本上说",
        "partOfSpeech": "adv.",
        "example": "Example sentence for basically."
    },
    {
        "word": "merchant",
        "phonetic": "/ˈmɜːtʃənt/",
        "definition": "商人；批发商",
        "partOfSpeech": "n.",
        "example": "Example sentence for merchant."
    },
    {
        "word": "banquet",
        "phonetic": "/ˈbæŋkwɪt/",
        "definition": "宴会",
        "partOfSpeech": "n.",
        "example": "Example sentence for banquet."
    },
    {
        "word": "classification",
        "phonetic": "/ˌklæsɪfɪˈkeɪʃn/",
        "definition": "分类；分级；类别；等级分类法",
        "partOfSpeech": "n.",
        "example": "Example sentence for classification."
    },
    {
        "word": "zone",
        "phonetic": "/zəʊn/",
        "definition": "地区；区域",
        "partOfSpeech": "n.",
        "example": "Example sentence for zone."
    },
    {
        "word": "explosive",
        "phonetic": "/ɪkˈspləʊsɪv/",
        "definition": "易爆炸的；猛增的；暴躁的；炸药",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for explosive."
    },
    {
        "word": "beard",
        "phonetic": "/bɪəd/",
        "definition": "胡须；络腮胡子",
        "partOfSpeech": "n.",
        "example": "Example sentence for beard."
    },
    {
        "word": "pad",
        "phonetic": "/pæd/",
        "definition": "垫；爪垫；便笺本；填充；轻步行为",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for pad."
    },
    {
        "word": "experimental",
        "phonetic": "/ɪkˌsperɪˈmentl/",
        "definition": "实验性的；试验性的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for experimental."
    },
    {
        "word": "belly",
        "phonetic": "/ˈbeli/",
        "definition": "腹部；肚子；隆起；鼓起",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for belly."
    },
    {
        "word": "trifle",
        "phonetic": "/ˈtraɪfl/",
        "definition": "琐事；有点儿；稍微",
        "partOfSpeech": "n.",
        "example": "Example sentence for trifle."
    },
    {
        "word": "mainland",
        "phonetic": "/ˈmeɪnlænd/",
        "definition": "大陆",
        "partOfSpeech": "n.",
        "example": "Example sentence for mainland."
    },
    {
        "word": "aside",
        "phonetic": "/əˈsaɪd/",
        "definition": "在旁边；撇开；旁白",
        "partOfSpeech": "adv./n.",
        "example": "Example sentence for aside."
    },
    {
        "word": "marshal",
        "phonetic": "/ˈmaːʃl/",
        "definition": "元帅；司仪；执行官；安排",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for marshal."
    },
    {
        "word": "chop",
        "phonetic": "/tʃɒp/",
        "definition": "砍；劈；切碎；削减；降低",
        "partOfSpeech": "v.",
        "example": "Example sentence for chop."
    },
    {
        "word": "revolutionary",
        "phonetic": "/ˌrevəˈluːʃənəri/",
        "definition": "革命的；革命者",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for revolutionary."
    },
    {
        "word": "exceedingly",
        "phonetic": "/ɪkˈsiːdɪŋli/",
        "definition": "非常；极其",
        "partOfSpeech": "adv.",
        "example": "Example sentence for exceedingly."
    },
    {
        "word": "Bible",
        "phonetic": "/ˈbaɪbl/",
        "definition": "基督教的《圣经》",
        "partOfSpeech": "n.",
        "example": "Example sentence for Bible."
    },
    {
        "word": "naturally",
        "phonetic": "/ˈnætʃrəli/",
        "definition": "自然地；天然地；大方地",
        "partOfSpeech": "adv.",
        "example": "Example sentence for naturally."
    },
    {
        "word": "loyalty",
        "phonetic": "/ˈlɔɪəlti/",
        "definition": "忠诚；忠实",
        "partOfSpeech": "n.",
        "example": "Example sentence for loyalty."
    },
    {
        "word": "altitude",
        "phonetic": "/ˈæltɪtjuːd/",
        "definition": "海拔；高度；高处",
        "partOfSpeech": "n.",
        "example": "Example sentence for altitude."
    },
    {
        "word": "emperor",
        "phonetic": "/ˈempərə(r)/",
        "definition": "皇帝",
        "partOfSpeech": "n.",
        "example": "Example sentence for emperor."
    },
    {
        "word": "mystery",
        "phonetic": "/ˈmɪstri/",
        "definition": "神秘（性）；神秘的事物；悬疑（故事）",
        "partOfSpeech": "n.",
        "example": "Example sentence for mystery."
    },
    {
        "word": "ridiculous",
        "phonetic": "/rɪˈdɪkjələs/",
        "definition": "荒谬的；可笑的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for ridiculous."
    },
    {
        "word": "lord",
        "phonetic": "/lɔːd/",
        "definition": "贵族；上帝；（尊称）大人；阁下",
        "partOfSpeech": "n.",
        "example": "Example sentence for lord."
    },
    {
        "word": "alley",
        "phonetic": "/ˈæli/",
        "definition": "小街；小巷；胡同",
        "partOfSpeech": "n.",
        "example": "Example sentence for alley."
    },
    {
        "word": "parcel",
        "phonetic": "/ˈpaːsl/",
        "definition": "包裹；邮包；一块地",
        "partOfSpeech": "n.",
        "example": "Example sentence for parcel."
    },
    {
        "word": "philosopher",
        "phonetic": "/fəˈlɒsəfə(r)/",
        "definition": "哲学家",
        "partOfSpeech": "n.",
        "example": "Example sentence for philosopher."
    },
    {
        "word": "elbow",
        "phonetic": "/ˈelbəʊ/",
        "definition": "肘；肘部；用肘推",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for elbow."
    },
    {
        "word": "psychological",
        "phonetic": "/ˌsaɪkəˈlɒdʒɪkl/",
        "definition": "心理的；心理学上的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for psychological."
    },
    {
        "word": "psychology",
        "phonetic": "/saɪˈkɒlədʒi/",
        "definition": "心理学；心理",
        "partOfSpeech": "n.",
        "example": "Example sentence for psychology."
    },
    {
        "word": "mushroom",
        "phonetic": "/ˈmʌʃrʊm/",
        "definition": "蘑菇；迅速发展；快速增长",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for mushroom."
    },
    {
        "word": "loop",
        "phonetic": "/luːp/",
        "definition": "圈；环；循环；环线",
        "partOfSpeech": "n.",
        "example": "Example sentence for loop."
    },
    {
        "word": "alert",
        "phonetic": "/əˈlɜːt/",
        "definition": "警惕的；机敏的；警戒；使警觉",
        "partOfSpeech": "adj./n./v.",
        "example": "Example sentence for alert."
    },
    {
        "word": "yawn",
        "phonetic": "/jɔːn/",
        "definition": "打哈欠；哈欠",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for yawn."
    },
    {
        "word": "dusk",
        "phonetic": "/dʌsk/",
        "definition": "傍晚；黄昏",
        "partOfSpeech": "n.",
        "example": "Example sentence for dusk."
    },
    {
        "word": "muscle",
        "phonetic": "/ˈmʌsl/",
        "definition": "肌肉；体力；影响力",
        "partOfSpeech": "n.",
        "example": "Example sentence for muscle."
    },
    {
        "word": "lobby",
        "phonetic": "/ˈlɒbi/",
        "definition": "大厅；游说（团体）；游说",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for lobby."
    },
    {
        "word": "drawer",
        "phonetic": "/drɔː(r)/",
        "definition": "抽屉；开票人；出票人",
        "partOfSpeech": "n.",
        "example": "Example sentence for drawer."
    },
    {
        "word": "multiple",
        "phonetic": "/ˈmʌltɪpl/",
        "definition": "多个的；多种的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for multiple."
    },
    {
        "word": "treaty",
        "phonetic": "/ˈtriːti/",
        "definition": "条约；协议；协定",
        "partOfSpeech": "n.",
        "example": "Example sentence for treaty."
    },
    {
        "word": "liquor",
        "phonetic": "/ˈlɪkə(r)/",
        "definition": "烈酒",
        "partOfSpeech": "n.",
        "example": "Example sentence for liquor."
    },
    {
        "word": "quotation",
        "phonetic": "/kwəʊˈteɪʃn/",
        "definition": "报价；引用；引文",
        "partOfSpeech": "n.",
        "example": "Example sentence for quotation."
    },
    {
        "word": "donkey",
        "phonetic": "/ˈdɒŋki/",
        "definition": "驴；笨蛋",
        "partOfSpeech": "n.",
        "example": "Example sentence for donkey."
    },
    {
        "word": "mop",
        "phonetic": "/mɒp/",
        "definition": "拖把；墩布；用布擦掉；用拖把擦干净",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for mop."
    },
    {
        "word": "likewise",
        "phonetic": "/ˈlaɪkwaɪz/",
        "definition": "同样地；也",
        "partOfSpeech": "adv.",
        "example": "Example sentence for likewise."
    },
    {
        "word": "dirt",
        "phonetic": "/dɜːt/",
        "definition": "尘土；污物；污垢",
        "partOfSpeech": "n.",
        "example": "Example sentence for dirt."
    },
    {
        "word": "resume",
        "phonetic": "/rɪˈzjuːm/",
        "definition": "重新开始",
        "partOfSpeech": "v.",
        "example": "Example sentence for resume."
    },
    {
        "word": "lick",
        "phonetic": "/lɪk/",
        "definition": "舔；少量",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for lick."
    },
    {
        "word": "noticeable",
        "phonetic": "/ˈnəʊtɪsəbl/",
        "definition": "显而易见的；显著的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for noticeable."
    },
    {
        "word": "dialect",
        "phonetic": "/ˈdaɪəlekt/",
        "definition": "方言；土语；地方话",
        "partOfSpeech": "n.",
        "example": "Example sentence for dialect."
    },
    {
        "word": "restless",
        "phonetic": "/ˈrestləs/",
        "definition": "坐立不安的；不耐烦的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for restless."
    },
    {
        "word": "leisure",
        "phonetic": "/ˈleʒə(r)/",
        "definition": "空闲；闲暇；空闲的；闲暇的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for leisure."
    },
    {
        "word": "normally",
        "phonetic": "/ˈnɔːməli/",
        "definition": "通常地；正常地；平常地",
        "partOfSpeech": "adv.",
        "example": "Example sentence for normally."
    },
    {
        "word": "wrist",
        "phonetic": "/rɪst/",
        "definition": "手腕；腕关节",
        "partOfSpeech": "n.",
        "example": "Example sentence for wrist."
    },
    {
        "word": "costly",
        "phonetic": "/ˈkɒstli/",
        "definition": "昂贵的；价钱高的；代价高的；损失大的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for costly."
    },
    {
        "word": "religious",
        "phonetic": "/rɪˈlɪdʒəs/",
        "definition": "宗教的；虔诚的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for religious."
    },
    {
        "word": "lease",
        "phonetic": "/liːs/",
        "definition": "租约；出租；租用",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for lease."
    },
    {
        "word": "nonsense",
        "phonetic": "/ˈnɒnsns/",
        "definition": "胡说；废话；愚蠢的行为",
        "partOfSpeech": "n.",
        "example": "Example sentence for nonsense."
    },
    {
        "word": "cop",
        "phonetic": "/kɒp/",
        "definition": "警察；遭受；抓住",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for cop."
    },
    {
        "word": "lane",
        "phonetic": "/leɪn/",
        "definition": "（乡间）小道；跑道；泳道；车道；小巷",
        "partOfSpeech": "n.",
        "example": "Example sentence for lane."
    },
    {
        "word": "nightmare",
        "phonetic": "/naɪtmeə(r)/",
        "definition": "噩梦；可怕的事物",
        "partOfSpeech": "n.",
        "example": "Example sentence for nightmare."
    },
    {
        "word": "commander",
        "phonetic": "/kəˈmaːndə(r)/",
        "definition": "司令官；指挥官",
        "partOfSpeech": "n.",
        "example": "Example sentence for commander."
    },
    {
        "word": "proportional",
        "phonetic": "/prəˈpɔːʃənl/",
        "definition": "成比例的；相称的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for proportional."
    },
    {
        "word": "landlord",
        "phonetic": "/ˈlændlɔːd/",
        "definition": "地主；房东；店主；业主",
        "partOfSpeech": "n.",
        "example": "Example sentence for landlord."
    },
    {
        "word": "undergraduate",
        "phonetic": "/ˌʌndəˈgrædʒuət/",
        "definition": "大学本科生",
        "partOfSpeech": "n.",
        "example": "Example sentence for undergraduate."
    },
    {
        "word": "chew",
        "phonetic": "/tʃuː/",
        "definition": "咀嚼；嚼碎",
        "partOfSpeech": "v.",
        "example": "Example sentence for chew."
    },
    {
        "word": "visa",
        "phonetic": "/ˈviːzə/",
        "definition": "签证",
        "partOfSpeech": "n.",
        "example": "Example sentence for visa."
    },
    {
        "word": "parliament",
        "phonetic": "/ˈpaːləmənt/",
        "definition": "议会；国会",
        "partOfSpeech": "n.",
        "example": "Example sentence for parliament."
    },
    {
        "word": "knot",
        "phonetic": "/nɒt/",
        "definition": "绳结；痉挛；把...打成结",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for knot."
    },
    {
        "word": "underneath",
        "phonetic": "/ˌʌndəˈniːθ/",
        "definition": "在...下面；在...底下",
        "partOfSpeech": "prep.",
        "example": "Example sentence for underneath."
    },
    {
        "word": "champagne",
        "phonetic": "/ʃæmˈpeɪn/",
        "definition": "香槟酒",
        "partOfSpeech": "n.",
        "example": "Example sentence for champagne."
    },
    {
        "word": "vitamin",
        "phonetic": "/ˈvɪtəmɪn/",
        "definition": "维生素；维他命",
        "partOfSpeech": "n.",
        "example": "Example sentence for vitamin."
    },
    {
        "word": "hence",
        "phonetic": "/hens/",
        "definition": "因此；由此",
        "partOfSpeech": "adv.",
        "example": "Example sentence for hence."
    },
    {
        "word": "upper",
        "phonetic": "/ˈʌpə(r)/",
        "definition": "上面的；较高的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for upper."
    },
    {
        "word": "unconscious",
        "phonetic": "/ʌnˈkɒnʃəs/",
        "definition": "不省人事的；无意识的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for unconscious."
    },
    {
        "word": "alcohol",
        "phonetic": "/ˈælkəhɒl/",
        "definition": "酒；酒精；乙醇",
        "partOfSpeech": "n.",
        "example": "Example sentence for alcohol."
    },
    {
        "word": "bunch",
        "phonetic": "/bʌntʃ/",
        "definition": "串；束；扎；（使）打褶；（使得）变紧",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for bunch."
    },
    {
        "word": "wicked",
        "phonetic": "/ˈwɪkɪd/",
        "definition": "邪恶的；淘气的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for wicked."
    },
    {
        "word": "hell",
        "phonetic": "/hel/",
        "definition": "地狱；苦难的经历；该死",
        "partOfSpeech": "n.",
        "example": "Example sentence for hell."
    },
    {
        "word": "utmost",
        "phonetic": "/ˈʌtməʊst/",
        "definition": "（亦作uttermost）最大的；极度的；极限",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for utmost."
    },
    {
        "word": "priest",
        "phonetic": "/priːst/",
        "definition": "牧师；神父；祭司",
        "partOfSpeech": "n.",
        "example": "Example sentence for priest."
    },
    {
        "word": "bully",
        "phonetic": "/ˈbʊli/",
        "definition": "横行霸道者；恐吓；伤害；胁迫",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for bully."
    },
    {
        "word": "worm",
        "phonetic": "/wɜːm/",
        "definition": "蠕虫；可怜虫",
        "partOfSpeech": "n.",
        "example": "Example sentence for worm."
    },
    {
        "word": "pea",
        "phonetic": "/piː/",
        "definition": "豌豆",
        "partOfSpeech": "n.",
        "example": "Example sentence for pea."
    },
    {
        "word": "hardware",
        "phonetic": "/haːdweə(r)/",
        "definition": "硬件；设备；工具",
        "partOfSpeech": "n.",
        "example": "Example sentence for hardware."
    },
    {
        "word": "viewpoint",
        "phonetic": "/ˈvjuːpɔɪnt/",
        "definition": "观点；意见；角度",
        "partOfSpeech": "n.",
        "example": "Example sentence for viewpoint."
    },
    {
        "word": "bullet",
        "phonetic": "/ˈbʊlɪt/",
        "definition": "枪弹；子弹；弹丸",
        "partOfSpeech": "n.",
        "example": "Example sentence for bullet."
    },
    {
        "word": "troop",
        "phonetic": "/truːp/",
        "definition": "一群士兵；群；成群地走",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for troop."
    },
    {
        "word": "platform",
        "phonetic": "/ˈplætfɔːm/",
        "definition": "平台；站台；讲台；纲领",
        "partOfSpeech": "n.",
        "example": "Example sentence for platform."
    },
    {
        "word": "hardship",
        "phonetic": "/ˈhaːdʃɪp/",
        "definition": "艰难；困苦",
        "partOfSpeech": "n.",
        "example": "Example sentence for hardship."
    },
    {
        "word": "mechanical",
        "phonetic": "/məˈkænɪkl/",
        "definition": "机械（驱动）的；机械般的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for mechanical."
    },
    {
        "word": "paste",
        "phonetic": "/peɪst/",
        "definition": "酱；糨糊；面团；粘贴",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for paste."
    },
    {
        "word": "budget",
        "phonetic": "/ˈbʌdʒɪt/",
        "definition": "预算；把...编入预算；价格低廉的",
        "partOfSpeech": "n./v./adj.",
        "example": "Example sentence for budget."
    },
    {
        "word": "oval",
        "phonetic": "/ˈəʊvl/",
        "definition": "卵形的；椭圆的；椭圆形；卵形",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for oval."
    },
    {
        "word": "gulf",
        "phonetic": "/gʌlf/",
        "definition": "鸿沟；分歧；隔阂",
        "partOfSpeech": "n.",
        "example": "Example sentence for gulf."
    },
    {
        "word": "measurement",
        "phonetic": "/ˈmeʒəmənt/",
        "definition": "测量；尺寸",
        "partOfSpeech": "n.",
        "example": "Example sentence for measurement."
    },
    {
        "word": "buddy",
        "phonetic": "/ˈbʌdi/",
        "definition": "朋友；同伴",
        "partOfSpeech": "n.",
        "example": "Example sentence for buddy."
    },
    {
        "word": "outer",
        "phonetic": "/aʊtə(r)/",
        "definition": "远离中心的；外面的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for outer."
    },
    {
        "word": "grin",
        "phonetic": "/grɪn/",
        "definition": "咧着嘴笑",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for grin."
    },
    {
        "word": "maximum",
        "phonetic": "/ˈmæksɪməm/",
        "definition": "最大量（值）；最大量（值）的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for maximum."
    },
    {
        "word": "bubble",
        "phonetic": "/ˈbʌbl/",
        "definition": "泡；冒泡；沸腾；充满",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for bubble."
    },
    {
        "word": "ounce",
        "phonetic": "/aʊns/",
        "definition": "盎司；一点点",
        "partOfSpeech": "n.",
        "example": "Example sentence for ounce."
    },
    {
        "word": "grief",
        "phonetic": "/griːf/",
        "definition": "悲伤；悲痛心事；忧虑",
        "partOfSpeech": "n.",
        "example": "Example sentence for grief."
    },
    {
        "word": "mat",
        "phonetic": "/mæt/",
        "definition": "小地毯；垫子",
        "partOfSpeech": "n.",
        "example": "Example sentence for mat."
    },
    {
        "word": "bang",
        "phonetic": "/bæŋ/",
        "definition": "巨响；猛击；猛敲；猛摔",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for bang."
    },
    {
        "word": "organic",
        "phonetic": "/ɔːˈgænɪk/",
        "definition": "有机的；器官的；统一的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for organic."
    },
    {
        "word": "governor",
        "phonetic": "/gʌvənə(r)/",
        "definition": "主管；董事；总裁",
        "partOfSpeech": "n.",
        "example": "Example sentence for governor."
    },
    {
        "word": "Marxist",
        "phonetic": "/ˈmaːksɪst/",
        "definition": "马克思主义者；马克思主义的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for Marxist."
    },
    {
        "word": "bandage",
        "phonetic": "/ˈbændɪdʒ/",
        "definition": "绷带；用绷带包扎",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for bandage."
    },
    {
        "word": "oral",
        "phonetic": "/ˈɔːrəl/",
        "definition": "口头的；口腔的；口试",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for oral."
    },
    {
        "word": "goodness",
        "phonetic": "/ˈgʊdnəs/",
        "definition": "天哪；善良；美德；精华",
        "partOfSpeech": "int./n.",
        "example": "Example sentence for goodness."
    },
    {
        "word": "trash",
        "phonetic": "/træʃ/",
        "definition": "垃圾；劣质品；捣鼓",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for trash."
    },
    {
        "word": "baggage",
        "phonetic": "/ˈbægɪdʒ/",
        "definition": "行李",
        "partOfSpeech": "n.",
        "example": "Example sentence for baggage."
    },
    {
        "word": "relativity",
        "phonetic": "/ˌreləˈtɪvəti/",
        "definition": "相对论；相对性",
        "partOfSpeech": "n.",
        "example": "Example sentence for relativity."
    },
    {
        "word": "ghost",
        "phonetic": "/gəʊst/",
        "definition": "鬼；鬼魂；记忆",
        "partOfSpeech": "n.",
        "example": "Example sentence for ghost."
    },
    {
        "word": "trademark",
        "phonetic": "/ˈtreɪdmaːk/",
        "definition": "商标；特征；标记",
        "partOfSpeech": "n.",
        "example": "Example sentence for trademark."
    },
    {
        "word": "badge",
        "phonetic": "/bædʒ/",
        "definition": "徽章；标记；象征",
        "partOfSpeech": "n.",
        "example": "Example sentence for badge."
    },
    {
        "word": "rat",
        "phonetic": "/ræt/",
        "definition": "老鼠；卑鄙小人",
        "partOfSpeech": "n.",
        "example": "Example sentence for rat."
    },
    {
        "word": "germ",
        "phonetic": "/dʒɜːm/",
        "definition": "细菌；微生物；萌芽；胚胎",
        "partOfSpeech": "n.",
        "example": "Example sentence for germ."
    },
    {
        "word": "toss",
        "phonetic": "/tɒs/",
        "definition": "扔；抛；投；颠簸",
        "partOfSpeech": "v.",
        "example": "Example sentence for toss."
    },
    {
        "word": "auxiliary",
        "phonetic": "/ɔːgˈzɪliəri/",
        "definition": "辅助的；备用的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for auxiliary."
    },
    {
        "word": "ridge",
        "phonetic": "/rɪdʒ/",
        "definition": "脊；山脉；垄",
        "partOfSpeech": "n.",
        "example": "Example sentence for ridge."
    },
    {
        "word": "railroad",
        "phonetic": "/ˈreɪlrəʊd/",
        "definition": "铁路；迫使...做",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for railroad."
    },
    {
        "word": "generator",
        "phonetic": "/ˈdʒenəreɪtə(r)/",
        "definition": "发电机；发生器；电力公司",
        "partOfSpeech": "n.",
        "example": "Example sentence for generator."
    },
    {
        "word": "tunnel",
        "phonetic": "/ˈtʌnl/",
        "definition": "隧道；坑道；地道",
        "partOfSpeech": "n.",
        "example": "Example sentence for tunnel."
    },
    {
        "word": "torch",
        "phonetic": "/tɔːtʃ/",
        "definition": "火炬；火把；手电筒",
        "partOfSpeech": "n.",
        "example": "Example sentence for torch."
    },
    {
        "word": "authentic",
        "phonetic": "/ɔːˈθentɪk/",
        "definition": "真正的；可靠的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for authentic."
    },
    {
        "word": "moreover",
        "phonetic": "/mɔːrˈəʊvə(r)/",
        "definition": "而且；此外",
        "partOfSpeech": "adv.",
        "example": "Example sentence for moreover."
    },
    {
        "word": "rag",
        "phonetic": "/ræg/",
        "definition": "破布；抹布",
        "partOfSpeech": "n.",
        "example": "Example sentence for rag."
    },
    {
        "word": "forum",
        "phonetic": "/ˈfɔːrəm/",
        "definition": "论坛；讨论会",
        "partOfSpeech": "n.",
        "example": "Example sentence for forum."
    },
    {
        "word": "paw",
        "phonetic": "/pɔː/",
        "definition": "爪；用爪；抓",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for paw."
    },
    {
        "word": "token",
        "phonetic": "/ˈtəʊkən/",
        "definition": "代币；象征；装样子的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for token."
    },
    {
        "word": "attorney",
        "phonetic": "/əˈtɜːni/",
        "definition": "律师",
        "partOfSpeech": "n.",
        "example": "Example sentence for attorney."
    },
    {
        "word": "throat",
        "phonetic": "/θrəʊt/",
        "definition": "咽喉；喉咙",
        "partOfSpeech": "n.",
        "example": "Example sentence for throat."
    },
    {
        "word": "racial",
        "phonetic": "/ˈreɪʃl/",
        "definition": "种族的；人种的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for racial."
    },
    {
        "word": "oven",
        "phonetic": "/ˈʌvn/",
        "definition": "烤箱",
        "partOfSpeech": "n.",
        "example": "Example sentence for oven."
    },
    {
        "word": "microphone",
        "phonetic": "/ˈmaɪkrəfəʊn/",
        "definition": "话筒；麦克风；传声器",
        "partOfSpeech": "n.",
        "example": "Example sentence for microphone."
    },
    {
        "word": "microscope",
        "phonetic": "/ˈmaɪkrəskəʊp/",
        "definition": "显微镜",
        "partOfSpeech": "n.",
        "example": "Example sentence for microscope."
    },
    {
        "word": "microwave",
        "phonetic": "/ˈmaɪkrəweɪv/",
        "definition": "微波炉",
        "partOfSpeech": "n.",
        "example": "Example sentence for microwave."
    }
];
}


function generateCET6Essential500() {
    return [
    {
        "word": "erroneous",
        "phonetic": "/ɪˈroʊniəs/",
        "definition": "错误的",
        "partOfSpeech": "a.",
        "example": "Example sentence for erroneous."
    },
    {
        "word": "scent",
        "phonetic": "/sent/",
        "definition": "气味；踪迹",
        "partOfSpeech": "n.",
        "example": "Example sentence for scent."
    },
    {
        "word": "diet",
        "phonetic": "/ˈdaɪət/",
        "definition": "饮食；节食",
        "partOfSpeech": "n.",
        "example": "Example sentence for diet."
    },
    {
        "word": "hesitate",
        "phonetic": "/ˈhezɪteɪt/",
        "definition": "犹豫",
        "partOfSpeech": "v.",
        "example": "Example sentence for hesitate."
    },
    {
        "word": "appreciate",
        "phonetic": "/əˈpriːʃieɪt/",
        "definition": "重视，欣赏",
        "partOfSpeech": "vt.",
        "example": "Example sentence for appreciate."
    },
    {
        "word": "accomplish",
        "phonetic": "/əˈkʌmplɪʃ/",
        "definition": "完成，实现",
        "partOfSpeech": "vt.",
        "example": "Example sentence for accomplish."
    },
    {
        "word": "constant",
        "phonetic": "/ˈkɑːnstənt/",
        "definition": "持续不断的",
        "partOfSpeech": "a.",
        "example": "Example sentence for constant."
    },
    {
        "word": "regardless",
        "phonetic": "/rɪˈɡɑːrdləs/",
        "definition": "不管怎样",
        "partOfSpeech": "ad.",
        "example": "Example sentence for regardless."
    },
    {
        "word": "wander",
        "phonetic": "/ˈwɑːndər/",
        "definition": "闲逛；走神",
        "partOfSpeech": "vi.",
        "example": "Example sentence for wander."
    },
    {
        "word": "qualification",
        "phonetic": "/ˌkwɑːlɪfɪˈkeɪʃn/",
        "definition": "资格",
        "partOfSpeech": "n.",
        "example": "Example sentence for qualification."
    },
    {
        "word": "participate",
        "phonetic": "/pɑːrˈtɪsɪpeɪt/",
        "definition": "参加",
        "partOfSpeech": "vi.",
        "example": "Example sentence for participate."
    },
    {
        "word": "enthusiastic",
        "phonetic": "/ɪnˌθjuːziˈæstɪk/",
        "definition": "热情的",
        "partOfSpeech": "a.",
        "example": "Example sentence for enthusiastic."
    },
    {
        "word": "forecast",
        "phonetic": "/ˈfɔːrkæst/",
        "definition": "预测",
        "partOfSpeech": "n./vt.",
        "example": "Example sentence for forecast."
    },
    {
        "word": "exceptional",
        "phonetic": "/ɪkˈsepʃənl/",
        "definition": "杰出的",
        "partOfSpeech": "a.",
        "example": "Example sentence for exceptional."
    },
    {
        "word": "reverse",
        "phonetic": "/rɪˈvɜːrs/",
        "definition": "撤销；反面的",
        "partOfSpeech": "v./adj.",
        "example": "Example sentence for reverse."
    },
    {
        "word": "argue",
        "phonetic": "/ˈɑːrɡjuː/",
        "definition": "论证；争论",
        "partOfSpeech": "v.",
        "example": "Example sentence for argue."
    },
    {
        "word": "appearance",
        "phonetic": "/əˈpɪrəns/",
        "definition": "出现；外表",
        "partOfSpeech": "n.",
        "example": "Example sentence for appearance."
    },
    {
        "word": "mature",
        "phonetic": "/məˈtʃʊr/",
        "definition": "成熟的",
        "partOfSpeech": "a.",
        "example": "Example sentence for mature."
    },
    {
        "word": "combination",
        "phonetic": "/ˌkɑːmbɪˈneɪʃn/",
        "definition": "结合",
        "partOfSpeech": "n.",
        "example": "Example sentence for combination."
    },
    {
        "word": "doubtful",
        "phonetic": "/ˈdaʊtfl/",
        "definition": "可疑的",
        "partOfSpeech": "a.",
        "example": "Example sentence for doubtful."
    },
    {
        "word": "previous",
        "phonetic": "/ˈpriːviəs/",
        "definition": "以前的",
        "partOfSpeech": "a.",
        "example": "Example sentence for previous."
    },
    {
        "word": "elapse",
        "phonetic": "/ɪˈlæps/",
        "definition": "(时间)流逝",
        "partOfSpeech": "vi.",
        "example": "Example sentence for elapse."
    },
    {
        "word": "seal",
        "phonetic": "/siːl/",
        "definition": "印章；海豹",
        "partOfSpeech": "n.",
        "example": "Example sentence for seal."
    },
    {
        "word": "burden",
        "phonetic": "/ˈbɜːrdn/",
        "definition": "负担，重担",
        "partOfSpeech": "n.",
        "example": "Example sentence for burden."
    },
    {
        "word": "perceive",
        "phonetic": "/pərˈsiːv/",
        "definition": "感知；认识到",
        "partOfSpeech": "vt.",
        "example": "Example sentence for perceive."
    },
    {
        "word": "perspective",
        "phonetic": "/pərˈspektɪv/",
        "definition": "视角；观点",
        "partOfSpeech": "n.",
        "example": "Example sentence for perspective."
    },
    {
        "word": "feedback",
        "phonetic": "/ˈfiːdbæk/",
        "definition": "反馈",
        "partOfSpeech": "n.",
        "example": "Example sentence for feedback."
    },
    {
        "word": "sponsor",
        "phonetic": "/ˈspɑːnsər/",
        "definition": "赞助者",
        "partOfSpeech": "n.",
        "example": "Example sentence for sponsor."
    },
    {
        "word": "advantage",
        "phonetic": "/ədˈvæntɪdʒ/",
        "definition": "优点；好处",
        "partOfSpeech": "n.",
        "example": "Example sentence for advantage."
    },
    {
        "word": "circulation",
        "phonetic": "/ˌsɜːrkjəˈleɪʃn/",
        "definition": "循环",
        "partOfSpeech": "n.",
        "example": "Example sentence for circulation."
    },
    {
        "word": "condemn",
        "phonetic": "/kənˈdem/",
        "definition": "谴责；宣判",
        "partOfSpeech": "vt.",
        "example": "Example sentence for condemn."
    },
    {
        "word": "shuttle",
        "phonetic": "/ˈʃʌtl/",
        "definition": "航天飞机",
        "partOfSpeech": "n.",
        "example": "Example sentence for shuttle."
    },
    {
        "word": "interpret",
        "phonetic": "/ɪnˈtɜːrprət/",
        "definition": "口译；解释",
        "partOfSpeech": "v.",
        "example": "Example sentence for interpret."
    },
    {
        "word": "adhere",
        "phonetic": "/ədˈhɪr/",
        "definition": "遵守；坚持",
        "partOfSpeech": "vi.",
        "example": "Example sentence for adhere."
    },
    {
        "word": "virtually",
        "phonetic": "/ˈvɜːrtʃuəli/",
        "definition": "实际上",
        "partOfSpeech": "adv.",
        "example": "Example sentence for virtually."
    },
    {
        "word": "reproductive",
        "phonetic": "/ˌriːprəˈdʌktɪv/",
        "definition": "繁殖的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for reproductive."
    },
    {
        "word": "defect",
        "phonetic": "/ˈdiːfekt/",
        "definition": "缺点，瑕疵",
        "partOfSpeech": "n.",
        "example": "Example sentence for defect."
    },
    {
        "word": "sculpture",
        "phonetic": "/ˈskʌlptʃər/",
        "definition": "雕刻(作品)",
        "partOfSpeech": "n.",
        "example": "Example sentence for sculpture."
    },
    {
        "word": "calorie",
        "phonetic": "/ˈkæləri/",
        "definition": "卡路里",
        "partOfSpeech": "n.",
        "example": "Example sentence for calorie."
    },
    {
        "word": "abuse",
        "phonetic": "/əˈbjuːz/",
        "definition": "滥用；辱骂",
        "partOfSpeech": "vt.",
        "example": "Example sentence for abuse."
    },
    {
        "word": "encounter",
        "phonetic": "/ɪnˈkaʊntər/",
        "definition": "遇到",
        "partOfSpeech": "vt./n.",
        "example": "Example sentence for encounter."
    },
    {
        "word": "overcome",
        "phonetic": "/ˌoʊvərˈkʌm/",
        "definition": "克服",
        "partOfSpeech": "v.",
        "example": "Example sentence for overcome."
    },
    {
        "word": "revenue",
        "phonetic": "/ˈrevənuː/",
        "definition": "税收；收入",
        "partOfSpeech": "n.",
        "example": "Example sentence for revenue."
    },
    {
        "word": "impose",
        "phonetic": "/ɪmˈpoʊz/",
        "definition": "把…强加于",
        "partOfSpeech": "vt.",
        "example": "Example sentence for impose."
    },
    {
        "word": "consumption",
        "phonetic": "/kənˈsʌmpʃn/",
        "definition": "消耗",
        "partOfSpeech": "n.",
        "example": "Example sentence for consumption."
    },
    {
        "word": "range",
        "phonetic": "/reɪndʒ/",
        "definition": "一系列；范围",
        "partOfSpeech": "n.",
        "example": "Example sentence for range."
    },
    {
        "word": "compromise",
        "phonetic": "/ˈkɑːmprəmaɪz/",
        "definition": "妥协",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for compromise."
    },
    {
        "word": "accompany",
        "phonetic": "/əˈkʌmpəni/",
        "definition": "陪伴",
        "partOfSpeech": "vt.",
        "example": "Example sentence for accompany."
    },
    {
        "word": "eliminate",
        "phonetic": "/ɪˈlɪmɪneɪt/",
        "definition": "排除；淘汰",
        "partOfSpeech": "vt.",
        "example": "Example sentence for eliminate."
    },
    {
        "word": "episode",
        "phonetic": "/ˈepɪsoʊd/",
        "definition": "集；插曲",
        "partOfSpeech": "n.",
        "example": "Example sentence for episode."
    },
    {
        "word": "appeal",
        "phonetic": "/əˈpiːl/",
        "definition": "恳求；上诉",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for appeal."
    },
    {
        "word": "export",
        "phonetic": "/ɪkˈspɔːrt/",
        "definition": "出口",
        "partOfSpeech": "v.",
        "example": "Example sentence for export."
    },
    {
        "word": "drawback",
        "phonetic": "/ˈdrɔːbæk/",
        "definition": "缺点，欠缺",
        "partOfSpeech": "n.",
        "example": "Example sentence for drawback."
    },
    {
        "word": "exotic",
        "phonetic": "/ɪɡˈzɑːtɪk/",
        "definition": "外国的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for exotic."
    },
    {
        "word": "allergic",
        "phonetic": "/əˈlɜːrdʒɪk/",
        "definition": "过敏的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for allergic."
    },
    {
        "word": "bias",
        "phonetic": "/ˈbaɪəs/",
        "definition": "偏见，偏袒",
        "partOfSpeech": "n.",
        "example": "Example sentence for bias."
    },
    {
        "word": "calculate",
        "phonetic": "/ˈkælkjuleɪt/",
        "definition": "计算",
        "partOfSpeech": "vt.",
        "example": "Example sentence for calculate."
    },
    {
        "word": "identical",
        "phonetic": "/aɪˈdentɪkl/",
        "definition": "相同的",
        "partOfSpeech": "a.",
        "example": "Example sentence for identical."
    },
    {
        "word": "innovation",
        "phonetic": "/ˌɪnəˈveɪʃn/",
        "definition": "改革",
        "partOfSpeech": "n.",
        "example": "Example sentence for innovation."
    },
    {
        "word": "expectancy",
        "phonetic": "/ɪkˈspektənsi/",
        "definition": "期待",
        "partOfSpeech": "n.",
        "example": "Example sentence for expectancy."
    },
    {
        "word": "saying",
        "phonetic": "/ˈseɪɪŋ/",
        "definition": "谚语",
        "partOfSpeech": "n.",
        "example": "Example sentence for saying."
    },
    {
        "word": "transfer",
        "phonetic": "/ˈtrænsfɜːr/",
        "definition": "转移；调动",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for transfer."
    },
    {
        "word": "tragic",
        "phonetic": "/ˈtrædʒɪk/",
        "definition": "悲惨的",
        "partOfSpeech": "a.",
        "example": "Example sentence for tragic."
    },
    {
        "word": "incline",
        "phonetic": "/ɪnˈklaɪn/",
        "definition": "(使)倾斜",
        "partOfSpeech": "v.",
        "example": "Example sentence for incline."
    },
    {
        "word": "reckon",
        "phonetic": "/ˈrekən/",
        "definition": "认为，考虑到",
        "partOfSpeech": "v.",
        "example": "Example sentence for reckon."
    },
    {
        "word": "platform",
        "phonetic": "/ˈplætfɔːrm/",
        "definition": "平台",
        "partOfSpeech": "n.",
        "example": "Example sentence for platform."
    },
    {
        "word": "variable",
        "phonetic": "/ˈveriəbl/",
        "definition": "易变的",
        "partOfSpeech": "a.",
        "example": "Example sentence for variable."
    },
    {
        "word": "convey",
        "phonetic": "/kənˈveɪ/",
        "definition": "表达，传递",
        "partOfSpeech": "v.",
        "example": "Example sentence for convey."
    },
    {
        "word": "fraud",
        "phonetic": "/frɔːd/",
        "definition": "欺诈；骗子",
        "partOfSpeech": "n.",
        "example": "Example sentence for fraud."
    },
    {
        "word": "political",
        "phonetic": "/pəˈlɪtɪkl/",
        "definition": "政治的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for political."
    },
    {
        "word": "lean",
        "phonetic": "/liːn/",
        "definition": "倾斜；靠；瘦的",
        "partOfSpeech": "v./a.",
        "example": "Example sentence for lean."
    },
    {
        "word": "bald",
        "phonetic": "/bɔːld/",
        "definition": "秃的",
        "partOfSpeech": "a.",
        "example": "Example sentence for bald."
    },
    {
        "word": "competence",
        "phonetic": "/ˈkɑːmpɪtəns/",
        "definition": "能力",
        "partOfSpeech": "n.",
        "example": "Example sentence for competence."
    },
    {
        "word": "nutrition",
        "phonetic": "/nuˈtrɪʃn/",
        "definition": "营养",
        "partOfSpeech": "n.",
        "example": "Example sentence for nutrition."
    },
    {
        "word": "persist",
        "phonetic": "/pəˈsɪst/",
        "definition": "坚持",
        "partOfSpeech": "vi.",
        "example": "Example sentence for persist."
    },
    {
        "word": "accelerate",
        "phonetic": "/əkˈseləreɪt/",
        "definition": "加速",
        "partOfSpeech": "v.",
        "example": "Example sentence for accelerate."
    },
    {
        "word": "energetic",
        "phonetic": "/ˌenərˈdʒetɪk/",
        "definition": "有精力的",
        "partOfSpeech": "a.",
        "example": "Example sentence for energetic."
    },
    {
        "word": "heighten",
        "phonetic": "/ˈhaɪtn/",
        "definition": "变高；加强",
        "partOfSpeech": "v.",
        "example": "Example sentence for heighten."
    },
    {
        "word": "prevalent",
        "phonetic": "/ˈprevələnt/",
        "definition": "普遍的",
        "partOfSpeech": "a.",
        "example": "Example sentence for prevalent."
    },
    {
        "word": "passive",
        "phonetic": "/ˈpæsɪv/",
        "definition": "被动的",
        "partOfSpeech": "a.",
        "example": "Example sentence for passive."
    },
    {
        "word": "penalty",
        "phonetic": "/ˈpenəlti/",
        "definition": "处罚，罚金",
        "partOfSpeech": "n.",
        "example": "Example sentence for penalty."
    },
    {
        "word": "temporary",
        "phonetic": "/ˈtempəreri/",
        "definition": "暂时的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for temporary."
    },
    {
        "word": "skeptical",
        "phonetic": "/ˈskeptɪkl/",
        "definition": "怀疑的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for skeptical."
    },
    {
        "word": "contemporary",
        "phonetic": "/kənˈtempərəri/",
        "definition": "现代的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for contemporary."
    },
    {
        "word": "longevity",
        "phonetic": "/lɔːnˈdʒevəti/",
        "definition": "长寿",
        "partOfSpeech": "n.",
        "example": "Example sentence for longevity."
    },
    {
        "word": "acknowledge",
        "phonetic": "/əkˈnɑːlɪdʒ/",
        "definition": "承认；感谢",
        "partOfSpeech": "v.",
        "example": "Example sentence for acknowledge."
    },
    {
        "word": "avoid",
        "phonetic": "/əˈvɔɪd/",
        "definition": "回避；避免",
        "partOfSpeech": "v.",
        "example": "Example sentence for avoid."
    },
    {
        "word": "apply",
        "phonetic": "/əˈplaɪ/",
        "definition": "应用；申请；涂",
        "partOfSpeech": "v.",
        "example": "Example sentence for apply."
    },
    {
        "word": "complement",
        "phonetic": "/ˈkɑːmplɪment/",
        "definition": "补充",
        "partOfSpeech": "v.",
        "example": "Example sentence for complement."
    },
    {
        "word": "investigate",
        "phonetic": "/ɪnˈvestɪɡeɪt/",
        "definition": "调查，研究",
        "partOfSpeech": "v.",
        "example": "Example sentence for investigate."
    },
    {
        "word": "promote",
        "phonetic": "/prəˈmoʊt/",
        "definition": "促进；推广",
        "partOfSpeech": "v.",
        "example": "Example sentence for promote."
    },
    {
        "word": "corporate",
        "phonetic": "/ˈkɔːrpərət/",
        "definition": "公司的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for corporate."
    },
    {
        "word": "consult",
        "phonetic": "/kənˈsʌlt/",
        "definition": "请教，查阅",
        "partOfSpeech": "v.",
        "example": "Example sentence for consult."
    },
    {
        "word": "award",
        "phonetic": "/əˈwɔːrd/",
        "definition": "奖，薪水；授予",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for award."
    },
    {
        "word": "extinction",
        "phonetic": "/ɪkˈstɪŋkʃn/",
        "definition": "灭绝",
        "partOfSpeech": "n.",
        "example": "Example sentence for extinction."
    },
    {
        "word": "survive",
        "phonetic": "/sərˈvaɪv/",
        "definition": "生存",
        "partOfSpeech": "v.",
        "example": "Example sentence for survive."
    },
    {
        "word": "admit",
        "phonetic": "/ədˈmɪt/",
        "definition": "承认；准许…进入",
        "partOfSpeech": "v.",
        "example": "Example sentence for admit."
    },
    {
        "word": "stress",
        "phonetic": "/stres/",
        "definition": "紧张；重音；强调",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for stress."
    },
    {
        "word": "refrain",
        "phonetic": "/rɪˈfreɪn/",
        "definition": "避免，抑制",
        "partOfSpeech": "v.",
        "example": "Example sentence for refrain."
    },
    {
        "word": "severe",
        "phonetic": "/sɪˈvɪr/",
        "definition": "艰难的；严厉的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for severe."
    },
    {
        "word": "ability",
        "phonetic": "/əˈbɪləti/",
        "definition": "能力",
        "partOfSpeech": "n.",
        "example": "Example sentence for ability."
    },
    {
        "word": "restore",
        "phonetic": "/rɪˈstɔːr/",
        "definition": "恢复；归还",
        "partOfSpeech": "vt.",
        "example": "Example sentence for restore."
    },
    {
        "word": "available",
        "phonetic": "/əˈveɪləbl/",
        "definition": "可用的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for available."
    },
    {
        "word": "economy",
        "phonetic": "/ɪˈkɑːnəmi/",
        "definition": "经济；节约",
        "partOfSpeech": "n.",
        "example": "Example sentence for economy."
    },
    {
        "word": "automation",
        "phonetic": "/ˌɔːtəˈmeɪʃn/",
        "definition": "自动化",
        "partOfSpeech": "n.",
        "example": "Example sentence for automation."
    },
    {
        "word": "reserve",
        "phonetic": "/rɪˈzɜːrv/",
        "definition": "保留",
        "partOfSpeech": "v.",
        "example": "Example sentence for reserve."
    },
    {
        "word": "ample",
        "phonetic": "/ˈæmpl/",
        "definition": "足够的；大量的",
        "partOfSpeech": "a.",
        "example": "Example sentence for ample."
    },
    {
        "word": "recently",
        "phonetic": "/ˈriːsntli/",
        "definition": "最近",
        "partOfSpeech": "adv.",
        "example": "Example sentence for recently."
    },
    {
        "word": "correlation",
        "phonetic": "/ˌkɔːrəˈleɪʃn/",
        "definition": "联系",
        "partOfSpeech": "n.",
        "example": "Example sentence for correlation."
    },
    {
        "word": "compel",
        "phonetic": "/kəmˈpel/",
        "definition": "强迫",
        "partOfSpeech": "vt.",
        "example": "Example sentence for compel."
    },
    {
        "word": "preserve",
        "phonetic": "/prɪˈzɜːrv/",
        "definition": "保护，保存",
        "partOfSpeech": "v.",
        "example": "Example sentence for preserve."
    },
    {
        "word": "consequence",
        "phonetic": "/ˈkɑːnsɪkwəns/",
        "definition": "结果",
        "partOfSpeech": "n.",
        "example": "Example sentence for consequence."
    },
    {
        "word": "submit",
        "phonetic": "/səbˈmɪt/",
        "definition": "提交",
        "partOfSpeech": "v.",
        "example": "Example sentence for submit."
    },
    {
        "word": "thrive",
        "phonetic": "/θraɪv/",
        "definition": "兴旺",
        "partOfSpeech": "vi.",
        "example": "Example sentence for thrive."
    },
    {
        "word": "dynamic",
        "phonetic": "/daɪˈnæmɪk/",
        "definition": "精力充沛的",
        "partOfSpeech": "a.",
        "example": "Example sentence for dynamic."
    },
    {
        "word": "virtual",
        "phonetic": "/ˈvɜːrtʃuəl/",
        "definition": "实际上，虚拟的",
        "partOfSpeech": "a.",
        "example": "Example sentence for virtual."
    },
    {
        "word": "impose",
        "phonetic": "/ɪmˈpoʊz/",
        "definition": "强制实行",
        "partOfSpeech": "v.",
        "example": "Example sentence for impose."
    },
    {
        "word": "traditional",
        "phonetic": "/trəˈdɪʃənl/",
        "definition": "传统的",
        "partOfSpeech": "a.",
        "example": "Example sentence for traditional."
    },
    {
        "word": "brief",
        "phonetic": "/briːf/",
        "definition": "简短的；摘要",
        "partOfSpeech": "a./n.",
        "example": "Example sentence for brief."
    },
    {
        "word": "approach",
        "phonetic": "/əˈproʊtʃ/",
        "definition": "靠近；方法",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for approach."
    },
    {
        "word": "occupy",
        "phonetic": "/ˈɑːkjupaɪ/",
        "definition": "占用",
        "partOfSpeech": "vt.",
        "example": "Example sentence for occupy."
    },
    {
        "word": "anniversary",
        "phonetic": "/ˌænɪˈvɜːrsəri/",
        "definition": "周年纪念(日)",
        "partOfSpeech": "n.",
        "example": "Example sentence for anniversary."
    },
    {
        "word": "catastrophe",
        "phonetic": "/kəˈtæstrəfi/",
        "definition": "大灾难",
        "partOfSpeech": "n.",
        "example": "Example sentence for catastrophe."
    },
    {
        "word": "donate",
        "phonetic": "/doʊˈneɪt/",
        "definition": "捐赠",
        "partOfSpeech": "v.",
        "example": "Example sentence for donate."
    },
    {
        "word": "inject",
        "phonetic": "/ɪnˈdʒekt/",
        "definition": "注射",
        "partOfSpeech": "vt.",
        "example": "Example sentence for inject."
    },
    {
        "word": "bribe",
        "phonetic": "/braɪb/",
        "definition": "贿赂",
        "partOfSpeech": "n.",
        "example": "Example sentence for bribe."
    },
    {
        "word": "fancy",
        "phonetic": "/ˈfænsi/",
        "definition": "喜欢；精致的",
        "partOfSpeech": "v./a.",
        "example": "Example sentence for fancy."
    },
    {
        "word": "evolution",
        "phonetic": "/ˌevəˈluːʃn/",
        "definition": "演变，进化",
        "partOfSpeech": "n.",
        "example": "Example sentence for evolution."
    },
    {
        "word": "stable",
        "phonetic": "/ˈsteɪbl/",
        "definition": "稳定的；马厩",
        "partOfSpeech": "a./n.",
        "example": "Example sentence for stable."
    },
    {
        "word": "currency",
        "phonetic": "/ˈkʌrənsi/",
        "definition": "货币；流行",
        "partOfSpeech": "n.",
        "example": "Example sentence for currency."
    },
    {
        "word": "divorce",
        "phonetic": "/dɪˈvɔːrs/",
        "definition": "离婚",
        "partOfSpeech": "v.",
        "example": "Example sentence for divorce."
    },
    {
        "word": "sophisticated",
        "phonetic": "/səˈfɪstɪkeɪtɪd/",
        "definition": "精密的",
        "partOfSpeech": "a.",
        "example": "Example sentence for sophisticated."
    },
    {
        "word": "memorial",
        "phonetic": "/məˈmɔːriəl/",
        "definition": "纪念的；纪念碑",
        "partOfSpeech": "a./n.",
        "example": "Example sentence for memorial."
    },
    {
        "word": "refund",
        "phonetic": "/rɪˈfʌnd/",
        "definition": "退款；退还",
        "partOfSpeech": "n./vt.",
        "example": "Example sentence for refund."
    },
    {
        "word": "complicated",
        "phonetic": "/ˈkɑːmplɪkeɪtɪd/",
        "definition": "复杂的",
        "partOfSpeech": "a.",
        "example": "Example sentence for complicated."
    },
    {
        "word": "accord",
        "phonetic": "/əˈkɔːrd/",
        "definition": "协议；一致",
        "partOfSpeech": "n.",
        "example": "Example sentence for accord."
    },
    {
        "word": "terrific",
        "phonetic": "/təˈrɪfɪk/",
        "definition": "极好的",
        "partOfSpeech": "a.",
        "example": "Example sentence for terrific."
    },
    {
        "word": "depict",
        "phonetic": "/dɪˈpɪkt/",
        "definition": "描绘",
        "partOfSpeech": "vt.",
        "example": "Example sentence for depict."
    },
    {
        "word": "extraordinary",
        "phonetic": "/ɪkˈstrɔːrdəneri/",
        "definition": "非凡的",
        "partOfSpeech": "a.",
        "example": "Example sentence for extraordinary."
    },
    {
        "word": "poisonous",
        "phonetic": "/ˈpɔɪzənəs/",
        "definition": "有毒的",
        "partOfSpeech": "a.",
        "example": "Example sentence for poisonous."
    },
    {
        "word": "kidney",
        "phonetic": "/ˈkɪdni/",
        "definition": "肾",
        "partOfSpeech": "n.",
        "example": "Example sentence for kidney."
    },
    {
        "word": "offend",
        "phonetic": "/əˈfend/",
        "definition": "冒犯",
        "partOfSpeech": "vt.",
        "example": "Example sentence for offend."
    },
    {
        "word": "antique",
        "phonetic": "/ænˈtiːk/",
        "definition": "古老的；古董",
        "partOfSpeech": "a./n.",
        "example": "Example sentence for antique."
    },
    {
        "word": "preview",
        "phonetic": "/ˈpriːvjuː/",
        "definition": "预演；预告",
        "partOfSpeech": "n.",
        "example": "Example sentence for preview."
    },
    {
        "word": "vigorous",
        "phonetic": "/ˈvɪɡərəs/",
        "definition": "有力的",
        "partOfSpeech": "a.",
        "example": "Example sentence for vigorous."
    },
    {
        "word": "brochure",
        "phonetic": "/ˈbroʊʃər/",
        "definition": "小册子",
        "partOfSpeech": "n.",
        "example": "Example sentence for brochure."
    },
    {
        "word": "attractive",
        "phonetic": "/əˈtræktɪv/",
        "definition": "迷人的",
        "partOfSpeech": "a.",
        "example": "Example sentence for attractive."
    },
    {
        "word": "personnel",
        "phonetic": "/ˌpɜːrsəˈnel/",
        "definition": "人员",
        "partOfSpeech": "n.",
        "example": "Example sentence for personnel."
    },
    {
        "word": "concrete",
        "phonetic": "/ˈkɑːŋkriːt/",
        "definition": "具体的；混凝土",
        "partOfSpeech": "a./n.",
        "example": "Example sentence for concrete."
    },
    {
        "word": "consequent",
        "phonetic": "/ˈkɒnsɪkwənt/",
        "definition": "随之发生的",
        "partOfSpeech": "a.",
        "example": "Example sentence for consequent."
    },
    {
        "word": "absurd",
        "phonetic": "/əbˈsɜːrd/",
        "definition": "荒谬的",
        "partOfSpeech": "a.",
        "example": "Example sentence for absurd."
    },
    {
        "word": "inherent",
        "phonetic": "/ɪnˈherənt/",
        "definition": "内在的",
        "partOfSpeech": "a.",
        "example": "Example sentence for inherent."
    },
    {
        "word": "transplant",
        "phonetic": "/trænsˈplænt/",
        "definition": "移植",
        "partOfSpeech": "vt/n.",
        "example": "Example sentence for transplant."
    },
    {
        "word": "polish",
        "phonetic": "/ˈpɑːlɪʃ/",
        "definition": "抛光；润色",
        "partOfSpeech": "vt.",
        "example": "Example sentence for polish."
    },
    {
        "word": "ignorance",
        "phonetic": "/ˈɪɡnərəns/",
        "definition": "无知",
        "partOfSpeech": "n.",
        "example": "Example sentence for ignorance."
    },
    {
        "word": "ignorant",
        "phonetic": "/ˈɪɡnərənt/",
        "definition": "无知的",
        "partOfSpeech": "a.",
        "example": "Example sentence for ignorant."
    },
    {
        "word": "stimulate",
        "phonetic": "/ˈstɪmjuleɪt/",
        "definition": "激发，促进",
        "partOfSpeech": "v.",
        "example": "Example sentence for stimulate."
    },
    {
        "word": "acquaintance",
        "phonetic": "/əˈkweɪntəns/",
        "definition": "泛泛之交",
        "partOfSpeech": "n.",
        "example": "Example sentence for acquaintance."
    },
    {
        "word": "retrieve",
        "phonetic": "/rɪˈtriːv/",
        "definition": "搜索，拿回",
        "partOfSpeech": "v.",
        "example": "Example sentence for retrieve."
    },
    {
        "word": "prosper",
        "phonetic": "/ˈprɑːspər/",
        "definition": "繁荣",
        "partOfSpeech": "v.",
        "example": "Example sentence for prosper."
    },
    {
        "word": "globalization",
        "phonetic": "/ˌɡləʊbəlaɪˈzeɪʃn/",
        "definition": "全球化",
        "partOfSpeech": "n.",
        "example": "Example sentence for globalization."
    },
    {
        "word": "compose",
        "phonetic": "/kəmˈpoʊz/",
        "definition": "构成；创作",
        "partOfSpeech": "vt.",
        "example": "Example sentence for compose."
    },
    {
        "word": "compulsory",
        "phonetic": "/kəmˈpʌlsəri/",
        "definition": "强制的",
        "partOfSpeech": "a.",
        "example": "Example sentence for compulsory."
    },
    {
        "word": "identification",
        "phonetic": "/aɪˌdentɪfɪˈkeɪʃn/",
        "definition": "身份证明",
        "partOfSpeech": "n.",
        "example": "Example sentence for identification."
    },
    {
        "word": "prejudice",
        "phonetic": "/ˈpredʒudɪs/",
        "definition": "偏见",
        "partOfSpeech": "n.",
        "example": "Example sentence for prejudice."
    },
    {
        "word": "astronomy",
        "phonetic": "/əˈstrɑːnəmi/",
        "definition": "天文学",
        "partOfSpeech": "n.",
        "example": "Example sentence for astronomy."
    },
    {
        "word": "dioxide",
        "phonetic": "/daɪˈɑːksaɪd/",
        "definition": "二氧化物",
        "partOfSpeech": "n.",
        "example": "Example sentence for dioxide."
    },
    {
        "word": "toxic",
        "phonetic": "/ˈtɑːksɪk/",
        "definition": "有毒的",
        "partOfSpeech": "a.",
        "example": "Example sentence for toxic."
    },
    {
        "word": "vain",
        "phonetic": "/veɪn/",
        "definition": "徒劳的；虚荣的",
        "partOfSpeech": "a.",
        "example": "Example sentence for vain."
    },
    {
        "word": "proceed",
        "phonetic": "/proʊˈsiːd/",
        "definition": "进行",
        "partOfSpeech": "vi.",
        "example": "Example sentence for proceed."
    },
    {
        "word": "cafeteria",
        "phonetic": "/ˌkæfəˈterɪə/",
        "definition": "自助餐馆",
        "partOfSpeech": "n.",
        "example": "Example sentence for cafeteria."
    },
    {
        "word": "authentic",
        "phonetic": "/ɔːˈθentɪk/",
        "definition": "真正的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for authentic."
    },
    {
        "word": "dwell",
        "phonetic": "/dwel/",
        "definition": "居住",
        "partOfSpeech": "v.",
        "example": "Example sentence for dwell."
    },
    {
        "word": "catholic",
        "phonetic": "/ˈkæθəlɪk/",
        "definition": "天主教的",
        "partOfSpeech": "a.",
        "example": "Example sentence for catholic."
    },
    {
        "word": "captive",
        "phonetic": "/ˈkæptɪv/",
        "definition": "被捕获的；俘虏",
        "partOfSpeech": "a./n.",
        "example": "Example sentence for captive."
    },
    {
        "word": "overwhelming",
        "phonetic": "/ˌoʊvərˈwelmɪŋ/",
        "definition": "势不可挡的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for overwhelming."
    },
    {
        "word": "preservation",
        "phonetic": "/ˌprezərˈveɪʃn/",
        "definition": "维护",
        "partOfSpeech": "n.",
        "example": "Example sentence for preservation."
    },
    {
        "word": "exert",
        "phonetic": "/ɪɡˈzɜːrt/",
        "definition": "运用",
        "partOfSpeech": "vt.",
        "example": "Example sentence for exert."
    },
    {
        "word": "prospect",
        "phonetic": "/ˈprɑːspekt/",
        "definition": "前景",
        "partOfSpeech": "n.",
        "example": "Example sentence for prospect."
    },
    {
        "word": "entrepreneur",
        "phonetic": "/ˌɑːntrəprəˈnɜːr/",
        "definition": "企业家",
        "partOfSpeech": "n.",
        "example": "Example sentence for entrepreneur."
    },
    {
        "word": "salute",
        "phonetic": "/səˈluːt/",
        "definition": "赞扬，敬礼",
        "partOfSpeech": "v.",
        "example": "Example sentence for salute."
    },
    {
        "word": "geology",
        "phonetic": "/dʒiˈɑːlədʒi/",
        "definition": "地质学",
        "partOfSpeech": "n.",
        "example": "Example sentence for geology."
    },
    {
        "word": "prevalent",
        "phonetic": "/ˈprevələnt/",
        "definition": "流行的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for prevalent."
    },
    {
        "word": "explicit",
        "phonetic": "/ɪkˈsplɪsɪt/",
        "definition": "清楚的",
        "partOfSpeech": "a.",
        "example": "Example sentence for explicit."
    },
    {
        "word": "hazard",
        "phonetic": "/ˈhæzərd/",
        "definition": "危险；尝试做",
        "partOfSpeech": "n./vt.",
        "example": "Example sentence for hazard."
    },
    {
        "word": "confidential",
        "phonetic": "/ˌkɑːnfɪˈdenʃl/",
        "definition": "机密的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for confidential."
    },
    {
        "word": "sacred",
        "phonetic": "/ˈseɪkrɪd/",
        "definition": "神圣的",
        "partOfSpeech": "a.",
        "example": "Example sentence for sacred."
    },
    {
        "word": "foresee",
        "phonetic": "/fɔːrˈsiː/",
        "definition": "预知",
        "partOfSpeech": "vt.",
        "example": "Example sentence for foresee."
    },
    {
        "word": "prescribe",
        "phonetic": "/prɪˈskraɪb/",
        "definition": "规定；开处方",
        "partOfSpeech": "vt.",
        "example": "Example sentence for prescribe."
    },
    {
        "word": "cater",
        "phonetic": "/ˈkeɪtər/",
        "definition": "满足需要",
        "partOfSpeech": "v.",
        "example": "Example sentence for cater."
    },
    {
        "word": "ballet",
        "phonetic": "/ˈbæleɪ/",
        "definition": "芭蕾舞",
        "partOfSpeech": "n.",
        "example": "Example sentence for ballet."
    },
    {
        "word": "thesis",
        "phonetic": "/ˈθiːsɪs/",
        "definition": "论文，论题",
        "partOfSpeech": "n.",
        "example": "Example sentence for thesis."
    },
    {
        "word": "aggravate",
        "phonetic": "/ˈæɡrəveɪt/",
        "definition": "加重；激怒",
        "partOfSpeech": "vt.",
        "example": "Example sentence for aggravate."
    },
    {
        "word": "overload",
        "phonetic": "/ˌoʊvərˈloʊd/",
        "definition": "过载；超载",
        "partOfSpeech": "vt./n.",
        "example": "Example sentence for overload."
    },
    {
        "word": "cancel",
        "phonetic": "/ˈkænsl/",
        "definition": "取消",
        "partOfSpeech": "vt.",
        "example": "Example sentence for cancel."
    },
    {
        "word": "implication",
        "phonetic": "/ˌɪmplɪˈkeɪʃn/",
        "definition": "暗示",
        "partOfSpeech": "n.",
        "example": "Example sentence for implication."
    },
    {
        "word": "urbanization",
        "phonetic": "/ˌɜːrbənaɪˈzeɪʃn/",
        "definition": "城市化",
        "partOfSpeech": "n.",
        "example": "Example sentence for urbanization."
    },
    {
        "word": "deem",
        "phonetic": "/diːm/",
        "definition": "认为，相信",
        "partOfSpeech": "v.",
        "example": "Example sentence for deem."
    },
    {
        "word": "boom",
        "phonetic": "/buːm/",
        "definition": "繁荣",
        "partOfSpeech": "v.",
        "example": "Example sentence for boom."
    },
    {
        "word": "drown",
        "phonetic": "/draʊn/",
        "definition": "(使) 淹死",
        "partOfSpeech": "v.",
        "example": "Example sentence for drown."
    },
    {
        "word": "emerge",
        "phonetic": "/iˈmɜːrdʒ/",
        "definition": "显露；浮现",
        "partOfSpeech": "v.",
        "example": "Example sentence for emerge."
    },
    {
        "word": "conventional",
        "phonetic": "/kənˈvenʃənl/",
        "definition": "传统的",
        "partOfSpeech": "a.",
        "example": "Example sentence for conventional."
    },
    {
        "word": "means",
        "phonetic": "/miːnz/",
        "definition": "方法",
        "partOfSpeech": "n.",
        "example": "Example sentence for means."
    },
    {
        "word": "complex",
        "phonetic": "/ˈkɑːmpleks/",
        "definition": "复杂的",
        "partOfSpeech": "a.",
        "example": "Example sentence for complex."
    },
    {
        "word": "gap",
        "phonetic": "/ɡæp/",
        "definition": "缺口；差距",
        "partOfSpeech": "n.",
        "example": "Example sentence for gap."
    },
    {
        "word": "payment",
        "phonetic": "/ˈpeɪmənt/",
        "definition": "款项；支付",
        "partOfSpeech": "n.",
        "example": "Example sentence for payment."
    },
    {
        "word": "passion",
        "phonetic": "/ˈpæʃn/",
        "definition": "热情；酷爱",
        "partOfSpeech": "n.",
        "example": "Example sentence for passion."
    },
    {
        "word": "challenge",
        "phonetic": "/ˈtʃælɪndʒ/",
        "definition": "挑战",
        "partOfSpeech": "v/n.",
        "example": "Example sentence for challenge."
    },
    {
        "word": "giant",
        "phonetic": "/ˈdʒaɪənt/",
        "definition": "巨人；巨大的",
        "partOfSpeech": "n./a.",
        "example": "Example sentence for giant."
    },
    {
        "word": "critic",
        "phonetic": "/ˈkrɪtɪk/",
        "definition": "批评者；反对者",
        "partOfSpeech": "n.",
        "example": "Example sentence for critic."
    },
    {
        "word": "generate",
        "phonetic": "/ˈdʒenəreɪt/",
        "definition": "产生；引发",
        "partOfSpeech": "vt.",
        "example": "Example sentence for generate."
    },
    {
        "word": "initiative",
        "phonetic": "/ɪˈnɪʃətɪv/",
        "definition": "倡议；主动性",
        "partOfSpeech": "n.",
        "example": "Example sentence for initiative."
    },
    {
        "word": "convert",
        "phonetic": "/kənˈvɜːrt/",
        "definition": "(使)转变",
        "partOfSpeech": "v.",
        "example": "Example sentence for convert."
    },
    {
        "word": "executive",
        "phonetic": "/ɪɡˈzekjutɪv/",
        "definition": "主管；经理",
        "partOfSpeech": "n.",
        "example": "Example sentence for executive."
    },
    {
        "word": "navigate",
        "phonetic": "/ˈnævɪɡeɪt/",
        "definition": "导航；航行",
        "partOfSpeech": "v.",
        "example": "Example sentence for navigate."
    },
    {
        "word": "exaggerate",
        "phonetic": "/ɪɡˈzædʒəreɪt/",
        "definition": "夸大",
        "partOfSpeech": "v.",
        "example": "Example sentence for exaggerate."
    },
    {
        "word": "consume",
        "phonetic": "/kənˈsjuːm/",
        "definition": "消耗；花费",
        "partOfSpeech": "vt.",
        "example": "Example sentence for consume."
    },
    {
        "word": "ideal",
        "phonetic": "/aɪˈdiːəl/",
        "definition": "理想的；不实际的",
        "partOfSpeech": "a.",
        "example": "Example sentence for ideal."
    },
    {
        "word": "boost",
        "phonetic": "/buːst/",
        "definition": "提高；推动",
        "partOfSpeech": "n.",
        "example": "Example sentence for boost."
    },
    {
        "word": "expose",
        "phonetic": "/ɪkˈspoʊz/",
        "definition": "暴露",
        "partOfSpeech": "vt.",
        "example": "Example sentence for expose."
    },
    {
        "word": "embrace",
        "phonetic": "/ɪmˈbreɪs/",
        "definition": "拥抱",
        "partOfSpeech": "vt.",
        "example": "Example sentence for embrace."
    },
    {
        "word": "donation",
        "phonetic": "/doʊˈneɪʃn/",
        "definition": "捐赠",
        "partOfSpeech": "n.",
        "example": "Example sentence for donation."
    },
    {
        "word": "efficient",
        "phonetic": "/ɪˈfɪʃnt/",
        "definition": "高效的",
        "partOfSpeech": "a.",
        "example": "Example sentence for efficient."
    },
    {
        "word": "keen",
        "phonetic": "/kiːn/",
        "definition": "热衷的；着迷的",
        "partOfSpeech": "a.",
        "example": "Example sentence for keen."
    },
    {
        "word": "expansive",
        "phonetic": "/ɪkˈspænsɪv/",
        "definition": "广阔的",
        "partOfSpeech": "a.",
        "example": "Example sentence for expansive."
    },
    {
        "word": "conscience",
        "phonetic": "/ˈkɑːnʃəns/",
        "definition": "良心",
        "partOfSpeech": "n.",
        "example": "Example sentence for conscience."
    },
    {
        "word": "electrical",
        "phonetic": "/ɪˈlektrɪkl/",
        "definition": "电的",
        "partOfSpeech": "a.",
        "example": "Example sentence for electrical."
    },
    {
        "word": "equip",
        "phonetic": "/ɪˈkwɪp/",
        "definition": "装备",
        "partOfSpeech": "vt.",
        "example": "Example sentence for equip."
    },
    {
        "word": "routine",
        "phonetic": "/ruːˈtiːn/",
        "definition": "例行公事",
        "partOfSpeech": "n.",
        "example": "Example sentence for routine."
    },
    {
        "word": "sample",
        "phonetic": "/ˈsæmpl/",
        "definition": "样品",
        "partOfSpeech": "n.",
        "example": "Example sentence for sample."
    },
    {
        "word": "annual",
        "phonetic": "/ˈænjuəl/",
        "definition": "每年的；年报",
        "partOfSpeech": "a./n.",
        "example": "Example sentence for annual."
    },
    {
        "word": "household",
        "phonetic": "/ˈhaʊshəʊld/",
        "definition": "家喻户晓的",
        "partOfSpeech": "a.",
        "example": "Example sentence for household."
    },
    {
        "word": "fraction",
        "phonetic": "/ˈfrækʃn/",
        "definition": "小部分；分数",
        "partOfSpeech": "n.",
        "example": "Example sentence for fraction."
    },
    {
        "word": "occupation",
        "phonetic": "/ˌɑːkjuˈpeɪʃn/",
        "definition": "职业",
        "partOfSpeech": "n.",
        "example": "Example sentence for occupation."
    },
    {
        "word": "gaze",
        "phonetic": "/ɡeɪz/",
        "definition": "注视",
        "partOfSpeech": "v/n.",
        "example": "Example sentence for gaze."
    },
    {
        "word": "vulnerable",
        "phonetic": "/ˈvʌlnərəbl/",
        "definition": "脆弱的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for vulnerable."
    },
    {
        "word": "jealous",
        "phonetic": "/ˈdʒeləs/",
        "definition": "妒忌的",
        "partOfSpeech": "a.",
        "example": "Example sentence for jealous."
    },
    {
        "word": "decisive",
        "phonetic": "/dɪˈsaɪsɪv/",
        "definition": "决断的",
        "partOfSpeech": "a.",
        "example": "Example sentence for decisive."
    },
    {
        "word": "betray",
        "phonetic": "/bɪˈtreɪ/",
        "definition": "背叛；泄露",
        "partOfSpeech": "vt.",
        "example": "Example sentence for betray."
    },
    {
        "word": "bankrupt",
        "phonetic": "/ˈbæŋkrʌpt/",
        "definition": "破产的",
        "partOfSpeech": "a.",
        "example": "Example sentence for bankrupt."
    },
    {
        "word": "derive",
        "phonetic": "/dɪˈraɪv/",
        "definition": "得到",
        "partOfSpeech": "vt.",
        "example": "Example sentence for derive."
    },
    {
        "word": "sexual",
        "phonetic": "/ˈsekʃuəl/",
        "definition": "性别的",
        "partOfSpeech": "a.",
        "example": "Example sentence for sexual."
    },
    {
        "word": "drain",
        "phonetic": "/dreɪn/",
        "definition": "排走；下水道",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for drain."
    },
    {
        "word": "integral",
        "phonetic": "/ˈɪntɪɡrəl/",
        "definition": "基本的",
        "partOfSpeech": "a.",
        "example": "Example sentence for integral."
    },
    {
        "word": "initiate",
        "phonetic": "/ɪˈnɪʃieɪt/",
        "definition": "开始",
        "partOfSpeech": "vt.",
        "example": "Example sentence for initiate."
    },
    {
        "word": "upset",
        "phonetic": "/ʌpˈset/",
        "definition": "打乱；心烦的",
        "partOfSpeech": "vt./a.",
        "example": "Example sentence for upset."
    },
    {
        "word": "subsidy",
        "phonetic": "/ˈsʌbsɪdi/",
        "definition": "津贴",
        "partOfSpeech": "n.",
        "example": "Example sentence for subsidy."
    },
    {
        "word": "casual",
        "phonetic": "/ˈkæʒuəl/",
        "definition": "马虎的；偶然的",
        "partOfSpeech": "a.",
        "example": "Example sentence for casual."
    },
    {
        "word": "deteriorate",
        "phonetic": "/dɪˈtɪriəreɪt/",
        "definition": "恶化",
        "partOfSpeech": "v.",
        "example": "Example sentence for deteriorate."
    },
    {
        "word": "patience",
        "phonetic": "/ˈpeɪʃns/",
        "definition": "耐心",
        "partOfSpeech": "n.",
        "example": "Example sentence for patience."
    },
    {
        "word": "sensitive",
        "phonetic": "/ˈsensətɪv/",
        "definition": "敏感的",
        "partOfSpeech": "a.",
        "example": "Example sentence for sensitive."
    },
    {
        "word": "sacrifice",
        "phonetic": "/ˈsækrɪfaɪs/",
        "definition": "牺牲；献祭",
        "partOfSpeech": "v/n.",
        "example": "Example sentence for sacrifice."
    },
    {
        "word": "manufacture",
        "phonetic": "/ˌmænjuˈfæktʃər/",
        "definition": "制造",
        "partOfSpeech": "vt.",
        "example": "Example sentence for manufacture."
    },
    {
        "word": "freight",
        "phonetic": "/freɪt/",
        "definition": "货物；运送(货物)",
        "partOfSpeech": "n./vt.",
        "example": "Example sentence for freight."
    },
    {
        "word": "implement",
        "phonetic": "/ˈɪmplɪment/",
        "definition": "实施",
        "partOfSpeech": "vt.",
        "example": "Example sentence for implement."
    },
    {
        "word": "initial",
        "phonetic": "/ɪˈnɪʃl/",
        "definition": "开始的；首字母",
        "partOfSpeech": "a./n.",
        "example": "Example sentence for initial."
    },
    {
        "word": "portion",
        "phonetic": "/ˈpɔːrʃn/",
        "definition": "部分；分配",
        "partOfSpeech": "n./vt.",
        "example": "Example sentence for portion."
    },
    {
        "word": "skeptical",
        "phonetic": "/ˈskeptɪkl/",
        "definition": "表示怀疑的",
        "partOfSpeech": "a.",
        "example": "Example sentence for skeptical."
    },
    {
        "word": "compact",
        "phonetic": "/kəmˈpækt/",
        "definition": "紧凑的；合同",
        "partOfSpeech": "a./n.",
        "example": "Example sentence for compact."
    },
    {
        "word": "profitable",
        "phonetic": "/ˈprɑːfɪtəbl/",
        "definition": "有益的",
        "partOfSpeech": "a.",
        "example": "Example sentence for profitable."
    },
    {
        "word": "metric",
        "phonetic": "/ˈmetrɪk/",
        "definition": "公制的；米制的",
        "partOfSpeech": "a.",
        "example": "Example sentence for metric."
    },
    {
        "word": "suspect",
        "phonetic": "/səˈspekt/",
        "definition": "觉得；怀疑",
        "partOfSpeech": "vt.",
        "example": "Example sentence for suspect."
    },
    {
        "word": "appliance",
        "phonetic": "/əˈplaɪəns/",
        "definition": "电器；应用",
        "partOfSpeech": "n.",
        "example": "Example sentence for appliance."
    },
    {
        "word": "prey",
        "phonetic": "/preɪ/",
        "definition": "猎物；捕食",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for prey."
    },
    {
        "word": "relieve",
        "phonetic": "/rɪˈliːv/",
        "definition": "使轻松；减轻",
        "partOfSpeech": "vt.",
        "example": "Example sentence for relieve."
    },
    {
        "word": "fake",
        "phonetic": "/feɪk/",
        "definition": "假货；骗子；假的",
        "partOfSpeech": "n./a.",
        "example": "Example sentence for fake."
    },
    {
        "word": "statistics",
        "phonetic": "/stəˈtɪstɪks/",
        "definition": "统计学",
        "partOfSpeech": "n.",
        "example": "Example sentence for statistics."
    },
    {
        "word": "scope",
        "phonetic": "/skoʊp/",
        "definition": "范围；眼界",
        "partOfSpeech": "n.",
        "example": "Example sentence for scope."
    },
    {
        "word": "endure",
        "phonetic": "/ɪnˈdʊr/",
        "definition": "忍受",
        "partOfSpeech": "v.",
        "example": "Example sentence for endure."
    },
    {
        "word": "residential",
        "phonetic": "/ˌrezɪˈdenʃl/",
        "definition": "住宅的",
        "partOfSpeech": "a.",
        "example": "Example sentence for residential."
    },
    {
        "word": "lounge",
        "phonetic": "/laʊndʒ/",
        "definition": "休息厅；闲逛",
        "partOfSpeech": "n./vi.",
        "example": "Example sentence for lounge."
    },
    {
        "word": "scratch",
        "phonetic": "/skrætʃ/",
        "definition": "抓；抓痕",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for scratch."
    },
    {
        "word": "parade",
        "phonetic": "/pəˈreɪd/",
        "definition": "游行；检阅",
        "partOfSpeech": "n.",
        "example": "Example sentence for parade."
    },
    {
        "word": "permanent",
        "phonetic": "/ˈpɜːrmənənt/",
        "definition": "永久的",
        "partOfSpeech": "a.",
        "example": "Example sentence for permanent."
    },
    {
        "word": "violation",
        "phonetic": "/ˌvaɪəˈleɪʃn/",
        "definition": "违反；违背",
        "partOfSpeech": "n.",
        "example": "Example sentence for violation."
    },
    {
        "word": "satisfactory",
        "phonetic": "/ˌsætɪsˈfæktəri/",
        "definition": "满意的",
        "partOfSpeech": "a.",
        "example": "Example sentence for satisfactory."
    },
    {
        "word": "conserve",
        "phonetic": "/kənˈsɜːrv/",
        "definition": "保护；保存",
        "partOfSpeech": "vt.",
        "example": "Example sentence for conserve."
    },
    {
        "word": "embarrass",
        "phonetic": "/ɪmˈbærəs/",
        "definition": "使尴尬",
        "partOfSpeech": "vt.",
        "example": "Example sentence for embarrass."
    },
    {
        "word": "instruct",
        "phonetic": "/ɪnˈstrʌkt/",
        "definition": "指示；教育",
        "partOfSpeech": "vt.",
        "example": "Example sentence for instruct."
    },
    {
        "word": "bonus",
        "phonetic": "/ˈboʊnəs/",
        "definition": "奖金",
        "partOfSpeech": "n.",
        "example": "Example sentence for bonus."
    },
    {
        "word": "defy",
        "phonetic": "/dɪˈfaɪ/",
        "definition": "违抗",
        "partOfSpeech": "vt.",
        "example": "Example sentence for defy."
    },
    {
        "word": "output",
        "phonetic": "/ˈaʊtpʊt/",
        "definition": "产量；输出",
        "partOfSpeech": "n.",
        "example": "Example sentence for output."
    },
    {
        "word": "abundant",
        "phonetic": "/əˈbʌndənt/",
        "definition": "大量的",
        "partOfSpeech": "a.",
        "example": "Example sentence for abundant."
    },
    {
        "word": "notorious",
        "phonetic": "/noʊˈtɔːriəs/",
        "definition": "臭名昭著的",
        "partOfSpeech": "a.",
        "example": "Example sentence for notorious."
    },
    {
        "word": "precise",
        "phonetic": "/prɪˈsaɪs/",
        "definition": "精确的；严谨的",
        "partOfSpeech": "a.",
        "example": "Example sentence for precise."
    },
    {
        "word": "offspring",
        "phonetic": "/ˈɔːfsprɪŋ/",
        "definition": "子女；后代",
        "partOfSpeech": "n.",
        "example": "Example sentence for offspring."
    },
    {
        "word": "frame",
        "phonetic": "/freɪm/",
        "definition": "体系；框架",
        "partOfSpeech": "n.",
        "example": "Example sentence for frame."
    },
    {
        "word": "reward",
        "phonetic": "/rɪˈwɔːrd/",
        "definition": "奖励；酬金",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for reward."
    },
    {
        "word": "nurture",
        "phonetic": "/ˈnɜːrtʃər/",
        "definition": "养育；培育",
        "partOfSpeech": "vt./n.",
        "example": "Example sentence for nurture."
    },
    {
        "word": "transparent",
        "phonetic": "/trænsˈpærənt/",
        "definition": "透明的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for transparent."
    },
    {
        "word": "construct",
        "phonetic": "/kənˈstrʌkt/",
        "definition": "建造",
        "partOfSpeech": "vt.",
        "example": "Example sentence for construct."
    },
    {
        "word": "inferior",
        "phonetic": "/ɪnˈfɪriər/",
        "definition": "低劣的；下级的",
        "partOfSpeech": "a.",
        "example": "Example sentence for inferior."
    },
    {
        "word": "cheat",
        "phonetic": "/tʃiːt/",
        "definition": "欺骗；作弊；欺骗",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for cheat."
    },
    {
        "word": "quest",
        "phonetic": "/kwest/",
        "definition": "探索",
        "partOfSpeech": "n.",
        "example": "Example sentence for quest."
    },
    {
        "word": "vanish",
        "phonetic": "/ˈvænɪʃ/",
        "definition": "消失",
        "partOfSpeech": "vi.",
        "example": "Example sentence for vanish."
    },
    {
        "word": "vague",
        "phonetic": "/veɪɡ/",
        "definition": "含糊的；模糊的",
        "partOfSpeech": "a.",
        "example": "Example sentence for vague."
    },
    {
        "word": "occasional",
        "phonetic": "/əˈkeɪʒənl/",
        "definition": "偶尔的",
        "partOfSpeech": "a.",
        "example": "Example sentence for occasional."
    },
    {
        "word": "forum",
        "phonetic": "/ˈfɔːrəm/",
        "definition": "论坛；讨论区",
        "partOfSpeech": "n.",
        "example": "Example sentence for forum."
    },
    {
        "word": "respectively",
        "phonetic": "/rɪˈspektɪvli/",
        "definition": "分别地",
        "partOfSpeech": "ad.",
        "example": "Example sentence for respectively."
    },
    {
        "word": "autonomy",
        "phonetic": "/ɔːˈtɑːnəmi/",
        "definition": "自治(权)",
        "partOfSpeech": "n.",
        "example": "Example sentence for autonomy."
    },
    {
        "word": "aboard",
        "phonetic": "/əˈbɔːrd/",
        "definition": "在船/飞机/车上",
        "partOfSpeech": "ad.",
        "example": "Example sentence for aboard."
    },
    {
        "word": "conduct",
        "phonetic": "/kənˈdʌkt/",
        "definition": "进行；举止",
        "partOfSpeech": "vt./n.",
        "example": "Example sentence for conduct."
    },
    {
        "word": "shift",
        "phonetic": "/ʃɪft/",
        "definition": "转移；转变",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for shift."
    },
    {
        "word": "proposal",
        "phonetic": "/prəˈpoʊzl/",
        "definition": "建议",
        "partOfSpeech": "n.",
        "example": "Example sentence for proposal."
    },
    {
        "word": "merely",
        "phonetic": "/ˈmɪrli/",
        "definition": "仅仅",
        "partOfSpeech": "ad.",
        "example": "Example sentence for merely."
    },
    {
        "word": "condition",
        "phonetic": "/kənˈdɪʃn/",
        "definition": "条件；状况",
        "partOfSpeech": "n.",
        "example": "Example sentence for condition."
    },
    {
        "word": "discount",
        "phonetic": "/ˈdɪskaʊnt/",
        "definition": "折扣",
        "partOfSpeech": "n.",
        "example": "Example sentence for discount."
    },
    {
        "word": "reservation",
        "phonetic": "/ˌrezərˈveɪʃn/",
        "definition": "预订",
        "partOfSpeech": "n.",
        "example": "Example sentence for reservation."
    },
    {
        "word": "artificial",
        "phonetic": "/ˌɑːrtɪˈfɪʃl/",
        "definition": "人造的",
        "partOfSpeech": "a.",
        "example": "Example sentence for artificial."
    },
    {
        "word": "stem",
        "phonetic": "/stem/",
        "definition": "茎；阻止",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for stem."
    },
    {
        "word": "critical",
        "phonetic": "/ˈkrɪtɪkl/",
        "definition": "严重的",
        "partOfSpeech": "a.",
        "example": "Example sentence for critical."
    },
    {
        "word": "graduate",
        "phonetic": "/ˈɡrædʒuət/",
        "definition": "毕业生",
        "partOfSpeech": "n.",
        "example": "Example sentence for graduate."
    },
    {
        "word": "represent",
        "phonetic": "/ˌreprɪˈzent/",
        "definition": "代表；象征",
        "partOfSpeech": "v.",
        "example": "Example sentence for represent."
    },
    {
        "word": "dim",
        "phonetic": "/dɪm/",
        "definition": "昏暗的；(使) 变暗",
        "partOfSpeech": "a./v.",
        "example": "Example sentence for dim."
    },
    {
        "word": "concern",
        "phonetic": "/kənˈsɜːrn/",
        "definition": "关心",
        "partOfSpeech": "n.",
        "example": "Example sentence for concern."
    },
    {
        "word": "anyhow",
        "phonetic": "/ˈenihaʊ/",
        "definition": "无论如何",
        "partOfSpeech": "ad.",
        "example": "Example sentence for anyhow."
    },
    {
        "word": "abandon",
        "phonetic": "/əˈbændən/",
        "definition": "放弃",
        "partOfSpeech": "vt.",
        "example": "Example sentence for abandon."
    },
    {
        "word": "obligation",
        "phonetic": "/ˌɑːblɪˈɡeɪʃn/",
        "definition": "义务",
        "partOfSpeech": "n.",
        "example": "Example sentence for obligation."
    },
    {
        "word": "scrutiny",
        "phonetic": "/ˈskruːtəni/",
        "definition": "详细检查",
        "partOfSpeech": "n.",
        "example": "Example sentence for scrutiny."
    },
    {
        "word": "originate",
        "phonetic": "/əˈrɪdʒɪneɪt/",
        "definition": "起源于",
        "partOfSpeech": "vi.",
        "example": "Example sentence for originate."
    },
    {
        "word": "administer",
        "phonetic": "/ədˈmɪnɪstər/",
        "definition": "管理",
        "partOfSpeech": "vt.",
        "example": "Example sentence for administer."
    },
    {
        "word": "illustrate",
        "phonetic": "/ˈɪləstreɪt/",
        "definition": "说明",
        "partOfSpeech": "vt.",
        "example": "Example sentence for illustrate."
    },
    {
        "word": "sightseeing",
        "phonetic": "/ˈsaɪtsiːɪŋ/",
        "definition": "观光",
        "partOfSpeech": "n.",
        "example": "Example sentence for sightseeing."
    },
    {
        "word": "skim",
        "phonetic": "/skɪm/",
        "definition": "浏览；略读",
        "partOfSpeech": "v.",
        "example": "Example sentence for skim."
    },
    {
        "word": "collapse",
        "phonetic": "/kəˈlæps/",
        "definition": "倒塌；崩溃",
        "partOfSpeech": "n.",
        "example": "Example sentence for collapse."
    },
    {
        "word": "representation",
        "phonetic": "/ˌreprɪzenˈteɪʃn/",
        "definition": "表现",
        "partOfSpeech": "n.",
        "example": "Example sentence for representation."
    },
    {
        "word": "adjust",
        "phonetic": "/əˈdʒʌst/",
        "definition": "调整；适应",
        "partOfSpeech": "v.",
        "example": "Example sentence for adjust."
    },
    {
        "word": "impress",
        "phonetic": "/ɪmˈpres/",
        "definition": "使敬佩",
        "partOfSpeech": "vt.",
        "example": "Example sentence for impress."
    },
    {
        "word": "champagne",
        "phonetic": "/ʃæmˈpeɪn/",
        "definition": "香槟酒",
        "partOfSpeech": "n.",
        "example": "Example sentence for champagne."
    },
    {
        "word": "bound",
        "phonetic": "/baʊnd/",
        "definition": "一定的；跳跃",
        "partOfSpeech": "a./v.",
        "example": "Example sentence for bound."
    },
    {
        "word": "federal",
        "phonetic": "/ˈfedərəl/",
        "definition": "联邦制的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for federal."
    },
    {
        "word": "amaze",
        "phonetic": "/əˈmeɪz/",
        "definition": "使惊奇",
        "partOfSpeech": "vt.",
        "example": "Example sentence for amaze."
    },
    {
        "word": "apart",
        "phonetic": "/əˈpɑːrt/",
        "definition": "分开",
        "partOfSpeech": "ad.",
        "example": "Example sentence for apart."
    },
    {
        "word": "flock",
        "phonetic": "/flɑːk/",
        "definition": "蜂拥；群集",
        "partOfSpeech": "v.",
        "example": "Example sentence for flock."
    },
    {
        "word": "exceed",
        "phonetic": "/ɪkˈsiːd/",
        "definition": "超过",
        "partOfSpeech": "vt.",
        "example": "Example sentence for exceed."
    },
    {
        "word": "trap",
        "phonetic": "/træp/",
        "definition": "陷阱；困境",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for trap."
    },
    {
        "word": "resolution",
        "phonetic": "/ˌrezəˈluːʃn/",
        "definition": "决心；解决",
        "partOfSpeech": "n.",
        "example": "Example sentence for resolution."
    },
    {
        "word": "coordinate",
        "phonetic": "/koʊˈɔːrdɪneɪt/",
        "definition": "协调",
        "partOfSpeech": "vt.",
        "example": "Example sentence for coordinate."
    },
    {
        "word": "incredible",
        "phonetic": "/ɪnˈkredəbl/",
        "definition": "难以置信",
        "partOfSpeech": "a.",
        "example": "Example sentence for incredible."
    },
    {
        "word": "existence",
        "phonetic": "/ɪɡˈzɪstəns/",
        "definition": "存在；生存",
        "partOfSpeech": "n.",
        "example": "Example sentence for existence."
    },
    {
        "word": "corrupt",
        "phonetic": "/kəˈrʌpt/",
        "definition": "腐败的",
        "partOfSpeech": "a.",
        "example": "Example sentence for corrupt."
    },
    {
        "word": "correspondence",
        "phonetic": "/ˌkɒrəˈspɒndəns/",
        "definition": "符合",
        "partOfSpeech": "n.",
        "example": "Example sentence for correspondence."
    },
    {
        "word": "multiply",
        "phonetic": "/ˈmʌltɪplaɪ/",
        "definition": "乘",
        "partOfSpeech": "v.",
        "example": "Example sentence for multiply."
    },
    {
        "word": "stroke",
        "phonetic": "/stroʊk/",
        "definition": "笔画；轻拭",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for stroke."
    },
    {
        "word": "combat",
        "phonetic": "/ˈkɑːmbæt/",
        "definition": "战斗；斗争",
        "partOfSpeech": "n.",
        "example": "Example sentence for combat."
    },
    {
        "word": "extravagant",
        "phonetic": "/ɪkˈstrævəɡənt/",
        "definition": "奢侈的",
        "partOfSpeech": "a.",
        "example": "Example sentence for extravagant."
    },
    {
        "word": "conclude",
        "phonetic": "/kənˈkluːd/",
        "definition": "推断出；总结",
        "partOfSpeech": "v.",
        "example": "Example sentence for conclude."
    },
    {
        "word": "tremendous",
        "phonetic": "/trəˈmendəs/",
        "definition": "巨大的",
        "partOfSpeech": "a.",
        "example": "Example sentence for tremendous."
    },
    {
        "word": "optimistic",
        "phonetic": "/ˌɑːptɪˈmɪstɪk/",
        "definition": "乐观的",
        "partOfSpeech": "a.",
        "example": "Example sentence for optimistic."
    },
    {
        "word": "adequate",
        "phonetic": "/ˈædɪkwət/",
        "definition": "合格的",
        "partOfSpeech": "a.",
        "example": "Example sentence for adequate."
    },
    {
        "word": "access",
        "phonetic": "/ˈækses/",
        "definition": "入口；到达",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for access."
    },
    {
        "word": "trend",
        "phonetic": "/trend/",
        "definition": "趋势；时尚",
        "partOfSpeech": "n.",
        "example": "Example sentence for trend."
    },
    {
        "word": "interview",
        "phonetic": "/ˈɪntərvjuː/",
        "definition": "会见；面试",
        "partOfSpeech": "vt./n.",
        "example": "Example sentence for interview."
    },
    {
        "word": "publish",
        "phonetic": "/ˈpʌblɪʃ/",
        "definition": "发布；出版",
        "partOfSpeech": "v.",
        "example": "Example sentence for publish."
    },
    {
        "word": "effective",
        "phonetic": "/ɪˈfektɪv/",
        "definition": "有效的；实际的",
        "partOfSpeech": "a.",
        "example": "Example sentence for effective."
    },
    {
        "word": "harsh",
        "phonetic": "/hɑːrʃ/",
        "definition": "严厉的",
        "partOfSpeech": "a.",
        "example": "Example sentence for harsh."
    },
    {
        "word": "statement",
        "phonetic": "/ˈsteɪtmənt/",
        "definition": "声明；阐述",
        "partOfSpeech": "n.",
        "example": "Example sentence for statement."
    },
    {
        "word": "affect",
        "phonetic": "/əˈfekt/",
        "definition": "影响；使感动",
        "partOfSpeech": "v.",
        "example": "Example sentence for affect."
    },
    {
        "word": "rather",
        "phonetic": "/ˈræðər/",
        "definition": "相当；相反",
        "partOfSpeech": "adv.",
        "example": "Example sentence for rather."
    },
    {
        "word": "regulate",
        "phonetic": "/ˈreɡjuleɪt/",
        "definition": "管理；调节",
        "partOfSpeech": "vt.",
        "example": "Example sentence for regulate."
    },
    {
        "word": "medium",
        "phonetic": "/ˈmiːdiəm/",
        "definition": "中间的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for medium."
    },
    {
        "word": "schedule",
        "phonetic": "/ˈskedʒuːl/",
        "definition": "日程安排",
        "partOfSpeech": "n.",
        "example": "Example sentence for schedule."
    },
    {
        "word": "revenue",
        "phonetic": "/ˈrevənuː/",
        "definition": "收入；税收",
        "partOfSpeech": "n.",
        "example": "Example sentence for revenue."
    },
    {
        "word": "rare",
        "phonetic": "/rer/",
        "definition": "稀有的；珍贵的",
        "partOfSpeech": "a.",
        "example": "Example sentence for rare."
    },
    {
        "word": "sufficient",
        "phonetic": "/səˈfɪʃnt/",
        "definition": "足够的",
        "partOfSpeech": "a.",
        "example": "Example sentence for sufficient."
    },
    {
        "word": "industrialize",
        "phonetic": "/ɪnˈdʌstriəlaɪz/",
        "definition": "工业化",
        "partOfSpeech": "v.",
        "example": "Example sentence for industrialize."
    },
    {
        "word": "collection",
        "phonetic": "/kəˈlekʃn/",
        "definition": "收藏品",
        "partOfSpeech": "n.",
        "example": "Example sentence for collection."
    },
    {
        "word": "comprehensive",
        "phonetic": "/ˌkɒmprɪˈhensɪv/",
        "definition": "全面的",
        "partOfSpeech": "a.",
        "example": "Example sentence for comprehensive."
    },
    {
        "word": "instant",
        "phonetic": "/ˈɪnstənt/",
        "definition": "立即的",
        "partOfSpeech": "a.",
        "example": "Example sentence for instant."
    },
    {
        "word": "prime",
        "phonetic": "/praɪm/",
        "definition": "首要的",
        "partOfSpeech": "a.",
        "example": "Example sentence for prime."
    },
    {
        "word": "assurance",
        "phonetic": "/əˈʃʊrəns/",
        "definition": "信心；保证",
        "partOfSpeech": "n.",
        "example": "Example sentence for assurance."
    },
    {
        "word": "surf",
        "phonetic": "/sɜːrf/",
        "definition": "上网；冲浪",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for surf."
    },
    {
        "word": "liberate",
        "phonetic": "/ˈlɪbəreɪt/",
        "definition": "解放；释出",
        "partOfSpeech": "vt.",
        "example": "Example sentence for liberate."
    },
    {
        "word": "enclose",
        "phonetic": "/ɪnˈkloʊz/",
        "definition": "围住",
        "partOfSpeech": "vt.",
        "example": "Example sentence for enclose."
    },
    {
        "word": "imaginative",
        "phonetic": "/ɪˈmædʒɪnətɪv/",
        "definition": "爱想象的",
        "partOfSpeech": "a.",
        "example": "Example sentence for imaginative."
    },
    {
        "word": "portray",
        "phonetic": "/pɔːrˈtreɪ/",
        "definition": "描绘；扮演",
        "partOfSpeech": "vt.",
        "example": "Example sentence for portray."
    },
    {
        "word": "feast",
        "phonetic": "/fiːst/",
        "definition": "盛宴；宴饮",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for feast."
    },
    {
        "word": "disclose",
        "phonetic": "/dɪsˈkloʊz/",
        "definition": "透露",
        "partOfSpeech": "vt.",
        "example": "Example sentence for disclose."
    },
    {
        "word": "inflation",
        "phonetic": "/ɪnˈfleɪʃn/",
        "definition": "通货膨胀",
        "partOfSpeech": "n.",
        "example": "Example sentence for inflation."
    },
    {
        "word": "orbit",
        "phonetic": "/ˈɔːrbɪt/",
        "definition": "轨道；绕轨",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for orbit."
    },
    {
        "word": "disrupt",
        "phonetic": "/dɪsˈrʌpt/",
        "definition": "使中断；扰乱",
        "partOfSpeech": "v.",
        "example": "Example sentence for disrupt."
    },
    {
        "word": "institution",
        "phonetic": "/ˌɪnstɪˈtuːʃn/",
        "definition": "机构",
        "partOfSpeech": "n.",
        "example": "Example sentence for institution."
    },
    {
        "word": "fare",
        "phonetic": "/fer/",
        "definition": "票价",
        "partOfSpeech": "n.",
        "example": "Example sentence for fare."
    },
    {
        "word": "frustrate",
        "phonetic": "/ˈfrʌstreɪt/",
        "definition": "挫败",
        "partOfSpeech": "v.",
        "example": "Example sentence for frustrate."
    },
    {
        "word": "attain",
        "phonetic": "/əˈteɪn/",
        "definition": "达到；获得",
        "partOfSpeech": "vt.",
        "example": "Example sentence for attain."
    },
    {
        "word": "repay",
        "phonetic": "/rɪˈpeɪ/",
        "definition": "归还；报答",
        "partOfSpeech": "vt.",
        "example": "Example sentence for repay."
    },
    {
        "word": "exotic",
        "phonetic": "/ɪɡˈzɑːtɪk/",
        "definition": "异国的",
        "partOfSpeech": "a.",
        "example": "Example sentence for exotic."
    },
    {
        "word": "provision",
        "phonetic": "/prəˈvɪʒn/",
        "definition": "供应；条款",
        "partOfSpeech": "n.",
        "example": "Example sentence for provision."
    },
    {
        "word": "imperative",
        "phonetic": "/ɪmˈperətɪv/",
        "definition": "必要的",
        "partOfSpeech": "a.",
        "example": "Example sentence for imperative."
    },
    {
        "word": "compassion",
        "phonetic": "/kəmˈpæʃn/",
        "definition": "怜悯；同情",
        "partOfSpeech": "n.",
        "example": "Example sentence for compassion."
    },
    {
        "word": "signify",
        "phonetic": "/ˈsɪɡnɪfaɪ/",
        "definition": "表示；意味着",
        "partOfSpeech": "v.",
        "example": "Example sentence for signify."
    },
    {
        "word": "surpass",
        "phonetic": "/sərˈpæs/",
        "definition": "胜过",
        "partOfSpeech": "v.",
        "example": "Example sentence for surpass."
    },
    {
        "word": "flourish",
        "phonetic": "/ˈflɜːrɪʃ/",
        "definition": "繁荣；挥动",
        "partOfSpeech": "vi./vt.",
        "example": "Example sentence for flourish."
    },
    {
        "word": "generous",
        "phonetic": "/ˈdʒenərəs/",
        "definition": "慷慨的",
        "partOfSpeech": "a.",
        "example": "Example sentence for generous."
    },
    {
        "word": "entertain",
        "phonetic": "/ˌentərˈteɪn/",
        "definition": "款待",
        "partOfSpeech": "v.",
        "example": "Example sentence for entertain."
    },
    {
        "word": "misery",
        "phonetic": "/ˈmɪzəri/",
        "definition": "痛苦；不幸",
        "partOfSpeech": "n.",
        "example": "Example sentence for misery."
    },
    {
        "word": "dip",
        "phonetic": "/dɪp/",
        "definition": "浸；落下",
        "partOfSpeech": "vi.",
        "example": "Example sentence for dip."
    },
    {
        "word": "misfortune",
        "phonetic": "/ˌmɪsˈfɔːrtʃuːn/",
        "definition": "不幸",
        "partOfSpeech": "n.",
        "example": "Example sentence for misfortune."
    },
    {
        "word": "devise",
        "phonetic": "/dɪˈvaɪz/",
        "definition": "发明，设计",
        "partOfSpeech": "vt.",
        "example": "Example sentence for devise."
    },
    {
        "word": "venture",
        "phonetic": "/ˈventʃər/",
        "definition": "冒险；敢于",
        "partOfSpeech": "v.",
        "example": "Example sentence for venture."
    },
    {
        "word": "dread",
        "phonetic": "/dred/",
        "definition": "担忧；可怕的",
        "partOfSpeech": "n./a.",
        "example": "Example sentence for dread."
    },
    {
        "word": "segment",
        "phonetic": "/ˈseɡmənt/",
        "definition": "部分；分割",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for segment."
    },
    {
        "word": "susceptible",
        "phonetic": "/səˈseptəbl/",
        "definition": "易受影响的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for susceptible."
    },
    {
        "word": "immerse",
        "phonetic": "/ɪˈmɜːrs/",
        "definition": "使沉浸于",
        "partOfSpeech": "v.",
        "example": "Example sentence for immerse."
    },
    {
        "word": "indispensable",
        "phonetic": "/ˌɪndɪˈspensəbl/",
        "definition": "必需的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for indispensable."
    },
    {
        "word": "capable",
        "phonetic": "/ˈkeɪpəbl/",
        "definition": "有能力的",
        "partOfSpeech": "a.",
        "example": "Example sentence for capable."
    },
    {
        "word": "classic",
        "phonetic": "/ˈklæsɪk/",
        "definition": "经典的",
        "partOfSpeech": "a.",
        "example": "Example sentence for classic."
    },
    {
        "word": "disorder",
        "phonetic": "/dɪsˈɔːrdər/",
        "definition": "混乱；失调",
        "partOfSpeech": "n.",
        "example": "Example sentence for disorder."
    },
    {
        "word": "acknowledge",
        "phonetic": "/əkˈnɒlɪdʒ/",
        "definition": "承认；接受",
        "partOfSpeech": "vt.",
        "example": "Example sentence for acknowledge."
    },
    {
        "word": "evidence",
        "phonetic": "/ˈevɪdəns/",
        "definition": "证据",
        "partOfSpeech": "n.",
        "example": "Example sentence for evidence."
    },
    {
        "word": "primary",
        "phonetic": "/ˈpraɪmeri/",
        "definition": "首要的",
        "partOfSpeech": "a.",
        "example": "Example sentence for primary."
    },
    {
        "word": "miserable",
        "phonetic": "/ˈmɪzərəbl/",
        "definition": "痛苦的",
        "partOfSpeech": "a.",
        "example": "Example sentence for miserable."
    },
    {
        "word": "attitude",
        "phonetic": "/ˈætɪtuːd/",
        "definition": "态度；看法",
        "partOfSpeech": "n.",
        "example": "Example sentence for attitude."
    },
    {
        "word": "accustom",
        "phonetic": "/əˈkʌstəm/",
        "definition": "使适应",
        "partOfSpeech": "vt.",
        "example": "Example sentence for accustom."
    },
    {
        "word": "embark",
        "phonetic": "/ɪmˈbɑːrk/",
        "definition": "从事；上船",
        "partOfSpeech": "v.",
        "example": "Example sentence for embark."
    },
    {
        "word": "participant",
        "phonetic": "/pɑːrˈtɪsɪpənt/",
        "definition": "参与者",
        "partOfSpeech": "n.",
        "example": "Example sentence for participant."
    },
    {
        "word": "curriculum",
        "phonetic": "/kəˈrɪkjələm/",
        "definition": "课程",
        "partOfSpeech": "n.",
        "example": "Example sentence for curriculum."
    },
    {
        "word": "confront",
        "phonetic": "/kənˈfrʌnt/",
        "definition": "正视；直面",
        "partOfSpeech": "v.",
        "example": "Example sentence for confront."
    },
    {
        "word": "clip",
        "phonetic": "/klɪp/",
        "definition": "夹子；修剪",
        "partOfSpeech": "n./vt.",
        "example": "Example sentence for clip."
    },
    {
        "word": "grant",
        "phonetic": "/ɡrænt/",
        "definition": "拨款；授予",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for grant."
    },
    {
        "word": "application",
        "phonetic": "/ˌæplɪˈkeɪʃn/",
        "definition": "申请",
        "partOfSpeech": "n.",
        "example": "Example sentence for application."
    },
    {
        "word": "compensation",
        "phonetic": "/ˌkɒmpenˈseɪʃn/",
        "definition": "赔偿",
        "partOfSpeech": "n.",
        "example": "Example sentence for compensation."
    },
    {
        "word": "concentrate",
        "phonetic": "/ˈkɑːnsntreɪt/",
        "definition": "集中",
        "partOfSpeech": "v.",
        "example": "Example sentence for concentrate."
    },
    {
        "word": "extreme",
        "phonetic": "/ɪkˈstriːm/",
        "definition": "极端的；末端的",
        "partOfSpeech": "a.",
        "example": "Example sentence for extreme."
    },
    {
        "word": "vocal",
        "phonetic": "/ˈvoʊkl/",
        "definition": "直言的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for vocal."
    },
    {
        "word": "complaint",
        "phonetic": "/kəmˈpleɪnt/",
        "definition": "抱怨",
        "partOfSpeech": "n.",
        "example": "Example sentence for complaint."
    },
    {
        "word": "relate",
        "phonetic": "/rɪˈleɪt/",
        "definition": "有关联；涉及",
        "partOfSpeech": "vi.",
        "example": "Example sentence for relate."
    },
    {
        "word": "recipe",
        "phonetic": "/ˈresəpi/",
        "definition": "烹饪法，食谱",
        "partOfSpeech": "n.",
        "example": "Example sentence for recipe."
    },
    {
        "word": "understanding",
        "phonetic": "/ˌʌndəˈstændɪŋ/",
        "definition": "理解",
        "partOfSpeech": "n.",
        "example": "Example sentence for understanding."
    },
    {
        "word": "slash",
        "phonetic": "/slæʃ/",
        "definition": "大量削减",
        "partOfSpeech": "v.",
        "example": "Example sentence for slash."
    },
    {
        "word": "interrupt",
        "phonetic": "/ˌɪntəˈrʌpt/",
        "definition": "打断；中止",
        "partOfSpeech": "v.",
        "example": "Example sentence for interrupt."
    },
    {
        "word": "reduction",
        "phonetic": "/rɪˈdʌkʃn/",
        "definition": "减少；缩小",
        "partOfSpeech": "n.",
        "example": "Example sentence for reduction."
    },
    {
        "word": "invariably",
        "phonetic": "/ɪnˈveriəbli/",
        "definition": "不变地",
        "partOfSpeech": "adv.",
        "example": "Example sentence for invariably."
    },
    {
        "word": "grocery",
        "phonetic": "/ˈɡroʊsəri/",
        "definition": "食品；杂货",
        "partOfSpeech": "n.",
        "example": "Example sentence for grocery."
    },
    {
        "word": "immune",
        "phonetic": "/ɪˈmjuːn/",
        "definition": "免疫的",
        "partOfSpeech": "a.",
        "example": "Example sentence for immune."
    },
    {
        "word": "infect",
        "phonetic": "/ɪnˈfekt/",
        "definition": "传染；影响",
        "partOfSpeech": "vt.",
        "example": "Example sentence for infect."
    },
    {
        "word": "aware",
        "phonetic": "/əˈwer/",
        "definition": "意识到的",
        "partOfSpeech": "a.",
        "example": "Example sentence for aware."
    },
    {
        "word": "abroad",
        "phonetic": "/əˈbrɔːd/",
        "definition": "在国外",
        "partOfSpeech": "ad.",
        "example": "Example sentence for abroad."
    },
    {
        "word": "circular",
        "phonetic": "/ˈsɜːrkjələr/",
        "definition": "圆形的",
        "partOfSpeech": "a.",
        "example": "Example sentence for circular."
    },
    {
        "word": "hinder",
        "phonetic": "/ˈhɪndər/",
        "definition": "阻碍；束缚",
        "partOfSpeech": "v.",
        "example": "Example sentence for hinder."
    },
    {
        "word": "likelihood",
        "phonetic": "/ˈlaɪklihʊd/",
        "definition": "可能；可能性",
        "partOfSpeech": "n.",
        "example": "Example sentence for likelihood."
    },
    {
        "word": "register",
        "phonetic": "/ˈredʒɪstər/",
        "definition": "登记本",
        "partOfSpeech": "n.",
        "example": "Example sentence for register."
    },
    {
        "word": "derive",
        "phonetic": "/dɪˈraɪv/",
        "definition": "获得；取得",
        "partOfSpeech": "v.",
        "example": "Example sentence for derive."
    },
    {
        "word": "bold",
        "phonetic": "/bəʊld/",
        "definition": "勇敢的",
        "partOfSpeech": "a.",
        "example": "Example sentence for bold."
    },
    {
        "word": "muscular",
        "phonetic": "/ˈmʌskjələr/",
        "definition": "强壮的",
        "partOfSpeech": "a.",
        "example": "Example sentence for muscular."
    },
    {
        "word": "tuition",
        "phonetic": "/tjuˈɪʃn/",
        "definition": "学费；教学",
        "partOfSpeech": "n.",
        "example": "Example sentence for tuition."
    },
    {
        "word": "deplete",
        "phonetic": "/dɪˈpliːt/",
        "definition": "耗费；消耗",
        "partOfSpeech": "v.",
        "example": "Example sentence for deplete."
    },
    {
        "word": "lifespan",
        "phonetic": "/ˈlaɪfspæn/",
        "definition": "寿命",
        "partOfSpeech": "n.",
        "example": "Example sentence for lifespan."
    },
    {
        "word": "advanced",
        "phonetic": "/ədˈvɑːnst/",
        "definition": "高级的",
        "partOfSpeech": "a.",
        "example": "Example sentence for advanced."
    },
    {
        "word": "appetite",
        "phonetic": "/ˈæptɪtaɪt/",
        "definition": "胃口；食欲",
        "partOfSpeech": "n.",
        "example": "Example sentence for appetite."
    },
    {
        "word": "mercy",
        "phonetic": "/ˈmɜːsi/",
        "definition": "仁慈；恩惠",
        "partOfSpeech": "n.",
        "example": "Example sentence for mercy."
    },
    {
        "word": "contrary",
        "phonetic": "/ˈkɒntrəri/",
        "definition": "相反的",
        "partOfSpeech": "a.",
        "example": "Example sentence for contrary."
    },
    {
        "word": "approve",
        "phonetic": "/əˈpruːv/",
        "definition": "赞成",
        "partOfSpeech": "vt.",
        "example": "Example sentence for approve."
    },
    {
        "word": "refuge",
        "phonetic": "/ˈrefjuːdʒ/",
        "definition": "慰藉",
        "partOfSpeech": "n.",
        "example": "Example sentence for refuge."
    },
    {
        "word": "disguise",
        "phonetic": "/dɪsˈɡaɪz/",
        "definition": "伪装；掩盖",
        "partOfSpeech": "vt.",
        "example": "Example sentence for disguise."
    },
    {
        "word": "preference",
        "phonetic": "/ˈprefərəns/",
        "definition": "偏爱",
        "partOfSpeech": "n.",
        "example": "Example sentence for preference."
    },
    {
        "word": "elementary",
        "phonetic": "/ˌelɪˈmentri/",
        "definition": "基本的",
        "partOfSpeech": "a.",
        "example": "Example sentence for elementary."
    },
    {
        "word": "institute",
        "phonetic": "/ˈɪnstɪtjuːt/",
        "definition": "协会；学院",
        "partOfSpeech": "n.",
        "example": "Example sentence for institute."
    },
    {
        "word": "incident",
        "phonetic": "/ˈɪnsɪdənt/",
        "definition": "事件；小事情",
        "partOfSpeech": "n.",
        "example": "Example sentence for incident."
    },
    {
        "word": "indifferent",
        "phonetic": "/ɪnˈdɪfrənt/",
        "definition": "一般的",
        "partOfSpeech": "a.",
        "example": "Example sentence for indifferent."
    },
    {
        "word": "personality",
        "phonetic": "/ˌpɜːsəˈnæləti/",
        "definition": "个性",
        "partOfSpeech": "n.",
        "example": "Example sentence for personality."
    },
    {
        "word": "tutor",
        "phonetic": "/ˈtjuːtə/",
        "definition": "导师",
        "partOfSpeech": "n.",
        "example": "Example sentence for tutor."
    },
    {
        "word": "groundless",
        "phonetic": "/ˈɡraʊndləs/",
        "definition": "无理由的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for groundless."
    },
    {
        "word": "collaborative",
        "phonetic": "/kəˈlæbərətɪv/",
        "definition": "合作的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for collaborative."
    },
    {
        "word": "prior",
        "phonetic": "/ˈpraɪə/",
        "definition": "优先的",
        "partOfSpeech": "a.",
        "example": "Example sentence for prior."
    },
    {
        "word": "determination",
        "phonetic": "/dɪˌtɜːmɪˈneɪʃn/",
        "definition": "决心",
        "partOfSpeech": "n.",
        "example": "Example sentence for determination."
    },
    {
        "word": "therapy",
        "phonetic": "/ˈθerəpi/",
        "definition": "治疗",
        "partOfSpeech": "n.",
        "example": "Example sentence for therapy."
    },
    {
        "word": "shabby",
        "phonetic": "/ˈʃæbi/",
        "definition": "破旧的",
        "partOfSpeech": "a.",
        "example": "Example sentence for shabby."
    },
    {
        "word": "external",
        "phonetic": "/ɪkˈstɜːnl/",
        "definition": "外部的",
        "partOfSpeech": "a.",
        "example": "Example sentence for external."
    },
    {
        "word": "permission",
        "phonetic": "/pəˈmɪʃn/",
        "definition": "许可",
        "partOfSpeech": "n.",
        "example": "Example sentence for permission."
    },
    {
        "word": "accommodation",
        "phonetic": "/əˌkɒməˈdeɪʃn/",
        "definition": "住宿",
        "partOfSpeech": "n.",
        "example": "Example sentence for accommodation."
    },
    {
        "word": "temporary",
        "phonetic": "/ˈtempərəri/",
        "definition": "暂时的",
        "partOfSpeech": "a.",
        "example": "Example sentence for temporary."
    },
    {
        "word": "alter",
        "phonetic": "/ˈɔːltə/",
        "definition": "改变",
        "partOfSpeech": "v.",
        "example": "Example sentence for alter."
    },
    {
        "word": "beforehand",
        "phonetic": "/bɪˈfɔːhænd/",
        "definition": "预先",
        "partOfSpeech": "adv.",
        "example": "Example sentence for beforehand."
    },
    {
        "word": "abnormal",
        "phonetic": "/æbˈnɔːml/",
        "definition": "不正常的",
        "partOfSpeech": "a.",
        "example": "Example sentence for abnormal."
    },
    {
        "word": "abstract",
        "phonetic": "/ˈæbstrækt/",
        "definition": "抽象的",
        "partOfSpeech": "a.",
        "example": "Example sentence for abstract."
    },
    {
        "word": "deposit",
        "phonetic": "/dɪˈpɒzɪt/",
        "definition": "沉积物",
        "partOfSpeech": "n.",
        "example": "Example sentence for deposit."
    },
    {
        "word": "suppress",
        "phonetic": "/səˈpres/",
        "definition": "镇压；抑制",
        "partOfSpeech": "vt.",
        "example": "Example sentence for suppress."
    },
    {
        "word": "consistent",
        "phonetic": "/kənˈsɪstənt/",
        "definition": "一致的",
        "partOfSpeech": "a.",
        "example": "Example sentence for consistent."
    },
    {
        "word": "agreeable",
        "phonetic": "/əˈɡriːəbl/",
        "definition": "令人愉快的",
        "partOfSpeech": "a.",
        "example": "Example sentence for agreeable."
    },
    {
        "word": "reveal",
        "phonetic": "/rɪˈviːl/",
        "definition": "揭露；展现",
        "partOfSpeech": "vt.",
        "example": "Example sentence for reveal."
    },
    {
        "word": "statesman",
        "phonetic": "/ˈsteɪtsmən/",
        "definition": "政治家",
        "partOfSpeech": "n.",
        "example": "Example sentence for statesman."
    },
    {
        "word": "cruise",
        "phonetic": "/kruːz/",
        "definition": "乘船游览",
        "partOfSpeech": "n.",
        "example": "Example sentence for cruise."
    },
    {
        "word": "neglect",
        "phonetic": "/nɪˈɡlekt/",
        "definition": "忽略；疏忽",
        "partOfSpeech": "n.",
        "example": "Example sentence for neglect."
    },
    {
        "word": "reliable",
        "phonetic": "/rɪˈlaɪəbl/",
        "definition": "可靠的",
        "partOfSpeech": "a.",
        "example": "Example sentence for reliable."
    },
    {
        "word": "skip",
        "phonetic": "/skɪp/",
        "definition": "跳；蹦跳",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for skip."
    },
    {
        "word": "presumably",
        "phonetic": "/prɪˈzjuːməbli/",
        "definition": "大概",
        "partOfSpeech": "adv.",
        "example": "Example sentence for presumably."
    },
    {
        "word": "timely",
        "phonetic": "/ˈtaɪmli/",
        "definition": "及时的",
        "partOfSpeech": "a.",
        "example": "Example sentence for timely."
    },
    {
        "word": "destination",
        "phonetic": "/ˌdestɪˈneɪʃn/",
        "definition": "目的地",
        "partOfSpeech": "n.",
        "example": "Example sentence for destination."
    },
    {
        "word": "crush",
        "phonetic": "/krʌʃ/",
        "definition": "挤压；压坏",
        "partOfSpeech": "vt.",
        "example": "Example sentence for crush."
    },
    {
        "word": "spit",
        "phonetic": "/spɪt/",
        "definition": "吐唾沫；吐出",
        "partOfSpeech": "v.",
        "example": "Example sentence for spit."
    },
    {
        "word": "outstanding",
        "phonetic": "/aʊtˈstændɪŋ/",
        "definition": "杰出的",
        "partOfSpeech": "a.",
        "example": "Example sentence for outstanding."
    },
    {
        "word": "offensive",
        "phonetic": "/əˈfensɪv/",
        "definition": "冒犯的",
        "partOfSpeech": "a.",
        "example": "Example sentence for offensive."
    },
    {
        "word": "predict",
        "phonetic": "/prɪˈdɪkt/",
        "definition": "预测",
        "partOfSpeech": "vt.",
        "example": "Example sentence for predict."
    },
    {
        "word": "overlook",
        "phonetic": "/ˌəʊvəˈlʊk/",
        "definition": "忽略；俯瞰",
        "partOfSpeech": "vt.",
        "example": "Example sentence for overlook."
    },
    {
        "word": "twist",
        "phonetic": "/twɪst/",
        "definition": "捻；弯曲",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for twist."
    },
    {
        "word": "desperate",
        "phonetic": "/ˈdespərət/",
        "definition": "绝望的",
        "partOfSpeech": "a.",
        "example": "Example sentence for desperate."
    },
    {
        "word": "suspension",
        "phonetic": "/səˈspenʃn/",
        "definition": "暂停；延缓",
        "partOfSpeech": "n.",
        "example": "Example sentence for suspension."
    },
    {
        "word": "dedication",
        "phonetic": "/ˌdedɪˈkeɪʃn/",
        "definition": "奉献",
        "partOfSpeech": "n.",
        "example": "Example sentence for dedication."
    },
    {
        "word": "increasingly",
        "phonetic": "/ɪnˈkriːsɪŋli/",
        "definition": "越来越多地",
        "partOfSpeech": "adv.",
        "example": "Example sentence for increasingly."
    }
];
}


function generateCET6Core1500() {
    return [
    {
        "word": "forehead",
        "phonetic": "/'fɔ: hed/",
        "definition": "前额",
        "partOfSpeech": "n.",
        "example": "Example sentence for forehead."
    },
    {
        "word": "finger",
        "phonetic": "/ˈfɪŋɡə(r)/",
        "definition": "手指；告发，拨弄",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for finger."
    },
    {
        "word": "nerve",
        "phonetic": "/nɜ: v/",
        "definition": "神经，勇气",
        "partOfSpeech": "n.",
        "example": "Example sentence for nerve."
    },
    {
        "word": "applaud",
        "phonetic": "/əˈplɔ:d/",
        "definition": "鼓掌，称赞",
        "partOfSpeech": "v.",
        "example": "Example sentence for applaud."
    },
    {
        "word": "bless",
        "phonetic": "/bles/",
        "definition": "祝福",
        "partOfSpeech": "v.",
        "example": "Example sentence for bless."
    },
    {
        "word": "admire",
        "phonetic": "/ədˈmaɪə(r)/",
        "definition": "仰慕，赞赏",
        "partOfSpeech": "v.",
        "example": "Example sentence for admire."
    },
    {
        "word": "astonish",
        "phonetic": "/ə'stɒnɪʃ/",
        "definition": "使吃惊",
        "partOfSpeech": "v.",
        "example": "Example sentence for astonish."
    },
    {
        "word": "awe",
        "phonetic": "/ɔ:/",
        "definition": "使敬畏；敬畏",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for awe."
    },
    {
        "word": "assure",
        "phonetic": "/ə'ʃʊə/",
        "definition": "确保，向...保证",
        "partOfSpeech": "v.",
        "example": "Example sentence for assure."
    },
    {
        "word": "attain",
        "phonetic": "/ə'teɪn/",
        "definition": "获得，达到",
        "partOfSpeech": "v.",
        "example": "Example sentence for attain."
    },
    {
        "word": "betray",
        "phonetic": "/bɪ'treɪ/",
        "definition": "背叛，泄露",
        "partOfSpeech": "v.",
        "example": "Example sentence for betray."
    },
    {
        "word": "deceive",
        "phonetic": "/dɪ'si:v/",
        "definition": "欺骗",
        "partOfSpeech": "v.",
        "example": "Example sentence for deceive."
    },
    {
        "word": "stare",
        "phonetic": "/steə/",
        "definition": "凝视，盯",
        "partOfSpeech": "v.",
        "example": "Example sentence for stare."
    },
    {
        "word": "glimpse",
        "phonetic": "/glɪm(p)s/",
        "definition": "瞥见；一瞥",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for glimpse."
    },
    {
        "word": "dictate",
        "phonetic": "/dɪk'teɪt/",
        "definition": "口述，支配，命令",
        "partOfSpeech": "v.",
        "example": "Example sentence for dictate."
    },
    {
        "word": "complain",
        "phonetic": "/kəm'pleɪn/",
        "definition": "抱怨",
        "partOfSpeech": "v.",
        "example": "Example sentence for complain."
    },
    {
        "word": "claim",
        "phonetic": "/kleɪm/",
        "definition": "声称；声明，索赔",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for claim."
    },
    {
        "word": "swallow",
        "phonetic": "/'swɒləʊ/",
        "definition": "吞下，吞没",
        "partOfSpeech": "v.",
        "example": "Example sentence for swallow."
    },
    {
        "word": "undo",
        "phonetic": "/ʌn'duː/",
        "definition": "解开，消除",
        "partOfSpeech": "v.",
        "example": "Example sentence for undo."
    },
    {
        "word": "bind",
        "phonetic": "/baɪnd/",
        "definition": "捆绑；窘境",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for bind."
    },
    {
        "word": "drag",
        "phonetic": "/dræg/",
        "definition": "拖，拉，拽；缓慢费力地移动",
        "partOfSpeech": "v.",
        "example": "Example sentence for drag."
    },
    {
        "word": "squeeze",
        "phonetic": "/skwiːz/",
        "definition": "挤压",
        "partOfSpeech": "v.",
        "example": "Example sentence for squeeze."
    },
    {
        "word": "wipe",
        "phonetic": "/waɪp/",
        "definition": "擦拭，抹掉",
        "partOfSpeech": "v.",
        "example": "Example sentence for wipe."
    },
    {
        "word": "fetch",
        "phonetic": "/fetʃ/",
        "definition": "取来；售得，卖得",
        "partOfSpeech": "v.",
        "example": "Example sentence for fetch."
    },
    {
        "word": "bend",
        "phonetic": "/bend/",
        "definition": "弯曲；拐弯",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for bend."
    },
    {
        "word": "raise",
        "phonetic": "/reɪz/",
        "definition": "举起，提升，筹款，抚养",
        "partOfSpeech": "v.",
        "example": "Example sentence for raise."
    },
    {
        "word": "chase",
        "phonetic": "/tʃeɪs/",
        "definition": "追求，追赶",
        "partOfSpeech": "v.",
        "example": "Example sentence for chase."
    },
    {
        "word": "flee",
        "phonetic": "/fliː/",
        "definition": "逃离，逃跑",
        "partOfSpeech": "v.",
        "example": "Example sentence for flee."
    },
    {
        "word": "bargain",
        "phonetic": "/'bɑːgɪn/",
        "definition": "讨价还价；交易，便宜货",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for bargain."
    },
    {
        "word": "delete",
        "phonetic": "/dɪ'liːt/",
        "definition": "删除",
        "partOfSpeech": "v.",
        "example": "Example sentence for delete."
    },
    {
        "word": "hijack",
        "phonetic": "/'haɪdʒæk/",
        "definition": "劫持",
        "partOfSpeech": "v.",
        "example": "Example sentence for hijack."
    },
    {
        "word": "adjust",
        "phonetic": "/ə'dʒʌst/",
        "definition": "调整",
        "partOfSpeech": "v.",
        "example": "Example sentence for adjust."
    },
    {
        "word": "immigrant",
        "phonetic": "/'ɪmɪgr(ə)nt/",
        "definition": "移民，移居",
        "partOfSpeech": "n.",
        "example": "Example sentence for immigrant."
    },
    {
        "word": "adopt",
        "phonetic": "/ə'dɒpt/",
        "definition": "收养，领养",
        "partOfSpeech": "v.",
        "example": "Example sentence for adopt."
    },
    {
        "word": "adapt",
        "phonetic": "/ə'dæpt/",
        "definition": "适应",
        "partOfSpeech": "v.",
        "example": "Example sentence for adapt."
    },
    {
        "word": "adept",
        "phonetic": "/ə'dept/",
        "definition": "熟练的，擅长的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for adept."
    },
    {
        "word": "attach",
        "phonetic": "/ə'tætʃ/",
        "definition": "固定；附上，认为有重要性",
        "partOfSpeech": "v.",
        "example": "Example sentence for attach."
    },
    {
        "word": "approve",
        "phonetic": "/ə'pruːv/",
        "definition": "认可；同意",
        "partOfSpeech": "v.",
        "example": "Example sentence for approve."
    },
    {
        "word": "disapprove",
        "phonetic": "/dɪsə'pruːv/",
        "definition": "不赞成，反对",
        "partOfSpeech": "v.",
        "example": "Example sentence for disapprove."
    },
    {
        "word": "object",
        "phonetic": "/'ɒbdʒɪkt/",
        "definition": "反对；物体，目标",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for object."
    },
    {
        "word": "depart",
        "phonetic": "/dɪ'pɑːt/",
        "definition": "离开，离职",
        "partOfSpeech": "v.",
        "example": "Example sentence for depart."
    },
    {
        "word": "disguise",
        "phonetic": "/dɪs'gaɪz/",
        "definition": "伪装，假装",
        "partOfSpeech": "v.",
        "example": "Example sentence for disguise."
    },
    {
        "word": "enquire",
        "phonetic": "/ɪn'kwaɪə/",
        "definition": "询问，调查",
        "partOfSpeech": "v.",
        "example": "Example sentence for enquire."
    },
    {
        "word": "exhaust",
        "phonetic": "/ɪg'zɔːst/",
        "definition": "耗尽，使筋疲力尽",
        "partOfSpeech": "v.",
        "example": "Example sentence for exhaust."
    },
    {
        "word": "expend",
        "phonetic": "/ɪk'spend/",
        "definition": "花费",
        "partOfSpeech": "v.",
        "example": "Example sentence for expend."
    },
    {
        "word": "foresee",
        "phonetic": "/fɔː'siː/",
        "definition": "预料，预知",
        "partOfSpeech": "v.",
        "example": "Example sentence for foresee."
    },
    {
        "word": "hesitate",
        "phonetic": "/'hezɪteɪt/",
        "definition": "犹豫",
        "partOfSpeech": "v.",
        "example": "Example sentence for hesitate."
    },
    {
        "word": "rob",
        "phonetic": "/rɒb/",
        "definition": "抢劫",
        "partOfSpeech": "v.",
        "example": "Example sentence for rob."
    },
    {
        "word": "spare",
        "phonetic": "/speə/",
        "definition": "备用的，闲置的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for spare."
    },
    {
        "word": "condemn",
        "phonetic": "/kən'dem/",
        "definition": "谴责",
        "partOfSpeech": "v.",
        "example": "Example sentence for condemn."
    },
    {
        "word": "pretend",
        "phonetic": "/prɪ'tend/",
        "definition": "假装",
        "partOfSpeech": "v.",
        "example": "Example sentence for pretend."
    },
    {
        "word": "abandon",
        "phonetic": "/ə'bænd(ə)n/",
        "definition": "放弃，抛弃",
        "partOfSpeech": "v.",
        "example": "Example sentence for abandon."
    },
    {
        "word": "achieve",
        "phonetic": "/ə'tʃiːv/",
        "definition": "达到，完成",
        "partOfSpeech": "v.",
        "example": "Example sentence for achieve."
    },
    {
        "word": "acquire",
        "phonetic": "/ə'kwaɪə/",
        "definition": "获得，得到",
        "partOfSpeech": "v.",
        "example": "Example sentence for acquire."
    },
    {
        "word": "afford",
        "phonetic": "/ə'fɔːd/",
        "definition": "承担得起",
        "partOfSpeech": "v.",
        "example": "Example sentence for afford."
    },
    {
        "word": "apply",
        "phonetic": "/ə'plaɪ/",
        "definition": "应用，申请",
        "partOfSpeech": "v.",
        "example": "Example sentence for apply."
    },
    {
        "word": "consider",
        "phonetic": "/kən'sɪdə/",
        "definition": "仔细考虑，认为",
        "partOfSpeech": "v.",
        "example": "Example sentence for consider."
    },
    {
        "word": "contribute",
        "phonetic": "/kən'trɪbjuːt/",
        "definition": "捐助；造成",
        "partOfSpeech": "v.",
        "example": "Example sentence for contribute."
    },
    {
        "word": "debate",
        "phonetic": "/dɪ'beɪt/",
        "definition": "辩论，讨论",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for debate."
    },
    {
        "word": "design",
        "phonetic": "/dɪ'zaɪn/",
        "definition": "设计，制定",
        "partOfSpeech": "v.",
        "example": "Example sentence for design."
    },
    {
        "word": "expect",
        "phonetic": "/ɪk'spekt/",
        "definition": "预期",
        "partOfSpeech": "v.",
        "example": "Example sentence for expect."
    },
    {
        "word": "feed",
        "phonetic": "/fiːd/",
        "definition": "喂养",
        "partOfSpeech": "v.",
        "example": "Example sentence for feed."
    },
    {
        "word": "mysterious",
        "phonetic": "/mɪ'stɪərɪəs/",
        "definition": "神秘的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for mysterious."
    },
    {
        "word": "myth",
        "phonetic": "/mɪθ/",
        "definition": "神话",
        "partOfSpeech": "n.",
        "example": "Example sentence for myth."
    },
    {
        "word": "hate",
        "phonetic": "/heɪt/",
        "definition": "憎恶，讨厌",
        "partOfSpeech": "v.",
        "example": "Example sentence for hate."
    },
    {
        "word": "hide",
        "phonetic": "/haɪd/",
        "definition": "隐藏",
        "partOfSpeech": "v.",
        "example": "Example sentence for hide."
    },
    {
        "word": "ignore",
        "phonetic": "/ɪg'nɔː/",
        "definition": "忽视，不予理睬",
        "partOfSpeech": "v.",
        "example": "Example sentence for ignore."
    },
    {
        "word": "insist",
        "phonetic": "/ɪn'sɪst/",
        "definition": "坚持，坚决要求",
        "partOfSpeech": "v.",
        "example": "Example sentence for insist."
    },
    {
        "word": "interrupt",
        "phonetic": "/ɪntə'rʌpt/",
        "definition": "打断，打扰",
        "partOfSpeech": "v.",
        "example": "Example sentence for interrupt."
    },
    {
        "word": "introduce",
        "phonetic": "/ɪntrə'djuːs/",
        "definition": "介绍，引进",
        "partOfSpeech": "v.",
        "example": "Example sentence for introduce."
    },
    {
        "word": "obtain",
        "phonetic": "/əb'teɪn/",
        "definition": "获得",
        "partOfSpeech": "v.",
        "example": "Example sentence for obtain."
    },
    {
        "word": "obey",
        "phonetic": "/ə(ʊ)'beɪ/",
        "definition": "服从，遵从",
        "partOfSpeech": "v.",
        "example": "Example sentence for obey."
    },
    {
        "word": "oppose",
        "phonetic": "/ə'pəʊz/",
        "definition": "反对",
        "partOfSpeech": "v.",
        "example": "Example sentence for oppose."
    },
    {
        "word": "repair",
        "phonetic": "/rɪ'peə/",
        "definition": "修理，修补",
        "partOfSpeech": "v.",
        "example": "Example sentence for repair."
    },
    {
        "word": "repeat",
        "phonetic": "/rɪ'piːt/",
        "definition": "重复",
        "partOfSpeech": "v.",
        "example": "Example sentence for repeat."
    },
    {
        "word": "seek",
        "phonetic": "/siːk/",
        "definition": "寻找",
        "partOfSpeech": "v.",
        "example": "Example sentence for seek."
    },
    {
        "word": "share",
        "phonetic": "/ʃeə/",
        "definition": "股份；分享",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for share."
    },
    {
        "word": "solve",
        "phonetic": "/sɒlv/",
        "definition": "解决，处理",
        "partOfSpeech": "v.",
        "example": "Example sentence for solve."
    },
    {
        "word": "suppose",
        "phonetic": "/sə'pəʊz/",
        "definition": "假定，假设",
        "partOfSpeech": "v.",
        "example": "Example sentence for suppose."
    },
    {
        "word": "wander",
        "phonetic": "/'wɒndə/",
        "definition": "漫步，漫游",
        "partOfSpeech": "v.",
        "example": "Example sentence for wander."
    },
    {
        "word": "wonder",
        "phonetic": "/'wʌndə/",
        "definition": "想知道；惊讶，奇迹",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for wonder."
    },
    {
        "word": "waste",
        "phonetic": "/weɪst/",
        "definition": "浪费；浪费，垃圾",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for waste."
    },
    {
        "word": "doubt",
        "phonetic": "/daʊt/",
        "definition": "怀疑，不确定",
        "partOfSpeech": "v.",
        "example": "Example sentence for doubt."
    },
    {
        "word": "count",
        "phonetic": "/kaʊnt/",
        "definition": "数数；总数",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for count."
    },
    {
        "word": "delight",
        "phonetic": "/dɪ'laɪt/",
        "definition": "使高兴；高兴",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for delight."
    },
    {
        "word": "welfare",
        "phonetic": "/'welfeə/",
        "definition": "幸福，福利",
        "partOfSpeech": "n.",
        "example": "Example sentence for welfare."
    },
    {
        "word": "satisfy",
        "phonetic": "/'sætɪsfaɪ/",
        "definition": "使满意",
        "partOfSpeech": "v.",
        "example": "Example sentence for satisfy."
    },
    {
        "word": "ashamed",
        "phonetic": "/ə'ʃeɪmd/",
        "definition": "惭愧的，羞耻的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for ashamed."
    },
    {
        "word": "sympathy",
        "phonetic": "/'simpəθi/",
        "definition": "同情，赞同",
        "partOfSpeech": "n.",
        "example": "Example sentence for sympathy."
    },
    {
        "word": "anxious",
        "phonetic": "/'æŋ(k)ʃəs/",
        "definition": "焦虑的，急切的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for anxious."
    },
    {
        "word": "despair",
        "phonetic": "/dɪ'speə/",
        "definition": "绝望",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for despair."
    },
    {
        "word": "dull",
        "phonetic": "/dʌl/",
        "definition": "无聊的，迟钝的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for dull."
    },
    {
        "word": "weird",
        "phonetic": "/wɪəd/",
        "definition": "奇怪的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for weird."
    },
    {
        "word": "factor",
        "phonetic": "/ˈfæktə(r)/",
        "definition": "因素",
        "partOfSpeech": "n.",
        "example": "Example sentence for factor."
    },
    {
        "word": "basis",
        "phonetic": "/ˈbeɪsɪs/",
        "definition": "基础",
        "partOfSpeech": "n.",
        "example": "Example sentence for basis."
    },
    {
        "word": "annoy",
        "phonetic": "/ə'nɒɪ/",
        "definition": "使恼怒，使生气",
        "partOfSpeech": "v.",
        "example": "Example sentence for annoy."
    },
    {
        "word": "afraid",
        "phonetic": "/ə'freɪd/",
        "definition": "害怕的，担心的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for afraid."
    },
    {
        "word": "sincere",
        "phonetic": "/sɪn'sɪə/",
        "definition": "真诚的，诚实的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for sincere."
    },
    {
        "word": "diligent",
        "phonetic": "/'dɪlɪdʒ(ə)nt/",
        "definition": "勤勉的，勤劳的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for diligent."
    },
    {
        "word": "humble",
        "phonetic": "/ˈhʌmbl/",
        "definition": "谦逊的，卑微的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for humble."
    },
    {
        "word": "optimism",
        "phonetic": "/'ɒptɪmɪz(ə)m/",
        "definition": "乐观主义",
        "partOfSpeech": "n.",
        "example": "Example sentence for optimism."
    },
    {
        "word": "active",
        "phonetic": "/'æktɪv/",
        "definition": "积极的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for active."
    },
    {
        "word": "patient",
        "phonetic": "/'peɪʃ(ə)nt/",
        "definition": "耐心的；病人",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for patient."
    },
    {
        "word": "wise",
        "phonetic": "/waɪz/",
        "definition": "聪明的，明智的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for wise."
    },
    {
        "word": "tidy",
        "phonetic": "/'taɪdɪ/",
        "definition": "整洁的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for tidy."
    },
    {
        "word": "stupid",
        "phonetic": "/'stjuːpɪd/",
        "definition": "愚蠢的，糊涂的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for stupid."
    },
    {
        "word": "lazy",
        "phonetic": "/'leɪzɪ/",
        "definition": "懒惰的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for lazy."
    },
    {
        "word": "silent",
        "phonetic": "/'saɪlənt/",
        "definition": "沉默的，安静的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for silent."
    },
    {
        "word": "elegant",
        "phonetic": "/'elɪg(ə)nt/",
        "definition": "优雅的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for elegant."
    },
    {
        "word": "slim",
        "phonetic": "/slɪm/",
        "definition": "苗条的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for slim."
    },
    {
        "word": "height",
        "phonetic": "/haɪt/",
        "definition": "高度",
        "partOfSpeech": "n.",
        "example": "Example sentence for height."
    },
    {
        "word": "pregnant",
        "phonetic": "/'pregnənt/",
        "definition": "怀孕的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for pregnant."
    },
    {
        "word": "blanket",
        "phonetic": "/'blæŋkɪt/",
        "definition": "毯子",
        "partOfSpeech": "n.",
        "example": "Example sentence for blanket."
    },
    {
        "word": "curtain",
        "phonetic": "/'kɜːt(ə)n/",
        "definition": "窗帘",
        "partOfSpeech": "n.",
        "example": "Example sentence for curtain."
    },
    {
        "word": "broom",
        "phonetic": "/bruːm/",
        "definition": "扫把",
        "partOfSpeech": "n.",
        "example": "Example sentence for broom."
    },
    {
        "word": "towel",
        "phonetic": "/'taʊəl/",
        "definition": "毛巾",
        "partOfSpeech": "n.",
        "example": "Example sentence for towel."
    },
    {
        "word": "mirror",
        "phonetic": "/'mɪrə/",
        "definition": "镜子；反映",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for mirror."
    },
    {
        "word": "furniture",
        "phonetic": "/'fɜ:nɪtʃə/",
        "definition": "家具",
        "partOfSpeech": "n.",
        "example": "Example sentence for furniture."
    },
    {
        "word": "napkin",
        "phonetic": "/'næpkɪn/",
        "definition": "纸巾",
        "partOfSpeech": "n.",
        "example": "Example sentence for napkin."
    },
    {
        "word": "diary",
        "phonetic": "/'daɪərɪ/",
        "definition": "日记",
        "partOfSpeech": "n.",
        "example": "Example sentence for diary."
    },
    {
        "word": "dictionary",
        "phonetic": "/'dɪkʃ(ə)n(ə)rɪ/",
        "definition": "字典",
        "partOfSpeech": "n.",
        "example": "Example sentence for dictionary."
    },
    {
        "word": "photograph",
        "phonetic": "/'fəʊtəgrɑːf/",
        "definition": "照片；拍照",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for photograph."
    },
    {
        "word": "handbook",
        "phonetic": "/'hæn(d)bʊk/",
        "definition": "手册，指南",
        "partOfSpeech": "n.",
        "example": "Example sentence for handbook."
    },
    {
        "word": "compass",
        "phonetic": "/'kʌmpəs/",
        "definition": "指南针",
        "partOfSpeech": "n.",
        "example": "Example sentence for compass."
    },
    {
        "word": "board",
        "phonetic": "/bɔːd/",
        "definition": "木板，董事会",
        "partOfSpeech": "n.",
        "example": "Example sentence for board."
    },
    {
        "word": "wood",
        "phonetic": "/wʊd/",
        "definition": "木头",
        "partOfSpeech": "n.",
        "example": "Example sentence for wood."
    },
    {
        "word": "cable",
        "phonetic": "/ˈkeibl/",
        "definition": "电缆",
        "partOfSpeech": "n.",
        "example": "Example sentence for cable."
    },
    {
        "word": "magnet",
        "phonetic": "/'mægnɪt/",
        "definition": "磁铁",
        "partOfSpeech": "n.",
        "example": "Example sentence for magnet."
    },
    {
        "word": "candle",
        "phonetic": "/'kænd(ə)l/",
        "definition": "蜡烛",
        "partOfSpeech": "n.",
        "example": "Example sentence for candle."
    },
    {
        "word": "cigarette",
        "phonetic": "/sɪgə'ret/",
        "definition": "香烟",
        "partOfSpeech": "n.",
        "example": "Example sentence for cigarette."
    },
    {
        "word": "diet",
        "phonetic": "/'daɪət/",
        "definition": "节食",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for diet."
    },
    {
        "word": "supper",
        "phonetic": "/'sʌpə/",
        "definition": "晚饭，夜宵",
        "partOfSpeech": "n.",
        "example": "Example sentence for supper."
    },
    {
        "word": "snack",
        "phonetic": "/snæk/",
        "definition": "点心，小吃",
        "partOfSpeech": "n.",
        "example": "Example sentence for snack."
    },
    {
        "word": "dessert",
        "phonetic": "/dɪ'zɜːt/",
        "definition": "甜点，甜食",
        "partOfSpeech": "n.",
        "example": "Example sentence for dessert."
    },
    {
        "word": "butter",
        "phonetic": "/'bʌtə/",
        "definition": "黄油",
        "partOfSpeech": "n.",
        "example": "Example sentence for butter."
    },
    {
        "word": "acid",
        "phonetic": "/'æsɪd/",
        "definition": "酸的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for acid."
    },
    {
        "word": "flour",
        "phonetic": "/'flaʊə/",
        "definition": "面粉",
        "partOfSpeech": "n.",
        "example": "Example sentence for flour."
    },
    {
        "word": "delicious",
        "phonetic": "/dɪ'lɪʃəs/",
        "definition": "美味的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for delicious."
    },
    {
        "word": "uniform",
        "phonetic": "/'juːnɪfɔːm/",
        "definition": "统一的；制服",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for uniform."
    },
    {
        "word": "suit",
        "phonetic": "/suːt/",
        "definition": "适合；套装",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for suit."
    },
    {
        "word": "silk",
        "phonetic": "/sɪlk/",
        "definition": "丝绸，蚕丝",
        "partOfSpeech": "n.",
        "example": "Example sentence for silk."
    },
    {
        "word": "belt",
        "phonetic": "/belt/",
        "definition": "腰带，皮带",
        "partOfSpeech": "n.",
        "example": "Example sentence for belt."
    },
    {
        "word": "automobile",
        "phonetic": "/'ɔːtəməbiːl/",
        "definition": "汽车",
        "partOfSpeech": "n.",
        "example": "Example sentence for automobile."
    },
    {
        "word": "voyage",
        "phonetic": "/'vɒɪɪdʒ/",
        "definition": "旅行，远行",
        "partOfSpeech": "n.",
        "example": "Example sentence for voyage."
    },
    {
        "word": "highway",
        "phonetic": "/'haɪweɪ/",
        "definition": "公路",
        "partOfSpeech": "n.",
        "example": "Example sentence for highway."
    },
    {
        "word": "island",
        "phonetic": "/'aɪlənd/",
        "definition": "岛屿",
        "partOfSpeech": "n.",
        "example": "Example sentence for island."
    },
    {
        "word": "harbor",
        "phonetic": "/ˈhɑ:bə/",
        "definition": "海港，港口",
        "partOfSpeech": "n.",
        "example": "Example sentence for harbor."
    },
    {
        "word": "field",
        "phonetic": "/fi:ld/",
        "definition": "田地，领域",
        "partOfSpeech": "n.",
        "example": "Example sentence for field."
    },
    {
        "word": "restaurant",
        "phonetic": "/ˈrest(ə)rɒnt/",
        "definition": "餐厅",
        "partOfSpeech": "n.",
        "example": "Example sentence for restaurant."
    },
    {
        "word": "cafeteria",
        "phonetic": "/kæfɪ'tɪərɪə/",
        "definition": "自助餐厅",
        "partOfSpeech": "n.",
        "example": "Example sentence for cafeteria."
    },
    {
        "word": "address",
        "phonetic": "/ə'dres/",
        "definition": "地址，演讲；演讲，处理，解决",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for address."
    },
    {
        "word": "balcony",
        "phonetic": "/'bælkənɪ/",
        "definition": "阳台",
        "partOfSpeech": "n.",
        "example": "Example sentence for balcony."
    },
    {
        "word": "access",
        "phonetic": "/'ækses/",
        "definition": "机会，通道；进入，获取",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for access."
    },
    {
        "word": "campus",
        "phonetic": "/'kæmpəs/",
        "definition": "（大学）校园",
        "partOfSpeech": "n.",
        "example": "Example sentence for campus."
    },
    {
        "word": "garage",
        "phonetic": "/'gærɑː(d)ʒ/",
        "definition": "车库",
        "partOfSpeech": "n.",
        "example": "Example sentence for garage."
    },
    {
        "word": "zone",
        "phonetic": "/zəʊn/",
        "definition": "区域，地带",
        "partOfSpeech": "n.",
        "example": "Example sentence for zone."
    },
    {
        "word": "shade",
        "phonetic": "/ʃeɪd/",
        "definition": "阴凉处，阴影",
        "partOfSpeech": "n.",
        "example": "Example sentence for shade."
    },
    {
        "word": "headmaster",
        "phonetic": "/hed'mɑːstə/",
        "definition": "校长",
        "partOfSpeech": "n.",
        "example": "Example sentence for headmaster."
    },
    {
        "word": "astronaut",
        "phonetic": "/'æstrənɔːt/",
        "definition": "宇航员",
        "partOfSpeech": "n.",
        "example": "Example sentence for astronaut."
    },
    {
        "word": "captain",
        "phonetic": "/ˈkæptin/",
        "definition": "船长，队长",
        "partOfSpeech": "n.",
        "example": "Example sentence for captain."
    },
    {
        "word": "expert",
        "phonetic": "/'ekspɜːt/",
        "definition": "专家；内行的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for expert."
    },
    {
        "word": "appoint",
        "phonetic": "/ə'pɒɪnt/",
        "definition": "委任，任命",
        "partOfSpeech": "v.",
        "example": "Example sentence for appoint."
    },
    {
        "word": "vocation",
        "phonetic": "/və(ʊ)'keɪʃ(ə)n/",
        "definition": "职业，工作",
        "partOfSpeech": "n.",
        "example": "Example sentence for vocation."
    },
    {
        "word": "resign",
        "phonetic": "/rɪ'zaɪn/",
        "definition": "辞去，辞职",
        "partOfSpeech": "v.",
        "example": "Example sentence for resign."
    },
    {
        "word": "royal",
        "phonetic": "/'rɒɪəl/",
        "definition": "皇家的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for royal."
    },
    {
        "word": "govern",
        "phonetic": "/'gʌv(ə)n/",
        "definition": "统治，支配",
        "partOfSpeech": "v.",
        "example": "Example sentence for govern."
    },
    {
        "word": "republic",
        "phonetic": "/rɪ'pʌblɪk/",
        "definition": "共和国",
        "partOfSpeech": "n.",
        "example": "Example sentence for republic."
    },
    {
        "word": "boundary",
        "phonetic": "/'baʊnd(ə)rɪ/",
        "definition": "边界，界限",
        "partOfSpeech": "n.",
        "example": "Example sentence for boundary."
    },
    {
        "word": "capital",
        "phonetic": "/'kæpɪt(ə)l/",
        "definition": "首都，资本，启动资金，大写字母",
        "partOfSpeech": "n.",
        "example": "Example sentence for capital."
    },
    {
        "word": "civilian",
        "phonetic": "/sɪ'vɪlj(ə)n/",
        "definition": "平民；平民的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for civilian."
    },
    {
        "word": "civil",
        "phonetic": "/'sɪv(ə)l/",
        "definition": "平民的，国民的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for civil."
    },
    {
        "word": "citizen",
        "phonetic": "/'sɪtɪz(ə)n/",
        "definition": "公民",
        "partOfSpeech": "n.",
        "example": "Example sentence for citizen."
    },
    {
        "word": "economy",
        "phonetic": "/ɪ'kɒnəmɪ/",
        "definition": "经济",
        "partOfSpeech": "n.",
        "example": "Example sentence for economy."
    },
    {
        "word": "economical",
        "phonetic": "/iːkə'nɒmɪk(ə)l/",
        "definition": "节约的，实惠的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for economical."
    },
    {
        "word": "economic",
        "phonetic": "/iːkə'nɒmɪk/",
        "definition": "经济上的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for economic."
    },
    {
        "word": "banknote",
        "phonetic": "/'bæŋknot/",
        "definition": "钞票，纸币",
        "partOfSpeech": "n.",
        "example": "Example sentence for banknote."
    },
    {
        "word": "treasure",
        "phonetic": "/'treʒə/",
        "definition": "财富",
        "partOfSpeech": "n.",
        "example": "Example sentence for treasure."
    },
    {
        "word": "industry",
        "phonetic": "/'ɪndəstrɪ/",
        "definition": "工业，行业",
        "partOfSpeech": "n.",
        "example": "Example sentence for industry."
    },
    {
        "word": "agriculture",
        "phonetic": "/'ægrɪkʌltʃə/",
        "definition": "农业",
        "partOfSpeech": "n.",
        "example": "Example sentence for agriculture."
    },
    {
        "word": "tax",
        "phonetic": "/tæks/",
        "definition": "税",
        "partOfSpeech": "n.",
        "example": "Example sentence for tax."
    },
    {
        "word": "credit",
        "phonetic": "/'kredɪt/",
        "definition": "信用，学分",
        "partOfSpeech": "n.",
        "example": "Example sentence for credit."
    },
    {
        "word": "stock",
        "phonetic": "/stɒk/",
        "definition": "股票，库存；储存",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for stock."
    },
    {
        "word": "reception",
        "phonetic": "/rɪ'sepʃ(ə)n/",
        "definition": "接待，招待",
        "partOfSpeech": "n.",
        "example": "Example sentence for reception."
    },
    {
        "word": "luxury",
        "phonetic": "/'lʌkʃ(ə)rɪ/",
        "definition": "奢华，奢侈",
        "partOfSpeech": "n.",
        "example": "Example sentence for luxury."
    },
    {
        "word": "pastime",
        "phonetic": "/'pɑːstaɪm/",
        "definition": "消遣，娱乐活动",
        "partOfSpeech": "n.",
        "example": "Example sentence for pastime."
    },
    {
        "word": "video",
        "phonetic": "/'vɪdɪəʊ/",
        "definition": "录音，录像",
        "partOfSpeech": "n.",
        "example": "Example sentence for video."
    },
    {
        "word": "pure",
        "phonetic": "/pjʊə/",
        "definition": "纯粹的，干净的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for pure."
    },
    {
        "word": "blow",
        "phonetic": "/bləʊ/",
        "definition": "吹，刮",
        "partOfSpeech": "v.",
        "example": "Example sentence for blow."
    },
    {
        "word": "ferry",
        "phonetic": "/'feri/",
        "definition": "渡船；运送；渡运",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for ferry."
    },
    {
        "word": "rent",
        "phonetic": "/rent/",
        "definition": "租金；租借",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for rent."
    },
    {
        "word": "guard",
        "phonetic": "/gɑːd/",
        "definition": "守卫",
        "partOfSpeech": "v.",
        "example": "Example sentence for guard."
    },
    {
        "word": "judge",
        "phonetic": "/dʒʌdʒ/",
        "definition": "判断；法官，裁判员",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for judge."
    },
    {
        "word": "ban",
        "phonetic": "/bæn/",
        "definition": "禁止",
        "partOfSpeech": "v.",
        "example": "Example sentence for ban."
    },
    {
        "word": "illegal",
        "phonetic": "/ɪ'liːg(ə)l/",
        "definition": "非法的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for illegal."
    },
    {
        "word": "abolish",
        "phonetic": "/ə'bɒlɪʃ/",
        "definition": "废除，废止",
        "partOfSpeech": "v.",
        "example": "Example sentence for abolish."
    },
    {
        "word": "fever",
        "phonetic": "/'fiːvə/",
        "definition": "发烧，发热",
        "partOfSpeech": "n.",
        "example": "Example sentence for fever."
    },
    {
        "word": "virus",
        "phonetic": "/'vaɪrəs/",
        "definition": "病毒",
        "partOfSpeech": "n.",
        "example": "Example sentence for virus."
    },
    {
        "word": "ambulance",
        "phonetic": "/'æmbjʊl(ə)ns/",
        "definition": "救护车",
        "partOfSpeech": "n.",
        "example": "Example sentence for ambulance."
    },
    {
        "word": "injure",
        "phonetic": "/'ɪndʒə/",
        "definition": "伤害，使受伤",
        "partOfSpeech": "v.",
        "example": "Example sentence for injure."
    },
    {
        "word": "gray",
        "phonetic": "/ɡrei/",
        "definition": "灰色的；灰色",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for gray."
    },
    {
        "word": "silver",
        "phonetic": "/'sɪlvə/",
        "definition": "银色；银色的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for silver."
    },
    {
        "word": "huge",
        "phonetic": "/hjuːdʒ/",
        "definition": "巨大的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for huge."
    },
    {
        "word": "amount",
        "phonetic": "/ə'maʊnt/",
        "definition": "数量，数额",
        "partOfSpeech": "n.",
        "example": "Example sentence for amount."
    },
    {
        "word": "million",
        "phonetic": "/'mɪljən/",
        "definition": "百万",
        "partOfSpeech": "n.",
        "example": "Example sentence for million."
    },
    {
        "word": "billion",
        "phonetic": "/'bɪljən/",
        "definition": "十亿",
        "partOfSpeech": "n.",
        "example": "Example sentence for billion."
    },
    {
        "word": "double",
        "phonetic": "/'dʌb(ə)l/",
        "definition": "两倍的；加倍",
        "partOfSpeech": "adj./v.",
        "example": "Example sentence for double."
    },
    {
        "word": "resource",
        "phonetic": "/rɪ'sɔ:s/",
        "definition": "资源",
        "partOfSpeech": "n.",
        "example": "Example sentence for resource."
    },
    {
        "word": "fuel",
        "phonetic": "/fjʊəl/",
        "definition": "燃料；给...加燃料；加强，刺激",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for fuel."
    },
    {
        "word": "oxygen",
        "phonetic": "/'ɒksɪdʒ(ə)n/",
        "definition": "氧气",
        "partOfSpeech": "n.",
        "example": "Example sentence for oxygen."
    },
    {
        "word": "horizon",
        "phonetic": "/hə'raɪz(ə)n/",
        "definition": "地平线；眼界",
        "partOfSpeech": "n.",
        "example": "Example sentence for horizon."
    },
    {
        "word": "liquid",
        "phonetic": "/'lɪkwɪd/",
        "definition": "液体",
        "partOfSpeech": "n.",
        "example": "Example sentence for liquid."
    },
    {
        "word": "storm",
        "phonetic": "/stɔːm/",
        "definition": "暴风雨",
        "partOfSpeech": "n.",
        "example": "Example sentence for storm."
    },
    {
        "word": "fog",
        "phonetic": "/fɒg/",
        "definition": "雾",
        "partOfSpeech": "n.",
        "example": "Example sentence for fog."
    },
    {
        "word": "capture",
        "phonetic": "/ˈkæptʃə(r)/",
        "definition": "捕捉",
        "partOfSpeech": "v.",
        "example": "Example sentence for capture."
    },
    {
        "word": "temperature",
        "phonetic": "/'temp(ə)rətʃə/",
        "definition": "温度，气温",
        "partOfSpeech": "n.",
        "example": "Example sentence for temperature."
    },
    {
        "word": "spring",
        "phonetic": "/sprɪŋ/",
        "definition": "春天，弹簧",
        "partOfSpeech": "n.",
        "example": "Example sentence for spring."
    },
    {
        "word": "dawn",
        "phonetic": "/dɔːn/",
        "definition": "黎明；开端",
        "partOfSpeech": "n.",
        "example": "Example sentence for dawn."
    },
    {
        "word": "midday",
        "phonetic": "/mɪd'deɪ/",
        "definition": "中午，正午",
        "partOfSpeech": "n.",
        "example": "Example sentence for midday."
    },
    {
        "word": "deadline",
        "phonetic": "/'dedlaɪn/",
        "definition": "最后期限",
        "partOfSpeech": "n.",
        "example": "Example sentence for deadline."
    },
    {
        "word": "ahead",
        "phonetic": "/ə'hed/",
        "definition": "提前，领先",
        "partOfSpeech": "adv.",
        "example": "Example sentence for ahead."
    },
    {
        "word": "present",
        "phonetic": "/'prez(ə)nt/ /pri'zent/",
        "definition": "现存的，出席的；礼物；呈现",
        "partOfSpeech": "adj./n./v.",
        "example": "Example sentence for present."
    },
    {
        "word": "altitude",
        "phonetic": "/'æltɪtjuːd/",
        "definition": "海拔",
        "partOfSpeech": "n.",
        "example": "Example sentence for altitude."
    },
    {
        "word": "empty",
        "phonetic": "/'em(p)tɪ/",
        "definition": "空的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for empty."
    },
    {
        "word": "upstairs",
        "phonetic": "/ʌp'steəz/",
        "definition": "在楼上",
        "partOfSpeech": "adv.",
        "example": "Example sentence for upstairs."
    },
    {
        "word": "sheep",
        "phonetic": "/ʃiːp/",
        "definition": "绵羊",
        "partOfSpeech": "n.",
        "example": "Example sentence for sheep."
    },
    {
        "word": "camel",
        "phonetic": "/'kæm(ə)l/",
        "definition": "骆驼",
        "partOfSpeech": "n.",
        "example": "Example sentence for camel."
    },
    {
        "word": "herd",
        "phonetic": "/hɜːd/",
        "definition": "兽群，牧群",
        "partOfSpeech": "n.",
        "example": "Example sentence for herd."
    },
    {
        "word": "mushroom",
        "phonetic": "/'mʌʃruːm/",
        "definition": "蘑菇",
        "partOfSpeech": "n.",
        "example": "Example sentence for mushroom."
    },
    {
        "word": "branch",
        "phonetic": "/brɑːn(t)ʃ/",
        "definition": "树枝，分支",
        "partOfSpeech": "n.",
        "example": "Example sentence for branch."
    },
    {
        "word": "machine",
        "phonetic": "/mə'ʃiːn/",
        "definition": "机器",
        "partOfSpeech": "n.",
        "example": "Example sentence for machine."
    },
    {
        "word": "microscope",
        "phonetic": "/'maɪkrəskəʊp/",
        "definition": "显微镜",
        "partOfSpeech": "n.",
        "example": "Example sentence for microscope."
    },
    {
        "word": "invent",
        "phonetic": "/ɪn'vent/",
        "definition": "发明，编造",
        "partOfSpeech": "v.",
        "example": "Example sentence for invent."
    },
    {
        "word": "rocket",
        "phonetic": "/'rɒkɪt/",
        "definition": "快速增长；火箭",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for rocket."
    },
    {
        "word": "technology",
        "phonetic": "/tek'nɒlədʒɪ/",
        "definition": "科技",
        "partOfSpeech": "n.",
        "example": "Example sentence for technology."
    },
    {
        "word": "graduate",
        "phonetic": "/'grædʒʊət/",
        "definition": "大学毕业；大学毕业生",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for graduate."
    },
    {
        "word": "boxing",
        "phonetic": "/'bɒksɪŋ/",
        "definition": "拳击",
        "partOfSpeech": "n.",
        "example": "Example sentence for boxing."
    },
    {
        "word": "fiction",
        "phonetic": "/'fɪkʃ(ə)n/",
        "definition": "小说",
        "partOfSpeech": "n.",
        "example": "Example sentence for fiction."
    },
    {
        "word": "title",
        "phonetic": "/'taɪt(ə)l/",
        "definition": "标题，头衔",
        "partOfSpeech": "n.",
        "example": "Example sentence for title."
    },
    {
        "word": "supreme",
        "phonetic": "/suː'priːm/",
        "definition": "最高的，至高无上的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for supreme."
    },
    {
        "word": "ample",
        "phonetic": "/'æmp(ə)l/",
        "definition": "足够的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for ample."
    },
    {
        "word": "awake",
        "phonetic": "/ə'weɪk/",
        "definition": "醒着的；唤醒",
        "partOfSpeech": "adj./v.",
        "example": "Example sentence for awake."
    },
    {
        "word": "eternal",
        "phonetic": "/ɪ'tɜːn(ə)l/",
        "definition": "永恒的，永久的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for eternal."
    },
    {
        "word": "irregular",
        "phonetic": "/ɪ'regjʊlə/",
        "definition": "不规则的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for irregular."
    },
    {
        "word": "visible",
        "phonetic": "/'vɪzɪb(ə)l/",
        "definition": "明显的，可见的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for visible."
    },
    {
        "word": "worthwhile",
        "phonetic": "/wɜːθ'waɪl/",
        "definition": "值得花时间的，重要的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for worthwhile."
    },
    {
        "word": "absent",
        "phonetic": "/'æbs(ə)nt/",
        "definition": "缺席的，心不在焉的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for absent."
    },
    {
        "word": "average",
        "phonetic": "/'æv(ə)rɪdʒ/",
        "definition": "平均的；平均数",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for average."
    },
    {
        "word": "brief",
        "phonetic": "/briːf/",
        "definition": "短暂的，简洁的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for brief."
    },
    {
        "word": "broad",
        "phonetic": "/brɔːd/",
        "definition": "宽阔的，广泛的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for broad."
    },
    {
        "word": "common",
        "phonetic": "/'kɒmən/",
        "definition": "普遍的，共同的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for common."
    },
    {
        "word": "equal",
        "phonetic": "/ˈi:kwəl/",
        "definition": "平等的，同样的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for equal."
    },
    {
        "word": "general",
        "phonetic": "/'dʒen(ə)r(ə)l/",
        "definition": "普遍的，一般的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for general."
    },
    {
        "word": "local",
        "phonetic": "/'ləʊk(ə)l/",
        "definition": "本地的，地方的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for local."
    },
    {
        "word": "native",
        "phonetic": "/'neɪtɪv/",
        "definition": "本地的；本地人",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for native."
    },
    {
        "word": "obvious",
        "phonetic": "/'ɒbvɪəs/",
        "definition": "明显的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for obvious."
    },
    {
        "word": "primary",
        "phonetic": "/'praɪm(ə)rɪ/",
        "definition": "主要的，最初的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for primary."
    },
    {
        "word": "similar",
        "phonetic": "/'sɪmɪlə/",
        "definition": "类似的，相像的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for similar."
    },
    {
        "word": "thorough",
        "phonetic": "/'θʌrə/",
        "definition": "彻底的，完全的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for thorough."
    },
    {
        "word": "up-to-date",
        "phonetic": "/'ʌptə'deɪt/",
        "definition": "最新的，最近的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for up-to-date."
    },
    {
        "word": "vivid",
        "phonetic": "/'vɪvɪd/",
        "definition": "生动的，清晰的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for vivid."
    },
    {
        "word": "tough",
        "phonetic": "/tʌf/",
        "definition": "艰苦的，困难的，坚韧的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for tough."
    },
    {
        "word": "senior",
        "phonetic": "/'siːnɪə/",
        "definition": "资深的，级别高的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for senior."
    },
    {
        "word": "alive",
        "phonetic": "/ə'laɪv/",
        "definition": "活着的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for alive."
    },
    {
        "word": "upright",
        "phonetic": "/'ʌpraɪt/",
        "definition": "正直的，直立的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for upright."
    },
    {
        "word": "physical",
        "phonetic": "/'fɪzɪk(ə)l/",
        "definition": "物理的，身体的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for physical."
    },
    {
        "word": "allow",
        "phonetic": "/ə'laʊ/",
        "definition": "允许",
        "partOfSpeech": "v.",
        "example": "Example sentence for allow."
    },
    {
        "word": "endanger",
        "phonetic": "/ɪn'deɪn(d)ʒə/",
        "definition": "危及，危害",
        "partOfSpeech": "v.",
        "example": "Example sentence for endanger."
    },
    {
        "word": "enforce",
        "phonetic": "/ɪn'fɔːs/",
        "definition": "强制执行，强迫",
        "partOfSpeech": "v.",
        "example": "Example sentence for enforce."
    },
    {
        "word": "enlarge",
        "phonetic": "/ɪn'lɑːdʒ/",
        "definition": "扩大，扩充",
        "partOfSpeech": "v.",
        "example": "Example sentence for enlarge."
    },
    {
        "word": "enlighten",
        "phonetic": "/ɪn'laɪt(ə)n/",
        "definition": "启发，开导",
        "partOfSpeech": "v.",
        "example": "Example sentence for enlighten."
    },
    {
        "word": "inhabit",
        "phonetic": "/ɪn'hæbɪt/",
        "definition": "居住于，栖息于",
        "partOfSpeech": "v.",
        "example": "Example sentence for inhabit."
    },
    {
        "word": "input",
        "phonetic": "/'ɪnpʊt/",
        "definition": "输入（信息），投入（时间/精力）",
        "partOfSpeech": "v.",
        "example": "Example sentence for input."
    },
    {
        "word": "punish",
        "phonetic": "/'pʌnɪʃ/",
        "definition": "惩罚，自责",
        "partOfSpeech": "v.",
        "example": "Example sentence for punish."
    },
    {
        "word": "underline",
        "phonetic": "/ʌndə'laɪn/",
        "definition": "画底线标出，强调",
        "partOfSpeech": "v.",
        "example": "Example sentence for underline."
    },
    {
        "word": "underlie",
        "phonetic": "/ˌʌndəˈlaɪ/",
        "definition": "构成...的基础；作为...的原因",
        "partOfSpeech": "v.",
        "example": "Example sentence for underlie."
    },
    {
        "word": "impact",
        "phonetic": "/'ɪmpækt/ /ɪm'pækt/",
        "definition": "影响；有影响",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for impact."
    },
    {
        "word": "assess",
        "phonetic": "/ə'ses/",
        "definition": "评估，评定",
        "partOfSpeech": "v.",
        "example": "Example sentence for assess."
    },
    {
        "word": "avoid",
        "phonetic": "/ə'vɒɪd/",
        "definition": "避免",
        "partOfSpeech": "v.",
        "example": "Example sentence for avoid."
    },
    {
        "word": "attract",
        "phonetic": "/ə'trækt/",
        "definition": "吸引",
        "partOfSpeech": "v.",
        "example": "Example sentence for attract."
    },
    {
        "word": "concern",
        "phonetic": "/kən'sɜːn/",
        "definition": "涉及，担忧；关心，担心",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for concern."
    },
    {
        "word": "cover",
        "phonetic": "/'kʌvə/",
        "definition": "封面；覆盖，包含",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for cover."
    },
    {
        "word": "destroy",
        "phonetic": "/dɪ'strɒɪ/",
        "definition": "摧毁，毁灭",
        "partOfSpeech": "v.",
        "example": "Example sentence for destroy."
    },
    {
        "word": "develop",
        "phonetic": "/dɪ'veləp/",
        "definition": "发展，患（病）",
        "partOfSpeech": "v.",
        "example": "Example sentence for develop."
    },
    {
        "word": "disappear",
        "phonetic": "/dɪsə'pɪə/",
        "definition": "消失",
        "partOfSpeech": "v.",
        "example": "Example sentence for disappear."
    },
    {
        "word": "divide",
        "phonetic": "/dɪ'vaɪd/",
        "definition": "分开，分散",
        "partOfSpeech": "v.",
        "example": "Example sentence for divide."
    },
    {
        "word": "expand",
        "phonetic": "/ɪk'spænd/",
        "definition": "扩大，扩展",
        "partOfSpeech": "v.",
        "example": "Example sentence for expand."
    },
    {
        "word": "finish",
        "phonetic": "/'fɪnɪʃ/",
        "definition": "完成，结束",
        "partOfSpeech": "v.",
        "example": "Example sentence for finish."
    },
    {
        "word": "fold",
        "phonetic": "/fəʊld/",
        "definition": "折叠",
        "partOfSpeech": "v.",
        "example": "Example sentence for fold."
    },
    {
        "word": "forecast",
        "phonetic": "/'fɔːkɑːst/",
        "definition": "预测",
        "partOfSpeech": "v.",
        "example": "Example sentence for forecast."
    },
    {
        "word": "gather",
        "phonetic": "/'gæðə/",
        "definition": "聚集，聚合",
        "partOfSpeech": "v.",
        "example": "Example sentence for gather."
    },
    {
        "word": "involve",
        "phonetic": "/ɪn'vɒlv/",
        "definition": "涉及，加入，使参与",
        "partOfSpeech": "v.",
        "example": "Example sentence for involve."
    },
    {
        "word": "match",
        "phonetic": "/mætʃ/",
        "definition": "比赛；相匹配",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for match."
    },
    {
        "word": "mean",
        "phonetic": "/miːn/",
        "definition": "吝啬的；意思是，打算",
        "partOfSpeech": "adj./v.",
        "example": "Example sentence for mean."
    },
    {
        "word": "occur",
        "phonetic": "/ə'kɜː/",
        "definition": "发生，存在于",
        "partOfSpeech": "v.",
        "example": "Example sentence for occur."
    },
    {
        "word": "offer",
        "phonetic": "/'ɒfə/",
        "definition": "提供；提议",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for offer."
    },
    {
        "word": "launch",
        "phonetic": "/lɔːn(t)ʃ/",
        "definition": "上市，发行，发射",
        "partOfSpeech": "v.",
        "example": "Example sentence for launch."
    },
    {
        "word": "prove",
        "phonetic": "/pruːv/",
        "definition": "证明",
        "partOfSpeech": "v.",
        "example": "Example sentence for prove."
    },
    {
        "word": "provide",
        "phonetic": "/prə'vaɪd/",
        "definition": "提供",
        "partOfSpeech": "v.",
        "example": "Example sentence for provide."
    },
    {
        "word": "publish",
        "phonetic": "/'pʌblɪʃ/",
        "definition": "出版，发行",
        "partOfSpeech": "v.",
        "example": "Example sentence for publish."
    },
    {
        "word": "recycle",
        "phonetic": "/riː'saɪk(ə)l/",
        "definition": "循环利用",
        "partOfSpeech": "v.",
        "example": "Example sentence for recycle."
    },
    {
        "word": "remove",
        "phonetic": "/rɪ'muːv/",
        "definition": "移动，免除",
        "partOfSpeech": "v.",
        "example": "Example sentence for remove."
    },
    {
        "word": "select",
        "phonetic": "/sɪ'lekt/",
        "definition": "选择，挑选",
        "partOfSpeech": "v.",
        "example": "Example sentence for select."
    },
    {
        "word": "survive",
        "phonetic": "/sə'vaɪv/",
        "definition": "幸存，生存",
        "partOfSpeech": "v.",
        "example": "Example sentence for survive."
    },
    {
        "word": "weigh",
        "phonetic": "/weɪ/",
        "definition": "称重，权衡",
        "partOfSpeech": "v.",
        "example": "Example sentence for weigh."
    },
    {
        "word": "throne",
        "phonetic": "/θrəʊn/",
        "definition": "宝座，王位",
        "partOfSpeech": "n.",
        "example": "Example sentence for throne."
    },
    {
        "word": "measure",
        "phonetic": "/'meʒə/",
        "definition": "测量；措施",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for measure."
    },
    {
        "word": "suffer",
        "phonetic": "/'sʌfə/",
        "definition": "遭受",
        "partOfSpeech": "v.",
        "example": "Example sentence for suffer."
    },
    {
        "word": "folk",
        "phonetic": "/fəʊk/",
        "definition": "民间的；人们",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for folk."
    },
    {
        "word": "adventure",
        "phonetic": "/əd'ventʃə/",
        "definition": "冒险",
        "partOfSpeech": "n.",
        "example": "Example sentence for adventure."
    },
    {
        "word": "litter",
        "phonetic": "/'lɪtə/",
        "definition": "垃圾",
        "partOfSpeech": "n.",
        "example": "Example sentence for litter."
    },
    {
        "word": "chaos",
        "phonetic": "/'keɪɒs/",
        "definition": "混乱，杂乱",
        "partOfSpeech": "n.",
        "example": "Example sentence for chaos."
    },
    {
        "word": "foresight",
        "phonetic": "/'fɔːsaɪt/",
        "definition": "先见之明",
        "partOfSpeech": "n.",
        "example": "Example sentence for foresight."
    },
    {
        "word": "mystery",
        "phonetic": "/'mɪst(ə)rɪ/",
        "definition": "神秘",
        "partOfSpeech": "n.",
        "example": "Example sentence for mystery."
    },
    {
        "word": "shortcoming",
        "phonetic": "/'ʃɔːtkʌmɪŋ/",
        "definition": "缺点",
        "partOfSpeech": "n.",
        "example": "Example sentence for shortcoming."
    },
    {
        "word": "seem",
        "phonetic": "/siːm/",
        "definition": "似乎，好像",
        "partOfSpeech": "v.",
        "example": "Example sentence for seem."
    },
    {
        "word": "appear",
        "phonetic": "/ə'pɪə/",
        "definition": "出现，似乎",
        "partOfSpeech": "v.",
        "example": "Example sentence for appear."
    },
    {
        "word": "remain",
        "phonetic": "/rɪ'meɪn/",
        "definition": "保持，继续",
        "partOfSpeech": "v.",
        "example": "Example sentence for remain."
    },
    {
        "word": "provided",
        "phonetic": "/prə'vaɪdɪd/",
        "definition": "如果，假如",
        "partOfSpeech": "conj.",
        "example": "Example sentence for provided."
    },
    {
        "word": "furthermore",
        "phonetic": "/fɜːðə'mɔː/",
        "definition": "此外，而且",
        "partOfSpeech": "adv.",
        "example": "Example sentence for furthermore."
    },
    {
        "word": "instead",
        "phonetic": "/ɪn'sted/",
        "definition": "代替，反而",
        "partOfSpeech": "adv.",
        "example": "Example sentence for instead."
    },
    {
        "word": "via",
        "phonetic": "/'vaɪə/",
        "definition": "凭借，通过",
        "partOfSpeech": "prep.",
        "example": "Example sentence for via."
    },
    {
        "word": "beyond",
        "phonetic": "/bɪ'jɒnd/",
        "definition": "超出",
        "partOfSpeech": "prep.",
        "example": "Example sentence for beyond."
    },
    {
        "word": "given",
        "phonetic": "/'gɪv(ə)n/",
        "definition": "鉴于；规定的，指定的",
        "partOfSpeech": "prep./adj.",
        "example": "Example sentence for given."
    },
    {
        "word": "asset",
        "phonetic": "/'æset/",
        "definition": "资产",
        "partOfSpeech": "n.",
        "example": "Example sentence for asset."
    },
    {
        "word": "workout",
        "phonetic": "/'wɜːkaʊt/",
        "definition": "锻炼",
        "partOfSpeech": "n.",
        "example": "Example sentence for workout."
    },
    {
        "word": "figure",
        "phonetic": "/'fɪgə/",
        "definition": "数字，人物，身材",
        "partOfSpeech": "n.",
        "example": "Example sentence for figure."
    },
    {
        "word": "disaster",
        "phonetic": "/dɪ'zɑːstə/",
        "definition": "灾难",
        "partOfSpeech": "n.",
        "example": "Example sentence for disaster."
    },
    {
        "word": "vacation",
        "phonetic": "/və'keɪʃ(ə)n/",
        "definition": "假期",
        "partOfSpeech": "n.",
        "example": "Example sentence for vacation."
    },
    {
        "word": "venture",
        "phonetic": "/'ventʃə/",
        "definition": "（风险）企业；冒险去...",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for venture."
    },
    {
        "word": "score",
        "phonetic": "/skɔː/",
        "definition": "得分，比分",
        "partOfSpeech": "n.",
        "example": "Example sentence for score."
    },
    {
        "word": "image",
        "phonetic": "/'ɪmɪdʒ/",
        "definition": "形象",
        "partOfSpeech": "n.",
        "example": "Example sentence for image."
    },
    {
        "word": "secret",
        "phonetic": "/'siːkrɪt/",
        "definition": "秘密的，机密的；秘密",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for secret."
    },
    {
        "word": "stuff",
        "phonetic": "/stʌf/",
        "definition": "物品，东西；填满，塞满",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for stuff."
    },
    {
        "word": "pattern",
        "phonetic": "/'pæt(ə)n/",
        "definition": "模式",
        "partOfSpeech": "n.",
        "example": "Example sentence for pattern."
    },
    {
        "word": "range",
        "phonetic": "/reɪn(d)ʒ/",
        "definition": "一系列，范围",
        "partOfSpeech": "n.",
        "example": "Example sentence for range."
    },
    {
        "word": "favour",
        "phonetic": "/'feɪvə/",
        "definition": "偏爱，赞同，帮助",
        "partOfSpeech": "n.",
        "example": "Example sentence for favour."
    },
    {
        "word": "gap",
        "phonetic": "/gæp/",
        "definition": "间隔，分歧",
        "partOfSpeech": "n.",
        "example": "Example sentence for gap."
    },
    {
        "word": "fantasy",
        "phonetic": "/'fæntəsɪ/",
        "definition": "幻想",
        "partOfSpeech": "n.",
        "example": "Example sentence for fantasy."
    },
    {
        "word": "apology",
        "phonetic": "/ə'pɒlədʒɪ/",
        "definition": "道歉",
        "partOfSpeech": "n.",
        "example": "Example sentence for apology."
    },
    {
        "word": "means",
        "phonetic": "/miːnz/",
        "definition": "方法",
        "partOfSpeech": "n.",
        "example": "Example sentence for means."
    },
    {
        "word": "attitude",
        "phonetic": "/'ætɪtjuːd/",
        "definition": "态度",
        "partOfSpeech": "n.",
        "example": "Example sentence for attitude."
    },
    {
        "word": "damage",
        "phonetic": "/'dæmɪdʒ/",
        "definition": "伤害，损害",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for damage."
    },
    {
        "word": "charge",
        "phonetic": "/tʃɑːdʒ/",
        "definition": "充电，收费，对...负责，上诉；电荷，负责，收费，指控",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for charge."
    },
    {
        "word": "vanish",
        "phonetic": "/'vænɪʃ/",
        "definition": "消失，消亡",
        "partOfSpeech": "v.",
        "example": "Example sentence for vanish."
    },
    {
        "word": "predict",
        "phonetic": "/prɪ'dɪkt/",
        "definition": "预测，预言",
        "partOfSpeech": "v.",
        "example": "Example sentence for predict."
    },
    {
        "word": "effect",
        "phonetic": "/ɪ'fekt/",
        "definition": "影响；引起，使发生",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for effect."
    },
    {
        "word": "fashion",
        "phonetic": "/'fæʃ(ə)n/",
        "definition": "时尚，方法",
        "partOfSpeech": "n.",
        "example": "Example sentence for fashion."
    },
    {
        "word": "urgent",
        "phonetic": "/'ɜːdʒ(ə)nt/",
        "definition": "紧急的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for urgent."
    },
    {
        "word": "justify",
        "phonetic": "/'dʒʌstɪfaɪ/",
        "definition": "证明...有理，为...辩解",
        "partOfSpeech": "v.",
        "example": "Example sentence for justify."
    },
    {
        "word": "alternative",
        "phonetic": "/ɔːl'tɜːnətɪv/",
        "definition": "可选择的事物；可替代的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for alternative."
    },
    {
        "word": "atmosphere",
        "phonetic": "/'ætməsfɪə/",
        "definition": "大气层，氛围",
        "partOfSpeech": "n.",
        "example": "Example sentence for atmosphere."
    },
    {
        "word": "category",
        "phonetic": "/'kætɪg(ə)rɪ/",
        "definition": "种类，范畴",
        "partOfSpeech": "n.",
        "example": "Example sentence for category."
    },
    {
        "word": "desire",
        "phonetic": "/dɪˈzaɪə(r)/",
        "definition": "渴望",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for desire."
    },
    {
        "word": "bacteria",
        "phonetic": "/bæk'tɪərɪə/",
        "definition": "（pl.）细菌",
        "partOfSpeech": "n.",
        "example": "Example sentence for bacteria."
    },
    {
        "word": "deserve",
        "phonetic": "/dɪ'zɜːv/",
        "definition": "值得，应受",
        "partOfSpeech": "v.",
        "example": "Example sentence for deserve."
    },
    {
        "word": "reserve",
        "phonetic": "/rɪ'zɜːv/",
        "definition": "预定，保留；保护区",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for reserve."
    },
    {
        "word": "volunteer",
        "phonetic": "/ˌvɒlən'tɪə/",
        "definition": "志愿者，义工",
        "partOfSpeech": "n.",
        "example": "Example sentence for volunteer."
    },
    {
        "word": "reform",
        "phonetic": "/rɪ'fɔːm/",
        "definition": "改革",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for reform."
    },
    {
        "word": "external",
        "phonetic": "/ɪk'stɜːn(ə)l/",
        "definition": "外部的，外来的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for external."
    },
    {
        "word": "superior",
        "phonetic": "/suː'pɪərɪə/",
        "definition": "更好的，更高级的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for superior."
    },
    {
        "word": "inferior",
        "phonetic": "/ɪn'fɪərɪə/",
        "definition": "较差的，较低的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for inferior."
    },
    {
        "word": "dispute",
        "phonetic": "/dɪ'spjuːt/",
        "definition": "争论，纷争",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for dispute."
    },
    {
        "word": "distract",
        "phonetic": "/dɪ'strækt/",
        "definition": "使分心",
        "partOfSpeech": "v.",
        "example": "Example sentence for distract."
    },
    {
        "word": "distribute",
        "phonetic": "/dɪ'strɪbjuːt/",
        "definition": "分配，分发",
        "partOfSpeech": "v.",
        "example": "Example sentence for distribute."
    },
    {
        "word": "discourage",
        "phonetic": "/dɪs'kʌrɪdʒ/",
        "definition": "使泄气，阻止",
        "partOfSpeech": "v.",
        "example": "Example sentence for discourage."
    },
    {
        "word": "architecture",
        "phonetic": "/'ɑ:kitektʃə/",
        "definition": "建筑学",
        "partOfSpeech": "n.",
        "example": "Example sentence for architecture."
    },
    {
        "word": "infrastructure",
        "phonetic": "/'ɪnfrəstrʌktʃə/",
        "definition": "基础设施",
        "partOfSpeech": "n.",
        "example": "Example sentence for infrastructure."
    },
    {
        "word": "leisure",
        "phonetic": "/'leʒə/",
        "definition": "空闲，闲暇",
        "partOfSpeech": "n.",
        "example": "Example sentence for leisure."
    },
    {
        "word": "deplete",
        "phonetic": "/dɪ'pliːt/",
        "definition": "耗尽，耗竭",
        "partOfSpeech": "v.",
        "example": "Example sentence for deplete."
    },
    {
        "word": "detect",
        "phonetic": "/dɪ'tekt/",
        "definition": "发现，查明",
        "partOfSpeech": "v.",
        "example": "Example sentence for detect."
    },
    {
        "word": "decline",
        "phonetic": "/dɪ'klaɪn/",
        "definition": "下降，减少",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for decline."
    },
    {
        "word": "deposit",
        "phonetic": "/dɪ'pɒzɪt/",
        "definition": "定金，沉积物；沉积，寄存",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for deposit."
    },
    {
        "word": "desert",
        "phonetic": "/ˈdezət/ /dɪˈzɜ:t/",
        "definition": "沙漠；抛弃",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for desert."
    },
    {
        "word": "declare",
        "phonetic": "/dɪ'kleə/",
        "definition": "宣布，宣告",
        "partOfSpeech": "v.",
        "example": "Example sentence for declare."
    },
    {
        "word": "default",
        "phonetic": "/dɪ'fɔːlt/",
        "definition": "违约；默认值",
        "partOfSpeech": "n.",
        "example": "Example sentence for default."
    },
    {
        "word": "define",
        "phonetic": "/dɪ'faɪn/",
        "definition": "给...下定义",
        "partOfSpeech": "v.",
        "example": "Example sentence for define."
    },
    {
        "word": "deliver",
        "phonetic": "/dɪ'lɪvə/",
        "definition": "传送，发表（讲话）",
        "partOfSpeech": "v.",
        "example": "Example sentence for deliver."
    },
    {
        "word": "demonstrate",
        "phonetic": "/'demənstreɪt/",
        "definition": "说明，展示，游行示威",
        "partOfSpeech": "v.",
        "example": "Example sentence for demonstrate."
    },
    {
        "word": "familiar",
        "phonetic": "/fə'mɪlɪə/",
        "definition": "熟悉的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for familiar."
    },
    {
        "word": "nuclear",
        "phonetic": "/'njuːklɪə/",
        "definition": "核能的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for nuclear."
    },
    {
        "word": "seminar",
        "phonetic": "/'semɪnɑː/",
        "definition": "研讨会",
        "partOfSpeech": "n.",
        "example": "Example sentence for seminar."
    },
    {
        "word": "mental",
        "phonetic": "/'ment(ə)l/",
        "definition": "精神的，智力的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for mental."
    },
    {
        "word": "implement",
        "phonetic": "/'ɪmplɪm(ə)nt/",
        "definition": "实施，执行",
        "partOfSpeech": "v.",
        "example": "Example sentence for implement."
    },
    {
        "word": "rival",
        "phonetic": "/ˈraivəl/",
        "definition": "竞争对手；与...相匹敌",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for rival."
    },
    {
        "word": "thrive",
        "phonetic": "/θraɪv/",
        "definition": "繁荣，茁壮成长",
        "partOfSpeech": "v.",
        "example": "Example sentence for thrive."
    },
    {
        "word": "barrier",
        "phonetic": "/'bærɪə/",
        "definition": "障碍，屏障",
        "partOfSpeech": "n.",
        "example": "Example sentence for barrier."
    },
    {
        "word": "pursue",
        "phonetic": "/pə'sjuː/",
        "definition": "追求，追逐",
        "partOfSpeech": "v.",
        "example": "Example sentence for pursue."
    },
    {
        "word": "minimum",
        "phonetic": "/'mɪnɪməm/",
        "definition": "最低的，最小的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for minimum."
    },
    {
        "word": "privilege",
        "phonetic": "/'prɪvɪlɪdʒ/",
        "definition": "特权，优惠",
        "partOfSpeech": "n.",
        "example": "Example sentence for privilege."
    },
    {
        "word": "philosophy",
        "phonetic": "/fi'lɔsəfi/",
        "definition": "哲学",
        "partOfSpeech": "n.",
        "example": "Example sentence for philosophy."
    },
    {
        "word": "sophisticated",
        "phonetic": "/sə'fɪstɪkeɪtɪd/",
        "definition": "老练的，见多识广的；先进的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for sophisticated."
    },
    {
        "word": "campaign",
        "phonetic": "/kæm'peɪn/",
        "definition": "运动，战役",
        "partOfSpeech": "n.",
        "example": "Example sentence for campaign."
    },
    {
        "word": "reverse",
        "phonetic": "/rɪ'vɜːs/",
        "definition": "使反转，撤销",
        "partOfSpeech": "v.",
        "example": "Example sentence for reverse."
    },
    {
        "word": "convert",
        "phonetic": "/'kʌvət/",
        "definition": "转换，转变",
        "partOfSpeech": "v.",
        "example": "Example sentence for convert."
    },
    {
        "word": "prompt",
        "phonetic": "/prɒm(p)t/",
        "definition": "促使；立即的，及时的",
        "partOfSpeech": "v./adj.",
        "example": "Example sentence for prompt."
    },
    {
        "word": "intelligent",
        "phonetic": "/ɪn'telɪdʒ(ə)nt/",
        "definition": "聪明的，智能的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for intelligent."
    },
    {
        "word": "interfere",
        "phonetic": "/ɪntə'fɪə/",
        "definition": "干预，妨碍",
        "partOfSpeech": "v.",
        "example": "Example sentence for interfere."
    },
    {
        "word": "sensitive",
        "phonetic": "/'sensɪtɪv/",
        "definition": "敏感的，体贴的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for sensitive."
    },
    {
        "word": "embrace",
        "phonetic": "/ɪm'breɪs/",
        "definition": "拥抱，欣然接受",
        "partOfSpeech": "v.",
        "example": "Example sentence for embrace."
    },
    {
        "word": "enthusiasm",
        "phonetic": "/ɪn'θjuːzɪæz(ə)m/",
        "definition": "热情",
        "partOfSpeech": "n.",
        "example": "Example sentence for enthusiasm."
    },
    {
        "word": "enroll",
        "phonetic": "/in'rəul/",
        "definition": "登记，注册",
        "partOfSpeech": "v.",
        "example": "Example sentence for enroll."
    },
    {
        "word": "ensure",
        "phonetic": "/ɪn'ʃɔː/",
        "definition": "确保，保证",
        "partOfSpeech": "v.",
        "example": "Example sentence for ensure."
    },
    {
        "word": "endure",
        "phonetic": "/ɪn'djʊə/",
        "definition": "忍受，持续",
        "partOfSpeech": "v.",
        "example": "Example sentence for endure."
    },
    {
        "word": "enhance",
        "phonetic": "/ɪn'hɑːns/",
        "definition": "提高，增强",
        "partOfSpeech": "v.",
        "example": "Example sentence for enhance."
    },
    {
        "word": "engage",
        "phonetic": "/ɪn'geɪdʒ/",
        "definition": "吸引，参与，雇佣",
        "partOfSpeech": "v.",
        "example": "Example sentence for engage."
    },
    {
        "word": "endorse",
        "phonetic": "/ɪn'dɔːs/",
        "definition": "赞同，支持",
        "partOfSpeech": "v.",
        "example": "Example sentence for endorse."
    },
    {
        "word": "entail",
        "phonetic": "/ɪn'teɪl/",
        "definition": "需要，牵涉",
        "partOfSpeech": "v.",
        "example": "Example sentence for entail."
    },
    {
        "word": "reluctant",
        "phonetic": "/rɪ'lʌkt(ə)nt/",
        "definition": "不情愿的，勉强的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for reluctant."
    },
    {
        "word": "criticize",
        "phonetic": "/ˈkritisaiz/",
        "definition": "批评",
        "partOfSpeech": "v.",
        "example": "Example sentence for criticize."
    },
    {
        "word": "vulnerable",
        "phonetic": "/'vʌln(ə)rəb(ə)l/",
        "definition": "脆弱的，易受...伤害的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for vulnerable."
    },
    {
        "word": "available",
        "phonetic": "/ə'veɪləb(ə)l/",
        "definition": "可用的，可获得的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for available."
    },
    {
        "word": "invisible",
        "phonetic": "/ɪn'vɪzɪb(ə)l/",
        "definition": "隐形的，看不见的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for invisible."
    },
    {
        "word": "flexible",
        "phonetic": "/'fleksɪb(ə)l/",
        "definition": "灵活的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for flexible."
    },
    {
        "word": "motivate",
        "phonetic": "/'məʊtɪveɪt/",
        "definition": "驱使，激励",
        "partOfSpeech": "v.",
        "example": "Example sentence for motivate."
    },
    {
        "word": "incorporate",
        "phonetic": "/ɪn'kɔːpəreɪt/",
        "definition": "将...包含在内；使并入",
        "partOfSpeech": "v.",
        "example": "Example sentence for incorporate."
    },
    {
        "word": "stimulate",
        "phonetic": "/'stɪmjʊleɪt/",
        "definition": "刺激，促使",
        "partOfSpeech": "v.",
        "example": "Example sentence for stimulate."
    },
    {
        "word": "exaggerate",
        "phonetic": "/ɪg'zædʒəreɪt/",
        "definition": "夸张，夸大",
        "partOfSpeech": "v.",
        "example": "Example sentence for exaggerate."
    },
    {
        "word": "ultimate",
        "phonetic": "/'ʌltɪmət/",
        "definition": "最后的，至高的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for ultimate."
    },
    {
        "word": "immediate",
        "phonetic": "/ɪ'miːdɪət/",
        "definition": "立即的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for immediate."
    },
    {
        "word": "affluent",
        "phonetic": "/'æflʊənt/",
        "definition": "富裕的，丰富的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for affluent."
    },
    {
        "word": "current",
        "phonetic": "/'kʌr(ə)nt/",
        "definition": "当前的，流行的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for current."
    },
    {
        "word": "fierce",
        "phonetic": "/fɪəs/",
        "definition": "凶猛的，强烈的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for fierce."
    },
    {
        "word": "fatigue",
        "phonetic": "/fə'tiːg/",
        "definition": "疲劳，劳累",
        "partOfSpeech": "n.",
        "example": "Example sentence for fatigue."
    },
    {
        "word": "surge",
        "phonetic": "/sɜːdʒ/",
        "definition": "激增，上升",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for surge."
    },
    {
        "word": "norm",
        "phonetic": "/nɔːm/",
        "definition": "准则",
        "partOfSpeech": "n.",
        "example": "Example sentence for norm."
    },
    {
        "word": "accurate",
        "phonetic": "/'ækjʊrət/",
        "definition": "精确的，准确的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for accurate."
    },
    {
        "word": "regulate",
        "phonetic": "/'regjʊleɪt/",
        "definition": "管理，控制",
        "partOfSpeech": "v.",
        "example": "Example sentence for regulate."
    },
    {
        "word": "transaction",
        "phonetic": "/træn'zækʃ(ə)n/",
        "definition": "交易",
        "partOfSpeech": "n.",
        "example": "Example sentence for transaction."
    },
    {
        "word": "transfer",
        "phonetic": "/træns'fɜː/",
        "definition": "转移，调动",
        "partOfSpeech": "v.",
        "example": "Example sentence for transfer."
    },
    {
        "word": "transit",
        "phonetic": "/'trænsɪt/",
        "definition": "运输",
        "partOfSpeech": "v.",
        "example": "Example sentence for transit."
    },
    {
        "word": "transmit",
        "phonetic": "/trænz'mɪt/",
        "definition": "传递，传播",
        "partOfSpeech": "v.",
        "example": "Example sentence for transmit."
    },
    {
        "word": "transform",
        "phonetic": "/træns'fɔːm/",
        "definition": "改变",
        "partOfSpeech": "v.",
        "example": "Example sentence for transform."
    },
    {
        "word": "handicraft",
        "phonetic": "/'hændɪkrɑːft/",
        "definition": "手工艺品",
        "partOfSpeech": "n.",
        "example": "Example sentence for handicraft."
    },
    {
        "word": "plain",
        "phonetic": "/pleɪn/",
        "definition": "清楚的；坦诚的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for plain."
    },
    {
        "word": "premium",
        "phonetic": "/'priːmɪəm/",
        "definition": "优质的，高昂的；保险费，附加费",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for premium."
    },
    {
        "word": "prevent",
        "phonetic": "/prɪ'vent/",
        "definition": "阻止；预防",
        "partOfSpeech": "v.",
        "example": "Example sentence for prevent."
    },
    {
        "word": "proper",
        "phonetic": "/ˈprɔpə(r)/",
        "definition": "适当的，恰当的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for proper."
    },
    {
        "word": "agent",
        "phonetic": "/'eɪdʒ(ə)nt/",
        "definition": "代理人，经纪人",
        "partOfSpeech": "n.",
        "example": "Example sentence for agent."
    },
    {
        "word": "frequent",
        "phonetic": "/'friːkw(ə)nt/",
        "definition": "频繁的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for frequent."
    },
    {
        "word": "invest",
        "phonetic": "/ɪn'vest/",
        "definition": "投资，投入",
        "partOfSpeech": "v.",
        "example": "Example sentence for invest."
    },
    {
        "word": "volume",
        "phonetic": "/'vɒljuːm/",
        "definition": "体积；（书籍的）卷；音量",
        "partOfSpeech": "n.",
        "example": "Example sentence for volume."
    },
    {
        "word": "specific",
        "phonetic": "/spə'sɪfɪk/",
        "definition": "具体的，特定的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for specific."
    },
    {
        "word": "perceive",
        "phonetic": "/pə'siːv/",
        "definition": "意识到，察觉到",
        "partOfSpeech": "v.",
        "example": "Example sentence for perceive."
    },
    {
        "word": "quarter",
        "phonetic": "/'kwɔːtə/",
        "definition": "四分之一，一刻钟，季度",
        "partOfSpeech": "n.",
        "example": "Example sentence for quarter."
    },
    {
        "word": "circumstance",
        "phonetic": "/'sɜːkəmst(ə)ns/",
        "definition": "环境，条件，状况",
        "partOfSpeech": "n.",
        "example": "Example sentence for circumstance."
    },
    {
        "word": "obstacle",
        "phonetic": "/'ɒbstək(ə)l/",
        "definition": "障碍，障碍物",
        "partOfSpeech": "n.",
        "example": "Example sentence for obstacle."
    },
    {
        "word": "observe",
        "phonetic": "/əb'zɜːv/",
        "definition": "注意到，观察；遵守",
        "partOfSpeech": "v.",
        "example": "Example sentence for observe."
    },
    {
        "word": "occupy",
        "phonetic": "/'ɒkjʊpaɪ/",
        "definition": "占用，居住",
        "partOfSpeech": "v.",
        "example": "Example sentence for occupy."
    },
    {
        "word": "occupation",
        "phonetic": "/ɒkjʊ'peɪʃ(ə)n/",
        "definition": "工作",
        "partOfSpeech": "n.",
        "example": "Example sentence for occupation."
    },
    {
        "word": "arise",
        "phonetic": "/ə'raɪz/",
        "definition": "出现，发生",
        "partOfSpeech": "v.",
        "example": "Example sentence for arise."
    },
    {
        "word": "abundant",
        "phonetic": "/ə'bʌnd(ə)nt/",
        "definition": "大量的，丰富的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for abundant."
    },
    {
        "word": "abuse",
        "phonetic": "/ə'bjuːz/",
        "definition": "滥用，虐待",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for abuse."
    },
    {
        "word": "accomplish",
        "phonetic": "/ə'kʌmplɪʃ/",
        "definition": "完成，实现",
        "partOfSpeech": "v.",
        "example": "Example sentence for accomplish."
    },
    {
        "word": "account",
        "phonetic": "/ə'kaʊnt/",
        "definition": "账户，描述",
        "partOfSpeech": "n.",
        "example": "Example sentence for account."
    },
    {
        "word": "accuse",
        "phonetic": "/ə'kjuːz/",
        "definition": "指责，指控",
        "partOfSpeech": "v.",
        "example": "Example sentence for accuse."
    },
    {
        "word": "acknowledge",
        "phonetic": "/ək'nɒlɪdʒ/",
        "definition": "承认；感谢",
        "partOfSpeech": "v.",
        "example": "Example sentence for acknowledge."
    },
    {
        "word": "adverse",
        "phonetic": "/'ædvɜːs/",
        "definition": "不利的，反面的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for adverse."
    },
    {
        "word": "advocate",
        "phonetic": "/'ædvəkeɪt/",
        "definition": "拥护，支持",
        "partOfSpeech": "v.",
        "example": "Example sentence for advocate."
    },
    {
        "word": "adequate",
        "phonetic": "/'ædɪkwət/",
        "definition": "足够的；合格的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for adequate."
    },
    {
        "word": "appeal",
        "phonetic": "/ə'piːl/",
        "definition": "呼吁，有吸引力，申诉",
        "partOfSpeech": "v.",
        "example": "Example sentence for appeal."
    },
    {
        "word": "appreciate",
        "phonetic": "/ə'priːʃɪeɪt/",
        "definition": "欣赏，理解；增值",
        "partOfSpeech": "v.",
        "example": "Example sentence for appreciate."
    },
    {
        "word": "approach",
        "phonetic": "/ə'prəʊtʃ/",
        "definition": "方法；接近；处理，解决",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for approach."
    },
    {
        "word": "assume",
        "phonetic": "/ə'sjuːm/",
        "definition": "假设；承担（责任）",
        "partOfSpeech": "v.",
        "example": "Example sentence for assume."
    },
    {
        "word": "assign",
        "phonetic": "/ə'saɪn/",
        "definition": "分配；指派",
        "partOfSpeech": "v.",
        "example": "Example sentence for assign."
    },
    {
        "word": "attend",
        "phonetic": "/ə'tend/",
        "definition": "参加，出席；注意（~ to）",
        "partOfSpeech": "v.",
        "example": "Example sentence for attend."
    },
    {
        "word": "tempt",
        "phonetic": "/tempt/",
        "definition": "引诱；诱惑",
        "partOfSpeech": "v.",
        "example": "Example sentence for tempt."
    },
    {
        "word": "attempt",
        "phonetic": "/ə'tem(p)t/",
        "definition": "努力，试图",
        "partOfSpeech": "v.",
        "example": "Example sentence for attempt."
    },
    {
        "word": "attribute",
        "phonetic": "/ə'trɪbjuːt/",
        "definition": "把...归因于....",
        "partOfSpeech": "v.",
        "example": "Example sentence for attribute."
    },
    {
        "word": "mass",
        "phonetic": "/mæs/",
        "definition": "堆；大规模的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for mass."
    },
    {
        "word": "handle",
        "phonetic": "/'hænd(ə)l/",
        "definition": "处理，应付；把手",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for handle."
    },
    {
        "word": "aviation",
        "phonetic": "/ˌeɪviˈeɪʃn/",
        "definition": "航空",
        "partOfSpeech": "n.",
        "example": "Example sentence for aviation."
    },
    {
        "word": "prospect",
        "phonetic": "/'prɒspekt/",
        "definition": "前景",
        "partOfSpeech": "n.",
        "example": "Example sentence for prospect."
    },
    {
        "word": "perspective",
        "phonetic": "/pə'spektɪv/",
        "definition": "观点，角度",
        "partOfSpeech": "n.",
        "example": "Example sentence for perspective."
    },
    {
        "word": "attorney",
        "phonetic": "/əˈtɜ:ni/",
        "definition": "律师，代理人",
        "partOfSpeech": "n.",
        "example": "Example sentence for attorney."
    },
    {
        "word": "suspect",
        "phonetic": "/səˈspekt/ /ˈsʌspekt/",
        "definition": "怀疑；嫌疑人",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for suspect."
    },
    {
        "word": "fundamental",
        "phonetic": "/fʌndə'ment(ə)l/",
        "definition": "基础的，基本的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for fundamental."
    },
    {
        "word": "peak",
        "phonetic": "/pi:k/",
        "definition": "顶峰，山峰",
        "partOfSpeech": "n.",
        "example": "Example sentence for peak."
    },
    {
        "word": "identify",
        "phonetic": "/aɪ'dentɪfaɪ/",
        "definition": "确认，识别",
        "partOfSpeech": "v.",
        "example": "Example sentence for identify."
    },
    {
        "word": "simultaneous",
        "phonetic": "/ˌsɪm(ə)l'teɪnɪəs/",
        "definition": "同步的，同时发生的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for simultaneous."
    },
    {
        "word": "fortune",
        "phonetic": "/'f:tʃu:n/",
        "definition": "运气，财富",
        "partOfSpeech": "n.",
        "example": "Example sentence for fortune."
    },
    {
        "word": "prestige",
        "phonetic": "/pre'stiː(d)ʒ/",
        "definition": "声望，威望",
        "partOfSpeech": "n.",
        "example": "Example sentence for prestige."
    },
    {
        "word": "brilliant",
        "phonetic": "/ˈbrɪliənt/",
        "definition": "明亮的；巧妙的；成功的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for brilliant."
    },
    {
        "word": "preserve",
        "phonetic": "/prɪ'zɜ:v/",
        "definition": "维护，保护",
        "partOfSpeech": "v.",
        "example": "Example sentence for preserve."
    },
    {
        "word": "previous",
        "phonetic": "/'pri:vɪəs/",
        "definition": "先前的，以往的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for previous."
    },
    {
        "word": "prevail",
        "phonetic": "/prɪ'veɪl/",
        "definition": "盛行；压倒",
        "partOfSpeech": "v.",
        "example": "Example sentence for prevail."
    },
    {
        "word": "retain",
        "phonetic": "/rɪ'teɪn/",
        "definition": "保留，保持",
        "partOfSpeech": "v.",
        "example": "Example sentence for retain."
    },
    {
        "word": "maintain",
        "phonetic": "/meɪn'teɪn/",
        "definition": "维持，维修；坚持（意见）",
        "partOfSpeech": "v.",
        "example": "Example sentence for maintain."
    },
    {
        "word": "hinder",
        "phonetic": "/'hɪndə/",
        "definition": "妨碍；牵制",
        "partOfSpeech": "v.",
        "example": "Example sentence for hinder."
    },
    {
        "word": "diminish",
        "phonetic": "/dɪ'mɪnɪʃ/",
        "definition": "减少，减弱",
        "partOfSpeech": "v.",
        "example": "Example sentence for diminish."
    },
    {
        "word": "distinct",
        "phonetic": "/dɪ'stɪŋ(k)t/",
        "definition": "清晰的，明显的；有区别的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for distinct."
    },
    {
        "word": "capacity",
        "phonetic": "/kə'pæsɪtɪ/",
        "definition": "能力；容积",
        "partOfSpeech": "n.",
        "example": "Example sentence for capacity."
    },
    {
        "word": "principle",
        "phonetic": "/'prɪnsɪp(ə)l/",
        "definition": "原则，原理",
        "partOfSpeech": "n.",
        "example": "Example sentence for principle."
    },
    {
        "word": "property",
        "phonetic": "/'prɒpətɪ/",
        "definition": "财产；特性",
        "partOfSpeech": "n.",
        "example": "Example sentence for property."
    },
    {
        "word": "beverage",
        "phonetic": "/'bev(ə)rɪdʒ/",
        "definition": "饮料",
        "partOfSpeech": "n.",
        "example": "Example sentence for beverage."
    },
    {
        "word": "journalism",
        "phonetic": "/'dʒɜ:n(ə)lɪz(ə)m/",
        "definition": "新闻工作，新闻报道",
        "partOfSpeech": "n.",
        "example": "Example sentence for journalism."
    },
    {
        "word": "reputation",
        "phonetic": "/repjʊ'teɪʃ(ə)n/",
        "definition": "名声，名誉",
        "partOfSpeech": "n.",
        "example": "Example sentence for reputation."
    },
    {
        "word": "component",
        "phonetic": "/kəm'pəʊnənt/",
        "definition": "成分，部件；构成的，组成的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for component."
    },
    {
        "word": "consistent",
        "phonetic": "/kən'sɪst(ə)nt/",
        "definition": "一致的，持续的，始终如一的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for consistent."
    },
    {
        "word": "illiterate",
        "phonetic": "/ɪ'lɪt(ə)rət/",
        "definition": "文盲的，不识字的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for illiterate."
    },
    {
        "word": "imply",
        "phonetic": "/ɪm'plaɪ/",
        "definition": "暗示，表明",
        "partOfSpeech": "v.",
        "example": "Example sentence for imply."
    },
    {
        "word": "infant",
        "phonetic": "/'ɪnf(ə)nt/",
        "definition": "初期的；婴儿，幼儿",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for infant."
    },
    {
        "word": "inspire",
        "phonetic": "/ɪn'spaɪə/",
        "definition": "鼓励，激发",
        "partOfSpeech": "v.",
        "example": "Example sentence for inspire."
    },
    {
        "word": "insight",
        "phonetic": "/'ɪnsaɪt/",
        "definition": "洞察力；深刻见解",
        "partOfSpeech": "n.",
        "example": "Example sentence for insight."
    },
    {
        "word": "ingredient",
        "phonetic": "/ɪn'griːdɪənt/",
        "definition": "成分；原料",
        "partOfSpeech": "n.",
        "example": "Example sentence for ingredient."
    },
    {
        "word": "intend",
        "phonetic": "/ɪn'tend/",
        "definition": "打算，意指",
        "partOfSpeech": "v.",
        "example": "Example sentence for intend."
    },
    {
        "word": "intensive",
        "phonetic": "/ɪn'tensɪv/",
        "definition": "密集的，集中的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for intensive."
    },
    {
        "word": "intense",
        "phonetic": "/ɪn'tens/",
        "definition": "强烈的；热切的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for intense."
    },
    {
        "word": "intensify",
        "phonetic": "/ɪnˈtensɪfaɪ/",
        "definition": "增强",
        "partOfSpeech": "v.",
        "example": "Example sentence for intensify."
    },
    {
        "word": "insure",
        "phonetic": "/ɪn'ʃɔː/",
        "definition": "为...投保险",
        "partOfSpeech": "v.",
        "example": "Example sentence for insure."
    },
    {
        "word": "slip",
        "phonetic": "/slɪp/",
        "definition": "滑；差错",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for slip."
    },
    {
        "word": "employ",
        "phonetic": "/ɪm'plɒɪ/",
        "definition": "雇用，采用",
        "partOfSpeech": "v.",
        "example": "Example sentence for employ."
    },
    {
        "word": "unemployment",
        "phonetic": "/ʌnɪm'plɒɪm(ə)nt/",
        "definition": "失业",
        "partOfSpeech": "n.",
        "example": "Example sentence for unemployment."
    },
    {
        "word": "graph",
        "phonetic": "/grɑːf/",
        "definition": "图表；曲线图",
        "partOfSpeech": "n.",
        "example": "Example sentence for graph."
    },
    {
        "word": "advent",
        "phonetic": "/'ædvənt/",
        "definition": "到来，出现",
        "partOfSpeech": "n.",
        "example": "Example sentence for advent."
    },
    {
        "word": "necessity",
        "phonetic": "/nɪ'sesɪtɪ/",
        "definition": "必要；必需品",
        "partOfSpeech": "n.",
        "example": "Example sentence for necessity."
    },
    {
        "word": "ideology",
        "phonetic": "/aɪdɪ'ɒlədʒɪ/",
        "definition": "意识形态，思想（体系）",
        "partOfSpeech": "n.",
        "example": "Example sentence for ideology."
    },
    {
        "word": "trail",
        "phonetic": "/treɪl/",
        "definition": "痕迹，踪迹；跟踪",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for trail."
    },
    {
        "word": "levy",
        "phonetic": "/'levɪ/",
        "definition": "征税；税款",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for levy."
    },
    {
        "word": "tolerate",
        "phonetic": "/'tɒləreɪt/",
        "definition": "容忍，忍耐",
        "partOfSpeech": "v.",
        "example": "Example sentence for tolerate."
    },
    {
        "word": "neglect",
        "phonetic": "/nɪ'glekt/",
        "definition": "忽视，忽略",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for neglect."
    },
    {
        "word": "intellectual",
        "phonetic": "/ˌɪntə'lektʃʊəl/",
        "definition": "智力的，才智的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for intellectual."
    },
    {
        "word": "strive",
        "phonetic": "/straɪv/",
        "definition": "努力；争取",
        "partOfSpeech": "v.",
        "example": "Example sentence for strive."
    },
    {
        "word": "incentive",
        "phonetic": "/ɪn'sentɪv/",
        "definition": "激励；动力",
        "partOfSpeech": "n.",
        "example": "Example sentence for incentive."
    },
    {
        "word": "contrary",
        "phonetic": "/'kɒntrərɪ/",
        "definition": "相反的；反面",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for contrary."
    },
    {
        "word": "vision",
        "phonetic": "/'vɪʒ(ə)n/",
        "definition": "视力，视觉",
        "partOfSpeech": "n.",
        "example": "Example sentence for vision."
    },
    {
        "word": "phenomenon",
        "phonetic": "/fɪ'nɒmɪnən/",
        "definition": "现象",
        "partOfSpeech": "n.",
        "example": "Example sentence for phenomenon."
    },
    {
        "word": "emphasis",
        "phonetic": "/'emfəsɪs/",
        "definition": "强调，重视",
        "partOfSpeech": "n.",
        "example": "Example sentence for emphasis."
    },
    {
        "word": "constitute",
        "phonetic": "/'kɒnstɪtjuːt/",
        "definition": "构成，组成",
        "partOfSpeech": "v.",
        "example": "Example sentence for constitute."
    },
    {
        "word": "institution",
        "phonetic": "/ɪnstɪ'tjuːʃ(ə)n/",
        "definition": "机构，建立",
        "partOfSpeech": "n.",
        "example": "Example sentence for institution."
    },
    {
        "word": "generate",
        "phonetic": "/'dʒenəreɪt/",
        "definition": "产生，引起",
        "partOfSpeech": "v.",
        "example": "Example sentence for generate."
    },
    {
        "word": "commit",
        "phonetic": "/kə'mɪt/",
        "definition": "犯（错/罪）；承诺，保证",
        "partOfSpeech": "v.",
        "example": "Example sentence for commit."
    },
    {
        "word": "mislead",
        "phonetic": "/mɪs'liːd/",
        "definition": "误导",
        "partOfSpeech": "v.",
        "example": "Example sentence for mislead."
    },
    {
        "word": "laborious",
        "phonetic": "/ləˈbɔ:riəs/",
        "definition": "费力的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for laborious."
    },
    {
        "word": "collapse",
        "phonetic": "/kə'læps/",
        "definition": "倒塌，崩溃",
        "partOfSpeech": "v.",
        "example": "Example sentence for collapse."
    },
    {
        "word": "comprehensive",
        "phonetic": "/kɒmprɪ'hensɪv/",
        "definition": "全面的，综合性的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for comprehensive."
    },
    {
        "word": "compel",
        "phonetic": "/kəm'pel/",
        "definition": "强迫，迫使",
        "partOfSpeech": "v.",
        "example": "Example sentence for compel."
    },
    {
        "word": "conflict",
        "phonetic": "/'kɒnflɪkt/ /kɒn'flɪkt/",
        "definition": "冲突；冲突",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for conflict."
    },
    {
        "word": "conduct",
        "phonetic": "/kənˈdʌkt/ /ˈkɒndʌkt/",
        "definition": "引导，组织；行为",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for conduct."
    },
    {
        "word": "confine",
        "phonetic": "/kən'faɪn/",
        "definition": "限制，限定",
        "partOfSpeech": "v.",
        "example": "Example sentence for confine."
    },
    {
        "word": "consume",
        "phonetic": "/kən'sjuːm/",
        "definition": "消耗，消费",
        "partOfSpeech": "v.",
        "example": "Example sentence for consume."
    },
    {
        "word": "content",
        "phonetic": "/'kɒntent/ /kən'tent/",
        "definition": "内容；满意的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for content."
    },
    {
        "word": "contact",
        "phonetic": "/'kɒntækt/",
        "definition": "接触，联系",
        "partOfSpeech": "v.",
        "example": "Example sentence for contact."
    },
    {
        "word": "epidemic",
        "phonetic": "/epɪ'demɪk/",
        "definition": "流行病，盛行",
        "partOfSpeech": "n.",
        "example": "Example sentence for epidemic."
    },
    {
        "word": "chronic",
        "phonetic": "/'krɒnɪk/",
        "definition": "长期的，慢性的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for chronic."
    },
    {
        "word": "dynamic",
        "phonetic": "/daɪ'næmɪk/",
        "definition": "充满活力的，动态的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for dynamic."
    },
    {
        "word": "domestic",
        "phonetic": "/də'mestɪk/",
        "definition": "本国的，家用的，驯养的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for domestic."
    },
    {
        "word": "controversy",
        "phonetic": "/'kɒntrəvɜːsɪ/",
        "definition": "争议",
        "partOfSpeech": "n.",
        "example": "Example sentence for controversy."
    },
    {
        "word": "strategy",
        "phonetic": "/'strætɪdʒɪ/",
        "definition": "策略",
        "partOfSpeech": "n.",
        "example": "Example sentence for strategy."
    },
    {
        "word": "scale",
        "phonetic": "/skeɪl/",
        "definition": "规模，程度，等级",
        "partOfSpeech": "n.",
        "example": "Example sentence for scale."
    },
    {
        "word": "alien",
        "phonetic": "/'eɪlɪən/",
        "definition": "陌生的，国外的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for alien."
    },
    {
        "word": "secure",
        "phonetic": "/sɪ'kjʊə/",
        "definition": "安全的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for secure."
    },
    {
        "word": "fancy",
        "phonetic": "/'fænsɪ/",
        "definition": "想做；精致的，绚丽的",
        "partOfSpeech": "v./adj.",
        "example": "Example sentence for fancy."
    },
    {
        "word": "pose",
        "phonetic": "/pəʊz/",
        "definition": "造成，引起；姿势",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for pose."
    },
    {
        "word": "expose",
        "phonetic": "/ɪk'spəʊz/",
        "definition": "暴露",
        "partOfSpeech": "v.",
        "example": "Example sentence for expose."
    },
    {
        "word": "impose",
        "phonetic": "/ɪm'pəʊz/",
        "definition": "把...强加于",
        "partOfSpeech": "v.",
        "example": "Example sentence for impose."
    },
    {
        "word": "exotic",
        "phonetic": "/ɪg'zɒtɪk/",
        "definition": "外来的，异国情调的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for exotic."
    },
    {
        "word": "moderate",
        "phonetic": "/'mɒd(ə)rət/",
        "definition": "适度的；缓和",
        "partOfSpeech": "adj./v.",
        "example": "Example sentence for moderate."
    },
    {
        "word": "modify",
        "phonetic": "/'mɒdɪfaɪ/",
        "definition": "修改，调整",
        "partOfSpeech": "v.",
        "example": "Example sentence for modify."
    },
    {
        "word": "severe",
        "phonetic": "/sɪ'vɪə/",
        "definition": "严重的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for severe."
    },
    {
        "word": "prime",
        "phonetic": "/praɪm/",
        "definition": "主要的，首要的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for prime."
    },
    {
        "word": "decent",
        "phonetic": "/'diːs(ə)nt/",
        "definition": "得体的，像样的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for decent."
    },
    {
        "word": "robust",
        "phonetic": "/rə(ʊ)'bʌst/",
        "definition": "强健的，结实的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for robust."
    },
    {
        "word": "trigger",
        "phonetic": "/'trɪgə/",
        "definition": "扳机；触发，引起",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for trigger."
    },
    {
        "word": "individual",
        "phonetic": "/ɪndɪ'vɪdjʊ(ə)l/",
        "definition": "个人的，独特的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for individual."
    },
    {
        "word": "medium",
        "phonetic": "/'miːdɪəm/",
        "definition": "中等的；媒介，方法",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for medium."
    },
    {
        "word": "medical",
        "phonetic": "/'medɪk(ə)l/",
        "definition": "医疗的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for medical."
    },
    {
        "word": "transition",
        "phonetic": "/træn'zɪʃ(ə)n/",
        "definition": "过渡，转变",
        "partOfSpeech": "n.",
        "example": "Example sentence for transition."
    },
    {
        "word": "recession",
        "phonetic": "/rɪ'seʃ(ə)n/",
        "definition": "退后；经济衰退",
        "partOfSpeech": "n.",
        "example": "Example sentence for recession."
    },
    {
        "word": "nutrition",
        "phonetic": "/njʊ'trɪʃ(ə)n/",
        "definition": "营养",
        "partOfSpeech": "n.",
        "example": "Example sentence for nutrition."
    },
    {
        "word": "tuition",
        "phonetic": "/tjuː'ɪʃ(ə)n/",
        "definition": "学费；指导，讲授",
        "partOfSpeech": "n.",
        "example": "Example sentence for tuition."
    },
    {
        "word": "initial",
        "phonetic": "/iˈniʃəl/",
        "definition": "最初的，开始的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for initial."
    },
    {
        "word": "artificial",
        "phonetic": "/ɑːtɪ'fɪʃ(ə)l/",
        "definition": "人工的，人造的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for artificial."
    },
    {
        "word": "crucial",
        "phonetic": "/'kruːʃ(ə)l/",
        "definition": "关键性的，至关重要的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for crucial."
    },
    {
        "word": "potential",
        "phonetic": "/pə(ʊ)'tenʃ(ə)l/",
        "definition": "潜在的，可能的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for potential."
    },
    {
        "word": "represent",
        "phonetic": "/reprɪ'zent/",
        "definition": "展现，代表",
        "partOfSpeech": "v.",
        "example": "Example sentence for represent."
    },
    {
        "word": "regardless",
        "phonetic": "/rɪ'gɑːdlɪs/",
        "definition": "不管，不顾",
        "partOfSpeech": "adv.",
        "example": "Example sentence for regardless."
    },
    {
        "word": "reproduce",
        "phonetic": "/riːprə'djuːs/",
        "definition": "复印，繁殖",
        "partOfSpeech": "v.",
        "example": "Example sentence for reproduce."
    },
    {
        "word": "commend",
        "phonetic": "/kəˈmend/",
        "definition": "赞扬；表扬",
        "partOfSpeech": "v.",
        "example": "Example sentence for commend."
    },
    {
        "word": "recommend",
        "phonetic": "/rekə'mend/",
        "definition": "推荐，介绍",
        "partOfSpeech": "v.",
        "example": "Example sentence for recommend."
    },
    {
        "word": "respond",
        "phonetic": "/rɪ'spɒnd/",
        "definition": "回复，作出反应",
        "partOfSpeech": "v.",
        "example": "Example sentence for respond."
    },
    {
        "word": "revenue",
        "phonetic": "/'revənjuː/",
        "definition": "收益，收入",
        "partOfSpeech": "n.",
        "example": "Example sentence for revenue."
    },
    {
        "word": "recall",
        "phonetic": "/rɪ'kɔːl/",
        "definition": "回忆起，记起",
        "partOfSpeech": "v.",
        "example": "Example sentence for recall."
    },
    {
        "word": "retrieve",
        "phonetic": "/rɪ'triːv/",
        "definition": "取回，找回",
        "partOfSpeech": "v.",
        "example": "Example sentence for retrieve."
    },
    {
        "word": "replace",
        "phonetic": "/rɪ'pleɪs/",
        "definition": "代替，取代",
        "partOfSpeech": "v.",
        "example": "Example sentence for replace."
    },
    {
        "word": "recruit",
        "phonetic": "/rɪ'kruːt/",
        "definition": "招聘，征募（新兵）",
        "partOfSpeech": "v.",
        "example": "Example sentence for recruit."
    },
    {
        "word": "release",
        "phonetic": "/rɪ'liːs/",
        "definition": "释放，发泄；发布",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for release."
    },
    {
        "word": "resist",
        "phonetic": "/rɪ'zɪst/",
        "definition": "反对，抵制",
        "partOfSpeech": "v.",
        "example": "Example sentence for resist."
    },
    {
        "word": "retail",
        "phonetic": "/'riːteɪl/",
        "definition": "零售",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for retail."
    },
    {
        "word": "mortgage",
        "phonetic": "/'mɔːgɪdʒ/",
        "definition": "抵押",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for mortgage."
    },
    {
        "word": "sample",
        "phonetic": "/'sɑːmp(ə)l/",
        "definition": "样本",
        "partOfSpeech": "n.",
        "example": "Example sentence for sample."
    },
    {
        "word": "predator",
        "phonetic": "/'predətə/",
        "definition": "捕食性动物；掠夺者",
        "partOfSpeech": "n.",
        "example": "Example sentence for predator."
    },
    {
        "word": "prior",
        "phonetic": "/'praɪə/",
        "definition": "先前的，优先的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for prior."
    },
    {
        "word": "client",
        "phonetic": "/'klaɪənt/",
        "definition": "客户，委托人",
        "partOfSpeech": "n.",
        "example": "Example sentence for client."
    },
    {
        "word": "particular",
        "phonetic": "/pə'tɪkjʊlə/",
        "definition": "特别的，挑剔的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for particular."
    },
    {
        "word": "establish",
        "phonetic": "/ɪ'stæblɪʃ/",
        "definition": "建立，确定",
        "partOfSpeech": "v.",
        "example": "Example sentence for establish."
    },
    {
        "word": "status",
        "phonetic": "/'steɪtəs/",
        "definition": "地位，状况",
        "partOfSpeech": "n.",
        "example": "Example sentence for status."
    },
    {
        "word": "estate",
        "phonetic": "/ɪ'steɪt/",
        "definition": "地产",
        "partOfSpeech": "n.",
        "example": "Example sentence for estate."
    },
    {
        "word": "sceptical",
        "phonetic": "/'skeptikəl/",
        "definition": "怀疑的（同skeptical）",
        "partOfSpeech": "adj.",
        "example": "Example sentence for sceptical."
    },
    {
        "word": "subtle",
        "phonetic": "/'sʌt(ə)l/",
        "definition": "微妙的，细微的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for subtle."
    },
    {
        "word": "substitute",
        "phonetic": "/'sʌbstɪtjuːt/",
        "definition": "代替物；代替，取代",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for substitute."
    },
    {
        "word": "sufficient",
        "phonetic": "/sə'fɪʃ(ə)nt/",
        "definition": "充足的，足够的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for sufficient."
    },
    {
        "word": "supplement",
        "phonetic": "/ˈsʌplɪmənt/",
        "definition": "增刊，补充；补充",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for supplement."
    },
    {
        "word": "eliminate",
        "phonetic": "/ɪ'lɪmɪneɪt/",
        "definition": "淘汰，消除",
        "partOfSpeech": "v.",
        "example": "Example sentence for eliminate."
    },
    {
        "word": "elite",
        "phonetic": "/eɪ'liːt/",
        "definition": "精英",
        "partOfSpeech": "n.",
        "example": "Example sentence for elite."
    },
    {
        "word": "emerge",
        "phonetic": "/ɪ'mɜːdʒ/",
        "definition": "出现，显现",
        "partOfSpeech": "v.",
        "example": "Example sentence for emerge."
    },
    {
        "word": "enormous",
        "phonetic": "/ɪ'nɔːməs/",
        "definition": "巨大的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for enormous."
    },
    {
        "word": "evolve",
        "phonetic": "/ɪ'vɒlv/",
        "definition": "进化；逐渐发展",
        "partOfSpeech": "v.",
        "example": "Example sentence for evolve."
    },
    {
        "word": "efficient",
        "phonetic": "/ɪ'fɪʃ(ə)nt/",
        "definition": "有效率的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for efficient."
    },
    {
        "word": "exploit",
        "phonetic": "/ɪk'splɒɪt/",
        "definition": "开发，利用，剥削",
        "partOfSpeech": "v.",
        "example": "Example sentence for exploit."
    },
    {
        "word": "extract",
        "phonetic": "/ɪkˈstrækt/ /ˈekstrækt/",
        "definition": "提取，摘录；摘录，提取物",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for extract."
    },
    {
        "word": "extend",
        "phonetic": "/ɪk'stend/",
        "definition": "延伸，扩大",
        "partOfSpeech": "v.",
        "example": "Example sentence for extend."
    },
    {
        "word": "extent",
        "phonetic": "/ɪk'stent/",
        "definition": "程度，范围",
        "partOfSpeech": "n.",
        "example": "Example sentence for extent."
    },
    {
        "word": "cumulative",
        "phonetic": "/'kjuːmjʊlətɪv/",
        "definition": "累积的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for cumulative."
    },
    {
        "word": "momentum",
        "phonetic": "/mə'mentəm/",
        "definition": "动力，势头",
        "partOfSpeech": "n.",
        "example": "Example sentence for momentum."
    },
    {
        "word": "curriculum",
        "phonetic": "/kʌ'rɪkjʊləm/",
        "definition": "课程",
        "partOfSpeech": "n.",
        "example": "Example sentence for curriculum."
    },
    {
        "word": "census",
        "phonetic": "/'sensəs/",
        "definition": "（官方的）统计；人口普查",
        "partOfSpeech": "n.",
        "example": "Example sentence for census."
    },
    {
        "word": "stage",
        "phonetic": "/steɪdʒ/",
        "definition": "阶段；舞台",
        "partOfSpeech": "n.",
        "example": "Example sentence for stage."
    },
    {
        "word": "sector",
        "phonetic": "/'sektə/",
        "definition": "部门；领域",
        "partOfSpeech": "n.",
        "example": "Example sentence for sector."
    },
    {
        "word": "typical",
        "phonetic": "/'tɪpɪk(ə)l/",
        "definition": "典型的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for typical."
    },
    {
        "word": "exhibit",
        "phonetic": "/ɪg'zɪbɪt/",
        "definition": "展出；表现",
        "partOfSpeech": "v.",
        "example": "Example sentence for exhibit."
    },
    {
        "word": "forum",
        "phonetic": "/'fɔːrəm/",
        "definition": "论坛",
        "partOfSpeech": "n.",
        "example": "Example sentence for forum."
    },
    {
        "word": "signal",
        "phonetic": "/'sɪgn(ə)l/",
        "definition": "信号；预示",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for signal."
    },
    {
        "word": "indigenous",
        "phonetic": "/ɪn'dɪdʒɪnəs/",
        "definition": "土生土长的，本地的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for indigenous."
    },
    {
        "word": "various",
        "phonetic": "/'veərɪəs/",
        "definition": "各种各样的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for various."
    },
    {
        "word": "routine",
        "phonetic": "/ruː'tiːn/",
        "definition": "常规的，例行的；常规",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for routine."
    },
    {
        "word": "fiscal",
        "phonetic": "/'fɪsk(ə)l/",
        "definition": "财政的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for fiscal."
    },
    {
        "word": "legal",
        "phonetic": "/'liːg(ə)l/",
        "definition": "法律的，合法的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for legal."
    },
    {
        "word": "moral",
        "phonetic": "/'mɒr(ə)l/",
        "definition": "道德的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for moral."
    },
    {
        "word": "rural",
        "phonetic": "/'rʊər(ə)l/",
        "definition": "乡村的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for rural."
    },
    {
        "word": "vital",
        "phonetic": "/'vaɪt(ə)l/",
        "definition": "至关重要的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for vital."
    },
    {
        "word": "platform",
        "phonetic": "/'plætfɔːm/",
        "definition": "平台",
        "partOfSpeech": "n.",
        "example": "Example sentence for platform."
    },
    {
        "word": "standpoint",
        "phonetic": "/'stæn(d)pɒɪnt/",
        "definition": "角度，观点",
        "partOfSpeech": "n.",
        "example": "Example sentence for standpoint."
    },
    {
        "word": "underestimate",
        "phonetic": "/ʌndər'estɪmeɪt/",
        "definition": "低估，轻视",
        "partOfSpeech": "v.",
        "example": "Example sentence for underestimate."
    },
    {
        "word": "undermine",
        "phonetic": "/ʌndə'maɪn/",
        "definition": "削弱，损害",
        "partOfSpeech": "v.",
        "example": "Example sentence for undermine."
    },
    {
        "word": "widespread",
        "phonetic": "/'waɪdspred/",
        "definition": "普遍的，广泛的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for widespread."
    },
    {
        "word": "workforce",
        "phonetic": "/'wə:kfɔ:s/",
        "definition": "劳动力，全体员工",
        "partOfSpeech": "n.",
        "example": "Example sentence for workforce."
    },
    {
        "word": "breakthrough",
        "phonetic": "/'breɪkθruː/",
        "definition": "突破",
        "partOfSpeech": "n.",
        "example": "Example sentence for breakthrough."
    },
    {
        "word": "feedback",
        "phonetic": "/'fi:dbæk/",
        "definition": "反馈",
        "partOfSpeech": "n.",
        "example": "Example sentence for feedback."
    },
    {
        "word": "highlight",
        "phonetic": "/'haɪlaɪt/",
        "definition": "强调，突出",
        "partOfSpeech": "v.",
        "example": "Example sentence for highlight."
    },
    {
        "word": "household",
        "phonetic": "/'haʊshəʊld/",
        "definition": "家务的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for household."
    },
    {
        "word": "counterpart",
        "phonetic": "/'kaʊntəpɑːt/",
        "definition": "相对应的人或事",
        "partOfSpeech": "n.",
        "example": "Example sentence for counterpart."
    },
    {
        "word": "outdated",
        "phonetic": "/aʊt'deɪtɪd/",
        "definition": "过时的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for outdated."
    },
    {
        "word": "overall",
        "phonetic": "/'əʊvərɔːl/",
        "definition": "全面的；工作服",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for overall."
    },
    {
        "word": "landscape",
        "phonetic": "/'læn(d)skeɪp/",
        "definition": "风景，景色",
        "partOfSpeech": "n.",
        "example": "Example sentence for landscape."
    },
    {
        "word": "livestock",
        "phonetic": "/'laɪvstɒk/",
        "definition": "牲口；牧畜",
        "partOfSpeech": "n.",
        "example": "Example sentence for livestock."
    },
    {
        "word": "habitat",
        "phonetic": "/'hæbɪtæt/",
        "definition": "栖息地",
        "partOfSpeech": "n.",
        "example": "Example sentence for habitat."
    },
    {
        "word": "manage",
        "phonetic": "/'mænɪdʒ/",
        "definition": "完成，管理",
        "partOfSpeech": "v.",
        "example": "Example sentence for manage."
    },
    {
        "word": "guarantee",
        "phonetic": "/gær(ə)n'tiː/",
        "definition": "保证",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for guarantee."
    },
    {
        "word": "blame",
        "phonetic": "/bleɪm/",
        "definition": "责怪，把...归咎于；责备",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for blame."
    },
    {
        "word": "boost",
        "phonetic": "/bu:st/",
        "definition": "提高，增强",
        "partOfSpeech": "v.",
        "example": "Example sentence for boost."
    },
    {
        "word": "bridge",
        "phonetic": "/brɪdʒ/",
        "definition": "消除（分歧）；桥梁",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for bridge."
    },
    {
        "word": "cater",
        "phonetic": "/'keɪtə/",
        "definition": "满足...的需要，迎合",
        "partOfSpeech": "v.",
        "example": "Example sentence for cater."
    },
    {
        "word": "channel",
        "phonetic": "/'tʃæn(ə)l/",
        "definition": "渠道，途径；输送",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for channel."
    },
    {
        "word": "chief",
        "phonetic": "/tʃiːf/",
        "definition": "主要的，首要的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for chief."
    },
    {
        "word": "element",
        "phonetic": "/'elɪm(ə)nt/",
        "definition": "元素，成分",
        "partOfSpeech": "n.",
        "example": "Example sentence for element."
    },
    {
        "word": "elementary",
        "phonetic": "/elɪ'ment(ə)rɪ/",
        "definition": "基础的；初级的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for elementary."
    },
    {
        "word": "frame",
        "phonetic": "/freɪm/",
        "definition": "框架，架构；身材",
        "partOfSpeech": "n.",
        "example": "Example sentence for frame."
    },
    {
        "word": "fake",
        "phonetic": "/feɪk/",
        "definition": "伪造的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for fake."
    },
    {
        "word": "rank",
        "phonetic": "/ræŋk/",
        "definition": "级别；把...分等级",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for rank."
    },
    {
        "word": "tackle",
        "phonetic": "/'tæk(ə)l/",
        "definition": "处理，解决",
        "partOfSpeech": "v.",
        "example": "Example sentence for tackle."
    },
    {
        "word": "curb",
        "phonetic": "/kɜːb/",
        "definition": "控制，抑制",
        "partOfSpeech": "v.",
        "example": "Example sentence for curb."
    },
    {
        "word": "gadget",
        "phonetic": "/'gædʒɪt/",
        "definition": "小玩意，小器具",
        "partOfSpeech": "n.",
        "example": "Example sentence for gadget."
    },
    {
        "word": "grant",
        "phonetic": "/ɡrɑ:nt/",
        "definition": "补助金；准予",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for grant."
    },
    {
        "word": "harsh",
        "phonetic": "/hɑːʃ/",
        "definition": "残酷的，严厉的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for harsh."
    },
    {
        "word": "item",
        "phonetic": "/'aɪtəm/",
        "definition": "物品，项目",
        "partOfSpeech": "n.",
        "example": "Example sentence for item."
    },
    {
        "word": "rush",
        "phonetic": "/rʌʃ/",
        "definition": "仓促行事，急着做；匆忙",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for rush."
    },
    {
        "word": "plunge",
        "phonetic": "/plʌn(d)ʒ/",
        "definition": "骤降，暴跌；突然下落",
        "partOfSpeech": "v.",
        "example": "Example sentence for plunge."
    },
    {
        "word": "fraud",
        "phonetic": "/frɔːd/",
        "definition": "诈骗，骗子",
        "partOfSpeech": "n.",
        "example": "Example sentence for fraud."
    },
    {
        "word": "screen",
        "phonetic": "/skriːn/",
        "definition": "屏幕；筛检，保护",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for screen."
    },
    {
        "word": "struggle",
        "phonetic": "/'strʌg(ə)l/",
        "definition": "努力，挣扎",
        "partOfSpeech": "v.",
        "example": "Example sentence for struggle."
    },
    {
        "word": "switch",
        "phonetic": "/swɪtʃ/",
        "definition": "转换，转变；开关",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for switch."
    },
    {
        "word": "tap",
        "phonetic": "/tæp/",
        "definition": "水龙头；利用，开发",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for tap."
    },
    {
        "word": "toll",
        "phonetic": "/təʊl/",
        "definition": "伤亡人数，通行费",
        "partOfSpeech": "n.",
        "example": "Example sentence for toll."
    },
    {
        "word": "trend",
        "phonetic": "/trend/",
        "definition": "趋势",
        "partOfSpeech": "n.",
        "example": "Example sentence for trend."
    },
    {
        "word": "yield",
        "phonetic": "/jiːld/",
        "definition": "产量；出产；屈服",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for yield."
    },
    {
        "word": "due",
        "phonetic": "/djuː/",
        "definition": "由于；预计的；到期的；适当的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for due."
    },
    {
        "word": "keen",
        "phonetic": "/kiːn/",
        "definition": "热衷的，着迷的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for keen."
    },
    {
        "word": "label",
        "phonetic": "/'leɪb(ə)l/",
        "definition": "标签；贴标签于...",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for label."
    },
    {
        "word": "ladder",
        "phonetic": "/'lædə/",
        "definition": "梯子",
        "partOfSpeech": "n.",
        "example": "Example sentence for ladder."
    },
    {
        "word": "lean",
        "phonetic": "/liːn/",
        "definition": "倚靠；清瘦的",
        "partOfSpeech": "v./adj.",
        "example": "Example sentence for lean."
    },
    {
        "word": "odd",
        "phonetic": "/ɒd/",
        "definition": "奇怪的；单数的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for odd."
    },
    {
        "word": "odds",
        "phonetic": "/ɒdz/",
        "definition": "概率（at odds with 与...有冲突）",
        "partOfSpeech": "n.",
        "example": "Example sentence for odds."
    },
    {
        "word": "outcome",
        "phonetic": "/'aʊtkʌm/",
        "definition": "结果",
        "partOfSpeech": "n.",
        "example": "Example sentence for outcome."
    },
    {
        "word": "block",
        "phonetic": "/blɔk/",
        "definition": "阻碍，障碍；街区；阻碍",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for block."
    },
    {
        "word": "bound",
        "phonetic": "/baʊnd/",
        "definition": "一定会，受约束（必须做某事）",
        "partOfSpeech": "adj.",
        "example": "Example sentence for bound."
    },
    {
        "word": "bulk",
        "phonetic": "/bʌlk/",
        "definition": "大部分；体积，大量",
        "partOfSpeech": "n.",
        "example": "Example sentence for bulk."
    },
    {
        "word": "ceiling",
        "phonetic": "/'siːlɪŋ/",
        "definition": "天花板；最高限度",
        "partOfSpeech": "n.",
        "example": "Example sentence for ceiling."
    },
    {
        "word": "click",
        "phonetic": "/klɪk/",
        "definition": "点击；使发出咔嗒声；单击；咔嗒声",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for click."
    },
    {
        "word": "innovate",
        "phonetic": "/'ɪnəveɪt/",
        "definition": "创新",
        "partOfSpeech": "v.",
        "example": "Example sentence for innovate."
    },
    {
        "word": "renovate",
        "phonetic": "/'renəveɪt/",
        "definition": "翻新，修复",
        "partOfSpeech": "v.",
        "example": "Example sentence for renovate."
    },
    {
        "word": "triple",
        "phonetic": "/'trɪp(ə)l/",
        "definition": "三倍的；使增至三倍",
        "partOfSpeech": "adj./v.",
        "example": "Example sentence for triple."
    },
    {
        "word": "trivial",
        "phonetic": "/'trɪvɪəl/",
        "definition": "琐碎的，微不足道的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for trivial."
    },
    {
        "word": "scope",
        "phonetic": "/skəʊp/",
        "definition": "范围，能力",
        "partOfSpeech": "n.",
        "example": "Example sentence for scope."
    },
    {
        "word": "negotiate",
        "phonetic": "/nɪ'gəʊʃɪeɪt/",
        "definition": "协商，谈判",
        "partOfSpeech": "v.",
        "example": "Example sentence for negotiate."
    },
    {
        "word": "negligent",
        "phonetic": "/'neɡlɪdʒənt/",
        "definition": "失职的，疏忽的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for negligent."
    },
    {
        "word": "domain",
        "phonetic": "/də(ʊ)'meɪn/",
        "definition": "领域，范围",
        "partOfSpeech": "n.",
        "example": "Example sentence for domain."
    },
    {
        "word": "multiple",
        "phonetic": "/'mʌltɪp(ə)l/",
        "definition": "多种多样的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for multiple."
    },
    {
        "word": "render",
        "phonetic": "/'rendə/",
        "definition": "使成为；提供",
        "partOfSpeech": "v.",
        "example": "Example sentence for render."
    },
    {
        "word": "biography",
        "phonetic": "/baɪ'ɒgrəfɪ/",
        "definition": "传记",
        "partOfSpeech": "n.",
        "example": "Example sentence for biography."
    },
    {
        "word": "indulge",
        "phonetic": "/ɪn'dʌldʒ/",
        "definition": "沉迷",
        "partOfSpeech": "v.",
        "example": "Example sentence for indulge."
    },
    {
        "word": "embody",
        "phonetic": "/ɪm'bɒdɪ/",
        "definition": "体现",
        "partOfSpeech": "v.",
        "example": "Example sentence for embody."
    },
    {
        "word": "enlist",
        "phonetic": "/ɪn'lɪst/",
        "definition": "使入伍；征募",
        "partOfSpeech": "v.",
        "example": "Example sentence for enlist."
    },
    {
        "word": "endeavor",
        "phonetic": "/in'devə/",
        "definition": "努力，尝试",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for endeavor."
    },
    {
        "word": "intervene",
        "phonetic": "/ɪntə'viːn/",
        "definition": "干预",
        "partOfSpeech": "v.",
        "example": "Example sentence for intervene."
    },
    {
        "word": "empirical",
        "phonetic": "/em'pɪrɪk(ə)l/",
        "definition": "以实验（或经验）为依据的，经验主义的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for empirical."
    },
    {
        "word": "accountable",
        "phonetic": "/ə'kaʊntəb(ə)l/",
        "definition": "负有责任的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for accountable."
    },
    {
        "word": "inevitable",
        "phonetic": "/ɪn'evɪtəb(ə)l/",
        "definition": "不可避免的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for inevitable."
    },
    {
        "word": "viable",
        "phonetic": "/'vaiəbl/",
        "definition": "可行的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for viable."
    },
    {
        "word": "indispensable",
        "phonetic": "/ɪndɪ'spensəb(ə)l/",
        "definition": "必不可少的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for indispensable."
    },
    {
        "word": "considerable",
        "phonetic": "/kən'sɪd(ə)rəb(ə)l/",
        "definition": "相当大的，相当多的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for considerable."
    },
    {
        "word": "feasible",
        "phonetic": "/'fiːzɪb(ə)l/",
        "definition": "可行的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for feasible."
    },
    {
        "word": "credible",
        "phonetic": "/'kredɪb(ə)l/",
        "definition": "可行的，可靠的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for credible."
    },
    {
        "word": "tangible",
        "phonetic": "/'tæn(d)ʒɪb(ə)l/",
        "definition": "有形的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for tangible."
    },
    {
        "word": "compatible",
        "phonetic": "/kəm'pætɪb(ə)l/",
        "definition": "兼容的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for compatible."
    },
    {
        "word": "eligible",
        "phonetic": "/'elɪdʒɪb(ə)l/",
        "definition": "合格的，有资格的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for eligible."
    },
    {
        "word": "ignite",
        "phonetic": "/ɪg'naɪt/",
        "definition": "点燃，激起",
        "partOfSpeech": "v.",
        "example": "Example sentence for ignite."
    },
    {
        "word": "filter",
        "phonetic": "/'fɪltə/",
        "definition": "过滤；过滤器",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for filter."
    },
    {
        "word": "linger",
        "phonetic": "/'lɪŋgə/",
        "definition": "继续留存；逗留",
        "partOfSpeech": "v.",
        "example": "Example sentence for linger."
    },
    {
        "word": "ponder",
        "phonetic": "/'pɒndə/",
        "definition": "仔细思考",
        "partOfSpeech": "v.",
        "example": "Example sentence for ponder."
    },
    {
        "word": "proceed",
        "phonetic": "/prə'siːd/",
        "definition": "继续；前进",
        "partOfSpeech": "v.",
        "example": "Example sentence for proceed."
    },
    {
        "word": "precede",
        "phonetic": "/prɪ'siːd/",
        "definition": "领先，在...之前",
        "partOfSpeech": "v.",
        "example": "Example sentence for precede."
    },
    {
        "word": "profound",
        "phonetic": "/prə'faʊnd/",
        "definition": "深远的，深奥的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for profound."
    },
    {
        "word": "propose",
        "phonetic": "/prə'pəʊz/",
        "definition": "建议，提出",
        "partOfSpeech": "v.",
        "example": "Example sentence for propose."
    },
    {
        "word": "postpone",
        "phonetic": "/pəʊs(t)'pəʊn/",
        "definition": "推迟，延期",
        "partOfSpeech": "v.",
        "example": "Example sentence for postpone."
    },
    {
        "word": "reckless",
        "phonetic": "/'reklɪs/",
        "definition": "鲁莽的，不计后果的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for reckless."
    },
    {
        "word": "elaborate",
        "phonetic": "/ɪ'læb(ə)rət/",
        "definition": "精心制作的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for elaborate."
    },
    {
        "word": "collaborate",
        "phonetic": "/kə'læbəreɪt/",
        "definition": "合作",
        "partOfSpeech": "v.",
        "example": "Example sentence for collaborate."
    },
    {
        "word": "monopoly",
        "phonetic": "/mə'nɒp(ə)lɪ/",
        "definition": "垄断",
        "partOfSpeech": "n.",
        "example": "Example sentence for monopoly."
    },
    {
        "word": "triumph",
        "phonetic": "/'traɪʌmf/",
        "definition": "成功，胜利；战胜",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for triumph."
    },
    {
        "word": "conserve",
        "phonetic": "/kən'sɜːv/",
        "definition": "保存，保护",
        "partOfSpeech": "v.",
        "example": "Example sentence for conserve."
    },
    {
        "word": "conservative",
        "phonetic": "/kənˈsə:vətiv/",
        "definition": "保守的，守旧的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for conservative."
    },
    {
        "word": "consensus",
        "phonetic": "/kən'sensəs/",
        "definition": "共识，一致的意见",
        "partOfSpeech": "n.",
        "example": "Example sentence for consensus."
    },
    {
        "word": "consent",
        "phonetic": "/kən'sent/",
        "definition": "同意",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for consent."
    },
    {
        "word": "surveillance",
        "phonetic": "/sə'veɪl(ə)ns/",
        "definition": "监视",
        "partOfSpeech": "n.",
        "example": "Example sentence for surveillance."
    },
    {
        "word": "surpass",
        "phonetic": "/sə'pɑːs/",
        "definition": "超过",
        "partOfSpeech": "v.",
        "example": "Example sentence for surpass."
    },
    {
        "word": "overhaul",
        "phonetic": "/əʊvə'hɔːl/",
        "definition": "彻底检修",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for overhaul."
    },
    {
        "word": "overwhelm",
        "phonetic": "/əʊvə'welm/",
        "definition": "压倒；征服",
        "partOfSpeech": "v.",
        "example": "Example sentence for overwhelm."
    },
    {
        "word": "overcome",
        "phonetic": "/əʊvə'kʌm/",
        "definition": "克服，解决",
        "partOfSpeech": "v.",
        "example": "Example sentence for overcome."
    },
    {
        "word": "remedy",
        "phonetic": "/'remɪdɪ/",
        "definition": "解决方法，疗法",
        "partOfSpeech": "n.",
        "example": "Example sentence for remedy."
    },
    {
        "word": "testimony",
        "phonetic": "/'testɪmənɪ/",
        "definition": "证明，证词",
        "partOfSpeech": "n.",
        "example": "Example sentence for testimony."
    },
    {
        "word": "alleviate",
        "phonetic": "/ə'liːvɪeɪt/",
        "definition": "减轻，缓解",
        "partOfSpeech": "v.",
        "example": "Example sentence for alleviate."
    },
    {
        "word": "relieve",
        "phonetic": "/rɪ'liːv/",
        "definition": "减轻，缓解",
        "partOfSpeech": "v.",
        "example": "Example sentence for relieve."
    },
    {
        "word": "rectify",
        "phonetic": "/'rektɪfaɪ/",
        "definition": "纠正，改正",
        "partOfSpeech": "v.",
        "example": "Example sentence for rectify."
    },
    {
        "word": "certify",
        "phonetic": "/'sɜːtɪfaɪ/",
        "definition": "证实，证明",
        "partOfSpeech": "v.",
        "example": "Example sentence for certify."
    },
    {
        "word": "verify",
        "phonetic": "/'verɪfaɪ/",
        "definition": "核实，证明",
        "partOfSpeech": "v.",
        "example": "Example sentence for verify."
    },
    {
        "word": "contemporary",
        "phonetic": "/kən'temp(ə)r(ər)ɪ/",
        "definition": "当代的，同时代的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for contemporary."
    },
    {
        "word": "legitimate",
        "phonetic": "/lɪ'dʒɪtɪmət/",
        "definition": "合法的，正当合理的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for legitimate."
    },
    {
        "word": "intimate",
        "phonetic": "/'ɪntɪmət/",
        "definition": "亲密的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for intimate."
    },
    {
        "word": "anticipate",
        "phonetic": "/æn'tɪsɪpeɪt/",
        "definition": "预料，预见",
        "partOfSpeech": "v.",
        "example": "Example sentence for anticipate."
    },
    {
        "word": "cooperate",
        "phonetic": "/kəuˈɔpəreit/",
        "definition": "合作",
        "partOfSpeech": "v.",
        "example": "Example sentence for cooperate."
    },
    {
        "word": "cultivate",
        "phonetic": "/'kʌltɪveɪt/",
        "definition": "培养；耕种",
        "partOfSpeech": "v.",
        "example": "Example sentence for cultivate."
    },
    {
        "word": "deteriorate",
        "phonetic": "/dɪ'tɪərɪəreɪt/",
        "definition": "恶化，变化",
        "partOfSpeech": "v.",
        "example": "Example sentence for deteriorate."
    },
    {
        "word": "insulate",
        "phonetic": "/'ɪnsjʊleɪt/",
        "definition": "使隔音，使绝缘；隔离",
        "partOfSpeech": "v.",
        "example": "Example sentence for insulate."
    },
    {
        "word": "isolate",
        "phonetic": "/'aɪsəleɪt/",
        "definition": "隔离，孤立",
        "partOfSpeech": "v.",
        "example": "Example sentence for isolate."
    },
    {
        "word": "simulate",
        "phonetic": "/'sɪmjʊleɪt/",
        "definition": "模拟，模仿",
        "partOfSpeech": "v.",
        "example": "Example sentence for simulate."
    },
    {
        "word": "evaporate",
        "phonetic": "/ɪ'væpəreɪt/",
        "definition": "使蒸发，消失",
        "partOfSpeech": "v.",
        "example": "Example sentence for evaporate."
    },
    {
        "word": "versatile",
        "phonetic": "/'vɜːsətaɪl/",
        "definition": "多才多艺的，多功能的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for versatile."
    },
    {
        "word": "anniversary",
        "phonetic": "/ænɪ'vɜːs(ə)rɪ/",
        "definition": "周年纪念日",
        "partOfSpeech": "n.",
        "example": "Example sentence for anniversary."
    },
    {
        "word": "headquarters",
        "phonetic": "/hed'kwɔːtəz/",
        "definition": "总部",
        "partOfSpeech": "n.(pl.)",
        "example": "Example sentence for headquarters."
    },
    {
        "word": "withdraw",
        "phonetic": "/wɪð'drɔː/",
        "definition": "撤回；退出",
        "partOfSpeech": "v.",
        "example": "Example sentence for withdraw."
    },
    {
        "word": "orthodox",
        "phonetic": "/'ɔːθədɒks/",
        "definition": "正统的，传统的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for orthodox."
    },
    {
        "word": "stance",
        "phonetic": "/stɑːns/",
        "definition": "立场，态度",
        "partOfSpeech": "n.",
        "example": "Example sentence for stance."
    },
    {
        "word": "instant",
        "phonetic": "/'ɪnst(ə)nt/",
        "definition": "立即的，速溶的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for instant."
    },
    {
        "word": "stable",
        "phonetic": "/'steɪb(ə)l/",
        "definition": "稳定的，稳重的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for stable."
    },
    {
        "word": "steady",
        "phonetic": "/'stedɪ/",
        "definition": "稳定的，持续的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for steady."
    },
    {
        "word": "constant",
        "phonetic": "/'kɒnst(ə)nt/",
        "definition": "不变的，恒定的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for constant."
    },
    {
        "word": "statue",
        "phonetic": "/'stætjuː/",
        "definition": "雕像",
        "partOfSpeech": "n.",
        "example": "Example sentence for statue."
    },
    {
        "word": "custom",
        "phonetic": "/'kʌstəm/",
        "definition": "习俗，传统",
        "partOfSpeech": "n.",
        "example": "Example sentence for custom."
    },
    {
        "word": "evident",
        "phonetic": "/'evɪd(ə)nt/",
        "definition": "明显的，清楚的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for evident."
    },
    {
        "word": "envisage",
        "phonetic": "/ɪn'vɪzɪdʒ/",
        "definition": "展望，设想",
        "partOfSpeech": "v.",
        "example": "Example sentence for envisage."
    },
    {
        "word": "revise",
        "phonetic": "/rɪ'vaɪz/",
        "definition": "复习；修改",
        "partOfSpeech": "v.",
        "example": "Example sentence for revise."
    },
    {
        "word": "submarine",
        "phonetic": "/'sʌbməriːn/",
        "definition": "潜艇；海底的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for submarine."
    },
    {
        "word": "obscure",
        "phonetic": "/əb'skjʊə/",
        "definition": "无名的，费解的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for obscure."
    },
    {
        "word": "obsess",
        "phonetic": "/əb'ses/",
        "definition": "使着迷，使迷恋",
        "partOfSpeech": "v.",
        "example": "Example sentence for obsess."
    },
    {
        "word": "encounter",
        "phonetic": "/ɪn'kaʊntə/",
        "definition": "遭遇，遇到",
        "partOfSpeech": "v.",
        "example": "Example sentence for encounter."
    },
    {
        "word": "orient",
        "phonetic": "/'ɔːrɪənt/",
        "definition": "确定方向，适应",
        "partOfSpeech": "v.",
        "example": "Example sentence for orient."
    },
    {
        "word": "indifferent",
        "phonetic": "/ɪn'dɪf(ə)r(ə)nt/",
        "definition": "漠不关心的，冷淡的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for indifferent."
    },
    {
        "word": "confer",
        "phonetic": "/kən'fɜː/",
        "definition": "协商；授予（奖项，学位，荣誉等）",
        "partOfSpeech": "v.",
        "example": "Example sentence for confer."
    },
    {
        "word": "nurture",
        "phonetic": "/'nɜːtʃə/",
        "definition": "培养",
        "partOfSpeech": "v.",
        "example": "Example sentence for nurture."
    },
    {
        "word": "submerge",
        "phonetic": "/səb'mɜːdʒ/",
        "definition": "淹没",
        "partOfSpeech": "v.",
        "example": "Example sentence for submerge."
    },
    {
        "word": "subordinate",
        "phonetic": "/sə'bɔːdɪnət/",
        "definition": "使从属于；从属的",
        "partOfSpeech": "v./adj.",
        "example": "Example sentence for subordinate."
    },
    {
        "word": "submit",
        "phonetic": "/səb'mɪt/",
        "definition": "顺从，提交",
        "partOfSpeech": "v.",
        "example": "Example sentence for submit."
    },
    {
        "word": "sustain",
        "phonetic": "/sə'steɪn/",
        "definition": "保持；支撑",
        "partOfSpeech": "v.",
        "example": "Example sentence for sustain."
    },
    {
        "word": "susceptible",
        "phonetic": "/sə'septɪb(ə)l/",
        "definition": "易受...影响的，敏感的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for susceptible."
    },
    {
        "word": "suspend",
        "phonetic": "/sə'spend/",
        "definition": "悬挂；暂停",
        "partOfSpeech": "v.",
        "example": "Example sentence for suspend."
    },
    {
        "word": "comply",
        "phonetic": "/kəm'plaɪ/",
        "definition": "遵守，服从",
        "partOfSpeech": "v.",
        "example": "Example sentence for comply."
    },
    {
        "word": "calendar",
        "phonetic": "/ˈkælɪndə(r)/",
        "definition": "日历，历法",
        "partOfSpeech": "n.",
        "example": "Example sentence for calendar."
    },
    {
        "word": "homogeneous",
        "phonetic": "/ˌhɒmə(ʊ)'dʒiːnɪəs/",
        "definition": "同种类的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for homogeneous."
    },
    {
        "word": "tremendous",
        "phonetic": "/trɪ'mendəs/",
        "definition": "巨大的，极大的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for tremendous."
    },
    {
        "word": "conscious",
        "phonetic": "/'kɒnʃəs/",
        "definition": "有意识的，意识到的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for conscious."
    },
    {
        "word": "vicious",
        "phonetic": "/'vɪʃəs/",
        "definition": "凶残的，恶劣的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for vicious."
    },
    {
        "word": "contagious",
        "phonetic": "/kən'teɪdʒəs/",
        "definition": "接触传染的；有感染力的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for contagious."
    },
    {
        "word": "notorious",
        "phonetic": "/nə(ʊ)'tɔːrɪəs/",
        "definition": "臭名昭著的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for notorious."
    },
    {
        "word": "ambiguous",
        "phonetic": "/æmˈbiɡjuəs/",
        "definition": "模棱两可的，含糊不清的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for ambiguous."
    },
    {
        "word": "illuminate",
        "phonetic": "/ɪ'l(j)uːmɪneɪt/",
        "definition": "照亮；阐明",
        "partOfSpeech": "v.",
        "example": "Example sentence for illuminate."
    },
    {
        "word": "impair",
        "phonetic": "/ɪm'peə/",
        "definition": "损害；削弱",
        "partOfSpeech": "v.",
        "example": "Example sentence for impair."
    },
    {
        "word": "impart",
        "phonetic": "/ɪm'pɑːt/",
        "definition": "传授",
        "partOfSpeech": "v.",
        "example": "Example sentence for impart."
    },
    {
        "word": "immerse",
        "phonetic": "/ɪ'mɜːs/",
        "definition": "使沉浸于...",
        "partOfSpeech": "v.",
        "example": "Example sentence for immerse."
    },
    {
        "word": "intricate",
        "phonetic": "/'ɪntrɪkət/",
        "definition": "错综复杂的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for intricate."
    },
    {
        "word": "intrude",
        "phonetic": "/ɪn'truːd/",
        "definition": "侵入，闯入",
        "partOfSpeech": "v.",
        "example": "Example sentence for intrude."
    },
    {
        "word": "invade",
        "phonetic": "/ɪn'veɪd/",
        "definition": "侵犯",
        "partOfSpeech": "v.",
        "example": "Example sentence for invade."
    },
    {
        "word": "initiate",
        "phonetic": "/ɪ'nɪʃɪeɪt/",
        "definition": "发起",
        "partOfSpeech": "v.",
        "example": "Example sentence for initiate."
    },
    {
        "word": "intimidate",
        "phonetic": "/ɪn'tɪmɪdeɪt/",
        "definition": "恐吓，威胁",
        "partOfSpeech": "v.",
        "example": "Example sentence for intimidate."
    },
    {
        "word": "irrigate",
        "phonetic": "/'ɪrɪgeɪt/",
        "definition": "灌溉",
        "partOfSpeech": "v.",
        "example": "Example sentence for irrigate."
    },
    {
        "word": "apt",
        "phonetic": "/æpt/",
        "definition": "恰当的，有...倾向的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for apt."
    },
    {
        "word": "magnitude",
        "phonetic": "/'mægnɪtjuːd/",
        "definition": "巨大，重大，重要性",
        "partOfSpeech": "n.",
        "example": "Example sentence for magnitude."
    },
    {
        "word": "magnify",
        "phonetic": "/'mægnɪfaɪ/",
        "definition": "放大，夸张",
        "partOfSpeech": "v.",
        "example": "Example sentence for magnify."
    },
    {
        "word": "vehicle",
        "phonetic": "/'viːɪk(ə)l/",
        "definition": "车辆，工具",
        "partOfSpeech": "n.",
        "example": "Example sentence for vehicle."
    },
    {
        "word": "chronicle",
        "phonetic": "/'krɒnɪk(ə)l/",
        "definition": "编年史；按时间顺序记录",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for chronicle."
    },
    {
        "word": "sacred",
        "phonetic": "/ˈseɪkrɪd/",
        "definition": "神圣的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for sacred."
    },
    {
        "word": "sacrifice",
        "phonetic": "/'sækrɪfaɪs/",
        "definition": "牺牲",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for sacrifice."
    },
    {
        "word": "minus",
        "phonetic": "/'maɪnəs/",
        "definition": "减，零下；负面的",
        "partOfSpeech": "prep./adj.",
        "example": "Example sentence for minus."
    },
    {
        "word": "misunderstand",
        "phonetic": "/ˌmɪsʌndə'stænd/",
        "definition": "误解，误会",
        "partOfSpeech": "v.",
        "example": "Example sentence for misunderstand."
    },
    {
        "word": "hypothesis",
        "phonetic": "/haɪ'pɒθɪsɪs/",
        "definition": "假说，假定",
        "partOfSpeech": "n.",
        "example": "Example sentence for hypothesis."
    },
    {
        "word": "permanent",
        "phonetic": "/'pɜːm(ə)nənt/",
        "definition": "永久的，长久的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for permanent."
    },
    {
        "word": "perish",
        "phonetic": "/'perɪʃ/",
        "definition": "毁灭，死亡",
        "partOfSpeech": "v.",
        "example": "Example sentence for perish."
    },
    {
        "word": "contempt",
        "phonetic": "/kən'tem(p)t/",
        "definition": "蔑视，轻蔑",
        "partOfSpeech": "n.",
        "example": "Example sentence for contempt."
    },
    {
        "word": "closet",
        "phonetic": "/'klɒzɪt/",
        "definition": "壁橱",
        "partOfSpeech": "n.",
        "example": "Example sentence for closet."
    },
    {
        "word": "interpret",
        "phonetic": "/ɪn'tɜːprɪt/",
        "definition": "把...理解为；口译",
        "partOfSpeech": "v.",
        "example": "Example sentence for interpret."
    },
    {
        "word": "integrate",
        "phonetic": "/'ɪntɪgreɪt/",
        "definition": "使成为一体",
        "partOfSpeech": "v.",
        "example": "Example sentence for integrate."
    },
    {
        "word": "glance",
        "phonetic": "/glɑːns/",
        "definition": "一瞥",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for glance."
    },
    {
        "word": "dental",
        "phonetic": "/ˈdentl/",
        "definition": "牙齿的，牙科的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for dental."
    },
    {
        "word": "recreation",
        "phonetic": "/ˌrekrɪ'eɪʃ(ə)n/",
        "definition": "娱乐",
        "partOfSpeech": "n.",
        "example": "Example sentence for recreation."
    },
    {
        "word": "format",
        "phonetic": "/ˈfɔ:mæt/",
        "definition": "格式，版式",
        "partOfSpeech": "n.",
        "example": "Example sentence for format."
    },
    {
        "word": "corporation",
        "phonetic": "/kɔːpə'reɪʃ(ə)n/",
        "definition": "公司",
        "partOfSpeech": "n.",
        "example": "Example sentence for corporation."
    },
    {
        "word": "connotation",
        "phonetic": "/kɒnə'teɪʃ(ə)n/",
        "definition": "含义，内涵意义",
        "partOfSpeech": "n.",
        "example": "Example sentence for connotation."
    },
    {
        "word": "configuration",
        "phonetic": "/kən,fɪgə'reɪʃ(ə)n/",
        "definition": "布局，结构",
        "partOfSpeech": "n.",
        "example": "Example sentence for configuration."
    },
    {
        "word": "dilemma",
        "phonetic": "/dɪ'lemə/",
        "definition": "困境",
        "partOfSpeech": "n.",
        "example": "Example sentence for dilemma."
    },
    {
        "word": "dimension",
        "phonetic": "/daɪ'mɛnʃən/",
        "definition": "方面，维度",
        "partOfSpeech": "n.",
        "example": "Example sentence for dimension."
    },
    {
        "word": "divert",
        "phonetic": "/daɪ'vɜːt/",
        "definition": "转化，转变",
        "partOfSpeech": "v.",
        "example": "Example sentence for divert."
    },
    {
        "word": "digest",
        "phonetic": "/daɪ'dʒest/",
        "definition": "消化；领会",
        "partOfSpeech": "v.",
        "example": "Example sentence for digest."
    },
    {
        "word": "diagnose",
        "phonetic": "/'daɪəgnəʊz/",
        "definition": "诊断",
        "partOfSpeech": "v.",
        "example": "Example sentence for diagnose."
    },
    {
        "word": "fragile",
        "phonetic": "/'frædʒaɪl/",
        "definition": "脆弱的，易碎的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for fragile."
    },
    {
        "word": "hostile",
        "phonetic": "/'hɒstaɪl/",
        "definition": "敌对的，敌意的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for hostile."
    },
    {
        "word": "juvenile",
        "phonetic": "/'dʒuːvənaɪl/",
        "definition": "青少年的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for juvenile."
    },
    {
        "word": "remnant",
        "phonetic": "/'remnənt/",
        "definition": "残余部分，剩余部分",
        "partOfSpeech": "n.",
        "example": "Example sentence for remnant."
    },
    {
        "word": "vacant",
        "phonetic": "/'veɪk(ə)nt/",
        "definition": "空缺的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for vacant."
    },
    {
        "word": "redundant",
        "phonetic": "/rɪ'dʌnd(ə)nt/",
        "definition": "多余的，被裁剪的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for redundant."
    },
    {
        "word": "terminal",
        "phonetic": "/'tɜːmɪn(ə)l/",
        "definition": "晚期的，末端的；终点站",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for terminal."
    },
    {
        "word": "integral",
        "phonetic": "/'ɪntɪgr(ə)l/",
        "definition": "完整的，不可或缺的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for integral."
    },
    {
        "word": "medieval",
        "phonetic": "/ˌmediˈi:vəl/",
        "definition": "中世纪的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for medieval."
    },
    {
        "word": "vocal",
        "phonetic": "/'vəʊk(ə)l/",
        "definition": "声音的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for vocal."
    },
    {
        "word": "strike",
        "phonetic": "/straɪk/",
        "definition": "打击",
        "partOfSpeech": "v.",
        "example": "Example sentence for strike."
    },
    {
        "word": "striking",
        "phonetic": "/ˈstraɪkɪŋ/",
        "definition": "显著的，引人注目的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for striking."
    },
    {
        "word": "neutral",
        "phonetic": "/'njuːtr(ə)l/",
        "definition": "中立的，中性的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for neutral."
    },
    {
        "word": "radical",
        "phonetic": "/'rædɪk(ə)l/",
        "definition": "根本的，激进的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for radical."
    },
    {
        "word": "fatal",
        "phonetic": "/'feɪt(ə)l/",
        "definition": "致命的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for fatal."
    },
    {
        "word": "principal",
        "phonetic": "/'prɪnsɪp(ə)l/",
        "definition": "主要的；大学校长",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for principal."
    },
    {
        "word": "literal",
        "phonetic": "/'lɪt(ə)r(ə)l/",
        "definition": "字面意义的；确确实实的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for literal."
    },
    {
        "word": "genuine",
        "phonetic": "/'dʒenjʊɪn/",
        "definition": "真正的，真诚的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for genuine."
    },
    {
        "word": "discipline",
        "phonetic": "/'dɪsɪplɪn/",
        "definition": "学科；纪律；严格要求（自己）",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for discipline."
    },
    {
        "word": "vaccine",
        "phonetic": "/'væksiːn/",
        "definition": "疫苗",
        "partOfSpeech": "n.",
        "example": "Example sentence for vaccine."
    },
    {
        "word": "outlook",
        "phonetic": "/'aʊtlʊk/",
        "definition": "前景；人生观",
        "partOfSpeech": "n.",
        "example": "Example sentence for outlook."
    },
    {
        "word": "outstanding",
        "phonetic": "/aʊt'stændɪŋ/",
        "definition": "杰出的，突出的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for outstanding."
    },
    {
        "word": "benign",
        "phonetic": "/bɪ'naɪn/",
        "definition": "良性的，良好的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for benign."
    },
    {
        "word": "resistant",
        "phonetic": "/rɪˈzɪstənt/",
        "definition": "抵抗的，有免疫力的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for resistant."
    },
    {
        "word": "inspect",
        "phonetic": "/ɪn'spekt/",
        "definition": "检查",
        "partOfSpeech": "v.",
        "example": "Example sentence for inspect."
    },
    {
        "word": "spectator",
        "phonetic": "/spek'teɪtə/",
        "definition": "观众",
        "partOfSpeech": "n.",
        "example": "Example sentence for spectator."
    },
    {
        "word": "rigid",
        "phonetic": "/'rɪdʒɪd/",
        "definition": "刻板的，严格的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for rigid."
    },
    {
        "word": "expire",
        "phonetic": "/ɪk'spaɪə/",
        "definition": "到期，期满",
        "partOfSpeech": "v.",
        "example": "Example sentence for expire."
    },
    {
        "word": "aspire",
        "phonetic": "/ə'spaɪə/",
        "definition": "渴望，有志于...",
        "partOfSpeech": "v.",
        "example": "Example sentence for aspire."
    },
    {
        "word": "conspire",
        "phonetic": "/kən'spaɪə/",
        "definition": "密谋",
        "partOfSpeech": "v.",
        "example": "Example sentence for conspire."
    },
    {
        "word": "curve",
        "phonetic": "/kɜːv/",
        "definition": "曲线；使成曲线",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for curve."
    },
    {
        "word": "crude",
        "phonetic": "/kruːd/",
        "definition": "天然的；粗糙的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for crude."
    },
    {
        "word": "certificate",
        "phonetic": "/sə'tɪfɪkət/",
        "definition": "证明",
        "partOfSpeech": "n.",
        "example": "Example sentence for certificate."
    },
    {
        "word": "deficit",
        "phonetic": "/'defɪsɪt/",
        "definition": "赤字；亏损",
        "partOfSpeech": "n.",
        "example": "Example sentence for deficit."
    },
    {
        "word": "suffice",
        "phonetic": "/sə'faɪs/",
        "definition": "足够，足以",
        "partOfSpeech": "v.",
        "example": "Example sentence for suffice."
    },
    {
        "word": "defeat",
        "phonetic": "/dɪ'fiːt/",
        "definition": "击败；失败",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for defeat."
    },
    {
        "word": "margin",
        "phonetic": "/'mɑːdʒɪn/",
        "definition": "边缘，页面空白；差额",
        "partOfSpeech": "n.",
        "example": "Example sentence for margin."
    },
    {
        "word": "formulate",
        "phonetic": "/'fɔːmjʊleɪt/",
        "definition": "构想，制定",
        "partOfSpeech": "v.",
        "example": "Example sentence for formulate."
    },
    {
        "word": "conform",
        "phonetic": "/kən'fɔːm/",
        "definition": "遵从，相一致",
        "partOfSpeech": "v.",
        "example": "Example sentence for conform."
    },
    {
        "word": "parameter",
        "phonetic": "/pə'ræmɪtə/",
        "definition": "参数；决定因素",
        "partOfSpeech": "n.",
        "example": "Example sentence for parameter."
    },
    {
        "word": "mentor",
        "phonetic": "/'mentɔ:/",
        "definition": "导师；顾问",
        "partOfSpeech": "n.",
        "example": "Example sentence for mentor."
    },
    {
        "word": "ancestor",
        "phonetic": "/'ænsestə/",
        "definition": "祖先",
        "partOfSpeech": "n.",
        "example": "Example sentence for ancestor."
    },
    {
        "word": "behalf",
        "phonetic": "/bɪ'hɑ:f/",
        "definition": "代表；利益",
        "partOfSpeech": "n.",
        "example": "Example sentence for behalf."
    },
    {
        "word": "disclose",
        "phonetic": "/dɪs'kləʊz/",
        "definition": "泄露，揭露",
        "partOfSpeech": "v.",
        "example": "Example sentence for disclose."
    },
    {
        "word": "displace",
        "phonetic": "/dɪs'pleɪs/",
        "definition": "取代",
        "partOfSpeech": "v.",
        "example": "Example sentence for displace."
    },
    {
        "word": "dispense",
        "phonetic": "/dɪ'spens/",
        "definition": "分配，分发",
        "partOfSpeech": "v.",
        "example": "Example sentence for dispense."
    },
    {
        "word": "discriminate",
        "phonetic": "/dɪ'skrɪmɪneɪt/",
        "definition": "歧视；区分",
        "partOfSpeech": "v.",
        "example": "Example sentence for discriminate."
    },
    {
        "word": "dismiss",
        "phonetic": "/dɪs'mɪs/",
        "definition": "消除，解雇，不予考虑",
        "partOfSpeech": "v.",
        "example": "Example sentence for dismiss."
    },
    {
        "word": "distort",
        "phonetic": "/dɪ'stɔːt/",
        "definition": "扭曲；歪曲",
        "partOfSpeech": "v.",
        "example": "Example sentence for distort."
    },
    {
        "word": "disrupt",
        "phonetic": "/dɪs'rʌpt/",
        "definition": "使中断，扰乱",
        "partOfSpeech": "v.",
        "example": "Example sentence for disrupt."
    },
    {
        "word": "discourse",
        "phonetic": "/'dɪskɔːs/",
        "definition": "演讲，语篇",
        "partOfSpeech": "n.",
        "example": "Example sentence for discourse."
    },
    {
        "word": "disturb",
        "phonetic": "/dɪ'stɜːb/",
        "definition": "干扰；打扰",
        "partOfSpeech": "v.",
        "example": "Example sentence for disturb."
    },
    {
        "word": "painstaking",
        "phonetic": "/ˈpeɪnzteɪkɪŋ/",
        "definition": "费力的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for painstaking."
    },
    {
        "word": "amass",
        "phonetic": "/ə'mæs/",
        "definition": "积累；集聚",
        "partOfSpeech": "v.",
        "example": "Example sentence for amass."
    },
    {
        "word": "amend",
        "phonetic": "/ə'mend/",
        "definition": "修改，修订",
        "partOfSpeech": "v.",
        "example": "Example sentence for amend."
    },
    {
        "word": "arouse",
        "phonetic": "/ə'raʊz/",
        "definition": "引起；激发",
        "partOfSpeech": "v.",
        "example": "Example sentence for arouse."
    },
    {
        "word": "aboard",
        "phonetic": "/ə'bɔːd/",
        "definition": "上船（飞机，火车）",
        "partOfSpeech": "adv./prep.",
        "example": "Example sentence for aboard."
    },
    {
        "word": "adolescent",
        "phonetic": "/ædə'les(ə)nt/",
        "definition": "青少年",
        "partOfSpeech": "n.",
        "example": "Example sentence for adolescent."
    },
    {
        "word": "interaction",
        "phonetic": "/ɪntər'ækʃ(ə)n/",
        "definition": "互动，互相影响",
        "partOfSpeech": "n.",
        "example": "Example sentence for interaction."
    },
    {
        "word": "accommodate",
        "phonetic": "/ə'kɒmədeɪt/",
        "definition": "容纳；为...提供住宿；适应",
        "partOfSpeech": "v.",
        "example": "Example sentence for accommodate."
    },
    {
        "word": "accompany",
        "phonetic": "/ə'kʌmpənɪ/",
        "definition": "陪同，陪伴",
        "partOfSpeech": "v.",
        "example": "Example sentence for accompany."
    },
    {
        "word": "adhere",
        "phonetic": "/əd'hɪə/",
        "definition": "附着；遵守",
        "partOfSpeech": "v.",
        "example": "Example sentence for adhere."
    },
    {
        "word": "aggravate",
        "phonetic": "/'ægrəveɪt/",
        "definition": "恶化，使加剧",
        "partOfSpeech": "v.",
        "example": "Example sentence for aggravate."
    },
    {
        "word": "aggressive",
        "phonetic": "/ə'gresɪv/",
        "definition": "侵略的；有进取心的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for aggressive."
    },
    {
        "word": "allocate",
        "phonetic": "/'æləkeɪt/",
        "definition": "分配",
        "partOfSpeech": "v.",
        "example": "Example sentence for allocate."
    },
    {
        "word": "assist",
        "phonetic": "/ə'sɪst/",
        "definition": "帮助，协助",
        "partOfSpeech": "v.",
        "example": "Example sentence for assist."
    },
    {
        "word": "assert",
        "phonetic": "/ə'sɜːt/",
        "definition": "坚称",
        "partOfSpeech": "v.",
        "example": "Example sentence for assert."
    },
    {
        "word": "consecutive",
        "phonetic": "/kən'sekjʊtɪv/",
        "definition": "连续不断的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for consecutive."
    },
    {
        "word": "successive",
        "phonetic": "/sək'sesɪv/",
        "definition": "连续的，接连的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for successive."
    },
    {
        "word": "naive",
        "phonetic": "/nɑ:ˈi:v/",
        "definition": "天真的；幼稚的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for naive."
    },
    {
        "word": "conducive",
        "phonetic": "/kən'djuːsɪv/",
        "definition": "有助于..., 有益于...",
        "partOfSpeech": "adj.",
        "example": "Example sentence for conducive."
    },
    {
        "word": "primitive",
        "phonetic": "/'prɪmɪtɪv/",
        "definition": "原始的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for primitive."
    },
    {
        "word": "prolong",
        "phonetic": "/prə'lɒŋ/",
        "definition": "延长，拉长",
        "partOfSpeech": "v.",
        "example": "Example sentence for prolong."
    },
    {
        "word": "augment",
        "phonetic": "/ɔːg'ment/",
        "definition": "增加；扩大",
        "partOfSpeech": "v.",
        "example": "Example sentence for augment."
    },
    {
        "word": "livelihood",
        "phonetic": "/'laɪvlɪhʊd/",
        "definition": "生计，营生",
        "partOfSpeech": "n.",
        "example": "Example sentence for livelihood."
    },
    {
        "word": "tragedy",
        "phonetic": "/'trædʒɪdɪ/",
        "definition": "悲剧",
        "partOfSpeech": "n.",
        "example": "Example sentence for tragedy."
    },
    {
        "word": "automate",
        "phonetic": "/'ɔːtəmeɪt/",
        "definition": "使自动化",
        "partOfSpeech": "v.",
        "example": "Example sentence for automate."
    },
    {
        "word": "modest",
        "phonetic": "/'mɒdɪst/",
        "definition": "谦虚的；些许的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for modest."
    },
    {
        "word": "summit",
        "phonetic": "/'sʌmɪt/",
        "definition": "峰会；顶峰",
        "partOfSpeech": "n.",
        "example": "Example sentence for summit."
    },
    {
        "word": "rare",
        "phonetic": "/reə/",
        "definition": "稀有的，稀少的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for rare."
    },
    {
        "word": "decade",
        "phonetic": "/'dekeɪd/",
        "definition": "十年；十年期",
        "partOfSpeech": "n.",
        "example": "Example sentence for decade."
    },
    {
        "word": "trait",
        "phonetic": "/treɪt/",
        "definition": "特征；特性",
        "partOfSpeech": "n.",
        "example": "Example sentence for trait."
    },
    {
        "word": "portray",
        "phonetic": "/pɔː'treɪ/",
        "definition": "描写；描绘",
        "partOfSpeech": "v.",
        "example": "Example sentence for portray."
    },
    {
        "word": "notion",
        "phonetic": "/'nəʊʃ(ə)n/",
        "definition": "看法；观念",
        "partOfSpeech": "n.",
        "example": "Example sentence for notion."
    },
    {
        "word": "proportion",
        "phonetic": "/prə'pɔːʃ(ə)n/",
        "definition": "比例",
        "partOfSpeech": "n.",
        "example": "Example sentence for proportion."
    },
    {
        "word": "transcend",
        "phonetic": "/træn'send/",
        "definition": "超越；超出",
        "partOfSpeech": "v.",
        "example": "Example sentence for transcend."
    },
    {
        "word": "ascend",
        "phonetic": "/ə'send/",
        "definition": "攀登，上升",
        "partOfSpeech": "v.",
        "example": "Example sentence for ascend."
    },
    {
        "word": "breathe",
        "phonetic": "/briːð/",
        "definition": "呼吸",
        "partOfSpeech": "v.",
        "example": "Example sentence for breathe."
    },
    {
        "word": "premature",
        "phonetic": "/'premətjʊə/",
        "definition": "早产的；未成熟的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for premature."
    },
    {
        "word": "prejudice",
        "phonetic": "/'predʒʊdɪs/",
        "definition": "偏见；歧视",
        "partOfSpeech": "n.",
        "example": "Example sentence for prejudice."
    },
    {
        "word": "architect",
        "phonetic": "/'ɑːkɪtekt/",
        "definition": "建筑师",
        "partOfSpeech": "n.",
        "example": "Example sentence for architect."
    },
    {
        "word": "merge",
        "phonetic": "/mɜːdʒ/",
        "definition": "合并；相容",
        "partOfSpeech": "v.",
        "example": "Example sentence for merge."
    },
    {
        "word": "emergency",
        "phonetic": "/i'mə:dʒənsi/",
        "definition": "紧急情况，突发事件",
        "partOfSpeech": "n.",
        "example": "Example sentence for emergency."
    },
    {
        "word": "legacy",
        "phonetic": "/'legəsɪ/",
        "definition": "遗产",
        "partOfSpeech": "n.",
        "example": "Example sentence for legacy."
    },
    {
        "word": "segregate",
        "phonetic": "/'segrɪgeɪt/",
        "definition": "使隔离，使分开",
        "partOfSpeech": "v.",
        "example": "Example sentence for segregate."
    },
    {
        "word": "aggregate",
        "phonetic": "/'ægrɪgət/",
        "definition": "合计，汇集；总计的",
        "partOfSpeech": "v./adj.",
        "example": "Example sentence for aggregate."
    },
    {
        "word": "suicide",
        "phonetic": "/'s(j)uːɪsaɪd/",
        "definition": "自杀",
        "partOfSpeech": "n.",
        "example": "Example sentence for suicide."
    },
    {
        "word": "precise",
        "phonetic": "/prɪ'saɪs/",
        "definition": "精确的；明确的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for precise."
    },
    {
        "word": "concise",
        "phonetic": "/kən'saɪs/",
        "definition": "简洁的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for concise."
    },
    {
        "word": "coincide",
        "phonetic": "/ˌkəʊɪn'saɪd/",
        "definition": "同时发生",
        "partOfSpeech": "v.",
        "example": "Example sentence for coincide."
    },
    {
        "word": "incident",
        "phonetic": "/'ɪnsɪd(ə)nt/",
        "definition": "事件",
        "partOfSpeech": "n.",
        "example": "Example sentence for incident."
    },
    {
        "word": "generous",
        "phonetic": "/'dʒen(ə)rəs/",
        "definition": "慷慨的，大方的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for generous."
    },
    {
        "word": "segment",
        "phonetic": "/'segm(ə)nt/",
        "definition": "部分；划分",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for segment."
    },
    {
        "word": "basement",
        "phonetic": "/'beɪsm(ə)nt/",
        "definition": "地下室",
        "partOfSpeech": "n.",
        "example": "Example sentence for basement."
    },
    {
        "word": "mortal",
        "phonetic": "/'mɔːt(ə)l/",
        "definition": "致死的；凡人",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for mortal."
    },
    {
        "word": "renown",
        "phonetic": "/rɪ'naʊn/",
        "definition": "名誉，名声",
        "partOfSpeech": "n.",
        "example": "Example sentence for renown."
    },
    {
        "word": "resemble",
        "phonetic": "/rɪ'zemb(ə)l/",
        "definition": "像..., 类似",
        "partOfSpeech": "v.",
        "example": "Example sentence for resemble."
    },
    {
        "word": "resolve",
        "phonetic": "/rɪ'zɒlv/",
        "definition": "解决；决定；决心",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for resolve."
    },
    {
        "word": "remark",
        "phonetic": "/rɪ'mɑːk/",
        "definition": "评论",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for remark."
    },
    {
        "word": "restore",
        "phonetic": "/rɪ'stɔː/",
        "definition": "恢复，修复",
        "partOfSpeech": "v.",
        "example": "Example sentence for restore."
    },
    {
        "word": "retire",
        "phonetic": "/rɪ'taɪə/",
        "definition": "退休",
        "partOfSpeech": "v.",
        "example": "Example sentence for retire."
    },
    {
        "word": "refute",
        "phonetic": "/rɪ'fjuːt/",
        "definition": "驳斥，反驳",
        "partOfSpeech": "v.",
        "example": "Example sentence for refute."
    },
    {
        "word": "refund",
        "phonetic": "/rɪ'fʌnd/",
        "definition": "退还；退款",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for refund."
    },
    {
        "word": "reject",
        "phonetic": "/rɪ'dʒekt/",
        "definition": "拒绝",
        "partOfSpeech": "v.",
        "example": "Example sentence for reject."
    },
    {
        "word": "restrict",
        "phonetic": "/rɪ'strɪkt/",
        "definition": "限制，妨碍",
        "partOfSpeech": "v.",
        "example": "Example sentence for restrict."
    },
    {
        "word": "refine",
        "phonetic": "/rɪ'faɪn/",
        "definition": "改善；精炼",
        "partOfSpeech": "v.",
        "example": "Example sentence for refine."
    },
    {
        "word": "affair",
        "phonetic": "/ə'feə/",
        "definition": "公共事务；事情；暧昧关系",
        "partOfSpeech": "n.",
        "example": "Example sentence for affair."
    },
    {
        "word": "appropriate",
        "phonetic": "/ə'prəʊprɪət/",
        "definition": "合适的，恰当的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for appropriate."
    },
    {
        "word": "rehearse",
        "phonetic": "/rɪ'hɜːs/",
        "definition": "排练，练习",
        "partOfSpeech": "v.",
        "example": "Example sentence for rehearse."
    },
    {
        "word": "renew",
        "phonetic": "/rɪ'njuː/",
        "definition": "重新开始；更新",
        "partOfSpeech": "v.",
        "example": "Example sentence for renew."
    },
    {
        "word": "refresh",
        "phonetic": "/rɪ'freʃ/",
        "definition": "使恢复精力",
        "partOfSpeech": "v.",
        "example": "Example sentence for refresh."
    },
    {
        "word": "relentless",
        "phonetic": "/rɪ'lentlɪs/",
        "definition": "不懈的；无情的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for relentless."
    },
    {
        "word": "allergic",
        "phonetic": "/ə'lɜːdʒɪk/",
        "definition": "过敏的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for allergic."
    },
    {
        "word": "toxic",
        "phonetic": "/'tɒksɪk/",
        "definition": "有毒的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for toxic."
    },
    {
        "word": "tropical",
        "phonetic": "/'trɒpɪk(ə)l/",
        "definition": "热带的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for tropical."
    },
    {
        "word": "bonus",
        "phonetic": "/'bəʊnəs/",
        "definition": "奖金，红利",
        "partOfSpeech": "n.",
        "example": "Example sentence for bonus."
    },
    {
        "word": "impress",
        "phonetic": "/ɪm'pres/",
        "definition": "给...留下深刻印象",
        "partOfSpeech": "v.",
        "example": "Example sentence for impress."
    },
    {
        "word": "oppress",
        "phonetic": "/ə'pres/",
        "definition": "压迫",
        "partOfSpeech": "v.",
        "example": "Example sentence for oppress."
    },
    {
        "word": "depress",
        "phonetic": "/dɪ'pres/",
        "definition": "使沮丧；使不景气",
        "partOfSpeech": "v.",
        "example": "Example sentence for depress."
    },
    {
        "word": "symbol",
        "phonetic": "/'sɪmb(ə)l/",
        "definition": "象征；符号",
        "partOfSpeech": "n.",
        "example": "Example sentence for symbol."
    },
    {
        "word": "heritage",
        "phonetic": "/'herɪtɪdʒ/",
        "definition": "遗产",
        "partOfSpeech": "n.",
        "example": "Example sentence for heritage."
    },
    {
        "word": "inherit",
        "phonetic": "/ɪn'herɪt/",
        "definition": "继承",
        "partOfSpeech": "v.",
        "example": "Example sentence for inherit."
    },
    {
        "word": "settle",
        "phonetic": "/'set(ə)l/",
        "definition": "解决；定居",
        "partOfSpeech": "v.",
        "example": "Example sentence for settle."
    },
    {
        "word": "dedicate",
        "phonetic": "/'dedɪkeɪt/",
        "definition": "把...奉献给",
        "partOfSpeech": "v.",
        "example": "Example sentence for dedicate."
    },
    {
        "word": "contradict",
        "phonetic": "/kɒntrə'dɪkt/",
        "definition": "反驳；相反",
        "partOfSpeech": "v.",
        "example": "Example sentence for contradict."
    },
    {
        "word": "addicted",
        "phonetic": "/ə'dɪktɪd/",
        "definition": "上瘾的，入迷的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for addicted."
    },
    {
        "word": "unfold",
        "phonetic": "/ʌn'fəʊld/",
        "definition": "打开；呈现",
        "partOfSpeech": "v.",
        "example": "Example sentence for unfold."
    },
    {
        "word": "uncover",
        "phonetic": "/ʌn'kʌvə/",
        "definition": "揭露；发现",
        "partOfSpeech": "v.",
        "example": "Example sentence for uncover."
    },
    {
        "word": "unleash",
        "phonetic": "/ʌn'liːʃ/",
        "definition": "发泄；释放",
        "partOfSpeech": "v.",
        "example": "Example sentence for unleash."
    },
    {
        "word": "unprecedented",
        "phonetic": "/ʌn'presɪdentɪd/",
        "definition": "前所未有的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for unprecedented."
    },
    {
        "word": "territory",
        "phonetic": "/'terɪt(ə)rɪ/",
        "definition": "领土，领地",
        "partOfSpeech": "n.",
        "example": "Example sentence for territory."
    },
    {
        "word": "classify",
        "phonetic": "/'klæsɪfaɪ/",
        "definition": "把...分类",
        "partOfSpeech": "v.",
        "example": "Example sentence for classify."
    },
    {
        "word": "manipulate",
        "phonetic": "/mə'nɪpjʊleɪt/",
        "definition": "操纵；操作",
        "partOfSpeech": "v.",
        "example": "Example sentence for manipulate."
    },
    {
        "word": "manual",
        "phonetic": "/'mænjʊ(ə)l/",
        "definition": "手工的，体力的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for manual."
    },
    {
        "word": "manufacture",
        "phonetic": "/mænjʊ'fæktʃə/",
        "definition": "制造；生产",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for manufacture."
    },
    {
        "word": "deliberate",
        "phonetic": "/dɪ'lɪb(ə)rət/",
        "definition": "故意的；深思熟虑",
        "partOfSpeech": "adj./v.",
        "example": "Example sentence for deliberate."
    },
    {
        "word": "liberal",
        "phonetic": "/'lɪb(ə)r(ə)l/",
        "definition": "自由的，开朗的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for liberal."
    },
    {
        "word": "liberate",
        "phonetic": "/'lɪbəreɪt/",
        "definition": "释放，解放",
        "partOfSpeech": "v.",
        "example": "Example sentence for liberate."
    },
    {
        "word": "pension",
        "phonetic": "/'penʃ(ə)n/",
        "definition": "养老金",
        "partOfSpeech": "n.",
        "example": "Example sentence for pension."
    },
    {
        "word": "ambition",
        "phonetic": "/æm'bɪʃ(ə)n/",
        "definition": "野心，雄心",
        "partOfSpeech": "n.",
        "example": "Example sentence for ambition."
    },
    {
        "word": "merchandise",
        "phonetic": "/'mɜːtʃ(ə)ndaɪs/",
        "definition": "商品",
        "partOfSpeech": "n.",
        "example": "Example sentence for merchandise."
    },
    {
        "word": "merchant",
        "phonetic": "/ˈmɜ:tʃənt/",
        "definition": "商人",
        "partOfSpeech": "n.",
        "example": "Example sentence for merchant."
    },
    {
        "word": "authorize",
        "phonetic": "/ˈɔ:θəraiz/",
        "definition": "批准，授权",
        "partOfSpeech": "v.",
        "example": "Example sentence for authorize."
    },
    {
        "word": "jeopardize",
        "phonetic": "/'dʒɛpɚdaɪz/",
        "definition": "危及，危害",
        "partOfSpeech": "v.",
        "example": "Example sentence for jeopardize."
    },
    {
        "word": "violent",
        "phonetic": "/'vaɪəl(ə)nt/",
        "definition": "猛烈的，暴力的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for violent."
    },
    {
        "word": "transparent",
        "phonetic": "/træn'spær(ə)nt/",
        "definition": "透明的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for transparent."
    },
    {
        "word": "apparent",
        "phonetic": "/ə'pær(ə)nt/",
        "definition": "明显的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for apparent."
    },
    {
        "word": "competent",
        "phonetic": "/'kɒmpɪt(ə)nt/",
        "definition": "有能力的；合格的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for competent."
    },
    {
        "word": "prominent",
        "phonetic": "/'prɒmɪnənt/",
        "definition": "著名的；显著的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for prominent."
    },
    {
        "word": "worthy",
        "phonetic": "/'wɜːðɪ/",
        "definition": "有价值的，值得...的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for worthy."
    },
    {
        "word": "therapy",
        "phonetic": "/'θerəpɪ/",
        "definition": "治疗，疗法",
        "partOfSpeech": "n.",
        "example": "Example sentence for therapy."
    },
    {
        "word": "agony",
        "phonetic": "/'ægənɪ/",
        "definition": "痛苦",
        "partOfSpeech": "n.",
        "example": "Example sentence for agony."
    },
    {
        "word": "fury",
        "phonetic": "/'fjʊərɪ/",
        "definition": "狂怒",
        "partOfSpeech": "n.",
        "example": "Example sentence for fury."
    },
    {
        "word": "align",
        "phonetic": "/ə'laɪn/",
        "definition": "使...一致",
        "partOfSpeech": "v.",
        "example": "Example sentence for align."
    },
    {
        "word": "suite",
        "phonetic": "/swiːt/",
        "definition": "套间；一套家具",
        "partOfSpeech": "n.",
        "example": "Example sentence for suite."
    },
    {
        "word": "catastrophe",
        "phonetic": "/kə'tæstrəfɪ/",
        "definition": "灾难，困难",
        "partOfSpeech": "n.",
        "example": "Example sentence for catastrophe."
    },
    {
        "word": "joint",
        "phonetic": "/dʒɒɪnt/",
        "definition": "联合的，共同的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for joint."
    },
    {
        "word": "concentrate",
        "phonetic": "/'kɒns(ə)ntreɪt/",
        "definition": "集中",
        "partOfSpeech": "v.",
        "example": "Example sentence for concentrate."
    },
    {
        "word": "worship",
        "phonetic": "/ˈwə:ʃip/",
        "definition": "崇拜",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for worship."
    },
    {
        "word": "extravagant",
        "phonetic": "/ɪk'strævəg(ə)nt/",
        "definition": "奢侈的，铺张浪费的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for extravagant."
    },
    {
        "word": "likewise",
        "phonetic": "/'laɪkwaɪz/",
        "definition": "同样的",
        "partOfSpeech": "adv.",
        "example": "Example sentence for likewise."
    },
    {
        "word": "announce",
        "phonetic": "/ə'naʊns/",
        "definition": "宣布",
        "partOfSpeech": "v.",
        "example": "Example sentence for announce."
    },
    {
        "word": "oblige",
        "phonetic": "/ə'blaɪdʒ/",
        "definition": "迫使；帮忙",
        "partOfSpeech": "v.",
        "example": "Example sentence for oblige."
    },
    {
        "word": "eject",
        "phonetic": "/ɪ'dʒekt/",
        "definition": "弹出；驱逐",
        "partOfSpeech": "v.",
        "example": "Example sentence for eject."
    },
    {
        "word": "eradicate",
        "phonetic": "/ɪ'rædɪkeɪt/",
        "definition": "根除；消灭",
        "partOfSpeech": "v.",
        "example": "Example sentence for eradicate."
    },
    {
        "word": "evade",
        "phonetic": "/ɪ'veɪd/",
        "definition": "躲避；逃避",
        "partOfSpeech": "v.",
        "example": "Example sentence for evade."
    },
    {
        "word": "evaluate",
        "phonetic": "/ɪ'væljʊeɪt/",
        "definition": "评估；评价",
        "partOfSpeech": "v.",
        "example": "Example sentence for evaluate."
    },
    {
        "word": "erect",
        "phonetic": "/ɪ'rekt/",
        "definition": "创立；建立",
        "partOfSpeech": "v.",
        "example": "Example sentence for erect."
    },
    {
        "word": "expertise",
        "phonetic": "/ˌekspɜː'tiːz/",
        "definition": "专长；专门技能",
        "partOfSpeech": "n.",
        "example": "Example sentence for expertise."
    },
    {
        "word": "excess",
        "phonetic": "/'ekses/ /ɪk'ses/",
        "definition": "额外的，多余的；过度，过量",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for excess."
    },
    {
        "word": "exclude",
        "phonetic": "/ɪk'skluːd/",
        "definition": "把...排除在外；拒绝",
        "partOfSpeech": "v.",
        "example": "Example sentence for exclude."
    },
    {
        "word": "harness",
        "phonetic": "/'hɑːnɪs/",
        "definition": "利用，控制",
        "partOfSpeech": "v.",
        "example": "Example sentence for harness."
    },
    {
        "word": "pile",
        "phonetic": "/paɪl/",
        "definition": "堆；大量；堆放；摞起",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for pile."
    },
    {
        "word": "pill",
        "phonetic": "/pɪl/",
        "definition": "药片",
        "partOfSpeech": "n.",
        "example": "Example sentence for pill."
    },
    {
        "word": "metal",
        "phonetic": "/'met(ə)l/",
        "definition": "金属",
        "partOfSpeech": "n.",
        "example": "Example sentence for metal."
    },
    {
        "word": "schedule",
        "phonetic": "/'ʃedjuːl/",
        "definition": "日程安排；时刻表；安排，预定",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for schedule."
    },
    {
        "word": "theft",
        "phonetic": "/θeft/",
        "definition": "偷盗，盗窃（罪）",
        "partOfSpeech": "n.",
        "example": "Example sentence for theft."
    },
    {
        "word": "drought",
        "phonetic": "/draʊt/",
        "definition": "干旱；旱灾",
        "partOfSpeech": "n.",
        "example": "Example sentence for drought."
    },
    {
        "word": "locomotive",
        "phonetic": "/ləʊkə'məʊtɪv/",
        "definition": "移动的，运动的；火车头",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for locomotive."
    },
    {
        "word": "dome",
        "phonetic": "/dəʊm/",
        "definition": "圆屋顶",
        "partOfSpeech": "n.",
        "example": "Example sentence for dome."
    },
    {
        "word": "compassion",
        "phonetic": "/kəm'pæʃ(ə)n/",
        "definition": "同情；怜悯",
        "partOfSpeech": "n.",
        "example": "Example sentence for compassion."
    },
    {
        "word": "combat",
        "phonetic": "/'kɒmbæt/",
        "definition": "防止，减轻；战斗",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for combat."
    },
    {
        "word": "companion",
        "phonetic": "/kəm'pænjən/",
        "definition": "同伴；伴侣",
        "partOfSpeech": "n.",
        "example": "Example sentence for companion."
    },
    {
        "word": "compose",
        "phonetic": "/kəm'pəʊz/",
        "definition": "组成；写",
        "partOfSpeech": "v.",
        "example": "Example sentence for compose."
    },
    {
        "word": "commerce",
        "phonetic": "/'kɒmɜːs/",
        "definition": "商业；贸易",
        "partOfSpeech": "n.",
        "example": "Example sentence for commerce."
    },
    {
        "word": "commercial",
        "phonetic": "/kə'mɜːʃ(ə)l/",
        "definition": "商业的，贸易的；（电视）广告",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for commercial."
    },
    {
        "word": "concrete",
        "phonetic": "/'kɒŋkriːt/",
        "definition": "具体的；混凝土",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for concrete."
    },
    {
        "word": "confront",
        "phonetic": "/kən'frʌnt/",
        "definition": "面临；对峙",
        "partOfSpeech": "v.",
        "example": "Example sentence for confront."
    },
    {
        "word": "construct",
        "phonetic": "/kən'strʌkt/",
        "definition": "建造；创建",
        "partOfSpeech": "v.",
        "example": "Example sentence for construct."
    },
    {
        "word": "defend",
        "phonetic": "/dɪ'fend/",
        "definition": "保卫；防御，为...辩解",
        "partOfSpeech": "v.",
        "example": "Example sentence for defend."
    },
    {
        "word": "derail",
        "phonetic": "/dɪ'reɪl/",
        "definition": "脱轨，出轨",
        "partOfSpeech": "v.",
        "example": "Example sentence for derail."
    },
    {
        "word": "delicate",
        "phonetic": "/'delɪkət/",
        "definition": "精致的，易碎的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for delicate."
    },
    {
        "word": "deny",
        "phonetic": "/dɪ'naɪ/",
        "definition": "否认；否定",
        "partOfSpeech": "v.",
        "example": "Example sentence for deny."
    },
    {
        "word": "devote",
        "phonetic": "/dɪ'vəʊt/",
        "definition": "奉献；致力于....",
        "partOfSpeech": "v.",
        "example": "Example sentence for devote."
    },
    {
        "word": "intake",
        "phonetic": "/'ɪnteɪk/",
        "definition": "摄入量",
        "partOfSpeech": "n.",
        "example": "Example sentence for intake."
    },
    {
        "word": "well-off",
        "phonetic": "/ˈwelˈɔ:f/",
        "definition": "富裕的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for well-off."
    },
    {
        "word": "second-hand",
        "phonetic": "/'sɛkənd'hænd/",
        "definition": "二手的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for second-hand."
    },
    {
        "word": "outset",
        "phonetic": "/'aʊtset/",
        "definition": "开端，开始",
        "partOfSpeech": "n.",
        "example": "Example sentence for outset."
    },
    {
        "word": "setback",
        "phonetic": "/'setbæk/",
        "definition": "挫折",
        "partOfSpeech": "n.",
        "example": "Example sentence for setback."
    },
    {
        "word": "landmark",
        "phonetic": "/'læn(d)mɑːk/",
        "definition": "里程碑；地标",
        "partOfSpeech": "n.",
        "example": "Example sentence for landmark."
    },
    {
        "word": "milestone",
        "phonetic": "/'maɪlstəʊn/",
        "definition": "里程碑；重要阶段",
        "partOfSpeech": "n.",
        "example": "Example sentence for milestone."
    },
    {
        "word": "lawsuit",
        "phonetic": "/'lɔ:su:t/",
        "definition": "诉讼",
        "partOfSpeech": "n.",
        "example": "Example sentence for lawsuit."
    },
    {
        "word": "turnover",
        "phonetic": "/'tɜ:nəʊvə/",
        "definition": "营业额；流动率",
        "partOfSpeech": "n.",
        "example": "Example sentence for turnover."
    },
    {
        "word": "offspring",
        "phonetic": "/'ɒfsprɪŋ/",
        "definition": "后代",
        "partOfSpeech": "n.",
        "example": "Example sentence for offspring."
    },
    {
        "word": "straightforward",
        "phonetic": "/streɪt'fɔːwəd/",
        "definition": "简单的，坦率的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for straightforward."
    },
    {
        "word": "undergo",
        "phonetic": "/ʌndə'gəʊ/",
        "definition": "经历，经受",
        "partOfSpeech": "v.",
        "example": "Example sentence for undergo."
    },
    {
        "word": "blackmail",
        "phonetic": "/'blækmeɪl/",
        "definition": "勒索；敲诈",
        "partOfSpeech": "v.",
        "example": "Example sentence for blackmail."
    },
    {
        "word": "beforehand",
        "phonetic": "/bɪ'fɔːhænd/",
        "definition": "事先，提前",
        "partOfSpeech": "adv.",
        "example": "Example sentence for beforehand."
    },
    {
        "word": "breakdown",
        "phonetic": "/'breɪkdaʊn/",
        "definition": "故障；崩溃",
        "partOfSpeech": "n.",
        "example": "Example sentence for breakdown."
    },
    {
        "word": "bypass",
        "phonetic": "/'baɪpɑ:s/",
        "definition": "避开；旁道；搭桥术",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for bypass."
    },
    {
        "word": "dropout",
        "phonetic": "/'drɒpaʊt/",
        "definition": "辍学者",
        "partOfSpeech": "n.",
        "example": "Example sentence for dropout."
    },
    {
        "word": "layoff",
        "phonetic": "/'leɪɒf/",
        "definition": "裁员，解雇",
        "partOfSpeech": "n.",
        "example": "Example sentence for layoff."
    },
    {
        "word": "brand-new",
        "phonetic": "/'brænd'nju:/",
        "definition": "全新的，崭新的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for brand-new."
    },
    {
        "word": "dwell",
        "phonetic": "/dwel/",
        "definition": "居住；细想",
        "partOfSpeech": "v.",
        "example": "Example sentence for dwell."
    },
    {
        "word": "shield",
        "phonetic": "/ʃiːld/",
        "definition": "保护；盾牌，屏障",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for shield."
    },
    {
        "word": "random",
        "phonetic": "/'rændəm/",
        "definition": "偶然的，随机的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for random."
    },
    {
        "word": "bizarre",
        "phonetic": "/bɪ'zɑː/",
        "definition": "奇异的；怪异的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for bizarre."
    },
    {
        "word": "cosy",
        "phonetic": "/'kəʊzɪ/",
        "definition": "（=cozy）舒适的；亲切的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for cosy."
    },
    {
        "word": "bang",
        "phonetic": "/bæŋ/",
        "definition": "猛敲；突然的巨响",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for bang."
    },
    {
        "word": "boast",
        "phonetic": "/bəʊst/",
        "definition": "吹嘘；夸耀",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for boast."
    },
    {
        "word": "border",
        "phonetic": "/'bɔːdə/",
        "definition": "边界；与...毗邻",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for border."
    },
    {
        "word": "chew",
        "phonetic": "/tʃuː/",
        "definition": "咀嚼",
        "partOfSpeech": "v.",
        "example": "Example sentence for chew."
    },
    {
        "word": "clue",
        "phonetic": "/kluː/",
        "definition": "线索，提示",
        "partOfSpeech": "n.",
        "example": "Example sentence for clue."
    },
    {
        "word": "creep",
        "phonetic": "/kriːp/",
        "definition": "蹑手蹑脚地移动",
        "partOfSpeech": "v.",
        "example": "Example sentence for creep."
    },
    {
        "word": "eager",
        "phonetic": "/'iːgə/",
        "definition": "急切的，渴望的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for eager."
    },
    {
        "word": "grasp",
        "phonetic": "/grɑːsp/",
        "definition": "抓紧；理解",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for grasp."
    },
    {
        "word": "hazard",
        "phonetic": "/ˈhæzəd/",
        "definition": "危险，风险",
        "partOfSpeech": "n.",
        "example": "Example sentence for hazard."
    },
    {
        "word": "grip",
        "phonetic": "/grɪp/",
        "definition": "抓紧；理解",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for grip."
    },
    {
        "word": "hack",
        "phonetic": "/hæk/",
        "definition": "非法侵入",
        "partOfSpeech": "v.",
        "example": "Example sentence for hack."
    },
    {
        "word": "neat",
        "phonetic": "/niːt/",
        "definition": "整洁的，整齐的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for neat."
    },
    {
        "word": "palm",
        "phonetic": "/pɑːm/",
        "definition": "手掌；棕榈树",
        "partOfSpeech": "n.",
        "example": "Example sentence for palm."
    },
    {
        "word": "sharp",
        "phonetic": "/ʃɑːp/",
        "definition": "锋利的；急剧的；鲜明的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for sharp."
    },
    {
        "word": "fame",
        "phonetic": "/feɪm/",
        "definition": "名声，名气，名誉",
        "partOfSpeech": "n.",
        "example": "Example sentence for fame."
    },
    {
        "word": "grave",
        "phonetic": "/greɪv/",
        "definition": "严重的；墓穴",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for grave."
    },
    {
        "word": "vague",
        "phonetic": "/veɪg/",
        "definition": "模糊的；不明确的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for vague."
    },
    {
        "word": "fare",
        "phonetic": "/feə/",
        "definition": "票价",
        "partOfSpeech": "n.",
        "example": "Example sentence for fare."
    },
    {
        "word": "opt",
        "phonetic": "/ɒpt/",
        "definition": "选择",
        "partOfSpeech": "v.",
        "example": "Example sentence for opt."
    },
    {
        "word": "verge",
        "phonetic": "/vɜːdʒ/",
        "definition": "濒于；边缘",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for verge."
    },
    {
        "word": "dose",
        "phonetic": "/dəʊs/",
        "definition": "一次，（药）一剂",
        "partOfSpeech": "n.",
        "example": "Example sentence for dose."
    },
    {
        "word": "pledge",
        "phonetic": "/pledʒ/",
        "definition": "保证，承诺",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for pledge."
    },
    {
        "word": "rough",
        "phonetic": "/rʌf/",
        "definition": "粗糙的；大致的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for rough."
    },
    {
        "word": "scratch",
        "phonetic": "/skrætʃ/",
        "definition": "抓，挠",
        "partOfSpeech": "v.",
        "example": "Example sentence for scratch."
    },
    {
        "word": "scatter",
        "phonetic": "/'skætə/",
        "definition": "散开，撒播",
        "partOfSpeech": "v.",
        "example": "Example sentence for scatter."
    },
    {
        "word": "shallow",
        "phonetic": "/'ʃæləʊ/",
        "definition": "肤浅的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for shallow."
    },
    {
        "word": "shelter",
        "phonetic": "/'ʃeltə/",
        "definition": "避难所；保护",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for shelter."
    },
    {
        "word": "slide",
        "phonetic": "/slaɪd/",
        "definition": "幻灯片；滑动",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for slide."
    },
    {
        "word": "spur",
        "phonetic": "/spɜː/",
        "definition": "激励；刺激",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for spur."
    },
    {
        "word": "steep",
        "phonetic": "/stiːp/",
        "definition": "陡峭的，急剧的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for steep."
    },
    {
        "word": "stretch",
        "phonetic": "/stretʃ/",
        "definition": "伸展，延续；一段时间",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for stretch."
    },
    {
        "word": "swing",
        "phonetic": "/swɪŋ/",
        "definition": "摆动，改变",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for swing."
    },
    {
        "word": "tissue",
        "phonetic": "/'tɪʃuː/",
        "definition": "（人/动植物细胞的）组织；纸巾",
        "partOfSpeech": "n.",
        "example": "Example sentence for tissue."
    },
    {
        "word": "weep",
        "phonetic": "/wiːp/",
        "definition": "流泪，哭泣",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for weep."
    },
    {
        "word": "ditch",
        "phonetic": "/dɪtʃ/",
        "definition": "丢弃",
        "partOfSpeech": "v.",
        "example": "Example sentence for ditch."
    },
    {
        "word": "flock",
        "phonetic": "/flɔk/",
        "definition": "聚集，蜂拥；（鸟、羊）群",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for flock."
    },
    {
        "word": "loop",
        "phonetic": "/luːp/",
        "definition": "圈，循环；使绕成圈",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for loop."
    },
    {
        "word": "plead",
        "phonetic": "/pliːd/",
        "definition": "祈求，恳求；为..辩护",
        "partOfSpeech": "v.",
        "example": "Example sentence for plead."
    },
    {
        "word": "prey",
        "phonetic": "/preɪ/",
        "definition": "猎物",
        "partOfSpeech": "n.",
        "example": "Example sentence for prey."
    },
    {
        "word": "cruel",
        "phonetic": "/krʊəl/",
        "definition": "残忍的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for cruel."
    },
    {
        "word": "sink",
        "phonetic": "/sɪŋk/",
        "definition": "下沉",
        "partOfSpeech": "v.",
        "example": "Example sentence for sink."
    },
    {
        "word": "threshold",
        "phonetic": "/'θreʃəʊld/",
        "definition": "门槛，起始点",
        "partOfSpeech": "n.",
        "example": "Example sentence for threshold."
    },
    {
        "word": "wither",
        "phonetic": "/'wɪðə/",
        "definition": "枯萎",
        "partOfSpeech": "v.",
        "example": "Example sentence for wither."
    },
    {
        "word": "dazzle",
        "phonetic": "/'dæz(ə)l/",
        "definition": "使眼花缭乱；使目眩",
        "partOfSpeech": "v.",
        "example": "Example sentence for dazzle."
    },
    {
        "word": "hamper",
        "phonetic": "/'hæmpə/",
        "definition": "阻碍，阻止，束缚",
        "partOfSpeech": "v.",
        "example": "Example sentence for hamper."
    },
    {
        "word": "hurricane",
        "phonetic": "/'hʌrɪk(ə)n/",
        "definition": "飓风",
        "partOfSpeech": "n.",
        "example": "Example sentence for hurricane."
    },
    {
        "word": "loom",
        "phonetic": "/luːm/",
        "definition": "迫近，令人惊恐地隐现；织布机",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for loom."
    },
    {
        "word": "lure",
        "phonetic": "/l(j)ʊə/",
        "definition": "诱惑，引诱；诱惑力",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for lure."
    },
    {
        "word": "blind",
        "phonetic": "/blaɪnd/",
        "definition": "失明的，盲目的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for blind."
    },
    {
        "word": "blend",
        "phonetic": "/blend/",
        "definition": "使混合，融合",
        "partOfSpeech": "v.",
        "example": "Example sentence for blend."
    },
    {
        "word": "slack",
        "phonetic": "/slæk/",
        "definition": "松弛的，萧条的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for slack."
    },
    {
        "word": "swamp",
        "phonetic": "/swɒmp/",
        "definition": "沼泽",
        "partOfSpeech": "n.",
        "example": "Example sentence for swamp."
    },
    {
        "word": "glamour",
        "phonetic": "/'ɡlæmə/",
        "definition": "魅力，吸引力",
        "partOfSpeech": "n.",
        "example": "Example sentence for glamour."
    },
    {
        "word": "cuisine",
        "phonetic": "/kwi'zi:n/",
        "definition": "菜肴",
        "partOfSpeech": "n.",
        "example": "Example sentence for cuisine."
    },
    {
        "word": "mature",
        "phonetic": "/mə'tʃʊə/",
        "definition": "成熟的；发育成熟",
        "partOfSpeech": "adj./v.",
        "example": "Example sentence for mature."
    },
    {
        "word": "ceremony",
        "phonetic": "/'serɪmənɪ/",
        "definition": "典礼，仪式",
        "partOfSpeech": "n.",
        "example": "Example sentence for ceremony."
    },
    {
        "word": "scheme",
        "phonetic": "/skiːm/",
        "definition": "计划；密谋",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for scheme."
    },
    {
        "word": "vast",
        "phonetic": "/vɑːst/",
        "definition": "庞大的，大量的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for vast."
    },
    {
        "word": "cast",
        "phonetic": "/kɑːst/",
        "definition": "投射，向...抛",
        "partOfSpeech": "v.",
        "example": "Example sentence for cast."
    },
    {
        "word": "flavor",
        "phonetic": "/'fleɪvə/",
        "definition": "味道，特色；给...调味",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for flavor."
    },
    {
        "word": "spoil",
        "phonetic": "/spɒɪl/",
        "definition": "溺爱，破坏",
        "partOfSpeech": "v.",
        "example": "Example sentence for spoil."
    },
    {
        "word": "sole",
        "phonetic": "/səʊl/",
        "definition": "唯一的，独占的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for sole."
    },
    {
        "word": "scarce",
        "phonetic": "/skeəs/",
        "definition": "缺乏的，不足的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for scarce."
    },
    {
        "word": "stumble",
        "phonetic": "/'stʌmb(ə)l/",
        "definition": "绊脚，跌跌撞撞地走",
        "partOfSpeech": "v.",
        "example": "Example sentence for stumble."
    },
    {
        "word": "bald",
        "phonetic": "/bɔːld/",
        "definition": "秃顶的，直截了当的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for bald."
    },
    {
        "word": "bolster",
        "phonetic": "/'bəʊlstə/",
        "definition": "增强，加强",
        "partOfSpeech": "v.",
        "example": "Example sentence for bolster."
    },
    {
        "word": "cluster",
        "phonetic": "/'klʌstə/",
        "definition": "聚集；群",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for cluster."
    },
    {
        "word": "brochure",
        "phonetic": "/'brəʊʃə/",
        "definition": "小册子，指南",
        "partOfSpeech": "n.",
        "example": "Example sentence for brochure."
    },
    {
        "word": "etiquette",
        "phonetic": "/'etɪket/",
        "definition": "礼仪，礼节",
        "partOfSpeech": "n.",
        "example": "Example sentence for etiquette."
    },
    {
        "word": "stubborn",
        "phonetic": "/'stʌbən/",
        "definition": "固执的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for stubborn."
    },
    {
        "word": "analyze",
        "phonetic": "/ˈænəlaiz/",
        "definition": "分析",
        "partOfSpeech": "v.",
        "example": "Example sentence for analyze."
    },
    {
        "word": "justice",
        "phonetic": "/'dʒʌstɪs/",
        "definition": "公正，公平",
        "partOfSpeech": "n.",
        "example": "Example sentence for justice."
    },
    {
        "word": "alter",
        "phonetic": "/'ɔːltə/",
        "definition": "改变",
        "partOfSpeech": "v.",
        "example": "Example sentence for alter."
    },
    {
        "word": "document",
        "phonetic": "/'dɒkjʊm(ə)nt/",
        "definition": "记录；文件",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for document."
    },
    {
        "word": "memorandum",
        "phonetic": "/memə'rændəm/",
        "definition": "备忘录",
        "partOfSpeech": "n.",
        "example": "Example sentence for memorandum."
    },
    {
        "word": "contrast",
        "phonetic": "/'kɒntrɑːst/",
        "definition": "对比",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for contrast."
    },
    {
        "word": "planet",
        "phonetic": "/'plænɪt/",
        "definition": "星球",
        "partOfSpeech": "n.",
        "example": "Example sentence for planet."
    },
    {
        "word": "mission",
        "phonetic": "/'mɪʃ(ə)n/",
        "definition": "任务；使命",
        "partOfSpeech": "n.",
        "example": "Example sentence for mission."
    },
    {
        "word": "conquer",
        "phonetic": "/'kɒŋkə/",
        "definition": "战胜；征服",
        "partOfSpeech": "v.",
        "example": "Example sentence for conquer."
    },
    {
        "word": "ethnic",
        "phonetic": "/'eθnɪk/",
        "definition": "民族的；种族的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for ethnic."
    },
    {
        "word": "plastic",
        "phonetic": "/'plæstɪk/",
        "definition": "塑料；塑料的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for plastic."
    },
    {
        "word": "organic",
        "phonetic": "/ɔː'gænɪk/",
        "definition": "有机的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for organic."
    },
    {
        "word": "witness",
        "phonetic": "/'wɪtnɪs/",
        "definition": "见证，目击；目击者",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for witness."
    },
    {
        "word": "tablet",
        "phonetic": "/'tæblɪt/",
        "definition": "药片",
        "partOfSpeech": "n.",
        "example": "Example sentence for tablet."
    },
    {
        "word": "hemisphere",
        "phonetic": "/'hemɪsfɪə/",
        "definition": "半球",
        "partOfSpeech": "n.",
        "example": "Example sentence for hemisphere."
    },
    {
        "word": "formula",
        "phonetic": "/'fɔːmjʊlə/",
        "definition": "公式，方案",
        "partOfSpeech": "n.",
        "example": "Example sentence for formula."
    },
    {
        "word": "disorder",
        "phonetic": "/dɪs'ɔːdə/",
        "definition": "骚乱，杂乱",
        "partOfSpeech": "n.",
        "example": "Example sentence for disorder."
    },
    {
        "word": "acupuncture",
        "phonetic": "/'ækjʊ,pʌŋ(k)tʃə/",
        "definition": "针灸",
        "partOfSpeech": "n.",
        "example": "Example sentence for acupuncture."
    },
    {
        "word": "sculpture",
        "phonetic": "/'skʌlptʃə/",
        "definition": "雕塑品",
        "partOfSpeech": "n.",
        "example": "Example sentence for sculpture."
    },
    {
        "word": "despite",
        "phonetic": "/dɪ'spaɪt/",
        "definition": "尽管",
        "partOfSpeech": "prep.",
        "example": "Example sentence for despite."
    },
    {
        "word": "delay",
        "phonetic": "/dɪ'leɪ/",
        "definition": "延迟",
        "partOfSpeech": "v.",
        "example": "Example sentence for delay."
    },
    {
        "word": "solar",
        "phonetic": "/'səʊlə/",
        "definition": "太阳的；太阳能的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for solar."
    },
    {
        "word": "determine",
        "phonetic": "/dɪˈtɜ:mɪn/",
        "definition": "决定",
        "partOfSpeech": "v.",
        "example": "Example sentence for determine."
    },
    {
        "word": "parliament",
        "phonetic": "/'pɑːləm(ə)nt/",
        "definition": "议会；英国议会",
        "partOfSpeech": "n.",
        "example": "Example sentence for parliament."
    },
    {
        "word": "satellite",
        "phonetic": "/'sætəlaɪt/",
        "definition": "卫星，人造卫星",
        "partOfSpeech": "n.",
        "example": "Example sentence for satellite."
    },
    {
        "word": "coastal",
        "phonetic": "/'kəʊstl/",
        "definition": "海岸的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for coastal."
    },
    {
        "word": "enterprise",
        "phonetic": "/'entəpraɪz/",
        "definition": "企业，事业",
        "partOfSpeech": "n.",
        "example": "Example sentence for enterprise."
    },
    {
        "word": "cognitive",
        "phonetic": "/ˈkɔɡnitiv/",
        "definition": "认知的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for cognitive."
    },
    {
        "word": "recognize",
        "phonetic": "/ˈrekəɡnaiz/",
        "definition": "认出，识别",
        "partOfSpeech": "v.",
        "example": "Example sentence for recognize."
    },
    {
        "word": "setting",
        "phonetic": "/'setɪŋ/",
        "definition": "环境",
        "partOfSpeech": "n.",
        "example": "Example sentence for setting."
    },
    {
        "word": "illustrate",
        "phonetic": "/'ɪləstreɪt/",
        "definition": "说明",
        "partOfSpeech": "v.",
        "example": "Example sentence for illustrate."
    },
    {
        "word": "indicate",
        "phonetic": "/'ɪndɪkeɪt/",
        "definition": "表示；指出",
        "partOfSpeech": "v.",
        "example": "Example sentence for indicate."
    },
    {
        "word": "celebrate",
        "phonetic": "/'selɪbreɪt/",
        "definition": "庆祝",
        "partOfSpeech": "v.",
        "example": "Example sentence for celebrate."
    },
    {
        "word": "comment",
        "phonetic": "/'kɒment/",
        "definition": "评论",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for comment."
    },
    {
        "word": "circus",
        "phonetic": "/'sɜːkəs/",
        "definition": "马戏团",
        "partOfSpeech": "n.",
        "example": "Example sentence for circus."
    },
    {
        "word": "purchase",
        "phonetic": "/'pɜːtʃɪs/",
        "definition": "购买",
        "partOfSpeech": "v.",
        "example": "Example sentence for purchase."
    },
    {
        "word": "clone",
        "phonetic": "/kləʊn/",
        "definition": "克隆动物（植物）；克隆",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for clone."
    },
    {
        "word": "symptom",
        "phonetic": "/'sɪm(p)təm/",
        "definition": "症状；征兆",
        "partOfSpeech": "n.",
        "example": "Example sentence for symptom."
    },
    {
        "word": "tenant",
        "phonetic": "/'tenənt/",
        "definition": "租户，房客",
        "partOfSpeech": "n.",
        "example": "Example sentence for tenant."
    },
    {
        "word": "significant",
        "phonetic": "/sɪg'nɪfɪk(ə)nt/",
        "definition": "有重大意义的；数量相当大的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for significant."
    },
    {
        "word": "regarding",
        "phonetic": "/rɪ'gɑːdɪŋ/",
        "definition": "关于",
        "partOfSpeech": "prep.",
        "example": "Example sentence for regarding."
    },
    {
        "word": "undergraduate",
        "phonetic": "/ʌndə'grædjʊət/",
        "definition": "本科生",
        "partOfSpeech": "n.",
        "example": "Example sentence for undergraduate."
    },
    {
        "word": "flu",
        "phonetic": "/fluː/",
        "definition": "流感",
        "partOfSpeech": "n.",
        "example": "Example sentence for flu."
    },
    {
        "word": "persuade",
        "phonetic": "/pə'sweɪd/",
        "definition": "说服；使信服",
        "partOfSpeech": "v.",
        "example": "Example sentence for persuade."
    },
    {
        "word": "psychology",
        "phonetic": "/saɪ'kɒlədʒɪ/",
        "definition": "心理学",
        "partOfSpeech": "n.",
        "example": "Example sentence for psychology."
    },
    {
        "word": "physics",
        "phonetic": "/'fɪzɪks/",
        "definition": "物理学",
        "partOfSpeech": "n.",
        "example": "Example sentence for physics."
    },
    {
        "word": "biology",
        "phonetic": "/baɪ'ɒlədʒɪ/",
        "definition": "生物学",
        "partOfSpeech": "n.",
        "example": "Example sentence for biology."
    },
    {
        "word": "occasion",
        "phonetic": "/ə'keɪʒ(ə)n/",
        "definition": "场合；时机",
        "partOfSpeech": "n.",
        "example": "Example sentence for occasion."
    },
    {
        "word": "opposite",
        "phonetic": "/'ɒpəzɪt/",
        "definition": "相反的；反面的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for opposite."
    },
    {
        "word": "accelerate",
        "phonetic": "/ək'seləreɪt/",
        "definition": "加速；加快",
        "partOfSpeech": "v.",
        "example": "Example sentence for accelerate."
    },
    {
        "word": "profile",
        "phonetic": "/'prəʊfaɪl/",
        "definition": "侧面轮廓；概述",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for profile."
    },
    {
        "word": "debt",
        "phonetic": "/det/",
        "definition": "债务；借款",
        "partOfSpeech": "n.",
        "example": "Example sentence for debt."
    },
    {
        "word": "grand",
        "phonetic": "/grænd/",
        "definition": "宏大的，重大的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for grand."
    },
    {
        "word": "diverse",
        "phonetic": "/daɪ'vɜːs/",
        "definition": "不同的，多种多样的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for diverse."
    },
    {
        "word": "distinguish",
        "phonetic": "/dɪ'stɪŋgwɪʃ/",
        "definition": "区分，辨别",
        "partOfSpeech": "v.",
        "example": "Example sentence for distinguish."
    },
    {
        "word": "community",
        "phonetic": "/kə'mjuːnɪtɪ/",
        "definition": "社区，团体；界",
        "partOfSpeech": "n.",
        "example": "Example sentence for community."
    },
    {
        "word": "ancient",
        "phonetic": "/'eɪnʃ(ə)nt/",
        "definition": "古老的，古代的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for ancient."
    },
    {
        "word": "antibiotics",
        "phonetic": "/ˌæntɪbaɪ'ɑtɪks/",
        "definition": "抗生素",
        "partOfSpeech": "n.(pl.)",
        "example": "Example sentence for antibiotics."
    },
    {
        "word": "unique",
        "phonetic": "/juː'niːk/",
        "definition": "独一无二的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for unique."
    },
    {
        "word": "humid",
        "phonetic": "/'hjuːmɪd/",
        "definition": "温暖潮湿的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for humid."
    },
    {
        "word": "interval",
        "phonetic": "/'ɪntəv(ə)l/",
        "definition": "间隔；间隙",
        "partOfSpeech": "n.",
        "example": "Example sentence for interval."
    },
    {
        "word": "perpetual",
        "phonetic": "/pə'petʃʊəl/",
        "definition": "持续的；终身的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for perpetual."
    },
    {
        "word": "transient",
        "phonetic": "/'trænzɪənt/",
        "definition": "短暂的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for transient."
    },
    {
        "word": "clockwise",
        "phonetic": "/'klɒkwaɪz/",
        "definition": "顺时针方向的；顺时针方向",
        "partOfSpeech": "adj./adv.",
        "example": "Example sentence for clockwise."
    },
    {
        "word": "intermediate",
        "phonetic": "/ˌɪntə'miːdɪət/",
        "definition": "中间的，中级的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for intermediate."
    },
    {
        "word": "organism",
        "phonetic": "/'ɔːg(ə)nɪz(ə)m/",
        "definition": "生物；有机体",
        "partOfSpeech": "n.",
        "example": "Example sentence for organism."
    },
    {
        "word": "parasite",
        "phonetic": "/'pærəsaɪt/",
        "definition": "寄生虫",
        "partOfSpeech": "n.",
        "example": "Example sentence for parasite."
    },
    {
        "word": "vegetation",
        "phonetic": "/vedʒɪ'teɪʃ(ə)n/",
        "definition": "植物，草木（总称）",
        "partOfSpeech": "n.",
        "example": "Example sentence for vegetation."
    },
    {
        "word": "blossom",
        "phonetic": "/'blɒs(ə)m/",
        "definition": "花朵；花簇",
        "partOfSpeech": "n.",
        "example": "Example sentence for blossom."
    },
    {
        "word": "erode",
        "phonetic": "/ɪ'rəʊd/",
        "definition": "侵蚀；逐渐毁坏",
        "partOfSpeech": "v.",
        "example": "Example sentence for erode."
    },
    {
        "word": "respective",
        "phonetic": "/rɪ'spektɪv/",
        "definition": "各自的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for respective."
    },
    {
        "word": "punctual",
        "phonetic": "/'pʌŋ(k)tʃʊəl/",
        "definition": "准时的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for punctual."
    },
    {
        "word": "spontaneous",
        "phonetic": "/spɒn'teɪnɪəs/",
        "definition": "自发的，自然的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for spontaneous."
    },
    {
        "word": "superficial",
        "phonetic": "/ˌsuːpə'fɪʃ(ə)l/",
        "definition": "肤浅的；粗略的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for superficial."
    },
    {
        "word": "vertical",
        "phonetic": "/'vɜːtɪk(ə)l/",
        "definition": "垂直的，纵向的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for vertical."
    },
    {
        "word": "waterproof",
        "phonetic": "/'wɔːtəpruːf/",
        "definition": "防水的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for waterproof."
    },
    {
        "word": "abrupt",
        "phonetic": "/ə'brʌpt/",
        "definition": "突然的；唐突的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for abrupt."
    },
    {
        "word": "composite",
        "phonetic": "/'kɒmpəzɪt/",
        "definition": "合成的；合成物",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for composite."
    },
    {
        "word": "reinforce",
        "phonetic": "/riːɪn'fɔːs/",
        "definition": "加强；加固",
        "partOfSpeech": "v.",
        "example": "Example sentence for reinforce."
    },
    {
        "word": "besiege",
        "phonetic": "/bɪ'siːdʒ/",
        "definition": "包围；围困",
        "partOfSpeech": "v.",
        "example": "Example sentence for besiege."
    },
    {
        "word": "deduce",
        "phonetic": "/dɪ'djuːs/",
        "definition": "推论，推断",
        "partOfSpeech": "v.",
        "example": "Example sentence for deduce."
    },
    {
        "word": "escalate",
        "phonetic": "/'eskəleɪt/",
        "definition": "加剧；不断恶化",
        "partOfSpeech": "v.",
        "example": "Example sentence for escalate."
    },
    {
        "word": "stagnate",
        "phonetic": "/stæg'neɪt/",
        "definition": "停滞；不发展",
        "partOfSpeech": "v.",
        "example": "Example sentence for stagnate."
    },
    {
        "word": "predominate",
        "phonetic": "/prɪ'dɒmɪneɪt/",
        "definition": "（数量上）占大多数；占主导地位",
        "partOfSpeech": "v.",
        "example": "Example sentence for predominate."
    },
    {
        "word": "inherent",
        "phonetic": "/ɪn'hɪər(ə)nt/",
        "definition": "固有的；内在的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for inherent."
    },
    {
        "word": "noteworthy",
        "phonetic": "/'nəʊtwɜːðɪ/",
        "definition": "值得注意的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for noteworthy."
    },
    {
        "word": "plausible",
        "phonetic": "/'plɔːzɪb(ə)l/",
        "definition": "有道理的；花言巧语的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for plausible."
    },
    {
        "word": "solitary",
        "phonetic": "/'sɒlɪt(ə)rɪ/",
        "definition": "独处的；孤零零的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for solitary."
    },
    {
        "word": "consolidate",
        "phonetic": "/kən'sɒlɪdeɪt/",
        "definition": "使加强；使巩固",
        "partOfSpeech": "v.",
        "example": "Example sentence for consolidate."
    },
    {
        "word": "admit",
        "phonetic": "/əd'mɪt/",
        "definition": "承认",
        "partOfSpeech": "v.",
        "example": "Example sentence for admit."
    },
    {
        "word": "capable",
        "phonetic": "/'keɪpəb(ə)l/",
        "definition": "有能力的；能干的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for capable."
    },
    {
        "word": "continent",
        "phonetic": "/'kɒntɪnənt/",
        "definition": "大陆；洲",
        "partOfSpeech": "n.",
        "example": "Example sentence for continent."
    },
    {
        "word": "inertia",
        "phonetic": "/ɪ'nɜːʃə/",
        "definition": "惯性；惰性",
        "partOfSpeech": "n.",
        "example": "Example sentence for inertia."
    },
    {
        "word": "device",
        "phonetic": "/dɪ'vaɪs/",
        "definition": "设备；装置",
        "partOfSpeech": "n.",
        "example": "Example sentence for device."
    },
    {
        "word": "devise",
        "phonetic": "/dɪ'vaɪz/",
        "definition": "发明；设想",
        "partOfSpeech": "v.",
        "example": "Example sentence for devise."
    },
    {
        "word": "collective",
        "phonetic": "/kə'lektɪv/",
        "definition": "集体的；共同的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for collective."
    },
    {
        "word": "contract",
        "phonetic": "/kənˈtrækt/ /ˈkɒntrækt/",
        "definition": "缩小；感染；合同",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for contract."
    },
    {
        "word": "contest",
        "phonetic": "/'kɒntest/",
        "definition": "比赛；竞赛",
        "partOfSpeech": "n.",
        "example": "Example sentence for contest."
    },
    {
        "word": "congress",
        "phonetic": "/'kɒŋgres/",
        "definition": "代表大会；国会",
        "partOfSpeech": "n.",
        "example": "Example sentence for congress."
    },
    {
        "word": "tactic",
        "phonetic": "/'tæktɪk/",
        "definition": "策略；战术",
        "partOfSpeech": "n.",
        "example": "Example sentence for tactic."
    },
    {
        "word": "metropolitan",
        "phonetic": "/metrə'pɒlɪt(ə)n/",
        "definition": "大城市的；大都会的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for metropolitan."
    },
    {
        "word": "rescue",
        "phonetic": "/'reskjuː/",
        "definition": "救援；营救",
        "partOfSpeech": "v.",
        "example": "Example sentence for rescue."
    },
    {
        "word": "bureau",
        "phonetic": "/'bjʊərəʊ/",
        "definition": "局；科",
        "partOfSpeech": "n.",
        "example": "Example sentence for bureau."
    },
    {
        "word": "maximum",
        "phonetic": "/ˈmæksɪməm/",
        "definition": "最大量；最大的，最高的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for maximum."
    },
    {
        "word": "cope",
        "phonetic": "/kəʊp/",
        "definition": "处理；应付",
        "partOfSpeech": "v.",
        "example": "Example sentence for cope."
    },
    {
        "word": "route",
        "phonetic": "/ruːt/",
        "definition": "固定路线",
        "partOfSpeech": "n.",
        "example": "Example sentence for route."
    },
    {
        "word": "raw",
        "phonetic": "/rɔː/",
        "definition": "未经加工的；原始的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for raw."
    },
    {
        "word": "stale",
        "phonetic": "/steɪl/",
        "definition": "不新鲜的；老掉牙的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for stale."
    },
    {
        "word": "pyramid",
        "phonetic": "/'pɪrəmɪd/",
        "definition": "金字塔",
        "partOfSpeech": "n.",
        "example": "Example sentence for pyramid."
    },
    {
        "word": "remote",
        "phonetic": "/rɪ'məʊt/",
        "definition": "遥远的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for remote."
    },
    {
        "word": "ratio",
        "phonetic": "/'reɪʃɪəʊ/",
        "definition": "比率；比例",
        "partOfSpeech": "n.",
        "example": "Example sentence for ratio."
    },
    {
        "word": "rhythm",
        "phonetic": "/'rɪð(ə)m/",
        "definition": "节奏",
        "partOfSpeech": "n.",
        "example": "Example sentence for rhythm."
    },
    {
        "word": "ventilate",
        "phonetic": "/'ventɪleɪt/",
        "definition": "使通风；公开表达（感情/意见）",
        "partOfSpeech": "v.",
        "example": "Example sentence for ventilate."
    },
    {
        "word": "velocity",
        "phonetic": "/vɪ'lɒsɪtɪ/",
        "definition": "速度",
        "partOfSpeech": "n.",
        "example": "Example sentence for velocity."
    },
    {
        "word": "clarity",
        "phonetic": "/'klærɪtɪ/",
        "definition": "清晰",
        "partOfSpeech": "n.",
        "example": "Example sentence for clarity."
    },
    {
        "word": "edible",
        "phonetic": "/'edɪb(ə)l/",
        "definition": "可食用的；能吃的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for edible."
    },
    {
        "word": "incredible",
        "phonetic": "/ɪn'kredɪb(ə)l/",
        "definition": "难以置信的；极好的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for incredible."
    },
    {
        "word": "sinister",
        "phonetic": "/'sɪnɪstə/",
        "definition": "邪恶的；阴险的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for sinister."
    },
    {
        "word": "propel",
        "phonetic": "/prə'pel/",
        "definition": "推动；驱使",
        "partOfSpeech": "v.",
        "example": "Example sentence for propel."
    },
    {
        "word": "trace",
        "phonetic": "/treɪs/",
        "definition": "追溯；踪迹",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for trace."
    },
    {
        "word": "sentiment",
        "phonetic": "/'sentɪm(ə)nt/",
        "definition": "观点；情绪",
        "partOfSpeech": "n.",
        "example": "Example sentence for sentiment."
    },
    {
        "word": "reassure",
        "phonetic": "/riːə'ʃʊə/",
        "definition": "使安心；使消除疑虑",
        "partOfSpeech": "v.",
        "example": "Example sentence for reassure."
    },
    {
        "word": "overlook",
        "phonetic": "/əʊvə'lʊk/",
        "definition": "俯瞰；忽视",
        "partOfSpeech": "v.",
        "example": "Example sentence for overlook."
    },
    {
        "word": "harmony",
        "phonetic": "/'hɑːmənɪ/",
        "definition": "和睦；和谐",
        "partOfSpeech": "n.",
        "example": "Example sentence for harmony."
    },
    {
        "word": "signify",
        "phonetic": "/'sɪgnɪfaɪ/",
        "definition": "表示；预示",
        "partOfSpeech": "v.",
        "example": "Example sentence for signify."
    },
    {
        "word": "testify",
        "phonetic": "/'testɪfaɪ/",
        "definition": "作证；证明",
        "partOfSpeech": "v.",
        "example": "Example sentence for testify."
    },
    {
        "word": "specify",
        "phonetic": "/'spesɪfaɪ/",
        "definition": "详述；指定",
        "partOfSpeech": "v.",
        "example": "Example sentence for specify."
    },
    {
        "word": "temporary",
        "phonetic": "/'temp(ə)rərɪ/",
        "definition": "临时的；暂时的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for temporary."
    },
    {
        "word": "culminate",
        "phonetic": "/'kʌlmɪneɪt/",
        "definition": "以...告终；（在某一点）结束",
        "partOfSpeech": "v.",
        "example": "Example sentence for culminate."
    },
    {
        "word": "irritate",
        "phonetic": "/'ɪrɪteɪt/",
        "definition": "使烦恼；激怒",
        "partOfSpeech": "v.",
        "example": "Example sentence for irritate."
    },
    {
        "word": "headline",
        "phonetic": "/'hedlaɪn/",
        "definition": "标题；大字标题",
        "partOfSpeech": "n.",
        "example": "Example sentence for headline."
    },
    {
        "word": "scenario",
        "phonetic": "/sɪ'nɑːrɪəʊ/",
        "definition": "可能发生的情况",
        "partOfSpeech": "n.",
        "example": "Example sentence for scenario."
    },
    {
        "word": "correlate",
        "phonetic": "/'kɒrəleɪt/",
        "definition": "相互关联",
        "partOfSpeech": "v.",
        "example": "Example sentence for correlate."
    },
    {
        "word": "awful",
        "phonetic": "/'ɔːfʊl/",
        "definition": "糟糕的；可怕的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for awful."
    },
    {
        "word": "conscientious",
        "phonetic": "/ˌkɒnʃɪ'enʃəs/",
        "definition": "认真的；一丝不苟的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for conscientious."
    },
    {
        "word": "incur",
        "phonetic": "/ɪn'kɜː/",
        "definition": "遭受；引起",
        "partOfSpeech": "v.",
        "example": "Example sentence for incur."
    },
    {
        "word": "indebted",
        "phonetic": "/ɪn'detɪd/",
        "definition": "负债的；感激的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for indebted."
    },
    {
        "word": "miniature",
        "phonetic": "/'mɪnɪtʃə/",
        "definition": "微小的模型；很小的；微型的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for miniature."
    },
    {
        "word": "sanitation",
        "phonetic": "/sænɪ'teɪʃ(ə)n/",
        "definition": "公共卫生",
        "partOfSpeech": "n.",
        "example": "Example sentence for sanitation."
    },
    {
        "word": "dilute",
        "phonetic": "/daɪ'l(j)uːt/",
        "definition": "稀释；冲淡",
        "partOfSpeech": "v.",
        "example": "Example sentence for dilute."
    },
    {
        "word": "municipal",
        "phonetic": "/mjʊ'nɪsɪp(ə)l/",
        "definition": "市政的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for municipal."
    },
    {
        "word": "rational",
        "phonetic": "/'ræʃ(ə)n(ə)l/",
        "definition": "合理的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for rational."
    },
    {
        "word": "mammal",
        "phonetic": "/'mæm(ə)l/",
        "definition": "哺乳动物",
        "partOfSpeech": "n.",
        "example": "Example sentence for mammal."
    },
    {
        "word": "grain",
        "phonetic": "/greɪn/",
        "definition": "谷物；粮食",
        "partOfSpeech": "n.",
        "example": "Example sentence for grain."
    },
    {
        "word": "sovereign",
        "phonetic": "/'sɒvrɪn/",
        "definition": "君主；有主权的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for sovereign."
    },
    {
        "word": "distill",
        "phonetic": "/dis'til/",
        "definition": "（=distil）蒸馏；提炼",
        "partOfSpeech": "v.",
        "example": "Example sentence for distill."
    },
    {
        "word": "arrange",
        "phonetic": "/ə'reɪn(d)ʒ/",
        "definition": "安排；整理；筹备",
        "partOfSpeech": "v.",
        "example": "Example sentence for arrange."
    },
    {
        "word": "imperative",
        "phonetic": "/ɪm'perətɪv/",
        "definition": "命令的，必要的；祈使的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for imperative."
    },
    {
        "word": "pending",
        "phonetic": "/ˈpendɪŋ/",
        "definition": "待定的，即将发生的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for pending."
    },
    {
        "word": "pendulum",
        "phonetic": "/'pendjʊləm/",
        "definition": "钟摆",
        "partOfSpeech": "n.",
        "example": "Example sentence for pendulum."
    },
    {
        "word": "fabric",
        "phonetic": "/'fæbrɪk/",
        "definition": "（社会/机构）结构；织物，布料",
        "partOfSpeech": "n.",
        "example": "Example sentence for fabric."
    },
    {
        "word": "reconcile",
        "phonetic": "/'rek(ə)nsaɪl/",
        "definition": "使一致；调和",
        "partOfSpeech": "v.",
        "example": "Example sentence for reconcile."
    },
    {
        "word": "retreat",
        "phonetic": "/rɪ'triːt/",
        "definition": "撤退；后退；隐居处",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for retreat."
    },
    {
        "word": "peninsula",
        "phonetic": "/pɪ'nɪnsjʊlə/",
        "definition": "半岛",
        "partOfSpeech": "n.",
        "example": "Example sentence for peninsula."
    },
    {
        "word": "malpractice",
        "phonetic": "/mæl'præktɪs/",
        "definition": "玩忽职守；渎职",
        "partOfSpeech": "n.",
        "example": "Example sentence for malpractice."
    },
    {
        "word": "terrace",
        "phonetic": "/'terəs/",
        "definition": "露天平台",
        "partOfSpeech": "n.",
        "example": "Example sentence for terrace."
    },
    {
        "word": "sequence",
        "phonetic": "/'si:kw(ə)ns/",
        "definition": "顺序",
        "partOfSpeech": "n.",
        "example": "Example sentence for sequence."
    },
    {
        "word": "subsequent",
        "phonetic": "/'sʌbsɪkw(ə)nt/",
        "definition": "随后的，后来的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for subsequent."
    },
    {
        "word": "consequent",
        "phonetic": "/'kɒnsɪkw(ə)nt/",
        "definition": "随之而来的；作为结果的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for consequent."
    },
    {
        "word": "consequence",
        "phonetic": "/'kɒnsɪkw(ə)ns/",
        "definition": "结果，影响",
        "partOfSpeech": "n.",
        "example": "Example sentence for consequence."
    },
    {
        "word": "conspicuous",
        "phonetic": "/kən'spɪkjʊəs/",
        "definition": "显眼的；惹人注意的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for conspicuous."
    },
    {
        "word": "denounce",
        "phonetic": "/dɪ'naʊns/",
        "definition": "谴责；斥责",
        "partOfSpeech": "v.",
        "example": "Example sentence for denounce."
    },
    {
        "word": "deprive",
        "phonetic": "/dɪ'praɪv/",
        "definition": "剥夺",
        "partOfSpeech": "v.",
        "example": "Example sentence for deprive."
    },
    {
        "word": "devastate",
        "phonetic": "/'devəsteɪt/",
        "definition": "摧毁；毁坏",
        "partOfSpeech": "v.",
        "example": "Example sentence for devastate."
    },
    {
        "word": "deter",
        "phonetic": "/dɪ'tɜː/",
        "definition": "制止；威慑",
        "partOfSpeech": "v.",
        "example": "Example sentence for deter."
    },
    {
        "word": "extraordinary",
        "phonetic": "/ˌɛkstrə'ɔdɪri/",
        "definition": "不平常的；非凡的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for extraordinary."
    },
    {
        "word": "overstate",
        "phonetic": "/əʊvə'steɪt/",
        "definition": "夸张，夸大",
        "partOfSpeech": "v.",
        "example": "Example sentence for overstate."
    },
    {
        "word": "downgrade",
        "phonetic": "/'daʊngreɪd/",
        "definition": "降级；降低",
        "partOfSpeech": "v.",
        "example": "Example sentence for downgrade."
    },
    {
        "word": "upgrade",
        "phonetic": "/ʌp'greɪd/",
        "definition": "升级，提升",
        "partOfSpeech": "v.",
        "example": "Example sentence for upgrade."
    },
    {
        "word": "forthcoming",
        "phonetic": "/fɔːθ'kʌmɪŋ/",
        "definition": "即将来临的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for forthcoming."
    },
    {
        "word": "staple",
        "phonetic": "/'steɪp(ə)l/",
        "definition": "主要产品；主要的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for staple."
    },
    {
        "word": "breed",
        "phonetic": "/briːd/",
        "definition": "饲养，繁殖，产生；品种",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for breed."
    },
    {
        "word": "bully",
        "phonetic": "/'bʊlɪ/",
        "definition": "欺负；霸凌者",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for bully."
    },
    {
        "word": "dim",
        "phonetic": "/dɪm/",
        "definition": "昏暗的，模糊的；愚蠢的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for dim."
    },
    {
        "word": "shrink",
        "phonetic": "/ʃrɪŋk/",
        "definition": "收缩，缩小",
        "partOfSpeech": "v.",
        "example": "Example sentence for shrink."
    },
    {
        "word": "cardinal",
        "phonetic": "/'kɑːd(ɪ)n(ə)l/",
        "definition": "基本的，主要的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for cardinal."
    },
    {
        "word": "tedious",
        "phonetic": "/'tiːdɪəs/",
        "definition": "冗长的；单调乏味的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for tedious."
    },
    {
        "word": "symbolize",
        "phonetic": "/ˈsɪmbəˌlaɪz/",
        "definition": "象征，代表",
        "partOfSpeech": "v.",
        "example": "Example sentence for symbolize."
    },
    {
        "word": "reveal",
        "phonetic": "/rɪ'viːl/",
        "definition": "揭露，揭示",
        "partOfSpeech": "v.",
        "example": "Example sentence for reveal."
    },
    {
        "word": "refrain",
        "phonetic": "/rɪˈfreɪn/",
        "definition": "抑制，克制",
        "partOfSpeech": "v.",
        "example": "Example sentence for refrain."
    },
    {
        "word": "restrain",
        "phonetic": "/rɪˈstreɪn/",
        "definition": "抑制，压抑",
        "partOfSpeech": "v.",
        "example": "Example sentence for restrain."
    },
    {
        "word": "accustom",
        "phonetic": "/ə'kʌstəm/",
        "definition": "使习惯，使适应",
        "partOfSpeech": "v.",
        "example": "Example sentence for accustom."
    },
    {
        "word": "coordinate",
        "phonetic": "/kəuˈɔ:dineit/",
        "definition": "使协调；使相互配合",
        "partOfSpeech": "v.",
        "example": "Example sentence for coordinate."
    },
    {
        "word": "comprehend",
        "phonetic": "/kɒmprɪ'hend/",
        "definition": "理解",
        "partOfSpeech": "v.",
        "example": "Example sentence for comprehend."
    },
    {
        "word": "relish",
        "phonetic": "/'relɪʃ/",
        "definition": "期待；享受",
        "partOfSpeech": "v.",
        "example": "Example sentence for relish."
    },
    {
        "word": "abide",
        "phonetic": "/ə'baɪd/",
        "definition": "容忍；逗留",
        "partOfSpeech": "v.",
        "example": "Example sentence for abide."
    },
    {
        "word": "offend",
        "phonetic": "/ə'fend/",
        "definition": "冒犯",
        "partOfSpeech": "v.",
        "example": "Example sentence for offend."
    },
    {
        "word": "appease",
        "phonetic": "/ə'piːz/",
        "definition": "平息；安抚",
        "partOfSpeech": "v.",
        "example": "Example sentence for appease."
    },
    {
        "word": "thermal",
        "phonetic": "/'θɜ:ml/",
        "definition": "保暖的；热的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for thermal."
    },
    {
        "word": "ascertain",
        "phonetic": "/ˌæsə'teɪn/",
        "definition": "查明；弄清",
        "partOfSpeech": "v.",
        "example": "Example sentence for ascertain."
    },
    {
        "word": "ridicule",
        "phonetic": "/'rɪdɪkjuːl/",
        "definition": "嘲笑；奚落",
        "partOfSpeech": "v.",
        "example": "Example sentence for ridicule."
    },
    {
        "word": "exclaim",
        "phonetic": "/ɪk'skleɪm/",
        "definition": "惊叫；呼喊",
        "partOfSpeech": "v.",
        "example": "Example sentence for exclaim."
    },
    {
        "word": "soar",
        "phonetic": "/sɔː/",
        "definition": "高飞；激增",
        "partOfSpeech": "v.",
        "example": "Example sentence for soar."
    },
    {
        "word": "stagger",
        "phonetic": "/'stægə/",
        "definition": "蹒跚；使震惊",
        "partOfSpeech": "v.",
        "example": "Example sentence for stagger."
    },
    {
        "word": "discard",
        "phonetic": "/dɪ'skɑːd/",
        "definition": "抛弃；丢弃",
        "partOfSpeech": "v.",
        "example": "Example sentence for discard."
    },
    {
        "word": "expel",
        "phonetic": "/ɪk'spel/",
        "definition": "驱逐；开除",
        "partOfSpeech": "v.",
        "example": "Example sentence for expel."
    },
    {
        "word": "speculate",
        "phonetic": "/'spekjʊleɪt/",
        "definition": "推测，猜测；投机",
        "partOfSpeech": "v.",
        "example": "Example sentence for speculate."
    },
    {
        "word": "dispose",
        "phonetic": "/dɪ'spəʊz/",
        "definition": "布置，安排",
        "partOfSpeech": "v.",
        "example": "Example sentence for dispose."
    },
    {
        "word": "dispose of",
        "phonetic": "/dɪˈspəʊz ɒv/",
        "definition": "处理；去除",
        "partOfSpeech": "v.",
        "example": "Example sentence for dispose of."
    },
    {
        "word": "counteract",
        "phonetic": "/kaʊntər'ækt/",
        "definition": "抵制；抵消",
        "partOfSpeech": "v.",
        "example": "Example sentence for counteract."
    },
    {
        "word": "disregard",
        "phonetic": "/dɪsrɪ'gɑːd/",
        "definition": "忽视；漠视",
        "partOfSpeech": "v.",
        "example": "Example sentence for disregard."
    },
    {
        "word": "contrive",
        "phonetic": "/kən'traɪv/",
        "definition": "设法做到",
        "partOfSpeech": "v.",
        "example": "Example sentence for contrive."
    },
    {
        "word": "evacuate",
        "phonetic": "/ɪ'vækjʊeɪt/",
        "definition": "疏散；转移",
        "partOfSpeech": "v.",
        "example": "Example sentence for evacuate."
    },
    {
        "word": "withstand",
        "phonetic": "/wɪð'stænd/",
        "definition": "承受；经受住",
        "partOfSpeech": "v.",
        "example": "Example sentence for withstand."
    },
    {
        "word": "sprawl",
        "phonetic": "/sprɔ:l/",
        "definition": "蔓延；伸开四肢坐或躺；（城市）蔓延",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for sprawl."
    },
    {
        "word": "nourish",
        "phonetic": "/'nʌrɪʃ/",
        "definition": "抚养；滋养",
        "partOfSpeech": "v.",
        "example": "Example sentence for nourish."
    },
    {
        "word": "contaminate",
        "phonetic": "/kən'tæmɪneɪt/",
        "definition": "污染；弄脏",
        "partOfSpeech": "v.",
        "example": "Example sentence for contaminate."
    },
    {
        "word": "compress",
        "phonetic": "/kəm'pres/",
        "definition": "压缩，精简",
        "partOfSpeech": "v.",
        "example": "Example sentence for compress."
    },
    {
        "word": "convene",
        "phonetic": "/kən'viːn/",
        "definition": "召开，召集",
        "partOfSpeech": "v.",
        "example": "Example sentence for convene."
    },
    {
        "word": "dispatch",
        "phonetic": "/disˈpætʃ/",
        "definition": "派遣；发出",
        "partOfSpeech": "v.",
        "example": "Example sentence for dispatch."
    },
    {
        "word": "fabricate",
        "phonetic": "/'fæbrɪkeɪt/",
        "definition": "编造；制造",
        "partOfSpeech": "v.",
        "example": "Example sentence for fabricate."
    },
    {
        "word": "disperse",
        "phonetic": "/dɪ'spɜːs/",
        "definition": "使分散，散开",
        "partOfSpeech": "v.",
        "example": "Example sentence for disperse."
    },
    {
        "word": "saturate",
        "phonetic": "/'sætʃəreɪt/",
        "definition": "浸透；使充满",
        "partOfSpeech": "v.",
        "example": "Example sentence for saturate."
    },
    {
        "word": "proclaim",
        "phonetic": "/prə'kleɪm/",
        "definition": "宣布；声明",
        "partOfSpeech": "v.",
        "example": "Example sentence for proclaim."
    },
    {
        "word": "dismantle",
        "phonetic": "/dɪs'mænt(ə)l/",
        "definition": "拆开；拆卸",
        "partOfSpeech": "v.",
        "example": "Example sentence for dismantle."
    },
    {
        "word": "assemble",
        "phonetic": "/ə'semb(ə)l/",
        "definition": "集合；收集",
        "partOfSpeech": "v.",
        "example": "Example sentence for assemble."
    },
    {
        "word": "fluctuate",
        "phonetic": "/'flʌktʃʊeɪt/",
        "definition": "波动",
        "partOfSpeech": "v.",
        "example": "Example sentence for fluctuate."
    },
    {
        "word": "conceive",
        "phonetic": "/kən'siːv/",
        "definition": "想像，构想；怀孕",
        "partOfSpeech": "v.",
        "example": "Example sentence for conceive."
    },
    {
        "word": "antagonism",
        "phonetic": "/æn'tæg(ə)nɪz(ə)m/",
        "definition": "对抗情绪，对立",
        "partOfSpeech": "n.",
        "example": "Example sentence for antagonism."
    },
    {
        "word": "subjective",
        "phonetic": "/səb'dʒektɪv/",
        "definition": "主观的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for subjective."
    },
    {
        "word": "appal",
        "phonetic": "/ə'pɔːl/",
        "definition": "使震惊；使惊骇",
        "partOfSpeech": "v.",
        "example": "Example sentence for appal."
    },
    {
        "word": "dismay",
        "phonetic": "/dɪs'meɪ/",
        "definition": "使惊愕；惊愕；灰心",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for dismay."
    },
    {
        "word": "anguish",
        "phonetic": "/'æŋgwɪʃ/",
        "definition": "痛苦；苦恼",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for anguish."
    },
    {
        "word": "illusion",
        "phonetic": "/ɪ'l(j)uːʒ(ə)n/",
        "definition": "幻想",
        "partOfSpeech": "n.",
        "example": "Example sentence for illusion."
    },
    {
        "word": "complacent",
        "phonetic": "/kəm'pleɪs(ə)nt/",
        "definition": "自鸣得意的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for complacent."
    },
    {
        "word": "indignant",
        "phonetic": "/ɪn'dɪgnənt/",
        "definition": "愤怒的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for indignant."
    },
    {
        "word": "malice",
        "phonetic": "/'mælɪs/",
        "definition": "恶意",
        "partOfSpeech": "n.",
        "example": "Example sentence for malice."
    },
    {
        "word": "restless",
        "phonetic": "/'res(t)lɪs/",
        "definition": "坐立不安的；不耐烦的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for restless."
    },
    {
        "word": "tentative",
        "phonetic": "/'tentətɪv/",
        "definition": "不确定的；踌躇的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for tentative."
    },
    {
        "word": "considerate",
        "phonetic": "/kən'sɪd(ə)rət/",
        "definition": "考虑周到的，体贴的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for considerate."
    },
    {
        "word": "integrity",
        "phonetic": "/ɪn'tegrɪtɪ/",
        "definition": "正直；诚实",
        "partOfSpeech": "n.",
        "example": "Example sentence for integrity."
    },
    {
        "word": "benevolent",
        "phonetic": "/bɪ'nev(ə)l(ə)nt/",
        "definition": "仁慈的，慈善的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for benevolent."
    },
    {
        "word": "lenient",
        "phonetic": "/'liːnɪənt/",
        "definition": "宽大的；宽容的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for lenient."
    },
    {
        "word": "allege",
        "phonetic": "/ə'ledʒ/",
        "definition": "断言；声称",
        "partOfSpeech": "v.",
        "example": "Example sentence for allege."
    },
    {
        "word": "concede",
        "phonetic": "/kən'siːd/",
        "definition": "承认；让步",
        "partOfSpeech": "v.",
        "example": "Example sentence for concede."
    },
    {
        "word": "converse",
        "phonetic": "/kən'vɜːs/ /'kənvɜːs/",
        "definition": "交谈；相反的；反面",
        "partOfSpeech": "v./adj./n.",
        "example": "Example sentence for converse."
    },
    {
        "word": "compliment",
        "phonetic": "/'kɒmplɪm(ə)nt/",
        "definition": "赞扬；称赞",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for compliment."
    },
    {
        "word": "complement",
        "phonetic": "/'kɒmplɪm(ə)nt/",
        "definition": "补充；补充物",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for complement."
    },
    {
        "word": "greed",
        "phonetic": "/griːd/",
        "definition": "贪婪；贪心",
        "partOfSpeech": "n.",
        "example": "Example sentence for greed."
    },
    {
        "word": "temperament",
        "phonetic": "/'temp(ə)rəm(ə)nt/",
        "definition": "气质；性情",
        "partOfSpeech": "n.",
        "example": "Example sentence for temperament."
    },
    {
        "word": "peculiar",
        "phonetic": "/pɪ'kjuːlɪə/",
        "definition": "怪异的；特殊的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for peculiar."
    },
    {
        "word": "hypocrisy",
        "phonetic": "/hɪ'pɒkrɪsɪ/",
        "definition": "虚伪，伪善",
        "partOfSpeech": "n.",
        "example": "Example sentence for hypocrisy."
    },
    {
        "word": "hypocritical",
        "phonetic": "/ˌhɪpəˈkrɪtɪkəl/",
        "definition": "虚伪的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for hypocritical."
    },
    {
        "word": "insane",
        "phonetic": "/ɪn'seɪn/",
        "definition": "神经错乱的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for insane."
    },
    {
        "word": "vulgar",
        "phonetic": "/'vʌlgə/",
        "definition": "粗俗的；庸俗的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for vulgar."
    },
    {
        "word": "agitate",
        "phonetic": "/'ædʒɪteɪt/",
        "definition": "煽动；激怒",
        "partOfSpeech": "v.",
        "example": "Example sentence for agitate."
    },
    {
        "word": "console",
        "phonetic": "/kən'səʊl/",
        "definition": "安慰",
        "partOfSpeech": "v.",
        "example": "Example sentence for console."
    },
    {
        "word": "soothe",
        "phonetic": "/suːð/",
        "definition": "安慰；缓和",
        "partOfSpeech": "v.",
        "example": "Example sentence for soothe."
    },
    {
        "word": "pesticide",
        "phonetic": "/'pestɪsaɪd/",
        "definition": "杀虫剂",
        "partOfSpeech": "n.",
        "example": "Example sentence for pesticide."
    },
    {
        "word": "cushion",
        "phonetic": "/'kʊʃ(ə)n/",
        "definition": "垫子；缓冲；减轻...的影响",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for cushion."
    },
    {
        "word": "cosmetics",
        "phonetic": "/kɑz'mɛtɪks/",
        "definition": "化妆品",
        "partOfSpeech": "n.(pl.)",
        "example": "Example sentence for cosmetics."
    },
    {
        "word": "appetite",
        "phonetic": "/'æpɪtaɪt/",
        "definition": "胃口，欲望",
        "partOfSpeech": "n.",
        "example": "Example sentence for appetite."
    },
    {
        "word": "costume",
        "phonetic": "/'kɒstjuːm/",
        "definition": "服装；戏服",
        "partOfSpeech": "n.",
        "example": "Example sentence for costume."
    },
    {
        "word": "panorama",
        "phonetic": "/pænə'rɑːmə/",
        "definition": "全景",
        "partOfSpeech": "n.",
        "example": "Example sentence for panorama."
    },
    {
        "word": "reservoir",
        "phonetic": "/'rezəvwɑ: (r)/",
        "definition": "蓄水池",
        "partOfSpeech": "n.",
        "example": "Example sentence for reservoir."
    },
    {
        "word": "mansion",
        "phonetic": "/'mænʃ(ə)n/",
        "definition": "公馆；宅邸",
        "partOfSpeech": "n.",
        "example": "Example sentence for mansion."
    },
    {
        "word": "pilot",
        "phonetic": "/'paɪlət/",
        "definition": "飞行员；试点的；实验性的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for pilot."
    },
    {
        "word": "senate",
        "phonetic": "/'senɪt/",
        "definition": "参议院",
        "partOfSpeech": "n.",
        "example": "Example sentence for senate."
    },
    {
        "word": "customs",
        "phonetic": "/ˈkʌstəmz/",
        "definition": "海关",
        "partOfSpeech": "n.",
        "example": "Example sentence for customs."
    },
    {
        "word": "overthrow",
        "phonetic": "/əʊvə'θrəʊ/",
        "definition": "推翻",
        "partOfSpeech": "v.",
        "example": "Example sentence for overthrow."
    },
    {
        "word": "flourish",
        "phonetic": "/'flʌrɪʃ/",
        "definition": "繁荣；茁壮成长",
        "partOfSpeech": "v.",
        "example": "Example sentence for flourish."
    },
    {
        "word": "dissident",
        "phonetic": "/'dɪsɪd(ə)nt/",
        "definition": "持不同政见者",
        "partOfSpeech": "n.",
        "example": "Example sentence for dissident."
    },
    {
        "word": "allowance",
        "phonetic": "/ə'laʊəns/",
        "definition": "津贴；补助",
        "partOfSpeech": "n.",
        "example": "Example sentence for allowance."
    },
    {
        "word": "lucrative",
        "phonetic": "/'luːkrətɪv/",
        "definition": "获利多的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for lucrative."
    },
    {
        "word": "commodity",
        "phonetic": "/kə'mɒdɪtɪ/",
        "definition": "商品",
        "partOfSpeech": "n.",
        "example": "Example sentence for commodity."
    },
    {
        "word": "lease",
        "phonetic": "/liːs/",
        "definition": "租用；租约",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for lease."
    },
    {
        "word": "comic",
        "phonetic": "/'kɒmɪk/",
        "definition": "喜剧的；滑稽的；连环漫画",
        "partOfSpeech": "adj./n.",
        "example": "Example sentence for comic."
    },
    {
        "word": "constitution",
        "phonetic": "/kɒnstɪ'tjuːʃ(ə)n/",
        "definition": "宪法；章程",
        "partOfSpeech": "n.",
        "example": "Example sentence for constitution."
    },
    {
        "word": "statute",
        "phonetic": "/'stætju:t/",
        "definition": "法令",
        "partOfSpeech": "n.",
        "example": "Example sentence for statute."
    },
    {
        "word": "loophole",
        "phonetic": "/'luːphəʊl/",
        "definition": "（法律）漏洞，空子",
        "partOfSpeech": "n.",
        "example": "Example sentence for loophole."
    },
    {
        "word": "interrogate",
        "phonetic": "/ɪn'terəgeɪt/",
        "definition": "审问；讯问",
        "partOfSpeech": "v.",
        "example": "Example sentence for interrogate."
    },
    {
        "word": "indict",
        "phonetic": "/in'dait/",
        "definition": "控告；起诉",
        "partOfSpeech": "v.",
        "example": "Example sentence for indict."
    },
    {
        "word": "persecute",
        "phonetic": "/'pɜːsɪkjuːt/",
        "definition": "起诉；控告",
        "partOfSpeech": "v.",
        "example": "Example sentence for persecute."
    },
    {
        "word": "verdict",
        "phonetic": "/'vɜːdɪkt/",
        "definition": "裁决",
        "partOfSpeech": "n.",
        "example": "Example sentence for verdict."
    },
    {
        "word": "patent",
        "phonetic": "/'pæt(ə)nt/",
        "definition": "专利权；有专利权的；获得专利权",
        "partOfSpeech": "n./adj./v.",
        "example": "Example sentence for patent."
    },
    {
        "word": "violate",
        "phonetic": "/'vaɪəleɪt/",
        "definition": "违反",
        "partOfSpeech": "v.",
        "example": "Example sentence for violate."
    },
    {
        "word": "diabetes",
        "phonetic": "/ˌdaɪə'biːtiːz/",
        "definition": "糖尿病",
        "partOfSpeech": "n.",
        "example": "Example sentence for diabetes."
    },
    {
        "word": "plague",
        "phonetic": "/pleɪg/",
        "definition": "瘟疫；灾难",
        "partOfSpeech": "n.",
        "example": "Example sentence for plague."
    },
    {
        "word": "prescribe",
        "phonetic": "/prɪ'skraɪb/",
        "definition": "开处方",
        "partOfSpeech": "v.",
        "example": "Example sentence for prescribe."
    },
    {
        "word": "inject",
        "phonetic": "/ɪn'dʒekt/",
        "definition": "给...注射；投入（资金/时间）",
        "partOfSpeech": "v.",
        "example": "Example sentence for inject."
    },
    {
        "word": "rehabilitate",
        "phonetic": "/riːhə'bɪlɪteɪt/",
        "definition": "恢复...名誉；修复",
        "partOfSpeech": "v.",
        "example": "Example sentence for rehabilitate."
    },
    {
        "word": "feeble",
        "phonetic": "/'fiːb(ə)l/",
        "definition": "虚弱的；无力的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for feeble."
    },
    {
        "word": "immense",
        "phonetic": "/ɪ'mens/",
        "definition": "极大的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for immense."
    },
    {
        "word": "moist",
        "phonetic": "/mɒɪst/",
        "definition": "湿润的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for moist."
    },
    {
        "word": "apparatus",
        "phonetic": "/ˌæpə'reɪtəs/",
        "definition": "仪器",
        "partOfSpeech": "n.",
        "example": "Example sentence for apparatus."
    },
    {
        "word": "arithmetic",
        "phonetic": "/ə'rɪθmətɪk/",
        "definition": "算术；计算",
        "partOfSpeech": "n.",
        "example": "Example sentence for arithmetic."
    },
    {
        "word": "conjunction",
        "phonetic": "/kən'dʒʌŋ(k)ʃ(ə)n/",
        "definition": "同时发生",
        "partOfSpeech": "n.",
        "example": "Example sentence for conjunction."
    },
    {
        "word": "assimilate",
        "phonetic": "/ə'sɪmɪleɪt/",
        "definition": "同化",
        "partOfSpeech": "v.",
        "example": "Example sentence for assimilate."
    },
    {
        "word": "dissertation",
        "phonetic": "/ˌdɪsə'teɪʃ(ə)n/",
        "definition": "专题论文",
        "partOfSpeech": "n.",
        "example": "Example sentence for dissertation."
    },
    {
        "word": "manuscript",
        "phonetic": "/'mænjʊskrɪpt/",
        "definition": "手稿",
        "partOfSpeech": "n.",
        "example": "Example sentence for manuscript."
    },
    {
        "word": "symphony",
        "phonetic": "/'sɪmf(ə)nɪ/",
        "definition": "交响乐",
        "partOfSpeech": "n.",
        "example": "Example sentence for symphony."
    },
    {
        "word": "compile",
        "phonetic": "/kəm'paɪl/",
        "definition": "编写；编纂",
        "partOfSpeech": "v.",
        "example": "Example sentence for compile."
    },
    {
        "word": "episode",
        "phonetic": "/'epɪsəʊd/",
        "definition": "片段；一段经历",
        "partOfSpeech": "n.",
        "example": "Example sentence for episode."
    },
    {
        "word": "analogy",
        "phonetic": "/ə'nælədʒɪ/",
        "definition": "类比；比喻",
        "partOfSpeech": "n.",
        "example": "Example sentence for analogy."
    },
    {
        "word": "porcelain",
        "phonetic": "/'pɔːs(ə)lɪn/",
        "definition": "瓷器",
        "partOfSpeech": "n.",
        "example": "Example sentence for porcelain."
    },
    {
        "word": "convention",
        "phonetic": "/kən'venʃ(ə)n/",
        "definition": "习俗；常规；集会",
        "partOfSpeech": "n.",
        "example": "Example sentence for convention."
    },
    {
        "word": "specimen",
        "phonetic": "/'spesɪmɪn/",
        "definition": "标本",
        "partOfSpeech": "n.",
        "example": "Example sentence for specimen."
    },
    {
        "word": "acute",
        "phonetic": "/ə'kjuːt/",
        "definition": "严重的；急性的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for acute."
    },
    {
        "word": "authentic",
        "phonetic": "/ɔː'θentɪk/",
        "definition": "真正的；真实的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for authentic."
    },
    {
        "word": "deficient",
        "phonetic": "/dɪ'fɪʃ(ə)nt/",
        "definition": "缺少的；缺乏的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for deficient."
    },
    {
        "word": "intangible",
        "phonetic": "/ɪn'tæn(d)ʒɪb(ə)l/",
        "definition": "无形的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for intangible."
    },
    {
        "word": "magnificent",
        "phonetic": "/mæg'nɪfɪs(ə)nt/",
        "definition": "壮丽的；宏伟的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for magnificent."
    },
    {
        "word": "desolate",
        "phonetic": "/'des(ə)lət/",
        "definition": "荒凉的；凄凉的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for desolate."
    },
    {
        "word": "exquisite",
        "phonetic": "/'ɪkskwɪzɪt/",
        "definition": "精美的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for exquisite."
    },
    {
        "word": "formidable",
        "phonetic": "/'fɔːmɪdəb(ə)l/",
        "definition": "可怕的；令人敬畏的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for formidable."
    },
    {
        "word": "condense",
        "phonetic": "/kən'dens/",
        "definition": "使收缩；使冷凝",
        "partOfSpeech": "v.",
        "example": "Example sentence for condense."
    },
    {
        "word": "commence",
        "phonetic": "/kə'mens/",
        "definition": "着手；开始",
        "partOfSpeech": "v.",
        "example": "Example sentence for commence."
    },
    {
        "word": "remarkable",
        "phonetic": "/rɪ'mɑːkəb(ə)l/",
        "definition": "非凡的，显著的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for remarkable."
    },
    {
        "word": "delicacy",
        "phonetic": "/'delɪkəsɪ/",
        "definition": "美食",
        "partOfSpeech": "n.",
        "example": "Example sentence for delicacy."
    },
    {
        "word": "deviate",
        "phonetic": "/'diːvɪeɪt/",
        "definition": "偏离；背离",
        "partOfSpeech": "v.",
        "example": "Example sentence for deviate."
    },
    {
        "word": "discern",
        "phonetic": "/dɪ'sɜːn/",
        "definition": "察觉；分辨",
        "partOfSpeech": "v.",
        "example": "Example sentence for discern."
    },
    {
        "word": "terminate",
        "phonetic": "/'tɜːmɪneɪt/",
        "definition": "使停止",
        "partOfSpeech": "v.",
        "example": "Example sentence for terminate."
    },
    {
        "word": "withhold",
        "phonetic": "/wɪð'həʊld/",
        "definition": "拒绝给予",
        "partOfSpeech": "v.",
        "example": "Example sentence for withhold."
    },
    {
        "word": "appraise",
        "phonetic": "/ə'preɪz/",
        "definition": "估计；评价",
        "partOfSpeech": "v.",
        "example": "Example sentence for appraise."
    },
    {
        "word": "inaugurate",
        "phonetic": "/ɪ'nɔːgjʊreɪt/",
        "definition": "为...举行就职典礼",
        "partOfSpeech": "v.",
        "example": "Example sentence for inaugurate."
    },
    {
        "word": "permeate",
        "phonetic": "/'pɜːmɪeɪt/",
        "definition": "弥漫；渗透",
        "partOfSpeech": "v.",
        "example": "Example sentence for permeate."
    },
    {
        "word": "layman",
        "phonetic": "/'leɪmən/",
        "definition": "外行；门外汉",
        "partOfSpeech": "n.",
        "example": "Example sentence for layman."
    },
    {
        "word": "pedestrian",
        "phonetic": "/pɪ'destrɪən/",
        "definition": "行人",
        "partOfSpeech": "n.",
        "example": "Example sentence for pedestrian."
    },
    {
        "word": "casualty",
        "phonetic": "/'kæʒjʊəltɪ/",
        "definition": "死伤者",
        "partOfSpeech": "n.",
        "example": "Example sentence for casualty."
    },
    {
        "word": "aptitude",
        "phonetic": "/'æptɪtjuːd/",
        "definition": "天资；才能；天赋",
        "partOfSpeech": "n.",
        "example": "Example sentence for aptitude."
    },
    {
        "word": "blast",
        "phonetic": "/blɑːst/",
        "definition": "爆炸",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for blast."
    },
    {
        "word": "circuit",
        "phonetic": "/'sɜːkɪt/",
        "definition": "环行；电路；巡回",
        "partOfSpeech": "n.",
        "example": "Example sentence for circuit."
    },
    {
        "word": "impulse",
        "phonetic": "/'ɪmpʌls/",
        "definition": "冲动；刺激",
        "partOfSpeech": "n.",
        "example": "Example sentence for impulse."
    },
    {
        "word": "marvelous",
        "phonetic": "/ˈmɑːvələs/",
        "definition": "非凡的；了不起的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for marvelous."
    },
    {
        "word": "memorial",
        "phonetic": "/mə'mɔːriəl/",
        "definition": "纪念碑",
        "partOfSpeech": "n.",
        "example": "Example sentence for memorial."
    },
    {
        "word": "ornament",
        "phonetic": "/'ɔːnəm(ə)nt/",
        "definition": "装饰品",
        "partOfSpeech": "n.",
        "example": "Example sentence for ornament."
    },
    {
        "word": "paradox",
        "phonetic": "/'pærədɒks/",
        "definition": "矛盾；悖论",
        "partOfSpeech": "n.",
        "example": "Example sentence for paradox."
    },
    {
        "word": "penalty",
        "phonetic": "/'pen(ə)ltɪ/",
        "definition": "处罚；惩罚",
        "partOfSpeech": "n.",
        "example": "Example sentence for penalty."
    },
    {
        "word": "precaution",
        "phonetic": "/prɪ'kɔːʃ(ə)n/",
        "definition": "预防措施",
        "partOfSpeech": "n.",
        "example": "Example sentence for precaution."
    },
    {
        "word": "refreshment",
        "phonetic": "/rɪ'freʃm(ə)nt/",
        "definition": "茶点；食物和饮料",
        "partOfSpeech": "n.",
        "example": "Example sentence for refreshment."
    },
    {
        "word": "surplus",
        "phonetic": "/'sɜːpləs/",
        "definition": "过剩，盈余；过剩的；剩余的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for surplus."
    },
    {
        "word": "aftermath",
        "phonetic": "/'ɑːftəmæθ/",
        "definition": "后果；创伤",
        "partOfSpeech": "n.",
        "example": "Example sentence for aftermath."
    },
    {
        "word": "detrimental",
        "phonetic": "/ˌdetrɪ'ment(ə)l/",
        "definition": "有害的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for detrimental."
    },
    {
        "word": "wardrobe",
        "phonetic": "/'wɔːdrəʊb/",
        "definition": "衣柜",
        "partOfSpeech": "n.",
        "example": "Example sentence for wardrobe."
    },
    {
        "word": "impetus",
        "phonetic": "/'ɪmpɪtəs/",
        "definition": "动力；推动",
        "partOfSpeech": "n.",
        "example": "Example sentence for impetus."
    },
    {
        "word": "menace",
        "phonetic": "/'menəs/",
        "definition": "威胁",
        "partOfSpeech": "n.",
        "example": "Example sentence for menace."
    },
    {
        "word": "prerequisite",
        "phonetic": "/priː'rekwɪzɪt/",
        "definition": "前提；先决条件",
        "partOfSpeech": "n.",
        "example": "Example sentence for prerequisite."
    },
    {
        "word": "retrospect",
        "phonetic": "/'retrəspekt/",
        "definition": "回想；回顾",
        "partOfSpeech": "v.",
        "example": "Example sentence for retrospect."
    },
    {
        "word": "spectacle",
        "phonetic": "/'spektək(ə)l/",
        "definition": "壮观的景象；精彩的表演",
        "partOfSpeech": "n.",
        "example": "Example sentence for spectacle."
    },
    {
        "word": "superstition",
        "phonetic": "/ˌsuːpə'stɪʃ(ə)n/",
        "definition": "迷信",
        "partOfSpeech": "n.",
        "example": "Example sentence for superstition."
    },
    {
        "word": "derive",
        "phonetic": "/dɪ'raɪv/",
        "definition": "源自；衍生",
        "partOfSpeech": "v.",
        "example": "Example sentence for derive."
    },
    {
        "word": "confirm",
        "phonetic": "/kən'fɜːm/",
        "definition": "证实；使坚定",
        "partOfSpeech": "v.",
        "example": "Example sentence for confirm."
    },
    {
        "word": "coalition",
        "phonetic": "/ˌkəʊə'lɪʃ(ə)n/",
        "definition": "联合政府",
        "partOfSpeech": "n.",
        "example": "Example sentence for coalition."
    },
    {
        "word": "extinct",
        "phonetic": "/ɪk'stɪŋkt/",
        "definition": "灭绝的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for extinct."
    },
    {
        "word": "exert",
        "phonetic": "/ɪg'zɜːt/",
        "definition": "施加（影响/压力）；运用",
        "partOfSpeech": "v.",
        "example": "Example sentence for exert."
    },
    {
        "word": "expedition",
        "phonetic": "/ekspɪ'dɪʃ(ə)n/",
        "definition": "远征；短途旅行",
        "partOfSpeech": "n.",
        "example": "Example sentence for expedition."
    },
    {
        "word": "antique",
        "phonetic": "/æn'tiːk/",
        "definition": "古董；古董的",
        "partOfSpeech": "n./adj.",
        "example": "Example sentence for antique."
    },
    {
        "word": "veteran",
        "phonetic": "/'vet(ə)r(ə)n/",
        "definition": "老兵；老手",
        "partOfSpeech": "n.",
        "example": "Example sentence for veteran."
    },
    {
        "word": "wrestle",
        "phonetic": "/'res(ə)l/",
        "definition": "扭打，摔跤；尝试解决",
        "partOfSpeech": "v.",
        "example": "Example sentence for wrestle."
    },
    {
        "word": "warranty",
        "phonetic": "/'wɒr(ə)ntɪ/",
        "definition": "保修单",
        "partOfSpeech": "n.",
        "example": "Example sentence for warranty."
    },
    {
        "word": "scrutiny",
        "phonetic": "/'skruːtɪnɪ/",
        "definition": "仔细检查",
        "partOfSpeech": "n.",
        "example": "Example sentence for scrutiny."
    },
    {
        "word": "hierarchy",
        "phonetic": "/'haɪərɑːkɪ/",
        "definition": "等级制度",
        "partOfSpeech": "n.",
        "example": "Example sentence for hierarchy."
    },
    {
        "word": "bearing",
        "phonetic": "/'beərɪŋ/",
        "definition": "关系；方位",
        "partOfSpeech": "n.",
        "example": "Example sentence for bearing."
    },
    {
        "word": "lofty",
        "phonetic": "/'lɒftɪ/",
        "definition": "高傲的；高耸的",
        "partOfSpeech": "adj.",
        "example": "Example sentence for lofty."
    },
    {
        "word": "seize",
        "phonetic": "/siːz/",
        "definition": "抓住；夺取",
        "partOfSpeech": "v.",
        "example": "Example sentence for seize."
    },
    {
        "word": "entity",
        "phonetic": "/'entɪtɪ/",
        "definition": "实体",
        "partOfSpeech": "n.",
        "example": "Example sentence for entity."
    },
    {
        "word": "possess",
        "phonetic": "/pə'zes/",
        "definition": "拥有",
        "partOfSpeech": "v.",
        "example": "Example sentence for possess."
    },
    {
        "word": "sanction",
        "phonetic": "/'sæŋ(k)ʃ(ə)n/",
        "definition": "制裁；批准",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for sanction."
    },
    {
        "word": "manifest",
        "phonetic": "/'mænɪfest/",
        "definition": "明显的；显示；表明",
        "partOfSpeech": "adj./v.",
        "example": "Example sentence for manifest."
    },
    {
        "word": "mandate",
        "phonetic": "/'mændeɪt/",
        "definition": "授权",
        "partOfSpeech": "v./n.",
        "example": "Example sentence for mandate."
    },
    {
        "word": "faculty",
        "phonetic": "/'fæk(ə)ltɪ/",
        "definition": "能力，天赋；全体教师",
        "partOfSpeech": "n.",
        "example": "Example sentence for faculty."
    },
    {
        "word": "battery",
        "phonetic": "/'bæt(ə)rɪ/",
        "definition": "电池；一系列",
        "partOfSpeech": "n.",
        "example": "Example sentence for battery."
    },
    {
        "word": "pioneer",
        "phonetic": "/paɪə'nɪə/",
        "definition": "先驱；拓荒者",
        "partOfSpeech": "n.",
        "example": "Example sentence for pioneer."
    },
    {
        "word": "code",
        "phonetic": "/kəʊd/",
        "definition": "密码，代码；行为准则",
        "partOfSpeech": "n.",
        "example": "Example sentence for code."
    },
    {
        "word": "decode",
        "phonetic": "/diː'kəʊd/",
        "definition": "解码",
        "partOfSpeech": "v.",
        "example": "Example sentence for decode."
    },
    {
        "word": "stump",
        "phonetic": "/stʌmp/",
        "definition": "树墩；脚步重重地走",
        "partOfSpeech": "n./v.",
        "example": "Example sentence for stump."
    },
    {
        "word": "originate",
        "phonetic": "/ə'rɪdʒɪneɪt/",
        "definition": "起源，发源",
        "partOfSpeech": "v.",
        "example": "Example sentence for originate."
    },
    {
        "word": "duplicate",
        "phonetic": "/'djuːplɪkət/",
        "definition": "复制，复印",
        "partOfSpeech": "v.",
        "example": "Example sentence for duplicate."
    },
    {
        "word": "install",
        "phonetic": "/in'stɔ:l/",
        "definition": "安装；使就职",
        "partOfSpeech": "v.",
        "example": "Example sentence for install."
    },
    {
        "word": "intuition",
        "phonetic": "/ɪntjʊ'ɪʃ(ə)n/",
        "definition": "直觉",
        "partOfSpeech": "n.",
        "example": "Example sentence for intuition."
    }
];
}


// ==================== 本地存储管理 ====================
const Storage = {
    // 获取词库学习记录
    getVocabularyProgress(vocabId) {
        const data = localStorage.getItem(`vocab_progress_${vocabId}`);
        return data ? JSON.parse(data) : {
            learned: [], // 已学习的单词（至少遇到过一次）
            mastered: [], // 已掌握的单词
            mistakes: [], // 错题本
            reviewDates: {}, // 复习日期记录（旧版兼容）
            ebbinghaus: {} // 艾宾浩斯数据：{ word: { status: 'new'|'learning'|'mastered', nextReview: '2025-01-11', level: 0 } }
        };
    },

    // 保存词库学习记录
    saveVocabularyProgress(vocabId, progress) {
        localStorage.setItem(`vocab_progress_${vocabId}`, JSON.stringify(progress));
    },

    // 获取全局统计数据
    getGlobalStats() {
        const data = localStorage.getItem('globalStats');
        if (!data) {
            return {
                dailyStats: {}, // 每日学习统计
                totalLearned: 0,
                totalMastered: 0
            };
        }
        return JSON.parse(data);
    },

    // 保存全局统计数据
    saveGlobalStats(stats) {
        localStorage.setItem('globalStats', JSON.stringify(stats));
    },

    // 获取今日日期字符串（使用本地时区，支持模拟日期）
    getTodayString() {
        const now = getCurrentDate(); // 使用getCurrentDate()支持模拟日期
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    },

    // 更新今日学习统计
    updateTodayStats(learnedCount, masteredCount) {
        const stats = this.getGlobalStats();
        const today = this.getTodayString();

        if (!stats.dailyStats[today]) {
            stats.dailyStats[today] = {
                learned: 0,
                mastered: 0,
                correct: 0,
                total: 0
            };
        }

        stats.dailyStats[today].learned += learnedCount;
        stats.dailyStats[today].mastered += masteredCount;
        stats.totalLearned += learnedCount;
        stats.totalMastered += masteredCount;

        this.saveGlobalStats(stats);
    },

    // 记录测试结果
    recordTestResult(correct, total) {
        const stats = this.getGlobalStats();
        const today = this.getTodayString();

        if (!stats.dailyStats[today]) {
            stats.dailyStats[today] = {
                learned: 0,
                mastered: 0,
                correct: 0,
                total: 0
            };
        }

        stats.dailyStats[today].correct += correct;
        stats.dailyStats[today].total += total;

        this.saveGlobalStats(stats);
    },

    // 艾宾浩斯设置相关
    getEbbinghausSettings() {
        const data = localStorage.getItem('ebbinghausSettings');
        if (!data) {
            return {
                enabled: true, // 是否启用艾宾浩斯
                reviewIntervals: [1, 2, 4, 7, 15], // 复习间隔（天）
                masteredIntervals: [7, 15] // 已掌握的复习间隔
            };
        }
        return JSON.parse(data);
    },

    saveEbbinghausSettings(settings) {
        localStorage.setItem('ebbinghausSettings', JSON.stringify(settings));
    },

    // ==================== 今日统计 ====================
    // 获取今日学习统计（新增，用于打卡图）
    getTodayStats() {
        const stats = this.getGlobalStats();
        const today = this.getTodayString();

        console.log('=== getTodayStats 调试 ===');
        console.log('今天的日期:', today);
        console.log('全局统计数据:', stats);

        if (stats.dailyStats && stats.dailyStats[today]) {
            const dayData = stats.dailyStats[today];
            console.log('今日数据:', dayData);

            // learned: 今日学习的单词总数
            // mastered: 今日掌握的单词数
            // total: 今日测试总题数
            // correct: 今日正确题数
            const result = {
                todayWords: dayData.learned || 0,  // 今日背词数
                todayMastered: dayData.mastered || 0,  // 今日掌握数
                todayTotal: dayData.total || 0,  // 今日测试总数
                todayCorrect: dayData.correct || 0  // 今日正确数
            };
            console.log('返回结果:', result);
            return result;
        }

        console.log('今日没有数据，返回默认值');
        return {
            todayWords: 0,
            todayMastered: 0,
            todayTotal: 0,
            todayCorrect: 0
        };
    },

    // ==================== 收藏功能 ====================
    // 获取收藏列表
    getFavorites(vocabId) {
        const data = localStorage.getItem(`vocab_favorites_${vocabId}`);
        return data ? JSON.parse(data) : [];
    },

    // 保存收藏列表
    saveFavorites(vocabId, favorites) {
        localStorage.setItem(`vocab_favorites_${vocabId}`, JSON.stringify(favorites));
    },

    // 添加收藏
    addFavorite(vocabId, word) {
        const favorites = this.getFavorites(vocabId);
        if (!favorites.includes(word)) {
            favorites.push(word);
            this.saveFavorites(vocabId, favorites);
        }
    },

    // 取消收藏
    removeFavorite(vocabId, word) {
        const favorites = this.getFavorites(vocabId);
        const index = favorites.indexOf(word);
        if (index > -1) {
            favorites.splice(index, 1);
            this.saveFavorites(vocabId, favorites);
        }
    },

    // 检查是否已收藏
    isFavorited(vocabId, word) {
        const favorites = this.getFavorites(vocabId);
        return favorites.includes(word);
    },

    // ==================== 错题本管理 ====================

    // 获取所有词库的错题（用于错题本页面）
    getAllMistakes() {
        const allMistakes = [];
        const today = this.getTodayString();

        Object.keys(vocabularies).forEach(vocabId => {
            const progress = this.getVocabularyProgress(vocabId);
            if (progress.mistakes && progress.mistakes.length > 0) {
                progress.mistakes.forEach((mistake, index) => {
                    const word = typeof mistake === 'string' ? mistake : mistake.word;
                    const foundWord = vocabularies[vocabId].words.find(w => w.word === word);

                    if (foundWord) {
                        // 计算错误次数（通过检查历史记录，这里简化为1）
                        // 实际应用中可以扩展为记录更详细的错误历史
                        allMistakes.push({
                            vocabId: vocabId,
                            vocabName: vocabularies[vocabId].name,
                            word: foundWord.word,
                            phonetic: foundWord.phonetic || '',
                            partOfSpeech: foundWord.partOfSpeech || '',
                            definition: foundWord.definition || '',
                            errorCount: 1, // 可以扩展为记录实际错误次数
                            firstErrorDate: today,
                            lastErrorDate: today
                        });
                    }
                });
            }
        });

        return allMistakes;
    },

    // 批量移除错题
    batchRemoveMistakes(vocabId, words) {
        const progress = this.getVocabularyProgress(vocabId);
        if (progress.mistakes) {
            progress.mistakes = progress.mistakes.filter(m => {
                const word = typeof m === 'string' ? m : m.word;
                return !words.includes(word);
            });
            this.saveVocabularyProgress(vocabId, progress);
        }
    },

    // 批量标记错题为已掌握
    batchMarkMistakesAsMastered(vocabId, words) {
        const progress = this.getVocabularyProgress(vocabId);

        // 移除错题
        if (progress.mistakes) {
            progress.mistakes = progress.mistakes.filter(m => {
                const word = typeof m === 'string' ? m : m.word;
                return !words.includes(word);
            });
        }

        // 加入已掌握
        words.forEach(word => {
            if (!progress.mastered.includes(word)) {
                progress.mastered.push(word);
            }

            // 更新艾宾浩斯状态
            if (progress.ebbinghaus && progress.ebbinghaus[word]) {
                progress.ebbinghaus[word].status = 'mastered';
                progress.ebbinghaus[word].level = this.getEbbinghausSettings().reviewIntervals.length;
            }
        });

        this.saveVocabularyProgress(vocabId, progress);
    },

    // 标记单个错题为已掌握
    markMistakeAsMastered(vocabId, word) {
        this.batchMarkMistakesAsMastered(vocabId, [word]);
    },

    // 移除单个错题
    removeMistake(vocabId, word) {
        this.batchRemoveMistakes(vocabId, [word]);
    }
};

// ==================== 艾宾浩斯复习曲线 ====================
const EbbinghausReview = {
    // 未掌握的复习间隔：1天 → 2天 → 4天 → 7天 → 15天
    learningIntervals: [1, 2, 4, 7, 15],

    // 已掌握的复习间隔：7天 → 15天
    masteredIntervals: [7, 15],

    // 计算下次复习日期
    calculateNextReviewDate(currentDate, level, isMastered) {
        const date = new Date(currentDate);
        const intervals = isMastered ? this.masteredIntervals : this.learningIntervals;

        // 确保level在有效范围内
        let safeLevel = Math.max(0, Math.min(level, intervals.length - 1));
        const daysToAdd = intervals[safeLevel];

        date.setDate(date.getDate() + daysToAdd);
        return date.toLocalISOString();
    },

    // 初始化单词的艾宾浩斯数据
    initWord(vocabId, word) {
        const progress = Storage.getVocabularyProgress(vocabId);
        const today = Storage.getTodayString();

        // 确保 ebbinghaus 对象存在
        if (!progress.ebbinghaus) {
            progress.ebbinghaus = {};
        }

        if (!progress.ebbinghaus[word]) {
            progress.ebbinghaus[word] = {
                status: 'new', // new(新学) | learning(学习中) | mastered(已掌握)
                nextReview: today,
                level: 0,
                lastReview: today
            };
            Storage.saveVocabularyProgress(vocabId, progress);
        }
    },

    // 获取今日需要复习的单词
    getTodayReviewWords(vocabId) {
        const settings = Storage.getEbbinghausSettings();
        if (!settings.enabled) {
            return [];
        }

        const progress = Storage.getVocabularyProgress(vocabId);
        const today = Storage.getTodayString();
        const reviewWords = [];

        Object.keys(progress.ebbinghaus).forEach(word => {
            const info = progress.ebbinghaus[word];
            if (info.nextReview <= today) {
                reviewWords.push(word);
            }
        });

        return reviewWords;
    },

    // 获取所有词库今日需要复习的单词数
    getTotalTodayReviewCount() {
        let count = 0;
        Object.keys(vocabularies).forEach(vocabId => {
            count += this.getTodayReviewWords(vocabId).length;
        });
        return count;
    },

    // 标记单词状态（正确/错误）
    markWord(vocabId, word, isCorrect) {
        // 确保 ebbinghaus 对象存在，先初始化
        this.initWord(vocabId, word);

        // 重新获取 progress，确保包含最新的 ebbinghaus 数据
        const progress = Storage.getVocabularyProgress(vocabId);
        const today = Storage.getTodayString();

        // 再次检查，确保万无一失
        if (!progress.ebbinghaus || !progress.ebbinghaus[word]) {
            console.error('初始化失败，强制创建');
            if (!progress.ebbinghaus) {
                progress.ebbinghaus = {};
            }
            progress.ebbinghaus[word] = {
                status: 'new',
                nextReview: today,
                level: 0,
                lastReview: today
            };
            Storage.saveVocabularyProgress(vocabId, progress);
        }

        const info = progress.ebbinghaus[word];

        if (isCorrect) {
            // 正确：推进到下一级
            info.level++;
            info.lastReview = today;

            // 检查是否应该标记为已掌握
            if (info.level >= this.learningIntervals.length) {
                info.status = 'mastered';
                // 加入已掌握数组（如果不在里面）
                if (!progress.mastered.includes(word)) {
                    progress.mastered.push(word);
                }
                // 从错题本移除
                const mistakeIndex = progress.mistakes.findIndex(m => m.word === word);
                if (mistakeIndex !== -1) {
                    progress.mistakes.splice(mistakeIndex, 1);
                }
            } else {
                info.status = 'learning';
            }

            // 计算下次复习时间（使用已掌握的间隔）
            info.nextReview = this.calculateNextReviewDate(
                today,
                info.level - this.learningIntervals.length,
                true
            );
        } else {
            // 错误：重置到学习状态，从头开始
            info.status = 'learning';
            info.level = 0;
            info.lastReview = today;
            info.nextReview = today; // 今天就要复习

            // 加入错题本（如果不在里面）
            const exists = progress.mistakes.some(m => m.word === word);
            if (!exists) {
                const wordObj = vocabularies[vocabId].words.find(w => w.word === word);
                if (wordObj) {
                    progress.mistakes.push(wordObj);
                }
            }

            // 从已掌握移除
            const masteredIndex = progress.mastered.indexOf(word);
            if (masteredIndex !== -1) {
                progress.mastered.splice(masteredIndex, 1);
            }
        }

        Storage.saveVocabularyProgress(vocabId, progress);
    },

    // 旧版兼容：标记单词为已学习（用于旧代码）
    markAsLearned(vocabId, wordIndex) {
        // 这个方法现在主要用于向后兼容
        // 实际的艾宾浩斯逻辑由initWord处理
    }
};

// ==================== UI 交互函数 ====================

// 切换夜间模式
function toggleDarkMode() {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    document.getElementById('darkModeIcon').textContent = isDark ? '☀️' : '🌙';
    localStorage.setItem('darkMode', isDark);

    // 更新学习路径测试模式按钮样式
    updateTestModeButtons();
}

// 初始化夜间模式
function initDarkMode() {
    const isDark = localStorage.getItem('darkMode') === 'true';
    if (isDark) {
        document.body.classList.add('dark-mode');
        document.getElementById('darkModeIcon').textContent = '☀️';
    }

    // 更新学习路径测试模式按钮样式
    updateTestModeButtons();
}

// 显示帮助
function showHelp() {
    document.getElementById('helpModal').classList.add('active');
}

// 关闭帮助
function closeHelp() {
    document.getElementById('helpModal').classList.remove('active');
}

// ==================== 艾宾浩斯设置 ====================
function showEbbinghausSettings() {
    const settings = Storage.getEbbinghausSettings();

    // 填充表单
    document.getElementById('interval1').value = settings.reviewIntervals[0];
    document.getElementById('interval2').value = settings.reviewIntervals[1];
    document.getElementById('interval3').value = settings.reviewIntervals[2];
    document.getElementById('interval4').value = settings.reviewIntervals[3];
    document.getElementById('interval5').value = settings.reviewIntervals[4];

    // 设置单选按钮
    const radios = document.getElementsByName('reviewPriority');
    radios.forEach(radio => {
        radio.checked = (radio.value === settings.reviewPriority);
    });

    document.getElementById('ebbinghausSettingsModal').classList.add('active');
}

function closeEbbinghausSettings() {
    document.getElementById('ebbinghausSettingsModal').classList.remove('active');
}

function saveEbbinghausSettings() {
    const settings = {
        reviewIntervals: [
            parseInt(document.getElementById('interval1').value) || 1,
            parseInt(document.getElementById('interval2').value) || 2,
            parseInt(document.getElementById('interval3').value) || 4,
            parseInt(document.getElementById('interval4').value) || 7,
            parseInt(document.getElementById('interval5').value) || 15
        ],
        reviewPriority: document.querySelector('input[name="reviewPriority"]:checked').value
    };

    Storage.saveEbbinghausSettings(settings);

    alert('✅ 艾宾浩斯设置已保存！');
    closeEbbinghausSettings();

    // 更新主页显示
    updateProgressFloat();
}

function previewEbbinghausSettings() {
    const intervals = [
        document.getElementById('interval1').value,
        document.getElementById('interval2').value,
        document.getElementById('interval3').value,
        document.getElementById('interval4').value,
        document.getElementById('interval5').value
    ];
    const priority = document.querySelector('input[name="reviewPriority"]:checked').value;

    const priorityText = {
        'mistakes': '优先复习错题',
        'recent7days': '优先复习近7天未掌握词',
        'random': '随机复习'
    };

    alert(`📋 当前规则预览\n\n` +
          `复习节点：${intervals.join(' → ')} 天\n` +
          `复习优先级：${priorityText[priority]}`);
}

function resetEbbinghausSettings() {
    if (confirm('确定要恢复默认设置吗？')) {
        const defaultSettings = {
            reviewIntervals: [0, 2, 4, 7, 15],
            reviewPriority: 'mistakes'
        };

        Storage.saveEbbinghausSettings(defaultSettings);
        alert('✅ 已恢复默认设置！');
        closeEbbinghausSettings();
        updateProgressFloat();
    }
}

// 显示测试模式选择
function showTestMode(vocabId) {
    currentVocabulary = vocabId;
    // 显示学习路径页面
    showLearningPathPage();
}

// 隐藏结果页面的辅助函数（清除内联样式和class）
function hideTestResult(resultId) {
    resultId = resultId || 'testResult';
    const resultDiv = document.getElementById(resultId);
    if (resultDiv) {
        resultDiv.classList.add('hidden');
        resultDiv.style.removeProperty('display'); // 清除可能存在的内联样式
    }
}

// 切换测试模式（从导航栏）
function switchTestMode(mode) {
    if (mode === currentTestMode) {
        return; // 已经是当前模式，不切换
    }

    // ✅ 检查是否在结果页面
    const testResult = document.getElementById('testResult');
    const isOnResultPage = testResult && !testResult.classList.contains('hidden');

    if (isOnResultPage) {
        // 在结果页面切换模式 - 保持结果页面，只更新标题和导航状态
        debugLog('在结果页面切换到' + mode + '模式，保持结果页面');
        currentTestMode = mode;

        // 更新测试模式导航
        updateTestModeNav();

        // 更新标题 - 强制更新
        const testTitle = document.getElementById('testTitle');
        const modeNames = {
            'random': '随机抽查',
            'dictation': '听写测试',
            'choice': '选择题测试',
            'spelling': '拼写题测试'
        };

        // 尝试获取词库名称
        let vocabName = '词库';
        if (currentVocabulary && vocabularies[currentVocabulary]) {
            vocabName = vocabularies[currentVocabulary].name;
        }

        if (testTitle) {
            testTitle.textContent = vocabName + ' - ' + modeNames[mode];
            debugLog('✅ 标题已更新为: ' + testTitle.textContent);
        }

        // 重新显示结果页面，使用新模式的测试结果
        showTestResult();
        return;
    }

    // ✅ 保存当前进度
    const previousIndex = currentWordIndex;

    // 切换模式
    currentTestMode = mode;

    // 重置答案记录
    choiceAnswers = {};
    dictationAnswers = {};
    spellingAnswers = {};

    // ✅ 使用原始单词列表重新开始测试（保持单词列表一致）
    if (originalTestWords.length > 0) {
        // 过滤词汇（听写测试需要音标）
        let allWords = originalTestWords;
        if (mode === 'dictation') {
            allWords = originalTestWords.filter(word => {
                return word.phonetic && word.phonetic.trim().length > 0;
            });
        }

        // 使用相同的单词列表
        testWords = allWords;

        // 恢复进度索引（确保在有效范围内）
        currentWordIndex = Math.min(previousIndex, testWords.length - 1);

        // 初始化testResults
        testResults = {
            mastered: 0,
            notMastered: 0,
            total: testWords.length,
            testType: testType
        };

        // ✅ 更新标题（在显示测试界面之前）
        const testTitle = document.getElementById('testTitle');
        if (testTitle && currentVocabulary) {
            const modeNames = {
                'random': '随机抽查',
                'dictation': '听写测试',
                'choice': '选择题测试',
                'spelling': '拼写题测试'
            };

            const vocabulary = vocabularies[currentVocabulary];
            if (vocabulary) {
                testTitle.textContent = `${vocabulary.name} - ${modeNames[mode]}`;
            }
        }

        // 根据新的模式显示对应的测试界面
        hideAllTestModes(); // 先隐藏所有测试模式
        hideTestResult(); // 隐藏结果页面（同时清除内联样式）

        if (mode === 'random') {
            document.getElementById('randomTestMode').classList.remove('hidden');
            showCurrentRandomWord();
        } else if (mode === 'dictation') {
            document.getElementById('dictationTestMode').classList.remove('hidden');
            showCurrentDictationWord();
        } else if (mode === 'spelling') {
            document.getElementById('spellingTestMode').classList.remove('hidden');
            showCurrentSpellingWord();
        } else if (mode === 'choice') {
            document.getElementById('choiceTestMode').classList.remove('hidden');
            showCurrentChoiceQuestion();
        }

        // 更新导航按钮样式
        updateTestModeNav();

        console.log(`切换到${mode}模式：保持进度，当前第${currentWordIndex + 1}/${testWords.length}题`);
    }
}

// 辅助函数：隐藏所有测试模式
function hideAllTestModes() {
    const randomMode = document.getElementById('randomTestMode');
    const dictationMode = document.getElementById('dictationTestMode');
    const spellingMode = document.getElementById('spellingTestMode');
    const choiceMode = document.getElementById('choiceTestMode');

    if (randomMode) randomMode.classList.add('hidden');
    if (dictationMode) dictationMode.classList.add('hidden');
    if (spellingMode) spellingMode.classList.add('hidden');
    if (choiceMode) choiceMode.classList.add('hidden');
}

// 更新测试模式导航按钮样式
function updateTestModeNav() {
    debugLog('=== updateTestModeNav 被调用，currentTestMode=' + currentTestMode + ' ===');

    const navRandom = document.getElementById('navRandom');
    const navDictation = document.getElementById('navDictation');
    const navSpelling = document.getElementById('navSpelling');
    const navChoice = document.getElementById('navChoice');

    debugLog('按钮元素存在性检查:');
    debugLog('  navRandom: ' + (navRandom ? '存在' : '不存在'));
    debugLog('  navDictation: ' + (navDictation ? '存在' : '不存在'));
    debugLog('  navSpelling: ' + (navSpelling ? '存在' : '不存在'));
    debugLog('  navChoice: ' + (navChoice ? '存在' : '不存在'));

    // 移除所有active类
    if (navRandom) navRandom.classList.remove('active');
    if (navDictation) navDictation.classList.remove('active');
    if (navSpelling) navSpelling.classList.remove('active');
    if (navChoice) navChoice.classList.remove('active');

    debugLog('已移除所有active类');

    // 为当前模式添加active类
    if (currentTestMode === 'random') {
        if (navRandom) {
            navRandom.classList.add('active');
            debugLog('✅ 已为 navRandom 添加 active 类');
        }
    } else if (currentTestMode === 'dictation') {
        if (navDictation) {
            navDictation.classList.add('active');
            debugLog('✅ 已为 navDictation 添加 active 类');
        }
    } else if (currentTestMode === 'choice') {
        if (navChoice) {
            navChoice.classList.add('active');
            debugLog('✅ 已为 navChoice 添加 active 类');
        }
    } else if (currentTestMode === 'spelling') {
        if (navSpelling) {
            navSpelling.classList.add('active');
            debugLog('✅ 已为 navSpelling 添加 active 类');
        }
    }

    // 更新测试标题
    const testTitle = document.getElementById('testTitle');
    if (testTitle && currentVocabulary) {
        const modeNames = {
            'random': '随机抽查',
            'dictation': '听写测试',
            'choice': '选择题测试',
            'spelling': '拼写题测试'
        };

        const vocabulary = vocabularies[currentVocabulary];
        if (vocabulary) {
            testTitle.textContent = `${vocabulary.name} - ${modeNames[currentTestMode]}`;
        }
    }
}

// 关闭测试模式选择
function closeTestModeModal() {
    document.getElementById('testModeModal').classList.remove('active');
}

// 开始测试
function startTest(mode) {
    currentTestMode = mode;
    closeTestModeModal();

    // 首次引导已废弃，直接进入学习路径
    // const settings = getUserLearningSettings();
    // if (!settings.hasCompletedOnboarding) {
    //     showOnboardingModal(currentVocabulary);
    //     return;
    // }

    // 初始化或加载学习模式
    const settings = getUserLearningSettings();
    if (!currentLearningMode) {
        if (settings.learningMode) {
            currentLearningMode = LEARNING_MODES[settings.learningMode];
        } else {
            // 使用默认模式
            const defaultModeKey = DEFAULT_MODES[currentVocabulary];
            currentLearningMode = LEARNING_MODES[defaultModeKey];
        }
    }

    // 重置选择题答案
    choiceAnswers = {};

    // 重置听写测试答案记录
    dictationAnswers = {};

    // 重置拼写题答案记录
    spellingAnswers = {};

    // 初始化测试
    const vocabulary = vocabularies[currentVocabulary];
    let allWords = vocabulary.words;

    // 听写测试：过滤掉没有音标的词汇
    if (mode === 'dictation') {
        allWords = allWords.filter(word => {
            return word.phonetic && word.phonetic.trim().length > 0;
        });
    }

    // 如果过滤后没有词汇，提示用户
    if (allWords.length === 0) {
        alert('该词库没有可测试的单词！');
        return;
    }

    // 使用艾宾浩斯逻辑获取今日学习单词
    const todayData = getTodayWords(currentVocabulary);

    // 保存今日学习统计
    todayLearningStats = {
        reviewCount: todayData.reviewCount,
        newCount: todayData.newCount,
        total: todayData.total
    };

    // 使用获取的单词列表
    testWords = todayData.words;
    testType = 'practice';
    currentWordIndex = 0;
    testResults = { mastered: 0, notMastered: 0, total: testWords.length, testType: 'practice' };

    // 显示测试页面
    document.getElementById('mainContent').classList.add('hidden');
    document.getElementById('testPage').classList.remove('hidden');

    // 更新返回按钮文字为"返回首页"（从主页进入测试）
    const exitBtn = document.getElementById('testExitBtn');
    if (exitBtn) {
        exitBtn.textContent = '← 返回首页';
    }

    // 更新测试模式导航按钮样式
    updateTestModeNav();

    // 设置标题：显示词库名称和测试模式
    const modeNames = {
        'random': '随机抽查',
        'dictation': '听写测试',
        'choice': '选择题测试',        'spelling': '拼写题测试'
    };

    document.getElementById('testTitle').textContent = `${vocabulary.name} - ${modeNames[mode]}`;

    // 更新进度显示，显示复习和新学数量
    updateTodayProgressDisplay();

    // 根据模式显示对应的测试界面
    document.getElementById('randomTestMode').classList.add('hidden');
    document.getElementById('dictationTestMode').classList.add('hidden');
    document.getElementById('choiceTestMode').classList.add('hidden');
    document.getElementById('spellingTestMode').classList.add('hidden');
    hideTestResult(); // 隐藏结果页面（同时清除内联样式）

    if (mode === 'random') {
        document.getElementById('randomTestMode').classList.remove('hidden');
        showCurrentRandomWord();
    } else if (mode === 'dictation') {
        document.getElementById('dictationTestMode').classList.remove('hidden');
        showCurrentDictationWord();
    } else if (mode === 'choice') {
        document.getElementById('choiceTestMode').classList.remove('hidden');
        showCurrentChoiceQuestion();
    } else if (mode === 'spelling') {
        document.getElementById('spellingTestMode').classList.remove('hidden');
        showCurrentSpellingWord();
    }
}

// ==================== 随机抽查模式 ====================
function showCurrentRandomWord() {
    // 安全检查：只有在访问testWords数组时才检查索引
    if (!testWords || testWords.length === 0) {
        console.error('testWords为空:', { testWords });
        alert('测试数据错误，请重新开始测试');
        exitTest();
        return;
    }

    // 检查索引是否有效
    if (currentWordIndex < 0 || currentWordIndex >= testWords.length) {
        console.error('currentWordIndex越界:', { currentWordIndex, testWordsLength: testWords.length });
        alert('测试索引错误，请重新开始测试');
        exitTest();
        return;
    }

    const word = testWords[currentWordIndex];
    if (!word || !word.word) {
        console.error('单词对象无效:', word);
        alert('单词数据错误，请重新开始测试');
        exitTest();
        return;
    }

    document.getElementById('randomWord').textContent = word.word;
    document.getElementById('randomPhonetic').textContent = word.phonetic;
    document.getElementById('randomPartOfSpeech').textContent = word.partOfSpeech || '';
    document.getElementById('randomDefinition').textContent = word.definition;

    // 自动标记为"已学习"
    markWordAsLearned(word.word);

    // ✅ 记录已答过的单词（只针对Day学习模式）
    if (testType === 'day' && currentLearningDay) {
        const progress = Storage.getVocabularyProgress(currentVocabulary);
        const dayProgress = getDayProgress(currentVocabulary, currentLearningDay);

        if (!dayProgress.answeredWords) {
            dayProgress.answeredWords = [];
        }

        // 添加到已答列表（如果还没有）
        if (!dayProgress.answeredWords.includes(word.word)) {
            dayProgress.answeredWords.push(word.word);

            // ✅ 立即更新 wordsLearned（实时更新进度）
            dayProgress.wordsLearned = dayProgress.answeredWords.length;

            // 保存进度
            Storage.saveVocabularyProgress(currentVocabulary, progress);

            console.log(`记录已答单词: ${word.word}, wordsLearned更新为: ${dayProgress.wordsLearned}`);
        }
    }

    // 重置状态
    document.getElementById('randomAnswer').style.display = 'none';
    document.getElementById('randomActions').classList.remove('hidden'); // 按钮始终可见

    // ✅ 更新收藏按钮状态
    updateFavoriteButtonState(word.word);

    // 更新进度显示
    updateTodayProgressDisplay();

    // 重置按钮样式（恢复默认）- 使用ID选择器更可靠
    const masteredBtn = document.getElementById('masteredBtn');
    const notMasteredBtn = document.getElementById('notMasteredBtn');

    if (masteredBtn && notMasteredBtn) {
        // 清除所有内联样式，让CSS根据黑夜模式自动控制颜色
        masteredBtn.style.background = '';
        masteredBtn.style.border = '';
        masteredBtn.style.color = '';
        masteredBtn.style.cursor = '';
        notMasteredBtn.style.background = '';
        notMasteredBtn.style.border = '';
        notMasteredBtn.style.color = '';
        notMasteredBtn.style.cursor = '';

        // 同时也重置类名
        masteredBtn.className = 'btn-simple';
        notMasteredBtn.className = 'btn-simple';

        // 移除任何可能的属性
        masteredBtn.removeAttribute('aria-pressed');
        notMasteredBtn.removeAttribute('aria-pressed');
        masteredBtn.removeAttribute('data-selected');
        notMasteredBtn.removeAttribute('data-selected');

        // 启用按钮
        masteredBtn.disabled = false;
        notMasteredBtn.disabled = false;
    }

    // 更新进度
    document.getElementById('testProgress').textContent = `本次测试：${currentWordIndex + 1}/${testWords.length} 题`;

    // 简化按钮逻辑：最后一题显示"查看结果"
    const nextBtn = document.getElementById('nextBtn');
    if (nextBtn) {
        if (currentWordIndex >= testWords.length - 1) {
            // 最后一题：改为"查看结果"
            nextBtn.textContent = '📊 查看结果';
            nextBtn.onclick = showTestResult;
        } else {
            // 不是最后一题：显示"下一题"
            nextBtn.textContent = '➡️ 下一个';
            nextBtn.onclick = nextRandomWord;
        }
    }

}

// ==================== 收藏功能 ====================
// 切换收藏状态
function toggleFavorite() {
    if (!testWords || currentWordIndex >= testWords.length) {
        return;
    }

    const word = testWords[currentWordIndex].word;

    if (Storage.isFavorited(currentVocabulary, word)) {
        // 取消收藏
        Storage.removeFavorite(currentVocabulary, word);
        console.log('取消收藏:', word);
    } else {
        // 添加收藏
        Storage.addFavorite(currentVocabulary, word);
        console.log('添加收藏:', word);
    }

    // 更新所有模式的按钮状态
    updateAllFavoriteButtons(word);

    // ✅ 更新首页收藏数量
    updateFavoriteCount();
}

// 选择题模式的收藏按钮
function toggleFavoriteChoice() {
    if (!testWords || currentWordIndex >= testWords.length) {
        return;
    }

    const word = testWords[currentWordIndex].word;

    if (Storage.isFavorited(currentVocabulary, word)) {
        Storage.removeFavorite(currentVocabulary, word);
        console.log('取消收藏:', word);
    } else {
        Storage.addFavorite(currentVocabulary, word);
        console.log('添加收藏:', word);
    }

    // 更新所有模式的按钮状态
    updateAllFavoriteButtons(word);

    // ✅ 更新首页收藏数量
    updateFavoriteCount();
}

// 听写模式的收藏按钮
function toggleFavoriteDictation() {
    if (!testWords || currentWordIndex >= testWords.length) {
        return;
    }

    const word = testWords[currentWordIndex].word;

    if (Storage.isFavorited(currentVocabulary, word)) {
        Storage.removeFavorite(currentVocabulary, word);
        console.log('取消收藏:', word);
    } else {
        Storage.addFavorite(currentVocabulary, word);
        console.log('添加收藏:', word);
    }

    // 更新所有模式的按钮状态
    updateAllFavoriteButtons(word);

    // ✅ 更新首页收藏数量
    updateFavoriteCount();
}

// 拼写模式的收藏按钮
function toggleFavoriteSpelling() {
    if (!testWords || currentWordIndex >= testWords.length) {
        return;
    }

    const word = testWords[currentWordIndex].word;

    if (Storage.isFavorited(currentVocabulary, word)) {
        Storage.removeFavorite(currentVocabulary, word);
        console.log('取消收藏:', word);
    } else {
        Storage.addFavorite(currentVocabulary, word);
        console.log('添加收藏:', word);
    }

    // 更新所有模式的按钮状态
    updateAllFavoriteButtons(word);

    // ✅ 更新首页收藏数量
    updateFavoriteCount();
}

// 更新所有模式的收藏按钮状态（数据同步）
function updateAllFavoriteButtons(word) {
    const isFavorited = Storage.isFavorited(currentVocabulary, word);

    // 更新随机抽查模式的按钮
    const favoriteBtnRandom = document.getElementById('favoriteBtn');
    if (favoriteBtnRandom) {
        if (isFavorited) {
            favoriteBtnRandom.classList.add('active');
        } else {
            favoriteBtnRandom.classList.remove('active');
        }
    }

    // 更新选择题模式的按钮
    const favoriteBtnChoice = document.getElementById('favoriteBtnChoice');
    if (favoriteBtnChoice) {
        if (isFavorited) {
            favoriteBtnChoice.classList.add('active');
        } else {
            favoriteBtnChoice.classList.remove('active');
        }
    }

    // 更新听写模式的按钮
    const favoriteBtnDictation = document.getElementById('favoriteBtnDictation');
    if (favoriteBtnDictation) {
        if (isFavorited) {
            favoriteBtnDictation.classList.add('active');
        } else {
            favoriteBtnDictation.classList.remove('active');
        }
    }

    // 更新拼写模式的按钮
    const favoriteBtnSpelling = document.getElementById('favoriteBtnSpelling');
    if (favoriteBtnSpelling) {
        if (isFavorited) {
            favoriteBtnSpelling.classList.add('active');
        } else {
            favoriteBtnSpelling.classList.remove('active');
        }
    }
}

// 更新收藏按钮状态（保留用于向后兼容）
function updateFavoriteButtonState(word) {
    updateAllFavoriteButtons(word);
}

function showRandomAnswer() {
    document.getElementById('randomAnswer').style.display = 'block';
    document.getElementById('randomActions').classList.remove('hidden');
}

// 标记单词为"已学习"
function markWordAsLearned(word) {
    const progress = Storage.getVocabularyProgress(currentVocabulary);
    if (!progress.learned.includes(word)) {
        progress.learned.push(word);

        // 初始化艾宾浩斯数据
        EbbinghausReview.initWord(currentVocabulary, word);

        Storage.saveVocabularyProgress(currentVocabulary, progress);
        updateProgressFloat(); // 更新首页显示
    }
}

// 复习完成后询问是否继续学习新单词
function askToContinueLearning() {
    const masteredCount = testResults.mastered;
    const totalCount = testResults.total;
    const accuracy = totalCount > 0 ? Math.round((masteredCount / totalCount) * 100) : 0;

    const message = `🎉 复习完成！\n\n` +
                   `已掌握：${masteredCount}/${totalCount} 词\n` +
                   `正确率：${accuracy}%\n\n` +
                   `是否继续学习新单词？`;

    if (confirm(message)) {
        // 用户选择继续学习新单词
        continueLearningNewWords();
    } else {
        // 用户选择退出
        showTestResult();
    }
}

// 继续学习新单词
function continueLearningNewWords() {
    // 保存当前复习的统计数据
    Storage.updateTodayStats(testResults.mastered, 0);
    Storage.recordTestResult(testResults.mastered, testResults.total);

    // 确定要学习的词库
    let vocabId = currentVocabulary;

    // 记录这次复习过的单词（用于排除）
    const reviewedWords = testWords.map(w => w.word);

    // 如果是全局复习模式，选择第一个有新单词的词库
    if (testType === 'global-review' || !vocabId) {
        Object.keys(vocabularies).forEach(vid => {
            if (!vocabId) {
                const progress = Storage.getVocabularyProgress(vid);
                const vocabulary = vocabularies[vid];
                // 过滤出：未掌握 且 未在本次复习中出现的单词
                const trulyNewWords = vocabulary.words.filter(word =>
                    !progress.mastered.includes(word.word) &&
                    !reviewedWords.includes(word.word)
                );
                if (trulyNewWords.length > 0) {
                    vocabId = vid;
                }
            }
        });
    }

    // 如果找不到有新单词的词库
    if (!vocabId) {
        alert('🎉 恭喜！所有词库的单词都已学完！');
        showTestResult();
        return;
    }

    // 设置当前词库
    currentVocabulary = vocabId;
    const vocabulary = vocabularies[vocabId];
    const progress = Storage.getVocabularyProgress(vocabId);

    // 获取从未学过的单词（真正的全新单词）
    const newWords = vocabulary.words.filter(word =>
        !progress.learned.includes(word.word)
    );

    if (newWords.length > 0) {
        // 随机打乱
        const shuffled = [...newWords].sort(() => Math.random() - 0.5);

        // 切换到新单词学习模式
        testWords = shuffled;
        testType = 'new';
        currentWordIndex = 0;
        testResults = { mastered: 0, notMastered: 0, total: newWords.length, testType: 'new' };

        // 显示提示
        alert(`📚 开始学习新单词！\n\n词库：${vocabulary.name}\n新单词：${newWords.length} 个`);

        // 显示第一个单词
        showCurrentRandomWord();
    } else {
        alert('🎉 该词库所有单词已学完！');
        showTestResult();
    }
}

// 打乱数组（Fisher-Yates算法）
function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

function markRandomWord(mastered) {
    try {
        if (!testWords || testWords.length === 0 || currentWordIndex >= testWords.length) {
            console.error('testWords为空或索引越界:', { testWords, currentWordIndex });
            alert('测试数据错误，请重新开始测试');
            exitTest();
            return;
        }

        const wordObj = testWords[currentWordIndex];
        if (!wordObj || !wordObj.word) {
            console.error('单词对象无效:', wordObj);
            alert('单词数据错误，请重新开始测试');
            exitTest();
            return;
        }

        const word = wordObj.word;
        const progress = Storage.getVocabularyProgress(currentVocabulary);
        const today = new Date().toLocalISOString();

        // 初始化 wordProgress
        if (!progress.wordProgress) {
            progress.wordProgress = {};
        }

        // 获取或初始化单词进度
        if (!progress.wordProgress[word]) {
            progress.wordProgress[word] = {
                firstLearnDate: today,
                reviewDates: [],
                currentReviewLevel: 0,
                masteryStatus: 'learning'
            };
        }

        const wordProgress = progress.wordProgress[word];

        if (mastered) {
            testResults.mastered++;

            // 更新艾宾浩斯进度
            wordProgress.lastReviewDate = today;
            wordProgress.reviewDates.push(today);

            // 提升复习等级（如果答对）
            const maxLevel = (currentLearningMode && currentLearningMode.reviewIntervals)
                ? currentLearningMode.reviewIntervals.length - 1
                : 4;
            wordProgress.currentReviewLevel = Math.min(
                (wordProgress.currentReviewLevel || 0) + 1,
                maxLevel
            );
            wordProgress.masteryStatus = 'mastered';

            // 将单词添加到已掌握列表
            if (!progress.mastered.includes(word)) {
                progress.mastered.push(word);
            }

            // 从错题本中移除（如果存在）
            progress.mistakes = progress.mistakes.filter(w => {
                const wword = typeof w === 'object' ? w.word : w;
                return wword !== word;
            });
        } else {
            testResults.notMastered++;

            // 答错了，重置复习等级
            wordProgress.lastReviewDate = today;
            wordProgress.currentReviewLevel = 0; // 回到起点
            wordProgress.masteryStatus = 'learning';

            // 添加到错题本 - 保存完整单词对象
            const exists = progress.mistakes.some(w => typeof w === 'object' ? w.word === wordObj.word : w === wordObj.word);
            if (!exists) {
                progress.mistakes.push(wordObj);
            }
        }

        // 保存进度
        Storage.saveVocabularyProgress(currentVocabulary, progress);

        // 更新按钮样式
        const masteredBtn = document.getElementById('masteredBtn');
        const notMasteredBtn = document.getElementById('notMasteredBtn');

        if (masteredBtn && notMasteredBtn) {
            // 清除之前的样式
            masteredBtn.style.background = '';
            masteredBtn.style.border = '';
            masteredBtn.style.color = '';
            notMasteredBtn.style.background = '';
            notMasteredBtn.style.border = '';
            notMasteredBtn.style.color = '';

            // 先移除所有选中类
            masteredBtn.classList.remove('random-btn-selected');
            notMasteredBtn.classList.remove('random-btn-selected');

            if (mastered === true) {
                // 已掌握按钮：添加选中标记类
                masteredBtn.classList.add('random-btn-selected');
            } else if (mastered === false) {
                // 未掌握按钮：添加选中标记类
                notMasteredBtn.classList.add('random-btn-selected');
            }
        }
    } catch (error) {
        console.error('标记单词时出错:', error);
        alert('操作失败，请重试');
    }
}

// 更新随机抽查按钮的选中状态
function updateRandomButtonStates(mastered) {
    console.log('updateRandomButtonStates 被调用，参数:', mastered);

    const masteredBtn = document.querySelector('button[onclick="markRandomWord(true)"]');
    const notMasteredBtn = document.querySelector('button[onclick="markRandomWord(false)"]');

    console.log('找到的按钮:', masteredBtn, notMasteredBtn);

    // 如果找不到按钮，直接返回
    if (!masteredBtn || !notMasteredBtn) {
        console.error('无法找到已掌握/未掌握按钮');
        return;
    }

    const isDarkMode = document.body.classList.contains('dark-mode');
    console.log('是否夜间模式:', isDarkMode);

    // 清除所有内联样式，恢复到CSS控制的默认状态
    masteredBtn.style.background = '';
    masteredBtn.style.border = '';
    masteredBtn.style.color = '';
    notMasteredBtn.style.background = '';
    notMasteredBtn.style.border = '';
    notMasteredBtn.style.color = '';

    // 先移除所有选中类
    masteredBtn.classList.remove('random-btn-selected');
    notMasteredBtn.classList.remove('random-btn-selected');

    if (mastered === true) {
        // 已掌握按钮：添加选中标记类
        masteredBtn.classList.add('random-btn-selected');
        console.log('已掌握按钮添加选中状态');
    } else if (mastered === false) {
        // 未掌握按钮：添加选中标记类
        notMasteredBtn.classList.add('random-btn-selected');
        console.log('未掌握按钮添加选中状态');
    } else {
        console.log('恢复默认状态');
    }

    console.log('按钮类名:', masteredBtn.className, notMasteredBtn.className);
}

function nextRandomWord() {
    // 检查是否已经在最后一题
    if (currentWordIndex >= testWords.length - 1) {
        // 已经是最后一题，显示测试结果
        showTestResult();
        return;
    }

    // 不是最后一题，正常跳转
    currentWordIndex++;
    showCurrentRandomWord();
}

// 继续学习新单词（从最后一题的按钮直接调用）
function continueToNewWords() {
    console.log('continueToNewWords 被调用');
    console.log('当前状态:', { testType, testResults, currentVocabulary });

    const masteredCount = testResults.mastered;
    const totalCount = testResults.total;
    const accuracy = totalCount > 0 ? Math.round((masteredCount / totalCount) * 100) : 0;

    // 保存当前复习的统计数据
    Storage.updateTodayStats(testResults.mastered, 0);
    Storage.recordTestResult(testResults.mastered, testResults.total);

    // 确定要学习的词库
    let vocabId = currentVocabulary;

    // 记录这次复习过的单词（用于排除）
    const reviewedWords = testWords.map(w => w.word);
    console.log('本次复习的单词:', reviewedWords.slice(0, 5), '...共', reviewedWords.length, '个');

    // 如果是全局复习模式，选择第一个有新单词的词库
    if (testType === 'global-review' || !vocabId) {
        Object.keys(vocabularies).forEach(vid => {
            if (!vocabId) {
                const progress = Storage.getVocabularyProgress(vid);
                const vocabulary = vocabularies[vid];
                // 过滤出：未掌握 且 未在本次复习中出现的单词
                const trulyNewWords = vocabulary.words.filter(word =>
                    !progress.mastered.includes(word.word) &&
                    !reviewedWords.includes(word.word)
                );
                if (trulyNewWords.length > 0) {
                    vocabId = vid;
                }
            }
        });
    }

    // 如果找不到有新单词的词库
    if (!vocabId) {
        alert(`🎉 复习完成！\n\n已掌握：${masteredCount}/${totalCount} 词\n正确率：${accuracy}%\n\n恭喜！所有词库的单词都已学完！`);
        showTestResult();
        return;
    }

    // 设置当前词库
    currentVocabulary = vocabId;
    const vocabulary = vocabularies[vocabId];
    const progress = Storage.getVocabularyProgress(vocabId);

    // 获取从未学过的单词（真正的全新单词）
    const newWords = vocabulary.words.filter(word =>
        !progress.learned.includes(word.word)
    );

    console.log('过滤结果:', {
        词库总单词数: vocabulary.words.length,
        已学习单词数: progress.learned.length,
        本次复习单词数: reviewedWords.length,
        从未学过的单词数: newWords.length,
        新单词示例: newWords.slice(0, 3).map(w => w.word)
    });

    if (newWords.length > 0) {
        // 随机打乱新单词
        const shuffled = [...newWords].sort(() => Math.random() - 0.5);

        console.log('准备切换到新单词学习模式:', {
            新单词数量: newWords.length,
            打乱后数量: shuffled.length
        });

        // 切换到新单词学习模式
        testWords = shuffled;
        testType = 'new';
        currentWordIndex = 0;
        testResults = { mastered: 0, notMastered: 0, total: newWords.length, testType: 'new' };

        console.log('状态已更新:', {
            testWords长度: testWords.length,
            testType,
            currentWordIndex,
            testResults
        });

        // 更新标题
        document.getElementById('testTitle').textContent = `${vocabulary.name} - 随机抽查（新学）`;

        console.log('标题已更新，准备显示第一个单词');

        // 显示第一个单词
        showCurrentRandomWord();
    } else {
        alert(`🎉 复习完成！\n\n已掌握：${masteredCount}/${totalCount} 词\n正确率：${accuracy}%\n\n该词库所有单词也已学完！`);
        showTestResult();
    }
}

// 随机抽查模式：上一题
function prevRandomWord() {
    if (currentWordIndex > 0) {
        currentWordIndex--;
        showCurrentRandomWord();
    }
}

// ==================== 听写测试模式 ====================
function showCurrentDictationWord() {
    if (!testWords || testWords.length === 0 || currentWordIndex >= testWords.length) {
        console.error('testWords为空或索引越界:', { testWords, currentWordIndex });
        alert('测试数据错误，请重新开始测试');
        exitTest();
        return;
    }

    const word = testWords[currentWordIndex];
    if (!word || !word.word) {
        console.error('单词对象无效:', word);
        alert('单词数据错误，请重新开始测试');
        exitTest();
        return;
    }

    const dictationInput = document.getElementById('dictationInput');
    const dictationResult = document.getElementById('dictationResult');

    // 自动标记为"已学习"
    markWordAsLearned(word.word);

    // ✅ 更新收藏按钮状态
    updateAllFavoriteButtons(word.word);

    // 检查当前题目是否已经回答过
    const answered = dictationAnswers[currentWordIndex];

    // 更新进度
    document.getElementById('testProgress').textContent = `本次测试：${currentWordIndex + 1}/${testWords.length} 题`;

    if (answered) {
        // 已回答过：显示提交后的完整结果界面
        dictationInput.value = answered.userAnswer;
        dictationInput.disabled = true; // 禁用输入框

        // 显示结果区域（和提交后一样的状态）
        dictationResult.style.visibility = 'visible';
        const feedback = document.getElementById('dictationFeedback');
        const correctAnswerText = document.getElementById('dictationCorrectAnswer');

        if (answered.isCorrect) {
            feedback.textContent = '✅ 正确！';
            feedback.className = 'text-2xl font-bold mb-4 text-green-500';
            correctAnswerText.innerHTML = '';
        } else {
            feedback.textContent = '❌ 错误';
            feedback.className = 'text-2xl font-bold mb-4 text-red-500';

            // 显示完整的单词信息
            correctAnswerText.innerHTML = `
                <div class="dictation-answer-card">
                    <p style="font-size: 24px; font-weight: bold; margin: 0 0 6px 0;">${word.word}</p>
                    <p style="font-size: 16px; margin: 3px 0;">${word.phonetic || ''}</p>
                    <p style="font-size: 13px; margin: 3px 0;">${word.partOfSpeech || ''}</p>
                    <p style="font-size: 15px; margin: 6px 0 0 0;">${word.definition || ''}</p>
                </div>
            `;
        }
    } else {
        // 未回答：清空输入框，隐藏结果
        dictationInput.value = '';
        dictationInput.disabled = false; // 启用输入框
        dictationResult.style.visibility = 'hidden';

        // 只在未回答时自动播放发音
        setTimeout(() => playPronunciation(), 500);
    }
}

// 随机抽查模式的发音
function playRandomPronunciation() {
    const word = testWords[currentWordIndex];
    if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(word.word);
        utterance.lang = 'en-US';
        utterance.rate = 0.8;
        speechSynthesis.speak(utterance);
    }
}

// 选择题模式的发音
function playChoicePronunciation() {
    const word = testWords[currentWordIndex];
    if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(word.word);
        utterance.lang = 'en-US';
        utterance.rate = 0.8;
        speechSynthesis.speak(utterance);
    }
}

// 听写测试模式的发音
function playPronunciation() {
    const word = testWords[currentWordIndex];
    if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(word.word);
        utterance.lang = 'en-US';
        utterance.rate = 0.8;
        speechSynthesis.speak(utterance);
    }
}

// 拼写测试模式的发音
function playSpellingPronunciation() {
    const word = testWords[currentWordIndex];
    if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(word.word);
        utterance.lang = 'en-US';
        utterance.rate = 0.8;
        speechSynthesis.speak(utterance);
    }
}

function submitDictation() {
    const userAnswer = document.getElementById('dictationInput').value.trim().toLowerCase();
    const correctAnswer = testWords[currentWordIndex].word.toLowerCase();
    const result = document.getElementById('dictationResult');
    const feedback = document.getElementById('dictationFeedback');
    const correctAnswerText = document.getElementById('dictationCorrectAnswer');

    result.style.visibility = 'visible';

    // 听写题使用精确匹配，不允许模糊匹配
    const isCorrect = userAnswer === correctAnswer;

    // 保存答案记录
    dictationAnswers[currentWordIndex] = {
        userAnswer: document.getElementById('dictationInput').value.trim(),
        isCorrect: isCorrect
    };

    // 禁用输入框，防止修改
    document.getElementById('dictationInput').disabled = true;

    // 使用艾宾浩斯逻辑标记单词
    const word = testWords[currentWordIndex].word;
    const wordObj = testWords[currentWordIndex];
    EbbinghausReview.markWord(currentVocabulary, word, isCorrect);

    // ✅ 标记单词为已学习（更新Day进度）
    markWordAsLearned(word);

    // ✅ 记录已答过的单词（只针对Day学习模式）
    if (testType === 'day' && currentLearningDay) {
        const progress = Storage.getVocabularyProgress(currentVocabulary);
        const dayProgress = getDayProgress(currentVocabulary, currentLearningDay);

        if (!dayProgress.answeredWords) {
            dayProgress.answeredWords = [];
        }

        // 添加到已答列表（如果还没有）
        if (!dayProgress.answeredWords.includes(word)) {
            dayProgress.answeredWords.push(word);

            // ✅ 立即更新 wordsLearned（实时更新进度）
            dayProgress.wordsLearned = dayProgress.answeredWords.length;

            // 保存进度
            Storage.saveVocabularyProgress(currentVocabulary, progress);

            console.log(`✅ 听写题：记录已答单词: ${word}, wordsLearned更新为: ${dayProgress.wordsLearned}`);
        }
    }

    if (isCorrect) {
        feedback.textContent = '✅ 正确！';
        feedback.className = 'text-2xl font-bold mb-4 text-green-500';
        testResults.mastered++;
    } else {
        feedback.textContent = '❌ 错误';
        feedback.className = 'text-2xl font-bold mb-4 text-red-500';

        // 显示完整的单词信息
        const wordObj = testWords[currentWordIndex];
        correctAnswerText.innerHTML = `
            <p style="font-size: 20px; font-weight: bold; margin: 12px 0 10px 0;">${wordObj.word}</p>
            <p style="font-size: 13px; color: #666; margin: 10px 0;">${wordObj.phonetic || ''}</p>
            <p style="font-size: 14px; color: #666; margin: 10px 0;">${wordObj.definition || ''}</p>
        `;

        testResults.notMastered++;
    }

    // 不自动跳到下一题，让用户手动点击"下一题"按钮
}

function skipDictation() {
    testResults.notMastered++;

    currentWordIndex++;
    if (currentWordIndex >= testWords.length) {
        showTestResult();
    } else {
        showCurrentDictationWord();
    }
}

// 听写测试模式：上一题
function prevDictationWord() {
    if (currentWordIndex > 0) {
        currentWordIndex--;
        showCurrentDictationWord();
    }
}

// 听写测试模式：下一题
function nextDictationWord() {
    currentWordIndex++;
    if (currentWordIndex >= testWords.length) {
        showTestResult();
    } else {
        showCurrentDictationWord();
    }
}

// 宽松判分规则
function checkSpelling(userAnswer, correctAnswer) {
    if (userAnswer === correctAnswer) return true;

    // 计算编辑距离
    const distance = levenshteinDistance(userAnswer, correctAnswer);

    // 允许1个字符的差异
    if (distance <= 1) return true;

    return false;
}

// 计算编辑距离
function levenshteinDistance(a, b) {
    const matrix = [];

    for (let i = 0; i <= b.length; i++) {
        matrix[i] = [i];
    }

    for (let j = 0; j <= a.length; j++) {
        matrix[0][j] = j;
    }

    for (let i = 1; i <= b.length; i++) {
        for (let j = 1; j <= a.length; j++) {
            if (b.charAt(i - 1) === a.charAt(j - 1)) {
                matrix[i][j] = matrix[i - 1][j - 1];
            } else {
                matrix[i][j] = Math.min(
                    matrix[i - 1][j - 1] + 1,
                    matrix[i][j - 1] + 1,
                    matrix[i - 1][j] + 1
                );
            }
        }
    }

    return matrix[b.length][a.length];
}

// ==================== 拼写题测试模式 ====================
// 拼写题答案记录
let spellingAnswers = {};

// 显示当前拼写题
function showCurrentSpellingWord() {
    if (!testWords || testWords.length === 0 || currentWordIndex >= testWords.length) {
        console.error('testWords为空或索引越界:', { testWords, currentWordIndex });
        alert('测试数据错误，请重新开始测试');
        exitTest();
        return;
    }

    const word = testWords[currentWordIndex];
    if (!word || !word.word) {
        console.error('单词对象无效:', word);
        alert('单词数据错误，请重新开始测试');
        exitTest();
        return;
    }

    document.getElementById('spellingDefinition').textContent = word.definition;
    document.getElementById('spellingPartOfSpeech').textContent = word.partOfSpeech || '';
    document.getElementById('spellingInput').value = '';
    document.getElementById('spellingInput').disabled = false;
    document.getElementById('spellingResult').style.visibility = 'hidden';

    // 自动标记为"已学习"
    markWordAsLearned(word.word);

    // ✅ 更新收藏按钮状态
    updateAllFavoriteButtons(word.word);

    // 更新进度
    document.getElementById('testProgress').textContent = `本次测试：${currentWordIndex + 1}/${testWords.length} 题`;
}

// 提交拼写题答案
function submitSpelling() {
    const userAnswer = document.getElementById('spellingInput').value.trim().toLowerCase();
    const correctAnswer = testWords[currentWordIndex].word.toLowerCase();
    const result = document.getElementById('spellingResult');
    const feedback = document.getElementById('spellingFeedback');
    const correctAnswerText = document.getElementById('spellingCorrectAnswer');

    result.style.visibility = 'visible';

    // 拼写题使用精确匹配，不允许模糊匹配
    const isCorrect = userAnswer === correctAnswer;

    // 保存答案记录
    spellingAnswers[currentWordIndex] = {
        userAnswer: document.getElementById('spellingInput').value.trim(),
        isCorrect: isCorrect
    };

    // 禁用输入框，防止修改
    document.getElementById('spellingInput').disabled = true;

    // 使用艾宾浩斯逻辑标记单词
    const word = testWords[currentWordIndex].word;
    const wordObj = testWords[currentWordIndex];
    EbbinghausReview.markWord(currentVocabulary, word, isCorrect);

    // ✅ 标记单词为已学习（更新Day进度）
    markWordAsLearned(word);

    // ✅ 记录已答过的单词（只针对Day学习模式）
    if (testType === 'day' && currentLearningDay) {
        const progress = Storage.getVocabularyProgress(currentVocabulary);
        const dayProgress = getDayProgress(currentVocabulary, currentLearningDay);

        if (!dayProgress.answeredWords) {
            dayProgress.answeredWords = [];
        }

        // 添加到已答列表（如果还没有）
        if (!dayProgress.answeredWords.includes(word)) {
            dayProgress.answeredWords.push(word);

            // ✅ 立即更新 wordsLearned（实时更新进度）
            dayProgress.wordsLearned = dayProgress.answeredWords.length;

            // 保存进度
            Storage.saveVocabularyProgress(currentVocabulary, progress);

            console.log(`✅ 拼写题：记录已答单词: ${word}, wordsLearned更新为: ${dayProgress.wordsLearned}`);
        }
    }

    if (isCorrect) {
        feedback.textContent = '✅ 正确！';
        feedback.style.color = '#4CAF50';
        testResults.mastered++;
    } else {
        feedback.textContent = '❌ 错误';
        feedback.style.color = '#999999';
        correctAnswerText.textContent = '正确答案：' + testWords[currentWordIndex].word;
        testResults.notMastered++;
    }

    // 不自动跳到下一题，让用户手动点击"下一题"按钮
}

// 拼写题测试模式：上一题
function prevSpellingWord() {
    if (currentWordIndex > 0) {
        currentWordIndex--;
        showCurrentSpellingWord();
    }
}

// 拼写题测试模式：下一题
function nextSpellingWord() {
    currentWordIndex++;
    if (currentWordIndex >= testWords.length) {
        showTestResult();
    } else {
        showCurrentSpellingWord();
    }
}

// ==================== 选择题测试模式 ====================
// 存储每题的答题状态
let choiceAnswers = {}; // { index: { selected: string, correct: boolean, mastered: boolean | null } }

function showCurrentChoiceQuestion() {
    if (!testWords || testWords.length === 0 || currentWordIndex >= testWords.length) {
        console.error('testWords为空或索引越界:', { testWords, currentWordIndex });
        alert('测试数据错误，请重新开始测试');
        exitTest();
        return;
    }

    const word = testWords[currentWordIndex];
    if (!word || !word.word) {
        console.error('单词对象无效:', word);
        alert('单词数据错误，请重新开始测试');
        exitTest();
        return;
    }

    document.getElementById('choiceWord').textContent = word.word;
    document.getElementById('choicePhonetic').textContent = word.phonetic;
    document.getElementById('choicePartOfSpeech').textContent = word.partOfSpeech;
    document.getElementById('choiceFeedback').style.visibility = 'hidden';

    // 自动标记为"已学习"
    markWordAsLearned(word.word);

    // ✅ 更新收藏按钮状态
    updateAllFavoriteButtons(word.word);

    // 生成选项
    const options = generateChoiceOptions(word);
    console.log('生成的选项:', options);  // 调试信息

    const optionsContainer = document.getElementById('choiceOptions');
    optionsContainer.innerHTML = '';  // 这会清空所有旧按钮和事件监听器

    if (options.length === 0) {
        console.error('选项数组为空！');
        return;
    }

    options.forEach((option, index) => {
        const button = document.createElement('button');
        button.className = 'option-btn';
        button.textContent = option;
        button.disabled = false;  // 明确设置按钮为可用状态
        button.style.cursor = 'pointer';  // 明确设置鼠标样式
        button.removeAttribute('aria-disabled');  // 移除可能的aria-disabled属性

        // 移除所有可能的样式类
        button.classList.remove('correct', 'wrong');

        // 使用 onclick 代替 addEventListener，避免内存泄漏
        button.onclick = () => selectChoiceOption(index, word.definition, word);
        optionsContainer.appendChild(button);
    });

    console.log('已创建选项按钮数量:', optionsContainer.children.length);  // 调试信息

    // 更新进度
    document.getElementById('testProgress').textContent = `本次测试：${currentWordIndex + 1}/${testWords.length} 题`;

    // 如果已经答过这题，恢复状态并禁用所有选项
    if (choiceAnswers[currentWordIndex]) {
        const answer = choiceAnswers[currentWordIndex];
        // 恢复选项状态 - 只选择当前容器内的按钮
        const optionButtons = optionsContainer.querySelectorAll('.option-btn');
        optionButtons.forEach((btn, idx) => {
            // 禁用所有按钮，防止修改答案
            btn.disabled = true;
            btn.style.cursor = 'not-allowed';

            if (btn.textContent === answer.selected) {
                if (answer.correct) {
                    btn.classList.add('correct');
                } else {
                    btn.classList.add('wrong');
                }
            }
        });

        // 显示反馈
        showChoiceFeedback(answer.correct, word.definition, true);
    }

    // 更新"下一题"按钮文本（最后一题显示"完成测试"）
    const nextButton = document.getElementById('choiceNextButton');
    if (nextButton) {
        if (currentWordIndex >= testWords.length - 1) {
            nextButton.textContent = '✅ 完成测试';
        } else {
            nextButton.textContent = '➡️ 下一题';
        }
    }
}

// 选择题测试模式：选择选项
function selectChoiceOption(index, correctDefinition, word) {
    const optionsContainer = document.getElementById('choiceOptions');
    const optionButtons = optionsContainer.querySelectorAll('.option-btn');
    const selectedButton = optionButtons[index];
    const selectedOption = selectedButton.textContent;

    const isCorrect = selectedOption === correctDefinition;

    // 记录答案
    choiceAnswers[currentWordIndex] = {
        selected: selectedOption,
        correct: isCorrect
    };

    // 禁用所有按钮，防止修改答案
    optionButtons.forEach(btn => {
        btn.disabled = true;
        btn.style.cursor = 'not-allowed';
    });

    // 标记选中的按钮
    if (isCorrect) {
        selectedButton.classList.add('correct');
        testResults.mastered++;

        // ✅ 标记单词为已学习（更新Day进度）
        markWordAsLearned(word.word);

        // ✅ 记录已答过的单词（只针对Day学习模式）
        if (testType === 'day' && currentLearningDay) {
            const progress = Storage.getVocabularyProgress(currentVocabulary);
            const dayProgress = getDayProgress(currentVocabulary, currentLearningDay);

            if (!dayProgress.answeredWords) {
                dayProgress.answeredWords = [];
            }

            // 添加到已答列表（如果还没有）
            if (!dayProgress.answeredWords.includes(word.word)) {
                dayProgress.answeredWords.push(word.word);

                // ✅ 立即更新 wordsLearned（实时更新进度）
                dayProgress.wordsLearned = dayProgress.answeredWords.length;

                // 保存进度
                Storage.saveVocabularyProgress(currentVocabulary, progress);

                console.log(`✅ 选择题：记录已答单词: ${word.word}, wordsLearned更新为: ${dayProgress.wordsLearned}`);
            }
        }

        // 标记为已掌握
        const progress = Storage.getVocabularyProgress(currentVocabulary);
        if (!progress.mastered.includes(word.word)) {
            progress.mastered.push(word.word);
            Storage.saveVocabularyProgress(currentVocabulary, progress);
        }
    } else {
        selectedButton.classList.add('wrong');
        // 显示正确答案
        optionButtons.forEach(btn => {
            if (btn.textContent === correctDefinition) {
                btn.classList.add('correct');
            }
        });
        testResults.notMastered++;

        // 记录到错题本
        const progress = Storage.getVocabularyProgress(currentVocabulary);
        const wordObj = vocabularies[currentVocabulary].words.find(w => w.word === word.word);
        const exists = progress.mistakes && progress.mistakes.some(m => {
            const mistakeWord = typeof m === 'string' ? m : m.word;
            return mistakeWord === word.word;
        });
        
        if (!exists) {
            if (!progress.mistakes) progress.mistakes = [];
            progress.mistakes.push(wordObj);
            Storage.saveVocabularyProgress(currentVocabulary, progress);
            console.log('✅ 已将错题记录到错题本: ' + word.word); 
        } else {
            console.log('ℹ️ 错题已存在，跳过重复记录: ' + word.word); 
        }
    }

    // 显示反馈
    showChoiceFeedback(isCorrect, correctDefinition, false);
}

function generateChoiceOptions(correctWord) {
    const allWords = vocabularies[currentVocabulary].words;
    console.log('当前词库单词总数:', allWords.length);  // 调试信息

    const options = [correctWord.definition];

    // 随机选择3个错误选项（从词库中选取）
    const shuffled = [...allWords].sort(() => Math.random() - 0.5);
    let count = 0;
    for (const word of shuffled) {
        if (word.word !== correctWord.word && !options.includes(word.definition)) {
            options.push(word.definition);
            count++;
            if (count >= 3) break;
        }
    }

    // 打乱选项顺序
    const finalOptions = options.sort(() => Math.random() - 0.5);
    console.log('生成的选项数量:', finalOptions.length);  // 调试信息
    return finalOptions;
}

function showChoiceFeedback(isCorrect, correctDefinition, isRestored) {
    console.log('showChoiceFeedback 被调用');
    console.log('isCorrect:', isCorrect, 'isRestored:', isRestored);

    const feedback = document.getElementById('choiceFeedback');
    const feedbackText = document.getElementById('choiceFeedbackText');
    const correctAnswerText = document.getElementById('choiceCorrectAnswer');

    feedback.style.visibility = 'visible';

    if (isCorrect) {
        feedbackText.textContent = '✅ 正确！';
        feedbackText.className = 'choice-feedback-correct';
    } else {
        feedbackText.textContent = '❌ 错误';
        feedbackText.className = 'choice-feedback-wrong';
    }

    correctAnswerText.textContent = `正确答案：${correctDefinition}`;

    // 不再自动跳转，用户需要手动点击"下一题"按钮
}

function prevChoiceQuestion() {
    if (currentWordIndex > 0) {
        currentWordIndex--;
        showCurrentChoiceQuestion();
    }
}

function nextChoiceQuestion() {
    try {
        debugLog('nextChoiceQuestion 被调用');
        debugLog(`currentWordIndex: ${currentWordIndex}, testWords.length: ${testWords.length}`);

        if (currentWordIndex < testWords.length - 1) {
            currentWordIndex++;
            debugLog(`进入下一题，索引变为: ${currentWordIndex}`);
            showCurrentChoiceQuestion();
        } else {
            debugLog('最后一题完成，准备显示结果页面');
            showTestResult();
        }
    } catch (error) {
        debugLog('❌❌❌ nextChoiceQuestion 发生错误 ❌❌❌');
        debugLog(`错误信息: ${error.message}`);
        debugLog(`错误堆栈: ${error.stack}`);
        console.error('nextChoiceQuestion 错误:', error);
    }
}

function tryNextChoiceQuestion() {
    debugLog('=== tryNextChoiceQuestion 被调用 ===');
    debugLog(`当前状态: currentWordIndex=${currentWordIndex}, testWords.length=${testWords.length}`);

    // 检查按钮状态
    const nextButton = document.getElementById('choiceNextButton');
    debugLog(`按钮元素: ${nextButton ? '找到' : '未找到'}`);
    debugLog(`按钮disabled: ${nextButton ? nextButton.disabled : 'N/A'}`);

    // 直接跳转到下一题
    debugLog('准备调用 nextChoiceQuestion()...');
    nextChoiceQuestion();
}

// ==================== 测试结果 ====================
function showTestResult() {
    try {
        debugLog('=== showTestResult 开始 ===');
        debugLog(`currentLearningDay: ${currentLearningDay}`);
        debugLog(`testType: ${testType}`);

        // 检查testResults是否有效
        if (!testResults) {
            debugLog('❌错误：testResults未定义！');
            return;
        }
        debugLog(`testResults: ${JSON.stringify(testResults)}`);

        // 检查DOM元素是否存在
        debugLog('检查DOM元素...');
        const randomMode = document.getElementById('randomTestMode');
        const dictationMode = document.getElementById('dictationTestMode');
        const choiceMode = document.getElementById('choiceTestMode');
        const resultDiv = document.getElementById('testResult');

        debugLog(`randomTestMode元素: ${randomMode ? '✓找到' : '✗未找到'}`);
        debugLog(`dictationTestMode元素: ${dictationMode ? '✓找到' : '✗未找到'}`);
        debugLog(`choiceTestMode元素: ${choiceMode ? '✓找到' : '✗未找到'}`);
        debugLog(`testResult元素: ${resultDiv ? '✓找到' : '✗未找到'}`);

        if (choiceMode) {
            debugLog(`choiceTestMode之前的类名: ${choiceMode.className}`);
        }
        if (resultDiv) {
            debugLog(`testResult之前的类名: ${resultDiv.className}`);
        }

        // 隐藏所有测试模式
        debugLog('开始隐藏测试模式...');
        if (randomMode) {
            randomMode.classList.add('hidden');
            debugLog('randomTestMode已隐藏');
        }
        if (dictationMode) {
            dictationMode.classList.add('hidden');
            debugLog('dictationTestMode已隐藏');
        }
        if (choiceMode) {
            choiceMode.classList.add('hidden');
            debugLog('choiceTestMode已隐藏');
            debugLog(`choiceTestMode之后的类名: ${choiceMode.className}`);
        }

        // 显示结果
        debugLog('开始显示结果页面...');
        if (resultDiv) {
            resultDiv.classList.remove('hidden');
            // 移除可能存在的内联样式，让CSS class控制显示/隐藏
            resultDiv.style.removeProperty('display');
            debugLog('testResult已显示');
            debugLog(`testResult之后的类名: ${resultDiv.className}`);
        } else {
            debugLog('❌严重错误：testResult元素不存在！');
            return;
        }

        debugLog('开始填充测试结果数据...');
        document.getElementById('resultMastered').textContent = testResults.mastered;
        document.getElementById('resultNotMastered').textContent = testResults.notMastered;

        const accuracy = testResults.total > 0
            ? Math.round((testResults.mastered / testResults.total) * 100)
            : 0;
        document.getElementById('resultAccuracy').textContent = accuracy + '%';

        // 显示错题消息
        const actualAnswered = testResults.mastered + testResults.notMastered;
        if (actualAnswered === 0) {
            document.getElementById('mistakeMessage').textContent = '未完成任何题目';
        } else if (testResults.notMastered > 0) {
            document.getElementById('mistakeMessage').textContent =
                `未掌握的${testResults.notMastered}个单词已加入错题本`;
        } else {
            document.getElementById('mistakeMessage').textContent = '太棒了！全部掌握！';
        }

        debugLog('测试结果数据填充完成');

        // 在结果页面添加提示信息
        const resultTitle = document.getElementById('resultTitle');
        if (resultTitle) {
            resultTitle.innerHTML = `📝 复习完成！${comparisonHtml ? '<br>' + comparisonHtml : ''}`;
        }

        // 保存统计数据
        Storage.updateTodayStats(testResults.total, testResults.mastered);
        Storage.recordTestResult(testResults.mastered, testResults.total);
        debugLog('统计数据已保存');

        // 标记单词为已学习（全局复习模式需要特殊处理）
        debugLog('开始标记单词为已学习...');
        if (testType === 'global-review') {
            // 全局复习模式：每个单词来自不同词库
            testWords.forEach(word => {
                const vocabId = word._vocabId;
                const vocabulary = vocabularies[vocabId];
                const wordIndex = vocabulary.words.findIndex(
                    w => w.word === word.word
                );
                if (wordIndex !== -1) {
                    EbbinghausReview.markAsLearned(vocabId, wordIndex);
                }
            });
        } else {
            // 单个词库模式
            testWords.forEach(word => {
                const wordIndex = vocabularies[currentVocabulary].words.findIndex(
                    w => w.word === word.word
                );
                if (wordIndex !== -1) {
                    EbbinghausReview.markAsLearned(currentVocabulary, wordIndex);
                }
            });
        }
        debugLog('单词标记完成');

        // ✅ 更新Day进度（如果是Day学习模式）
        if (currentLearningDay && testType === 'day') {
            const masteredCount = testResults.mastered;
            const actualAnswered = testResults.mastered + testResults.notMastered;
            debugLog(`更新Day ${currentLearningDay}进度: mastered=${masteredCount}, total=${actualAnswered}`);
            updateDayProgress(currentLearningDay, masteredCount, actualAnswered);
        }

        // 更新结果页面的按钮（根据学习模式）
        const dayLearningButtons = document.getElementById('dayLearningButtons');
        const reviewPromptButtons = document.getElementById('reviewPromptButtons');
        const continueLearningButtons = document.getElementById('continueLearningButtons');
        const normalButtons = document.getElementById('normalButtons');

        console.log('设置按钮显示 - currentLearningDay:', currentLearningDay, 'testType:', testType);

        // ✅ 优先判断currentLearningDay（更可靠）
        if (currentLearningDay) {
            // Day学习模式：显示普通Day学习按钮
            dayLearningButtons.style.display = 'flex';
            continueLearningButtons.style.display = 'none';
            normalButtons.style.display = 'none';
            console.log('✅ 显示Day学习按钮');
        } else if (testType === 'review' || testType === 'day-review') {
            // 复习模式：检查是否还有新学任务
            const nextDay = getNextLearningDay(currentVocabulary);

            if (nextDay !== null) {
                // 还有新学任务，显示继续学习按钮
                continueLearningButtons.style.display = 'flex';
                dayLearningButtons.style.display = 'none';
                normalButtons.style.display = 'none';
            } else {
                // 没有新学任务，显示普通按钮
                dayLearningButtons.style.display = 'none';
                continueLearningButtons.style.display = 'none';
                normalButtons.style.display = 'flex';
            }
        } else {
            // 其他模式：显示普通按钮
            dayLearningButtons.style.display = 'none';
            continueLearningButtons.style.display = 'none';
            normalButtons.style.display = 'flex';
        }

        // ✅ 如果是Day复习模式，更新Day的最后复习时间（放在最后，确保结果页面已经显示）
        if ((testType === 'review' || testType === 'day-review') && testResults.reviewDays && testResults.reviewDays.length > 0) {
            const progress = Storage.getVocabularyProgress(currentVocabulary);
            const today = new Date().toLocalISOString();

            testResults.reviewDays.forEach(dayNumber => {
                const dayProgress = getDayProgress(currentVocabulary, dayNumber);

                // 只有之前已经复习过（lastReviewAt存在）才是真正的复习
                // 首次完成学习不应该设置lastReviewAt
                if (dayProgress.lastReviewAt) {
                    // 这是真正的复习（第二次及以后），更新上次复习时间
                    dayProgress.lastReviewAt = today;
                }
                // 如果是首次完成学习，lastReviewAt保持为null/undefined
            });

            Storage.saveVocabularyProgress(currentVocabulary, progress);

            // 立即刷新学习路径显示
            showLearningPathPage();
        }

        debugLog('=== showTestResult 完成 ===');

    } catch (error) {
        debugLog('❌❌❌ showTestResult 发生错误 ❌❌❌');
        debugLog(`错误信息: ${error.message}`);
        debugLog(`错误堆栈: ${error.stack}`);
        console.error('showTestResult 错误:', error);
    }
}

function restartTest() {
    debugLog('🔄 restartTest 被调用，currentTestMode=' + currentTestMode + ', currentWordIndex=' + currentWordIndex);

    currentWordIndex = 0;
    choiceAnswers = {}; // 清空选择题答案记录
    dictationAnswers = {}; // 清空听写题答案记录
    spellingAnswers = {}; // 清空拼写题答案记录
    testResults = { mastered: 0, notMastered: 0, total: testWords.length };

    hideTestResult(); // 隐藏结果页面（同时清除内联样式）

    if (currentTestMode === 'random') {
        document.getElementById('randomTestMode').classList.remove('hidden');
        showCurrentRandomWord();
    } else if (currentTestMode === 'dictation') {
        document.getElementById('dictationTestMode').classList.remove('hidden');
        showCurrentDictationWord();
    } else if (currentTestMode === 'choice') {
        document.getElementById('choiceTestMode').classList.remove('hidden');
        showCurrentChoiceQuestion();
    } else if (currentTestMode === 'spelling') {
        document.getElementById('spellingTestMode').classList.remove('hidden');
        showCurrentSpellingWord();
    }
}

function exitTest() {
    // 保存当前测试进度（即使中途退出也要保存数据）
    if (testWords && testWords.length > 0) {
        // 计算实际已回答的题目数（已掌握 + 未掌握）
        const actualAnswered = testResults.mastered + testResults.notMastered;
        const masteredCount = testResults.mastered; // 已掌握数

        if (actualAnswered > 0) {
            // 使用实际已回答的题目数作为总题数
            Storage.updateTodayStats(actualAnswered, masteredCount);
            Storage.recordTestResult(masteredCount, actualAnswered);

            // 更新Day进度（如果是Day学习模式）
            if (currentLearningDay && testType === 'day') {
                updateDayProgress(currentLearningDay, masteredCount, actualAnswered);
            }

            // ✅ 如果是Day复习模式，更新Day的最后复习时间（中途退出也更新）
            if ((testType === 'review' || testType === 'day-review') && testResults.reviewDays && testResults.reviewDays.length > 0) {
                const progress = Storage.getVocabularyProgress(currentVocabulary);
                const today = new Date().toLocalISOString();

                testResults.reviewDays.forEach(dayNumber => {
                    const dayProgress = getDayProgress(currentVocabulary, dayNumber);

                    // 只有之前已经复习过（lastReviewAt存在）才是真正的复习
                    // 首次完成学习不应该设置lastReviewAt
                    if (dayProgress.lastReviewAt) {
                        // 这是真正的复习（第二次及以后），更新上次复习时间
                        dayProgress.lastReviewAt = today;
                    }
                    // 如果是首次完成学习，lastReviewAt保持为null/undefined
                });

                Storage.saveVocabularyProgress(currentVocabulary, progress);

                // 显示提示（只在真正复习时显示）
                const reviewedDays = testResults.reviewDays.filter(dayNumber => {
                    const dayProgress = getDayProgress(currentVocabulary, dayNumber);
                    return dayProgress.lastReviewAt === today;
                });

                if (reviewedDays.length > 0) {
                    alert(`✅ 复习时间已更新！\n\nDay ${reviewedDays.sort((a,b) => a-b).join('、')} 的上次复习时间已更新为：${today}`);
                }
            }

            // 标记已学习过的单词
            for (let i = 0; i < currentWordIndex; i++) {
                const word = testWords[i];
                const wordIndex = vocabularies[currentVocabulary].words.findIndex(
                    w => w.word === word.word
                );
                if (wordIndex !== -1) {
                    EbbinghausReview.markAsLearned(currentVocabulary, wordIndex);
                }
            }
        }
    }

    document.getElementById('testPage').classList.add('hidden');

    // 如果是从学习路径进入的，返回学习路径
    if (currentLearningDay) {
        showLearningPathPage();
    } else {
        document.getElementById('mainContent').classList.remove('hidden');
        updateProgressFloat();
    }
}

// ==================== 词库详情 ====================
function showVocabularyDetails(vocabId) {
    currentVocabulary = vocabId;
    const vocabulary = vocabularies[vocabId];

    document.getElementById('vocabularyDetailsTitle').textContent = vocabulary.name;
    document.getElementById('vocabularySearch').value = '';

    // 默认按字母排序显示
    currentSortType = 'alphabetical'; // 重置为默认排序
    renderVocabularyList(vocabulary.words, 'alphabetical');
    updateSortButtons('alphabetical'); // 初始化按钮状态
    document.getElementById('vocabularyDetailsModal').classList.add('active');
}

function closeVocabularyDetails() {
    document.getElementById('vocabularyDetailsModal').classList.remove('active');
}

// ==================== 添加自定义词汇 ====================

// 显示添加词汇弹窗
function showAddWordModal() {
    // 清空输入框
    document.getElementById('newWordEnglish').value = '';
    document.getElementById('newWordPhonetic').value = '';
    document.getElementById('newWordDefinition').value = '';

    // 重置词性选择为默认"词组"
    document.getElementById('newWordPartOfSpeech').value = '词组';
    selectPartOfSpeech('词组');

    // 显示弹窗
    document.getElementById('addWordModal').classList.add('active');
}

// 关闭添加词汇弹窗
function closeAddWordModal() {
    document.getElementById('addWordModal').classList.remove('active');
}

// 关闭成功提示弹窗
function closeAddWordSuccessModal() {
    document.getElementById('addWordSuccessModal').classList.remove('active');
}

// 选择词性
function selectPartOfSpeech(value) {
    // 更新隐藏的input值
    document.getElementById('newWordPartOfSpeech').value = value;

    // 更新按钮样式
    const buttons = document.querySelectorAll('.part-of-speech-btn');
    buttons.forEach(btn => {
        if (btn.getAttribute('data-value') === value) {
            btn.className = 'btn-primary text-sm part-of-speech-btn';
        } else {
            btn.className = 'btn-simple text-sm part-of-speech-btn';
        }
    });
}

// 添加新词汇
function addNewWord() {
    const english = document.getElementById('newWordEnglish').value.trim();
    const phonetic = document.getElementById('newWordPhonetic').value.trim();
    const partOfSpeech = document.getElementById('newWordPartOfSpeech').value;
    const definition = document.getElementById('newWordDefinition').value.trim();

    // 验证必填字段
    if (!english) {
        alert('请输入英文单词！');
        return;
    }
    if (!definition) {
        alert('请输入中文释义！');
        return;
    }

    // 检查音标是否为空
    const hasPhonetic = phonetic.length > 0;
    let warningMessage = '';

    if (!hasPhonetic) {
        warningMessage = '⚠️ 注意：该词汇没有音标，无法播放发音，也不会出现在听写测试中。';
    }

    // 构建新词汇对象
    const newWord = {
        word: english,
        phonetic: phonetic || '',
        definition: definition,
        partOfSpeech: partOfSpeech || '词组',
        isCustom: true, // 标记为自定义词汇
        hasPhonetic: hasPhonetic // 标记是否有音标
    };

    // 保存到当前词库
    const result = saveCustomWord(currentVocabulary, newWord);

    if (!result.success) {
        // 保存失败（词汇已存在），显示错误弹窗
        const successModal = document.getElementById('addWordSuccessModal');
        const successIcon = document.getElementById('addWordSuccessIcon');
        const successTitle = document.getElementById('addWordSuccessTitle');
        const successDetails = document.getElementById('addWordSuccessDetails');

        successIcon.textContent = '❌';
        successTitle.textContent = '添加失败';
        successDetails.textContent = result.message;
        successModal.classList.add('active');
        return;
    }

    // 刷新词表显示
    const vocabulary = vocabularies[currentVocabulary];
    renderVocabularyList(vocabulary.words, currentSortType);

    // ✅ 从saveCustomWord的返回值中获取targetDay
    const targetDay = result.targetDay;

    // 关闭添加词汇弹窗
    closeAddWordModal();

    // 显示成功弹窗
    const successModal = document.getElementById('addWordSuccessModal');
    const successIcon = document.getElementById('addWordSuccessIcon');
    const successTitle = document.getElementById('addWordSuccessTitle');
    const successDetails = document.getElementById('addWordSuccessDetails');

    successIcon.textContent = '✅';
    successTitle.textContent = '添加成功！';
    let detailsText = `已成功添加词汇"${english}"，它将出现在 Day ${targetDay} 中。`;
    if (warningMessage) {
        detailsText += '\n\n' + warningMessage;
    }

    successDetails.textContent = detailsText;
    successModal.classList.add('active');
}

// 保存自定义词汇到 localStorage
function saveCustomWord(vocabId, word) {
    // 从 localStorage 获取自定义词汇列表
    const customWordsKey = `custom_words_${vocabId}`;
    let customWords = JSON.parse(localStorage.getItem(customWordsKey) || '[]');

    // 检查是否已存在
    const exists = customWords.some(w => w.word.toLowerCase() === word.word.toLowerCase());
    if (exists) {
        return { success: false, message: `词汇 "${word.word}" 已存在！` };
    }

    // 添加到列表
    customWords.push(word);

    // 保存到 localStorage
    localStorage.setItem(customWordsKey, JSON.stringify(customWords));

    // ✅ 修复：获取当前词库的实际Day数量（包括已添加的单词）
    const wordsPerDay = 50;
    const totalWords = vocabularies[vocabId].words.length;
    const currentTotalDays = Math.ceil(totalWords / wordsPerDay);

    // ✅ 计算最后一个Day有多少个单词
    const wordsInLastDay = totalWords % wordsPerDay;
    const lastDayNumber = currentTotalDays;

    // ✅ 如果最后一个Day刚好50个单词，就开新Day
    // 如果不满50个，就添加到最后一个Day的末尾
    let insertIndex;
    let targetDay;

    if (wordsInLastDay === 0) {
        // 最后一个Day刚好50个单词，开新Day
        insertIndex = totalWords; // 添加到末尾，即新Day的第一个
        targetDay = lastDayNumber + 1; // ✅ 返回新Day的编号（例如：31）
    } else {
        // 最后一个Day不满50个，添加到它的末尾
        insertIndex = totalWords; // 添加到当前词库的末尾
        targetDay = lastDayNumber; // 返回最后一个Day的编号
    }

    // 将单词插入
    vocabularies[vocabId].words.splice(insertIndex, 0, word);

    return { success: true, targetDay: targetDay, wordsInLastDay: wordsInLastDay };
}

// 加载自定义词汇（在页面初始化时调用）
function loadCustomWords() {
    Object.keys(vocabularies).forEach(vocabId => {
        const customWordsKey = `custom_words_${vocabId}`;
        const customWords = JSON.parse(localStorage.getItem(customWordsKey) || '[]');

        // 将自定义词汇添加到词库中
        customWords.forEach(word => {
            // 检查是否已存在（避免重复添加）
            const exists = vocabularies[vocabId].words.some(
                w => w.word.toLowerCase() === word.word.toLowerCase()
            );
            if (!exists) {
                vocabularies[vocabId].words.push(word);
            }
        });
    });
}

function renderVocabularyList(words, sortType = 'alphabetical') {
    const container = document.getElementById('vocabularyList');
    container.innerHTML = '';

    // 根据排序类型排序
    let sorted;
    switch(sortType) {
        case 'original':
            // 原始顺序（Excel文件中的顺序）
            sorted = words;
            break;
        case 'alphabetical':
            // A-Z排序
            sorted = [...words].sort((a, b) => a.word.localeCompare(b.word));
            break;
        case 'reverse':
            // Z-A排序
            sorted = [...words].sort((a, b) => b.word.localeCompare(a.word));
            break;
        default:
            sorted = [...words].sort((a, b) => a.word.localeCompare(b.word));
    }

    // 添加序号和单词信息
    sorted.forEach((word, index) => {
        const div = document.createElement('div');
        div.className = 'bg-gray-50 p-4 rounded-lg';
        div.innerHTML = `
            <div class="flex justify-between items-start">
                <div class="flex items-start gap-3" style="flex: 1;">
                    <div class="text-lg font-bold text-gray-400" style="min-width: 50px;">${index + 1}</div>
                    <div style="flex: 1;">
                        <h4 class="font-bold text-lg">${word.word}</h4>
                        <p class="text-gray-600 text-sm">${word.phonetic}</p>
                        <p class="mt-2">${word.definition}</p>
                    </div>
                </div>
                <span class="bg-purple-100 text-purple-700 px-2 py-1 rounded text-sm">${word.partOfSpeech}</span>
            </div>
        `;
        container.appendChild(div);
    });

    // 显示当前可见单词范围信息
    const totalCount = sorted.length;
    const displayInfo = document.createElement('div');
    displayInfo.className = 'text-center text-sm text-gray-500 mt-4';
    displayInfo.textContent = `显示 1-${totalCount} / 共${totalCount}词`;

    // 如果已经有显示信息，先移除
    const existingInfo = container.querySelector('.text-center.text-sm.text-gray-500');
    if (existingInfo) {
        existingInfo.remove();
    }

    container.appendChild(displayInfo);
}

// 排序功能
function sortVocabulary(sortType) {
    currentSortType = sortType; // 保存当前排序方式
    const vocabulary = vocabularies[currentVocabulary];
    renderVocabularyList(vocabulary.words, sortType);

    // 更新排序按钮的选中状态
    updateSortButtons(sortType);
}

// 更新排序按钮的选中状态
function updateSortButtons(activeSortType) {
    // 获取三个排序按钮
    const buttons = document.querySelectorAll('[onclick^="sortVocabulary"]');

    buttons.forEach(button => {
        // 提取按钮的排序类型参数
        const onclickValue = button.getAttribute('onclick');
        const match = onclickValue.match(/sortVocabulary\('(\w+)'\)/);
        if (match) {
            const buttonSortType = match[1];

            // 如果是当前选中的排序类型，应用 btn-primary 样式
            if (buttonSortType === activeSortType) {
                button.className = 'btn-primary text-sm';
            } else {
                // 否则使用 btn-simple 样式
                button.className = 'btn-simple text-sm';
            }
        }
    });
}

function filterVocabularyList() {
    const query = document.getElementById('vocabularySearch').value.toLowerCase();
    const vocabulary = vocabularies[currentVocabulary];
    const filtered = vocabulary.words.filter(word =>
        word.word.toLowerCase().includes(query) ||
        word.definition.toLowerCase().includes(query)
    );
    renderVocabularyList(filtered, currentSortType); // 使用当前排序方式
}

// 点击搜索按钮触发的搜索功能
function triggerSearch() {
    const query = document.getElementById('vocabularySearch').value.toLowerCase().trim();
    const vocabulary = vocabularies[currentVocabulary];

    // 如果输入框为空，显示所有单词
    if (!query) {
        renderVocabularyList(vocabulary.words, currentSortType);
        return;
    }

    // 搜索英文单词和中文释义
    const filtered = vocabulary.words.filter(word =>
        word.word.toLowerCase().includes(query) ||
        word.definition.toLowerCase().includes(query)
    );
    renderVocabularyList(filtered, currentSortType);
}

// ==================== 学习统计 ====================
function showStatistics() {
    document.getElementById('statisticsModal').classList.add('active');

    // 获取统计数据
    const stats = Storage.getGlobalStats();

    // 延迟渲染图表，确保模态框已经完全显示
    setTimeout(() => {
        generateAccuracyChart(stats);
        generateDailyWordsChart(stats);
        generateMasteryChart(stats);
    }, 100);
}

function closeStatistics() {
    document.getElementById('statisticsModal').classList.remove('active');
}

function generateAccuracyChart(stats) {
    const ctx = document.getElementById('accuracyChart').getContext('2d');

    // 销毁已存在的图表实例，避免重复渲染
    const existingChart = Chart.getChart('accuracyChart');
    if (existingChart) {
        existingChart.destroy();
    }

    // 获取最近7天的数据
    const labels = [];
    const data = [];
    for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateStr = date.toLocalISOString();
        labels.push(date.toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' }));

        if (stats.dailyStats[dateStr]) {
            const dayStats = stats.dailyStats[dateStr];
            const accuracy = dayStats.total > 0
                ? Math.round((dayStats.correct / dayStats.total) * 100)
                : 0;
            data.push(accuracy);
        } else {
            data.push(0);
        }
    }

    new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: '正确率 (%)',
                data: data,
                borderColor: 'rgb(102, 126, 234)',
                backgroundColor: 'rgba(102, 126, 234, 0.1)',
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true,
                    max: 100
                }
            }
        }
    });
}

function generateDailyWordsChart(stats) {
    const ctx = document.getElementById('dailyWordsChart').getContext('2d');

    // 销毁已存在的图表实例，避免重复渲染
    const existingChart = Chart.getChart('dailyWordsChart');
    if (existingChart) {
        existingChart.destroy();
    }

    const labels = [];
    const data = [];
    for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateStr = date.toLocalISOString();
        labels.push(date.toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' }));

        if (stats.dailyStats[dateStr]) {
            data.push(stats.dailyStats[dateStr].learned);
        } else {
            data.push(0);
        }
    }

    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: '练习题数',
                data: data,
                backgroundColor: 'rgba(118, 75, 162, 0.7)'
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true,
                    suggestedMax: Math.max(...data) * 1.1
                }
            }
        }
    });
}

function generateMasteryChart(stats) {
    const canvas = document.getElementById('masteryChart');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');

    // 销毁已存在的图表实例
    const existingChart = Chart.getChart('masteryChart');
    if (existingChart) {
        existingChart.destroy();
    }

    // 获取真实的词库数据
    const labels = [];
    const data = [];
    const learnedCounts = [];
    const totalWords = [];

    if (vocabularies && typeof vocabularies === 'object') {
        Object.keys(vocabularies).forEach(vocabId => {
            const vocabulary = vocabularies[vocabId];
            if (vocabulary && vocabulary.words) {
                const progress = Storage.getVocabularyProgress(vocabId);

                labels.push(vocabulary.name);
                learnedCounts.push(progress.learned.length);
                totalWords.push(vocabulary.words.length);

                const learningRate = vocabulary.words.length > 0
                    ? Math.round((progress.learned.length / vocabulary.words.length) * 100)
                    : 0;
                data.push(learningRate);
            }
        });
    }

    // 如果没有数据，使用默认值
    if (labels.length === 0) {
        labels.push('四级必备500词', '四级核心1500词', '六级必备500词', '六级核心1500词');
        data.push(0, 0, 0, 0);
        learnedCounts.push(0, 0, 0, 0);
        totalWords.push(500, 1654, 500, 1500);
    }

    console.log('词库学习率图表数据:', { labels, data, learnedCounts, totalWords });

    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: '学习率 (%)',
                data: data,
                backgroundColor: [
                    'rgba(102, 126, 234, 0.7)',
                    'rgba(118, 75, 162, 0.7)',
                    'rgba(237, 100, 166, 0.7)',
                    'rgba(245, 158, 11, 0.7)'
                ],
                borderWidth: 1,
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    max: 100
                }
            },
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const index = context.dataIndex;
                            const learned = learnedCounts[index];
                            const total = totalWords[index];
                            const rate = context.raw;
                            return `${context.label}: ${learned}/${total} (${rate}%)`;
                        }
                    }
                }
            }
        }
    });
}

// 调试函数：检查数据
function debugMasteryData() {
    const output = document.getElementById('masteryChartOutput');
    const debugDiv = document.getElementById('masteryDebugOutput');
    let lines = [];

    lines.push('=== localStorage 检查 ===');

    // 检查所有 localStorage 键
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key.includes('vocab')) {
            const value = localStorage.getItem(key);
            lines.push(`键: ${key}`);
            try {
                const parsed = JSON.parse(value);
                lines.push(`  已学习: ${parsed.learned ? parsed.learned.length : 0} 个`);
                if (parsed.learned && parsed.learned.length > 0) {
                    lines.push(`  列表: ${JSON.stringify(parsed.learned.slice(0, 5))}...`);
                }
            } catch (e) {
                lines.push(`  解析失败: ${e.message}`);
            }
        }
    }

    lines.push('\n=== vocabularies 对象 ===');
    if (vocabularies) {
        Object.keys(vocabularies).forEach(vocabId => {
            const vocabulary = vocabularies[vocabId];
            const progress = Storage.getVocabularyProgress(vocabId);
            lines.push(`${vocabulary.name}:`);
            lines.push(`  总词数: ${vocabulary.words.length}`);
            lines.push(`  已学习: ${progress.learned.length}`);
            lines.push(`  学习率: ${Math.round(progress.learned.length / vocabulary.words.length * 100)}%`);
        });
    } else {
        lines.push('vocabularies 对象不存在！');
    }

    debugDiv.innerHTML = lines.join('<br>');
    debugDiv.style.display = 'block';
}

// ==================== 错题本 ====================
function showMistakeNotebook() {
    document.getElementById('mistakeNotebookModal').classList.add('active');
    renderMistakeList();
}

function closeMistakeNotebook() {
    document.getElementById('mistakeNotebookModal').classList.remove('active');
}

// 快速复习：点击首页的"开始复习今日单词"按钮
function startQuickReview() {
    // 使用Day级别的复习逻辑
    const reviewDays = getTodayReviewDays(currentVocabulary);

    if (reviewDays.length === 0) {
        alert('今日没有需要复习的Day！');
        return;
    }

    // 从需要复习的Day中提取所有单词
    const allReviewWords = [];
    const today = new Date().toLocalISOString();

    let reviewInfo = `📚 复习前状态确认：\n\n`;
    reviewInfo += `📅 今天日期：${today}\n\n`;

    reviewDays.forEach(dayInfo => {
        const dayWords = getDayWords(currentVocabulary, dayInfo.dayNumber);
        // 标记这些单词来自哪个Day
        dayWords.forEach(word => {
            word._fromDay = dayInfo.dayNumber;
        });
        allReviewWords.push(...dayWords);

        // 添加每个Day的当前状态信息
        const dayProgress = getDayProgress(currentVocabulary, dayInfo.dayNumber);
        reviewInfo += `Day ${dayInfo.dayNumber}:\n`;
        reviewInfo += `  - 上次复习：${dayProgress.lastReviewAt || '从未复习'}\n`;
        reviewInfo += `  - 单词数：${dayWords.length}个\n`;
    });

    reviewInfo += `\n复习完成后，这些Day的"上次复习"时间将更新为：${today}\n\n`;
    reviewInfo += `确认开始复习吗？\n共有 ${allReviewWords.length} 个单词`;

    // 先不弹确认框，直接开始复习，但记录状态用于对比
    if (allReviewWords.length > 0) {
        // 打乱顺序
        shuffleArray(allReviewWords);

        // 设置测试模式
        testWords = allReviewWords;
        testType = 'day-review'; // 标记为Day复习模式
        currentWordIndex = 0;
        testResults = { mastered: 0, notMastered: 0, total: testWords.length, testType: 'day-review' };

        // 记录复习的Day信息（用于完成后更新）
        testResults.reviewDays = reviewDays.map(d => d.dayNumber);

        // 保存复习前的状态，用于完成后对比
        testResults.reviewBeforeState = {};
        reviewDays.forEach(dayInfo => {
            const dayProgress = getDayProgress(currentVocabulary, dayInfo.dayNumber);
            testResults.reviewBeforeState[dayInfo.dayNumber] = dayProgress.lastReviewAt || '从未复习';
        });

        // 显示测试界面
        showTestMode('random');

        // 显示第一个单词
        currentWordIndex = 0;
        showRandomWord();

        // 显示提示（包含复习前的状态）
        alert(reviewInfo);
    }
}

function renderMistakeList() {
    const container = document.getElementById('mistakeList');
    container.innerHTML = '';

    let totalMistakes = 0;
    let vocabHasMistakes = false;

    // 遍历所有词库的错题
    Object.keys(vocabularies).forEach(vocabId => {
        const progress = Storage.getVocabularyProgress(vocabId);

        if (progress.mistakes && progress.mistakes.length > 0) {
            vocabHasMistakes = true;
            const vocabulary = vocabularies[vocabId];

            // 创建词库分组容器（可折叠）
            const vocabDiv = document.createElement('div');
            vocabDiv.className = 'mb-6 border-box p-4';
            vocabDiv.style.background = '#F9F9F9';
            vocabDiv.style.borderRadius = '8px';

            // 词库标题（可点击折叠）
            const vocabHeader = document.createElement('div');
            vocabHeader.className = 'flex justify-between items-center cursor-pointer';
            vocabHeader.onclick = () => {
                const content = vocabDiv.querySelector('.vocab-mistakes-content');
                content.classList.toggle('hidden');
            };

            vocabHeader.innerHTML = `
                <div>
                    <h3 class="font-bold text-lg">${vocabulary.name}</h3>
                    <p class="text-sm text-secondary">${progress.mistakes.length} 个错题</p>
                </div>
                <span class="text-xs text-secondary">点击折叠/展开</span>
            `;

            // 批量操作按钮
            const batchActions = document.createElement('div');
            batchActions.className = 'flex gap-2 mt-3 mb-3';
            batchActions.innerHTML = `
                <button onclick="batchRemoveMistakes('${vocabId}')" class="btn-simple text-sm">批量移除选中</button>
                <button onclick="batchMasterMistakes('${vocabId}')" class="btn-simple text-sm">批量标记已掌握</button>
                <button onclick="selectAllMistakes('${vocabId}')" class="btn-simple text-sm">全选</button>
                <button onclick="deselectAllMistakes('${vocabId}')" class="btn-simple text-sm">取消全选</button>
            `;

            // 错题列表容器
            const mistakesContent = document.createElement('div');
            mistakesContent.className = 'vocab-mistakes-content';
            mistakesContent.style.marginTop = '12px';

            progress.mistakes.forEach((mistake, index) => {
                totalMistakes++;

                // 处理旧格式数据（字符串）和新格式数据（对象）
                let wordText, definitionText;

                if (typeof mistake === 'string') {
                    // 旧格式：从词库中查找完整信息
                    const vocabulary = vocabularies[vocabId];
                    const foundWord = vocabulary.words.find(w => w.word === mistake);

                    if (foundWord) {
                        wordText = foundWord.word;
                        definitionText = foundWord.definition;
                    } else {
                        wordText = mistake;
                        definitionText = '（单词信息未找到）';
                    }
                } else if (mistake && typeof mistake === 'object') {
                    // 新格式：直接使用对象（不显示音标）
                    wordText = mistake.word || '未知单词';
                    definitionText = mistake.definition || '（缺少释义）';
                } else {
                    wordText = '数据错误';
                    definitionText = '无法解析此错题';
                }

                const wordDiv = document.createElement('div');
                wordDiv.className = 'bg-white p-3 rounded-lg mb-2 border border-gray-200';
                wordDiv.innerHTML = `
                    <div class="flex justify-between items-start gap-3">
                        <div style="flex: 1;">
                            <input type="checkbox" class="mistake-checkbox" data-vocab="${vocabId}" data-index="${index}" style="margin-right: 8px;">
                            <span class="font-bold">${wordText}</span>
                            <span class="text-secondary text-sm ml-2">${definitionText}</span>
                        </div>
                        <div class="flex gap-2">
                            <button onclick="markMistakeAsMastered('${vocabId}', ${index})" class="btn-simple text-xs">标记已掌握</button>
                            <button onclick="removeMistake('${vocabId}', ${index})" class="btn-simple text-xs">移除</button>
                        </div>
                    </div>
                `;
                mistakesContent.appendChild(wordDiv);
            });

            vocabDiv.appendChild(vocabHeader);
            vocabDiv.appendChild(batchActions);
            vocabDiv.appendChild(mistakesContent);
            container.appendChild(vocabDiv);
        }
    });

    if (!vocabHasMistakes) {
        container.innerHTML = '<p class="text-center text-secondary py-8">🎉 暂无错题，继续保持！</p>';
    }

    // 更新错题计数
    document.getElementById('mistakeCount').textContent = totalMistakes;
}

// ==================== 收藏功能 ====================
// 更新首页收藏数量显示
function updateFavoriteCount() {
    const favoriteCountEl = document.getElementById('favoriteCount');
    if (!favoriteCountEl) return;

    try {
        if (!currentVocabulary) {
            // 如果没有选择词库，显示0
            favoriteCountEl.textContent = '0';
            return;
        }

        const favorites = Storage.getFavorites(currentVocabulary);
        favoriteCountEl.textContent = favorites.length;
    } catch (error) {
        console.error('更新收藏数量时出错:', error);
        favoriteCountEl.textContent = '0';
    }
}

// 跳转到收藏夹页面
function goToFavorites() {
    // 使用当前选择的词库，如果没有则默认使用四级500词
    const vocabId = currentVocabulary || 'cet4_essential_500';
    window.location.href = `favorites.html?vocab=${vocabId}`;
}

// 更新首页错题数量显示
function updateMistakeCount() {
    const mistakeCountEl = document.getElementById('mistakeCount');
    if (!mistakeCountEl) return;

    try {
        if (!currentVocabulary) {
            // 如果没有选择词库，显示0
            mistakeCountEl.textContent = '0';
            return;
        }

        const progress = Storage.getVocabularyProgress(currentVocabulary);
        const mistakes = progress.mistakes || [];
        mistakeCountEl.textContent = mistakes.length;
    } catch (error) {
        console.error('更新错题数量时出错:', error);
        mistakeCountEl.textContent = '0';
    }
}

// 全选错题
function selectAllMistakes(vocabId) {
    const checkboxes = document.querySelectorAll(`input.mistake-checkbox[data-vocab="${vocabId}"]`);
    checkboxes.forEach(cb => cb.checked = true);
}

// 取消全选
function deselectAllMistakes(vocabId) {
    const checkboxes = document.querySelectorAll(`input.mistake-checkbox[data-vocab="${vocabId}"]`);
    checkboxes.forEach(cb => cb.checked = false);
}

// 批量移除选中的错题
function batchRemoveMistakes(vocabId) {
    const checkboxes = document.querySelectorAll(`input.mistake-checkbox[data-vocab="${vocabId}"]:checked`);

    if (checkboxes.length === 0) {
        alert('请先选择要移除的错题');
        return;
    }

    if (!confirm(`确定要移除选中的 ${checkboxes.length} 个错题吗？`)) {
        return;
    }

    const progress = Storage.getVocabularyProgress(vocabId);
    const indicesToRemove = [];

    checkboxes.forEach(cb => {
        indicesToRemove.push(parseInt(cb.dataset.index));
    });

    // 从后往前删除，避免索引变化
    indicesToRemove.sort((a, b) => b - a);
    indicesToRemove.forEach(index => {
        progress.mistakes.splice(index, 1);
    });

    Storage.saveVocabularyProgress(vocabId, progress);
    renderMistakeList();
    updateProgressFloat();
}

// 批量标记为已掌握
function batchMasterMistakes(vocabId) {
    const checkboxes = document.querySelectorAll(`input.mistake-checkbox[data-vocab="${vocabId}"]:checked`);

    if (checkboxes.length === 0) {
        alert('请先选择要标记的错题');
        return;
    }

    const progress = Storage.getVocabularyProgress(vocabId);
    const indicesToMaster = [];

    checkboxes.forEach(cb => {
        indicesToMaster.push(parseInt(cb.dataset.index));
    });

    // 标记为已掌握（使用艾宾浩斯逻辑）
    indicesToMaster.forEach(index => {
        const mistake = progress.mistakes[index];
        const word = typeof mistake === 'string' ? mistake : mistake.word;

        // 使用艾宾浩斯标记为已掌握
        EbbinghausReview.markWord(vocabId, word, true);
    });

    alert(`✅ 已将 ${checkboxes.length} 个单词标记为已掌握！`);

    renderMistakeList();
    updateProgressFloat();
}

// 标记单个错题为已掌握
function markMistakeAsMastered(vocabId, index) {
    const progress = Storage.getVocabularyProgress(vocabId);
    const mistake = progress.mistakes[index];
    const word = typeof mistake === 'string' ? mistake : mistake.word;

    // 使用艾宾浩斯标记为已掌握
    EbbinghausReview.markWord(vocabId, word, true);

    renderMistakeList();
    updateProgressFloat();
}


function removeMistake(vocabId, index) {
    const progress = Storage.getVocabularyProgress(vocabId);
    progress.mistakes.splice(index, 1);
    Storage.saveVocabularyProgress(vocabId, progress);
    renderMistakeList();
    updateProgressFloat();
}

function testMistakes() {
    // 收集所有错题
    const allMistakes = [];
    Object.keys(vocabularies).forEach(vocabId => {
        const progress = Storage.getVocabularyProgress(vocabId);
        allMistakes.push(...progress.mistakes.map(word => ({ word, vocabId })));
    });

    if (allMistakes.length === 0) {
        alert('暂无错题可测试');
        return;
    }

    // 开始测试错题
    currentVocabulary = allMistakes[0].vocabId; // 使用第一个错题的词库
    testWords = allMistakes.map(item => item.word);
    currentWordIndex = 0;
    testResults = { mastered: 0, notMastered: 0, total: testWords.length };

    closeMistakeNotebook();
    startTest('random'); // 使用随机抽查模式测试错题
}

function exportMistakes() {
    const mistakes = {};
    Object.keys(vocabularies).forEach(vocabId => {
        const progress = Storage.getVocabularyProgress(vocabId);
        if (progress.mistakes.length > 0) {
            mistakes[vocabularies[vocabId].name] = progress.mistakes;
        }
    });

    const dataStr = JSON.stringify(mistakes, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '错题本.json';
    a.click();
    URL.revokeObjectURL(url);
}

// ==================== 数据备份/恢复 ====================
function showBackupModal() {
    document.getElementById('backupModal').classList.add('active');
}

function closeBackupModal() {
    document.getElementById('backupModal').classList.remove('active');
}

function exportData() {
    const backupData = {
        vocabularies: vocabularies,
        progress: {},
        globalStats: Storage.getGlobalStats(),
        exportDate: new Date().toLocalISOString()
    };

    // 导出所有词库的学习进度
    Object.keys(vocabularies).forEach(vocabId => {
        backupData.progress[vocabId] = Storage.getVocabularyProgress(vocabId);
    });

    const dataStr = JSON.stringify(backupData, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `背单词备份_${Storage.getTodayString()}.json`;
    a.click();
    URL.revokeObjectURL(url);
}

function importData() {
    const fileInput = document.getElementById('importFile');
    const file = fileInput.files[0];

    if (!file) {
        alert('请选择备份文件');
        return;
    }

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const backupData = JSON.parse(e.target.result);

            // 恢复全局统计
            if (backupData.globalStats) {
                Storage.saveGlobalStats(backupData.globalStats);
            }

            // 恢复词库进度
            if (backupData.progress) {
                Object.keys(backupData.progress).forEach(vocabId => {
                    Storage.saveVocabularyProgress(vocabId, backupData.progress[vocabId]);
                });
            }

            alert('数据导入成功！');
            closeBackupModal();
            updateProgressFloat();
        } catch (error) {
            alert('导入失败：文件格式错误');
        }
    };
    reader.readAsText(file);
}

// ==================== 打卡图生成 ====================
function generateCheckinImage() {
    const stats = Storage.getGlobalStats();
    const today = Storage.getTodayString();

    // 计算今日数据
    let todayWords = 0;
    let todayAccuracy = 0;

    if (stats.dailyStats[today]) {
        todayWords = stats.dailyStats[today].learned;
        if (stats.dailyStats[today].total > 0) {
            todayAccuracy = Math.round(
                (stats.dailyStats[today].correct / stats.dailyStats[today].total) * 100
            );
        }
    }

    // 更新打卡图数据
    document.getElementById('checkinTodayWords').textContent = todayWords;
    document.getElementById('checkinAccuracy').textContent = todayAccuracy + '%';
    document.getElementById('checkinTotalWords').textContent = stats.totalMastered;

    document.getElementById('checkinModal').classList.add('active');
}

function closeCheckinModal() {
    document.getElementById('checkinModal').classList.remove('active');
}

function downloadCheckinImage() {
    const card = document.getElementById('checkinCard');

    html2canvas(card, {
        backgroundColor: null,
        scale: 2 // 提高清晰度
    }).then(canvas => {
        const url = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = url;
        a.download = `四六级背词打卡_${Storage.getTodayString()}.png`;
        a.click();

        // 复制小红书文案
        const stats = Storage.getGlobalStats();
        const text = `四六级背单词神器！无广告纯免费，搭配小红书豹豹宝知识库，备考效率翻倍\n\n今日背词：${document.getElementById('checkinTodayWords').textContent}\n正确率：${document.getElementById('checkinAccuracy').textContent}\n累计掌握：${document.getElementById('checkinTotalWords').textContent}词\n\n#四六级 #背单词 #英语学习 #豹豹宝`;
        navigator.clipboard.writeText(text).then(() => {
            alert('打卡图已下载！小红书文案已复制到剪贴板，可直接发布～');
        });
    });
}

// ==================== 艾宾浩斯复习 ====================
function goToReview() {
    // 收集所有需要复习的单词
    const allReviewWords = [];
    Object.keys(vocabularies).forEach(vocabId => {
        const reviewWords = EbbinghausReview.getWordsToReview(vocabId);
        reviewWords.forEach(item => {
            allReviewWords.push({
                word: vocabularies[vocabId].words[item.wordIndex],
                vocabId: vocabId,
                reviewLevel: item.reviewLevel
            });
        });
    });

    // 优先添加错题
    const allMistakes = [];
    Object.keys(vocabularies).forEach(vocabId => {
        const progress = Storage.getVocabularyProgress(vocabId);
        progress.mistakes.forEach(word => {
            allMistakes.push({ word, vocabId });
        });
    });

    if (allMistakes.length === 0 && allReviewWords.length === 0) {
        alert('暂无需要复习的单词');
        return;
    }

    // 混合错题和复习单词（优先错题）
    const reviewList = [...allMistakes.map(item => item.word), ...allReviewWords.map(item => item.word)];

    // 开始复习
    currentVocabulary = allMistakes.length > 0 ? allMistakes[0].vocabId : allReviewWords[0].vocabId;
    testWords = reviewList;
    currentWordIndex = 0;
    testResults = { mastered: 0, notMastered: 0, total: testWords.length };

    document.getElementById('mainContent').classList.add('hidden');
    document.getElementById('testPage').classList.remove('hidden');

    document.getElementById('testTitle').textContent = '艾宾浩斯复习';

    document.getElementById('randomTestMode').classList.remove('hidden');
    document.getElementById('dictationTestMode').classList.add('hidden');
    document.getElementById('choiceTestMode').classList.add('hidden');
    document.getElementById('spellingTestMode').classList.add('hidden');
    hideTestResult(); // 隐藏结果页面（同时清除内联样式）

    showCurrentRandomWord();
}

// ==================== 更新进度悬浮窗 ====================
function updateProgressFloat() {
    // 更新每个词库的进度条
    Object.keys(vocabularies).forEach(vocabId => {
        updateVocabProgressBar(vocabId);
    });

    // 更新今日学习统计
    updateTodayStats();

    // 更新今日待复习提示
    const todayReviewCount = EbbinghausReview.getTotalTodayReviewCount();
    const reviewSection = document.getElementById('todayReviewSection');

    if (reviewSection) {
        if (todayReviewCount > 0) {
            reviewSection.style.display = 'block';
        } else {
            reviewSection.style.display = 'none';
        }
    }
}

// 更新今日学习统计
function updateTodayStats() {
    const stats = Storage.getGlobalStats();
    const today = Storage.getTodayString();

    // 获取今日数据
    let todayNew = 0;
    let todayReview = 0;
    let todayCorrect = 0;
    let todayTotal = 0;

    if (stats.dailyStats[today]) {
        todayNew = stats.dailyStats[today].learned || 0;
        todayCorrect = stats.dailyStats[today].correct || 0;
        todayTotal = stats.dailyStats[today].total || 0;
    }

    // 计算今日复习数（艾宾浩斯系统）
    todayReview = EbbinghausReview.getTotalTodayReviewCount();

    // 计算正确率
    const accuracy = todayTotal > 0 ? Math.round((todayCorrect / todayTotal) * 100) : 0;

    // 首页统计已删除，不再更新显示
}

// 更新词库进度条
function updateVocabProgressBar(vocabId) {
    const vocabulary = vocabularies[vocabId];
    const progress = Storage.getVocabularyProgress(vocabId);
    const container = document.querySelector(`.progress-bar-container[data-vocab="${vocabId}"]`);

    if (!container) return;

    const totalWords = vocabulary.words.length;
    const config = getVocabDayConfig(vocabId);

    // 计算所有Day的已学单词数（包括进行中的Day）
    let totalWordsLearned = 0;
    for (let day = 1; day <= config.totalDays; day++) {
        const dayProgress = progress.dayProgress && progress.dayProgress[day];
        if (dayProgress && dayProgress.wordsLearned) {
            totalWordsLearned += dayProgress.wordsLearned;
        }
    }

    const learnedRate = totalWords > 0
        ? (totalWordsLearned >= totalWords ? 100 : Math.floor((totalWordsLearned / totalWords) * 100))
        : 0;

    // 更新文本 - 只显示已学习
    container.querySelector('.progress-text').textContent =
        `已学习：${totalWordsLearned}/${totalWords} (${learnedRate}%)`;

    // 隐藏掌握程度的文本
    const masteredText = container.querySelector('.mastered-text');
    if (masteredText) masteredText.style.display = 'none';

    // 更新进度条宽度 - 只显示已学习进度
    const learnedBar = container.querySelector('.progress-learned');
    if (learnedBar) learnedBar.style.width = `${learnedRate}%`;

    // 隐藏掌握程度进度条
    const masteredBar = container.querySelector('.progress-mastered');
    if (masteredBar) masteredBar.style.display = 'none';
}

// ==================== 初始化 ====================
document.addEventListener('DOMContentLoaded', function() {
    // 加载自定义词汇
    loadCustomWords();

    initDarkMode();
    updateProgressFloat();

    // ✅ 更新收藏数量
    try {
        updateFavoriteCount();
    } catch (error) {
        console.error('更新收藏数量时出错:', error);
    }

    // ✅ 更新错题数量
    try {
        updateMistakeCount();
    } catch (error) {
        console.error('更新错题数量时出错:', error);
    }

    // 🔒 防护措施3: 页面加载时检查并修复所有词库的Day解锁状态
    Object.keys(vocabularies).forEach(vocabId => {
        verifyAndFixDayUnlocks(vocabId);
    });

    // ✅ 检查是否从收藏夹跳转过来进行测试
    try {
        const urlParams = new URLSearchParams(window.location.search);
        const test = urlParams.get('test');

        if (test === 'favorites') {
            console.log('检测到收藏测试，准备开始...');

            // 延迟执行，确保页面完全加载
            setTimeout(() => {
                try {
                    // 从sessionStorage读取数据
                    const favoriteTestWords = sessionStorage.getItem('favoriteTestWords');
                    const favoriteTestVocab = sessionStorage.getItem('favoriteTestVocab');
                    const favoriteTestMode = sessionStorage.getItem('favoriteTestMode') || 'choice';

                    if (!favoriteTestWords || !favoriteTestVocab) {
                        alert('收藏测试数据丢失');
                        return;
                    }

                    const words = JSON.parse(favoriteTestWords);
                    const vocab = vocabularies[favoriteTestVocab];

                    if (!vocab) {
                        alert('词库加载失败');
                        return;
                    }

                    // 获取完整的单词对象
                    const testWordsList = vocab.words.filter(word => words.includes(word.word));

                    // 清除sessionStorage
                    sessionStorage.removeItem('favoriteTestWords');
                    sessionStorage.removeItem('favoriteTestVocab');
                    sessionStorage.removeItem('favoriteTestMode');

                    // 开始测试
                    currentVocabulary = favoriteTestVocab;
                    startTestWithWords(favoriteTestMode, testWordsList, 'favorites');

                } catch (error) {
                    console.error('收藏测试启动失败:', error);
                    alert('启动收藏测试失败：' + error.message);
                }
            }, 1000);
        }
    } catch (error) {
        console.error('检查URL参数时出错:', error);
    }

    // 首次访问显示帮助
    if (!localStorage.getItem('hasVisited')) {
        showHelp();
        localStorage.setItem('hasVisited', 'true');
    }
});

// ==================== 纯白打卡图功能 ====================

// 填充打卡文案
function fillCheckinText(text) {
    document.getElementById('customText').value = text;
    updateCheckinText();
}

// 更新打卡图预览文案
function updateCheckinText() {
    const customText = document.getElementById('customText').value;
    document.getElementById('checkinCustomText').textContent = customText || '坚持就是胜利';
}

// 修改打卡图生成函数 - 纯白极简版
const originalGenerateCheckinImage = generateCheckinImage;
generateCheckinImage = function() {
    const stats = Storage.getGlobalStats();
    const today = Storage.getTodayString();

    // 计算今日数据
    let todayWords = 0;
    let todayAccuracy = 0;

    if (stats.dailyStats[today]) {
        todayWords = stats.dailyStats[today].learned;
        if (stats.dailyStats[today].total > 0) {
            todayAccuracy = Math.round(
                (stats.dailyStats[today].correct / stats.dailyStats[today].total) * 100
            );
        }
    }

    // 更新打卡图数据
    document.getElementById('checkinTodayWords').textContent = todayWords;
    document.getElementById('checkinAccuracy').textContent = todayAccuracy + '%';
    document.getElementById('checkinTotalWords').textContent = stats.totalMastered;

    // 重置文案
    document.getElementById('customText').value = '';
    document.getElementById('checkinCustomText').textContent = '坚持就是胜利';

    document.getElementById('checkinModal').classList.add('active');
}

// ==================== 艾宾浩斯复习逻辑 ====================

// 获取今日需要学习的单词（复习+新学）
function getTodayWords(vocabId) {
    const vocabulary = vocabularies[vocabId];
    const progress = Storage.getVocabularyProgress(vocabId);
    const settings = getUserLearningSettings();

    // 获取当前学习模式
    let mode = currentLearningMode;
    if (!mode) {
        const defaultModeKey = DEFAULT_MODES[vocabId];
        mode = LEARNING_MODES[defaultModeKey];
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const reviewWords = [];  // 需要复习的单词
    const newWords = [];     // 新学的单词
    const mistakeWords = []; // 错题本单词

    // 遍历所有单词，分类
    vocabulary.words.forEach((word, index) => {
        const wordId = word.word;
        const wordProgress = progress.wordProgress ? progress.wordProgress[wordId] : null;

        // 检查是否在错题本中
        const isMistake = progress.mistakes &&
            progress.mistakes.some(m => (typeof m === 'object' ? m.word : m) === wordId);

        if (!wordProgress) {
            // 从未学过的单词 → 新词队列
            newWords.push(word);
        } else {
            // 已经学过的单词，检查是否需要复习
            const lastReviewDate = new Date(wordProgress.lastReviewDate || wordProgress.firstLearnDate);
            lastReviewDate.setHours(0, 0, 0, 0);

            // 计算下次复习时间
            const reviewLevel = wordProgress.currentReviewLevel || 0;
            const reviewIntervals = mode.reviewIntervals || [1, 2, 4, 7, 15];
            const daysToAdd = reviewLevel < reviewIntervals.length
                ? reviewIntervals[reviewLevel]
                : reviewIntervals[reviewIntervals.length - 1];

            const nextReviewDate = new Date(lastReviewDate);
            nextReviewDate.setDate(nextReviewDate.getDate() + daysToAdd);
            nextReviewDate.setHours(0, 0, 0, 0);

            // 判断是否需要今天复习
            const needsReview = nextReviewDate <= today;

            if (needsReview || isMistake) {
                reviewWords.push({
                    word: word,
                    wordId: wordId,
                    lastReviewDate: lastReviewDate,
                    isMistake: isMistake,
                    reviewLevel: reviewLevel,
                    priority: isMistake ? 1 : 0  // 错题优先级更高
                });
            }
        }
    });

    // 对复习词排序：错题优先 → 按复习等级排序
    reviewWords.sort((a, b) => {
        if (a.isMistake && !b.isMistake) return -1;
        if (!a.isMistake && b.isMistake) return 1;
        return a.reviewLevel - b.reviewLevel;
    });

    // 计算今日学习配额
    const dailyNewWords = mode.dailyNewWords || 50;
    const maxDailyWords = dailyNewWords + 20;  // 总容量 = 新学 + 最多20个复习

    // 决定复习多少个（最多20个，优先复习错题）
    let reviewCount = Math.min(reviewWords.length, 20);
    let newCount = dailyNewWords;

    // 如果复习词太多，减少新学数量
    if (reviewCount > dailyNewWords) {
        reviewCount = Math.min(reviewWords.length, maxDailyWords);
        newCount = Math.max(0, maxDailyWords - reviewCount);
    }

    // 组合最终单词列表
    const finalReviewWords = reviewWords.slice(0, reviewCount).map(item => item.word);
    const finalNewWords = newWords.slice(0, newCount);

    // 打乱新词顺序
    const shuffled = finalNewWords.sort(() => Math.random() - 0.5);

    // 返回结果：复习词在前，新词在后
    return {
        words: [...finalReviewWords, ...shuffled],
        reviewCount: finalReviewWords.length,
        newCount: shuffled.length,
        total: finalReviewWords.length + shuffled.length
    };
}


// ==================== 学习计划功能 ====================

// 获取用户学习设置
function getUserLearningSettings() {
    const settings = localStorage.getItem('userLearningSettings');
    if (settings) {
        return JSON.parse(settings);
    }

    // 返回默认设置
    return {
        examDate: null,
        targetScore: '425',
        dailyTime: '60',
        learningMode: null,
        hasCompletedOnboarding: false
    };
}

// 保存用户学习设置
function saveUserLearningSettings(settings) {
    localStorage.setItem('userLearningSettings', JSON.stringify(settings));
}

// 智能推荐学习模式
function recommendLearningMode(examDate, targetScore, dailyTime, vocabId) {
    const today = new Date();
    const exam = new Date(examDate);
    const daysUntilExam = Math.floor((exam - today) / (1000 * 60 * 60 * 24));

    const vocabSize = vocabId.includes('1500') ? 1500 : 500;

    let recommendedMode;

    if (vocabSize === 500) {
        if (daysUntilExam <= 30) {
            recommendedMode = LEARNING_MODES.sprint_500;
        } else if (daysUntilExam <= 60) {
            recommendedMode = LEARNING_MODES.standard_500;
        } else {
            recommendedMode = LEARNING_MODES.steady_500;
        }
    } else {  // 1500词
        if (daysUntilExam <= 45) {
            recommendedMode = LEARNING_MODES.sprint_1500;
        } else if (daysUntilExam <= 90) {
            recommendedMode = LEARNING_MODES.standard_1500;
        } else {
            recommendedMode = LEARNING_MODES.steady_1500;
        }
    }

    return {
        mode: recommendedMode,
        daysUntilExam: daysUntilExam,
        reason: `距离考试还有${daysUntilExam}天，推荐使用${recommendedMode.name}`
    };
}

// 显示首次引导
function showOnboardingModal(vocabId) {
    const modal = document.getElementById('onboardingModal');
    modal.classList.add('active');
    modal.dataset.vocabId = vocabId;

    // 设置默认考试日期（2个月后）
    const defaultExamDate = new Date();
    defaultExamDate.setMonth(defaultExamDate.getMonth() + 2);
    document.getElementById('examDateInput').value = defaultExamDate.toLocalISOString();

    // 监听考试日期变化，实时更新推荐
    document.getElementById('examDateInput').addEventListener('change', updateRecommendation);
    document.querySelectorAll('input[name="targetScore"]').forEach(el => {
        el.addEventListener('change', updateRecommendation);
    });
    document.querySelectorAll('input[name="dailyTime"]').forEach(el => {
        el.addEventListener('change', updateRecommendation);
    });

    // 初始推荐
    updateRecommendation();
}

// 更新推荐信息
function updateRecommendation() {
    const examDate = document.getElementById('examDateInput').value;
    const targetScore = document.querySelector('input[name="targetScore"]:checked').value;
    const dailyTime = document.querySelector('input[name="dailyTime"]:checked').value;
    const modal = document.getElementById('onboardingModal');
    const vocabId = modal.dataset.vocabId;

    if (!examDate) return;

    const recommendation = recommendLearningMode(examDate, targetScore, dailyTime, vocabId);

    const recommendationText = document.getElementById('recommendationText');
    recommendationText.innerHTML = `
        <p class="font-bold">${recommendation.mode.name}</p>
        <p>• 每天新学 ${recommendation.mode.dailyNewWords} 个单词</p>
        <p>• ${recommendation.mode.description}</p>
        <p class="mt-2">💡 ${recommendation.reason}</p>
    `;
}

// 保存首次引导设置
function saveOnboardingSettings() {
    const modal = document.getElementById('onboardingModal');
    const vocabId = modal.dataset.vocabId;

    const examDate = document.getElementById('examDateInput').value;
    const targetScore = document.querySelector('input[name="targetScore"]:checked').value;
    const dailyTime = document.querySelector('input[name="dailyTime"]:checked').value;

    const recommendation = recommendLearningMode(examDate, targetScore, dailyTime, vocabId);

    const settings = {
        examDate: examDate,
        targetScore: targetScore,
        dailyTime: dailyTime,
        learningMode: Object.keys(LEARNING_MODES).find(key => LEARNING_MODES[key] === recommendation.mode),
        hasCompletedOnboarding: true
    };

    saveUserLearningSettings(settings);
    currentLearningMode = recommendation.mode;

    // 关闭引导
    modal.classList.remove('active');

    // 开始学习
    startTest('random');
}

// 跳过首次引导
function skipOnboarding() {
    const modal = document.getElementById('onboardingModal');
    const vocabId = modal.dataset.vocabId;

    const settings = getUserLearningSettings();
    settings.hasCompletedOnboarding = true;
    saveUserLearningSettings(settings);

    modal.classList.remove('active');

    // 使用默认模式开始学习
    const defaultModeKey = DEFAULT_MODES[vocabId];
    currentLearningMode = LEARNING_MODES[defaultModeKey];

    startTest('random');
}

// 显示学习计划模态框
function showLearningPlanModal() {
    const modal = document.getElementById('learningPlanModal');
    const settings = getUserLearningSettings();

    // 填充考试信息
    if (settings.examDate) {
        document.getElementById('editExamDate').value = settings.examDate;
        const today = new Date();
        const exam = new Date(settings.examDate);
        const daysUntilExam = Math.floor((exam - today) / (1000 * 60 * 60 * 24));
        document.getElementById('daysUntilExam').textContent = daysUntilExam + ' 天';
    }

    // 填充当前词库信息
    if (currentVocabulary) {
        const vocab = vocabularies[currentVocabulary];
        const progress = Storage.getVocabularyProgress(currentVocabulary);
        const totalWords = vocab.words.length;
        const learnedCount = progress.learned ? progress.learned.length : 0;

        document.getElementById('currentVocabName').textContent = vocab.name;
        document.getElementById('currentVocabProgress').textContent =
            `已学：${learnedCount}/${totalWords} (${Math.round((learnedCount / totalWords) * 100)}%)`;
    }

    // 填充学习模式选项
    const vocabSize = vocabularies[currentVocabulary].words.length;
    const optionsContainer = document.getElementById('learningModeOptions');
    optionsContainer.innerHTML = '';

    Object.keys(LEARNING_MODES).forEach(modeKey => {
        const mode = LEARNING_MODES[modeKey];
        if (mode.vocabSize !== vocabSize) return;

        const isCurrentMode = currentLearningMode && currentLearningMode.name === mode.name;

        const optionDiv = document.createElement('div');
        optionDiv.className = 'p-3 border';
        optionDiv.style.cssText = isCurrentMode
            ? 'border: 2px solid #007AFF; border-radius: 8px; background: #F0F8FF;'
            : 'border: 1px solid #ddd; border-radius: 8px; cursor: pointer;';

        optionDiv.innerHTML = `
            <div class="flex items-center gap-2">
                ${isCurrentMode ? '<span class="text-primary">✓ </span>' : ''}
                <span class="font-bold">${mode.name}</span>
            </div>
            <p class="text-sm text-secondary mt-1">• ${mode.description}</p>
            <p class="text-sm text-secondary">• 每天新学 ${mode.dailyNewWords} 个单词</p>
        `;

        if (!isCurrentMode) {
            optionDiv.onclick = () => {
                settings.learningMode = modeKey;
                saveUserLearningSettings(settings);
                currentLearningMode = mode;
                showLearningPlanModal(); // 刷新显示
            };
        }

        optionsContainer.appendChild(optionDiv);
    });

    // 填充学习统计
    if (currentVocabulary) {
        const progress = Storage.getVocabularyProgress(currentVocabulary);
        const learnedCount = progress.learned ? progress.learned.length : 0;

        document.getElementById('learnedWordsCount').textContent = learnedCount;

        if (currentLearningMode) {
            document.getElementById('todayTarget').textContent =
                `新学${currentLearningMode.dailyNewWords}词`;
        }
    }

    modal.classList.add('active');
}

// 关闭学习计划模态框
function closeLearningPlanModal() {
    document.getElementById('learningPlanModal').classList.remove('active');
}

// 保存学习计划设置
function saveLearningPlanSettings() {
    const settings = getUserLearningSettings();

    const examDate = document.getElementById('editExamDate').value;
    if (examDate) {
        settings.examDate = examDate;
    }

    saveUserLearningSettings(settings);
    closeLearningPlanModal();

    alert('✅ 学习计划已保存！');
}

// 更新学习页面显示当前模式
function updateLearningModeDisplay() {
    const displayElement = document.getElementById('learningModeDisplay');
    if (!displayElement) return;

    if (currentLearningMode) {
        displayElement.textContent = `当前模式：${currentLearningMode.name} | 每天新学 ${currentLearningMode.dailyNewWords} 词`;
    } else {
        // 尝试从设置中获取
        const settings = getUserLearningSettings();
        if (settings.learningMode) {
            currentLearningMode = LEARNING_MODES[settings.learningMode];
            if (currentLearningMode) {
                displayElement.textContent = `当前模式：${currentLearningMode.name} | 每天新学 ${currentLearningMode.dailyNewWords} 词`;
            }
        }
    }
}

// 更新今日进度显示
function updateTodayProgressDisplay() {
    const progressElement = document.getElementById('testProgress');
    if (!progressElement) return;

    const { reviewCount, newCount, total } = todayLearningStats;

    let progressText = `今日学习：${currentWordIndex + 1}/${total} 题`;
    if (reviewCount > 0 || newCount > 0) {
        progressText += ` (复习${reviewCount}词 + 新学${newCount}词)`;
    }

    progressElement.textContent = progressText;
}

// ==================== 学习路径功能 ====================

// 获取词库的Day配置
function getVocabDayConfig(vocabId) {
    const vocabSize = vocabularies[vocabId].words.length;
    const wordsPerDay = 50;

    if (vocabSize === 500) {
        return { totalDays: 10, wordsPerDay: wordsPerDay };
    } else if (vocabSize === 1500) {
        return { totalDays: 30, wordsPerDay: wordsPerDay };
    }
    return { totalDays: Math.ceil(vocabSize / wordsPerDay), wordsPerDay: wordsPerDay };
}

// 获取Day版块进度数据
function getDayProgress(vocabId, dayNumber) {
    const progress = Storage.getVocabularyProgress(vocabId);
    if (!progress.dayProgress) {
        progress.dayProgress = {};
        Storage.saveVocabularyProgress(vocabId, progress);
    }
    if (!progress.dayProgress[dayNumber]) {
        progress.dayProgress[dayNumber] = {
            unlocked: dayNumber === 1,  // Day1默认解锁
            completed: false,
            completedAt: null,
            lastReviewAt: null,  // 最后复习日期
            startedAt: null,
            wordsLearned: 0,
            correctCount: 0,
            totalAttempts: 0
        };
        Storage.saveVocabularyProgress(vocabId, progress); // 立即保存
    }

    // ✅ 自动检查并修复完成状态
    const dayProgress = progress.dayProgress[dayNumber];
    const wordsInDay = getDayWords(vocabId, dayNumber).length;

    // 情况1：如果wordsLearned已经达到Day的单词总数，但completed还是false，自动修复
    if (dayProgress.wordsLearned >= wordsInDay && !dayProgress.completed) {
        console.log(`⚠️ 检测到Day ${dayNumber}数据不一致：wordsLearned=${dayProgress.wordsLearned}, 但completed=false`);
        console.log(`✅ 自动修复：设置Day ${dayNumber}为已完成状态`);

        // 设置为完成
        dayProgress.completed = true;
        dayProgress.completedAt = new Date().toLocalISOString();

        // 将Day中的所有单词加入learned数组
        const dayWords = getDayWords(vocabId, dayNumber);
        dayWords.forEach(wordObj => {
            if (!progress.learned.includes(wordObj.word)) {
                progress.learned.push(wordObj.word);
            }
        });

        // 解锁下一个Day
        const nextDay = dayNumber + 1;
        const config = getVocabDayConfig(vocabId);
        if (nextDay <= config.totalDays) {
            const nextDayProgress = getDayProgress(vocabId, nextDay);
            if (!nextDayProgress.unlocked) {
                nextDayProgress.unlocked = true;
                console.log(`✅ 自动解锁Day ${nextDay}`);
            }
            progress.dayProgress[nextDay] = nextDayProgress;
        }

        // 保存修复后的数据
        Storage.saveVocabularyProgress(vocabId, progress);
    }

    // ✅ 情况2：如果Day已标记为完成，但wordsLearned小于Day的实际单词数（添加了新单词）
    // 自动将completed设置为false，让用户可以继续学习
    if (dayProgress.completed && dayProgress.wordsLearned < wordsInDay) {
        console.log(`⚠️ 检测到Day ${dayNumber}添加了新单词：completed=true, wordsLearned=${dayProgress.wordsLearned}, 实际单词数=${wordsInDay}`);
        console.log(`✅ 自动修复：将Day ${dayNumber}改为未完成状态，允许继续学习`);

        // 设置为未完成
        dayProgress.completed = false;
        dayProgress.completedAt = null;

        // 保存修复后的数据
        Storage.saveVocabularyProgress(vocabId, progress);
    }

    return progress.dayProgress[dayNumber];
}

// 获取当前应学习的Day
function getCurrentLearningDay(vocabId) {
    const progress = Storage.getVocabularyProgress(vocabId);
    const config = getVocabDayConfig(vocabId);

    // 找到第一个未完成的Day
    for (let day = 1; day <= config.totalDays; day++) {
        const dayProgress = getDayProgress(vocabId, day);
        if (!dayProgress.completed) {
            return day;
        }
    }
    return config.totalDays; // 全部完成
}

// 显示学习路径页面
function showLearningPathPage() {
    // 更新日期模拟器显示（如果开启）
    if (isDateSimulatorEnabled) {
        updateDateSimulatorDisplay();
    }

    const vocab = vocabularies[currentVocabulary];
    const config = getVocabDayConfig(currentVocabulary);
    const progress = Storage.getVocabularyProgress(currentVocabulary);

    // ✅ 自动修复所有Day的状态（静默修复，用户无感知）
    autoFixAllDayStatus(currentVocabulary);

    // 隐藏首页，显示学习路径页面
    document.getElementById('mainContent').classList.add('hidden');
    document.getElementById('learningPathPage').classList.remove('hidden');

    // 设置标题
    document.getElementById('pathTitle').textContent = vocab.name;

    // 计算总体进度 - 计算所有Day的已学单词数（包括进行中的Day）
    let totalWordsLearned = 0;
    for (let day = 1; day <= config.totalDays; day++) {
        const dayProgress = progress.dayProgress && progress.dayProgress[day];
        if (dayProgress && dayProgress.wordsLearned) {
            totalWordsLearned += dayProgress.wordsLearned;
        }
    }

    const totalWords = vocab.words.length;
    const percentage = totalWords > 0
        ? (totalWordsLearned >= totalWords ? 100 : Math.floor((totalWordsLearned / totalWords) * 100))
        : 0;
    const currentDay = getCurrentLearningDay(currentVocabulary);

    document.getElementById('pathProgress').textContent =
        `进度：Day ${currentDay} / ${config.totalDays} | 已学：${totalWordsLearned}/${totalWords} (${percentage}%)`;

    // 更新测试模式按钮
    updateTestModeButtons();

    // 显示今日任务
    showTodayTask();

    // 生成Day框框
    renderDayBoxes(config, progress, currentDay);
}

// 显示今日任务
function showTodayTask() {
    const reviewDays = getTodayReviewDays(currentVocabulary);
    const taskBanner = document.getElementById('todayTaskBanner');
    const taskTitle = document.getElementById('todayTaskTitle');
    const taskContent = document.getElementById('todayTaskContent');

    // 始终显示banner
    taskBanner.style.display = 'block';

    // ==================== 每日固定任务逻辑 ====================
    const today = Storage.getTodayString(); // 获取今天的日期（支持模拟日期）
    const progress = Storage.getVocabularyProgress(currentVocabulary);

    // 检查是否需要创建或更新今日任务
    let needsUpdate = false;

    if (!progress.dailyTask) {
        // 首次创建，需要设置
        needsUpdate = true;
    } else if (progress.dailyTask.date !== today) {
        // 新的一天，需要更新
        needsUpdate = true;
    }

    if (needsUpdate) {
        const nextDay = getNextLearningDay(currentVocabulary);
        progress.dailyTask = {
            date: today,
            suggestedDay: nextDay // 记录今天建议的Day（可能是null）
        };
        Storage.saveVocabularyProgress(currentVocabulary, progress);
        console.log(`📅 ${today} 今日学习建议已生成：新学Day ${nextDay || '（无）'}`);
    }

    // 使用记录的今日任务（即使已经学完了也不变化）
    const suggestedDay = progress.dailyTask.suggestedDay;

    let taskText = '';

    // 如果没有任务
    if (reviewDays.length === 0 && suggestedDay === null) {
        taskContent.textContent = '🎉 按照艾宾浩斯计划，今天没有学习任务';
        return;
    }

    // 显示新学任务（使用记录的suggestedDay，而不是重新计算）
    if (suggestedDay !== null) {
        // 检查这个Day是否已完成
        const dayProgress = getDayProgress(currentVocabulary, suggestedDay);
        const isCompleted = dayProgress.completed;

        if (isCompleted) {
            taskText += `✅ Day ${suggestedDay} - 新学(已完成)`;
        } else {
            taskText += `🆕 新学Day ${suggestedDay}`;
        }
    }

    // 显示复习任务（依然是动态的）
    if (reviewDays.length > 0) {
        if (suggestedDay !== null) {
            taskText += ' + ';
        }
        const dayNumbers = reviewDays.map(d => d.dayNumber).sort((a, b) => a - b);
        taskText += `🔄 复习 Day ${dayNumbers.join('、')}`;
    }

    taskContent.textContent = taskText;
}


// ==================== 临时测试工具 ====================

let simulatedDaysOffset = 0;

// 🔧 静默自动修复所有Day的状态（解决新添加单词后Day状态异常的问题）
// 用户完全无感知，自动在后台修复
function autoFixAllDayStatus(vocabId) {
    try {
        const progress = Storage.getVocabularyProgress(vocabId);
        const config = getVocabDayConfig(vocabId);
        let fixedCount = 0;

        // 遍历所有Day
        for (let day = 1; day <= config.totalDays; day++) {
            const dayProgress = getDayProgress(vocabId, day);
            const wordsInDay = getDayWords(vocabId, day).length;

            // 如果wordsLearned >= wordsInDay但completed=false，自动修复
            if (dayProgress.wordsLearned >= wordsInDay && !dayProgress.completed) {
                console.log(`🔧 自动修复Day ${day}: wordsLearned=${dayProgress.wordsLearned}, wordsInDay=${wordsInDay}`);

                dayProgress.completed = true;
                if (!dayProgress.completedAt) {
                    dayProgress.completedAt = new Date().toLocalISOString();
                }

                // 将Day中的所有单词加入learned数组
                const dayWords = getDayWords(vocabId, day);
                dayWords.forEach(wordObj => {
                    if (!progress.learned.includes(wordObj.word)) {
                        progress.learned.push(wordObj.word);
                    }
                });

                progress.dayProgress[day] = dayProgress;
                fixedCount++;
            }

            // 解锁下一个Day
            if (dayProgress.completed && day < config.totalDays) {
                const nextDay = day + 1;
                const nextDayProgress = getDayProgress(vocabId, nextDay);
                if (!nextDayProgress.unlocked) {
                    nextDayProgress.unlocked = true;
                    progress.dayProgress[nextDay] = nextDayProgress;
                    console.log(`🔧 自动解锁Day ${nextDay}`);
                }
            }
        }

        // 保存修复后的数据
        if (fixedCount > 0) {
            Storage.saveVocabularyProgress(vocabId, progress);
            console.log(`✅ 自动修复完成！共修复 ${fixedCount} 个Day的状态`);
        }
    } catch (error) {
        console.error('自动修复Day状态时出错:', error);
    }
}

// 🔧 手动修复所有Day的完成状态（用于调试）
function fixAllDayStatus() {
    if (!currentVocabulary) {
        alert('请先选择一个词库！');
        return;
    }

    autoFixAllDayStatus(currentVocabulary);

    // 刷新显示
    showLearningPathPage();

    alert('✅ 修复完成！\n\n已自动修复所有Day的状态。');
}

// 模拟未来某一天
function simulateDay(daysFromNow) {
    simulatedDaysOffset = daysFromNow;

    // 更新显示
    const today = new Date();
    const simulatedDate = new Date(today);
    simulatedDate.setDate(today.getDate() + daysFromNow);

    const dateStr = simulatedDate.toLocalISOString();
    document.getElementById('simulationInfo').textContent = `当前模拟日期：${dateStr}（第${daysFromNow}天）`;

    // 重新显示任务
    showTodayTask();

    // 重新渲染Day版块（更新复习标记）
    const vocab = vocabularies[currentVocabulary];
    const config = getVocabDayConfig(currentVocabulary);
    const progress = Storage.getVocabularyProgress(currentVocabulary);
    renderDayBoxes(config, progress, getCurrentLearningDay(currentVocabulary));

    alert(`已模拟第${daysFromNow}天！\n\n请查看今日任务和Day版块的复习标记。`);
}

// 恢复今天
function resetSimulation() {
    simulatedDaysOffset = 0;
    document.getElementById('simulationInfo').textContent = `当前日期：今天`;

    // 重新显示任务
    showTodayTask();

    // 重新渲染Day版块
    const vocab = vocabularies[currentVocabulary];
    const config = getVocabDayConfig(currentVocabulary);
    const progress = Storage.getVocabularyProgress(currentVocabulary);
    renderDayBoxes(config, progress, getCurrentLearningDay(currentVocabulary));

    alert('已恢复到今天！');
}

// 获取当前模拟的日期（用于计算复习）
function getCurrentSimulatedDate() {
    const today = new Date();
    if (simulatedDaysOffset > 0) {
        today.setDate(today.getDate() + simulatedDaysOffset);
    }
    return today.toLocalISOString();
}

// 检查数据
function checkData() {
    const resultDiv = document.getElementById('dataCheckResult');

    // 检查四级500词的数据
    const cet4Data = localStorage.getItem('vocab_progress_cet4_essential_500');

    if (!cet4Data) {
        resultDiv.textContent = '❌ 没有找到四级500词的学习数据！';
        resultDiv.style.color = 'red';
        return;
    }

    try {
        const data = JSON.parse(cet4Data);
        const day1 = data.dayProgress ? data.dayProgress[1] : null;
        const day2 = data.dayProgress ? data.dayProgress[2] : null;

        let info = `✅ 找到数据！`;
        info += `\n\nDay 1:`;
        if (day1) {
            info += `\n  - 状态: ${day1.completed ? '✅已完成' : (day1.wordsLearned > 0 ? '🔄进行中' : '⏳未开始')}`;
            info += `\n  - 已学: ${day1.wordsLearned}/50词`;
            info += `\n  - 解锁: ${day1.unlocked ? '是' : '否'}`;
            info += `\n  - 完成日期: ${day1.completedAt || '无'}`;
        } else {
            info += `\n  - ❌未开始`;
        }

        info += `\n\nDay 2:`;
        if (day2) {
            info += `\n  - 状态: ${day2.completed ? '✅已完成' : (day2.wordsLearned > 0 ? '🔄进行中' : '⏳未开始')}`;
            info += `\n  - 已学: ${day2.wordsLearned}/50词`;
            info += `\n  - 解锁: ${day2.unlocked ? '是' : '否'}`;
            info += `\n  - 完成日期: ${day2.completedAt || '无'}`;
        } else {
            info += `\n  - ❌未开始`;
        }

        resultDiv.textContent = info;
        resultDiv.style.color = 'green';
        resultDiv.style.whiteSpace = 'pre-line';
    } catch (e) {
        resultDiv.textContent = `❌ 数据解析错误: ${e.message}`;
        resultDiv.style.color = 'red';
    }
}

// 显示所有数据
function showAllData() {
    const cet4Data = localStorage.getItem('vocab_progress_cet4_essential_500');
    if (!cet4Data) {
        alert('没有找到四级500词的数据！');
        return;
    }

    const data = JSON.parse(cet4Data);
    const dayProgress = data.dayProgress || {};

    let info = '=== 四级500词学习进度 ===\n\n';

    for (let day = 1; day <= 10; day++) {
        const dp = dayProgress[day];
        if (dp) {
            info += `Day ${day}: `;
            if (dp.completed) {
                info += `✅已完成 (${dp.completedAt})`;
            } else if (dp.wordsLearned > 0) {
                info += `🔄进行中 (已学${dp.wordsLearned}词)`;
            } else if (dp.unlocked) {
                info += `⏳未开始`;
            } else {
                info += `🔒未解锁`;
            }
            info += '\n';
        }
    }

    alert(info);
}

// 强制完成Day 1和Day 2（用于测试）
function forceCompleteDays() {
    if (!confirm('确定要强制完成Day 1和Day 2吗？\n\n这会模拟昨天学完的状态，用于测试艾宾浩斯复习功能。')) {
        return;
    }

    const vocabId = 'cet4_essential_500';
    const progress = Storage.getVocabularyProgress(vocabId);

    // 设置Day 1为完成
    const day1Progress = getDayProgress(vocabId, 1);
    day1Progress.wordsLearned = 50;
    day1Progress.completed = true;
    day1Progress.unlocked = true;
    day1Progress.completedAt = new Date().toLocalISOString();
    day1Progress.correctCount = 40;
    day1Progress.totalAttempts = 50;
    progress.dayProgress[1] = day1Progress;

    // 设置Day 2为完成
    const day2Progress = getDayProgress(vocabId, 2);
    day2Progress.wordsLearned = 50;
    day2Progress.completed = true;
    day2Progress.unlocked = true;
    day2Progress.completedAt = new Date().toLocalISOString();
    day2Progress.correctCount = 35;
    day2Progress.totalAttempts = 50;
    progress.dayProgress[2] = day2Progress;

    // 解锁Day 3
    const day3Progress = getDayProgress(vocabId, 3);
    day3Progress.unlocked = true;
    progress.dayProgress[3] = day3Progress;

    // 保存
    Storage.saveVocabularyProgress(vocabId, progress);

    alert('✅ 已强制完成Day 1和Day 2！\n\n现在可以测试艾宾浩斯复习功能了。');

    // 刷新显示
    showLearningPathPage();
    checkData();
}

// 测试艾宾浩斯复习功能 - 模拟完成多个Day（不同时间完成）
function testEbbinghausReview() {
    const vocabId = 'cet4_essential_500';
    const progress = Storage.getVocabularyProgress(vocabId);

    // 获取今天的日期
    const today = new Date();

    // 计算不同日期
    const dates = {
        today: today.toLocalISOString(),
        daysAgo2: new Date(today.getTime() - 2 * 24 * 60 * 60 * 1000).toLocalISOString(),
        daysAgo4: new Date(today.getTime() - 4 * 24 * 60 * 60 * 1000).toLocalISOString(),
        daysAgo7: new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000).toLocalISOString(),
        daysAgo15: new Date(today.getTime() - 15 * 24 * 60 * 60 * 1000).toLocalISOString(),
    };

    // 清空现有的dayProgress
    progress.dayProgress = {};

    // 模拟不同时间完成的Day
    const testDays = [
        { day: 1, completedAt: dates.daysAgo2, description: '2天前完成' },
        { day: 2, completedAt: dates.daysAgo4, description: '4天前完成' },
        { day: 3, completedAt: dates.daysAgo7, description: '7天前完成' },
        { day: 4, completedAt: dates.daysAgo15, description: '15天前完成' },
        { day: 5, completedAt: dates.today, description: '今天完成' },
    ];

    testDays.forEach(({ day, completedAt, description }) => {
        const dayProgress = getDayProgress(vocabId, day);
        dayProgress.wordsLearned = 50;
        dayProgress.completed = true;
        dayProgress.unlocked = true;
        dayProgress.completedAt = completedAt;
        dayProgress.correctCount = 40;
        dayProgress.totalAttempts = 50;
        progress.dayProgress[day] = dayProgress;
    });

    // 解锁Day 6
    const day6Progress = getDayProgress(vocabId, 6);
    day6Progress.unlocked = true;
    progress.dayProgress[6] = day6Progress;

    // 保存
    Storage.saveVocabularyProgress(vocabId, progress);

    // 获取今日复习任务
    const reviewDays = getTodayReviewDays(vocabId);

    // 显示结果
    let message = '✅ 艾宾浩斯复习测试完成！\n\n';
    message += '📅 模拟数据：\n';
    testDays.forEach(({ day, description }) => {
        message += `  Day ${day}: ${description}\n`;
    });

    message += '\n📝 今日复习任务：\n';
    if (reviewDays.length === 0) {
        message += '  无复习任务';
    } else {
        reviewDays.forEach(({ dayNumber, daysSinceCompletion }) => {
            message += `  Day ${dayNumber}: ${daysSinceCompletion}天后复习\n`;
        });
    }

    message += '\n预期复习：Day 1, 2, 3, 4（2/4/7/15天节点）';

    alert(message);

    // 刷新显示
    showLearningPathPage();
}

// 测试极端情况 - 一天学完所有Day
function testCompleteAllDaysInOneDay() {
    if (!confirm('⚠️ 这将模拟一天学完所有10个Day的情况\n\n用于测试复习压力，确认继续？')) {
        return;
    }

    const vocabId = 'cet4_essential_500';
    const progress = Storage.getVocabularyProgress(vocabId);

    const today = new Date().toLocalISOString();

    // 清空现有的dayProgress
    progress.dayProgress = {};

    // 完成所有10个Day
    for (let day = 1; day <= 10; day++) {
        const dayProgress = getDayProgress(vocabId, day);
        dayProgress.wordsLearned = 50;
        dayProgress.completed = true;
        dayProgress.unlocked = true;
        dayProgress.completedAt = today; // 都是同一天
        dayProgress.correctCount = 40;
        dayProgress.totalAttempts = 50;
        progress.dayProgress[day] = dayProgress;
    }

    // 保存
    Storage.saveVocabularyProgress(vocabId, progress);

    // 模拟不同时间点的复习任务
    const scenarios = [
        { days: 2, description: '2天后' },
        { days: 4, description: '4天后' },
        { days: 7, description: '7天后' },
        { days: 15, description: '15天后' },
    ];

    let message = '⚠️ 一天学完所有Day - 测试结果\n\n';
    message += '📅 完成情况：\n';
    message += '  Day 1-10: 今天全部完成\n\n';

    message += '📝 复习任务预测：\n';
    scenarios.forEach(({ days, description }) => {
        const reviewCount = 10; // 所有Day都需要复习
        message += `  ${description}: 复习${reviewCount}个Day（${reviewCount * 50} = ${reviewCount * 50}个单词）\n`;
    });

    message += '\n⚠️ 警告：复习负担极重！\n';
    message += '建议：每天学习1-2个Day，避免积累过多复习任务。';

    alert(message);

    // 刷新显示
    showLearningPathPage();
}


// 更新测试模式按钮样式
function updateTestModeButtons() {
    const buttons = {
        'choice': document.getElementById('modeChoice'),
        'random': document.getElementById('modeRandom'),
        'dictation': document.getElementById('modeDictation'),
        'spelling': document.getElementById('modeSpelling')
    };

    // 移除所有按钮的active类
    Object.keys(buttons).forEach(mode => {
        if (buttons[mode]) {
            buttons[mode].classList.remove('active');
        }
    });

    // 给当前模式添加active类
    if (buttons[defaultTestMode]) {
        buttons[defaultTestMode].classList.add('active');
    }
}

// 渲染Day框框
function renderDayBoxes(config, progress, currentDay) {
    const grid = document.getElementById('pathDaysGrid');
    grid.innerHTML = '';

    for (let day = 1; day <= config.totalDays; day++) {
        // ✅ 获取Day进度（会自动触发修复逻辑）
        const dayProgress = getDayProgress(currentVocabulary, day);

        // ✅ 再次检查并修复状态（双重保险）
        const wordsInDay = getDayWords(currentVocabulary, day).length;
        if (dayProgress.completed && dayProgress.wordsLearned < wordsInDay) {
            console.log(`🔧 渲染时检测到Day ${day}需要修复：completed=true, wordsLearned=${dayProgress.wordsLearned}, 实际=${wordsInDay}`);
            dayProgress.completed = false;
            dayProgress.completedAt = null;
            const progress = Storage.getVocabularyProgress(currentVocabulary);
            progress.dayProgress[day] = dayProgress;
            Storage.saveVocabularyProgress(currentVocabulary, progress);
        }

        const box = createDayBox(day, dayProgress, config, currentDay);
        grid.appendChild(box);
    }
}

// 创建单个Day框框
function createDayBox(dayNumber, dayProgress, config, currentDay) {
    const div = document.createElement('div');
    div.className = 'border-box p-4';
    div.style.minHeight = '180px'; // 统一最小高度（增加）
    div.style.display = 'flex';
    div.style.flexDirection = 'column';

    // 检查是否需要复习
    const reviewDays = getTodayReviewDays(currentVocabulary);
    const needsReview = reviewDays.some(d => d.dayNumber === dayNumber);

    // 计算下次复习时间
    let nextReviewText = '';
    if (dayProgress.completed && dayProgress.completedAt) {
        // 使用本地日期（不是UTC）
        const now = new Date();
        const today = simulatedDaysOffset > 0
            ? getCurrentSimulatedDate()
            : `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        const completedDate = new Date(dayProgress.completedAt + 'T00:00:00');
        const todayDate = new Date(today + 'T00:00:00');
        const daysSinceCompletion = Math.floor((todayDate - completedDate) / (1000 * 60 * 60 * 24));

        // 艾宾浩斯复习节点：第1天、第2天、第4天、第7天、第15天
        const reviewNodes = [1, 2, 4, 7, 15];

        // 调试日志

        // 检查今天是否是需要复习的日子
        if (reviewNodes.includes(daysSinceCompletion)) {
            nextReviewText = '⏰ 今天需要复习';
        } else {
            // 找下一个复习节点
            const nextReviewNode = reviewNodes.find(node => node > daysSinceCompletion);
            if (nextReviewNode) {
                const daysUntilReview = nextReviewNode - daysSinceCompletion;
                if (daysUntilReview === 1) {
                    nextReviewText = '⏰ 明天需要复习';
                } else {
                    nextReviewText = `⏰ ${daysUntilReview}天后需要复习`;
                }
            } else {
                nextReviewText = '✨ 已完成所有复习';
            }
        }
    }

    // 状态图标和颜色
    let statusIcon, statusColor, statusText;

    // 判断今天是否已复习
    const today = new Date().toLocalISOString();
    const reviewedToday = dayProgress.lastReviewAt === today;

    if (dayProgress.completed) {
        if (reviewedToday) {
            // 今日已复习
            statusIcon = '✅';
            statusColor = '#FFFFFF';
            statusText = '今日已复习';
        } else if (needsReview) {
            statusIcon = '🔄'; // 需要复习
            statusColor = '#FFFFFF'; // 白色背景
            statusText = '需复习';
        } else {
            statusIcon = '✅';
            statusColor = '#FFFFFF'; // 白色背景
            statusText = '已完成';
        }
    } else if (dayProgress.wordsLearned > 0) {
        statusIcon = '🔄';
        statusColor = '#FFFFFF'; // 白色背景
        statusText = '进行中';
    } else if (dayProgress.unlocked) {
        statusIcon = '⏳';
        statusColor = '#FFFFFF';
        statusText = '未开始';
    } else {
        statusIcon = '🔒';
        statusColor = '#F5F5F5';
        statusText = '未解锁';
    }

    // 计算正确率
    let accuracy = 0;
    if (dayProgress.totalAttempts > 0) {
        accuracy = Math.round((dayProgress.correctCount / dayProgress.totalAttempts) * 100);
    }

    // 应用背景色
    if (dayProgress.unlocked) {
        div.style.background = statusColor;
    }

    // 开始单词索引和结束单词索引
    const startIdx = (dayNumber - 1) * config.wordsPerDay;
    const endIdx = Math.min(dayNumber * config.wordsPerDay - 1, vocabularies[currentVocabulary].words.length - 1);
    const wordsInDay = endIdx - startIdx + 1;

    // 生成HTML
    let html = `
        <div class="flex justify-between items-center mb-2">
            <span class="font-bold font-lg">${statusIcon} Day ${dayNumber}</span>
            <span class="text-sm text-secondary">${statusText}</span>
        </div>
        <div class="mb-2">
            <p class="text-sm" style="color: #333; font-weight: 500;">${wordsInDay}个单词${dayProgress.wordsLearned > 0 ? ` <span style="color: #999;">| 已学：${dayProgress.wordsLearned}/${wordsInDay}</span>` : ''}</p>
            ${dayProgress.totalAttempts > 0 ? `<p class="text-sm" style="color: #333; font-weight: 500;">正确率：${accuracy}%</p>` : ''}
        </div>
        <div style="margin-top: auto;"> <!-- 按钮区域固定在底部 -->
    `;

    // 按钮区域
    if (dayProgress.completed) {
        // 已完成：显示复习按钮和日期信息
        const completedDate = dayProgress.completedAt ? dayProgress.completedAt : '';
        const lastReviewDate = dayProgress.lastReviewAt ? dayProgress.lastReviewAt : '';

        html += `<div class="mb-2" style="font-size: 11px; color: #999;">`;
        if (completedDate) {
            html += `<p style="margin: 2px 0;">📅 完成于：${completedDate}</p>`;
        }
        if (lastReviewDate) {
            html += `<p style="margin: 2px 0;">🔄 上次复习：${lastReviewDate}</p>`;
        }
        if (nextReviewText) {
            html += `<p style="margin: 2px 0;">${nextReviewText}</p>`;
        }
        html += `</div>`;

        // 复习按钮：今日已复习或不需要复习时显示次要按钮，需要复习时也显示次要按钮
        const reviewButtonClass = (needsReview && !reviewedToday)
            ? 'btn-secondary'
            : 'btn-simple';

        html += `
            <button onclick="reviewDay(${dayNumber})" class="${reviewButtonClass} w-full" style="font-size: 14px;">📝 复习</button>
        `;
    } else if (dayProgress.wordsLearned > 0) {
        // 进行中：显示继续按钮
        html += `
            <button onclick="continueDay(${dayNumber})" class="btn-primary w-full" style="font-size: 14px;">▶️ 继续学习</button>
        `;
    } else if (dayProgress.unlocked) {
        // 未开始但已解锁：显示开始按钮
        html += `
            <button onclick="startDayLearning(${dayNumber})" class="btn-primary w-full" style="font-size: 14px;">📖 开始学习</button>
        `;
    } else {
        // 未解锁
        html += `<p class="text-sm text-secondary text-center">完成Day ${dayNumber - 1}后解锁</p>`;
    }

    html += `</div>`; // 关闭按钮区域

    div.innerHTML = html;
    return div;
}

// 设置默认测试模式
function setDefaultTestMode(mode) {
    defaultTestMode = mode;
    updateTestModeButtons();
}

// 退出学习路径
function exitLearningPath() {
    document.getElementById('learningPathPage').classList.add('hidden');
    document.getElementById('mainContent').classList.remove('hidden');
    currentVocabulary = null;
}

// 开始学习某个Day
function startDayLearning(dayNumber) {
    currentLearningDay = dayNumber;
    const allWords = getDayWords(currentVocabulary, dayNumber);
    const dayProgress = getDayProgress(currentVocabulary, dayNumber);

    // ✅ 隐藏结果页面（避免显示旧的结果）
    hideTestResult(); // 隐藏结果页面（同时清除内联样式）

    // 标记开始时间
    if (!dayProgress.startedAt) {
        const today = new Date().toLocalISOString();
        dayProgress.startedAt = today;
        const progress = Storage.getVocabularyProgress(currentVocabulary);
        Storage.saveVocabularyProgress(currentVocabulary, progress);
    }

    // ✅ 自动同步：确保 answeredWords 与 wordsLearned 一致
    if (!dayProgress.answeredWords) {
        dayProgress.answeredWords = [];
    }

    // 如果 wordsLearned > answeredWords.length，说明历史数据不同步
    // 自动补齐 answeredWords
    if (dayProgress.wordsLearned > dayProgress.answeredWords.length) {
        const wordsToSync = allWords.slice(0, dayProgress.wordsLearned);
        wordsToSync.forEach(wordObj => {
            if (!dayProgress.answeredWords.includes(wordObj.word)) {
                dayProgress.answeredWords.push(wordObj.word);
            }
        });

        // 保存同步后的数据
        const progress = Storage.getVocabularyProgress(currentVocabulary);
        progress.dayProgress[dayNumber] = dayProgress;
        Storage.saveVocabularyProgress(currentVocabulary, progress);

        console.log(`自动同步Day ${dayNumber}: wordsLearned=${dayProgress.wordsLearned}, answeredWords=${dayProgress.answeredWords.length}`);
    }

    // 检查Day是否已经完成
    const wordsInDay = allWords.length;

    if (dayProgress.wordsLearned >= wordsInDay) {
        // Day已完成，复习所有词
        startTestWithWords(defaultTestMode, allWords, 'day');
    } else {
        // Day未完成，只测试未完成的单词
        // 过滤出未答过的单词
        const unansweredWords = allWords.filter(word =>
            !dayProgress.answeredWords.includes(word.word)
        );

        console.log(`Day ${dayNumber}: 总共${wordsInDay}词，已答${dayProgress.answeredWords.length}词，剩余${unansweredWords.length}词`);

        if (unansweredWords.length === 0) {
            // 所有单词都答过了，但Day还没完成
            // 重新测试所有单词
            startTestWithWords(defaultTestMode, allWords, 'day');
        } else {
            // 测试未答过的单词
            startTestWithWords(defaultTestMode, unansweredWords, 'day');
        }
    }

    // 更新返回按钮文字为"返回学习路径"
    const exitBtn = document.getElementById('testExitBtn');
    if (exitBtn) {
        exitBtn.textContent = '← 返回学习路径';
    }
}

// 继续学习某个Day
function continueDay(dayNumber) {
    currentLearningDay = dayNumber;
    const allWords = getDayWords(currentVocabulary, dayNumber);
    const dayProgress = getDayProgress(currentVocabulary, dayNumber);

    // ✅ 隐藏结果页面（避免显示旧的结果）
    hideTestResult(); // 隐藏结果页面（同时清除内联样式）

    // ✅ 自动同步：确保 answeredWords 与 wordsLearned 一致
    if (!dayProgress.answeredWords) {
        dayProgress.answeredWords = [];
    }

    // 如果 wordsLearned > answeredWords.length，说明历史数据不同步
    // 自动补齐 answeredWords
    if (dayProgress.wordsLearned > dayProgress.answeredWords.length) {
        const wordsToSync = allWords.slice(0, dayProgress.wordsLearned);
        wordsToSync.forEach(wordObj => {
            if (!dayProgress.answeredWords.includes(wordObj.word)) {
                dayProgress.answeredWords.push(wordObj.word);
            }
        });

        // 保存同步后的数据
        const progress = Storage.getVocabularyProgress(currentVocabulary);
        progress.dayProgress[dayNumber] = dayProgress;
        Storage.saveVocabularyProgress(currentVocabulary, progress);

        console.log(`自动同步Day ${dayNumber}: wordsLearned=${dayProgress.wordsLearned}, answeredWords=${dayProgress.answeredWords.length}`);
    }

    // 检查Day是否已经完成
    const wordsInDay = allWords.length;

    if (dayProgress.wordsLearned >= wordsInDay) {
        // Day已完成，复习所有词
        startTestWithWords(defaultTestMode, allWords, 'day');
    } else {
        // Day未完成，只测试未完成的单词
        // 过滤出未答过的单词
        const unansweredWords = allWords.filter(word =>
            !dayProgress.answeredWords.includes(word.word)
        );

        console.log(`Day ${dayNumber}: 总共${wordsInDay}词，已答${dayProgress.answeredWords.length}词，剩余${unansweredWords.length}词`);

        if (unansweredWords.length === 0) {
            // 所有单词都答过了，但Day还没完成
            // 重新测试所有单词
            startTestWithWords(defaultTestMode, allWords, 'day');
        } else {
            // 测试未答过的单词
            startTestWithWords(defaultTestMode, unansweredWords, 'day');
        }
    }

    // 更新返回按钮文字为"返回学习路径"
    const exitBtn = document.getElementById('testExitBtn');
    if (exitBtn) {
        exitBtn.textContent = '← 返回学习路径';
    }
}

// 复习某个Day
function reviewDay(dayNumber) {
    currentLearningDay = dayNumber;
    const words = getDayWords(currentVocabulary, dayNumber);

    // ✅ 隐藏结果页面（避免显示旧的结果）
    hideTestResult(); // 隐藏结果页面（同时清除内联样式）

    startTestWithWords(defaultTestMode, words, 'review');

    // 更新返回按钮文字为"返回学习路径"
    const exitBtn = document.getElementById('testExitBtn');
    if (exitBtn) {
        exitBtn.textContent = '← 返回学习路径';
    }
}

// 返回学习路径
function returnToLearningPath() {
    hideTestResult(); // 隐藏结果页面（同时清除内联样式）
    document.getElementById('testPage').classList.add('hidden');
    document.getElementById('learningPathPage').classList.remove('hidden');
    showLearningPathPage();
}

// 继续学习下一个Day
function continueNextDay() {
    const nextDay = getNextLearningDay(currentVocabulary);

    if (nextDay === null) {
        alert('所有Day都已完成！');
        returnToLearningPath();
        return;
    }

    // 隐藏结果页面
    hideTestResult(); // 隐藏结果页面（同时清除内联样式）

    // 开始学习下一个Day
    startDayLearning(nextDay);
}

// 获取某个Day的单词列表
function getDayWords(vocabId, dayNumber) {
    const vocab = vocabularies[vocabId];
    const config = getVocabDayConfig(vocabId);
    const startIdx = (dayNumber - 1) * config.wordsPerDay;
    const endIdx = Math.min(dayNumber * config.wordsPerDay, vocab.words.length);
    return vocab.words.slice(startIdx, endIdx);
}

// 获取今日需要复习的Day列表（基于艾宾浩斯复习曲线）
function getTodayReviewDays(vocabId) {
    const config = getVocabDayConfig(vocabId);
    // 使用模拟日期（支持日期模拟器）
    const today = Storage.getTodayString(); // 使用getCurrentDate()支持模拟日期
    const reviewDays = [];


    // 遍历所有已完成的Day
    for (let dayNum = 1; dayNum <= config.totalDays; dayNum++) {
        const dayProgress = getDayProgress(vocabId, dayNum);

        // 只检查已完成的Day
        if (dayProgress.completed && dayProgress.completedAt) {
            // 使用模拟历史日期（用于测试：将历史完成时间也偏移）
            const simulatedCompletedDateStr = getSimulatedHistoryDate(dayProgress.completedAt);
            const completedDate = new Date(simulatedCompletedDateStr + 'T00:00:00');
            const todayDate = new Date(today + 'T00:00:00');
            const daysSinceCompletion = Math.floor((todayDate - completedDate) / (1000 * 60 * 60 * 24));


            // 艾宾浩斯复习节点：第1天、第2天、第4天、第7天、第15天
            const reviewNodes = [1, 2, 4, 7, 15];

            if (reviewNodes.includes(daysSinceCompletion)) {
                reviewDays.push({
                    dayNumber: dayNum,
                    daysSinceCompletion: daysSinceCompletion
                });
            }
        }
    }

    return reviewDays;
}

// 获取下一个需要学习的Day
function getNextLearningDay(vocabId) {
    const config = getVocabDayConfig(vocabId);

    for (let dayNum = 1; dayNum <= config.totalDays; dayNum++) {
        const dayProgress = getDayProgress(vocabId, dayNum);

        // 如果Day未完成，就是下一个需要学习的
        if (!dayProgress.completed) {
            return dayNum;
        }
    }

    // 全部Day都已完成
    return null;
}


// 使用指定单词列表开始测试
function startTestWithWords(mode, words, typeOfTest) {
    currentTestMode = mode;

    // ✅ 保存原始单词列表（用于切换模式时保持一致）
    originalTestWords = words;

    // ✅ 保存reviewDays信息（如果存在）
    const savedReviewDays = testResults.reviewDays;

    // 重置答案
    choiceAnswers = {};
    dictationAnswers = {};

    // 过滤词汇（听写测试需要音标）
    let allWords = words;
    if (mode === 'dictation') {
        allWords = words.filter(word => {
            return word.phonetic && word.phonetic.trim().length > 0;
        });
    }

    if (allWords.length === 0) {
        alert('该版块没有可测试的单词！');
        return;
    }

    // 使用指定单词
    testWords = allWords;
    testType = typeOfTest;  // 设置全局变量
    currentWordIndex = 0;
    testResults = { mastered: 0, notMastered: 0, total: testWords.length, testType: typeOfTest };

    // ✅ 恢复reviewDays信息
    if (savedReviewDays) {
        testResults.reviewDays = savedReviewDays;
        console.log('✅ 恢复reviewDays:', testResults.reviewDays);
    }

    // 更新今日学习统计
    todayLearningStats = {
        reviewCount: typeOfTest === 'review' ? testWords.length : 0,
        newCount: typeOfTest === 'day' ? testWords.length : 0,
        total: testWords.length
    };

    // 显示测试页面
    document.getElementById('learningPathPage').classList.add('hidden');
    document.getElementById('testPage').classList.remove('hidden');

    // 根据测试类型更新返回按钮文字
    const exitBtn = document.getElementById('testExitBtn');
    if (exitBtn) {
        if (typeOfTest === 'day' || typeOfTest === 'review' || typeOfTest === 'day-review') {
            // Day学习或复习：返回学习路径
            exitBtn.textContent = '← 返回学习路径';
        } else if (typeOfTest === 'favorites') {
            // 收藏夹测试：返回收藏夹
            exitBtn.textContent = '← 返回收藏夹';
        } else if (typeOfTest === 'mistakes') {
            // 错题本测试：返回错题本
            exitBtn.textContent = '← 返回错题本';
        } else {
            // 其他类型（兜底）：返回首页
            exitBtn.textContent = '← 返回首页';
        }
    }

    // 更新测试模式导航
    updateTestModeNav();

    // 设置标题
    const vocab = vocabularies[currentVocabulary];
    const modeNames = {
        'random': '随机抽查',
        'dictation': '听写测试',
        'choice': '选择题测试',        'spelling': '拼写题测试'
    };
    const dayInfo = currentLearningDay ? `Day ${currentLearningDay}` : '';
    document.getElementById('testTitle').textContent = `${vocab.name} ${dayInfo} - ${modeNames[mode]}`;

    updateTodayProgressDisplay();

    // 显示对应模式
    document.getElementById('randomTestMode').classList.add('hidden');
    document.getElementById('dictationTestMode').classList.add('hidden');
    document.getElementById('choiceTestMode').classList.add('hidden');
    document.getElementById('spellingTestMode').classList.add('hidden');
    hideTestResult(); // 隐藏结果页面（同时清除内联样式）

    if (mode === 'random') {
        document.getElementById('randomTestMode').classList.remove('hidden');
        showCurrentRandomWord();
    } else if (mode === 'dictation') {
        document.getElementById('dictationTestMode').classList.remove('hidden');
        showCurrentDictationWord();
    } else if (mode === 'choice') {
        document.getElementById('choiceTestMode').classList.remove('hidden');
        showCurrentChoiceQuestion();
    } else if (mode === 'spelling') {
        document.getElementById('spellingTestMode').classList.remove('hidden');
        showCurrentSpellingWord();
    }
}

// 完成Day学习后更新进度
function updateDayProgress(dayNumber, masteredCount, totalAttempts) {
    const progress = Storage.getVocabularyProgress(currentVocabulary);
    const dayProgress = getDayProgress(currentVocabulary, dayNumber);

    // 更新学习单词数：totalAttempts就是实际答题数（对的+错的）
    dayProgress.wordsLearned = Math.min(dayProgress.wordsLearned + totalAttempts, getDayWords(currentVocabulary, dayNumber).length);

    // 更新正确率统计
    dayProgress.correctCount += masteredCount;
    dayProgress.totalAttempts += totalAttempts;

    // 检查是否完成（学完所有单词）
    const wordsInDay = getDayWords(currentVocabulary, dayNumber).length;

    // 如果Day已完成，也要确保下一个Day解锁
    if (dayProgress.wordsLearned >= wordsInDay) {
        if (!dayProgress.completed) {
            dayProgress.completed = true;
            dayProgress.completedAt = new Date().toLocalISOString();

            // ✅ 重要：Day完成时，将Day中的所有单词标记为已学习
            // 确保 progress.learned 数组与Day进度一致
            const dayWords = getDayWords(currentVocabulary, dayNumber);
            dayWords.forEach(wordObj => {
                if (!progress.learned.includes(wordObj.word)) {
                    progress.learned.push(wordObj.word);
                }
            });

            console.log(`✅ Day ${dayNumber}完成，已将${dayWords.length}个单词加入learned数组`);
        } else {
            // 如果Day已经完成过，说明这是复习，更新最后复习日期
            dayProgress.lastReviewAt = new Date().toLocalISOString();
            console.log(`🔄 Day ${dayNumber}复习完成，更新最后复习日期`);
        }

        // 解锁下一个Day（无论是否是第一次完成）
        const nextDay = dayNumber + 1;
        const config = getVocabDayConfig(currentVocabulary);

        if (nextDay <= config.totalDays) {
            const nextDayProgress = getDayProgress(currentVocabulary, nextDay);
            nextDayProgress.unlocked = true;
            // 确保保存下一个Day的解锁状态
            progress.dayProgress[nextDay] = nextDayProgress;

            // 调试信息
            console.log(`✅ 已解锁Day ${nextDay}`);
        }
    }

    // 确保dayProgress被保存到progress对象中
    progress.dayProgress[dayNumber] = dayProgress;

    // 保存进度（双重确保）
    Storage.saveVocabularyProgress(currentVocabulary, progress);

    // 更新首页进度显示
    updateVocabProgressBar(currentVocabulary);

    // 🔒 防护措施1: 保存后验证解锁状态
    verifyAndFixDayUnlocks(currentVocabulary);
}

// 🔒 自动修复Day解锁状态（静默运行，用户无感知）
function verifyAndFixDayUnlocks(vocabId) {
    try {
        // ✅ 先调用自动修复Day完成状态
        autoFixAllDayStatus(vocabId);

        const progress = Storage.getVocabularyProgress(vocabId);
        const config = getVocabDayConfig(vocabId);
        let needsSave = false;

        // 遍历所有Day，确保解锁状态正确
        for (let day = 1; day < config.totalDays; day++) {
            const dayProgress = progress.dayProgress && progress.dayProgress[day];

            // 如果当前Day已完成，下一个Day必须解锁
            if (dayProgress && dayProgress.completed) {
                const nextDay = day + 1;
                const nextDayProgress = getDayProgress(vocabId, nextDay);

                if (!nextDayProgress.unlocked) {
                    console.log(`🔧 自动修复：Day ${day}已完成但Day ${nextDay}未解锁，正在解锁...`);
                    nextDayProgress.unlocked = true;
                    progress.dayProgress[nextDay] = nextDayProgress;
                    needsSave = true;
                }
            }
        }

        // 确保Day 1始终解锁
        const day1Progress = getDayProgress(vocabId, 1);
        if (!day1Progress.unlocked) {
            console.log('🔧 自动修复：Day 1未解锁，正在解锁...');
            day1Progress.unlocked = true;
            progress.dayProgress[1] = day1Progress;
            needsSave = true;
        }

        // 如果有修复，重新保存
        if (needsSave) {
            Storage.saveVocabularyProgress(vocabId, progress);
            console.log('✅ 已自动修复Day解锁状态（用户无感知）');
        }
    } catch (error) {
        console.error('❌ 自动修复Day解锁状态时出错:', error);
    }
}

// 拼写题功能更新时间: 202603120027

// ==================== 键盘快捷键支持 ====================
document.addEventListener('keydown', function(event) {
    // 只在测试页面生效
    const testPage = document.getElementById('testPage');
    if (!testPage || testPage.classList.contains('hidden')) {
        return;
    }

    // 如果在输入框中，不响应快捷键（除了Enter）
    const activeElement = document.activeElement;
    const isInputFocused = activeElement && (
        activeElement.tagName === 'INPUT' ||
        activeElement.tagName === 'TEXTAREA'
    );

    // 左箭头键 - 上一题
    if (event.key === 'ArrowLeft') {
        event.preventDefault();
        const currentMode = document.querySelector('.test-nav-btn.active')?.id;

        if (currentMode === 'navRandom') {
            if (typeof prevRandomWord === 'function') prevRandomWord();
        } else if (currentMode === 'navChoice') {
            if (typeof prevChoiceQuestion === 'function') prevChoiceQuestion();
        } else if (currentMode === 'navSpelling') {
            if (typeof prevSpellingWord === 'function') prevSpellingWord();
        } else if (currentMode === 'navDictation') {
            if (typeof prevDictationWord === 'function') prevDictationWord();
        }
    }

    // 右箭头键 - 下一题
    if (event.key === 'ArrowRight') {
        event.preventDefault();
        const currentMode = document.querySelector('.test-nav-btn.active')?.id;

        if (currentMode === 'navRandom') {
            if (typeof nextRandomWord === 'function') nextRandomWord();
        } else if (currentMode === 'navChoice') {
            if (typeof tryNextChoiceQuestion === 'function') tryNextChoiceQuestion();
        } else if (currentMode === 'navSpelling') {
            if (!isInputFocused) { // 拼写题模式下，只有不在输入框时才响应
                if (typeof nextSpellingWord === 'function') nextSpellingWord();
            }
        } else if (currentMode === 'navDictation') {
            if (!isInputFocused) { // 听写题模式下，只有不在输入框时才响应
                if (typeof nextDictationWord === 'function') nextDictationWord();
            }
        }
    }

    // Enter键 - 在输入框中提交答案
    if (event.key === 'Enter' && isInputFocused) {
        const currentMode = document.querySelector('.test-nav-btn.active')?.id;

        if (currentMode === 'navSpelling') {
            if (typeof submitSpelling === 'function') submitSpelling();
        } else if (currentMode === 'navDictation') {
            if (typeof submitDictation === 'function') submitDictation();
        }
    }
});

// ==================== 打卡图生成功能 ====================

/**
 * 打开打卡图弹窗
 */
function openCheckInModal() {
    const modal = document.getElementById('checkinModal');
    modal.classList.add('active');

    // 初始化Canvas
    checkInCanvas = document.getElementById('checkinCanvas');
    checkInCtx = checkInCanvas.getContext('2d');

    if (!checkInCanvas || !checkInCtx) {
        alert('Canvas初始化失败');
        return;
    }

    // 设置实际Canvas尺寸（1080x1080，确保正方形）
    checkInCanvas.width = 1080;
    checkInCanvas.height = 1080;

    // 确保CSS样式也保持正方形比例
    checkInCanvas.style.aspectRatio = '1/1';

    // 自动判断文案
    const message = getCheckInMessage();
    document.getElementById('checkInMessage').value = message;

    // 等待DOM更新后再绘制
    setTimeout(() => {
        updateCheckInPreview();
    }, 100);
}

/**
 * 关闭打卡图弹窗
 */
function closeCheckInModal() {
    const modal = document.getElementById('checkinModal');
    modal.classList.remove('active');
}

/**
 * 根据今日背词数自动判断文案
 */
function getCheckInMessage() {
    const todayStats = Storage.getTodayStats();

    if (todayStats.todayWords >= 1) {
        return '卷王来了😎';
    } else {
        return '今天摆烂了😴';
    }
}

/**
 * 防抖更新预览（避免频繁重绘）
 */
function debounceUpdatePreview() {
    console.log('debounceUpdatePreview 被调用');
    if (debounceTimer) {
        clearTimeout(debounceTimer);
    }

    debounceTimer = setTimeout(() => {
        console.log('准备更新预览');
        updateCheckInPreview();
    }, 300);
}

// 背景图片的Base64编码
const BACKGROUND_IMAGE_BASE64 = '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgFBgcGBQgHBgcJCAgJDBMMDAsLDBgREg4THBgdHRsYGxofIywlHyEqIRobJjQnKi4vMTIxHiU2OjYwOiwwMTD/2wBDAQgJCQwKDBcMDBcwIBsgMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDD/wAARCATeA6QDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD22ilpKBhRRRQAUGig0AJRRRQAlFFFABSUtFACUGig0BKKKKACg0UGgBKKKKACg0UGgBKKKKAEooooAKKKKACiiigAooooAKKKKAFooooAKWkpaACiiigBaKSloAKKKKAFooooAKWkooAWiiigBRRSUuaAFpRSUUALS0lFADhQKSloAcKBSUtADqUU2lFADqWmiloAdSim0tAhwopKM0AOopKWgBRRSUuaAClpKKAFopM0tABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFACUUUUAFFFFABRRRQAUGig0AJRRRQAUGiigBKKKKACiiigBKKKKACiiigCnRRRQMSilpKACg0UGgBKKKKACkpaKAEooooASiiigAoxRRQAlBooNACUUUUAFBooNACUUUUAFJS0UAJRRRQAUUUUAFFFFABRRRQAtFJS0AFFFFAC0UlLQAUtJRQAtLSUUAOpaTNFADqKSloAdQKSloAWlpKUUAKKWkFLQAuaWkoFAh1LmmiloAdmikpRQAtFJS0AFLmkooAWikpaADNLSUCgBaKKKAFopKWgAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACkpaSgAooooAKKKKACg0UGgBKKKKACiiigAoNFFACUUUUAJRRRQAlFFFAFOijFFAwooooASijFFABRRRQAlBoooASiiigAoNFFACUUUUAJRRRQAlFFFACGilpMUAFFFFABRRRQAUUUUAFFFFAC0UUUAFFFFAC0UUUAKKKSlzQAUUZooAKKKKAFoFFFAC0UlLQAClpKWgBRSim0tAC0UlLQAtLSUUAOpaTNFADqKSloAdQKSloAWlpKKAHUUlLQAtLSCigB1LSUUAOozSUtAh2aKSigB1FJRQA6iiigBaM0CigBaKSloAKXNJRQAtFFFAC0UUUAFFFFABRRRQAtFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFJS0UAJRRRQAUUUUAFFFFACUUUUAFFFFABRRRQAlFFFABRRRQAUUUUAJRRRQAlFLRQBTooooGJRQaKACiiigBKKDRQAlFFFABRiiigBKKKKACjFFFACUUUUAJRQaKACiiigBKKDRQAYpKWg0AJRRRQAUUUUAJRRRQAUUUUAFFFFABS0lLQAUUUUAGaWkoFAC0UUUAFFFFAC0UCigAoFFFAC0UgpaAFooooAKWkFFADqKSloAWlpKKAHUUlLQAooFIKWgBRS0lLQAopaaKWgB1FJSigQ4UtNzS5oAcKKTNGaAHUtNpaAFpabS0AFKKSlFABRRRQAtGaKBQAtFFFAC0UUUAFFFFAC0UUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAJRRRQAUUUUAFFFFABRRRQAlFFFABRRRQAUUUUAJRS0UAU6KKKBhSUtFACUUUUAJRQaKADFJS0GgBKKKKAEooooAKMUUUAJRRRQAUYoooASiiigAoxRRQAlFFFACUUtJQAUlLRQAlFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAtFFFABRRRQAtFAooAKKKKAFzRSUUALS0lAoAdRSUtACigUgpaAFpaSgUAOpaaKWgB1FJSigBaWkoFAhRS0lLQA6lpopaAFpaaKWgApaSloAKWkoFADqKSigBc0tNpc0ALS0lAoAWiiigAooooAKKKKAFooooAKKKKACiiigAooooAKKKKACiiigBKKKKACiiigAooooAKKKKAEooooAKKKKACiiigAooooASiiigAooooAKKKKACpSGlpDQMKKKKAEooxRQAUUUUAJRRRQAhopaTFABRRRQAhopaTFABRRRQAhopaTFABRRRQAhopaTFABSGlooASiiigApKWigBKKKKACg0UUAJRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAtFFFABRRRQAUUUUAKKKSlzQAClpKWgBaWm0tAC0opKUUAKKKSlzQAvelFNpwoAWlptLQAtKKSlFACiikpc0AKKWkpaBCiikzS0AFKKbSigB1FJRQA7NANJSigBc0UlFAC0UUUALRSUtABQKKKAFooooAKBRRQAtFFFABRRRQAUUUUAFFFFABRRRQAUUUUAJRRRQAUUUUAFFFFABRRRQAlFFFABRRRQAlFFFABRRRQBUpDS0hoGFFFFABRRRQAlFBooAMUlLQaAEooooAMUlLQaAEooooAMUlLQaAEooooAMUlLQaAEooooASilooATFJTqKAGiilpKACkpaKAEooooAKMUUUAJRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAGaWkoFAC0UUUALQKKKAFpaSigBQaWm0ooAWlpKBQAtFFFAC0UUUAFGaKKAFooooAKM0UUALRSUUALRRRQAUUUUAFFFFABRRRQAlFFFABRRRQAlFFFABRRRQBUpKWigYlFFFACUUYooAKKKKAEooxRQAUUUUAJRRRQAUlLRQAlFFFACGilpMUAFFFFACUUtJQAUGiigBKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigBaKBRQAtFFFAC0UlLQIKWkFLQAuaWUuaBBS0lFAC0optLQAtFJS0ALSikpRQAUUUUALQKM0UALRRRQAUUCiigBaKKKACiiigBaKKKACiiigAooooAKKKKACiiigBKKKKACiiigAooooAKKKKAEopaKAKmKSloNAxKKKKACiiigBKKDRQAYpKWg0AJRRRQAUUUUAJRQaKACiiigBKKDRQAUUUUAJRQaKACkpaKAEooooAMUlLQaAEooooASiiigAooooASiiigAoxRRQAUUUUAJRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAClpKWgBe1JRRQAopaQUtAC0opopaAFpaSgUAOopKWgAFLSUtAC0UgpaAFpaaKWgBwopKWgBaWkpaBBS0lFAC0optLQAtFJS0ALSikpRQAUUUUALRQKKACgUUUALRRRQAUUUUAFFFFABRRRQAUUUUABpKU0lABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFACUUUUAFFFFABSUtJQAUUUUAVKKKKBiGilpMUAFFGKKACiiigBKKKKAENFLSYoAKKMUUAFFFFACUUYooAKKKKAEooxRQAUUUUAJRRRQAUlLRQAlFFFACGilpMUAFFFFACUUtJQAUGiigBKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigBaKBRQAtFFFAC0UlLQIKWkFLQAuaWUuaBBS0lFAC0optLQAtFJS0ALSikpRQAUUUUALQKM0UALRRRQAUUCiigBaKKKACiiigBaKKKACiiigAooooAKKKKACiiigBKKKKACiiigAooooAKKKKAEopaKAKmKSloNAxKKKKACiiigBKKDRQAYpKWg0AJRRRQAUUUUAJRQaKACiiigBKKDRQAUUUUAJRQaKACkpaKAEooooAMUlLQaAEooooASiiigAooooASiiigAoxRRQAUUUUAJRRRQAUUUUAFFFFACUUUUAFFFFABSUtJQAUUUUAFFFFAC0UUUALRSUtABSikoFADqKSloAWgUUUALRRRQAtLSUCgBRS0gpaAFoFFFAC0tJRQAUtJS0ALS0gooAWlpM0uaBBS0maM0ALS0lLQAUtJQKAFpaSigB2aKSlFAC0UlLQAUtJSigAFLSUtABRRRQAtKKTNGaAFopM0tAC0UUUALRSUtAAKWkzS5oAWikBpc0AFKKSigBaUUlFADqWmg0uaAHUUmaAaAHUtNFLQIdmlptLQAtLSUtAC0tIKBQAuaWkoFAC0UUUALRRRQAUUUUALRSUtABRRRQAUUUUAFFFFABRRRQAUUUUAJRRRQAUUUUAFFFFABRRRQAlFFFABRRRQAlFFFABRiiigBKKKKAEopaSgAoNFFACUUUUAJRRRQAUlLRQAlFFFABRRRQAUUUUAFFFFABRSUUALRRRQAUtJS0AFLSUUALSim0ooAWiiigBRS0lLQAoopKWgBaKKKAFpRTc0tADhRSUuaAFFKKaKUdKAHUtIKBQIdS0lKKAFpaQUtAC0UlLQAtFIKWgAooooAWiiigAooooAKKKKACiiigBaKKKACiiigAooooAKKKKACkpaKAEooooAKKKKACiiigAooooAQ0UGigAooooAKKKKAEooooAKKKKACiiigBKKKKACiiigBKKKKACiiigBKKKKAEooooAKKKKAKdFFFAxKKKKACiiigBKKKKACiiigBKKKKACkpaSgAooooAKSloNACUUUUAJRRRQAUUUUAFLmkooAWikpaAFopKWgAooooAXNFJSigBaKSloAM0tJQKAFpaSigBaKKKAFozQKKAFopKWgBaKSloAM0tJQKAHUuaaKWgBRThTacOlAC0tNFLQA6lpKUUCFpaQUooAWlFJRQAtLSUUALRRRQAtFFFABRRRQAUUUUAFFFFABRRRQAtFFFABRRRQAUUUUAFFFFACUUUUAFFFFABRRRQAUUUUAFFFFACUUUUAFFFFABRRRQAlGKXFGKAEooooAKSloNACUUUUAJRRRQAUUUUAJRRRQAlFFFABRRRQB/9k=';

/**
 * 文字换行辅助函数
 * 将长文本按指定宽度换行
 */
function wrapText(ctx, text, maxWidth) {
    const words = text.split('');  // 按字符分割（中文）
    const lines = [];
    let currentLine = '';

    for (let i = 0; i < words.length; i++) {
        const testLine = currentLine + words[i];
        const metrics = ctx.measureText(testLine);
        const testWidth = metrics.width;

        if (testWidth > maxWidth && i > 0) {
            lines.push(currentLine);
            currentLine = words[i];
        } else {
            currentLine = testLine;
        }
    }
    lines.push(currentLine);  // 添加最后一行

    return lines;
}

/**
 * 更新打卡图预览（Canvas绘制）- 使用Base64背景图片
 */
function updateCheckInPreview() {
    if (!checkInCanvas || !checkInCtx) {
        console.error('Canvas未初始化');
        return;
    }

    const ctx = checkInCtx;
    const width = checkInCanvas.width;
    const height = checkInCanvas.height;

    // 清空画布
    ctx.clearRect(0, 0, width, height);

    // 1. 先绘制白色背景作为备用
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);

    // 2. 尝试加载背景图片
    const bgImage = new Image();
    bgImage.crossOrigin = 'anonymous'; // 设置跨域属性

    bgImage.onload = function() {
        // 背景图片加载成功，绘制背景图
        isBackgroundLoading = false;
        ctx.drawImage(bgImage, 0, 0, width, height);
        // 然后绘制内容
        drawCheckInContent(ctx, width, height);
    };

    bgImage.onerror = function() {
        // 背景图片加载失败（本地file://协议时会出现），使用白色背景
        isBackgroundLoading = false;
        console.log('背景图片加载失败，使用白色背景（部署后会正常显示）');
        // 直接在白色背景上绘制内容
        drawCheckInContent(ctx, width, height);
    };

    // 标记开始加载背景
    isBackgroundLoading = true;

    // 开始加载背景图片
    bgImage.src = 'background.jpg';
}

/**
 * 绘制打卡图内容（文字、数据等）
 */
function drawCheckInContent(ctx, width, height) {
    // 2. 获取数据
    const todayStats = Storage.getTodayStats();
    const totalMastered = getTotalMasteredWords();
    const userInput = document.getElementById('checkInMessage').value.trim();
    const message = userInput || '';  // 如果输入框为空，就不显示文案

    console.log('绘制数据:', { todayStats, totalMastered, message });

    // 设置文字阴影（白色outline，让文字在任何背景上都清晰）
    ctx.shadowColor = 'rgba(255, 255, 255, 0.8)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;

    // 1. 绘制中间日期
    const today = new Date().toLocalISOString(); // 格式：2025-03-25
    ctx.fillStyle = 'rgba(0, 0, 0, 0.60)';  // 加深颜色
    ctx.font = '300 32px Microsoft YaHei, Arial';  // 放大字体
    ctx.textAlign = 'center';
    ctx.fillText(today, width / 2, 80);

    // 2. 绘制核心数据区 - 垂直排列，突出今日背词
    const dataStartY = 320;  // 数据起始位置（下移，拉近与文案距离）
    const lineHeight = 220;  // 行距（缩小一些）

    // ========== 今日背词数（视觉重点）==========
    ctx.textAlign = 'center'; // 恢复居中对齐
    ctx.fillStyle = '#000000';
    ctx.font = 'bold 240px Microsoft YaHei, Arial';  // 超大：240px（放大）
    ctx.fillText(todayStats.todayWords.toString(), width / 2, dataStartY);

    ctx.fillStyle = '#666666';
    ctx.font = '300 32px Microsoft YaHei, Arial';
    ctx.fillText('今日背词', width / 2, dataStartY + 70);

    // 今日正确率（放大）
    const accuracy = todayStats.todayWords > 0
        ? Math.round((todayStats.todayMastered / todayStats.todayWords) * 100)
        : 0;

    ctx.fillStyle = '#666666';  // 灰色
    ctx.font = 'bold 100px Microsoft Yahei, Arial';  // 放大到100px
    ctx.fillText(accuracy + '%', width / 2, dataStartY + lineHeight);

    ctx.fillStyle = '#888888';
    ctx.font = '300 28px Microsoft YaHei, Arial';  // 标签也稍微放大
    ctx.fillText('今日正确率', width / 2, dataStartY + lineHeight + 40);

    // 累计学习词数（放大）
    ctx.fillStyle = '#666666';  // 灰色
    ctx.font = 'bold 100px Microsoft Yahei, Arial';  // 放大到100px
    ctx.fillText(totalMastered.toString(), width / 2, dataStartY + lineHeight * 2);

    ctx.fillStyle = '#888888';
    ctx.font = '300 28px Microsoft YaHei, Arial';  // 标签也稍微放大
    ctx.fillText('累计学习词数', width / 2, dataStartY + lineHeight * 2 + 40);

    // 绘制分隔线（数据和文案之间）
    const lineY = dataStartY + lineHeight * 2 + 70;  // 线的位置（上移30px）
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.15)';  // 浅灰色，半透明
    ctx.lineWidth = 1;  // 1px细线
    ctx.beginPath();
    ctx.moveTo(width * 0.2, lineY);  // 从左边20%开始
    ctx.lineTo(width * 0.8, lineY);  // 到右边80%结束（线不是全宽）
    ctx.stroke();

    // 3. 绘制打卡文案（底部）- 只有用户输入了才显示
    if (message) {
        // 增强文案的视觉冲击力
        ctx.shadowColor = 'rgba(255, 255, 255, 1)';  // 增强白色轮廓
        ctx.shadowBlur = 20;  // 增加阴影模糊度
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;

        ctx.fillStyle = '#000000';
        ctx.font = 'bold 72px Microsoft YaHei, Arial';  // 加粗并放大到72px
        ctx.textAlign = 'center';  // 确保文字居中

        // 文案换行处理
        const maxWidth = width * 0.85;  // 最大宽度为画布的85%（增加）
        const lines = wrapText(ctx, message, maxWidth);

        // 计算文案起始位置（根据行数动态调整）
        const lineHeight = 85;  // 行高
        const totalTextHeight = lines.length * lineHeight;
        let textStartY = height - 130;  // 往上移（距离底部更远）

        // 如果只有一行，保持原位置；如果有多行，往上调整
        if (lines.length > 1) {
            textStartY = height - 130 - (totalTextHeight - lineHeight);
        }

        // 绘制每一行文字
        lines.forEach((line, index) => {
            ctx.fillText(line, width / 2, textStartY + index * lineHeight);
        });
    }

    // 关闭阴影（绘制水印时不需要阴影）
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;

    // 4. 绘制底部水印
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.font = '300 16px Microsoft YaHei, Arial';
    ctx.textAlign = 'center';
    ctx.fillText('© 豹豹宝四六级', width / 2, height - 35);
}

/**
 * 获取累计学习词数（所有词库）- 使用Day进度统计
 */
function getTotalMasteredWords() {
    let total = 0;

    console.log('=== getTotalMasteredWords 调试 ===');

    for (const vocabId in vocabularies) {
        const vocabulary = vocabularies[vocabId];
        const progress = Storage.getVocabularyProgress(vocabId);
        const config = getVocabDayConfig(vocabId);

        // 使用Day进度统计（和主页保持一致）
        let vocabLearned = 0;
        for (let day = 1; day <= config.totalDays; day++) {
            const dayProgress = progress.dayProgress && progress.dayProgress[day];
            if (dayProgress && dayProgress.wordsLearned) {
                vocabLearned += dayProgress.wordsLearned;
            }
        }

        console.log(`词库 ${vocabId} (${vocabulary.name}): Day进度统计 = ${vocabLearned}`);
        total += vocabLearned;
    }

    console.log('累计学习总数:', total);
    return total;
}

/**
 * 一键复制文案+话题
 */
function copyMessageWithTags() {
    const message = document.getElementById('checkInMessage').value || getCheckInMessage();
    const textToCopy = `${message} #四六级 #背单词打卡 #四六级备考`;

    // 方法1: 优先使用现代Clipboard API
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(textToCopy).then(() => {
            showToast('文案+话题已复制，直接去小红书粘贴吧✨');
        }).catch(err => {
            console.error('Clipboard API失败，尝试降级方案:', err);
            fallbackCopy(textToCopy);
        });
    } else {
        // 方法2: 降级方案 - 移动端优化的复制方法
        fallbackCopy(textToCopy);
    }
}

/**
 * 降级复制方案（兼容移动端）
 */
function fallbackCopy(text) {
    try {
        // 创建textarea（兼容iOS Safari）
        const textarea = document.createElement('textarea');
        textarea.value = text;

        // 关键样式：确保在移动端可见但不可见
        textarea.style.position = 'fixed';
        textarea.style.top = '0';
        textarea.style.left = '0';
        textarea.style.width = '2em';
        textarea.style.height = '2em';
        textarea.style.padding = '0';
        textarea.style.border = 'none';
        textarea.style.outline = 'none';
        textarea.style.boxShadow = 'none';
        textarea.style.background = 'transparent';
        textarea.style.opacity = '0.01';  // iOS需要元素在视口中，即使几乎透明
        textarea.style.fontSize = '12pt';  // 确保字体大小足够（iOS要求）
        textarea.setAttribute('readonly', '');  // 防止键盘弹出

        document.body.appendChild(textarea);

        // 关键：在用户交互的同步上下文中执行（移动端要求）
        // 使用requestAnimationFrame确保在正确的时机执行
        requestAnimationFrame(function() {
            textarea.focus();
            textarea.select();
            textarea.setSelectionRange(0, 99999);  // 选中所有文本（iOS兼容）

            // 立即执行复制命令
            const successful = document.execCommand('copy');

            // 清理DOM
            document.body.removeChild(textarea);

            // 显示结果
            if (successful) {
                showToast('文案+话题已复制，直接去小红书粘贴吧✨');
            } else {
                showToast('复制失败，请手动复制文案');
            }
        });
    } catch (err) {
        console.error('降级复制也失败:', err);
        showToast('复制失败，请手动复制文案');
    }
}

/**
 * 显示轻量提示
 */
function showToast(message) {
    // 创建提示元素
    const toast = document.createElement('div');
    toast.textContent = message;
    toast.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: rgba(0, 0, 0, 0.8);
        color: #FFFFFF;
        padding: 16px 24px;
        border-radius: 8px;
        font-size: 14px;
        z-index: 10000;
        animation: fadeIn 0.3s ease;
    `;

    document.body.appendChild(toast);

    // 2秒后自动消失
    setTimeout(() => {
        toast.style.animation = 'fadeOut 0.3s ease';
        setTimeout(() => {
            document.body.removeChild(toast);
        }, 300);
    }, 2000);
}

/**
 * 生成并下载打卡图
 */
function downloadCheckInImage() {
    if (!checkInCanvas) {
        alert('请先打开打卡图弹窗');
        return;
    }

    // 检查背景是否加载完成
    if (isBackgroundLoading) {
        alert('背景图片正在加载中，请稍候...');
        return;
    }

    console.log('开始下载打卡图...');
    console.log('Canvas尺寸:', checkInCanvas.width, 'x', checkInCanvas.height);

    try {
        // 将Canvas转换为图片URL（质量最高）
        const imageURL = checkInCanvas.toDataURL('image/png', 1.0);
        console.log('图片DataURL长度:', imageURL.length);

        // 创建临时链接并触发下载
        const link = document.createElement('a');
        link.href = imageURL;
        link.download = `豹豹宝四六级打卡_${new Date().toLocalISOString()}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        showToast('打卡图已下载✨');
        console.log('下载完成');
    } catch (error) {
        console.error('下载失败:', error);
        alert('下载失败，请重试。错误信息：' + error.message);
    }
}
