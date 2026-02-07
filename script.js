// 智能学习计划表 - 核心功能实现

class StudyPlanner {
    constructor() {
        this.tasks = [];
        this.currentTask = null;
        this.timer = null;
        this.timeRemaining = 0;
        this.isTimerRunning = false;
        
        this.init();
    }
    
    init() {
        this.loadTasks();
        this.bindEvents();
        this.renderTasks();
        this.updateStats();
    }
    
    // 事件绑定
    bindEvents() {
        // 任务表单提交
        document.getElementById('taskForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addTask();
        });
        
        // 番茄钟控制按钮
        document.getElementById('startTimer').addEventListener('click', () => this.startTimer());
        document.getElementById('pauseTimer').addEventListener('click', () => this.pauseTimer());
        document.getElementById('stopTimer').addEventListener('click', () => this.stopTimer());
        
        // 模态框关闭（点击背景）
        document.getElementById('pomodoroModal').addEventListener('click', (e) => {
            if (e.target.id === 'pomodoroModal') {
                this.stopTimer();
            }
        });
    }
    
    // 从LocalStorage加载任务
    loadTasks() {
        const savedTasks = localStorage.getItem('studyTasks');
        if (savedTasks) {
            this.tasks = JSON.parse(savedTasks);
        }
    }
    
    // 保存任务到LocalStorage
    saveTasks() {
        localStorage.setItem('studyTasks', JSON.stringify(this.tasks));
    }
    
    // 添加新任务
    addTask() {
        const title = document.getElementById('taskTitle').value.trim();
        const subject = document.getElementById('taskSubject').value;
        const targetTime = parseInt(document.getElementById('targetTime').value);
        
        if (!title || !subject || !targetTime) {
            alert('请填写完整的任务信息');
            return;
        }
        
        const newTask = {
            id: Date.now(),
            title,
            subject,
            targetTime,
            completedTime: 0,
            status: 'pending', // pending, in_progress, completed
            createdAt: new Date().toISOString()
        };
        
        this.tasks.unshift(newTask);
        this.saveTasks();
        this.renderTasks();
        this.updateStats();
        
        // 重置表单
        document.getElementById('taskForm').reset();
        
        // 显示成功提示
        this.showNotification('任务添加成功！', 'success');
    }
    
    // 渲染任务列表
    renderTasks() {
        const taskList = document.getElementById('taskList');
        const emptyState = document.getElementById('emptyState');
        
        if (this.tasks.length === 0) {
            taskList.style.display = 'none';
            emptyState.style.display = 'block';
            return;
        }
        
        taskList.style.display = 'block';
        emptyState.style.display = 'none';
        
        // 按状态排序：进行中 > 待开始 > 已完成
        const sortedTasks = [...this.tasks].sort((a, b) => {
            const statusOrder = { 'in_progress': 0, 'pending': 1, 'completed': 2 };
            return statusOrder[a.status] - statusOrder[b.status];
        });
        
        taskList.innerHTML = sortedTasks.map(task => this.createTaskHTML(task)).join('');
        
        // 绑定任务操作事件
        this.bindTaskEvents();
    }
    
    // 创建任务HTML
    createTaskHTML(task) {
        const progress = Math.min((task.completedTime / task.targetTime) * 100, 100);
        const isCompleted = task.status === 'completed';
        const isInProgress = task.status === 'in_progress';
        
        return `
            <div class="task-item ${isCompleted ? 'completed' : ''}" data-task-id="${task.id}">
                <div class="task-header">
                    <div class="task-info">
                        <div class="task-title">${this.escapeHtml(task.title)}</div>
                        <div class="task-subject">${this.escapeHtml(task.subject)}</div>
                    </div>
                </div>
                
                <div class="task-progress">
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${progress}%"></div>
                    </div>
                    <div class="progress-text">
                        ${task.completedTime} / ${task.targetTime} 分钟
                    </div>
                </div>
                
                <div class="task-actions">
                    ${!isCompleted ? `
                        <button class="start-btn" onclick="planner.openPomodoro(${task.id})" 
                                ${isInProgress ? 'disabled' : ''}>
                            ${isInProgress ? '进行中...' : '开始学习'}
                        </button>
                        <button class="complete-btn" onclick="planner.completeTask(${task.id})">
                            标记完成
                        </button>
                    ` : ''}
                    <button class="delete-btn" onclick="planner.deleteTask(${task.id})">
                        删除
                    </button>
                </div>
            </div>
        `;
    }
    
    // 绑定任务事件
    bindTaskEvents() {
        // 事件已在HTML中通过onclick绑定
    }
    
    // 删除任务
    deleteTask(taskId) {
        if (confirm('确定要删除这个任务吗？')) {
            this.tasks = this.tasks.filter(task => task.id !== taskId);
            this.saveTasks();
            this.renderTasks();
            this.updateStats();
            this.showNotification('任务已删除', 'info');
        }
    }
    
    // 完成任务
    completeTask(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task) {
            task.status = 'completed';
            task.completedTime = task.targetTime; // 设置为100%完成
            this.saveTasks();
            this.renderTasks();
            this.updateStats();
            this.showNotification('任务已完成！🎉', 'success');
            this.triggerConfetti();
        }
    }
    
    // 打开番茄钟
    openPomodoro(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;
        
        this.currentTask = task;
        this.timeRemaining = parseInt(document.getElementById('pomodoroDuration').value) * 60;
        
        // 更新模态框内容
        document.getElementById('timerTaskTitle').textContent = task.title;
        this.updateTimerDisplay();
        
        // 显示模态框
        document.getElementById('pomodoroModal').style.display = 'block';
        
        // 更新任务状态
        task.status = 'in_progress';
        this.saveTasks();
        this.renderTasks();
    }
    
    // 开始计时器
    startTimer() {
        if (this.isTimerRunning) return;
        
        this.isTimerRunning = true;
        document.getElementById('startTimer').disabled = true;
        document.getElementById('pauseTimer').disabled = false;
        
        this.lastMinuteUpdate = Math.floor(this.timeRemaining / 60);
        
        this.timer = setInterval(() => {
            this.timeRemaining--;
            this.updateTimerDisplay();
            
            // 每分钟更新进度
            const currentMinute = Math.floor(this.timeRemaining / 60);
            if (currentMinute !== this.lastMinuteUpdate) {
                this.lastMinuteUpdate = currentMinute;
                this.updateProgress();
            }
            
            if (this.timeRemaining <= 0) {
                this.timerComplete();
            }
        }, 1000);
    }
    
    // 暂停计时器
    pauseTimer() {
        if (!this.isTimerRunning) return;
        
        this.isTimerRunning = false;
        clearInterval(this.timer);
        
        document.getElementById('startTimer').disabled = false;
        document.getElementById('pauseTimer').disabled = true;
    }
    
    // 停止计时器
    stopTimer() {
        this.isTimerRunning = false;
        clearInterval(this.timer);
        
        document.getElementById('pomodoroModal').style.display = 'none';
        document.getElementById('startTimer').disabled = false;
        document.getElementById('pauseTimer').disabled = true;
        
        if (this.currentTask) {
            this.currentTask.status = 'pending';
            this.currentTask = null;
            this.saveTasks();
            this.renderTasks();
        }
    }
    
    // 每分钟更新进度
    updateProgress() {
        if (this.currentTask) {
            // 每分钟增加1分钟已完成时间
            this.currentTask.completedTime += 1;
            this.saveTasks();
            this.renderTasks();
            this.updateStats();
        }
    }
    
    // 计时器完成
    timerComplete() {
        this.isTimerRunning = false;
        clearInterval(this.timer);
        
        // 播放提示音
        this.playOnlineNotificationSound();
        
        // 更新任务进度
        if (this.currentTask) {
            const pomodoroMinutes = parseInt(document.getElementById('pomodoroDuration').value);
            this.currentTask.completedTime += pomodoroMinutes;
            this.currentTask.status = 'pending';
            
            // 检查是否完成
            if (this.currentTask.completedTime >= this.currentTask.targetTime) {
                this.currentTask.status = 'completed';
                this.showNotification('🎉 恭喜！任务已完成！', 'success');
                this.triggerConfetti();
            } else {
                this.showNotification(`✅ 番茄钟完成！已学习 ${pomodoroMinutes} 分钟`, 'success');
            }
            
            this.saveTasks();
            this.renderTasks();
            this.updateStats();
        }
        
        // 关闭模态框
        setTimeout(() => {
            this.stopTimer();
        }, 2000);
    }
    
    // 更新计时器显示
    updateTimerDisplay() {
        const minutes = Math.floor(this.timeRemaining / 60);
        const seconds = this.timeRemaining % 60;
        
        document.getElementById('timerMinutes').textContent = minutes.toString().padStart(2, '0');
        document.getElementById('timerSeconds').textContent = seconds.toString().padStart(2, '0');
    }
    
    // 更新统计信息
    updateStats() {
        const totalTasks = this.tasks.length;
        const completedTasks = this.tasks.filter(task => task.status === 'completed').length;
        
        document.getElementById('totalTasks').textContent = `总任务: ${totalTasks}`;
        document.getElementById('completedTasks').textContent = `已完成: ${completedTasks}`;
    }
    
    // 播放在线提示音
    playOnlineNotificationSound() {
        // 使用在线mp3提示音
        const audio = new Audio('https://assets.mixkit.co/sfx/preview/mixkit-alarm-digital-clock-beep-989.mp3');
        audio.volume = 0.3; // 温和的音量
        audio.play().catch(e => {
            console.log('音频播放失败，使用备用提示音');
            this.playNotificationSound(); // 回退到本地提示音
        });
    }
    
    // 播放本地提示音（备用）
    playNotificationSound() {
        // 创建简单的提示音
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
        oscillator.frequency.setValueAtTime(600, audioContext.currentTime + 0.1);
        oscillator.frequency.setValueAtTime(800, audioContext.currentTime + 0.2);
        
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.3);
    }
    
    // 触发五彩纸屑特效
    triggerConfetti() {
        // 简单的Canvas动画效果
        const canvas = document.createElement('canvas');
        canvas.style.position = 'fixed';
        canvas.style.top = '0';
        canvas.style.left = '0';
        canvas.style.width = '100%';
        canvas.style.height = '100%';
        canvas.style.pointerEvents = 'none';
        canvas.style.zIndex = '9999';
        document.body.appendChild(canvas);
        
        const ctx = canvas.getContext('2d');
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        
        const particles = [];
        const colors = ['#4CAF50', '#8BC34A', '#CDDC39', '#FFC107', '#FF9800'];
        
        // 创建粒子
        for (let i = 0; i < 100; i++) {
            particles.push({
                x: canvas.width / 2,
                y: canvas.height / 2,
                vx: (Math.random() - 0.5) * 10,
                vy: (Math.random() - 0.5) * 10 - 5,
                color: colors[Math.floor(Math.random() * colors.length)],
                size: Math.random() * 5 + 2,
                life: 1
            });
        }
        
        // 动画循环
        const animate = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            
            particles.forEach((particle, index) => {
                particle.x += particle.vx;
                particle.y += particle.vy;
                particle.vy += 0.2; // 重力
                particle.life -= 0.02;
                
                if (particle.life <= 0) {
                    particles.splice(index, 1);
                    return;
                }
                
                ctx.globalAlpha = particle.life;
                ctx.fillStyle = particle.color;
                ctx.beginPath();
                ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
                ctx.fill();
            });
            
            if (particles.length > 0) {
                requestAnimationFrame(animate);
            } else {
                document.body.removeChild(canvas);
            }
        };
        
        animate();
    }
    
    // 显示通知
    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 15px 20px;
            border-radius: 8px;
            color: white;
            font-weight: 500;
            z-index: 10000;
            transform: translateX(100%);
            transition: transform 0.3s ease;
        `;
        
        const colors = {
            success: '#4CAF50',
            error: '#f44336',
            info: '#2196F3'
        };
        
        notification.style.backgroundColor = colors[type] || colors.info;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        // 滑入动画
        setTimeout(() => {
            notification.style.transform = 'translateX(0)';
        }, 100);
        
        // 自动移除
        setTimeout(() => {
            notification.style.transform = 'translateX(100%)';
            setTimeout(() => {
                document.body.removeChild(notification);
            }, 300);
        }, 3000);
    }
    
    // HTML转义
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// 初始化应用
let planner;
document.addEventListener('DOMContentLoaded', () => {
    planner = new StudyPlanner();
});