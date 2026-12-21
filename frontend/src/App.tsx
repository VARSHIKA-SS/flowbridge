
import { useState } from "react";
import "./App.css";

function App() {
  const [backendStatus, setBackendStatus] = useState("Checking");

  async function checkBackend() {
    try {
      const response = await fetch("http://localhost:8080/api/v1/health");
      const result = await response.json();

      if (response.ok && result.success) {
        setBackendStatus("Connected");
      } else {
        setBackendStatus("Error");
      }
    } catch {
      setBackendStatus("Offline");
    }
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <h2 className="logo">FLOW<span>BRIDGE</span></h2>
        <p className="side-label">PLATFORM</p>

        <nav>
          <a className="active" href="#">Overview</a>
          <a href="#">Workflows</a>
          <a href="#">Integrations</a>
          <a href="#">Reliability</a>
          <a href="#">Recovery Center</a>
          <a href="#">ShopMemory</a>
          <a href="#">Trust</a>
        </nav>

        <div className="sidebar-bottom">
          <p>Business Reliability Platform</p>
          <span>Version 0.1.0</span>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <p className="eyebrow">WORKSPACE / OVERVIEW</p>
            <h1>Operational Overview</h1>
          </div>

          <div className="backend">
            <span className={`status-dot ${backendStatus.toLowerCase()}`} />
            <span>Backend: {backendStatus}</span>
            <button onClick={checkBackend}>Check API</button>
          </div>
        </header>

        <section className="welcome">
          <div>
            <p className="eyebrow">FLOWBRIDGE RELIABILITY HUB</p>
            <h2>Keep every business flow moving.</h2>
            <p>
              Monitor operations, detect failures, recover safely,
              and turn incidents into better decisions.
            </p>
          </div>
          <div className="welcome-icon">FB</div>
        </section>

        <section className="stats">
          <article className="stat-card">
            <p>Active Workflows</p>
            <h2>03</h2>
            <span>Business processes monitored</span>
          </article>

          <article className="stat-card">
            <p>Successful Executions</p>
            <h2>98.4%</h2>
            <span className="positive">Reliability overview · Demo</span>
          </article>

          <article className="stat-card">
            <p>Pending Recovery</p>
            <h2>02</h2>
            <span className="warning">Requires attention · Demo</span>
          </article>

          <article className="stat-card">
            <p>System Status</p>
            <h2 className="system-status">Monitoring</h2>
            <span>Dashboard initialized</span>
          </article>
        </section>

        <section className="content-grid">
          <article className="panel workflow-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">PROCESS MONITOR</p>
                <h2>Business Workflow</h2>
              </div>
              <span className="demo-tag">DEMO</span>
            </div>

            <p className="description">
              Example order processing across connected business systems.
            </p>

            <div className="workflow">
              <div className="flow-step">
                <span className="step-icon">01</span>
                <h3>Customer Order</h3>
                <p>Order received</p>
                <span className="step-status">Ready</span>
              </div>

              <span className="flow-arrow">→</span>

              <div className="flow-step">
                <span className="step-icon">02</span>
                <h3>Inventory</h3>
                <p>Stock verification</p>
                <span className="step-status">Ready</span>
              </div>

              <span className="flow-arrow">→</span>

              <div className="flow-step">
                <span className="step-icon">03</span>
                <h3>Billing</h3>
                <p>Invoice processing</p>
                <span className="step-status">Ready</span>
              </div>
            </div>
          </article>

          <article className="panel activity-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">SYSTEM LOG</p>
                <h2>Recent Activity</h2>
              </div>
            </div>

            <div className="activity">
              <span className="activity-marker success-marker" />
              <div>
                <h3>Backend foundation initialized</h3>
                <p>Spring Boot API · Development</p>
              </div>
            </div>

            <div className="activity">
              <span className="activity-marker info-marker" />
              <div>
                <h3>Dashboard created</h3>
                <p>React + TypeScript · Development</p>
              </div>
            </div>

            <div className="activity">
              <span className="activity-marker warning-marker" />
              <div>
                <h3>Reliability monitoring planned</h3>
                <p>Workflow Engine · Upcoming</p>
              </div>
            </div>
          </article>
        </section>

        <footer>
          FLOWBRIDGE · Connect. Verify. Recover. Learn. Trust.
        </footer>
      </main>
    </div>
  );
}

export default App;
