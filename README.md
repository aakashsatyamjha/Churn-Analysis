# CHURN ANALYSER 📊

> **Customer Churn Intelligence & Automated Analytics Platform**
> Upload any customer subscription dataset to instantly generate KPI metrics, interactive chart visualizations, customer segmentations, and strategic retention insights.

---

## 🌟 Key Features

- **🌐 Interactive Web Dashboard (`index.html`, `styles.css`, `app.js`)**:
  - **Drag & Drop CSV Upload**: Ingest any customer dataset directly in your browser.
  - **Intelligent Schema Detection**: Auto-detects column name variations across industries (SaaS, Telecom, E-Commerce, Digital Media).
  - **Dynamic KPI Metric Cards**: Total Customers, Active vs Churned, Churn Rate %, Retention Rate %, ARPU ($), and Monthly Revenue Lost ($).
  - **Interactive Chart Visualizations**: Powered by Chart.js (Bar Charts, Doughnut Charts, CSAT & Ticket Escalation breakdowns).
  - **Automated Strategic Insights**: Instant executive takeaways highlighting high-risk customer segments.
  - **Filterable & Searchable Data Table**: Search by customer name, plan, or filter by Active / Churned status.
  - **Report Exporter**: Download full summary reports as CSV directly from the dashboard.

- **🐍 Command-Line Analysis Tool (`churn_analyzer.py`)**:
  - Python CLI tool to run automated churn analysis on any CSV file from the terminal.
  - Auto-detects columns, outputs formatted executive summaries, and exports analyzed datasets (`<filename>_analyzed.csv`).

- **🗄️ Relational Database Pipeline (`customer_churn.db`)**:
  - SQLite database managing normalized customer profile (`db_customer`), subscription details (`db_subscription`), and support ticket logs (`db_support`).

- **📓 Exploratory Data Analysis Notebook (`churn_analysis.ipynb`)**:
  - Jupyter Notebook containing EDA, SQL queries, demographic profiling, and visualization pipelines.

---

## 🛠️ Tech Stack

| Layer | Technologies Used |
| :--- | :--- |
| **Languages** | Python 3, JavaScript (ES6+), HTML5, CSS3 |
| **Data Analytics** | Pandas, NumPy |
| **Database & SQL** | SQLite3, Relational Schema Management |
| **Web & Visualization** | Chart.js, PapaParse (CSV Parsing Engine) |
| **Styling & Design** | Dark Mode Glassmorphism, Responsive CSS Grid, Outfit & Inter Typography |
| **Notebook EDA** | Jupyter Notebook, Matplotlib, Seaborn |

---

## 🚀 Quick Start Guide

### Option 1: Open the Interactive Web Dashboard
Serve the dashboard locally using Python:
```bash
python -m http.server 8080
```
Open your browser to **`http://localhost:8080`** and drag & drop any customer CSV file!

### Option 2: Run the Python CLI Analyzer
Analyze any CSV file directly in your terminal:
```bash
python churn_analyzer.py --file example1_telecom_churn.csv
```

---

## 📁 Sample Datasets Included

This repository includes 4 example CSV datasets across different industries for testing:

1. 📡 **`example1_telecom_churn.csv`** — Telecom & ISP customer churn data.
2. 💼 **`example2_saas_churn.csv`** — B2B SaaS software subscription churn data.
3. 📦 **`example3_ecommerce_churn.csv`** — E-Commerce box subscription churn data.
4. 🎬 **`example4_streaming_churn.csv`** — Digital media & streaming subscription data.

---

## 📄 License
This project is licensed under the [MIT License](LICENSE).
