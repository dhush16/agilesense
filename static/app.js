document.addEventListener('DOMContentLoaded', () => {
    // Elements
    const trainModelBtn = document.getElementById('train-model-btn');
    const addProjectForm = document.getElementById('add-project-form');
    const projectMsg = document.getElementById('project-msg');
    const predictForm = document.getElementById('predict-form');
    const resultsArea = document.getElementById('results-area');
    const toast = document.getElementById('toast');
    const toastMsg = document.getElementById('toast-msg');

    // UI Feedback Helper
    function showToast(message, type = 'info') {
        toastMsg.textContent = message;
        // set color based on type
        const icon = toast.querySelector('i');
        if (type === 'success') {
            icon.className = 'fa-solid fa-circle-check';
            icon.style.color = 'var(--success)';
        } else if (type === 'error') {
            icon.className = 'fa-solid fa-circle-exclamation';
            icon.style.color = 'var(--danger)';
        } else {
            icon.className = 'fa-solid fa-circle-info';
            icon.style.color = 'var(--primary)';
        }

        toast.classList.remove('hidden');
        toast.classList.add('show');
        
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.classList.add('hidden'), 300);
        }, 3000);
    }

    function showInlineMessage(element, message, isSuccess) {
        element.textContent = message;
        element.className = `message ${isSuccess ? 'msg-success' : 'msg-error'}`;
        element.classList.remove('hidden');
        setTimeout(() => element.classList.add('hidden'), 5000);
    }

    // 1. Train Model
    trainModelBtn.addEventListener('click', async () => {
        const originalText = trainModelBtn.innerHTML;
        trainModelBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Training...';
        trainModelBtn.disabled = true;

        try {
            const response = await fetch('/train_dummy_model', {
                method: 'POST'
            });
            const data = await response.json();
            showToast(data.message || 'Model trained successfully', 'success');
        } catch (error) {
            console.error('Error training model:', error);
            showToast('Failed to train AI model', 'error');
        } finally {
            trainModelBtn.innerHTML = originalText;
            trainModelBtn.disabled = false;
        }
    });

    // 2. Add Project
    addProjectForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const btn = addProjectForm.querySelector('button');
        const originalText = btn.textContent;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Creating...';
        btn.disabled = true;

        const payload = {
            name: document.getElementById('project-name').value,
            budget: parseFloat(document.getElementById('project-budget').value),
            deadline: document.getElementById('project-deadline').value
        };

        try {
            const response = await fetch('/add_project', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await response.json();
            showInlineMessage(projectMsg, "Project Added Successfully!", true);
            addProjectForm.reset();
        } catch (error) {
            console.error('Error adding project:', error);
            showInlineMessage(projectMsg, "Failed to add project. Ensure backend is running.", false);
        } finally {
            btn.textContent = originalText;
            btn.disabled = false;
        }
    });

    // 3. Predict Delay & Risk Score
    predictForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const btn = predictForm.querySelector('button');
        const originalText = btn.innerHTML;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Analyzing...';
        btn.disabled = true;

        const payload = {
            velocity: parseFloat(document.getElementById('sprint-velocity').value),
            bugs: parseFloat(document.getElementById('sprint-bugs').value),
            hours_logged: parseFloat(document.getElementById('sprint-hours').value)
        };

        try {
            // First show the results area if hidden
            resultsArea.classList.remove('hidden');
            
            // Re-trigger animations
            const cards = resultsArea.querySelectorAll('.result-card');
            cards.forEach(card => {
                card.classList.remove('fade-in');
                void card.offsetWidth; // trigger reflow
                card.classList.add('fade-in');
            });

            // Make concurrent API Calls
            const [delayRes, riskRes] = await Promise.all([
                fetch('/predict_delay', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                }),
                fetch('/risk_score', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                })
            ]);

            const delayData = await delayRes.json();
            const riskData = await riskRes.json();

            updatePredictionUI(delayData, riskData);
            showToast('Sprint analysis complete', 'success');

        } catch (error) {
            console.error('Error in prediction:', error);
            showToast('Analysis failed. Did you train the model first?', 'error');
        } finally {
            btn.innerHTML = originalText;
            btn.disabled = false;
        }
    });

    // Function to update the results UI dynamically
    function updatePredictionUI(delayData, riskData) {
        // --- Delay UI ---
        const prob = delayData.delay_probability;
        const isDelayed = delayData.delay_prediction === 1;
        
        document.getElementById('delay-prob-value').textContent = `${prob}%`;
        const statusEl = document.getElementById('delay-status');
        
        statusEl.textContent = isDelayed ? "High Risk of Delay" : "On Track";
        statusEl.style.color = isDelayed ? "var(--danger)" : "var(--success)";
        statusEl.style.borderColor = isDelayed ? "rgba(239, 68, 68, 0.3)" : "rgba(16, 185, 129, 0.3)";
        statusEl.style.background = isDelayed ? "rgba(239, 68, 68, 0.1)" : "rgba(16, 185, 129, 0.1)";

        // Update SVG Meter (Circumference is ~251.2)
        const meterFill = document.getElementById('delay-meter-fill');
        const offset = 251.2 - (251.2 * prob) / 100;
        meterFill.style.strokeDashoffset = offset;
        meterFill.style.stroke = isDelayed ? "var(--danger)" : "var(--success)";

        // --- Risk Score UI ---
        const score = riskData.risk_score;
        const level = riskData.risk_level;
        
        document.getElementById('risk-score-value').textContent = score.toFixed(1);
        const riskLevelEl = document.getElementById('risk-level');
        riskLevelEl.textContent = `${level} Risk`;

        const riskBar = document.getElementById('risk-bar-fill');
        
        // Clamp score between 0 and 100 for visual bar
        const visualScore = Math.max(0, Math.min(100, score));
        
        // Small delay to allow CSS transition to happen after DOM update
        setTimeout(() => {
            riskBar.style.width = `${visualScore}%`;
            
            let color = "var(--success)";
            if (level === "Medium") color = "var(--warning)";
            if (level === "High") color = "var(--danger)";
            
            riskBar.style.background = color;
            
            riskLevelEl.style.color = color;
            riskLevelEl.style.borderColor = color.replace(')', ', 0.3)').replace('var(--', '').replace(')', ''); // rough approximation for border
            // better way to handle background color alpha:
            if(level === "High") {
                riskLevelEl.style.background = "rgba(239, 68, 68, 0.1)";
                riskLevelEl.style.borderColor = "rgba(239, 68, 68, 0.3)";
            } else if (level === "Medium" ) {
                riskLevelEl.style.background = "rgba(245, 158, 11, 0.1)";
                riskLevelEl.style.borderColor = "rgba(245, 158, 11, 0.3)";
            } else {
                riskLevelEl.style.background = "rgba(16, 185, 129, 0.1)";
                riskLevelEl.style.borderColor = "rgba(16, 185, 129, 0.3)";
            }
            
        }, 50);
    }
});
