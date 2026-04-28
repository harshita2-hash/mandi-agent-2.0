const terminal = document.getElementById('terminal-output');
const statusIndicator = document.getElementById('agent-status-indicator');
const startBtn = document.getElementById('start-negotiation-btn');
const triggerBtn = document.getElementById('trigger-traffic-btn');

let negotiationActive = false;
let routeCompromised = false;
let buyerThreshold = 135; // The secret max price the buyer wants to pay

function addLog(message, type = 'system') {
    const timestamp = new Date().toLocaleTimeString('en-US', { hour12: false, hour: "numeric", minute: "numeric", second: "numeric" });
    const entry = document.createElement('div');
    entry.className = `log-entry ${type}`;
    
    let prefix = '[SYSTEM]';
    if (type === 'agent-think') prefix = '⚙️ [Farmer AI Insight]';
    if (type === 'agent-action') prefix = '📤 [Farmer AI Action]';
    if (type === 'buyer-reply') prefix = '📥 [Buyer API Response]';
    if (type === 'alert') prefix = '🚨 [CONTROL TOWER ALERT]';
    
    entry.innerHTML = `<span class="timestamp">${timestamp}</span> <strong>${prefix}</strong> <br/> ${message}`;
    terminal.appendChild(entry);
    terminal.scrollTop = terminal.scrollHeight;
}

function updateStatus(status) {
    statusIndicator.textContent = status;
}

// Simulate delay
const delay = ms => new Promise(res => setTimeout(res, ms));

async function simulateGeminiCall(prompt, context) {
    const apiKey = document.getElementById('gemini-api-key').value;
    
    addLog(`Analyzing market data for ${context.crop}...`, 'agent-think');
    
    // LIVE GEMINI API INTEGRATION
    if (apiKey) {
        addLog(`Authenticating with actual Gemini API using provided key...`, 'system');
        
        let userPrompt = "";
        if (context.phase === 'initial') {
            userPrompt = `You are a Trade Negotiator Agent for a farmer. Crop: ${context.crop}, Qty: ${context.qty}kg, Grade: ${context.grade}. The farmer's minimum acceptable price is ₹${context.minPrice}. Formulate an initial asking price that is at least ₹10-15 higher than the minimum to start negotiations. \nOutput strictly JSON: {"action":"send_proposal", "price": <number>, "quantity": ${context.qty}, "grade": "${context.grade}", "notes": "A persuasive pitch about vision proof and quality."}`;
        } else if (context.phase === 'counter') {
            userPrompt = `The buyer countered with ₹${context.buyerOffer}. Your minimum is ₹${context.minPrice}. Formulate a final counter-offer price that is slightly higher than the buyer's offer (e.g. + ₹2 to ₹5) using volume discount logic or priority delivery as leverage.\nOutput strictly JSON: {"action":"send_proposal", "price": <number>, "quantity": ${context.qty}, "grade": "${context.grade}", "notes": "A persuasive pitch."}`;
        } else if (context.phase === 'pivot') {
            userPrompt = `Alert: Traffic jam detected, crop will face heat exposure. We must abandon the primary buyer and route to a local processor. The farmer's original minimum was ₹${context.minPrice}. Calculate a salvage price (e.g. ₹20 lower) to mitigate a 100% loss. \nOutput strictly JSON: {"action":"execute_pivot", "target": "SunDrop Juice Processors", "distance": "12 km", "salvage_price": <number>, "reason": "Explanation to the farmer why we are rerouting to save them from total loss."}`;
        }

        try {
            const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro:generateContent?key=${apiKey}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    contents: [{ role: "user", parts: [{ text: userPrompt }] }],
                    generationConfig: { responseMimeType: "application/json" }
                })
            });
            
            const data = await response.json();
            if (data.error) {
                addLog(`Gemini API Error: ${data.error.message}. Falling back to simulated logic.`, 'alert');
            } else if (data.candidates && data.candidates[0].content.parts[0].text) {
                const aiResponse = data.candidates[0].content.parts[0].text;
                addLog(`Live AI Generation Complete.`, 'agent-think');
                const parsed = JSON.parse(aiResponse);
                return JSON.stringify(parsed, null, 2);
            }
        } catch (e) {
            addLog(`Network failed: ${e.message}. Falling back to simulated logic.`, 'alert');
        }
    } else {
        await delay(1500);
    }
    
    // BACKUP SIMULATED LOGIC (runs if no API key or fetch fails)
    if (context.phase === 'initial') {
        const proposedPrice = parseInt(context.minPrice) + 15; // Start high
        addLog(`Formulated negotiation strategy. Minimum acceptable is ₹${context.minPrice}. Proposing initial anchor at ₹${proposedPrice} based on A+ Grade Vision Certificate.`, 'agent-think');
        return JSON.stringify({
            action: "send_proposal",
            price: proposedPrice,
            quantity: context.qty,
            grade: context.grade,
            notes: "Vision proof verified: 0% fungal spots, pristine quality."
        }, null, 2);
    }
    
    if (context.phase === 'counter') {
        const newPrice = context.buyerOffer + 5;
        addLog(`Buyer countered too low. Applying volume discount logic to secure ₹${newPrice}.`, 'agent-think');
        return JSON.stringify({
            action: "send_proposal",
            price: newPrice,
            quantity: context.qty,
            grade: context.grade,
            notes: "We can guarantee arrival within 4 hours. Final offer."
        }, null, 2);
    }

    if (context.phase === 'pivot') {
        addLog(`Original buyer unreachable in time. Running 'search_local_processing_units'.`, 'agent-think');
        await delay(1000);
        return JSON.stringify({
            action: "execute_pivot",
            target: "SunDrop Juice Processors",
            distance: "12 km",
            salvage_price: parseInt(context.minPrice) - 20,
            reason: "Mitigate 100% loss due to heat over-exposure via delay."
        }, null, 2);
    }
}

async function simulateBuyerAPI(payloadStr) {
    await delay(1200);
    const payload = JSON.parse(payloadStr);
    
    if (payload.price <= buyerThreshold) {
        return JSON.stringify({
            status: "ACCEPTED",
            order_id: "PO-9921-A",
            message: "Price accepted. Generating digital smart-contract."
        }, null, 2);
    } else {
        const counterOffer = buyerThreshold - 5;
        return JSON.stringify({
            status: "COUNTER_OFFER",
            offer_price: counterOffer,
            message: "Grade verified, but market price drops. Can offer max ₹" + counterOffer
        }, null, 2);
    }
}

startBtn.addEventListener('click', async () => {
    if (negotiationActive) return;
    
    const crop = document.getElementById('cropName').value;
    const qty = document.getElementById('cropQty').value;
    const grade = document.getElementById('cropGrade').value;
    const minPrice = document.getElementById('minPrice').value;

    negotiationActive = true;
    startBtn.disabled = true;
    updateStatus('Active. Connecting to Market...');
    document.getElementById('truck-progress').style.width = '20%';

    addLog(`Initiating Mandi-Agent Protocol for ${qty}kg of ${crop}.`, 'system');

    // Phase 1: Initial Pitch
    const agentPayload1 = await simulateGeminiCall(null, { phase: 'initial', crop, qty, grade, minPrice });
    updateStatus('Negotiating...');
    addLog(`<pre>${agentPayload1}</pre>`, 'agent-action');

    // API Response 1
    const buyerRes1 = await simulateBuyerAPI(agentPayload1);
    addLog(`<pre>${buyerRes1}</pre>`, 'buyer-reply');
    
    let currentOfferObj = JSON.parse(buyerRes1);

    // If counter offer, Phase 2
    if (currentOfferObj.status === 'COUNTER_OFFER') {
        const agentPayload2 = await simulateGeminiCall(null, { phase: 'counter', crop, qty, grade, minPrice, buyerOffer: currentOfferObj.offer_price });
        addLog(`<pre>${agentPayload2}</pre>`, 'agent-action');

        // Check if God mode was triggered mid-negotiation
        if (routeCompromised) return;

        const buyerRes2 = await simulateBuyerAPI(agentPayload2);
        addLog(`<pre>${buyerRes2}</pre>`, 'buyer-reply');
        currentOfferObj = JSON.parse(buyerRes2);
    }

    if (!routeCompromised) {
        document.getElementById('truck-progress').style.width = '60%';
        addLog(`Trade Locked. Dispatching truck to destination.`, 'system');
        updateStatus('Trade Secured. In Transit.');
        document.getElementById('truck-progress').style.width = '100%';
    }
});

triggerBtn.addEventListener('click', async () => {
    if (!negotiationActive) {
        addLog('Start a negotiation first before triggering an alert.', 'system');
        return;
    }
    routeCompromised = true;
    updateStatus('EMERGENCY: Rerouting');
    
    // Update Map UI
    const badge = document.getElementById('route-status-badge');
    badge.textContent = 'Traffic Jam: Heat Risk';
    badge.className = 'status-badge alert-red';
    
    document.getElementById('truck-progress').classList.add('split-fill');
    document.getElementById('pivot-route-ui').classList.remove('hidden');
    document.getElementById('target-destination-node').style.opacity = '0.3';
    
    addLog('Google Maps Fleet Engine reports Deep Red traffic delay. ETA increased by 3.5 hours.', 'alert');
    addLog('Digital Twin model predicts crop Grade drop from A+ to C due to heat exposure.', 'alert');

    const crop = document.getElementById('cropName').value;
    const minPrice = document.getElementById('minPrice').value;

    const pivotPayload = await simulateGeminiCall(null, { phase: 'pivot', crop, minPrice });
    
    addLog(`<pre>${pivotPayload}</pre>`, 'agent-action');
    addLog('Sending automated WhatsApp explanation to Farmer outlining exact financial save details.', 'system');
    
    updateStatus('Rerouted successfully.');
    document.querySelector('.pivot-route .progress-bar .split-fill').style.width = '100%';
});
